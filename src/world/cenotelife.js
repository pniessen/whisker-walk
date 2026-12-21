// =============================================================================
// CENOTE PUEBLO (slice 2: life). THE DRAWING of the village's ambient life: the dog asleep on the blue door's step, five iguanas on the garden wall, a motmot on the plaza trees, six swallows over the
// water and the lane's foot, eight fish in the cenote. NO PEOPLE (the spec's care rule C1). Where each one IS comes from cenotelifeplan.js alone, a pure function of the life's one clock T; under
// reduced motion T stays at STILL_T, so everything holds still. Nothing is solid, nothing chases; the cat nearby makes them look up or ease aside, never run. Sound spots use the walk's existing
// audio (peep, tick) only. Eight meshes in all. Part of the lazy stage (cenotestageb.js); nothing here runs at start-up. Draws no random number and reads no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { paint, place } from './hollowkit.js';
import * as L from './cenotelifeplan.js';

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.SphereGeometry(r, 8, 6), x, y, z, o), hex, 0);
const cone = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.ConeGeometry(r, h, 5), x, y, z, o), hex, 0);

const DOG = { fur: 0xc9a06a, dark: 0x8a6238, nose: 0x2a1c14 };
/** The dog's body, curled on the step (facing +z): a long low body, haunch and front paws; the head and tail are their own pieces. */
const dogBody = () => merged([ball(0.3, 0, 0.26, 0, DOG.fur, { sy: 0.8, sz: 1.5 }), ball(0.22, 0, 0.2, -0.3, DOG.fur, { sy: 0.85 }), ball(0.07, -0.1, 0.07, 0.5, DOG.fur, { sz: 1.8 }), ball(0.07, 0.1, 0.07, 0.5, DOG.fur, { sz: 1.8 })]);
/** The head: pivots at the neck. Muzzle, nose, two eyes (closed lines are the dark brow), two floppy ears. */
const dogHead = () => merged([ball(0.17, 0, 0, 0.1, DOG.fur, { sz: 1.1 }), ball(0.1, 0, -0.04, 0.27, 0xdcb98a, { sz: 1.3 }), ball(0.035, 0, 0.0, 0.4, DOG.nose), ball(0.025, -0.07, 0.07, 0.2, DOG.nose), ball(0.025, 0.07, 0.07, 0.2, DOG.nose), ball(0.07, -0.16, 0.0, 0.05, DOG.dark, { sy: 1.5 }), ball(0.07, 0.16, 0.0, 0.05, DOG.dark, { sy: 1.5 })]);
const dogTail = () => paint(place(new THREE.CylinderGeometry(0.03, 0.05, 0.36, 5), 0, 0.15, 0, { pitch: -0.9 }), DOG.dark, 0);

/** One iguana lying along +z: a long grey-green body and a tail with a spine ridge, a head, four splayed legs. Painted once, drawn five times. */
function iguana() {
  const g = 0x8f9a6a, d = 0x6d7a4e;
  return merged([
    ball(0.1, 0, 0.1, 0, g, { sy: 0.7, sz: 2.0 }), ball(0.06, 0, 0.11, 0.26, g, { sz: 1.3 }), ball(0.02, -0.03, 0.14, 0.31, 0x1c1410), ball(0.02, 0.03, 0.14, 0.31, 0x1c1410),
    paint(place(new THREE.ConeGeometry(0.06, 0.55, 5), 0, 0.07, -0.42, { pitch: -Math.PI / 2 }), d, 0), // the tail, tapering back
    ...[-1, 1].flatMap((s) => [ball(0.035, s * 0.11, 0.04, 0.1, d, { sy: 0.6, sz: 1.5 }), ball(0.035, s * 0.11, 0.04, -0.12, d, { sy: 0.6, sz: 1.5 })]),
    ...[0, 1, 2, 3].map((i) => cone(0.025, 0.06, 0, 0.19, 0.1 - i * 0.1, d)), // the spines along the back
  ]);
}

