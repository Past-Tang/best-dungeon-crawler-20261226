// Deterministic Mulberry32 pseudo-random generator for reproducible dungeon floors, loot drops, and screenshot staging.

export function createSeededRng(seedValue = 1) {
  let state = (seedValue >>> 0) || 0x6d2b79f5;

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function range(min, max) {
    return min + (max - min) * next();
  }

  function int(min, maxInclusive) {
    return Math.floor(range(min, maxInclusive + 1));
  }

  function chance(probability) {
    return next() < probability;
  }

  function sign() {
    return next() < 0.5 ? -1 : 1;
  }

  function pick(items) {
    if (!items || items.length === 0) return null;
    return items[Math.floor(next() * items.length)];
  }

  return { next, range, int, chance, sign, pick };
}

export function pickWeightedEntry(rng, entries) {
  let totalWeight = 0;
  for (let i = 0; i < entries.length; i += 1) {
    totalWeight += Math.max(0, entries[i].weight ?? 1);
  }
  let roll = rng.next() * totalWeight;
  for (let i = 0; i < entries.length; i += 1) {
    roll -= Math.max(0, entries[i].weight ?? 1);
    if (roll <= 0) return entries[i];
  }
  return entries[entries.length - 1];
}

export function shuffleWithRng(rng, list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng.next() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}
