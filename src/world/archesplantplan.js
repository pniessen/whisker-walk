// ARCHES beauty pass: WHERE THE BIG PLANTS GROW. Pure data and pure functions (no THREE, no clock, no Math.random). A red-rock desert of slickrock and sandstone grows what the Colorado Plateau really grows
// where soil is a crack or a lee: Utah juniper (old, twisted, with a bleached dead limb; young and narrow), two-needle pinyon pine (a round dark dome), the grey skeleton of a dead juniper, cliffrose (a
// tall pale-blossomed shrub) and banana yucca (a rosette of blades and a tall cream spike). They stand where such plants take root: in the cracks along a sandstone fin's crest and flank, in the lee of a
// fallen stone, at the foot of Balanced Rock and the arches, on the north wall's top and beyond the rim (outside the walkable bounds). No new collider is added: every trunk inside the bounds stands
// INSIDE a circle the plan's archesColliders() already has (a fin, a stone, a foot), so she cannot stand in a trunk; every trunk beyond the bounds is not walkable at all. Nothing sacred, no words.
import * as P from './archesplan.js';
import { hash01 } from './hashmath.js';

/** @typedef {'juniper' | 'young' | 'pinyon' | 'snag' | 'cliffrose' | 'yucca'} PlantKind */
/** @typedef {{ kind: PlantKind, x: number, z: number, y: number, scale: number, yaw: number, seed: number, far: boolean }} PlantSpot */

const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const freeze = Object.freeze;

/** The height of fin `i` at `dx` metres from its ridge line (the same height drawFins gives it: archesstageb.js). */
export function finTop(/** @type {number} */ i, /** @type {number} */ dx) {
  const f = P.FINS[i], h = P.FIN_MAZE.height * (0.92 + hash01(f.x, i, 11) * 0.16);
  return h * Math.sqrt(Math.max(0, 1 - (dx / f.r) ** 2));
}

/** [fin, z, dx from the ridge, kind, scale]: the fins' cracks. Keeps 3 m off the maze's ends (the wren's spots) and the Peek Window. */
const ON_FINS = /** @type {[number, number, number, PlantKind, number][]} */ ([
  [0, -5, -0.4, 'juniper', 1.35], [1, -2, 0.3, 'pinyon', 1.25], [2, 3, -0.3, 'juniper', 1.5],
  [4, 1, 0.2, 'snag', 1.3], [5, -4, 0.35, 'juniper', 1.3],
]);

/** The north wall's top (a 4 m half-round rise at z = minZ - 4.4): its crest, seen from the path. */
const WALL = /** @type {[number, PlantKind][]} */ ([[-41, 'juniper'], [-31, 'pinyon'], [-21, 'young'], [-11, 'juniper'], [26, 'pinyon']]);
/** Beyond the south, east and west rims: x, z, kind (the south rim rocks stand at maxZ + 1.5, the east at maxX + 1.5; the west is the rising slope). */
const BEYOND = /** @type {[number, number, PlantKind, number][]} */ ([[-30, 46.5, 'juniper', 1.5], [54.5, -22, 'juniper', 1.6], [-58, 20, 'pinyon', 1.4]]);

/** The west slope's height at x (archesstageb.js: a plane at minX - 7, 1.4 m up, tilted 0.2 rad). */
const slopeY = (/** @type {number} */ x) => 1.4 - 0.2031 * (x - (P.ARCHES_BOUNDS.minX - 7));

/** Kinds that grow in the lee of a fallen stone, in turn. */
const LEE = /** @type {PlantKind[]} */ (['juniper', 'cliffrose', 'yucca']);

/** Every big plant of the place: where, what, how big. Seeded by position only. */
export function archesPlantSpots() {
  /** @type {PlantSpot[]} */ const out = [];
  const put = (/** @type {PlantKind} */ kind, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ y, /** @type {number} */ scale, /** @type {boolean} */ far = false) =>
    out.push(freeze({ kind, x: round2(x), z: round2(z), y: round2(y), scale: Math.round(scale * (0.92 + hash01(x, z, 21) * 0.16) * 1000) / 1000, yaw: round2(hash01(x, z, 22) * 6.283), seed: Math.floor(hash01(x, z, 23) * 9999) + 1, far }));
  for (const [i, z, dx, kind, s] of ON_FINS) put(kind, P.FINS[i].x + dx, z, finTop(i, Math.abs(dx)) - 0.3, s);
  const wallZ = P.ARCHES_BOUNDS.minZ - 4.4;
  WALL.forEach(([x, kind], i) => put(kind, x, wallZ - 0.5, 4 * Math.sqrt(1 - (0.5 / 3.8) ** 2) - 0.25, 1.2 + (i % 3) * 0.15, true)); // the crest, seen from the path
  for (const [x, z, kind, s] of BEYOND) put(kind, x, z, x < P.ARCHES_BOUNDS.minX ? slopeY(x) - 0.2 : -0.1, s, true);
  const BR = P.BALANCED_ROCK;
  put('cliffrose', BR.x + 1.5, BR.z + 0.4, 0, 1.4); // a shrub at the pedestal's foot: inside its 1.6 m circle
  P.bowlRim().filter((r) => r.z < P.BOWL.z - 3).sort((a, b) => b.r - a.r).slice(0, 2).forEach((r, i) => put(i ? 'pinyon' : 'juniper', r.x + 0.1, r.z - 0.1, 0, 1.3)); // the bowl's far rim: a rim rock's lee (inside its collider), seen across the bowl from the path
  [...P.stones()].sort((a, b) => P.pathGap(a.x, a.z) - P.pathGap(b.x, b.z)).slice(0, LEE.length).forEach((s, i) => { // the lee of the three stones nearest a path: the trunk stands inside its collider (0.5 * s)
    const kind = LEE[i % LEE.length], a = hash01(s.x, s.z, 24) * 6.283, d = 0.12 * s.s;
    put(kind, s.x + Math.cos(a) * d, s.z + Math.sin(a) * d, 0, kind === 'yucca' ? 1.5 : kind === 'cliffrose' ? 1.5 : 1.1 + (i % 3) * 0.12);
  });
  return out;
}

/** Whether the spot's trunk stands inside one of the circles the plan already makes solid (the plants add none). */
export function insideSolid(/** @type {{ x: number, z: number }} */ p) {
  return P.archesColliders().some((c) => Math.hypot(p.x - c.x, p.z - c.z) <= c.r);
}

/** LOW keeps the half with the lowest hash of its place; LITE none; HIGH all. */
export function keepForTier(/** @type {PlantSpot[]} */ spots, /** @type {'high' | 'low' | 'lite'} */ tier) {
  if (tier === 'lite') return [];
  if (tier === 'high') return spots;
  const order = spots.map((s, i) => ({ i, h: hash01(s.x, s.z, 91) })).sort((a, b) => a.h - b.h || a.i - b.i);
  const keep = new Set(order.slice(0, Math.floor(spots.length / 2)).map((o) => o.i));
  return spots.filter((_s, i) => keep.has(i));
}
