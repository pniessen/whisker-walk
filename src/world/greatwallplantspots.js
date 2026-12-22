// THE GREAT WALL: BIG PLANTS, WHERE THEY STAND (plain numbers; no three.js, so the first stage can read it). Each spot is one of the plan's own pines (they already have a collider), so the layer adds none:
// a taller kit tree is stood on the spot and the old stacked-cone pine there is hidden (greatwallparts.js draws it in its own meshes). Six old pines in clumps and a lone hill oak at the wall's foot.
import { PINES, FACE_PINES } from './greatwallplan.js';

/** Which of the plan's pines get a taller tree: three clumps of two (one old giant and a younger neighbour each, set where the walk looks along the shoulder) with gaps between them, and the face pine at the wall's foot, west of the Gate, as an oak. Scale 1 is the kit's own size. */
const CONIFERS = Object.freeze([[2, 2.3], [3, 1.7], [9, 1.8], [10, 2.5], [13, 2.2], [14, 1.6]]);
const OAK = Object.freeze({ at: 0, scale: 1.5 });

/** @typedef {{ x: number, z: number, scale: number, kind: 'conifer' | 'broadleaf' }} Spot */
export const BIG_SPOTS = /** @type {readonly Spot[]} */ (Object.freeze([
  ...CONIFERS.map(([i, scale]) => Object.freeze({ x: PINES[i].x, z: PINES[i].z, scale, kind: /** @type {const} */ ('conifer') })),
  Object.freeze({ x: FACE_PINES[OAK.at].x, z: FACE_PINES[OAK.at].z, scale: OAK.scale, kind: /** @type {const} */ ('broadleaf') }),
]));

/** True when the plan's pine at (x, z) is the spot of a taller tree. */
export const isBigSpot = (/** @type {number} */ x, /** @type {number} */ z) => BIG_SPOTS.some((s) => s.x === x && s.z === z);
