// Sunreed, stage b: the drawn village (the clay stores, the six stalls, the well, the shade, the bench, the cats' mat, the bean rows), the date palms, the Sphinx and the three pyramids beyond the wall (scenery nobody can
// reach: no collider, no door, no inside) and the far bank. Fills ST.b when it loads (sunreedstages.js). Every number is pyramidsplan.js's; the little shape jitter is hash01 of the piece's own place.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './pyramidsplan.js';
import { box, solid, flat, markOld } from './sunreedparts.js';
import { ST } from './sunreedstages.js';
import { createSunreedLife } from './sunreedlife.js';
import { livelyStage } from './lively/plan.js';
import { PLAN as LIVELY } from './lively/plans/sunreed.js';
import { drawBeanRows, drawStallCloth, swayReady } from './sunreedfirst.js'; // beauty pass: the first view
import { withFarView } from './sunreedfar.js'; import { withSunreedLight } from './sunreedlight.js'; import { withUndergrowth } from './sunreedgrowth.js'; // beauty passes: the far view and the air; light and colour
import { paintSunreedGround, withSunreedGround } from './sunreedground.js'; // beauty pass: the painted ground

/** @type {WeakMap<THREE.Scene, NonNullable<ReturnType<typeof paintSunreedGround>>>} */ const painted = new WeakMap(); // each build's painted lawn, tiered and dressed by that scene's life

/** The kit's meshes into the scene, the no-shadow ones tagged. */
const addKit = (/** @type {THREE.Scene} */ scene, /** @type {K.Kit} */ kit) => { for (const m of kit.meshes(markOld)) { if (!m.castShadow) m.userData.noCast = true; scene.add(m); } };

const CLAY = 0xc98f5a, CLAY_DARK = 0x9a6a3e, CLOTH = [0xc9553c, 0x3f7f8a, 0xd9a43a, 0x8a5a8c, 0x5a8f55, 0xc9553c];
const y0 = (/** @type {number} */ x) => P.sandY(x);

function drawStores(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const s of P.STORES) {
    solid(kit, M, K.place(new THREE.CylinderGeometry(s.r * 0.92, s.r, 1.5, 10, 1), s.x, 0.75, s.z), CLAY, hash01(s.x, s.z, 1), true);
    solid(kit, M, K.place(new THREE.SphereGeometry(s.r * 0.95, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), s.x, 1.5, s.z, { sy: 0.55 }), CLAY, hash01(s.x, s.z, 2) - 0.4, true);
    solid(kit, M, K.place(new THREE.CylinderGeometry(0.16, 0.2, 0.2, 6), s.x, s.h - 0.1, s.z), CLAY_DARK, 0, true);
    flat(kit, M, 'flat', K.place(new THREE.CircleGeometry(0.34, 8), s.x - s.r * 0.93, 0.38, s.z + 0.02, { yaw: -Math.PI / 2 }), 0x5a3d26, 0, true);
  }
}

function drawStalls(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.STALLS.forEach((s, i) => {
    const face = s.x < P.MARKET.x ? 1 : -1; // the stall opens toward the lane
    for (const [dx, dz] of [[-0.6, -0.55], [0.6, -0.55], [-0.6, 0.55], [0.6, 0.55]]) solid(kit, M, K.place(new THREE.CylinderGeometry(0.05, 0.05, 2, 5), s.x + dx, 1, s.z + dz), 0x6e5435, 0, true);
    drawStallCloth(kit, M, s, face, CLOTH[i]); // sunreedfirst.js: striped, with a belly and a pointed edge; NOT marked old, so it stays when sunreedbuilt.js rebuilds the rest
    solid(kit, M, box(0.7, 0.8, 1.1, s.x + face * 0.1, 0.4, s.z), 0x9b7a4e, hash01(s.x, s.z, 4), true); // the counter
    for (let k = 0; k < 3; k++) solid(kit, M, K.place(new THREE.CylinderGeometry(0.1, 0.13, 0.22, 7), s.x + face * 0.2, 0.91, s.z - 0.35 + k * 0.35), [0xb86a3c, 0xd9b36a, 0x8c5a3a][(i + k) % 3], hash01(i, k, 5), true); // pots
  });
}

