// Seeded randomness (mulberry32) so ?seed=N replays the same day and the
// screenshot scenes are repeatable. Helpers keep call sites readable.

export function createRandom(seed) {
  let a = seed | 0;
  function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  random.range = (lo, hi) => lo + random() * (hi - lo);
  random.int = (lo, hi) => lo + Math.floor(random() * (hi - lo + 1));
  random.pick = (list) => list[Math.floor(random() * list.length)];
  random.chance = (p) => random() < p;
  // Weighted pick: weights parallel to list, returns the chosen item.
  random.weighted = (list, weights) => {
    let total = 0;
    for (const w of weights) total += w;
    let roll = random() * total;
    for (let i = 0; i < list.length; i += 1) {
      roll -= weights[i];
      if (roll <= 0) return list[i];
    }
    return list[list.length - 1];
  };
  return random;
}
