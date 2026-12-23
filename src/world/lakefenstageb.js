// Lake and Fen at Dusk, stage b: the camp (fire, log seats, tents, Marn's blanket line, lantern posts), the moored canoe, and the fen (the dark lantern, its small ones, bare
// snags, reeds and lily pads). Fills ST.b when it loads (lakefenstages.js); lakefen.js calls draw(scene) inside its own withLocalUuids. Plain geometry, merged by colour.
import * as THREE from 'three';
import { ST } from './lakefenstages.js';
import * as P from './lakefenplan.js';
import * as K from './lakefenkit.js';
import { hash01 } from './hashmath.js';
import { createLakefenLife } from './lakefenlife.js';
import { createLakefenNature } from './lakefennature.js';
import { addWind } from './lakefenwind.js'; // addWind: the breeze (lakefenwind.js)
import { stageBark, toGeometry } from './lakefenbark.js';
import { addGround } from './lakefenground.js';
import { addLandmark } from './lakefenlandmark.js';
import { addLight } from './lakefenlight.js';
import { drawTent, drawLog, blanketGeometry } from './lakefencamp.js';
import { drawBigPlants } from './lakefenplants.js'; import { addAnimals } from './lakefenanimals.js';
import { drawUndergrowth } from './lakefenundergrowth.js';
import { drawFirstView } from './lakefenfirstview.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/lakefen.js';

/** @type {ReturnType<typeof drawUndergrowth> | null} */ let under = null; // the meadow drifts and buttercups (lakefenundergrowth.js)
/** @type {ReturnType<typeof drawBigPlants> | null} */ let plants = null; // the kit's spruces (lakefenplants.js), drawn with the place, moved by its life
/** @type {ReturnType<typeof drawFirstView> | null} */ let firstView = null; // the first view's tussocks (lakefenfirstview.js), the same

const WOOD = 0x6a4c36, STONE = 0x8c8a94, LIT = 0xffd488, DARK_PAPER = 0xb9b0c4, REED = 0x8fa064, HEAD = 0x6b432c, PAD = 0x4e8a55;

/** A paper lantern on a post: lit ones glow, unlit ones are pale paper. */
function post(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {{ x: number, z: number }} */ p, /** @type {boolean} */ lit) {
  kit.put('wood', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.05, 0.07, 1.5, 6), p.x, 0.75, p.z), WOOD));
  const paper = K.place(new THREE.SphereGeometry(0.2, 10, 8), p.x, 1.66, p.z, { sy: 1.2 });
  if (lit) kit.put('glow', M.glow, K.paint(paper, LIT), { noCast: true });
  else kit.put('paper', M.paint, K.paint(paper, DARK_PAPER));
  for (const y of [1.41, 1.91]) kit.put('wood', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 8), p.x, y, p.z), WOOD));
}

function drawCamp(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const F = P.FIRE;
  for (let i = 0; i < (M.lvl ? 0 : 10); i++) { // (with the rock-and-bark pass, lakefenbark.js draws the ring, the logs, the snags and the shore stones)
    const a = (i / 10) * Math.PI * 2;
    kit.put('stone', M.paint, K.paint(K.place(new THREE.IcosahedronGeometry(0.22, 0), F.x + Math.cos(a) * 0.85, 0.12, F.z + Math.sin(a) * 0.85, { sy: 0.8, yaw: a }), STONE, hash01(i, 1, 2) * 2 - 1));
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    kit.put('wood', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.08, 0.1, 0.95, 6), F.x + Math.cos(a) * 0.22, 0.34, F.z + Math.sin(a) * 0.22, { roll: 0.95, yaw: -a }), 0x4a3226));
  }
  for (const [r, h, y, c, dx, dz] of [[0.28, 0.9, 0.7, 0xff8a2c, -0.14, 0.05], [0.24, 1.05, 0.78, 0xffb43c, 0.12, -0.08], [0.16, 0.7, 0.62, 0xffe48a, 0.05, 0.2]]) {
    kit.put('glow', M.glow, K.paint(K.place(new THREE.ConeGeometry(r, h, 7), F.x + dx, y, F.z + dz), c), { noCast: true });
  }
  for (const l of M.lvl ? [] : P.LOGS) drawLog(kit, M, l); // (with the rock-and-bark pass, lakefenbark.js draws the log seats; this is their plain shape)
  for (const t of P.TENTS) drawTent(kit, M, t);
  const B = P.BLANKET_LINE;
  for (const k of [-1, 1]) kit.put('wood', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.06, 0.08, 2, 6), B.x + k * B.half, 1, B.z), WOOD));
  kit.put('wood', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.02, 0.02, B.half * 2, 4), B.x, 1.9, B.z, { roll: Math.PI / 2 }), 0xcfc4b0));
  kit.put('canvas', M.paint, blanketGeometry(B));
  for (const p of P.CAMP_LANTERNS) post(kit, M, p, true);
  for (const p of P.JETTY_LANTERNS) post(kit, M, p, true);
}

