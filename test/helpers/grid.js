// grid(items, { keep, sample, seed }): the cases a table test runs. WW_TEST_GRID=full gives every item (the nightly
// run, .github/workflows/nightly-full.yml). Otherwise: the `keep` items (edges, known-bad cases) plus `sample` of the
// rest, chosen by a seeded shuffle, so every machine and every run picks the same ones. Vary `seed` per grid so two
// grids do not sample the same positions. See docs/test-diet.md.

/** @param {string} str */
function hash(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}

/** @param {number} a */
function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * @template T
 * @param {T[]} items
 * @param {{ keep?: T[], sample?: number, seed?: string }} [opts]
 * @returns {T[]}
 */
export function grid(items, { keep = [], sample = 12, seed = 'grid' } = {}) {
  if (process.env.WW_TEST_GRID === 'full') return items.slice();
  const keepSet = new Set(keep);
  const rest = [];
  items.forEach((it, i) => { if (!keepSet.has(it)) rest.push(i); });
  const rand = mulberry32(hash(String(seed))());
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  const chosen = new Set(rest.slice(0, Math.max(0, sample)));
  const out = items.filter((it, i) => keepSet.has(it) || chosen.has(i));
  // Never empty: an empty grid would turn a table test into a silent pass.
  return out.length || !items.length ? out : [items[0]];
}
