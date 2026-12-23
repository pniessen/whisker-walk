// TEMPLE GARDEN (Stillwater Garden): the living green (a look pass). Low clipped evergreen shrubs at the tea house's corners, along the pond's banks, beside the gate court and at the fence's foot
// (each solid: a collider the stage returns), and, beyond the mud wall, a ring of far pines and autumn trees so the painted hills have woods in front of them (no collider: no cat goes there).
// Nature kit only (natureplantwoody.js); built by the life (the tier is known there), so nothing here runs at start-up or in build(). Seeded, no clock, no random number: same every time.
import { makeShrub, makeTreeCrown } from './natureplantwoody.js';
import * as P from './templegardenplan.js';
import { rectDist } from './dressing.js';

const hash01 = (/** @type {number} */ i, /** @type {number} */ a, /** @type {number} */ b) => { const v = Math.sin(i * 127.1 + a * 311.7 + b * 74.7) * 43758.5453; return v - Math.floor(v); };

/** The places the shrubs are wanted (before the keep-clear filter): the tea house's front corners, the pond's banks, the gate court's sides, the fence's feet, the grove's edge. */
const WANTED = Object.freeze([
  [6.2, -11.8, 1.0], [6.6, -14.6, 0.85], [27.8, -11.6, 0.9], [9.5, -21.5, 0.8], [24.5, -21.8, 0.8],
  [-11.4, 9.2, 0.9], [-12, -6.8, 0.8], [14.8, 9.4, 0.85], [15.2, -7.2, 0.8], [-6, 9.6, 0.7], [7.5, -7.6, 0.75],
  [-5.2, 23.8, 0.95], [5.4, 23.8, 0.95], [-8.4, 24.6, 0.8], [8.6, 24.4, 0.8],
  [-13.6, 4, 0.85], [-13.6, -10, 0.8], [-14, 18, 0.9], [31, -24.8, 0.9], [2, -24.8, 0.85], [-6, -24.6, 0.8], [10, 2, 0.6],
].map(([x, z, s]) => Object.freeze({ x, z, s })));

const clear = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => P.pathGap(x, z) > r + 0.5 && rectDist(P.POND, x, z) > r + 0.4 && rectDist(P.SAND, x, z) > r + 0.4
  && rectDist(P.MOSS, x, z) > r + 0.2 && !(Math.abs(x - P.VERANDA.x) < P.VERANDA.w / 2 + r + 0.3 && Math.abs(z - P.VERANDA.z) < P.VERANDA.d / 2 + 2 + r)
  && !(Math.abs(x - P.TEA_HOUSE.x) < P.TEA_HOUSE.w / 2 + r + 0.2 && Math.abs(z - P.TEA_HOUSE.z) < P.TEA_HOUSE.d / 2 + r + 0.2)
  && P.templegardenColliders().every((c) => Math.hypot(x - c.x, z - c.z) > c.r + r + 0.4)
  && x > P.TEMPLEGARDEN_BOUNDS.minX + r && x < P.TEMPLEGARDEN_BOUNDS.maxX - r && z > P.TEMPLEGARDEN_BOUNDS.minZ + r && z < P.TEMPLEGARDEN_BOUNDS.maxZ - r
  && Math.hypot(x - P.TEMPLEGARDEN_SPAWN.x, z - P.TEMPLEGARDEN_SPAWN.z) > 3.5;

/** The shrubs that stand clear of every walk, the water, the sand, the moss, the house, the veranda, the spawn and each solid thing: x, z, scale and its collider radius. Same every time. */
export function templegardenShrubs() {
  return WANTED.map((w) => ({ x: w.x, z: w.z, s: w.s, r: Math.round(0.62 * w.s * 100) / 100 })).filter((w) => clear(w.x, w.z, w.r));
}

/** The shrubs' colliders (solid: the cat goes round a bush). */
export const templegardenShrubColliders = () => templegardenShrubs().map((w) => ({ x: w.x, z: w.z, r: w.r }));

/** The far woods: a ring beyond the mud wall, between it and the painted hills (56 m out), pines mostly with a few maples turning. */
export function templegardenFarTrees() {
  const out = /** @type {{ x: number, z: number, scale: number, kind: 'conifer' | 'broadleaf' }[]} */ ([]);
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2 + (hash01(i, 3, 211) - 0.5) * 0.08, ring = 44 + hash01(i, 5, 212) * 8;
    const x = Math.sin(a) * ring * 1.12, z = -Math.cos(a) * ring;
    if (Math.abs(x) < 9 && z > 0) continue; // the way home: the view out of the gate stays open
    out.push({ x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, scale: Math.round((1.5 + hash01(i, 7, 213) * 0.9) * 100) / 100, kind: hash01(i, 9, 214) < 0.72 ? 'conifer' : 'broadleaf' });
  }
  return out;
}

/** The shrubs, on the life's tier, into the life's own group (they sway; held under reduced motion): returns their update and dispose. */
export function addTemplegardenShrubs(/** @type {import('three').Object3D} */ parent, /** @type {{ tier?: unknown, reducedMotion?: boolean }} */ ctx) {
  const tier = /** @type {import('./natureplantbase.js').TierLike} */ (ctx.tier);
  const shrubs = makeShrub({ placements: templegardenShrubs().map((w, i) => ({ x: w.x, z: w.z, scale: w.s, yaw: i * 1.7 })), colours: [0x3f6236, 0x4b6e3c, 0x355830], twig: 0x3a3428, seed: 77, tier, reducedMotion: !!ctx.reducedMotion, keep: 'all' });
  shrubs.object.name = 'templegarden:shrubs';
  parent.add(shrubs.object);
  return { update: shrubs.update, dispose() { parent.remove(shrubs.object); shrubs.dispose(); } };
}

/** The far woods, laid with the stage's static scenery (draw time, inside its withLocalUuids): the far shape of about 40 triangles a tree, still. */
export function addTemplegardenFarWoods(/** @type {import('three').Scene} */ scene) {
  const far = templegardenFarTrees();
  const pines = makeTreeCrown({ kind: 'conifer', placements: far.filter((t) => t.kind === 'conifer'), colours: [0x3d5a3c, 0x46643f, 0x34503a], trunk: 0x4f4236, seed: 79, tier: 'lite', reducedMotion: true, keep: 'all' });
  const maples = makeTreeCrown({ kind: 'broadleaf', placements: far.filter((t) => t.kind === 'broadleaf'), colours: [0xb4532f, 0xc7793a, 0x9a4a2c], trunk: 0x56442f, seed: 81, tier: 'lite', reducedMotion: true, keep: 'all' });
  for (const w of [pines, maples]) w.object.traverse((o) => { o.castShadow = false; }); // outside the wall: no blocky shadows thrown onto it
  pines.object.name = 'templegarden:far-pines'; maples.object.name = 'templegarden:far-maples';
  scene.add(pines.object, maples.object);
  return [pines, maples];
}
