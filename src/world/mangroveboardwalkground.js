// MANGROVE BOARDWALK: THE GROUND. The walk reads shapes (src/ground.js): the Landing's sand at 0, a ramp up to the planks at 1.6, every plank path a level strip, the three platforms (Heron Bend, Fork, Stilt Hut) level discs,
// a root top in each span a disc (a chain she walks from plank to plank, slice 1: the hop itself is a later slice), two stairs down to the mud-flat ribbon (0.4) and the ribbon itself. Everything else is a drop (a wall to her), so
// she cannot walk into the water or off the planks: nothing drops her. The numbers are all mangroveboardwalkplan.js's.
import { createGround } from '../ground.js';
import * as P from './mangroveboardwalkplan.js';

export const FLOOR = -40; // the drop beyond every shape (never standable: a rim over 0.3 m is a wall to her)
export const LANDING_R = 7; // the sand disc round the spawn
export const RAMP = Object.freeze({ x0: -46, x1: -41 }); // the sand rises to the planks over 5 m: 1.6 / 5 = 0.32, under the 1 in 3 limit
export const STAIR_RUN = 0.8; // a stair starts this far from the plank line's centre (its edge) and ends on the ribbon
export const STAIR_W = 1.4;
export const RIBBON_W = 3;
export const ROOT_TOP = 1.55; // a root top: a hand under the planks
export const HUT_R = 4.5;
export const FORK_R = 2.4;
const S = P.STILT_HUT, H = P.HERON_BEND, F = P.FORK, DY = P.DECK_Y;

/** Where each stair runs: from its plank end (z = STAIR_RUN) down to the ribbon (z = its z + 2.2). */
export const stairRuns = () => P.MUD_FLAT.stairs.map(([x, z]) => ({ x, z0: STAIR_RUN, z1: z + 2.2 }));

export function mangroveGroundSpec() {
  /** @type {{ x0: number, z0: number, x1: number, z1: number, width: number, y0?: number, y1?: number, y?: number }[]} */
  const strips = [];
  /** @type {{ x: number, z: number, r: number, y: number }[]} */
  const discs = [{ x: P.MANGROVEBOARDWALK_SPAWN.x, z: P.MANGROVEBOARDWALK_SPAWN.z, r: LANDING_R, y: 0 }];
  strips.push({ x0: RAMP.x0, z0: 0, x1: RAMP.x1, z1: 0, width: 2.6, y0: 0, y1: DY });
  for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) {
    const first = ax === -52 && az === 0; // the head of the walk is the sand and the ramp: the planks start where the ramp ends
    strips.push({ x0: first ? RAMP.x1 : ax, z0: az, x1: bx, z1: bz, width: g.w, y: DY });
  }
  strips.push({ x0: H.x - H.platform.w / 2, z0: H.z, x1: H.x + H.platform.w / 2, z1: H.z, width: H.platform.d, y: DY });
  discs.push({ x: F.x, z: F.z, r: FORK_R, y: DY }, { x: S.x, z: S.z, r: HUT_R, y: DY });
  for (const sp of P.SPANS) for (const [x, z] of [...sp.lowRoots, ...sp.highRoots]) discs.push({ x, z, r: P.ROOT_R, y: ROOT_TOP });
  for (const s of stairRuns()) strips.push({ x0: s.x, z0: s.z0, x1: s.x, z1: s.z1, width: STAIR_W, y0: DY, y1: P.MUD_FLAT.y });
  const R = P.MUD_FLAT.ribbon;
  for (let i = 0; i + 1 < R.length; i++) strips.push({ x0: R[i][0], z0: R[i][1], x1: R[i + 1][0], z1: R[i + 1][1], width: RIBBON_W, y: P.MUD_FLAT.y });
  return { base: FLOOR, strips: strips.filter((s) => s.x0 !== s.x1 || s.z0 !== s.z1), discs, ceilings: [] };
}
export const MANGROVE_GROUND = createGround(mangroveGroundSpec());
