// The Zinc Quays, the tower's lawn (stage b): the long lawn west of the garden, its gravel walks, the clipped trees in rows,
// the low hedges round it, and the river with its walls and the far quay run on west under the tower. Every place is
// paristowerplan.js's. Plain geometry merged into the stage's kit buckets; no light, no emissive, no random number.
import * as THREE from 'three';
import * as b from './builder.js';
import * as K from './hollowkit.js';
import * as T from './paristowerplan.js';
import * as P from './parisplan.js';
import { box } from './pariskit.js';
import { tintGround } from './dressing.js';
import { addTrails } from './pathribbon.js';
import { hash01 } from './hashmath.js';

const STONE = 0xb7a98c, COPING = 0xd8cdb0, HEDGE = 0x557f42, CLIPPED = 0x6a8f4a, TRUNK = 0x8a7a62;
/** The ground the lawn adds, west of the town's 120 m square (builder.ground(120) covers -60..60). */
export const LAWN_GROUND = Object.freeze({ minX: -140, maxX: -60, minZ: -62, maxZ: 40 });
const FAR_W = 150; // the river and its walls run on into the haze past the lawn's end

/** A soft mottle, the town lawn's own (paris.js parisGroundTint away from its gravel and stone): the lawn reads as one ground. */
const mottle = (/** @type {number} */ x, /** @type {number} */ z) => { const m = 0.95 + 0.05 * Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * Math.cos(z * 0.27 - x * 0.13); return [m, m, m]; };

/** More of the town's ground under the lawn: the town lawn's own surface, uvs and macro patches carried on (builder.groundPatch).
 *  Called before the town lawn is painted (parisground.js), so the patch keeps the plain grass and never the painted box. */
export function drawLawnGround(/** @type {THREE.Scene} */ scene) {
  const lawn = /** @type {THREE.Mesh<THREE.PlaneGeometry> | undefined} */ (scene.children.find((c) => /** @type {THREE.Mesh} */ (c).isMesh && c.userData.ground && !c.userData.trail));
  if (!lawn) return;
  const patch = b.groundPatch(lawn, LAWN_GROUND, { surface: 'grass' });
  patch.material = /** @type {THREE.Material} */ (lawn.material).clone();
  patch.name = 'parisb:lawnground';
  patch.userData.lawnPatch = true;
  patch.updateMatrix();
  tintGround(patch, mottle);
  patch.receiveShadow = true;
  scene.add(patch);
}

/** A clipped tree: a straight pale trunk and a square-cut crown, the trimmed limes of a formal walk. */
function clipped(/** @type {K.Kit} */ kit, /** @type {import('./pariskit.js').PMats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s) {
  const shade = hash01(x, z, 3) - 0.5;
  kit.put('lawntrees', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.16 * s, 0.24 * s, 2.6 * s, 6), x, 1.3 * s, z), TRUNK, shade));
  kit.put('lawntrees', M.paint, K.paint(K.place(new THREE.BoxGeometry(2.8 * s, 2.5 * s, 2.8 * s), x, 3.7 * s, z), CLIPPED, shade));
  kit.put('lawntrees', M.paint, K.paint(K.place(new THREE.BoxGeometry(2.3 * s, 0.5 * s, 2.3 * s), x, 5.2 * s, z), CLIPPED, shade + 0.3));
}

/** The lawn: the clipped trees, the hedges round it, two benches on the walk, the river run on west and the old west wall shortened
 *  to the quays (the garden's edge is open now: the lime trees stand in the lawn, with the walk through their gap). */
export function drawLawn(/** @type {K.Kit} */ kit, /** @type {import('./pariskit.js').PMats} */ M, /** @type {THREE.Scene} */ scene) {
  const L = T.LAWN, R = P.RIVER;
  for (const t of T.clippedTrees()) clipped(kit, M, t.x, t.z, t.s);
  box(kit, M, 'lawnhedge', (L.minX + -46) / 2 - 0.6, 0, L.minZ - 1.2, -46 - L.minX + 2.4, 1.6, 1.6, HEDGE); // north
  box(kit, M, 'lawnhedge', L.minX - 1.2, 0, (L.minZ + L.maxZ) / 2, 1.6, 1.6, L.maxZ - L.minZ + 2.4, HEDGE); // west
  box(kit, M, 'lawnhedge', -46.8, 0, (L.minZ - 1.2 + -37.4) / 2, 1.6, 1.6, -37.4 - L.minZ + 1.2, HEDGE); // the jog to the garden's own north hedge
  for (const [x, z] of T.LAWN_BENCHES) { // two benches facing the walk
    const side = z < -30 ? -1 : 1;
    box(kit, M, 'lawnbench', x, 0.42, z, 1.8, 0.08, 0.5, 0x2f6b4a);
    box(kit, M, 'lawnbench', x, 0.5, z + side * 0.25, 1.8, 0.5, 0.06, 0x2f6b4a);
    for (const dx of [-0.75, 0.75]) box(kit, M, 'lawnbench', x + dx, 0, z, 0.08, 0.42, 0.44, 0x3b4a44);
  }
  // the river, its north wall with the coping, the parapet and a strip of far quay, from the town's edge (x -60) west into the haze
  const x0 = -FAR_W, x1 = -60, cx = (x0 + x1) / 2, w = x1 - x0;
  kit.put('lawnwater', M.water, K.paint(K.place(new THREE.PlaneGeometry(w, R.maxZ - R.minZ), cx, 0.06, (R.minZ + R.maxZ) / 2, { pitch: -Math.PI / 2 }), P.LOOK.water), { noCast: true });
  kit.put('lawnwater', M.water, K.paint(K.place(new THREE.PlaneGeometry(w, 4), cx, 0.07, -5, { pitch: -Math.PI / 2 }), 0xc3cbb6), { noCast: true });
  box(kit, M, 'lawnstone', cx, 0, P.NORTH_WALL.z, w, 1, 0.8, STONE);
  box(kit, M, 'lawnstone', cx, 1, P.NORTH_WALL.z, w, 0.1, 0.96, COPING);
  box(kit, M, 'lawnstone', cx, 0, P.PARAPET.z - 0.375, w, P.SHELF.h, 1.45, 0x8f8470);
  box(kit, M, 'lawnstone', cx, 0, 22, w, P.LEVELS.quayY, 40, STONE);
  for (const [a, c] of T.LAWN_SIDE_WALKS) box(kit, M, 'lawnstone', a, 0, c < -40 ? L.minZ - 0.4 : -12.9, 1.6, 0.25, 0.4, COPING); // a flush step-stone where each side walk meets its edge (paw-high: walked over)
  addTrails(scene, [{ w: 3, segs: T.LAWN_WALK.map((s) => [...s]) }, { w: 2, segs: T.LAWN_SIDE_WALKS.map((s) => [...s]) }], { look: 'gravel', surface: 'sand', color: P.LOOK.path }, 'parislawn', { edge: 1000, extend: 0 });
}
