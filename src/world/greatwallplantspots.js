// THE GREAT WALL: BIG PLANTS, WHERE THEY STAND (plain numbers; no three.js, so the first stage can read it). EVERY pine seen from the path is one of the kit's trees, so no old stacked-cone pine stands beside a new one:
// the shoulder's own pines (each already has a collider, so the layer adds none) in two sizes of drawing (the kit's full shape for twelve of them in three clumps beside the path, its LOW shape for the rest and for the
// hills behind), the face pine at the wall's foot as a hill oak, and a thinned backdrop of far pines in clumps with gaps. greatwallparts.js draws the old pines in their own meshes, which the layer hides while it lives.
import { PINES, FACE_PINES } from './greatwallplan.js';
import { hash01 } from './hashmath.js';

/** The plan's pines that get the kit's full shape, with their scale (1 is the kit's own 5 m): four clumps with gaps between them, the arrival group first (the walk starts at the west end), past the two pines right behind the spawn's camera (a big crown there filled the arrival view). */
const FULL = Object.freeze([[4, 1.9], [5, 1.5], [2, 2.3], [3, 1.7], [6, 1.6], [7, 2.0], [9, 1.8], [10, 2.5], [13, 2.2], [14, 1.6], [17, 1.7], [18, 2.1]]);
const OAK = Object.freeze({ at: 0, scale: 1.5 });
/** The kit keeps a plant in its LOW shape by this hash of the place (natureplantbase.js: `hash01(x, z, seed + 91) < 0.5`); a far tree is moved a hand's breadth until it is kept, so none is dropped. */
export const FAR_SEED = 13;
const kept = (/** @type {number} */ x, /** @type {number} */ z) => hash01(x, z, FAR_SEED + 91) < 0.5;
const settle = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ step) => { for (let k = 0; k < 40; k++) { const sx = x + ((k + 1) >> 1) * step * (k & 1 ? 1 : -1); if (kept(sx, z)) return Math.round(sx * 100) / 100; } return x; };

/** @typedef {{ x: number, z: number, scale: number, kind: 'conifer' | 'far' | 'broadleaf' }} Spot */
/** The shoulder's trees: each stands on one of the plan's pines (a collider is already there; the far ones step at most 0.2 m aside, inside it). */
const SHOULDER = /** @type {Spot[]} */ ([]);
PINES.forEach((p, i) => {
  const full = FULL.find((f) => f[0] === i);
  if (full) SHOULDER.push({ x: p.x, z: p.z, scale: full[1], kind: 'conifer' });
  else SHOULDER.push({ x: settle(p.x, p.z, 0.02), z: p.z, scale: Math.round((p.s * 1.15 + hash01(p.x, p.z, 5) * 0.25) * 100) / 100, kind: 'far' });
});
FACE_PINES.forEach((p, i) => { if (i !== OAK.at) SHOULDER.push({ x: settle(p.x, p.z, 0.02), z: p.z, scale: 1.15 + 0.1 * i, kind: 'far' }); });

/** The hills behind: the old backdrop's grid, thinned into clumps with gaps (a cell is kept when its patch of hill is wooded, rarely otherwise), each far tree moved until the kit keeps it. Not walkable, as before. */
const HILL = /** @type {Spot[]} */ ([]);
for (let gx = -58; gx <= 58; gx += 5.5) for (let gz = 27; gz <= 46; gz += 5) {
  const x = gx + (hash01(gx, gz, 1) - 0.5) * 4, z = gz + (hash01(gx, gz, 2) - 0.5) * 3, wooded = hash01(Math.floor(gx / 17), Math.floor(gz / 11), 7) < 0.5;
  if (hash01(gx, gz, 6) > (wooded ? 0.46 : 0.05)) continue;
  HILL.push({ x: settle(Math.round(x * 100) / 100, Math.round(z * 100) / 100, 0.1), z: Math.round(z * 100) / 100, scale: Math.round((1 + hash01(gx, gz, 4) * 0.7) * 100) / 100, kind: 'far' });
}

export const BIG_SPOTS = /** @type {readonly Spot[]} */ (Object.freeze([
  ...SHOULDER.map((s) => Object.freeze(s)),
  Object.freeze({ x: FACE_PINES[OAK.at].x, z: FACE_PINES[OAK.at].z, scale: OAK.scale, kind: /** @type {const} */ ('broadleaf') }),
  ...HILL.map((s) => Object.freeze(s)),
]));

/** True when the plan's pine at (x, z) is drawn by the plants layer (every shoulder and face pine is; the far ones may stand a hand's breadth off). */
export const isBigSpot = (/** @type {number} */ x, /** @type {number} */ z) => [...PINES, ...FACE_PINES].some((p) => p.x === x && p.z === z);
