// LIGHTHOUSE POINT: what her whole body stays out of (solidwalls.js), beside the plan's colliders: the lamp room's wall
// and lens, the balcony's rail, the tower's plinth, the keeper's cottage and porch and the garden walls.
// Pure numbers; each is the drawn piece (lighthouseparts.js).
import * as P from './lighthouseplan.js';

/** @returns {import('./solidwalls.js').Solid[]} */
export function lighthouseSolids() {
  const { TOWER: T, PLATEAU_Y: Y0, GALLERY_Y: Y1, LAMP_ROOM: LR, COTTAGE: C, STAIR_TOP_DEG, GALLERY_RAIL: GR } = P;
  const rad = Math.PI / 180;
  const door = Math.asin(LR.doorGap / 2 / LR.r) / rad;
  const at = (/** @type {number} */ deg, /** @type {number} */ r) => ({ x: T.x + r * Math.cos(deg * rad), z: T.z + r * Math.sin(deg * rad) });
  const post = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ y0) => ({ x, z, r0: 0, r1: r, y0, y1: y0 + 1 });
  const up = { y0: Y1, y1: Y1 + 1 };
  const x1 = C.x + C.w / 2; // the cottage's east face, where the porch is
  return [
    // the lamp room: the kerb and glass (the doorway open), its two red jambs, the lens on its pedestal
    { x: T.x, z: T.z, r0: LR.r - 0.12, r1: LR.r + 0.2, gaps: [[LR.door, door]], ...up },
    ...[-1, 1].map((s) => { const q = at(LR.door + s * door, LR.r + 0.05); return post(q.x, q.z, 0.12, Y1); }),
    post(T.x, T.z, 0.58, Y1),
    // the balcony rail, open at the stair's gate, the drop and the railing walk
    { x: T.x, z: T.z, r0: 4.38, r1: 4.5, gaps: [[STAIR_TOP_DEG, 15], [269, 14], [(GR.from + GR.to) / 2, (GR.to - GR.from) / 2 + 11]], ...up },
    // the tower's plinth, at the foot
    post(T.x, T.z, 4.1, Y0),
    // the cottage (its three circles let her into the corners) and the porch's two posts
    { x0: x1 - C.w - 0.08, x1: x1 + 0.08, z0: C.z - C.d / 2 - 0.08, z1: C.z + C.d / 2 + 0.08, y0: Y0, y1: Y0 + 1 },
    post(x1 + 1.96, C.z - 1.29, 0.09, Y0),
    post(x1 + 1.96, C.z + 1.29, 0.09, Y0),
    // the garden's drystone walls
    ...P.GARDEN_WALLS.map((w) => ({ x0: Math.min(w.x0, w.x1) - 0.4, x1: Math.max(w.x0, w.x1) + 0.4, z0: Math.min(w.z0, w.z1) - 0.4, z1: Math.max(w.z0, w.z1) + 0.4, y0: Y0, y1: Y0 + 1 })),
  ];
}
