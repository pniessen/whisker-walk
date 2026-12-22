// RAILWAY HALT: THE GROUND AND THE WATER (pure: no THREE, no clock, no random). The country floor is level 0; the two platforms and the signal box veranda are raised strips, reached only by the plan's ramps
// (railwayhaltplan.js RAMPS, each no steeper than 1 in 3), and every raised edge is a rim of 0.3 m or more, a wall in both directions (src/ground.js): she can climb them and can never be dropped off them.
import { createGround } from '../ground.js';
import * as P from './railwayhaltplan.js';

/** The pond is a wading pond: the whole of it is the shallow band (no swimming, as in the Temple Garden). */
export const RAILWAYHALT_WATERS = Object.freeze(P.WATERS.map((w) => Object.freeze({ ...w, shallow: 8 })));

export function railwayhaltGroundSpec() {
  const A = P.PLATFORM, F = P.FAR_END, V = P.SIGNAL_BOX.veranda;
  /** @type {{ x0: number, z0: number, x1: number, z1: number, width: number, y0?: number, y1?: number, y?: number }[]} */
  const strips = [
    { x0: A.minX, z0: (A.minZ + A.maxZ) / 2, x1: A.maxX, z1: (A.minZ + A.maxZ) / 2, width: A.maxZ - A.minZ, y: A.y },
    { x0: F.minX, z0: (F.minZ + F.maxZ) / 2, x1: F.maxX, z1: (F.minZ + F.maxZ) / 2, width: F.maxZ - F.minZ, y: F.y },
    { x0: V.minX, z0: V.z, x1: V.maxX, z1: V.z, width: V.w, y: P.SIGNAL_BOX.verandaY },
  ];
  for (const [x0, z0, x1, z1, width, y0, y1] of P.RAMPS) strips.push({ x0, z0, x1, z1, width, y0, y1 });
  return { base: 0, strips };
}
export const createRailwayhaltGround = () => createGround(railwayhaltGroundSpec());