function drawCanoe(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const C = P.CANOE;
  const at = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ dz, /** @type {number} */ y, o = {}) => K.place(g, C.x + Math.sin(C.yaw) * dz, y, C.z + Math.cos(C.yaw) * dz, { yaw: C.yaw, ...o });
  kit.put('canoe', M.paint, K.paint(at(new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0, 0.36, { sx: 0.55, sy: 0.34, sz: 1.9 }), 0xb0503a)); // the hull
  kit.put('canoe', M.paint, K.paint(at(new THREE.CircleGeometry(1, 20), 0, 0.3, { sx: 0.5, sy: 1.75, pitch: -Math.PI / 2 }), 0x6a3a2a)); // the inside
  kit.put('canoe', M.paint, K.paint(at(new THREE.TorusGeometry(1, 0.045, 5, 24), 0, 0.36, { sx: 0.55, sy: 1.9, pitch: Math.PI / 2 }), 0xd8b078)); // the rim
  for (const dz of [-0.7, 0.7]) kit.put('canoe', M.paint, K.paint(at(new THREE.BoxGeometry(0.86, 0.06, 0.22), dz, 0.35), WOOD)); // two seats
  kit.put('canoe', M.paint, K.paint(at(new THREE.CylinderGeometry(0.03, 0.03, 1.7, 5), 0.05, 0.43, { roll: Math.PI / 2 }), 0xd8b078)); // the paddle
  kit.put('canoe', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.42, 0.04, 0.2), C.x + 0.95, 0.43, C.z - 0.05, { yaw: C.yaw }), 0xd8b078));
}

function drawFen(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const D = P.DARK_LANTERN;
  kit.put('wood', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.75, 0.85, 0.16, 10), D.x, 0.08, D.z), WOOD));
  kit.put('wood', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.09, 0.12, 2.5, 7), D.x, 1.25, D.z - 0.55), WOOD));
  kit.put('wood', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.1, 0.1, 0.75), D.x, 2.45, D.z - 0.22), WOOD));
  kit.put('paper', M.paint, K.paint(K.place(new THREE.SphereGeometry(0.46, 14, 10), D.x, 1.78, D.z + 0.08, { sy: 1.2 }), DARK_PAPER));
  for (const y of [1.22, 2.33]) kit.put('wood', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 12), D.x, y, D.z + 0.08), WOOD));
  for (const p of P.FEN_LANTERNS) post(kit, M, p, false);
  for (const t of M.lvl ? [] : P.SNAGS) {
    kit.put('snags', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.1 * t.s, 0.26 * t.s, 3.4 * t.s, 6), t.x, 1.7 * t.s, t.z), 0x6e6672));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + t.x, len = (1.1 + hash01(t.x, t.z, i) * 0.6) * t.s;
      kit.put('snags', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.025, 0.07 * t.s, len, 5), t.x + Math.cos(a) * len * 0.36, (1.9 + i * 0.42) * t.s, t.z + Math.sin(a) * len * 0.36, { roll: -0.85, yaw: -a }), 0x6e6672));
    }
  }
  P.reedClumps().forEach((r, i) => {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + i, off = k ? 0.2 * r.s : 0, h = (0.7 + hash01(i, k, 31) * 0.55) * r.s;
      const x = r.x + Math.cos(a) * off, z = r.z + Math.sin(a) * off;
      kit.put('reeds', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.045, h, 4), x, h / 2, z, { roll: (hash01(i, k, 32) - 0.5) * 0.28 }), REED, hash01(i, k, 33) * 2 - 1), { noCast: true });
      if (k === 0 && i % 2 === 0) kit.put('reeds', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.05, 0.05, 0.24, 6), x, h + 0.04, z), HEAD), { noCast: true }); // a cattail head
    }
  });
  P.lilyPads().forEach((p, i) => {
    kit.put('pads', M.paint, K.paint(K.place(new THREE.CircleGeometry(p.r, 9, 0.3, Math.PI * 1.82), p.x, 0.05 + (i % 3) * 0.002, p.z, { pitch: -Math.PI / 2, yaw: hash01(p.x, p.z, 1) * 6.28 }), PAD, hash01(p.x, p.z, 2) * 2 - 1), { noCast: true });
    if (p.flower) kit.put('pads', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.13, 0.14, 6), p.x, 0.12, p.z, { pitch: Math.PI }), 0xf0c4d8), { noCast: true });
  });
}

