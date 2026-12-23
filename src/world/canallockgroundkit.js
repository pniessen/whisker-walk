// Canal Lock: the painted ground (the shared nature kit's ground, src/world/natureground*.js), second round of the ground-texture pass. The meadow was a smooth flat green with lone clumps of tall grass on it:
// now the whole floor, edge to edge, carries a medium grass grain (blades and tussocks, read by world x and z, with no new draw call and no triangles): the lawn's own mesh and the terrace's grass (the upper towpath's
// banks, the slope, the lawn beside the stairs, the north ramp) get the kit's painted meadow in place of their flat vertex colours. The colours stay the place's own grey-green (0x78985f) with the old tint's drifts
// (lusher by the water, drier in broad drifts), damp moss at the pounds' edges, leaf-litter round the willows' feet and a dry, trodden verge along the paths. The paths themselves are the calmest, clearest strip.
// Part of the lazy stage (canallockstageb.js); nothing here runs at start-up. LOW has less grain, LITE the colours only. Nothing moves, so reduced motion is the same picture.
import { Box3, PlaneGeometry } from 'three';
import * as P from './canallockplan.js';
import { makePaintedGround } from './naturegroundmat.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
/** The distance from (x, z) to a rectangle (negative inside). */
const rectGap = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, /** @type {number} */ x, /** @type {number} */ z) => {
  const dx = Math.max(r.minX - x, x - r.maxX), dz = Math.max(r.minZ - z, z - r.maxZ);
  return dx > 0 || dz > 0 ? Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) : Math.max(dx, dz);
};
/** The canal's edge: the two pounds' rectangles (negative inside the water). */
const waterGap = (/** @type {number} */ x, /** @type {number} */ z) => Math.min(rectGap(P.POUNDS.lower, x, z), rectGap(P.POUNDS.upper, x, z));
const TREES = P.willows().map((t) => ({ x: t.x, z: t.z, r: Math.round(0.45 * t.s * 100) / 100 }));

/** The recipe (the box is the mesh's own extent, set where it is used): the meadow in the place's grey-green, with this world's zones. */
export const CANALLOCK_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('meadow'),
  size: 512,
  seed: 41,
  colours: Object.freeze([0x7da058, 0x739651, 0x86a85e, 0x809f55]), // the meadow's own grey-green, not the kit's brighter default
  paths: Object.freeze(P.PATHS.map((g) => Object.freeze({ w: g.w * 0.45, segs: g.segs.map(([a, b, c, d]) => { const l = Math.hypot(c - a, d - b), k = 0.8 / l; return [a + (c - a) * k, b + (d - b) * k, c - (c - a) * k, d - (d - b) * k]; }) }))), // the trails and paths are drawn over the floor: the kit gets only a narrow, short core of each, so no wide worn halo shows past their edges
  water: waterGap,
  trees: TREES,
  zones: /** @type {Zone[]} */ ([
    { near: 'noise', scale: 16, within: 0.62, ground: 'straw', amount: 0.2, modeAmount: 0, wobble: 3 }, // broad drifts of drier turf
    { near: 'noise', scale: 6, within: 0.66, ground: 'turf', amount: 0.3, modeAmount: 0 }, // lusher patches
    { near: (x, z) => waterGap(x, z), from: 0, within: 6, ground: 'moss', amount: 0.3, modeAmount: 0, wobble: 2 }, // the greener grass by the water
  ]),
  grain: 0.7, // a medium grass grain over the whole lawn (the kit scales it 0.7 at HIGH, 0.5 at LOW, none at LITE)
});

/**
 * Paints the lawn and the terrace's grass. `quality`: 'low' | 'high' (LITE: no grain, the kit shows the colours only). Returns the handles ([] when there is nothing to paint).
 * @param {import('three').Scene} scene @param {import('./naturegroundmat.js').TierLike} tier
 */
export function paintCanalLockGround(scene, tier) {
  /** @type {import('three').Mesh[]} */ const meshes = [];
  scene.traverse((o) => { const m = /** @type {import('three').Mesh} */ (o); if (m.isMesh && ((m.userData.ground && !m.userData.trail) || m.name === 'canallock:grass')) meshes.push(m); });
  return meshes.map((mesh) => {
    mesh.updateWorldMatrix(true, false);
    const bb = new Box3().setFromObject(mesh), box = { minX: bb.min.x, maxX: bb.max.x, minZ: bb.min.z, maxZ: bb.max.z }; // the mesh's extent in the world (the lawn is a plane turned flat)
    const p = makePaintedGround({ ...CANALLOCK_GROUND_RECIPE, box, onto: mesh, tier, key: `canallock:${mesh.name}` });
    const old = mesh.geometry;
    if (old.type !== 'PlaneGeometry') return p;
    // the lawn was cut into 8,192 triangles to carry its vertex tint; the painted floor is read by world x and z, so two triangles hold it (the old cut and its colours come back on dispose)
    const { width, height } = /** @type {import('three').PlaneGeometry} */ (old).parameters;
    mesh.geometry = new PlaneGeometry(width, height, 1, 1);
    const dispose = p.dispose;
    return { ...p, dispose() { if (mesh.geometry !== old) { mesh.geometry.dispose(); mesh.geometry = old; } dispose(); } };
  });
}
