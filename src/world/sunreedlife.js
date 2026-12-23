// =============================================================================
// SUNREED (slice 2: life). THE DRAWING of the village's ambient life: Mishmish the lead, the mouse mother and her two young, the hoopoe, the two ducks, the potter's cat and the baker's cat (animals only; no
// people, no writing; the mice are neighbours and nothing here hunts or frightens). Where each one stands and walks is pyramidslifeplan.js, walked by sunreedlifemove.js: a pure function of the life's one
// clock T and the cat's spot; under reduced motion T stays at STILL_T and everything holds still. They notice the cat within a radius and turn to her, sit up or hop; nothing chases, flees or is solid.
// The sound spots play EXISTING sounds only, while she stands near one. Part of the lazy stage (sunreedstageb.js); nothing here runs at start-up. Draws no random number and reads no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { paint, place } from './hollowkit.js';
import * as L from './pyramidslifeplan.js';
import * as M from './sunreedlifemove.js';
import { sandY } from './pyramidsplan.js';
import { createSunreedWing } from './sunreedwing.js';
import { createSunreedWater } from './sunreedwater.js';
import { createSunreedRock } from './sunreedrock.js';
import { makeSunreedPalms } from './sunreedpalms.js';
import { addSunreedBuilt } from './sunreedbuilt.js';
import { createWorldCat, coat as catCoat, catBelonging } from './lively/cat.js'; // the doorway cats are the game's own cat (lively layer)
import { createSunreedWind } from './sunreedwind.js'; // the wind-and-motion pass: cloth and tall reeds

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.SphereGeometry(r, 6, 4), x, y, z, o), hex, 0);
const cone = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.ConeGeometry(r, h, 5), x, y, z, o), hex, 0);

/** Mishmish, facing +z, sitting low: body, head, ears, a pale chest, a tail. `coat` and `patch` are the two colours. */
const catBody = (/** @type {number} */ coat, /** @type {number} */ patch) => merged([
  ball(0.22, 0, 0.26, 0, coat, { sy: 0.9, sz: 1.5 }), ball(0.15, 0, 0.42, 0.34, coat), ball(0.07, 0, 0.36, 0.46, patch, { sz: 0.8 }), ball(0.1, 0, 0.3, 0.2, patch, { sy: 0.8 }),
  cone(0.05, 0.12, -0.08, 0.58, 0.32, coat), cone(0.05, 0.12, 0.08, 0.58, 0.32, coat), ball(0.02, -0.05, 0.45, 0.48, 0x1c1410), ball(0.02, 0.05, 0.45, 0.48, 0x1c1410),
  paint(place(new THREE.CylinderGeometry(0.035, 0.05, 0.5, 5), 0, 0.2, -0.42, { pitch: 1.1 }), coat, 0),
]);
/** A mouse, facing +z: a grey-brown body, big round ears, a pink nose, a thin tail. */
const mouseBody = () => merged([ball(0.07, 0, 0.07, 0, 0x9a8a7a, { sz: 1.5 }), ball(0.045, 0, 0.09, 0.1, 0xa89888), ball(0.035, -0.04, 0.14, 0.09, 0xd8aaa0), ball(0.035, 0.04, 0.14, 0.09, 0xd8aaa0), ball(0.015, 0, 0.09, 0.15, 0xd88a8a), paint(place(new THREE.CylinderGeometry(0.008, 0.012, 0.16, 4), 0, 0.04, -0.17, { pitch: 1.4 }), 0xc9a8a0, 0)]);
/** The hoopoe, facing +z: a pinkish-brown body, a fan crest, a long thin bill, black-and-white barred wings. */
const hoopoeBody = () => merged([ball(0.08, 0, 0.18, 0, 0xc9906a, { sz: 1.4 }), ball(0.055, 0, 0.26, 0.09, 0xd2a07a), cone(0.03, 0.12, 0, 0.35, 0.05, 0xd2813a, { pitch: -0.5 }), cone(0.012, 0.12, 0, 0.26, 0.2, 0x3a2a22, { pitch: Math.PI / 2 }), paint(place(new THREE.BoxGeometry(0.17, 0.02, 0.15), 0, 0.22, -0.03), 0x2a2622, 0), paint(place(new THREE.BoxGeometry(0.17, 0.02, 0.04), 0, 0.225, -0.03), 0xf2ead6, 0), cone(0.03, 0.12, 0, 0.17, -0.14, 0x2a2622, { pitch: -Math.PI / 2 }), paint(place(new THREE.CylinderGeometry(0.01, 0.01, 0.12, 4), 0, 0.06, 0.02), 0x6a5a50, 0)]);
/** A duck, facing +z: a brown body with a green head, an orange bill and a short tail. */
const duckBody = () => merged([ball(0.15, 0, 0.15, 0, 0x9a7a52, { sy: 0.8, sz: 1.5 }), ball(0.09, 0, 0.32, 0.15, 0x2f6f4a), cone(0.035, 0.1, 0, 0.31, 0.27, 0xe0782a, { pitch: Math.PI / 2 }), cone(0.06, 0.14, 0, 0.2, -0.26, 0x7a5a38, { pitch: -Math.PI / 2 })]);

