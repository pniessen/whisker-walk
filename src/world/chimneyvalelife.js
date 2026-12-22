// =============================================================================
// CHIMNEY VALLEY (slice 2: life). THE DRAWING of the valley's ambient life: the balloon keeper, the baker and the potter (villagers from the people kit, in plain work clothes), the six strays
// (five wandering the lane and the field's rim, one dozing by the kiln), the twenty doves on the pigeon wall and the field's stakes, and the fleet's five hovering balloons along the ridge.
// Where each one IS comes from chimneyvalelifemotion.js alone, a pure function of the life's one clock T; under reduced motion T stays at STILL_T, so everything holds still. Nobody chases or
// blocks; the cat nearby makes a person turn or wave, a stray sit and look, a dove hop a pace. Sound spots use the walk's existing audio only. No names, writing, flags or symbols anywhere.
// Part of the lazy stage (chimneyvalestageb.js); nothing here runs at start-up. Draws no random number and reads no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { paint, place } from './hollowkit.js';
import { withLocalUuids } from './localuuids.js';
import * as L from './chimneyvalelifeplan.js';
import * as M from './chimneyvalelifemotion.js';

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.SphereGeometry(r, 8, 6), x, y, z, o), hex, 0);
const cone = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.ConeGeometry(r, h, 5), x, y, z, o), hex, 0);

/** Plain work clothes for the three villagers (garment kinds the kit already has; no costume, no symbol): a cap and jumper, an apron-pale jumper, a plain jumper. */
const DRESS = Object.freeze({
  keeper: { kind: 'adult', sex: 'f', height: 1.66, hairStyle: 'bob', hairColor: 'dark', top: { kind: 'jumper', color: 0x5d7fb8 }, bottom: { kind: 'trousers', color: 0x4a4a52 }, hat: { kind: 'cap', color: 0x8a7a5a } },
  baker: { kind: 'adult', sex: 'm', height: 1.76, girth: 1.1, hairStyle: 'crop', hairColor: 'brown', top: { kind: 'jumper', color: 0xf3eedd }, bottom: { kind: 'trousers', color: 0x5a5a60 }, hat: { kind: 'cap', color: 0xfafaf4 } },
  potter: { kind: 'older', sex: 'f', height: 1.6, girth: 1.02, hairStyle: 'bun', hairColor: 'grey', top: { kind: 'jumper', color: 0xb98a5a }, bottom: { kind: 'trousers', color: 0x3e4a66 }, hat: null },
});

/** A stray cat (facing +z, standing): a body, head, two ears, a tail up behind, four feet. Plain grey-brown; tinted per cat by the instance colour. */
const strayCat = () => merged([
  ball(0.17, 0, 0.3, 0, 0xffffff, { sy: 0.85, sz: 1.7 }), ball(0.12, 0, 0.42, 0.32, 0xffffff), cone(0.04, 0.09, -0.07, 0.55, 0.3, 0xffffff), cone(0.04, 0.09, 0.07, 0.55, 0.3, 0xffffff),
  paint(place(new THREE.CylinderGeometry(0.025, 0.035, 0.42, 5), 0, 0.46, -0.36, { pitch: -0.6 }), 0xe8e0d4, 0),
  ...[-1, 1].flatMap((s) => [ball(0.05, s * 0.09, 0.07, 0.2, 0xe8e0d4, { sz: 1.4 }), ball(0.05, s * 0.09, 0.07, -0.18, 0xe8e0d4, { sz: 1.4 })]),
]);
/** A small dove (facing +z): a white-and-grey body, a round head, a short beak, a fanned tail, two wing quads. */
const dove = () => {
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0.02, 0.08, 0.26, 0.1, -0.02, 0, 0.02, -0.1, 0, 0.02, 0.08, 0, 0.02, -0.1, -0.26, 0.1, -0.02]), 3));
  wing.computeVertexNormals();
  return merged([ball(0.06, 0, 0, 0, 0xf2efe8, { sz: 1.5 }), ball(0.04, 0, 0.06, 0.08, 0xf2efe8), cone(0.012, 0.04, 0, 0.06, 0.14, 0xd8a050, { pitch: Math.PI / 2 }), cone(0.04, 0.12, 0, 0, -0.12, 0xa8a8ac, { pitch: -Math.PI / 2 }), paint(wing, 0xb8b8bc, 0)]);
};
/** A hot-air balloon (envelope, basket, four ropes): soft pastel stripes by the instance colour. Far and high, so it is one merged geometry. */
const balloon = () => merged([
  paint(place(new THREE.SphereGeometry(4.2, 12, 9), 0, 5.2, 0, { sy: 1.15 }), 0xffffff, 0),
  paint(place(new THREE.CylinderGeometry(0.9, 0.7, 1.0, 8), 0, -1.6, 0), 0x9a7a4e, 0),
  ...[[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]].map(([x, z]) => paint(place(new THREE.CylinderGeometry(0.03, 0.03, 3.2, 4), x * 0.6, 0.1, z * 0.6), 0x6b4a2e, 0)),
]);