const MOT = { body: 0x4a8f6a, cap: 0x2f5fa0, belly: 0xc98a4a, tail: 0x2f5f6a, beak: 0x1c1410 };
/** The motmot sitting up (facing +z): green back, a blue cap, an orange-brown belly, a dark beak; the long racket tail is its own piece, pivoting at the root. */
const motmotBody = () => merged([ball(0.1, 0, 0.14, 0, MOT.body, { sy: 1.25 }), ball(0.08, 0, 0.12, 0.03, MOT.belly, { sy: 1.1 }), ball(0.065, 0, 0.3, 0.04, MOT.cap), paint(place(new THREE.ConeGeometry(0.02, 0.1, 5), 0, 0.29, 0.14, { pitch: Math.PI / 2 }), MOT.beak, 0), ball(0.014, -0.04, 0.32, 0.09, 0x1c1410), ball(0.014, 0.04, 0.32, 0.09, 0x1c1410)]);
const motmotTail = () => merged([paint(place(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 4), 0, -0.17, -0.02), MOT.tail, 0), ball(0.04, 0, -0.36, -0.02, MOT.tail, { sy: 1.6, sz: 0.5 })]);

/** A swallow gliding (facing +z): dark blue back, pale belly, swept wings spread in a shallow V and a forked tail. One geometry, six instances. */
function swallow() {
  const w = new THREE.BufferGeometry();
  w.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0.02, 0.1, 0.5, 0.06, -0.06, 0, 0.02, -0.1, 0, 0.02, 0.1, 0, 0.02, -0.1, -0.5, 0.06, -0.06]), 3));
  w.computeVertexNormals();
  return merged([ball(0.07, 0, 0, 0, 0x24385a, { sz: 2.2 }), ball(0.05, 0, -0.03, 0.04, 0xe8dcc4, { sz: 1.6 }), paint(w, 0x24385a, 0), cone(0.03, 0.2, -0.03, 0, -0.2, 0x24385a, { pitch: -Math.PI / 2 }), cone(0.03, 0.2, 0.03, 0, -0.2, 0x24385a, { pitch: -Math.PI / 2 })]);
}

/** A small fish (facing +z): a flat silver-green body and a forked tail. */
const fish = () => merged([ball(0.1, 0, 0, 0, 0x9fb8a8, { sx: 0.45, sz: 1.6 }), cone(0.07, 0.14, 0, 0, -0.22, 0x7f9a8a, { pitch: -Math.PI / 2, sx: 0.4 })]);

