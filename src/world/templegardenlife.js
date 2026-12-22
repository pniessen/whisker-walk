// =============================================================================
// STILLWATER GARDEN (slice 2: life). THE DRAWING of the garden's ambient life: Moss the turtle on her slow round of the moss mounds, the heron on its rock (wading a few steps, stepping aside from a
// cat who comes close), nine koi (three colours, one instanced draw) that gather where a still or creeping cat sits near the bank, one dragonfly, and three quiet sound spots (existing sounds only).
// Where each one IS comes from templegardenmove.js alone, a pure function of the life's one clock T; under reduced motion T stays at STILL_T and the school never gathers, so everything holds still.
// Nothing is solid, nothing chases or can be caught; no people, no offerings, no bell. Part of the lazy stage (templegardenstageb.js); nothing here runs at start-up. Reads no clock, draws no random number.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as M from './templegardenmove.js';
import { SOUND_SPOTS, TIMING, LIFE_COUNTS } from './templegardenlifeplan.js';
import { HERON_ROCK } from './templegardenplan.js';

const KOI_COLOURS = Object.freeze([0xe8672a, 0xf2efe6, 0xe3b53a]); // orange, white, gold
const KOI_Y = 0.06; // m: just over the water's surface (0.02), as the Greenhouse's koi are
const HEAR = 7; // m: how near the cat has to be to hear a sound spot
const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => K.paint(K.place(new THREE.SphereGeometry(r, 8, 6), x, y, z, o), hex, 0);
const stick = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => K.paint(K.place(new THREE.CylinderGeometry(r * 0.8, r, h, 5), x, y, z, o), hex, 0);

