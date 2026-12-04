// Seeded randomness for Kestrel Drift.
// Every decorative field (stars, asteroids, nebulae) is drawn from a
// mulberry32 stream so a given seed always builds the same sector.

export function hashSeed(text) {
  let hash = 2166136261;
  const str = String(text);
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function mulberry32(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seedText) {
  const next = mulberry32(hashSeed(seedText));
  return {
    next,
    range(low, high) {
      return low + next() * (high - low);
    },
    int(low, high) {
      return Math.floor(low + next() * (high - low + 1));
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    chance(probability) {
      return next() < probability;
    },
  };
}

export function seedFromQuery(searchText, fallback) {
  const params = new URLSearchParams(searchText || '');
  const raw = params.get('seed');
  if (raw === null || raw === '') return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.floor(value);
}