export function createCenoteLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: Record<string, ((volume?: number) => void) | undefined> | null, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const bare = !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7);
  const group = new THREE.Group();
  group.name = 'cenote:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const geos = /** @type {THREE.BufferGeometry[]} */ ([]);
  const own = (/** @type {THREE.BufferGeometry} */ g) => { geos.push(g); return g; };
  const mesh = (/** @type {THREE.BufferGeometry} */ g, /** @type {string} */ name, /** @type {THREE.Object3D} */ parent = group) => { const m = mark(new THREE.Mesh(own(g), mat)); m.name = name; parent.add(m); return m; };
  const instanced = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ n, /** @type {string} */ name) => {
    const im = mark(new THREE.InstancedMesh(own(g), mat, n));
    im.name = name; im.frustumCulled = false; group.add(im);
    return /** @type {THREE.InstancedMesh} */ (im);
  };

  // ---- the dog (three meshes: body, head, tail) ----
  const dog = mark(new THREE.Group());
  dog.name = 'cenote:dog';
  mesh(dogBody(), 'cenote:dog:body', dog);
  const head = mesh(dogHead(), 'cenote:dog:head', dog); head.position.set(0, 0.3, 0.42);
  const tail = mesh(dogTail(), 'cenote:dog:tail', dog); tail.position.set(0, 0.2, -0.45);
  group.add(dog);
  // ---- the iguanas, the swallows and the fish (an instanced draw each); the bare rung draws fewer swallows and fish ----
  const nIg = L.IGUANAS.length, nSw = bare ? 3 : L.SWALLOWS.length, nFi = bare ? 4 : L.FISH.length;
  const iguanas = instanced(iguana(), nIg, 'cenote:iguanas');
  const swallows = instanced(swallow(), nSw, 'cenote:swallows');
  const fishes = instanced(fish(), nFi, 'cenote:fish');
  // ---- the motmot (two meshes: body, tail) ----
  const motmot = mark(new THREE.Group());
  motmot.name = 'cenote:motmot';
  mesh(motmotBody(), 'cenote:motmot:body', motmot);
  const mtail = mesh(motmotTail(), 'cenote:motmot:tail', motmot); mtail.position.set(0, 0.08, -0.06);
  motmot.scale.setScalar(1.5);
  group.add(motmot);

  // ---- per frame ----
  const dp = { x: 0, y: 0, z: 0, yaw: 0, breath: 0, head: 0, tail: 0 }, ip = { x: 0, y: 0, z: 0, yaw: 0, lift: 0, shuffle: 0 };
  const mp = { x: 0, y: 0, z: 0, yaw: 0, tail: 0, flying: false }, sp = { x: 0, y: 0, z: 0, yaw: 0, bank: 0 }, fp = { x: 0, y: 0, z: 0, yaw: 0 };
  const dummy = new THREE.Object3D(), beat = L.SOUND_SPOTS.map(() => -1);
  const noticed = { dog: 0, iguana: 0, motmot: 0, fish: 0 };
  let T = L.STILL_T, S = 0, frames = 0, disposed = false;

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    if (!still) { const step = Math.min(dt, 0.1); T += step; S += step; }
    frames++;
    L.dogPose(T, cat, dp);
    dog.position.set(dp.x, dp.y, dp.z); dog.rotation.y = dp.yaw;
    dog.scale.set(1, still ? 1 : 1 + dp.breath * 0.025, 1);
    head.rotation.x = -0.35 * dp.head - 0.12; // asleep: chin down; head up when the cat is near
    head.position.y = 0.3 + dp.head * 0.08;
    tail.rotation.y = still ? 0 : dp.tail;
    noticed.dog = dp.head;
    let ig = 0;
    for (let i = 0; i < nIg; i++) {
      L.iguanaPose(i, T, cat, ip);
      dummy.position.set(ip.x, ip.y, ip.z); dummy.rotation.set(-0.25 * ip.lift, ip.yaw, 0); dummy.scale.setScalar(1.15); dummy.updateMatrix();
      iguanas.setMatrixAt(i, dummy.matrix);
      ig = Math.max(ig, ip.lift - 0.35);
    }
    iguanas.instanceMatrix.needsUpdate = true;
    noticed.iguana = ig / 0.65;
    L.motmotPose(T, cat, mp);
    motmot.position.set(mp.x, mp.y, mp.z); motmot.rotation.set(mp.flying ? 0.5 : 0, mp.yaw, 0);
    mtail.rotation.z = still ? 0 : mp.tail;
    noticed.motmot = mp.flying ? 0 : L.notice(mp.x, mp.z, cat, L.NOTICE.motmot);
    for (let i = 0; i < nSw; i++) {
      L.swallowPose(i, T, sp);
      dummy.position.set(sp.x, sp.y, sp.z); dummy.rotation.set(0, sp.yaw, sp.bank, 'YXZ'); dummy.scale.setScalar(1); dummy.updateMatrix();
      swallows.setMatrixAt(i, dummy.matrix);
    }
    swallows.instanceMatrix.needsUpdate = true;
    let fw = 0;
    for (let i = 0; i < nFi; i++) {
      L.fishPose(i, T, cat, fp);
      if (cat) fw = Math.max(fw, L.notice(fp.x, fp.z, cat, L.NOTICE.fish));
      dummy.position.set(fp.x, fp.y, fp.z); dummy.rotation.set(0, fp.yaw, 0); dummy.scale.setScalar(1.9); dummy.updateMatrix();
      fishes.setMatrixAt(i, dummy.matrix);
    }
    fishes.instanceMatrix.needsUpdate = true;
    noticed.fish = fw;
    // ---- the sound spots: while she stands near one, its own small sound every SOUND_PERIOD seconds (existing sounds only) ----
    L.SOUND_SPOTS.forEach((spot, i) => {
      const k = Math.floor(S / L.SOUND_PERIOD + i * 0.37);
      if (k === beat[i]) return;
      beat[i] = k;
      if (cat && Math.hypot(cat.x - spot.x, cat.z - spot.z) < L.SOUND_NEAR) audio?.[spot.call]?.(spot.volume);
    });
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** What the last frame shows (a test and the picture sheet read it): how strongly each kind has noticed the cat, and the frame count. */
    state: () => ({ frames, noticed: { ...noticed }, dog: { x: dp.x, z: dp.z }, motmot: { x: mp.x, y: mp.y, z: mp.z } }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const g of geos) g.dispose();
      mat.dispose();
      for (const m of [iguanas, swallows, fishes]) m.dispose();
    },
  };
}
