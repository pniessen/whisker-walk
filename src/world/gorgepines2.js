import { mulberry32, seedFromCode } from '../rng.js';

// A second, finer pass of stand pines on the west top (the Gorge's pines, gorge.js gorgeTrees). The Pine Highlands are
// walkable now: the first pass (a 2 m grid) finds room for fewer pines on the west top, because the Highlands keep room
// to walk and the view point and the needle bed keep the camera out of every canopy. This pass runs after it, on a finer
// grid of its own stream, so no pine of the first pass moves, and adds a pine only where the same rules (the same `fits`)
// let one stand. `kept` is every pine so far ({ x, z }); stand is the stand pines so far, which this appends to.
const CELL = 1.6;
const SHARE = 0.85;
export function moreStandPines({ stand, kept, fits, kindOf, maxStand, y, from = -48, to = 48, minX = -40, maxX = -18 }) {
  const rng = mulberry32(seedFromCode('gorge-pines-more'));
  const r2 = (v) => Math.round(v * 100) / 100;
  for (let gz = from; gz <= to; gz += CELL) {
    for (let gx = minX; gx <= maxX; gx += CELL) {
      const x = r2(gx + (rng() * 2 - 1) * CELL / 2);
      const z = r2(gz + (rng() * 2 - 1) * CELL / 2);
      const scale = r2(1.2 + 0.7 * rng());
      const roll = rng();
      if (roll >= SHARE || stand.length >= maxStand) continue;
      if (kindOf(x, z) !== 'stand' || !fits(x, z, scale, kept)) continue;
      stand.push({ x, z, scale, y });
      kept.push({ x, z });
    }
  }
  return stand;
}
