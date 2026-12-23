// Harvest Hollow, stage b: the apple orchard (twelve round trees, their apples and a few fallen), the pumpkin patch, the scarecrow, Burdock's burrow under the great oak and the leaf piles.
// Fills ST.b when it loads (hollowstages.js); hollow.js calls draw(scene) inside its own withLocalUuids. Plain geometry, merged by colour into a handful of meshes.
import * as THREE from 'three';
import { ST } from './hollowstages.js';
import * as P from './hollowplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/hollow.js';
import { createHollowLife } from './hollowlife.js'; import * as RB from './hollowrockbark.js'; import * as LM from './hollowlandmark.js'; import * as FV from './hollowfirstview.js'; import * as HG from './hollowground.js'; import * as W from './hollowwind.js'; import * as LC from './hollowlight.js'; import { withCorners } from './hollowcorners.js'; import { withBigTrees, appleSpots } from './hollowtrees.js'; // the rock-and-bark, landmark, first-view, ground and light-and-colour beauty passes

const APPLE = 0xc8352a, APPLE_FALLEN = 0xb02e26;
const PUMPKIN = [0xe8791f, 0xdd6a1a, 0xf08a2c, 0xd45f18];

function drawOrchard(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {K.Kit} */ spare, /** @type {K.Kit} */ hang) {
  P.orchardTrees().forEach((t, i) => {
    K.autumnTree(spare, M, t.x, t.z, t.s, i % 3 === 1 ? 0x8aa23c : 0x9bae44, hash01(t.x, t.z, 3), { leafy: 3 }); // the spare: the plain tree, hidden because the nature kit draws every tree on every setting (hollowtrees.js)
    for (const a of appleSpots(i)) hang.put('apples', M.paint, K.paint(K.place(new THREE.IcosahedronGeometry(0.1, 0), a.x, a.y, a.z), APPLE, a.tone)); // on the kit crown's own leaves, HIGH only (hollowtrees.js)
    for (let a = 0; a < 3; a++) { // fallen, in the grass under it
      const ang = hash01(t.x, t.z, 100 + a) * Math.PI * 2, rr = 0.9 + hash01(t.x, t.z, 110 + a) * 1.1;
      kit.put('apples', M.paint, K.paint(K.place(new THREE.IcosahedronGeometry(0.1, 0), t.x + Math.cos(ang) * rr, 0.1, t.z + Math.sin(ang) * rr), APPLE_FALLEN, 0));
    }
  });
}

function drawPatch(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const p of P.pumpkins()) {
    const col = PUMPKIN[Math.floor(p.tone * PUMPKIN.length) % PUMPKIN.length];
    kit.put('pumpkins', M.paint, K.paint(K.place(new THREE.SphereGeometry(p.r, 9, 6), p.x, p.r * 0.72, p.z, { sy: 0.78 }), col, p.tone * 2 - 1));
    kit.put('stems', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.035, 0.05, p.r * 0.5, 5), p.x, p.r * 1.35, p.z), 0x5a6a2a, 0));
    kit.put('stems', M.paint, K.paint(K.place(new THREE.PlaneGeometry(p.r * 1.6, 0.16), p.x + p.r * 0.8, 0.04, p.z + 0.05, { pitch: -Math.PI / 2, yaw: p.tone * 3 }), 0x6d7f33, 0)); // a curl of vine on the soil
  }
}

