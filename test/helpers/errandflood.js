// Where a cat can get to on foot, and onto which perches by hops of at most `climb` (job sets B3: errandspots, errandhop, errandsniff).
import { isWadeableAt } from '../../src/player.js';
import { groundOf } from '../../src/ground.js';
import { canReach, perchAllowed } from '../../src/climbing.js';
import { placeBudget } from '../../src/placephysics.js';

export const STEP = 0.5;
export const HOP_MAX = 1.4; // the errand's hops, as the Treehouse job's (no skill needed)

/** Every grid cell she can walk to from the spawn (no hops, no swimming). -> { reaches(x, z, r), cells() } */
export function flood(area) {
  const { minX, maxX, minZ, maxZ } = area.bounds;
  const nx = Math.round((maxX - minX) / STEP) + 1, nz = Math.round((maxZ - minZ) / STEP) + 1;
  const ground = groundOf(area);
  const cx = (i) => minX + i * STEP, cz = (j) => minZ + j * STEP;
  const seen = new Uint8Array(nx * nz);
  const si = Math.round((area.spawn.x - minX) / STEP), sj = Math.round((area.spawn.z - minZ) / STEP);
  const stack = [[si, sj]];
  seen[si * nz + sj] = 1;
  while (stack.length) {
    const [i, j] = stack.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q]) continue;
      if (!isWadeableAt(area, cx(p), cz(q)) || !ground.canStep(cx(i), cz(j), cx(p), cz(q))) continue;
      seen[p * nz + q] = 1;
      stack.push([p, q]);
    }
  }
  const reaches = (x, z, r = 0.75) => {
    for (let i = Math.floor((x - r - minX) / STEP); i <= Math.ceil((x + r - minX) / STEP); i++) {
      for (let j = Math.floor((z - r - minZ) / STEP); j <= Math.ceil((z + r - minZ) / STEP); j++) {
        if (i >= 0 && j >= 0 && i < nx && j < nz && seen[i * nz + j] && Math.hypot(cx(i) - x, cz(j) - z) <= r) return true;
      }
    }
    return false;
  };
  const cells = () => {
    const out = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (seen[i * nz + j]) out.push({ x: cx(i), z: cz(j) });
    return out;
  };
  return { reaches, cells };
}

/** The perches an ordinary cat (no skill) gets onto from the ground she can walk, each hop gaining at most HOP_MAX. */
export function reachablePerches(area, cells, place) {
  const ground = groundOf(area);
  const gy = (p) => (ground.flat ? 0 : ground.y(p.x, p.z));
  const budget = { ...placeBudget({}, place), climb: HOP_MAX }; // (the place's own reach: the Moon's is longer)
  const all = (area.perches ?? []).filter((p) => perchAllowed(p, null));
  const got = new Set(all.filter((p) => cells.some((c) => canReach(p, c, 0, budget, gy(p) - gy(c)))));
  for (let grew = true; grew;) {
    grew = false;
    for (const p of all) {
      if (got.has(p)) continue;
      for (const q of got) {
        // standing on q: heights compared in the world
        if (canReach(p, q, q.y, budget, gy(p) - gy(q))) { got.add(p); grew = true; break; }
      }
    }
  }
  return [...got];
}