function drawVillageBits(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const W = P.WELL;
  solid(kit, M, K.place(new THREE.CylinderGeometry(W.r, W.r * 1.05, 0.8, 10), W.x, y0(W.x) + 0.4, W.z), P.LOOK.stone);
  flat(kit, M, 'flat', K.place(new THREE.CircleGeometry(W.r * 0.75, 10), W.x, y0(W.x) + 0.81, W.z, { pitch: -Math.PI / 2 }), 0x2f3b3a);
  for (const dz of [-0.7, 0.7]) solid(kit, M, box(0.1, 1.5, 0.1, W.x, y0(W.x) + 0.75, W.z + dz), 0x6e5435);
  solid(kit, M, box(0.12, 0.12, 1.7, W.x, y0(W.x) + 1.5, W.z), 0x6e5435);
  solid(kit, M, K.place(new THREE.CylinderGeometry(0.16, 0.13, 0.26, 7), W.x, y0(W.x) + 1.15, W.z + 0.3), 0x8c5a3a);
  const S = P.SHADE, sy = y0(S.x);
  for (const [px, pz, h] of [[S.x - S.w / 2 + 0.2, S.z, 2.2], [S.x + S.w / 2 - 0.2, S.z + S.d / 2, 1.8]]) solid(kit, M, K.place(new THREE.CylinderGeometry(0.06, 0.07, h, 5), px, sy + h / 2, pz), 0x6e5435);
  solid(kit, M, box(S.w, 0.05, S.d, S.x, sy + 2.0, S.z + S.d / 4, { roll: 0.1, pitch: 0.08 }), 0xe3d3b0, 0.5);
  const B = P.BENCH, by = y0(B.x);
  solid(kit, M, box(0.5, 0.08, 1.7, B.x, by + 0.45, B.z), 0x8a6a45);
  for (const dz of [-0.7, 0.7]) solid(kit, M, box(0.4, 0.45, 0.08, B.x, by + 0.22, B.z + dz), 0x6e5435);
  solid(kit, M, box(0.06, 0.4, 1.7, B.x - 0.2, by + 0.68, B.z), 0x8a6a45);
  // the cats' mat in the grain yard, and sacks by the stores
  const G = P.GRAIN_YARD;
  flat(kit, M, 'flat', K.place(new THREE.CircleGeometry(1.5, 14), G.x, 0.045, G.z, { pitch: -Math.PI / 2 }), 0xa8483a);
  flat(kit, M, 'flat', K.place(new THREE.CircleGeometry(1.05, 14), G.x, 0.05, G.z, { pitch: -Math.PI / 2 }), 0xe0c27a);
  flat(kit, M, 'flat', K.place(new THREE.CircleGeometry(0.55, 12), G.x, 0.055, G.z, { pitch: -Math.PI / 2 }), 0x4f7f7a);
  for (const { x, z, r } of P.SACKS) solid(kit, M, K.place(new THREE.SphereGeometry(r, 7, 5), x, 0.28, z, { sy: 0.8 }), 0xd8c08a, hash01(x, z, 6));
  // the bean rows: low mounds in lines
  drawBeanRows(kit, M); // sunreedfirst.js: bush-bean rows on ploughed soil, on the old rows' places
}

/** The old cone palms, in their own bucket: sunreedpalms.js takes them away when it draws the real ones (and LITE keeps these). */
const oldPalm = (/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex, j = 0) => kit.put('palms', M.paint, K.paint(geo, hex, j));
function drawPalms(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const t of P.palms()) {
    const h = 4.2 * t.s, lean = (hash01(t.x, t.z, 8) - 0.5) * 0.2;
    oldPalm(kit, M, K.place(new THREE.CylinderGeometry(0.13 * t.s, 0.22 * t.s, h, 6, 1), t.x, h / 2, t.z, { roll: lean }), 0x7a6040, hash01(t.x, t.z, 9));
    const cx = t.x - Math.sin(lean) * h * 0.5, cy = h * 0.98;
    for (let i = 0; i < 7; i++) {
      const tilt = 1.1 + 0.4 * hash01(t.x, i, 10);
      const frond = new THREE.ConeGeometry(0.3 * t.s, 2.6 * t.s, 4, 1);
      frond.translate(0, 1.3 * t.s, 0);
      oldPalm(kit, M, K.place(frond, cx, cy, t.z, { sz: 0.3, roll: -tilt, yaw: (i / 7) * Math.PI * 2 + hash01(t.z, i, 11) }), t.colour, hash01(i, t.x, 12) * 2 - 1);
    }
    oldPalm(kit, M, K.place(new THREE.IcosahedronGeometry(0.28 * t.s, 0), cx, cy - 0.15, t.z), 0x8a5f2e);
  }
}