ST.b = Object.freeze({
  lively: livelyStage(LIVELY),
  draw(/** @type {THREE.Scene} */ scene, /** @type {string | undefined} */ tier, reducedMotion = false) {
    plants = drawBigPlants(scene, { quality: tier, reducedMotion });
    under = drawUndergrowth(scene, { quality: tier, reducedMotion });
    firstView = drawFirstView(scene, { quality: tier, reducedMotion });
    const M = K.lakefenMaterials(tier);
    const kit = K.createKit('lakefenb');
    drawCamp(kit, M);
    drawCanoe(kit, M);
    drawFen(kit, M);
    const bark = stageBark(M.lvl);
    if (bark) for (const k of ['stone', 'wood', 'snags']) kit.put(k, M.paint, toGeometry(bark[/** @type {'stone' | 'wood' | 'snags'} */ (k)]));
    for (const m of kit.meshes()) scene.add(m);
    for (const p of [...P.CAMP_LANTERNS, ...P.JETTY_LANTERNS, P.FIRE]) { // each lit thing leaves a warm pool on the ground (render/dusk.js reads lampGlobeY)
      const lamp = new THREE.Object3D();
      lamp.position.set(p.x, 0, p.z);
      lamp.userData.lampGlobeY = 1.6;
      scene.add(lamp);
    }
  },
  colliders: () => [],
  life(/** @type {Parameters<typeof createLakefenLife>[0]} */ ctx) { // the spruces' wind rides on the life's own update and goes with it
    const l = addAnimals(addWind(addLight(addLandmark(addGround(createLakefenLifeWithNature(ctx), ctx), ctx), ctx), ctx), ctx), mine = plants, flora = under, fv = firstView;
    let T = 0;
    return { ...l, update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ position: { x: number, z: number } } | undefined} */ cam) { T += Math.min(dt, 0.1); l.update(dt, t, cat, cam); mine?.update(T, cat); flora?.update(T, cat); fv?.update(T, cat); }, dispose() { l.dispose(); mine?.dispose(); flora?.dispose(); fv?.dispose(); if (firstView === fv) firstView = null; if (under === flora) under = null; if (plants === mine) plants = null; } };
  },
});

/** The life (slice 2) and the shared nature kit's dressing (lakefennature.js: shore foam, pebbles and weed, willow leaves) as one thing to update and dispose. `nature: false` leaves the kit out (the "before" pictures). */
function createLakefenLifeWithNature(/** @type {Parameters<typeof createLakefenLife>[0] & { nature?: boolean }} */ ctx) {
  const life = createLakefenLife(ctx);
  const nature = ctx.nature === false ? null : createLakefenNature(ctx);
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ position: { x: number, z: number } } | undefined} */ camera) {
      life.update(dt, t, cat, camera);
      nature?.update(t, cat);
    },
    dispose() { nature?.dispose(); life.dispose(); },
  };
}