/** Moss's shell (a green-brown dome with paler plates), four feet and a short tail. Facing +z; the head is its own geometry (it turns). */
function mossBody() {
  const parts = [K.paint(K.place(new THREE.SphereGeometry(0.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.1, -0.02, { sy: 0.75, sz: 1.15 }), 0x6b7a3a, 0)];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; parts.push(ball(0.07, Math.cos(a) * 0.14, 0.27 - Math.hypot(Math.cos(a), Math.sin(a)) * 0.02, Math.sin(a) * 0.16 - 0.02, 0x93a35a, { sy: 0.45 })); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(ball(0.07, sx * 0.2, 0.06, sz * 0.2, 0x8a9a5e, { sy: 0.9, sz: 1.3 }));
  parts.push(K.paint(K.place(new THREE.ConeGeometry(0.04, 0.12, 4), 0, 0.07, -0.37, { pitch: -Math.PI / 2 }), 0x8a9a5e, 0));
  return merged(parts);
}
/** Moss's head: a round green head with two small dark eyes, its pivot at the neck. */
function mossHead() {
  return merged([ball(0.1, 0, 0, 0.08, 0x9aab62, { sz: 1.2 }), ball(0.022, -0.06, 0.04, 0.16, 0x1c1410), ball(0.022, 0.06, 0.04, 0.16, 0x1c1410)]);
}
/** The heron: a grey body, white breast, two long legs, a tail; the neck and head are their own piece (they turn). Facing +z, about 1.1 m to the crown. */
function heronBody() {
  return merged([
    ball(0.17, 0, 0.62, -0.02, 0x8a9096, { sy: 0.85, sz: 1.7 }), ball(0.1, 0, 0.6, 0.18, 0xeceae2, { sz: 1.2 }), // body, breast
    K.paint(K.place(new THREE.ConeGeometry(0.06, 0.3, 4), 0, 0.58, -0.36, { pitch: -Math.PI / 2 }), 0x5d6369, 0), // tail
    stick(0.018, 0.5, -0.07, 0.25, 0.02, 0xb3a56a), stick(0.018, 0.5, 0.07, 0.25, 0.02, 0xb3a56a), // legs
    ball(0.03, -0.07, 0.01, 0.06, 0xb3a56a, { sy: 0.4, sz: 2 }), ball(0.03, 0.07, 0.01, 0.06, 0xb3a56a, { sy: 0.4, sz: 2 }), // feet
  ]);
}
/** The neck, head and long pale beak, pivoting at the neck's root (the origin), the neck curving up and a little forward. */
function heronHead() {
  return merged([
    stick(0.03, 0.32, 0, 0.14, 0.06, 0xd6d8d6, { pitch: 0.35 }), stick(0.026, 0.28, 0, 0.38, 0.14, 0xd6d8d6, { pitch: -0.2 }),
    ball(0.055, 0, 0.55, 0.12, 0xe9e9e4, { sz: 1.2 }), ball(0.012, -0.04, 0.57, 0.16, 0x1c1410), ball(0.012, 0.04, 0.57, 0.16, 0x1c1410),
    K.paint(K.place(new THREE.ConeGeometry(0.028, 0.3, 4), 0, 0.54, 0.31, { pitch: Math.PI / 2 }), 0xe3b84a, 0), // beak
    K.paint(K.place(new THREE.ConeGeometry(0.02, 0.2, 4), 0, 0.57, -0.07, { pitch: -Math.PI / 2 }), 0x30353a, 0), // a dark crest
  ]);
}
/** One koi, long in z: a body, a tail fan and two fins (painted white; each fish's colour is its instance colour). */
function koiGeometry() {
  return merged([
    ball(0.1, 0, 0, 0, 0xffffff, { sx: 0.8, sy: 0.6, sz: 2.1 }),
    K.paint(K.place(new THREE.ConeGeometry(0.1, 0.22, 4), 0, 0, -0.3, { pitch: -Math.PI / 2, sy: 0.4 }), 0xffffff, 0),
    K.paint(K.place(new THREE.ConeGeometry(0.05, 0.12, 3), -0.1, 0, 0.04, { pitch: Math.PI / 2, roll: 1.2 }), 0xffffff, 0), K.paint(K.place(new THREE.ConeGeometry(0.05, 0.12, 3), 0.1, 0, 0.04, { pitch: Math.PI / 2, roll: -1.2 }), 0xffffff, 0),
  ]);
}

export function createTemplegardenLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null, audio?: import('../types/net.js').AudioApi | null, player?: { stalking?: boolean } | null }} */ ctx) {
  const { scene, audio } = ctx, still = !!ctx.reducedMotion;
  const bare = !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7);
  const group = new THREE.Group();
  group.name = 'templegarden:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });

  // ---- Moss ---------------------------------------------------------------------------------------------------------------------------------
  const mossGeo = mossBody(), mossHeadGeo = mossHead();
  const moss = mark(new THREE.Group());
  moss.name = 'templegarden:moss';
  moss.add(mark(new THREE.Mesh(mossGeo, mat)));
  const mossHeadMesh = mark(new THREE.Mesh(mossHeadGeo, mat));
  mossHeadMesh.position.set(0, 0.1, 0.3);
  moss.add(mossHeadMesh);
  moss.scale.setScalar(1.5);
  group.add(moss);

  // ---- the heron ----------------------------------------------------------------------------------------------------------------------------
  const heronGeo = heronBody(), heronHeadGeo = heronHead();
  const heron = mark(new THREE.Group());
  heron.name = 'templegarden:heron';
  heron.add(mark(new THREE.Mesh(heronGeo, mat)));
  const heronNeck = mark(new THREE.Mesh(heronHeadGeo, mat));
  heronNeck.position.set(0, 0.64, 0.2);
  heron.add(heronNeck);
  group.add(heron);

  // ---- the koi: one instanced draw -----------------------------------------------------------------------------------------------------------
  const koiGeo = koiGeometry(), koiMat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.6 });
  const koi = new THREE.InstancedMesh(koiGeo, koiMat, LIFE_COUNTS.koi);
  mark(koi);
  koi.name = 'templegarden:koi';
  koi.frustumCulled = false;
  const c = new THREE.Color();
  for (let i = 0; i < LIFE_COUNTS.koi; i++) koi.setColorAt(i, c.setHex(KOI_COLOURS[M.KOI_PLAN[i].colour]));
  group.add(koi);

  // ---- the dragonfly: a pooled point (left out on the bare rung) -------------------------------------------------------------------------------
  const flyPos = new Float32Array(3);
  const flyGeo = new THREE.BufferGeometry();
  flyGeo.setAttribute('position', new THREE.BufferAttribute(flyPos, 3));
  const flyMat = new THREE.PointsMaterial({ size: 0.08, sizeAttenuation: true, color: 0x4fb7c4, fog: true });
  const fly = mark(new THREE.Points(flyGeo, flyMat));
  fly.name = 'templegarden:dragonfly'; fly.frustumCulled = false;
  fly.visible = !bare && LIFE_COUNTS.dragonflies > 0;
  group.add(fly);

  // ---- per frame ------------------------------------------------------------------------------------------------------------------------------
  const mp = M.newPose(), hp = M.newPose(), kp = { x: 0, z: 0, yaw: 0 }, fp = { x: 0, y: 0, z: 0 }, target = { x: 0, z: 0 }, dummy = new THREE.Object3D();
  let T = M.STILL_T, g = 0, drawn = 0, disposed = false, soundT = 0, lastX = NaN, lastZ = NaN, restS = 0;
  const nextAt = SOUND_SPOTS.map((_, i) => 3 + hash01(i, 0, 11) * 6);
  let heard = 0;
  // The story's hold (src/placestory/templegarden): where it leads Moss (null: she goes her own round), whether the heron stands on its rock, and the one point the school gathers at. Nothing here is saved.
  /** @type {{ moss?: { x: number, z: number, y?: number, yaw: number, head?: number, walking?: boolean, sleep?: boolean } | null, heron?: boolean, koiAt?: { x: number, z: number } | null } | null} */
  let hold = null;
  let rockK = 0;

  /** The sound spots: a soft kettle tick, a bamboo creak, a drop at the bank, each at its own seeded pace while the cat is near and the game is not muted. Existing sounds only; sound is not motion, so reduced motion keeps it. */
  function sounds(/** @type {number} */ dt, /** @type {{ x: number, z: number } | undefined} */ cat) {
    soundT += dt;
    SOUND_SPOTS.forEach((s, i) => {
      if (soundT < nextAt[i]) return;
      nextAt[i] = soundT + 7 + hash01(i, Math.floor(soundT), 12) * 6;
      const d = cat ? Math.hypot(cat.x - s.x, cat.z - s.z) : Infinity;
      if (d > HEAR || !audio || audio.isMuted?.() !== false) return;
      const v = 0.22 * (1 - d / HEAR);
      try { if (s.id === 'grove-breeze') audio.creak?.(v); else audio.tick?.(s.id === 'kettle' ? v : v * 0.7); heard++; } catch { /* sound is optional */ }
    });
  }

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    if (!still) T += Math.min(dt, 0.1);
    const sit = !!cat && Number.isFinite(lastX) && Math.hypot(cat.x - lastX, cat.z - lastZ) < 0.1 * dt; // under 0.1 m/s: sitting or creeping low
    if (cat) { lastX = cat.x; lastZ = cat.z; }
    restS = sit ? restS + dt : 0;
    drawn++;
    M.mossPose(T, cat, mp);
    if (hold?.moss) Object.assign(mp, { head: 0, y: 0, walking: false }, hold.moss);
    moss.position.set(mp.x, mp.y + (mp.walking && !still ? Math.abs(Math.sin(T * 3)) * 0.015 : 0), mp.z);
    moss.rotation.y = mp.yaw;
    mossHeadMesh.rotation.y = mp.head;
    mossHeadMesh.visible = !hold?.moss?.sleep; // (asleep: the head tucked in)
    M.heronPose(T, cat, hp);
    rockK = Math.max(0, Math.min(1, rockK + (hold?.heron ? dt : -dt) / 3));
    if (rockK > 0) { hp.x += (HERON_ROCK.x - hp.x) * rockK; hp.z += (HERON_ROCK.z - hp.z) * rockK; hp.y += (M.HERON_STAND_Y - hp.y) * rockK; hp.walking = hp.walking && rockK < 1; }
    heron.position.set(hp.x, hp.y + (hp.walking && !still ? Math.abs(Math.sin(T * 2.4)) * 0.04 : 0), hp.z);
    heron.rotation.y = hp.yaw;
    heronNeck.rotation.y = hp.head;
    const low = !still && (!!ctx.player?.stalking || restS >= M.NEAR.sit);
    if (hold?.koiAt) { target.x = hold.koiAt.x; target.z = hold.koiAt.z; }
    const aim = still ? null : hold?.koiAt ? target : M.koiTarget(cat, low, target);
    g = still ? 0 : Math.max(0, Math.min(1, g + (aim ? 1 : -1) * dt / TIMING.koiGatherS));
    for (let i = 0; i < LIFE_COUNTS.koi; i++) {
      M.koiPose(i, T, g, aim ?? (g > 0 ? target : null), kp);
      dummy.position.set(kp.x, KOI_Y, kp.z);
      dummy.rotation.set(0, kp.yaw, 0);
      dummy.updateMatrix();
      koi.setMatrixAt(i, dummy.matrix);
    }
    koi.instanceMatrix.needsUpdate = true;
    M.dragonflyPose(T, fp);
    flyPos[0] = fp.x; flyPos[1] = fp.y; flyPos[2] = fp.z;
    flyGeo.attributes.position.needsUpdate = true;
    sounds(dt, cat);
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** The story's hold on Moss, the heron and the school (null lets them go): see `hold` above. */
    setStory(/** @type {typeof hold} */ h) { hold = h; },
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ frames: drawn, gather: g, heard, moss: { x: mp.x, z: mp.z }, heron: { x: hp.x, z: hp.z }, koi: LIFE_COUNTS.koi }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const geo of [mossGeo, mossHeadGeo, heronGeo, heronHeadGeo, koiGeo, flyGeo]) geo.dispose();
      for (const m of [mat, koiMat, flyMat]) m.dispose();
      koi.dispose();
    },
  };
}
