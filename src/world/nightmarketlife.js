// =============================================================================
// THE LANTERN NIGHT MARKET (slice 2: life). THE DRAWING of the market's ambient life: the steam over every stall (one pooled Points draw), Kumquat the stall cat by the lantern tree, four pigeons (one instanced
// draw), four stallholders and two strollers (the game's generic figures, two instanced draws: bodies and heads). Where each one IS comes from nightmarketlifeplan.js alone, a pure function of the life's one
// clock T; under reduced motion T stays at STILL_T, so everything holds still. The two sounds are the game's own (peep, creak). Nothing is solid, nothing chases, nobody speaks: no words.
// Part of the lazy stage (nightmarketstageb.js); nothing here runs at start-up. Draws no random number and reads no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import * as P from './nightmarketplan.js';
import * as L from './nightmarketlifeplan.js';
import { washStrength, washPose } from './nightmarketwash.js';
import { trimGround } from './nightmarketground.js';
import { createNightmarketUndergrowth } from './nightmarketundergrowth.js'; import { createNightmarketBirds } from './nightmarketbirds.js'; import { createNightmarketCorners } from './nightmarketcorners.js'; // the beauty pass: sparrows and lantern moths (the nature kit)

/** @template {THREE.Object3D} T @param {T} o @returns {T} */
const mark = (o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => K.paint(K.place(new THREE.SphereGeometry(r, 8, 6), x, y, z, o), hex, 0);
const WHITE = 0xffffff;

/** Kumquat's body: round and cream with two orange patches and a red collar whose ring hangs empty (no bell). Facing +z. */
function kumquatBody() {
  return merged([
    ball(0.26, 0, 0.27, 0, 0xf2e2c0, { sy: 0.95, sz: 1.2 }),
    ball(0.16, -0.12, 0.38, 0.04, 0xe0903c, { sy: 0.6 }), ball(0.13, 0.15, 0.3, -0.12, 0xe0903c, { sy: 0.6 }), // the orange patches
    ball(0.075, -0.13, 0.05, 0.18, 0xf2e2c0), ball(0.075, 0.13, 0.05, 0.18, 0xf2e2c0), ball(0.075, -0.13, 0.05, -0.18, 0xf2e2c0), ball(0.075, 0.13, 0.05, -0.18, 0xf2e2c0),
    K.paint(K.place(new THREE.TorusGeometry(0.17, 0.025, 5, 12), 0, 0.4, 0.2, { pitch: Math.PI / 2 - 0.4 }), 0xc8342a, 0), // the red collar
    K.paint(K.place(new THREE.TorusGeometry(0.03, 0.008, 4, 8), 0, 0.27, 0.34), 0xc8342a, 0), // its empty ring
  ]);
}
/** The head (pivots on the neck): a round face, two ears, two dark eyes, a pink nose. */
function kumquatHead() {
  return merged([
    ball(0.17, 0, 0, 0.05, 0xf2e2c0, { sz: 0.95 }),
    K.paint(K.place(new THREE.ConeGeometry(0.06, 0.11, 4), -0.1, 0.16, 0.02), 0xe0903c, 0), K.paint(K.place(new THREE.ConeGeometry(0.06, 0.11, 4), 0.1, 0.16, 0.02), 0xe0903c, 0),
    ball(0.025, -0.06, 0.03, 0.2, 0x1c1410), ball(0.025, 0.06, 0.03, 0.2, 0x1c1410), ball(0.02, 0, -0.03, 0.22, 0xe8909a),
  ]);
}
/** The tail: a plume pivoting at its root. */
function kumquatTail() {
  return merged([ball(0.06, 0, 0.12, 0, 0xe0903c, { sy: 2.2 }), ball(0.055, 0, 0.3, 0.02, 0xf2e2c0, { sy: 1.6 })]);
}
/** A pigeon (body, head, beak, tail), grey with a soft green-purple neck. Facing +z; instanced, so one geometry. */
function pigeonGeo() {
  return merged([
    ball(0.13, 0, 0.17, 0, 0x8a909c, { sy: 0.85, sz: 1.5 }), ball(0.075, 0, 0.3, 0.14, 0x6a7c88), ball(0.045, 0, 0.33, 0.2, 0x8a909c),
    K.paint(K.place(new THREE.ConeGeometry(0.02, 0.07, 4), 0, 0.32, 0.27, { pitch: Math.PI / 2 }), 0xd0a040, 0),
    K.paint(K.place(new THREE.ConeGeometry(0.06, 0.2, 4), 0, 0.2, -0.22, { pitch: -Math.PI / 2 }), 0x6a707c, 0),
    ball(0.015, -0.035, 0.345, 0.2, 0x1c1410), ball(0.015, 0.035, 0.345, 0.2, 0x1c1410),
  ]);
}
/** A generic figure's body (a long soft tunic over two legs, two arms), painted white so the instance's colour is the dye. Facing +z, about 1.55 m. */
function personBody() {
  return merged([
    K.paint(K.place(new THREE.CylinderGeometry(0.2, 0.3, 0.85, 8), 0, 0.85, 0), WHITE, 0),
    K.paint(K.place(new THREE.CylinderGeometry(0.07, 0.07, 0.45, 5), -0.11, 0.22, 0), 0xe0e0e0, 0), K.paint(K.place(new THREE.CylinderGeometry(0.07, 0.07, 0.45, 5), 0.11, 0.22, 0), 0xe0e0e0, 0),
    K.paint(K.place(new THREE.CylinderGeometry(0.055, 0.055, 0.5, 5), -0.27, 0.95, 0.06, { pitch: -0.5 }), 0xf0f0f0, 0), K.paint(K.place(new THREE.CylinderGeometry(0.055, 0.055, 0.5, 5), 0.27, 0.95, 0.06, { pitch: -0.5 }), 0xf0f0f0, 0),
  ]);
}
const personHead = () => merged([ball(0.16, 0, 0, 0, WHITE), ball(0.165, 0, 0.04, -0.03, 0x2a2018, { sy: 0.8 })]); // the head: skin-tone colour, dark hair at the back

export function createNightmarketLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number } | null, audio?: { peep?: (v?: number) => void, creak?: (v?: number) => void } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion;
  const bare = !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7);
  const group = new THREE.Group();
  group.name = 'nightmarket:life';
  scene.add(group);
  trimGround(scene.getObjectByName('nightmarket:ground'), ctx.tier); // the ground the stage drew (nightmarketground.js): all, half on LOW, none on LITE
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9, emissive: 0x3a2a30 });
  const ground = P.NIGHTMARKET_GROUND;
  const wings = createNightmarketBirds({ scene: group, reducedMotion: still, tier: ctx.tier }); const corners = createNightmarketCorners({ scene: group, reducedMotion: still, tier: ctx.tier }); const green = createNightmarketUndergrowth({ scene: group, reducedMotion: still, tier: ctx.tier }); // inside the life's group: one scene child each (the undergrowth: nightmarketundergrowth.js)
  const yAt = (/** @type {number} */ x, /** @type {number} */ z) => ground.y(x, z);

  // ---- the steam: one Points draw; every puff from steamPose ---------------------------------------------------------------------------
  const stalls = P.steamPuffs(), per = bare ? 1 : L.STEAM.perStall, nS = stalls.length * per;
  const spos = new Float32Array(nS * 3), scol = new Float32Array(nS * 3), sc = new THREE.Color();
  const steamGeo = new THREE.BufferGeometry();
  steamGeo.setAttribute('position', new THREE.BufferAttribute(spos, 3));
  steamGeo.setAttribute('color', new THREE.BufferAttribute(scol, 3));
  const steamMat = new THREE.PointsMaterial({ size: 0.42, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, fog: true });
  const steam = mark(new THREE.Points(steamGeo, steamMat));
  steam.name = 'nightmarket:steam'; steam.frustumCulled = false;
  group.add(steam);
  const sp = { x: 0, y: 0, z: 0, fade: 0 };

  // ---- Kumquat --------------------------------------------------------------------------------------------------------------------------
  const kumquat = mark(new THREE.Group());
  kumquat.name = 'nightmarket:kumquat';
  const kBody = kumquatBody(), kHead = kumquatHead(), kTail = kumquatTail();
  kumquat.add(mark(new THREE.Mesh(kBody, mat)));
  const head = mark(new THREE.Mesh(kHead, mat)); head.position.set(0, 0.5, 0.26); kumquat.add(head);
  const tail = mark(new THREE.Mesh(kTail, mat)); tail.position.set(0, 0.2, -0.3); kumquat.add(tail);
  group.add(kumquat);
  const kp = { x: 0, z: 0, yaw: 0, walking: false, u: 0, look: 0, head: 0, tail: 0, sit: true };

  // ---- the pigeons: one instanced mesh ---------------------------------------------------------------------------------------------------
  const nP = bare ? L.ROOF_PIGEONS.length : L.PIGEON_COUNT;
  const pGeo = pigeonGeo();
  const pigeons = mark(new THREE.InstancedMesh(pGeo, mat, nP));
  pigeons.name = 'nightmarket:pigeons'; pigeons.frustumCulled = false;
  group.add(pigeons);
  const pp = { x: 0, z: 0, yaw: 0, peck: 0, step: 0 };

  // ---- the people: bodies and heads, each one instanced ------------------------------------------------------------------------------------
  const nF = L.PERSON_COUNT;
  const bGeo = personBody(), hGeo = personHead();
  const bodies = mark(new THREE.InstancedMesh(bGeo, mat, nF)), heads = mark(new THREE.InstancedMesh(hGeo, mat, nF));
  bodies.name = 'nightmarket:people'; heads.name = 'nightmarket:heads';
  bodies.frustumCulled = heads.frustumCulled = false;
  const folk = [...L.STALLHOLDERS, ...L.STROLLERS];
  const col = new THREE.Color();
  folk.forEach((f, i) => { bodies.setColorAt(i, col.setHex(L.CLOTHES[f.cloth % L.CLOTHES.length])); heads.setColorAt(i, col.setHex(L.TONES[f.tone % L.TONES.length])); });
  group.add(bodies, heads);
  const fp = { x: 0, z: 0, yaw: 0, sway: 0, walking: false, look: 0 };

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), size = new THREE.Vector3();
  const put = (/** @type {THREE.InstancedMesh} */ mesh, /** @type {number} */ i, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ pitch = 0, /** @type {number} */ s = 1) => {
    e.set(pitch, yaw, 0, 'YXZ'); q.setFromEuler(e); pos.set(x, y, z); size.set(s, s, s);
    mesh.setMatrixAt(i, m.compose(pos, q, size.copy(one).multiplyScalar(s)));
  };

  // ---- per frame ----------------------------------------------------------------------------------------------------------------------------
  let T = L.STILL_T, drawn = 0, disposed = false;
  const wash = scene.getObjectByName('nightmarket:wash')?.userData.wash, washK = washStrength(ctx.tier); // the roof's washing: the stage's own mesh, driven here
  const nSound = L.SOUND_SPOTS.length, last = L.SOUND_SPOTS.map((_, i) => L.soundIndex(i, T)), heard = L.SOUND_SPOTS.map(() => 0);

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat) {
    if (disposed) return;
    if (!still) T += Math.min(dt, 0.1);
    if (wash) { const w = washPose(T, still, washK); wash.uWashT.value = w.t; wash.uWashAmp.value = w.amp; }
    stalls.forEach((st, si) => {
      sc.setHex(st.colour);
      for (let k = 0; k < per; k++) {
        const i = si * per + k;
        L.steamPose(st.x, st.z, k, T, sp);
        spos[i * 3] = sp.x; spos[i * 3 + 1] = sp.y; spos[i * 3 + 2] = sp.z;
        const f = 0.35 + 0.65 * sp.fade; // fade by dimming: the additive-free way to fade a Points colour on a dark ground
        scol[i * 3] = sc.r * f; scol[i * 3 + 1] = sc.g * f; scol[i * 3 + 2] = sc.b * f;
      }
    });
    steamGeo.attributes.position.needsUpdate = true; steamGeo.attributes.color.needsUpdate = true;

    L.kumquatPose(T, cat, kp);
    kumquat.position.set(kp.x, yAt(kp.x, kp.z) + (kp.sit ? 0 : 0.04 + Math.abs(Math.sin(T * 5)) * 0.01), kp.z);
    kumquat.rotation.y = kp.yaw;
    kumquat.scale.y = kp.sit ? 0.9 : 1; // sitting low, standing tall
    head.rotation.y = kp.head;
    tail.rotation.set(-0.5 - kp.look * 0.2, 0, kp.tail);

    for (let i = 0; i < nP; i++) {
      if (i < L.ROOF_PIGEONS.length) L.roofPigeonPose(i, T, cat, pp); else L.lanePigeonPose(i - L.ROOF_PIGEONS.length, T, pp);
      put(pigeons, i, pp.x, yAt(pp.x, pp.z) + 0.02 + (pp.step > 0 && pp.step < 1 ? 0.03 : 0), pp.z, pp.yaw, pp.peck * 0.5);
    }
    pigeons.instanceMatrix.needsUpdate = true;

    folk.forEach((_f, i) => {
      if (i < L.STALLHOLDERS.length) L.stallholderPose(i, T, cat, fp); else L.strollerPose(i - L.STALLHOLDERS.length, T, cat, fp);
      const y = yAt(fp.x, fp.z), bob = fp.walking ? Math.abs(Math.sin(T * 7)) * 0.025 : 0;
      put(bodies, i, fp.x, y + bob, fp.z, fp.yaw, fp.sway);
      put(heads, i, fp.x + Math.sin(fp.yaw) * 0.02, y + 1.42 + bob, fp.z + Math.cos(fp.yaw) * 0.02, fp.yaw, fp.sway * 0.6);
    });
    bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;

    if (!still) { // the sound spots: the game's own calls, quiet, and only when she is within earshot
      for (let i = 0; i < nSound; i++) {
        const idx = L.soundIndex(i, T);
        if (idx === last[i]) continue;
        last[i] = idx;
        if (L.soundOk(i, cat)) { const s = L.SOUND_SPOTS[i]; ctx.audio?.[s.call]?.(s.volume); heard[i]++; }
      }
    }
    wings.update(T, cat); green.update(T, cat); corners.update(T, cat);
    drawn++;
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    wings, green, corners, // the sparrows and moths (nightmarketbirds.js): a test and the picture sheet read them
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ frames: drawn, steam: nS, pigeons: nP, people: nF, kumquat: { x: kp.x, z: kp.z, yaw: kp.yaw, look: kp.look, walking: kp.walking }, sounds: [...heard] }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group); wings.dispose(); green.dispose(); corners.dispose();
      for (const g of [steamGeo, kBody, kHead, kTail, pGeo, bGeo, hGeo]) g.dispose();
      for (const o of [pigeons, bodies, heads]) o.dispose();
      for (const x of [mat, steamMat]) x.dispose();
    },
  };
}