function drawScarecrow(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const { x, z, yaw } = P.SCARECROW;
  const at = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ dx, /** @type {number} */ y, /** @type {number} */ dz, o = {}) => K.place(g, x + dx * Math.cos(yaw) + dz * Math.sin(yaw), y, z - dx * Math.sin(yaw) + dz * Math.cos(yaw), { yaw, ...o }); // offsets turn with the figure
  kit.put('wood', M.paint, K.paint(at(new THREE.CylinderGeometry(0.05, 0.06, 2.3, 6), 0, 1.15, 0), 0x6b4a2e, 0));
  kit.put('wood', M.paint, K.paint(at(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 6), 0, 1.7, 0, { roll: Math.PI / 2 }), 0x6b4a2e, 0)); // the crossbar
  kit.put('cloth', M.paint, K.paint(at(new THREE.BoxGeometry(0.55, 0.85, 0.3), 0, 1.45, 0), 0x3f6a8c, 0)); // a blue coat
  kit.put('cloth', M.paint, K.paint(at(new THREE.BoxGeometry(1.5, 0.28, 0.24), 0, 1.72, 0), 0xb8402c, 0)); // red sleeves
  kit.put('straw', M.paint, K.paint(at(new THREE.SphereGeometry(0.22, 8, 6), 0, 2.15, 0.02), 0xe6cf8a, 0)); // the sack head
  kit.put('hat', M.paint, K.paint(at(new THREE.CylinderGeometry(0.46, 0.46, 0.05, 10), 0, 2.33, 0), 0x7a5430, 0));
  kit.put('hat', M.paint, K.paint(at(new THREE.ConeGeometry(0.26, 0.42, 9), 0, 2.58, 0), 0x7a5430, 0));
  kit.put('straw', M.paint, K.paint(at(new THREE.ConeGeometry(0.1, 0.4, 5), 0.8, 1.55, 0, { roll: Math.PI }), 0xe6cf8a, 0)); // straw out of the sleeves
  kit.put('straw', M.paint, K.paint(at(new THREE.ConeGeometry(0.1, 0.4, 5), -0.8, 1.55, 0, { roll: Math.PI }), 0xe6cf8a, 0));
  kit.put('straw', M.paint, K.paint(at(new THREE.ConeGeometry(0.12, 0.36, 5), 0, 0.9, 0.15, { roll: Math.PI }), 0xe6cf8a, 0));
  kit.put('dark', M.paint, K.paint(at(new THREE.SphereGeometry(0.035, 5, 4), -0.08, 2.18, 0.2), 0x2a1c14, 0));
  kit.put('dark', M.paint, K.paint(at(new THREE.SphereGeometry(0.035, 5, 4), 0.08, 2.18, 0.2), 0x2a1c14, 0));
}

function drawBurrow(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {K.Kit} */ spare) {
  const B = P.BURROW, O = P.GREAT_OAK;
  kit.put('mound', M.paint, K.paint(K.place(new THREE.SphereGeometry(B.r, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), B.x, 0, B.z, { sy: 0.72 }), 0x8a9a3e, 0));
  kit.put('mound', M.paint, K.paint(K.blob(B.x + 1.1, 0.5, B.z - 0.6, 1.0, 11), 0x9aa648, 0.5)); // grass tufts and roots over it
  const dz = B.z + B.r * 0.86; // the door's centre on the mound's south face
  // the round door itself (a plank door on the mound's slope, in its timber lining) is hollowlandmark.js, on every setting
  // (the old flat disc and ring were half buried in the mound)
  kit.put('wood', M.paint, K.paint(K.place(new THREE.BoxGeometry(1.5, 0.08, 0.5), B.x, 0.04, dz + 0.55), 0x7a5430, 0)); // a doorstep plank
  for (let i = 0; i < 5; i++) kit.put('acorns', M.paint, K.paint(K.place(new THREE.SphereGeometry(0.08, 6, 4), B.x + 0.95 + (i % 3) * 0.17, 0.08, dz + 0.6 + Math.floor(i / 3) * 0.18), 0x9a6a30, 0)); // acorns on the step
  // the great oak: gold, tall and broad, a trunk too wide to see round
  K.autumnTree(spare, M, O.x, O.z, O.s, 0xe0a830, 0.3, { leafy: 4 }); // the spare (hollowtrees.js hides it where the nature kit draws the oak)
}

