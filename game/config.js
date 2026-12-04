// config.js — tuning constants for Starlight Survey (Vireo Reach).
// One job: every number the game balances on lives here, so a balance
// change never means hunting through gameplay code.

export const CONFIG = {
  // World
  worldRadius: 5200,
  seed: 7,

  // Ship
  shipThrust: 260, // acceleration units / s^2
  shipTurn: 3.4, // radians / s
  shipMaxSpeed: 430,
  shipDrag: 0.1, // velocity retained per second factor
  shipRadius: 14,
  fuelMax: 100,
  fuelBurn: 2.4, // per second of thrust
  fuelRefill: 26, // per second near Port Meridian
  hullMax: 100,
  asteroidDamage: 9,
  asteroidHitCooldown: 0.9, // seconds between damage ticks

  // Mission
  missionSeconds: 360,
  scanSeconds: 2.6, // hold-to-scan time per body
  scanRangeBonus: 95, // scan radius = body radius + this
  stationRefuelRadius: 170,

  // Camera / view
  viewWidth: 1280,
  viewHeight: 800,
  zoom: 1,

  // Asteroid belt
  beltInner: 2120,
  beltOuter: 2380,
  beltRocks: 90,

  // Scoring (survey data units)
  anomalyBonus: { probe: 600, comet: 600, signal: 700 },
};

// Planet catalogue: name, kind, orbit radius, body radius, colour,
// survey-data value, and the one-line field note the log prints on scan.
// All names are invented for this game; none come from any other work.
export const PLANETS = [
  { name: 'Tessell', kind: 'scorched rock', orbit: 700, radius: 26, color: '#c96b3a', value: 140, note: 'Iron deserts under a thin, rust-red sky.' },
  { name: 'Bram', kind: 'dune world', orbit: 1050, radius: 34, color: '#d9a05b', value: 180, note: 'Dune seas that migrate with the seasons.' },
  { name: 'Kestrel', kind: 'ocean world', orbit: 1450, radius: 40, color: '#3f7fd0', value: 260, note: 'One unbroken ocean; storms the size of moons.' },
  { name: 'Ilyssa', kind: 'ringed giant', orbit: 1900, radius: 72, color: '#d8b36a', value: 340, note: 'Rings of bright ice, shepherded by small moons.' },
  { name: 'Vonn', kind: 'ice world', orbit: 2400, radius: 30, color: '#bfe3ea', value: 300, note: 'Glacier canyons glow faint blue from below.' },
  { name: 'Marrow', kind: 'lava world', orbit: 2950, radius: 28, color: '#e2482a', value: 380, note: 'Fresh basalt flows, still cooling at the edges.' },
  { name: 'Pell', kind: 'jungle world', orbit: 3500, radius: 44, color: '#4fae5f', value: 420, note: 'Canopy continents; rivers run green, not blue.' },
  { name: 'Sable', kind: 'carbon world', orbit: 4100, radius: 36, color: '#6b5a7a', value: 460, note: 'Black diamond sands under a violet haze.' },
  { name: 'Farwatch', kind: 'frozen dwarf', orbit: 4800, radius: 20, color: '#9fb6c9', value: 520, note: 'The farthest shore: nitrogen frost, old craters.' },
];

// Anomalies: hidden signal sources worth chasing past the planets.
export const ANOMALIES = [
  { id: 'probe', name: 'Kestrel-9 Derelict', kind: 'derelict probe', x: 2600, y: 1900, radius: 18, note: 'A silent probe, older than the Reach charts.' },
  { id: 'comet', name: "Ilyssa's Comet", kind: 'comet', x: -3200, y: 2400, radius: 22, note: 'A comet trailing dust older than the star.' },
  { id: 'signal', name: 'The Long Hum', kind: 'signal source', x: 1500, y: -3900, radius: 16, note: 'A hum on a band no one in the Reach uses.' },
];

export const STATION = { name: 'Port Meridian', x: 430, y: -260, radius: 46 };
