// scan.js — one job: the scan mechanic and the discovery log.
// A scan answers: hold within range and the ring fills; when it lands,
// the body is surveyed, its data is banked, and the log records it.

import { CONFIG } from './config.js';

export function createLog() {
  return [];
}

export function logDiscovery(log, timeLeft, text) {
  const total = CONFIG.missionSeconds;
  const elapsed = Math.max(0, total - timeLeft);
  const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const ss = String(Math.floor(elapsed % 60)).padStart(2, '0');
  log.unshift({ at: `${mm}:${ss}`, text });
  if (log.length > 9) log.pop();
}

// Scan radius for a body: its size plus a margin.
export function scanRadius(body) {
  return body.radius + CONFIG.scanRangeBonus;
}

export function distanceTo(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// Where a body sits right now. Anomalies sit still; planets drift
// along their orbits with the world clock.
export function bodyPosition(body, time) {
  if (body.x !== undefined && body.y !== undefined) return { x: body.x, y: body.y };
  const a = body.angle + body.orbitSpeed * time;
  return { x: Math.cos(a) * body.orbit, y: Math.sin(a) * body.orbit };
}

// The survey-data value of a body: planets carry it, anomalies use the
// per-kind bonus from the config.
export function bodyValue(body) {
  return body.value !== undefined ? body.value : CONFIG.anomalyBonus[body.id];
}

// Advance one scan step. `wantScan` is true while the player holds the
// scan key or clicks a body in range. Returns the body that completed
// this step, or null. Progress decays when the ship drifts out of range.
export function stepScan(system, time, ship, wantScan, dt, onComplete) {
  let completed = null;
  for (const body of [...system.planets, ...system.anomalies]) {
    const pos = bodyPosition(body, time);
    const inRange = distanceTo(ship.x, ship.y, pos.x, pos.y) <= scanRadius(body);
    const scanning = wantScan && inRange && !body.scanned;
    if (scanning) {
      body.scanProgress += dt / CONFIG.scanSeconds;
      if (body.scanProgress >= 1) {
        body.scanProgress = 1;
        body.scanned = true;
        completed = body;
        if (onComplete) onComplete(body, pos);
      }
    } else if (!body.scanned && body.scanProgress > 0) {
      body.scanProgress = Math.max(0, body.scanProgress - dt * 0.25);
    }
  }
  return completed;
}

// The nearest unscanned body inside scan range, if any — the scan target.
export function scanTarget(system, time, ship) {
  let best = null;
  let bestDist = Infinity;
  for (const body of [...system.planets, ...system.anomalies]) {
    if (body.scanned) continue;
    const pos = bodyPosition(body, time);
    const d = distanceTo(ship.x, ship.y, pos.x, pos.y);
    if (d <= scanRadius(body) && d < bestDist) {
      bestDist = d;
      best = { body, pos, dist: d };
    }
  }
  return best;
}
