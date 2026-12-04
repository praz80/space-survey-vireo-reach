// hud.js — one job: everything drawn on top of the world — the top bar
// (fuel, timer, survey data, counts), the discovery log, the minimap,
// the scan ring, and the title / pause / end overlays.

import { CONFIG } from './config.js';
import { shipSpeed } from './ship.js';

const W = CONFIG.viewWidth;
const H = CONFIG.viewHeight;

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(6, 12, 26, 0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, Math.max(0, frac))), h - 4);
  ctx.strokeStyle = 'rgba(223, 232, 255, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = '#eaf1ff';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h / 2 + 4);
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function drawTopBar(ctx, game) {
  const { ship, timeLeft, data, scannedPlanets, scannedAnomalies } = game;
  ctx.fillStyle = 'rgba(4, 8, 18, 0.78)';
  ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = '#ffd66e';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('STARLIGHT SURVEY', 14, 29);
  ctx.fillStyle = 'rgba(223, 232, 255, 0.65)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('· the Vireo Reach', 178, 29);
  bar(ctx, 330, 11, 170, 24, ship.fuel / CONFIG.fuelMax, ship.fuel < 20 ? '#ff5d5d' : '#ffb02e', `FUEL ${Math.round(ship.fuel)}`);
  bar(ctx, 512, 11, 130, 24, ship.hull / CONFIG.hullMax, ship.hull < 30 ? '#ff5d5d' : '#58c98a', `HULL ${Math.round(ship.hull)}`);
  ctx.fillStyle = timeLeft < 60 ? '#ff8a7a' : '#eaf1ff';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`⏱ ${formatTime(timeLeft)}`, 662, 29);
  ctx.fillStyle = '#8fe3a0';
  ctx.fillText(`◆ DATA ${data.toLocaleString('en-US')}`, 752, 29);
  ctx.fillStyle = '#dfe8ff';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText(`PLANETS ${scannedPlanets}/9   ANOMALIES ${scannedAnomalies}/3`, 920, 29);
}

export function drawLogPanel(ctx, log) {
  const x = W - 288;
  const y = 58;
  const w = 274;
  const h = 216;
  ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(223, 232, 255, 0.25)';
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = '#ffd66e';
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', x + 12, y + 20);
  ctx.font = '12px system-ui, sans-serif';
  if (log.length === 0) {
    ctx.fillStyle = 'rgba(223, 232, 255, 0.6)';
    ctx.fillText('No discoveries yet.', x + 12, y + 46);
    ctx.fillText('Fly to a planet, hold E to scan.', x + 12, y + 64);
  }
  log.slice(0, 8).forEach((entry, i) => {
    ctx.fillStyle = '#8fe3a0';
    ctx.fillText(entry.at, x + 12, y + 46 + i * 20);
    ctx.fillStyle = '#eaf1ff';
    const text = entry.text.length > 34 ? entry.text.slice(0, 33) + '…' : entry.text;
    ctx.fillText(text, x + 52, y + 46 + i * 20);
  });
}