function drawMonuments(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const base = P.SAND_RISE.y, st = 0xd8bd8a; // the monuments a shade warmer than the sand, so they read through the haze
  for (const p of P.PYRAMID_SHAPES) {
    const n = 6, r = (p.base / 2) * Math.SQRT2; // a four-sided cone's radius runs corner to corner
    for (let i = 0; i < n; i++) {
      const rb = r * (1 - i / n), rt = r * (1 - (i + 1) / n);
      flat(kit, M, 'far', K.place(new THREE.CylinderGeometry(rt, rb, p.h / n, 4, 1), p.x, base + ((i + 0.5) * p.h) / n, p.z, { yaw: Math.PI / 4 }), st, i % 2 ? -0.8 : 0.6, true); // courses: alternate tones, so the stones read at a distance
    }
  }
  const S = P.SPHINX; // it faces east (+x): its back is west, its paws and face toward the village
  const part = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ dx, /** @type {number} */ y, /** @type {number} */ dz, hex = st, j = 0, o = {}) => flat(kit, M, 'far', box(w, h, d, S.x + dx, base + y, S.z + dz, o), hex, j, true);
  part(18, 1.2, 8, -2, 0.6, 0, 0xc2a064, -0.3); // the rock it rests on
  part(12, 3, 4.4, -3, 2.7, 0, st, 0.3); // the lion's body
  part(4.2, 3.6, 4.8, -8, 3, 0, st, 0.8); // the haunch
  for (const dz of [-1.5, 1.5]) part(6.5, 1.1, 1.3, 5.4, 1.75, dz, st, -0.4); // the two paws, stretched east
  part(2.8, 4.2, 3.8, 2.4, 3.6, 0, st, 0.2); // the chest
  part(2.2, 2.6, 2.2, 3.2, 6.3, 0, st, 0.6); // the head
  part(0.5, 1.3, 0.9, 4.4, 6.1, 0, 0xe0c58f); // the face, a lighter block
  part(2.8, 0.4, 3, 3, 7.7, 0, 0xc09a5e); // the top of the headcloth
  for (const dz of [-1.6, 1.6]) part(1.8, 3.4, 0.7, 2.4, 5.6, dz, 0xb98f55, -0.2, { pitch: dz * 0.1 }); // the headcloth's two wings
}

function drawFarBank(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (let z = -80; z < 80; z += 6) {
    const h = 0.8 + 1.4 * hash01(z, 1, 31), w = 7 + 5 * hash01(z, 2, 32);
    flat(kit, M, 'far', box(3, h, w, 63 + hash01(z, 3, 33) * 12, h / 2, z), hash01(z, 4, 34) > 0.5 ? 0xb9ad7c : 0xa4a870, hash01(z, 5, 35));
    if (hash01(z, 6, 36) > 0.35) {
      const px = 66 + hash01(z, 7, 37) * 14;
      flat(kit, M, 'far', K.place(new THREE.CylinderGeometry(0.1, 0.16, 3, 5), px, 2.2, z + 2), 0x8a7a55);
      flat(kit, M, 'far', K.place(new THREE.ConeGeometry(1.5, 0.7, 5), px, 3.8, z + 2), 0x869a5a);
    }
  }
}

ST.b = Object.freeze({
  lively: livelyStage(LIVELY), // the finds, animals, perches and small things (lively/plans/sunreed.js)
  draw(/** @type {THREE.Scene} */ scene) {
    const paint = paintSunreedGround(scene);
    if (paint) painted.set(scene, paint);
    const M = K.hollowMaterials();
    const kit = swayReady(K.createKit('sunreedb'));
    drawStores(kit, M);
    drawStalls(kit, M);
    drawVillageBits(kit, M);
    drawPalms(kit, M);
    drawMonuments(kit, M);
    drawFarBank(kit, M);
    addKit(scene, kit);
  },
  colliders: () => [], // the solid things are the plan's own circles (sunreed.js)
  life: (/** @type {Parameters<typeof createSunreedLife>[0]} */ ctx) => withUndergrowth(withSunreedGround((ST.c?.nature ?? ((/** @type {unknown} */ l) => l))(withSunreedLight(withFarView(createSunreedLife(ctx), ctx), ctx), ctx), ctx, painted.get(ctx.scene) ?? null), ctx),
});