export function createSunreedLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: Record<string, ((volume?: number, pitch?: number) => void) | undefined> | null, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const group = new THREE.Group();
  group.name = 'sunreed:life';
  scene.add(group);
  const rock = createSunreedRock(ctx); // the rock-and-bark beauty pass (sunreedrock.js): null on a LITE tier
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });

  const geos = { mishmish: catBody(0xd98a3c, 0xf2dcb8), mouse: mouseBody(), hoopoe: hoopoeBody(), duck: duckBody() };
  /** @type {{ mesh: THREE.Mesh, kind: keyof typeof M.NOTICE, route: readonly (readonly { x: number, z: number }[])[], spot: { x: number, z: number }, speed: number, lag: number, scale: number, phase: number, wc?: ReturnType<typeof createWorldCat> }[]} */
  const folk = [];
  const add = (/** @type {keyof typeof geos} */ g, /** @type {string} */ name, /** @type {keyof typeof M.NOTICE} */ kind, /** @type {{ spot: { x: number, z: number }, route: readonly (readonly { x: number, z: number }[])[] }} */ c, /** @type {number} */ speed, lag = 0, scale = 1, phase = 0) => {
    const mesh = /** @type {THREE.Mesh} */ (mark(new THREE.Mesh(geos[g], mat)));
    mesh.name = `sunreed:${name}`;
    mesh.scale.setScalar(scale);
    group.add(mesh);
    folk.push({ mesh, kind, route: c.route, spot: c.spot, speed, lag, scale, phase });
  };
  add('mishmish', 'mishmish', 'mishmish', L.MISHMISH, M.SPEED.mishmish);
  L.MICE.forEach((c, i) => add('mouse', `mouse${i}`, 'mouse', c, M.SPEED.mouse, i * 1.5, i ? 1.1 : 1.6, i)); // (a child's eye must find them: bigger than life, the mother biggest)
  add('hoopoe', 'hoopoe', 'hoopoe', L.HOOPOE, M.SPEED.hoopoe);
  L.DUCKS.forEach((c, i) => add('duck', `duck${i}`, 'duck', c, M.SPEED.duck, i * 2.6, 1, i));
  /** The two doorway cats: the game's own cat (lively/cat.js), sitting by her door with her one small belonging beside her (in the scene, so the life group stays animals only). */
  /** @type {THREE.Object3D[]} */ const belongings = [];
  const doorCat = (/** @type {string} */ name, /** @type {typeof L.VILLAGE_CATS[number]} */ c, /** @type {number} */ phase, /** @type {ReturnType<typeof catCoat>} */ cc, /** @type {'bowl' | 'cushion' | 'ball'} */ kind, /** @type {number} */ hex) => {
    const wc = createWorldCat({ name: `sunreed:${name}`, coat: cc, seed: phase, reducedMotion: still, notice: M.NOTICE.village });
    group.add(wc.root);
    const b = catBelonging(kind, hex); b.position.set(c.spot.x + 0.55, sandY(c.spot.x), c.spot.z - 0.2); scene.add(b); belongings.push(b);
    folk.push({ mesh: /** @type {THREE.Mesh} */ (/** @type {unknown} */ (wc.root)), kind: 'village', route: c.route, spot: c.spot, speed: 0, lag: 0, scale: 1, phase, wc });
  };
  doorCat('potters-cat', L.VILLAGE_CATS[0], 0, catCoat('tabby', 0x7a6a5a, 0xe6d8c0, 0x5a4a3a), 'bowl', 0xb0623a);
  doorCat('bakers-cat', L.VILLAGE_CATS[1], 2, catCoat('tabby', 0xe8dcc4, 0xfaf3e4, 0xc9b48a), 'cushion', 0xd8b878);

  const wings = createSunreedWing({ scene, reducedMotion: still, tier: ctx.tier }); // the egret, the kite and the butterflies (sunreedwing.js): their own two draws, beside the group
  const water = createSunreedWater({ scene, reducedMotion: still, tier: ctx.tier }); // the river's ruffles and the bank's damp (sunreedwater.js): two draws

  const pose = { x: 0, z: 0, yaw: 0 };
  /** @type {number[]} */ const beat = L.SOUND_SPOTS.map(() => -1);
  /** @type {Record<string, number>} */ const noticed = {};
  let T = M.STILL_T, S = 0, disposed = false, frames = 0;
  /** @type {readonly { x: number, z: number, yaw: number }[] | null} */ let family = null; // the story leads the three mice (placestory/sunreed): null leaves them to their own rounds

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    if (!still) { T += Math.min(dt, 0.1); S += Math.min(dt, 0.1); }
    frames++;
    wings.update(T, cat); water.update(T, cat);
    palmsDrawn.update(_t, cat);
    breeze.update(_t, cat);
    for (const k of Object.keys(noticed)) noticed[k] = 0;
    for (const f of folk) {
      const led = f.kind === 'mouse' ? family?.[f.phase] : undefined;
      if (led) { pose.x = led.x; pose.z = led.z; pose.yaw = led.yaw; } else if (f.speed > 0) M.routePose(f.route, f.speed, T, pose, f.lag); else { pose.x = f.spot.x; pose.z = f.spot.z; pose.yaw = 0.6 + f.phase; } // the doorway cats stay by their doors
      const w = M.notice(pose.x, pose.z, cat, M.NOTICE[f.kind]);
      noticed[f.kind] = Math.max(noticed[f.kind] ?? 0, w);
      const yaw = cat && w > 0 ? M.turnToward(pose.yaw, Math.atan2(cat.x - pose.x, cat.z - pose.z), w * 0.85) : pose.yaw;
      if (f.wc) { f.wc.pose(T, { x: pose.x, y: sandY(pose.x), z: pose.z, yaw: pose.yaw }, 'sit', 0, cat); continue; }
      let lift = 0, pitch = 0;
      if (!still) {
        if (f.kind === 'hoopoe') lift = Math.abs(Math.sin(T * 4 + f.phase)) * (0.02 + 0.05 * w); // its hop-and-flit; a bigger hop when she comes near
        else if (f.kind === 'duck') pitch = Math.sin(T * 2 + f.phase) * 0.06 + w * 0.1; // bobbing, a turn of the head
        else if (f.kind === 'village') lift = Math.sin(T * 1.3 + f.phase) * 0.008; // slow breathing
      }
      if (f.kind === 'mouse') pitch = -0.7 * w; // sits up to look at her
      if (f.kind === 'mishmish' || f.kind === 'village') pitch = -0.12 * w; // lifts her head
      f.mesh.position.set(pose.x, sandY(pose.x) + lift, pose.z);
      f.mesh.rotation.set(pitch, yaw, 0);
    }
    // ---- the sound spots: while she stands near one, its own small sound every PERIOD seconds (existing sounds; nothing new is recorded) ----
    L.SOUND_SPOTS.forEach((spot, i) => {
      const k = M.beatOf(S, i);
      if (k === beat[i]) return;
      beat[i] = k;
      const pick = M.SOUND_OF[spot.kind];
      if (pick && M.heard(spot, cat)) audio?.[pick[0]]?.(pick[1], pick[2]);
    });
  }
  // the date palms (sunreedpalms.js): in HIGH and LOW they replace the cone palms the stage drew; LITE keeps the cones
  const palmsDrawn = makeSunreedPalms({ tier: ctx.tier, reducedMotion: still });
  if (palmsDrawn.stats.draws) {
    const cones = scene.getObjectByName('sunreedb:palms');
    if (cones) { scene.remove(cones); /** @type {THREE.Mesh} */ (cones).geometry.dispose(); }
    scene.add(palmsDrawn.object);
  }
  const builtDrawn = addSunreedBuilt(scene, ctx.tier); // the wall, granaries, stalls and monuments (sunreedbuilt.js): they replace the plain ones
  const breeze = createSunreedWind({ scene, reducedMotion: still, tier: ctx.tier });
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    wings, water,
    /** The story's call: the three mice (mother first) stand where it says, or null gives them back to their rounds. */
    setFamily(/** @type {readonly { x: number, z: number, yaw: number }[] | null} */ spots) { family = spots; },
    /** What the last frame shows (a test and the picture sheet read it): how strongly each kind has noticed the cat, and the frame count. */
    state: () => ({ frames, noticed: { ...noticed }, creatures: folk.length, mishmish: { x: folk[0].mesh.position.x, z: folk[0].mesh.position.z, yaw: folk[0].mesh.rotation.y } }),
    dispose() {
      if (disposed) return;
      disposed = true;
      wings.dispose(); water.dispose();
      scene.remove(group);
      for (const b of belongings) { scene.remove(b); /** @type {THREE.Mesh} */ (b).geometry.dispose(); }
      for (const f of folk) f.wc?.dispose();
      rock?.dispose();
      breeze.dispose();
      scene.remove(palmsDrawn.object);
      palmsDrawn.dispose();
      builtDrawn.dispose();
      for (const g of Object.values(geos)) g.dispose();
      mat.dispose();
    },
  };
}
