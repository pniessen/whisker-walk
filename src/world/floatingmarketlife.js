// =============================================================================
// FLOATING MARKET (slice 2: life). THE DRAWING of the market's ambient life: four sellers (plain everyday shirts, no hats, no words), three cats (one on the boarding walk, one asleep on the bridge's rail post, one
// strolling the back walk), two egrets on the near rail, the kingfisher and the duck family. Where each one IS comes from floatingmarketlifepose.js alone, a pure function of the life's one clock T; under reduced
// motion T stays at STILL_T, so everyone holds still. Nothing is solid, nothing chases, nobody is frightened: sellers wave, cats lift their tails, egrets lift and settle, ducks turn their heads. Part of the lazy
// stage (floatingmarketstageb.js); nothing here runs at start-up. Draws no random number and reads no clock. The wind chime's sound is the existing ambient layers (audioambient.js); soundMix() says how near it is.
// =============================================================================
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import * as P from './floatingmarketplan.js';
import * as Q from './floatingmarketlifepose.js';
import { createWorldCat, coat } from './lively/cat.js';

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => K.paint(K.place(new THREE.SphereGeometry(r, 7, 5), x, y, z, o), hex, 0);
const cone = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => K.paint(K.place(new THREE.ConeGeometry(r, h, 6), x, y, z, o), hex, 0);
const post = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex) => K.paint(K.place(new THREE.CylinderGeometry(r, r, h, 6), x, y, z), hex, 0);

const SKIN = [0xd9a98a, 0xb98462, 0x8f6446, 0xe3b999];
/** A seller (facing +z): trousers, an everyday shirt, a bare head with dark hair; one arm is its own piece (she lifts it to wave). */
const sellerBody = (/** @type {number} */ shirt, /** @type {number} */ skin) => merged([post(0.07, 0.8, -0.1, 0.4, 0, 0x4a4a5a), post(0.07, 0.8, 0.1, 0.4, 0, 0x4a4a5a), K.paint(K.place(new THREE.CylinderGeometry(0.2, 0.24, 0.7, 7), 0, 1.15, 0), shirt, 0), post(0.045, 0.6, -0.27, 1.15, 0, shirt), ball(0.13, 0, 1.7, 0, skin), ball(0.135, 0, 1.74, -0.02, 0x2a1c14, { sy: 0.8 }), ball(0.02, -0.045, 1.72, 0.12, 0x1c1410), ball(0.02, 0.045, 1.72, 0.12, 0x1c1410)]);
const sellerArm = (/** @type {number} */ shirt) => K.paint(K.place(new THREE.CylinderGeometry(0.045, 0.045, 0.6, 5), 0, -0.3, 0), shirt, 0);
/** Gran's stool: a low round wooden seat she keeps by her boat (spec section 6). */
const stool = () => merged([K.paint(K.place(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 8), 0, 0.3, 0), 0x9c7a52, 0), post(0.03, 0.3, -0.12, 0.15, 0, 0x7a5c3e), post(0.03, 0.3, 0.12, 0.15, 0, 0x7a5c3e)]);
/** An egret (facing +z): white, a slim body, a long neck, a yellow bill, dark legs; the wings are their own pieces. */
const egretBody = () => merged([post(0.015, 0.4, -0.04, 0.2, 0, 0x3a3a34), post(0.015, 0.4, 0.04, 0.2, 0, 0x3a3a34), ball(0.1, 0, 0.5, 0, 0xf4f4ee, { sz: 1.9, sy: 1.1 }), post(0.025, 0.4, 0, 0.75, 0.12, 0xf4f4ee), ball(0.04, 0, 0.97, 0.14, 0xfafaf4), cone(0.015, 0.16, 0, 0.96, 0.26, 0xe8c040, { pitch: Math.PI / 2 })]);
const egretWing = () => K.paint(K.place(new THREE.BoxGeometry(0.02, 0.05, 0.3), 0, 0, -0.1), 0xeeeee6, 0);
/** The kingfisher (facing +z): a small round bird, blue back, orange front, a long dark bill. */
const kingfisherBody = () => merged([ball(0.05, 0, 0.06, 0, 0x2f8fbf, { sz: 1.4 }), ball(0.03, 0, 0.04, 0.03, 0xe08a3a), ball(0.04, 0, 0.12, 0.05, 0x2f8fbf), cone(0.012, 0.09, 0, 0.12, 0.12, 0x2a2420, { pitch: Math.PI / 2 })]);
/** A duck (facing +z): a cream-brown body, a green head, an orange bill. */
const duckBody = () => merged([ball(0.17, 0, 0.2, 0, 0x9a7b55, { sz: 1.4, sy: 0.85 }), ball(0.1, 0, 0.4, 0.2, 0x3f7a4a), cone(0.04, 0.12, 0, 0.38, 0.33, 0xe8a030, { pitch: Math.PI / 2 }), cone(0.07, 0.16, 0, 0.26, -0.28, 0x7a5f40, { pitch: -Math.PI / 2 })]);

