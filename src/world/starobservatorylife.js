// =============================================================================
// THE STAR OBSERVATORY (slice 2: life). THE DRAWING of the hill's ambient life: Quill the barn owl on the hut's ridge (he turns his head to follow the cat), a slow cloud of round white-green
// fireflies round the pond and the lower path, six moths round lamp stones, a hedgehog with a tiny lantern trotting round the hill, a shooting star now and then and one soft cloud, with the
// three ambient sound spots (existing sounds only). Where each one IS comes from starobservatorylifepose.js alone, a pure function of the life's one clock T; under reduced motion T stays at
// STILL_T, so everything holds still. Nothing chases, frightens or harms; nothing is gold or a four-point star. Part of the lazy stage (starobservatorystageb.js); nothing runs at start-up.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { paint, place } from './starobservatorykit.js';
import { QUILL, FIREFLIES, MOTHS, SOUND_SPOTS, CLOUD, SHOOTING_STAR } from './starobservatorylifeplan.js';
import * as Q from './starobservatorylifepose.js';

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.SphereGeometry(r, 8, 6), x, y, z, o), hex);
const cone = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.ConeGeometry(r, h, 6), x, y, z, o), hex);
const QUILL_SCALE = 2.2, HEDGEHOG_SCALE = 2.1;

/** Quill's body, facing +z: a cream chest, brown-grey folded wings, a short tail and two feet. */
function quillBody() {
  return merged([
    ball(0.3, 0, 0.36, 0, 0xf1e6cf, { sy: 1.15, sz: 0.9 }), // the body
    paint(place(new THREE.BoxGeometry(0.46, 0.5, 0.12), 0, 0.4, -0.22, { pitch: 0.12 }), 0xb99a72), // the folded wings (the back)
    cone(0.1, 0.32, 0, 0.1, -0.3, 0xb99a72, { pitch: -Math.PI / 2 - 0.4 }), // the tail
    paint(place(new THREE.BoxGeometry(0.07, 0.1, 0.12), -0.1, 0.04, 0.08), 0xd6a64a), paint(place(new THREE.BoxGeometry(0.07, 0.1, 0.12), 0.1, 0.04, 0.08), 0xd6a64a),
  ]);
}
/** Quill's head, pivoting at the neck: a round pale heart-shaped face, two big dark eyes, a small beak. */
function quillHead() {
  return merged([
    ball(0.24, 0, 0, 0, 0xf6eedb, { sy: 0.92 }),
    ball(0.075, -0.1, 0.03, 0.19, 0x1c1c22), ball(0.075, 0.1, 0.03, 0.19, 0x1c1c22), // the eyes
    ball(0.025, -0.115, 0.05, 0.255, 0xffffff), ball(0.025, 0.085, 0.05, 0.255, 0xffffff), // a bright speck in each
    cone(0.04, 0.12, 0, -0.06, 0.25, 0xe0b560, { pitch: Math.PI / 2 }), // the beak
    ball(0.12, -0.15, 0.12, 0.05, 0xd8c8a6, { sy: 0.6 }), ball(0.12, 0.15, 0.12, 0.05, 0xd8c8a6, { sy: 0.6 }), // two soft ear tufts
  ]);
}
/** The hedgehog, facing +z: a brown prickly back (small cones), a pale face and belly, a tiny nose, and a little pole carrying a lantern's frame (the glow is its own mesh). */
function hedgehogBody() {
  const parts = [ball(0.2, 0, 0.2, -0.02, 0x7a6048, { sy: 0.8, sz: 1.15 }), ball(0.1, 0, 0.14, 0.25, 0xd9bf9a, { sz: 1.3 }), ball(0.025, 0, 0.14, 0.38, 0x3a2a24), ball(0.015, -0.04, 0.19, 0.33, 0x1c1c22), ball(0.015, 0.04, 0.19, 0.33, 0x1c1c22)];
  for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 0.12 + (k % 3) * 0.04; parts.push(cone(0.035, 0.12, Math.sin(a) * r, 0.3 + (k % 2) * 0.03, -0.05 + Math.cos(a) * r * 1.1, 0x5a4634, { pitch: Math.cos(a) * 0.4, roll: -Math.sin(a) * 0.4 })); }
  parts.push(paint(place(new THREE.BoxGeometry(0.02, 0.3, 0.02), 0.06, 0.45, 0.05), 0x6a5a4a), paint(place(new THREE.BoxGeometry(0.1, 0.02, 0.02), 0.01, 0.6, 0.05), 0x6a5a4a)); // the pole and its arm
  return merged(parts);
}

