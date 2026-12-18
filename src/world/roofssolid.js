// THE ROOFTOPS: what her whole body stays out of (solidwalls.js): the brick walls round the edge, the garden wall over the
// street, the back yards' walls, and every roof's front or side that stands taller than her nose from where she is.
import { BLOCKS, ROOFS_BOUNDS, YARD, YARD_WALLS } from './roofsplan.js';
import { edgeWalls } from './solidwalls.js';

const NOSE = 0.9; // m: a face this far over her feet, or more, meets her head

/** @returns {import('./solidwalls.js').Solid[]} */
export function roofsSolids() {
  const fronts = BLOCKS.flatMap((k) => {
    if (k.kind !== 'flat' && k.kind !== 'pitched') return [];
    const { x0, x1, z0, z1, y } = /** @type {{ x0: number, x1: number, z0: number, z1: number, y: number }} */ (k);
    // (the garages' west end stands against the open fire escape: the wall starts a step in, so the stair is as it was)
    return [{ x0: k.id === 'garages' ? x0 + 0.5 : x0, x1, z0, z1, y1: y - NOSE }];
  });
  return [
    ...edgeWalls(ROOFS_BOUNDS),
    ...fronts,
    ...YARD_WALLS.map((w) => ({ x0: w.x - YARD.half, x1: w.x + YARD.half, z0: w.z0, z1: w.z1, y1: YARD.h - NOSE })),
    { x0: ROOFS_BOUNDS.minX, x1: -30, z0: 2.6, z1: 3, y1: 0.5 }, // the garden's wall over the street
  ];
}