export function createFloatingMarketLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion;
  const group = new THREE.Group();
  group.name = 'floatingmarket:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const geos = /** @type {THREE.BufferGeometry[]} */ ([]);
  const part = (/** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Object3D} */ parent) => { geos.push(g); const m = mark(new THREE.Mesh(g, mat)); parent.add(m); return m; };
  const figure = (/** @type {string} */ name) => { const g = mark(new THREE.Group()); g.name = name; group.add(g); return g; };
  const pivot = (/** @type {THREE.Object3D} */ parent, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => { const g = mark(new THREE.Group()); g.position.set(x, y, z); parent.add(g); return g; };

  const WALK_Y = 0.06; // the plank walkways' top
  const sellers = Q.SELLERS.map((s, i) => { const g = figure(`floatingmarket:seller:${s.id}`); part(sellerBody(s.shirt, SKIN[i % SKIN.length]), g); const arm = pivot(g, 0.27, 1.45, 0); part(sellerArm(s.shirt), arm); return { g, arm }; });
  const gran = Q.SELLERS.findIndex((s) => s.id === 'gran');
  const seat = figure('floatingmarket:gran:stool'); part(stool(), seat); seat.position.set(Q.SELLERS[gran].x + 0.7, WALK_Y, Q.SELLERS[gran].z);
  // the three cats are the shared proper cat (lively/cat.js): the steps cat (ginger, the teacher), the far-walk stroller (grey), the sleeper on the bridge post (cream)
  const stepsCat = createWorldCat({ name: 'floatingmarket:cat:steps', coat: coat('tabby', 0xd68a3c, 0xf4e2c0, 0xc67a30, { stripes: 0xb06a28 }), seed: 1, reducedMotion: still });
  const farCat = createWorldCat({ name: 'floatingmarket:cat:farwalk', coat: coat('tabby', 0x6f6a66, 0xcfc8c0, 0x5a5652, { stripes: 0x4a4642 }), seed: 2, reducedMotion: still });
  const bridgeCat = createWorldCat({ name: 'floatingmarket:cat:bridge', coat: coat('tabby', 0xcfc4b4, 0xf2ece0, 0xb8aa98), seed: 3, reducedMotion: still });
  const catAt = { x: 0, y: 0, z: 0, yaw: 0 };
  for (const c of [stepsCat, farCat, bridgeCat]) group.add(c.root);
  const egrets = [0, 1].map((i) => { const g = figure(`floatingmarket:egret:${i}`); part(egretBody(), g); const wings = [-1, 1].map((s) => { const w = pivot(g, s * 0.1, 0.55, 0); part(egretWing(), w); return { w, s }; }); return { g, wings }; });
  const kingfisher = figure('floatingmarket:kingfisher'); part(kingfisherBody(), kingfisher);
  const ducks = Array.from({ length: 1 + Q.DUCK_LANE.ducklings }, (_, k) => { const g = figure(`floatingmarket:duck:${k}`); part(duckBody(), g); g.scale.setScalar(k ? 0.5 : 1); return g; });

  const sp = { x: 0, z: 0, yaw: 0, moving: false, near: false, d: Infinity };
  const slp = { ...sp, wave: 0, sway: 0 }, cp = { ...sp, tail: 0, breath: 0, head: 0 }, ep = { ...sp, lift: 0 }, kp = { ...sp, y: 0, flying: false };
  let T = Q.STILL_T, drawn = 0, disposed = false;
  const put = (/** @type {THREE.Object3D} */ o, /** @type {{ x: number, z: number, yaw: number }} */ p, y = 0) => { o.position.set(p.x, y, p.z); o.rotation.y = p.yaw; };
  const postTop = P.RAIL.h; // the rail posts the egrets stand on
  const bridgeTop = P.bridgeY(0) + P.RAIL.h;

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ at) {
    if (disposed) return;
    if (!still) T += Math.min(dt, 0.1);
    sellers.forEach((s, i) => { Q.sellerPose(i, T, at, slp); put(s.g, slp, WALK_Y); s.g.rotation.z = still ? 0 : slp.sway; s.arm.rotation.z = still ? 0 : -slp.wave * 2.4; });
    /** @param {ReturnType<typeof createWorldCat>} c @param {'sit' | 'loaf' | 'sleep' | 'walk'} mode @param {number} y */
    const setCat = (c, mode, y) => { catAt.x = cp.x; catAt.y = y; catAt.z = cp.z; catAt.yaw = cp.yaw; c.pose(T, catAt, mode, mode === 'walk' ? 0.45 : 0, at ? { x: at.x, z: at.z } : null); };
    Q.stepsCatPose(T, at, cp); setCat(stepsCat, 'sit', WALK_Y);
    Q.farCatPose(T, at, cp); setCat(farCat, cp.moving ? 'walk' : 'sit', WALK_Y);
    Q.bridgeCatPose(T, at, cp); setCat(bridgeCat, 'sleep', bridgeTop);
    egrets.forEach((e, i) => {
      Q.egretPose(i, T, at, ep); put(e.g, ep, postTop + ep.lift * 0.1);
      for (const { w, s } of e.wings) w.rotation.z = s * ep.lift * 0.9; // wings half open as it lifts
    });
    Q.kingfisherPose(T, at, kp); put(kingfisher, kp, kp.y + (kp.flying ? 0.5 : postTop));
    ducks.forEach((g, k) => { Q.duckPose(k, T, at, sp); put(g, sp, Q.DUCK_LANE.y + (sp.moving && !still ? Math.sin(T * 3 + k) * 0.01 : 0)); });
    drawn++;
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ frames: drawn, T, sellers: sellers.map((s) => ({ x: s.g.position.x, z: s.g.position.z, wave: -s.arm.rotation.z })), steps: { x: stepsCat.root.position.x, z: stepsCat.root.position.z }, farwalk: { x: farCat.root.position.x, z: farCat.root.position.z }, kingfisher: { x: kingfisher.position.x, y: kingfisher.position.y, z: kingfisher.position.z }, ducks: ducks.map((g) => ({ x: g.position.x, z: g.position.z })) }),
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const c of [stepsCat, farCat, bridgeCat]) c.dispose();
      scene.remove(group);
      for (const g of geos) g.dispose();
      mat.dispose();
    },
  };
}