export function drawMinimap(ctx, system, ship, time) {
  const size = 168;
  const x = W - size - 14;
  const y = H - size - 14;
  const scale = size / (CONFIG.worldRadius * 2 + 400);
  const cx = x + size / 2;
  const cy = y + size / 2;
  ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
  ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = 'rgba(223, 232, 255, 0.25)';
  ctx.strokeRect(x + 0.5, y + 0.5, size, size);
  ctx.fillStyle = '#ffd66e';
  ctx.font = '700 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('REACH MAP', x + 8, y + 15);
  // Star.
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();
  // Planets.
  for (const p of system.planets) {
    const a = p.angle + p.orbitSpeed * time;
    const px = cx + Math.cos(a) * p.orbit * scale;
    const py = cy + Math.sin(a) * p.orbit * scale;
    ctx.fillStyle = p.scanned ? '#8fe3a0' : p.color;
    ctx.beginPath();
    ctx.arc(px, py, p.scanned ? 2.5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Anomalies.
  for (const a of system.anomalies) {
    ctx.fillStyle = a.scanned ? '#8fe3a0' : '#ffd66e';
    ctx.fillRect(cx + a.x * scale - 2, cy + a.y * scale - 2, 4, 4);
  }
  // Station.
  ctx.fillStyle = '#7fb2ff';
  ctx.fillRect(cx + system.station.x * scale - 2, cy + system.station.y * scale - 2, 4, 4);
  // Ship.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx + ship.x * scale, cy + ship.y * scale, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx + ship.x * scale, cy + ship.y * scale, 7, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawStatusLine(ctx, game) {
  const { ship, target, timeLeft } = game;
  let text;
  if (game.phase === 'title') text = 'Press Enter or click to launch the survey';
  else if (game.phase === 'complete') text = `SURVEY COMPLETE — ${game.data.toLocaleString('en-US')} data banked`;
  else if (game.phase === 'failed') text = 'MISSION FAILED — press R to fly again';
  else {
    text = `SPEED ${Math.round(shipSpeed(ship))} u/s`;
    if (game.nearStation) text += '  ·  REFUELLING AT PORT MERIDIAN';
    else if (target) text += `  ·  IN SCAN RANGE: ${target.body.name} — hold E`;
    else if (ship.fuel <= 0) text += '  ·  OUT OF FUEL — drift to Port Meridian';
    else if (timeLeft < 60) text += '  ·  MISSION CLOCK RUNNING LOW';
  }
  ctx.fillStyle = 'rgba(4, 8, 18, 0.72)';
  ctx.fillRect(14, H - 40, 560, 26);
  ctx.fillStyle = '#eaf1ff';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(text, 24, H - 22);
  ctx.fillStyle = 'rgba(223, 232, 255, 0.6)';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('W thrust · A/D steer · S brake · click to fly · E scan · P pause · M mute · R restart', 14, H - 48);
}

export function drawScanRing(ctx, target, time) {
  const { body, pos } = target;
  const r = body.radius + 34;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 214, 110, 0.25)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#ffd66e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(pos.x, pos.y, r, -Math.PI / 2, -Math.PI / 2 + body.scanProgress * Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd66e';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SCANNING ${body.name} ${Math.round(body.scanProgress * 100)}%`, pos.x, pos.y - r - 10);
  ctx.restore();
}

export function drawWaypoint(ctx, waypoint) {
  if (!waypoint) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(127, 178, 255, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(waypoint.x, waypoint.y, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(waypoint.x - 15, waypoint.y);
  ctx.lineTo(waypoint.x + 15, waypoint.y);
  ctx.moveTo(waypoint.x, waypoint.y - 15);
  ctx.lineTo(waypoint.x, waypoint.y + 15);
  ctx.stroke();
  ctx.restore();
}

function overlay(ctx, title, lines, accent) {
  // A light dim keeps the world readable behind the panel; the panel
  // itself carries the text so the game still shows through around it.
  ctx.fillStyle = 'rgba(3, 6, 14, 0.38)';
  ctx.fillRect(0, 0, W, H);
  const panelW = 780;
  const panelH = 110 + lines.length * 30 + 40;
  const px = (W - panelW) / 2;
  const py = H / 2 - 190;
  ctx.fillStyle = 'rgba(3, 6, 14, 0.88)';
  ctx.strokeStyle = 'rgba(223, 232, 255, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(px, py, panelW, panelH, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.font = '700 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, W / 2, py + 62);
  ctx.fillStyle = '#eaf1ff';
  ctx.font = '17px system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, W / 2, py + 108 + i * 30));
}

export function drawTitle(ctx, game) {
  overlay(ctx, 'STARLIGHT SURVEY', [
    'Chart the Vireo Reach: nine planets, three anomalies, one small ship.',
    'Survey every world before the mission clock runs out.',
    'Fuel burns when you thrust — refuel at Port Meridian.',
    '',
    'W thrust · A/D steer · S brake · click anywhere to fly there · E scan',
    '',
    'Click or press Enter to launch.',
  ], '#ffd66e');
}

export function drawPaused(ctx) {
  overlay(ctx, 'PAUSED', ['The Reach waits for you.', '', 'Press P to resume · R to restart the mission.'], '#7fb2ff');
}

export function drawComplete(ctx, game) {
  overlay(ctx, 'SURVEY COMPLETE', [
    `All nine planets and three anomalies charted — the Reach is mapped.`,
    `Survey data banked: ${game.data.toLocaleString('en-US')} units in ${game.elapsedText}.`,
    `Fuel left: ${Math.round(game.ship.fuel)} · Hull: ${Math.round(game.ship.hull)}`,
    '',
    'Press R to fly the Reach again.',
  ], '#8fe3a0');
}

export function drawFailed(ctx, game) {
  const reason = game.ship.hull <= 0
    ? 'The SS Lantern broke apart in the belt.'
    : 'The mission clock ran out with worlds still uncharted.';
  overlay(ctx, 'MISSION FAILED', [
    reason,
    `Survey data banked: ${game.data.toLocaleString('en-US')} units · ${game.scannedPlanets}/9 planets · ${game.scannedAnomalies}/3 anomalies.`,
    '',
    'Press R to fly the Reach again.',
  ], '#ff8a7a');
}
