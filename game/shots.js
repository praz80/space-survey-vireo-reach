// shots.js — one job: stage deterministic scenes for the screenshots.
// ?shot=start shows the title over the Reach; ?shot=play stages a
// mid-mission scan with a filled log; ?shot=end stages the completed
// survey. No shot param means a normal fresh mission.

import { CONFIG } from './config.js';
import { planetPosition } from './starmap.js';
import { logDiscovery } from './scan.js';

export function shotPreset() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number(params.get('seed') || CONFIG.seed);
  return { shot, seed };
}

// Put a fresh game into the staged state for the requested shot.
// Called once, before the first frame, so the render is deterministic.
export function stageShot(game, preset) {
  const { shot } = preset;
  if (shot === 'start') {
    game.phase = 'title';
    // Park the ship clear of the title panel, beside the station.
    game.ship.x = game.system.station.x + 260;
    game.ship.y = game.system.station.y + 120;
    game.ship.angle = -0.6;
    // Pin the camera to frame the star, the station and the ship together.
    game.cameraFixed = true;
    game.cameraOverride = { x: 190, y: -90 };
    return;
  }
  if (shot === 'play') {
    game.phase = 'playing';
    const kestrel = game.system.planets[2];
    const pos = planetPosition(kestrel, game.time);
    // Park the ship just off Kestrel's limb, mid-scan, drifting slowly —
    // close enough that the scan ring shows.
    game.ship.x = pos.x - kestrel.radius - 60;
    game.ship.y = pos.y + 20;
    game.ship.vx = 14;
    game.ship.vy = -6;
    game.ship.angle = 0.25;
    game.ship.fuel = 62;
    game.ship.hull = 88;
    game.timeLeft = 252;
    game.data = 320; // Tessell 140 + Bram 180, matching the log below.
    kestrel.scanProgress = 0.62;
    // Hold the ring at 62% for the screenshot instead of letting it
    // finish or decay while the shot is taken.
    game.freezeScan = true;
    // Two worlds already charted, with log entries to prove it.
    const tessell = game.system.planets[0];
    const bram = game.system.planets[1];
    tessell.scanned = true;
    bram.scanned = true;
    logDiscovery(game.log, 330, 'Scanned Tessell: iron deserts, +140 data');
    logDiscovery(game.log, 300, 'Scanned Bram: dune seas, +180 data');
    logDiscovery(game.log, 280, 'Belt crossing: hull 88, rocks dodged');
    logDiscovery(game.log, 252, 'Signal spike near Kestrel — investigating');
    return;
  }
  if (shot === 'end') {
    game.phase = 'complete';
    for (const p of game.system.planets) p.scanned = true;
    for (const a of game.system.anomalies) a.scanned = true;
    game.data = 4900; // all planets (3,000) + all anomalies (1,900).
    game.timeLeft = 41;
    game.ship.fuel = 23;
    game.ship.hull = 81;
    game.ship.x = game.system.station.x + 120;
    game.ship.y = game.system.station.y + 60;
    logDiscovery(game.log, 41, 'Scanned Farwatch: nitrogen frost, +520 data');
    logDiscovery(game.log, 60, 'The Long Hum resolved: a beacon, +700 data');
    logDiscovery(game.log, 120, "Ilyssa's Comet sampled: +600 data");
    logDiscovery(game.log, 200, 'Scanned Pell: canopy continents, +420 data');
    return;
  }
}
