// ship.js — one job: the survey skiff's thrust-and-drift physics and
// how the ship looks on screen (silhouette, flame, velocity vector).

import { CONFIG } from './config.js';

export function createShip(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    angle: -Math.PI / 2, // nose up at launch
    fuel: CONFIG.fuelMax,
    hull: CONFIG.hullMax,
    thrusting: false,
    braking: false,
    trail: [], // recent positions, for the drift wake
  };
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

// One physics step. `controls` is { thrust, turn, brake } in [-1, 1].
// Returns nothing; mutates the ship. Fuel only burns while thrusting.
export function stepShip(ship, controls, dt) {
  ship.thrusting = controls.thrust > 0 && ship.fuel > 0;
  ship.braking = controls.brake;
  if (controls.turn !== 0) ship.angle += controls.turn * CONFIG.shipTurn * dt;
  // Keep the heading wrapped so it never grows without bound.
  ship.angle = Math.atan2(Math.sin(ship.angle), Math.cos(ship.angle));
  if (ship.thrusting) {
    ship.vx += Math.cos(ship.angle) * CONFIG.shipThrust * dt;
    ship.vy += Math.sin(ship.angle) * CONFIG.shipThrust * dt;
    ship.fuel = Math.max(0, ship.fuel - CONFIG.fuelBurn * dt);
  }
  if (ship.braking) {
    const damp = Math.max(0, 1 - 2.4 * dt);
    ship.vx *= damp;
    ship.vy *= damp;
  }
  // Gentle drag keeps drift readable without killing it.
  const drag = Math.max(0, 1 - CONFIG.shipDrag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = shipSpeed(ship);
  if (speed > CONFIG.shipMaxSpeed) {
    ship.vx = (ship.vx / speed) * CONFIG.shipMaxSpeed;
    ship.vy = (ship.vy / speed) * CONFIG.shipMaxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  // Soft world edge: the Reach ends, the ship is pushed gently back.
  const dist = Math.hypot(ship.x, ship.y);
  if (dist > CONFIG.worldRadius) {
    const push = (dist - CONFIG.worldRadius) / dist;
    ship.vx -= ship.x * push * 0.6;
    ship.vy -= ship.y * push * 0.6;
  }
  // Wake trail for the drift you can see.
  ship.trail.push({ x: ship.x, y: ship.y });
  if (ship.trail.length > 26) ship.trail.shift();
}

export function drawShip(ctx, ship, time) {
  // Drift wake.
  if (ship.trail.length > 2) {
    ctx.save();
    ctx.strokeStyle = 'rgba(140, 200, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ship.trail[0].x, ship.trail[0].y);
    for (const p of ship.trail) ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.restore();
  }
  // Velocity vector: the drift you can see.
  const speed = shipSpeed(ship);
  if (speed > 12) {
    ctx.save();
    ctx.strokeStyle = 'rgba(160, 220, 255, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(ship.x + (ship.vx / speed) * 62, ship.y + (ship.vy / speed) * 62);
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  // Engine flame while thrusting.
  if (ship.thrusting) {
    const flicker = 14 + Math.sin(time * 40) * 5 + Math.random() * 4;
    const flame = ctx.createLinearGradient(-14, 0, -14 - flicker, 0);
    flame.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    flame.addColorStop(1, 'rgba(255, 110, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-13, -6);
    ctx.lineTo(-14 - flicker, 0);
    ctx.lineTo(-13, 6);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a long survey skiff with a lantern nose, drawn as one silhouette.
  ctx.fillStyle = '#e8eef7';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-6, -9);
  ctx.lineTo(-14, -5);
  ctx.lineTo(-14, 5);
  ctx.lineTo(-6, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b6cb0';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(8, -5);
  ctx.lineTo(8, 5);
  ctx.closePath();
  ctx.fill();
  // Lantern light at the nose.
  ctx.fillStyle = '#ffd66e';
  ctx.beginPath();
  ctx.arc(17, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Ship label.
  ctx.fillStyle = '#dfe8ff';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SS LANTERN', ship.x, ship.y + 30);
}
