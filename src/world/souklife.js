// =============================================================================
// MARRAKECH SOUK (slice 2: life). THE DRAWING of the lane's ambient life: Cumin the sandy ginger lamp-maker's cat (asleep in the warm stripe by the gate, then up and strolling the bright bands, then back to sleep), the
// roof cats resting in their sun patches, four doves circling over the courtyard's south-east corner, and the three grown-ups at their craft (soukfolk.js). Where each one IS comes from soukpose.js (a pure function of the life's
// one clock T; under reduced motion T stays at STILL_T, so everything holds still). Each cat lifts its head and turns to look at the cat within NOTICE metres; nothing chases, nothing is solid, nothing is hurt.
// The plan's sound spots ring an EXISTING sound while the cat is near one (water, a hammer on brass, footsteps, doves): no new sound file. No camels, no donkeys, no caged birds, no snake charmers (spec section 11).
// Part of the lazy stage (soukstageb.js); nothing here runs at start-up. Draws no random number and reads no clock.
// =============================================================================
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { MARRAKECHSOUK_GROUND } from './marrakechsoukplan.js';
import * as L from './marrakechsouklifeplan.js';
import * as Z from './soukpose.js';
import { createWorldCat, catBelonging, coat } from './lively/cat.js';
import { createSoukFolk } from './soukfolk.js'; import { createSoukBirds } from './soukbirds.js'; import { createSoukWild } from './soukwild.js';

