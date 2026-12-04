// The ways the story's walkers take (the rival, the gathering visitors): straight where nothing is between, else through a
// few given points. "Clear" means off every collider by the walker's width and out of everything a ride sweeps over. Pure.

/** @typedef {{ x: number, z: number }} Spot */
const STEP = 0.2;
const dist = (/** @type {Spot} */ a, /** @type {Spot} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const copy = (/** @type {Spot} */ p) => ({ x: p.x, z: p.z });

/**
 * @param {{ colliders: readonly { x: number, z: number, r: number }[], swept: (x: number, z: number) => boolean, bounds?: { minX: number, maxX: number, minZ: number, maxZ: number } | null }} world
 * @param {number} radius the walker's own
 * @param {readonly Spot[]} nodes
 */
export function createWays(world, radius, nodes) {
  const through = (nodes ?? []).map(copy);
  /** @type {Map<string, boolean>} */
  const known = new Map();
  const free = (/** @type {number} */ x, /** @type {number} */ z) => !world.swept(x, z) && !world.colliders.some((c) => Math.abs(x - c.x) < c.r + radius && Math.hypot(x - c.x, z - c.z) < c.r + radius);
  // (the two ends may touch something: a walker already there is not held for it)
  function clear(/** @type {Spot} */ a, /** @type {Spot} */ b) {
    const d = dist(a, b);
    const n = Math.ceil(d / STEP);
    for (let i = 1; i < n; i++) if (!free(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false;
    return true;
  }
  const joined = (/** @type {number} */ i, /** @type {number} */ j) => {
    const key = i < j ? `${i}:${j}` : `${j}:${i}`;
    let v = known.get(key);
    if (v === undefined) known.set(key, (v = clear(through[i], through[j])));
    return v;
  };

  /** The points to walk through from `from` to `to`, `to` last; null when there is no way. @param {Spot} from @param {Spot} to */
  function find(from, to) {
    if (clear(from, to)) return [copy(to)];
    const n = through.length;
    const best = Array(n).fill(Infinity), back = Array(n).fill(-1), done = Array(n).fill(false);
    for (let i = 0; i < n; i++) if (clear(from, through[i])) best[i] = dist(from, through[i]);
    let end = -1, endCost = Infinity;
    for (;;) {
      let k = -1;
      for (let i = 0; i < n; i++) if (!done[i] && best[i] < (k < 0 ? endCost : best[k])) k = i;
      if (k < 0) break;
      done[k] = true;
      if (best[k] + dist(through[k], to) < endCost && clear(through[k], to)) { endCost = best[k] + dist(through[k], to); end = k; }
      for (let i = 0; i < n; i++) {
        if (done[i]) continue;
        const cost = best[k] + dist(through[k], through[i]);
        if (cost < best[i] && joined(k, i)) { best[i] = cost; back[i] = k; }
      }
    }
    if (end < 0) return null;
    const path = [copy(to)];
    for (let i = end; i >= 0; i = back[i]) path.unshift(copy(through[i]));
    return path;
  }
  return { find, clear, free };
}
