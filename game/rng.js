// rng.js — one job: a small seeded random generator so the star system,
// the starfield and the screenshot staging are identical on every load
// with the same seed.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick a value in [min, max) from a seeded generator.
export function range(rand, min, max) {
  return min + rand() * (max - min);
}

// Pick one item from an array with a seeded generator.
export function pick(rand, items) {
  return items[Math.floor(rand() * items.length)];
}