export function createChimneyvaleLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: Record<string, ((volume?: number) => void) | undefined> | null, tier?: { bare?: boolean, rung?: number } | null, people?: ((o?: object) => ReturnType<typeof import("../people/index.js").createPeopleKit>) | null, lodNear?: () => number, ground?: { y?: (x: number, z: number) => number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const bare = !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7);
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => ctx.ground?.y?.(x, z) ?? 0;
  const group = new THREE.Group();
  group.name = 'chimneyvale:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const geos = /** @type {THREE.BufferGeometry[]} */ ([]);
  const instanced = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ n, /** @type {string} */ name) => {
    geos.push(g);
    const im = mark(new THREE.InstancedMesh(g, mat, n));
    im.name = name; im.frustumCulled = false; group.add(im);
    return /** @type {THREE.InstancedMesh} */ (im);
  };

  // ---- the three villagers (the people kit, when the walk hands its factory over; none under the plain tests) ----
  const kit = typeof ctx.people === 'function' ? withLocalUuids('chimneyvale-people', () => /** @type {NonNullable<typeof ctx.people>} */ (ctx.people)({ reducedMotion: still })) : null;
  const near = ctx.lodNear ?? (() => 12);
  const folk = kit ? M.PEOPLE.map((p) => {
    const person = withLocalUuids(`chimneyvale-person:${p.id}`, () => kit.buildSpot({ x: p.spot.x, z: p.spot.z, .../** @type {Record<string, object>} */ (DRESS)[p.id] }).people[0]);
    for (const extra of kit.people.splice(kit.people.indexOf(person) + 1)) extra.dispose(); // (a pair's child, never wanted)
    const holder = mark(new THREE.Group());
    holder.name = `chimneyvale:person-${p.id}`;
    person.figure.rotation.y = Math.PI; // the kit's figure faces -z; the holder's +z is its front
    holder.add(person.figure);
    person.figure.traverse((/** @type {THREE.Object3D} */ o) => { if (/** @type {THREE.Mesh} */ (o).isMesh) { o.castShadow = false; o.receiveShadow = false; o.userData.noCast = true; } });
    person.setDetail('far');
    kit.pose(person, { mode: 'stand', t: 0, reducedMotion: still }); kit.applyPose(person, 0);
    group.add(holder);
    return { person, holder };
  }) : [];

  // ---- strays (one instanced draw, coats tinted per cat) and doves (one instanced draw) and the balloons (one) ----
  const nStray = bare ? 4 : M.STRAYS.length, nDove = bare ? 12 : L.DOVES.length;
  const strays = instanced(strayCat(), nStray, 'chimneyvale:strays');
  const COATS = [0xb09a80, 0x8a7c6c, 0xc8b898, 0x6a6258, 0xd0c0a0, 0xa89070].map((h) => new THREE.Color(h));
  for (let i = 0; i < nStray; i++) strays.setColorAt(i, COATS[i % COATS.length]);
  const doves = instanced(dove(), nDove, 'chimneyvale:doves');
  const nBal = M.HOVER.length;
  const balloons = instanced(balloon(), nBal, 'chimneyvale:balloons');
  const PASTEL = [0xf0a898, 0xf2d088, 0x98c8e0, 0xb8d8a0, 0xd8b0e0].map((h) => new THREE.Color(h));
  for (let i = 0; i < nBal; i++) balloons.setColorAt(i, PASTEL[i % PASTEL.length]);

  // ---- per frame ----
  const dummy = new THREE.Object3D(), w = { x: 0, z: 0, yaw: 0, moving: false, walked: 0, mode: 'stand', near: 0, look: 0 }, dv = { x: 0, y: 0, z: 0, yaw: 0, flap: 0 }, bp = { x: 0, y: 0, z: 0 };
  const beat = M.SOUND_CALLS.map(() => -1), shown = { person: 0, stray: 0, dove: 0 };
  let T = M.STILL_T, S = 0, frames = 0, disposed = false;

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    if (!still) { const step = Math.min(dt, 0.1); T += step; S += step; }
    frames++;
    folk.forEach((f, i) => {
      M.personAt(i, T, cat, still, w);
      f.holder.position.set(w.x, gy(w.x, w.z), w.z); f.holder.rotation.y = w.yaw;
      if (cat) f.person.holdFar = false;
      const d = cat ? Math.hypot(cat.x - w.x, cat.z - w.z) : 99, lod = near();
      if (d >= lod + 1) { if (f.person.detail !== 'far') f.person.setDetail('far'); } else if (d <= lod - 1 && f.person.detail !== 'near') f.person.setDetail('near');
      if (d < 40 || frames < 3) { kit.pose(f.person, { mode: w.mode, t: T, walked: w.walked, reducedMotion: still }); kit.applyPose(f.person, still ? 0 : Math.min(dt, 0.1)); }
      shown.person = Math.max(shown.person * 0.99, w.near);
    });
    let sn = 0;
    for (let i = 0; i < nStray; i++) {
      M.strayAt(i, T, cat, still, w);
      const doze = M.STRAYS[i].doze;
      dummy.position.set(w.x, gy(w.x, w.z) + (doze ? 0 : w.moving && !still ? Math.abs(Math.sin(w.walked * 5)) * 0.02 : 0), w.z);
      dummy.rotation.set(0, w.yaw, 0);
      dummy.scale.set(1, doze ? 0.55 + (still ? 0 : Math.sin(T * 1.3) * 0.02) : 1, doze ? 1.05 : 1); // the dozer lies low and breathes
      dummy.updateMatrix(); strays.setMatrixAt(i, dummy.matrix);
      sn = Math.max(sn, w.look);
    }
    strays.instanceMatrix.needsUpdate = true; shown.stray = sn;
    let dn = 0;
    for (let i = 0; i < nDove; i++) {
      M.doveAt(i, T, cat, still, dv);
      dummy.position.set(dv.x, gy(dv.x, dv.z) + dv.y, dv.z); dummy.rotation.set(0, dv.yaw, 0); dummy.scale.set(1 + dv.flap * 0.9, 1, 1); dummy.updateMatrix();
      doves.setMatrixAt(i, dummy.matrix);
      dn = Math.max(dn, dv.flap);
    }
    doves.instanceMatrix.needsUpdate = true; shown.dove = dn;
    for (let i = 0; i < nBal; i++) { M.balloonAt(i, T, still, bp); dummy.position.set(bp.x, bp.y, bp.z); dummy.rotation.set(0, i, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); balloons.setMatrixAt(i, dummy.matrix); }
    balloons.instanceMatrix.needsUpdate = true;
    // ---- the sound spots: while she stands near one, its own small sound every SOUND_PERIOD seconds (existing sounds only) ----
    L.SOUND_SPOTS.forEach((spot, i) => {
      const k = M.soundBeat(S, i);
      if (k === beat[i]) return;
      beat[i] = k;
      const s = M.SOUND_CALLS[i];
      if (cat && s.call && Math.hypot(cat.x - spot.x, cat.z - spot.z) < M.SOUND_NEAR) audio?.[s.call]?.(s.volume);
    });
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ frames, people: folk.length, strays: nStray, doves: nDove, balloons: nBal, noticed: { ...shown } }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const g of geos) g.dispose();
      mat.dispose();
      for (const m of [strays, doves, balloons]) m.dispose();
      for (const f of folk) f.holder.removeFromParent();
      kit?.dispose();
    },
  };
}