export function createStarobservatoryLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: Record<string, ((volume?: number) => void) | undefined> | null, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const bare = !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7);
  const group = new THREE.Group();
  group.name = 'starobservatory:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });

  // ---- Quill on the hut's ridge ----
  const bodyGeo = quillBody(), headGeo = quillHead();
  const quill = mark(new THREE.Group());
  quill.name = 'starobservatory:quill';
  quill.position.set(QUILL.x, QUILL.y, QUILL.z); quill.scale.setScalar(QUILL_SCALE);
  quill.add(mark(new THREE.Mesh(bodyGeo, mat)));
  const quillHeadMesh = mark(new THREE.Mesh(headGeo, mat));
  quillHeadMesh.position.set(0, 0.8, 0.02);
  quill.add(quillHeadMesh);
  group.add(quill);

  // ---- the fireflies: one InstancedMesh of small round glows, white-green, never gold ----
  const nFly = bare ? Math.ceil(FIREFLIES.n / 2) : FIREFLIES.n;
  const flyGeo = new THREE.IcosahedronGeometry(0.2, 1), flyMat = new THREE.MeshBasicMaterial({ color: 0xc4ff8a, transparent: true, opacity: 0.9, depthWrite: false });
  const flies = new THREE.InstancedMesh(flyGeo, flyMat, nFly);
  flies.name = 'starobservatory:fireflies'; flies.frustumCulled = false; mark(flies);
  group.add(flies);

  // ---- the moths: two small cream wings each, flapping ----
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0.14, 0, 0.09, 0.14, 0, -0.09, 0, 0, 0, -0.14, 0, -0.09, -0.14, 0, 0.09]), 3));
  wing.computeVertexNormals();
  const wingMat = new THREE.MeshBasicMaterial({ color: 0xf4eadc, side: THREE.DoubleSide });
  const moths = new THREE.InstancedMesh(wing, wingMat, MOTHS.stones.length);
  moths.name = 'starobservatory:moths'; moths.frustumCulled = false; mark(moths);
  group.add(moths);

  // ---- the hedgehog and its lantern ----
  const hogGeo = hedgehogBody(), hog = mark(new THREE.Group());
  hog.name = 'starobservatory:hedgehog'; hog.scale.setScalar(HEDGEHOG_SCALE);
  const hogBody = mark(new THREE.Mesh(hogGeo, mat));
  const lampGeo = new THREE.SphereGeometry(0.1, 8, 6), lampMat = new THREE.MeshBasicMaterial({ color: 0xffe9a8 }); // the lantern's warm lamp (the plan's lamp colour)
  const lamp = mark(new THREE.Mesh(lampGeo, lampMat));
  lamp.position.set(0.0, 0.5, 0.05);
  hog.add(hogBody, lamp);
  group.add(hog);

  // ---- the shooting star: a soft white streak (a long thin cone, tail behind) ----
  const starGeo = new THREE.ConeGeometry(0.45, 10, 6, 1, true), starMat = new THREE.MeshBasicMaterial({ color: 0xf0f4ff, transparent: true, opacity: 0, depthWrite: false, fog: false });
  starGeo.rotateX(Math.PI / 2); // the tip forward (+z), the wide end behind
  const streak = mark(new THREE.Mesh(starGeo, starMat));
  streak.name = 'starobservatory:shooting-star'; streak.visible = false; streak.frustumCulled = false;
  group.add(streak);

  // ---- the cloud: five soft flattened balls, thin enough to see stars through ----
  const cloudGeo = merged([[0, 0, 0, 9], [8, 0.6, 1, 7], [-8, 0.4, -1, 7], [15, -0.4, 0, 5], [-15, -0.5, 0, 5]].map(([x, y, z, r]) => place(new THREE.SphereGeometry(r, 10, 6), x, y, z, { sy: 0.4 })));
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xcfd2f0, transparent: true, opacity: 0.42, depthWrite: false, fog: false });
  const cloud = mark(new THREE.Mesh(cloudGeo, cloudMat));
  cloud.name = 'starobservatory:cloud'; cloud.position.set(0, CLOUD.y, CLOUD.z); cloud.frustumCulled = false;
  group.add(cloud);

  // ---- per frame ----
  const qp = { x: 0, z: 0, y: 0, yaw: 0, look: 0 }, fp = { x: 0, y: 0, z: 0, glow: 0 }, mp = { x: 0, y: 0, z: 0, flap: 0 }, hp = { x: 0, z: 0, yaw: 0, curl: 0 }, sp = { on: false, u: 0, x: 0, y: 0, z: 0, fade: 0 };
  const dummy = new THREE.Object3D(), beat = SOUND_SPOTS.map(() => -1), dir = new THREE.Vector3(SHOOTING_STAR.to.x - SHOOTING_STAR.from.x, SHOOTING_STAR.to.y - SHOOTING_STAR.from.y, SHOOTING_STAR.to.z - SHOOTING_STAR.from.z).normalize();
  let T = Q.STILL_T, S = 0, frames = 0, disposed = false, headYaw = 0;

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    if (!still) { const step = Math.min(dt, 0.1); T += step; S += step; }
    frames++;
    Q.quillPose(T, cat, qp);
    const turn = Math.atan2(Math.sin(qp.yaw - headYaw), Math.cos(qp.yaw - headYaw));
    headYaw = still ? qp.yaw : headYaw + Math.sign(turn) * Math.min(Math.abs(turn), dt * 2); // a gentle turn, never a snap
    quillHeadMesh.rotation.set(0, headYaw, 0);
    for (let i = 0; i < nFly; i++) {
      Q.fireflyPose(i, T, fp);
      const s = 0.4 + fp.glow * 0.8;
      dummy.position.set(fp.x, fp.y, fp.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(s, s, s); dummy.updateMatrix();
      flies.setMatrixAt(i, dummy.matrix);
    }
    flies.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < MOTHS.stones.length; i++) {
      Q.mothPose(i, T, mp);
      dummy.position.set(mp.x, mp.y, mp.z); dummy.rotation.set(0, T * 0.9 + i, mp.flap * 0.7); dummy.scale.set(2.2, 2.2, 2.2); dummy.updateMatrix();
      moths.setMatrixAt(i, dummy.matrix);
    }
    moths.instanceMatrix.needsUpdate = true;
    Q.hedgehogPose(T, cat, hp);
    hog.position.set(hp.x, 0, hp.z); hog.rotation.y = hp.yaw; hogBody.scale.set(1 - hp.curl * 0.1, 1 - hp.curl * 0.15, 1 - hp.curl * 0.25); // she comes close: it tucks in a little
    Q.shootingStar(T, sp);
    streak.visible = sp.on; starMat.opacity = sp.fade * 0.9;
    if (sp.on) { streak.position.set(sp.x, sp.y, sp.z); streak.lookAt(sp.x + dir.x, sp.y + dir.y, sp.z + dir.z); }
    cloud.position.x = Q.cloudX(T);
    // the sound spots: while the cat stands near one, its own small sound every SOUND_PERIOD seconds (existing sounds only)
    SOUND_SPOTS.forEach((spot, i) => {
      const k = Math.floor(S / Q.SOUND_PERIOD + i * 0.37);
      if (k === beat[i]) return;
      beat[i] = k;
      const c = Q.SOUND_CALLS[i];
      if (cat && Math.hypot(cat.x - spot.x, cat.z - spot.z) < Q.SOUND_NEAR) audio?.[c.call]?.(c.volume);
    });
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update, group,
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ frames, quill: 1, fireflies: nFly, moths: MOTHS.stones.length, hedgehog: { x: hp.x, z: hp.z, curl: hp.curl }, headYaw, look: qp.look, star: sp.on, cloudX: cloud.position.x }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const g of [bodyGeo, headGeo, flyGeo, wing, hogGeo, lampGeo, starGeo, cloudGeo]) g.dispose();
      for (const m of [mat, flyMat, wingMat, lampMat, starMat, cloudMat]) m.dispose();
      flies.dispose(); moths.dispose();
    },
  };
}
