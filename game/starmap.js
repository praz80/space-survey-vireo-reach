// starmap.js — one job: build the Vireo Reach from a seed.
// Produces the star, the nine planets on their orbits, the asteroid belt,
// the three anomalies and the home station, plus the background starfield.

import { CONFIG, PLANETS, ANOMALIES, STATION } from './config.js';
import { mulberry32, range } from './rng.js';

export function generateSystem(seed) {
  const rand = mulberry32(seed);
  const planets = PLANETS.map((def, index) => {
    const angle = range(rand, 0, Math.PI * 2);
    // Stagger the starting angles so no two planets ever line up on load.
    const startAngle = angle + index * 0.61;
    return {
      ...def,
      angle: startAngle,
      orbitSpeed: (28 / def.orbit) * (index % 2 === 0 ? 1 : -1), // every planet drifts at ~28 u/s along its orbit: fast enough to see, slow enough to chase and scan
      scanned: false,
      scanProgress: 0,
      // A few seeded surface marks so each planet reads as a place.
      marks: Array.from({ length: 7 }, () => ({
        a: range(rand, 0, Math.PI * 2),
        d: range(rand, 0.15, 0.8),
        r: range(rand, 0.08, 0.22),
        shade: rand() < 0.5 ? 'dark' : 'light',
      })),
    };
  });
  const anomalies = ANOMALIES.map((def) => ({ ...def, scanned: false, scanProgress: 0 }));
  const belt = Array.from({ length: CONFIG.beltRocks }, () => ({
    angle: range(rand, 0, Math.PI * 2),
    orbit: range(rand, CONFIG.beltInner, CONFIG.beltOuter),
    size: range(rand, 3, 11),
    spin: range(rand, -1.5, 1.5),
    shade: rand(),
  }));
  return {
    seed,
    star: { x: 0, y: 0, radius: 150 },
    station: { ...STATION },
    planets,
    anomalies,
    belt,
  };
}

// Where a planet sits right now (planets drift along their orbits).
export function planetPosition(planet, time) {
  const a = planet.angle + planet.orbitSpeed * time;
  return { x: Math.cos(a) * planet.orbit, y: Math.sin(a) * planet.orbit };
}

// Every scannable body in the system, planets first, then anomalies.
export function scannableBodies(system, time) {
  const out = system.planets.map((p) => {
    const pos = planetPosition(p, time);
    return { ...p, x: pos.x, y: pos.y, isPlanet: true };
  });
  for (const a of system.anomalies) out.push({ ...a, isPlanet: false });
  return out;
}
