// main.js — one job: boot the game, run the loop, and own the mission
// state machine (title → playing → paused → complete / failed).

import { CONFIG } from './config.js';
import { generateSystem, planetPosition, scannableBodies } from './starmap.js';
import { createShip, stepShip, drawShip, shipSpeed } from './ship.js';
import { drawStar, drawOrbitRings, drawPlanet, drawBelt, drawAnomaly, drawStation } from './planets.js';
import { createLog, logDiscovery, stepScan, scanTarget, distanceTo, bodyValue } from './scan.js';
import { createInput, attachInput, readControls, consumeKey, clearPressed } from './input.js';
import { createAudio, playScanPing, playDiscovery, playComplete, playAlarm, setThrustHum, toggleMute } from './audio.js';
import {
  drawTopBar, drawLogPanel, drawMinimap, drawStatusLine, drawScanRing,
  drawWaypoint, drawTitle, drawPaused, drawComplete, drawFailed,
} from './hud.js';
import { shotPreset, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.viewWidth;
canvas.height = CONFIG.viewHeight;

const preset = shotPreset();
const system = generateSystem(preset ? preset.seed : CONFIG.seed);

const game = {
  phase: 'title', // title | playing | paused | complete | failed
  system,
  ship: createShip(system.station.x + 90, system.station.y + 40),
  log: createLog(),
  data: 0,
  timeLeft: CONFIG.missionSeconds,
  time: 0, // world clock: drives orbits, belt drift, twinkle
  target: null,
  nearStation: false,
  alarmAt: 0,
  get scannedPlanets() { return this.system.planets.filter((p) => p.scanned).length; },
  get scannedAnomalies() { return this.system.anomalies.filter((a) => a.scanned).length; },
  get elapsedText() {
    const s = Math.floor(CONFIG.missionSeconds - game.timeLeft);
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  },
  // The camera, for the self-test harness (screen <-> world mapping).
  get camera() { return camera; },
};

const input = createInput();
const audio = createAudio();
// The camera is a module-level binding that resetMission replaces;
// the getter on the game object always reads the current one.
let camera = { x: game.ship.x, y: game.ship.y };

// Exposed for the self-test harness: window.__game lets the headless
// checks read state without touching the DOM.
window.__game = game;
window.__input = input;

function toWorld(sx, sy) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: camera.x + (sx * scaleX - CONFIG.viewWidth / 2),
    y: camera.y + (sy * scaleY - CONFIG.viewHeight / 2),
  };
}
attachInput(input, canvas, toWorld);

function resetMission() {
  const fresh = generateSystem(preset ? preset.seed : CONFIG.seed);
  game.system = fresh;
  game.ship = createShip(fresh.station.x + 90, fresh.station.y + 40);
  game.log = createLog();
  game.data = 0;
  game.timeLeft = CONFIG.missionSeconds;
  game.time = 0;
  game.target = null;
  game.phase = 'playing';
  game.cameraFixed = false;
  game.cameraOverride = null;
  game.freezeScan = false;
  camera = { x: game.ship.x, y: game.ship.y };
  logDiscovery(game.log, game.timeLeft, 'Launched from Port Meridian — survey the Reach');
}

function checkCollisions(dt) {
  // Asteroid belt: a rock hit costs hull and knocks the ship.
  const ship = game.ship;
  for (const rock of game.system.belt) {
    const a = rock.angle + game.time * 0.004 * (rock.spin >= 0 ? 1 : -1);
    const rx = Math.cos(a) * rock.orbit;
    const ry = Math.sin(a) * rock.orbit;
    if (distanceTo(ship.x, ship.y, rx, ry) < rock.size + CONFIG.shipRadius) {
      if (game.time - game.alarmAt > CONFIG.asteroidHitCooldown) {
        game.alarmAt = game.time;
        ship.hull -= CONFIG.asteroidDamage;
        ship.vx *= -0.4;
        ship.vy *= -0.4;
        logDiscovery(game.log, game.timeLeft, 'Belt impact! Hull down — steer clear of rocks');
        playAlarm(audio);
      }
      break;
    }
  }
  // Refuel at the station.
  const station = game.system.station;
  game.nearStation = distanceTo(ship.x, ship.y, station.x, station.y) < CONFIG.stationRefuelRadius;
  if (game.nearStation && ship.fuel < CONFIG.fuelMax) {
    ship.fuel = Math.min(CONFIG.fuelMax, ship.fuel + CONFIG.fuelRefill * dt);
  }
}

