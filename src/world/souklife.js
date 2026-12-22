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
import { createSoukFolk } from './soukfolk.js'; import { createSoukBirds } from './soukbirds.js'; import { createSoukWild } from './soukwild.js';

/** @template {THREE.Object3D} T @param {T} o @returns {T} */
const mark = (o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const COATS = Object.freeze([0xd9a05b, 0x8d8f96, 0xe8d9b8, 0x6b4a36]); // Cumin sandy ginger; then a grey, a cream, a tortoiseshell brown
const NOSE = 0xd88f8f, DARK = 0x2a1c14;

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

  /** A cat facing +z: a body (a loaf when asleep, raised on four legs when up), a head on a neck pivot, two ears, a tail pivot and four legs. */
  function makeCat(/** @type {string} */ name, /** @type {number} */ hex) {
    const root = mark(new THREE.Group()), head = mark(new THREE.Group()), tail = mark(new THREE.Group());
    root.name = name;
    const body = part(root, ball(0.2), hex, 0, 0.2, 0, [0.85, 0.8, 1.45]);
    head.position.set(0, 0.3, 0.3); root.add(head);
    part(head, ball(0.13), hex, 0, 0, 0.04);
    for (const s of [-1, 1]) { part(head, new THREE.ConeGeometry(0.045, 0.1, 4), hex, s * 0.075, 0.11, 0.0); part(head, ball(0.018), DARK, s * 0.05, 0.03, 0.15); }
    part(head, ball(0.02), NOSE, 0, -0.01, 0.165);
    tail.position.set(0, 0.2, -0.28); root.add(tail);
    part(tail, new THREE.CylinderGeometry(0.03, 0.025, 0.36, 5), hex, 0, 0.05, -0.12, [1, 1, 1]).rotation.x = -1.2;
    /** @type {THREE.Mesh[]} */ const legs = [];
    for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) legs.push(part(root, new THREE.CylinderGeometry(0.035, 0.03, 0.2, 5), hex, sx * 0.1, 0.1, sz * 0.16));
    return { root, head, tail, body, legs };
  }
  const cumin = makeCat('souk:cumin', COATS[0]);
  const roof = L.ROOF_CATS.map((_, i) => makeCat(`souk:roofcat:${i}`, COATS[1 + (i % 3)]));
  for (const c of [cumin, ...roof]) group.add(c.root);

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

  /** Poses one cat: `awake` 0 is a loaf (legs tucked, head low), 1 stands; `w` is how much she has noticed the cat. */
  function pose(/** @type {ReturnType<typeof makeCat>} */ c, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ awake, /** @type {number} */ w, /** @type {number} */ sway, /** @type {number} */ gait) {
    c.root.position.set(x, G.y(x, z), z);
    c.root.rotation.y = yaw;
    c.body.position.y = 0.11 + 0.15 * awake;
    c.body.scale.y = 0.62 + 0.18 * awake;
    c.head.position.set(0, 0.17 + 0.17 * awake + 0.03 * w, 0.28);
    c.head.rotation.x = still ? -0.2 * w : -0.2 * w + Math.sin(T * 0.8 + x) * 0.03; // a look up toward the cat
    c.tail.position.y = 0.12 + 0.1 * awake;
    c.tail.rotation.set(awake * 0.3 + w * 0.6, still ? 0 : sway * (0.25 + 0.4 * w), 0);
    c.legs.forEach((l, k) => { l.scale.y = Math.max(0.01, awake); l.position.y = 0.1 * awake; l.rotation.x = awake * gait * (k % 3 === 0 ? 1 : -1) * 0.5; });
  }

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    const step = Math.min(dt, 0.1);
    S += step;
    if (!still) T += step;
    frames++;
    Z.cuminPose(T, cp);
    const wc = noticed[0] = Z.notice(cp.x, cp.z, cat, Z.NOTICE.cumin);
    // she turns to a cat that comes near, a little, even in her sleep: it only opens her eyes in spirit (she lifts her head, her tail moves)
    const yawC = cat && wc > 0 && cp.awake < 1 ? Z.turnToward(cp.yaw, Math.atan2(cat.x - cp.x, cat.z - cp.z), wc * 0.6) : cp.yaw;
    pose(cumin, cp.x, cp.z, yawC, cp.awake, wc * (0.4 + 0.6 * cp.awake), Math.sin(T * 1.7), cp.moving && !still ? Math.sin(T * 5) : 0);
    cumin.root.position.y += cp.moving && !still ? Math.abs(Math.sin(T * 5)) * 0.015 : 0;
    roof.forEach((c, i) => {
      Z.roofCatPose(i, T, rp);
      const w = noticed[i + 1] = Z.notice(rp.x, rp.z, cat, Z.NOTICE.roof);
      pose(c, rp.x, rp.z, cat && w > 0 ? Z.turnToward(rp.yaw, Math.atan2(cat.x - rp.x, cat.z - rp.z), w * 0.8) : rp.yaw, 0, w, Math.sin(T * 1.1 + i), 0);
      c.body.scale.y += still ? 0 : rp.breath * 0.012; // a slow breath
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