/** @template {THREE.Object3D} T @param {T} o @returns {T} */
const mark = (o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const COATS = Object.freeze([coat('tabby', 0xd9a05b, 0xf3d9a8, 0xa66a2c, { stripes: true }), coat('tabby', 0x8d8f96, 0xd8d8dc, 0x5e6068), coat('tabby', 0xe8d9b8, 0xf8f0e0, 0xc4a878), coat('calico', 0x6b4a36, 0xe0c8a8, 0x2a1c14, { patch2: 0xd9a05b, patches: true })]); // Cumin sandy ginger; then a grey, a cream, a tortoiseshell brown

export function createSoukLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null, audio?: Record<string, ((...a: number[]) => void) | undefined> | null }} */ ctx) {
  const { scene, audio } = ctx, still = !!ctx.reducedMotion;
  const group = new THREE.Group();
  group.name = 'souk:life';
  scene.add(group);
  /** @type {THREE.BufferGeometry[]} */ const geos = [];
  /** @type {Map<number, THREE.Material>} */ const mats = new Map();
  const matOf = (/** @type {number} */ hex) => { let m = mats.get(hex); if (!m) { m = litMaterial(hex, { roughness: 0.9 }); mats.set(hex, m); } return m; };
  const part = (/** @type {THREE.Object3D} */ parent, /** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {[number, number, number]} */ s = [1, 1, 1]) => {
    geos.push(geo);
    const m = mark(new THREE.Mesh(geo, matOf(hex)));
    m.position.set(x, y, z); m.scale.set(...s);
    parent.add(m);
    return m;
  };
  const ball = (/** @type {number} */ r) => new THREE.SphereGeometry(r, 8, 6);

  // the cats are the game's own cat (lively/cat.js: the simple build, breathing, blinking, a tail, a look and a hello), each in her coat
  const cumin = createWorldCat({ name: 'souk:cumin', coat: COATS[0], seed: 1, reducedMotion: still, notice: Z.NOTICE.cumin });
  const roof = L.ROOF_CATS.map((_, i) => createWorldCat({ name: `souk:roofcat:${i}`, coat: COATS[1 + (i % 3)], seed: 2 + i, reducedMotion: still, notice: Z.NOTICE.roof }));
  for (const c of [cumin, ...roof]) group.add(c.root);
  const cushion = catBelonging('cushion', 0xb5452c); // Cumin's one belonging: a red cushion in her warm stripe by the gate
  { const o = { x: 0, z: 0, yaw: 0, awake: 0, moving: false }; Z.cuminPose(Z.STILL_T, o); cushion.position.set(o.x, MARRAKECHSOUK_GROUND.y(o.x, o.z), o.z); }
  group.add(cushion); geos.push(cushion.geometry); mats.set(-1, /** @type {THREE.Material} */ (cushion.material));

  // ---- the doves: a pale body, two wings that beat, a head; one small group each ----
  const doves = Array.from({ length: Z.DOVES }, (_, i) => {
    const root = mark(new THREE.Group()), wings = [-1, 1].map(() => mark(new THREE.Group()));
    root.name = `souk:dove:${i}`;
    part(root, ball(0.1), 0xe9e6de, 0, 0, 0, [0.8, 0.8, 1.5]);
    part(root, ball(0.055), 0xd9d5cc, 0, 0.07, 0.15);
    part(root, new THREE.ConeGeometry(0.02, 0.06, 4), 0xe0a050, 0, 0.065, 0.22).rotation.x = Math.PI / 2;
    wings.forEach((w, k) => { w.position.set((k ? 1 : -1) * 0.07, 0.03, 0); part(w, ball(0.1), 0xc9c5bc, (k ? 1 : -1) * 0.1, 0, 0, [1.2, 0.18, 0.7]); root.add(w); });
    root.scale.setScalar(1.7); // (seen from the lane, far above: big enough to read)
    group.add(root);
    return { root, wings };
  });
  const folk = createSoukFolk({ scene: group, reducedMotion: still }), wild = createSoukBirds({ tier: ctx.tier, reducedMotion: still }); // the stork on its nest, the dove, the butterfly and the bee (soukbirds.js)
  const beasts = createSoukWild({ tier: ctx.tier, reducedMotion: still }); group.add(...wild.objects, beasts.object); // the tortoises and the hedgehog (soukwild.js)

  const G = MARRAKECHSOUK_GROUND;
  const cp = { x: 0, z: 0, yaw: 0, awake: 0, moving: false }, rp = { x: 0, z: 0, yaw: 0, breath: 0 }, dp = { x: 0, y: 0, z: 0, yaw: 0, flap: 0 };
  /** @type {number[]} */ const beat = L.SOUND_SPOTS.map(() => -1);
  /** @type {number[]} */ const noticed = [0, 0, 0, 0];
  let T = Z.STILL_T, S = 0, frames = 0, disposed = false;

  const at = { x: 0, y: 0, z: 0, yaw: 0 };
  /** Poses one cat at (x, z) on the ground, facing `yaw`, in `mode`; she turns to the player's cat herself (lively/cat.js). */
  function pose(/** @type {ReturnType<typeof createWorldCat>} */ c, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {import('./lively/cat.js').CatMode} */ mode, /** @type {{ x: number, z: number } | undefined} */ cat) {
    at.x = x; at.y = G.y(x, z); at.z = z; at.yaw = yaw;
    c.pose(T, at, mode, mode === 'walk' ? Z.CUMIN_SPEED : 0, cat);
  }

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    const step = Math.min(dt, 0.1);
    S += step;
    if (!still) T += step;
    frames++;
    Z.cuminPose(T, cp);
    noticed[0] = Z.notice(cp.x, cp.z, cat, Z.NOTICE.cumin);
    pose(cumin, cp.x, cp.z, cp.yaw, cp.moving && !still ? 'walk' : cp.awake > 0.5 ? 'sit' : 'sleep', cat); // asleep in her stripe, then up and strolling
    roof.forEach((c, i) => {
      Z.roofCatPose(i, T, rp);
      noticed[i + 1] = Z.notice(rp.x, rp.z, cat, Z.NOTICE.roof);
      pose(c, rp.x, rp.z, rp.yaw, 'loaf', cat); // resting in her sun patch, eyes open, breathing
    });
    doves.forEach((d, i) => {
      Z.dovePose(i, T, dp);
      d.root.position.set(dp.x, dp.y, dp.z);
      d.root.rotation.y = dp.yaw;
      d.wings.forEach((w, k) => { w.rotation.z = (k ? -1 : 1) * (still ? 0.2 : dp.flap * 0.6); });
    });
    folk.update(step, cat); wild.update(S, cat); beasts.update(S, cat ?? null);
    L.SOUND_SPOTS.forEach((spot, i) => {
      const k = Z.soundBeat(i, S);
      if (k === beat[i]) return;
      beat[i] = k;
      const pick = Z.SOUND_OF[i];
      if (cat && pick && Math.hypot(cat.x - spot.x, cat.z - spot.z) < Z.SOUND_REACH) audio?.[pick[0]]?.(pick[1], pick[2] ?? 1);
    });
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    folk, wild, beasts,
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ frames, cumin: { x: cumin.root.position.x, z: cumin.root.position.z, yaw: cumin.root.rotation.y, awake: cp.awake, noticed: noticed[0] }, roofCats: roof.map((c, i) => ({ x: c.root.position.x, y: c.root.position.y, z: c.root.position.z, noticed: noticed[i + 1] })), doves: doves.map((d) => ({ x: d.root.position.x, y: d.root.position.y, z: d.root.position.z })) }),
    dispose() {
      if (disposed) return;
      disposed = true;
      folk.dispose(); wild.dispose(); beasts.dispose();
      scene.remove(group);
      for (const g of geos.splice(0)) g.dispose();
      for (const m of mats.values()) m.dispose();
      mats.clear();
    },
  };
}
