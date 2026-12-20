// =============================================================================
// ALPINE VILLAGE: THE PLAN, as the world builder reads it. The numbers (bounds, spawn, paths, colliders, the scatter, the points of interest, the look) are
// alpinevillageplan.js's, written by the local model; this file only gives them the names the generator's tables expect and adds the ground the walk reads
// (src/ground.js: one long strip, the plan's slope). Pure data and pure functions. North is -z, east is +x, metres.
// =============================================================================

import { createGround } from '../ground.js';
import * as V from './alpinevillageplan.js';

export * from './alpinevillageplan.js';
export const ALPINE_NAME = V.ALPINEVILLAGE_NAME;
/** The plan's bounds, but the north edge is the rock wall's face (the plan's flood treats everything past it as not ground), so she stops a paw's width short of it. */
export const ALPINE_BOUNDS = Object.freeze({ ...V.ALPINEVILLAGE_BOUNDS, minZ: V.ROCK_WALL.z + 0.4 });
export const ALPINE_SPAWN = V.ALPINEVILLAGE_SPAWN;
export const ALPINE_POIS = V.ALPINEVILLAGE_POIS;

const B = V.ALPINEVILLAGE_BOUNDS;
const R = 80; // half the lawn (builder.ground(160)): the ground reads true all the way to its edge, so the grass is never buried or floating there
/** The walk's ground: the slope as one strip (y runs from 0 at the south edge to the plan's rise at the north edge, as slopeY says), flat beyond both ends. */
export const ALPINE_GROUND = createGround({
  base: 0,
  strips: [
    { x0: 0, z0: B.maxZ, y0: 0, x1: 0, z1: B.minZ, y1: V.SLOPE.rise, width: 2 * R },
    { x0: 0, z0: B.minZ, y: V.SLOPE.rise, x1: 0, z1: -R, width: 2 * R },
  ],
  discs: [],
  ceilings: [],
});
export const ALPINE_COLLIDERS = () => V.alpineVillageColliders();