function update(dt) {
  if (game.phase === 'title') {
    if (consumeKey(input, 'enter') || input.mouse.clicked) {
      input.mouse.clicked = false;
      resetMission();
    }
    game.time += dt * 0.2; // slow drift behind the title
    // The title camera pans slowly around the star so the Reach shows
    // itself; a staged screenshot pins the camera instead.
    if (game.cameraFixed && game.cameraOverride) {
      camera.x = game.cameraOverride.x;
      camera.y = game.cameraOverride.y;
    } else {
      camera.x = Math.cos(game.time * 0.1) * 420;
      camera.y = Math.sin(game.time * 0.1) * 300 - 60;
    }
    clearPressed(input);
    return;
  }
  if (game.phase === 'paused') {
    if (consumeKey(input, 'p')) game.phase = 'playing';
    if (consumeKey(input, 'r')) resetMission();
    clearPressed(input);
    return;
  }
  if (game.phase === 'complete' || game.phase === 'failed') {
    if (consumeKey(input, 'r')) resetMission();
    clearPressed(input);
    return;
  }
  // Playing.
  if (consumeKey(input, 'p')) { game.phase = 'paused'; return; }
  if (consumeKey(input, 'm')) toggleMute(audio);
  if (consumeKey(input, 'r')) { resetMission(); return; }
  const controls = readControls(input, game.ship);
  input.mouse.clicked = false;
  stepShip(game.ship, controls, dt);
  setThrustHum(audio, game.ship.thrusting);
  game.target = scanTarget(game.system, game.time, game.ship);
  const completed = stepScan(game.system, game.time, game.ship, controls.scan, game.freezeScan ? 0 : dt, (body) => {
    const value = bodyValue(body);
    game.data += value;
    logDiscovery(game.log, game.timeLeft, `Scanned ${body.name}: ${body.note} +${value} data`);
    playDiscovery(audio);
  });
  if (completed && game.target && game.target.body === completed) game.target = null;
  if (game.target && controls.scan && Math.random() < dt * 6) playScanPing(audio);
  checkCollisions(dt);
  game.timeLeft -= dt;
  game.time += dt;
  // Camera follows the ship, eased.
  camera.x += (game.ship.x - camera.x) * Math.min(1, dt * 4);
  camera.y += (game.ship.y - camera.y) * Math.min(1, dt * 4);
  if (game.ship.fuel < 20 && game.time - game.alarmAt > 5) {
    game.alarmAt = game.time;
    playAlarm(audio);
  }
  if (game.ship.hull <= 0) {
    game.phase = 'failed';
    setThrustHum(audio, false);
  } else if (game.timeLeft <= 0) {
    game.phase = game.scannedPlanets === 9 && game.scannedAnomalies === 3 ? 'complete' : 'failed';
    if (game.phase === 'complete') playComplete(audio);
    setThrustHum(audio, false);
  } else if (game.scannedPlanets === 9 && game.scannedAnomalies === 3) {
    game.phase = 'complete';
    playComplete(audio);
    setThrustHum(audio, false);
  }
  clearPressed(input);
}

function drawStarfield() {
  // Tile-hashed starfield: uniform density on screen at every parallax,
  // deterministic from tile coordinates, so the sky never runs empty
  // wherever the camera flies.
  const layers = [
    { parallax: 0.25, count: 3, size: 1.1, alpha: 0.5 },
    { parallax: 0.55, count: 4, size: 1.5, alpha: 0.7 },
    { parallax: 1, count: 5, size: 2.0, alpha: 1 },
  ];
  const tile = 420;
  for (let li = 0; li < layers.length; li++) {
    const layer = layers[li];
    const ox = camera.x * layer.parallax;
    const oy = camera.y * layer.parallax;
    const tx0 = Math.floor((ox - 700) / tile);
    const tx1 = Math.floor((ox + 700) / tile);
    const ty0 = Math.floor((oy - 500) / tile);
    const ty1 = Math.floor((oy + 500) / tile);
    for (let tx = tx0; tx <= tx1; tx++) {
      for (let ty = ty0; ty <= ty1; ty++) {
        let seed = (tx * 374761393 + ty * 668265263 + li * 974634211) >>> 0;
        const rand = () => {
          seed = (seed * 1664525 + 1013904223) >>> 0;
          return seed / 4294967296;
        };
        for (let i = 0; i < layer.count; i++) {
          const sx = tx * tile + rand() * tile - ox + camera.x;
          const sy = ty * tile + rand() * tile - oy + camera.y;
          const tw = 0.5 + Math.sin(game.time * 1.5 + rand() * 6) * 0.5;
          ctx.fillStyle = `rgba(220, 232, 255, ${(0.3 + tw * 0.55) * layer.alpha})`;
          ctx.beginPath();
          ctx.arc(sx, sy, layer.size * (0.7 + rand() * 0.7), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
}

function render() {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.save();
  ctx.translate(CONFIG.viewWidth / 2 - camera.x, CONFIG.viewHeight / 2 - camera.y);
  drawStarfield();
  drawStar(ctx, game.system.star, game.time);
  drawOrbitRings(ctx, game.system.planets);
  drawBelt(ctx, game.system.belt, game.time);
  drawStation(ctx, game.system.station, game.time);
  for (const p of game.system.planets) {
    drawPlanet(ctx, p, planetPosition(p, game.time), game.time);
  }
  for (const a of game.system.anomalies) drawAnomaly(ctx, a, game.time);
  drawShip(ctx, game.ship, game.time);
  if (game.target && game.phase === 'playing') drawScanRing(ctx, game.target, game.time);
  drawWaypoint(ctx, input.waypoint);
  ctx.restore();
  // HUD is screen-space, not world-space.
  drawTopBar(ctx, game);
  drawLogPanel(ctx, game.log);
  drawMinimap(ctx, game.system, game.ship, game.time);
  drawStatusLine(ctx, game);
  if (game.phase === 'title') drawTitle(ctx, game);
  if (game.phase === 'paused') drawPaused(ctx);
  if (game.phase === 'complete') drawComplete(ctx, game);
  if (game.phase === 'failed') drawFailed(ctx, game);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

if (preset) stageShot(game, preset);
requestAnimationFrame(loop);