function drawLeafPiles(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.LEAF_PILES.forEach((p, i) => {
    for (let k = 0; k < 3; k++) {
      const ang = (k / 3) * Math.PI * 2 + i, off = k ? p.r * 0.45 : 0;
      const cols = [0xd8782c, 0xe0a830, 0xc84c30, 0xeab640];
      kit.put('piles', M.paint, K.paint(K.blob(p.x + Math.cos(ang) * off, 0.1, p.z + Math.sin(ang) * off, p.r * (k ? 0.7 : 1), 200 + i * 3 + k, { squash: 0.75 }), cols[(i + k) % 4], k - 1));
    }
  });
}

/** Scattered single leaves on the grass (flat, seeded): the autumn floor. */
function drawLeafLitter(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const cols = [0xc84c30, 0xe0a830, 0xd8782c, 0xb8402c, 0xeab640];
  for (let i = 0; i < 160; i++) {
    const x = (hash01(i, 1, 501) - 0.5) * 56, z = (hash01(i, 2, 502) - 0.5) * 56;
    if (P.pathGap(x, z) < -0.2 && hash01(i, 3, 503) < 0.5) continue; // fewer on the paths
    kit.put('litter', M.paint, K.paint(K.place(new THREE.CircleGeometry(0.11 + hash01(i, 4, 504) * 0.07, 5), x, 0.03 + hash01(i, 5, 505) * 0.01, z, { pitch: -Math.PI / 2, yaw: hash01(i, 6, 506) * 6.28 }), cols[i % 5], hash01(i, 7, 507) * 2 - 1), { noCast: true });
  }
}

/** @type {WeakMap<THREE.Scene, NonNullable<ReturnType<typeof HG.paintHollowGround>>>} */ const painted = new WeakMap(); // each build's painted lawn, tiered and dressed by that scene's life
ST.b = Object.freeze({
  draw(/** @type {THREE.Scene} */ scene, /** @type {K.Kit} */ spare) {
    const M = K.hollowMaterials();
    const kit = K.createKit('hollowb');
    const hang = K.createKit('hollowb'), spareB = K.createKit('hollowb'); // spareB holds only the orchard's and the oak's plain leaves (hollowb:leaves, for the wind and light passes); their bark joins the ring's spare // the apples hanging in the kit crowns: HIGH only
    const split = /** @type {K.Kit} */ ({ put: (/** @type {string} */ key, /** @type {Parameters<K.Kit['put']>[1]} */ mat, /** @type {Parameters<K.Kit['put']>[2]} */ geo) => (key === 'leaves' ? spareB : spare).put(key, mat, geo) }); // leaves to hollowb:leaves, bark to the ring's spare: one mesh fewer
    drawOrchard(kit, M, split, hang);
    drawPatch(kit, M);
    drawScarecrow(kit, M);
    drawBurrow(kit, M, split);
    drawLeafPiles(kit, M);
    drawLeafLitter(kit, M);
    for (const m of hang.meshes()) { m.castShadow = false; m.userData.hang = true; scene.add(m); } for (const m of kit.meshes()) scene.add(m); for (const m of [...spare.meshes(), ...spareB.meshes()]) { m.castShadow = false; m.userData.spare = true; scene.add(m); } RB.draw(scene); LM.draw(scene); FV.draw(scene); LC.draw(scene); W.draw(scene); { const p = HG.paintHollowGround(scene); if (p) painted.set(scene, p); } // the spare: never drawn on HIGH or LOW (hollowtrees.js)
  },
  colliders: () => [],
  lively: livelyStage(LIVELY),
  life: (/** @type {Parameters<typeof createHollowLife>[0]} */ ctx) => { RB.thin(ctx.scene, ctx.tier); LM.thin(ctx.scene, ctx.tier); FV.thin(ctx.scene, ctx.tier); LC.thin(ctx.scene, ctx.tier); W.thin(ctx.scene, ctx.tier); return withCorners(HG.withGround(withBigTrees(ctx, createHollowLife(ctx)), ctx, painted.get(ctx.scene) ?? null), ctx); },
});
