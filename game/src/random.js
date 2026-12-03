// Small seeded random numbers, so a screenshot scene and a replayed board come out
// the same every time. Normal play seeds from the clock; ?seed= fixes it.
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

/** A whole number from 0 to `max - 1`, from `rng`. */
export function randomInt(rng, max) {
  return Math.floor(rng() * max);
}

/** One item of `items`, picked by `rng`. */
export function randomPick(rng, items) {
  return items[randomInt(rng, items.length)];
}

/** The array shuffled in place, Fisher-Yates, from `rng`. */
export function shuffle(rng, items) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = randomInt(rng, i + 1);
    const held = items[i];
    items[i] = items[j];
    items[j] = held;
  }
  return items;
}
