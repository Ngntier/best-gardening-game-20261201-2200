// A tiny seeded random generator (mulberry32) so screenshot scenes and the
// daily weather are deterministic for a given seed, while real play still
// feels varied because the seed comes from the clock.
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

// Pick one key of a weighted table, e.g. { sunny: 0.5, rain: 0.2 }.
export function pickWeighted(rng, table) {
  const keys = Object.keys(table);
  let total = 0;
  for (const key of keys) total += table[key];
  let roll = rng() * total;
  for (const key of keys) {
    roll -= table[key];
    if (roll <= 0) return key;
  }
  return keys[keys.length - 1];
}

// Integer in [min, max] inclusive.
export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}
