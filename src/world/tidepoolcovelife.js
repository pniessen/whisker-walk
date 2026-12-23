// =============================================================================
// TIDEPOOL COVE (slice 2: life). THE DRAWING of the cove's ambient life: twenty-four anemones (they breathe, and close a little when a paw comes close), fourteen starfish (still), twelve crabs
// (they sidle along the bank and ease away from the cat, never toward her), thirty shrimps and little fish (one Points draw, darting in the pools the tide has left open), Button the hermit
// crab (waits at the rim of his pool, takes a short slow walk, and peeks out and turns to look at the cat), four gulls (they stand; two of them now and then glide one slow loop over the
// shelf and the Skerry) and the stranded jellyfish on its driftwood board (it breathes; moving it is a later slice's job, with the driftwood, never a paw). Where each one IS comes from
// tidepoolcovelifepose.js (from tidepoolcovelifeplan.js), a pure function of the life's one clock T; under reduced motion T stays at STILL_T and everything holds still. Nothing is caught,
// chased, frightened or hurt; no people, no writing. The sound spots ring EXISTING sounds only. Part of the lazy stage (tidepoolcovestageb.js); nothing here runs at start-up. No random number, no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import * as L from './tidepoolcovelifeplan.js';
import * as Q from './tidepoolcovelifepose.js';
import { makeBubble } from './tidepoolcovebubble.js';

const TAU = Math.PI * 2;
/** @template {THREE.Object3D} T @param {T} o @returns {T} */
const mark = (o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}, /** @type {[number, number]} */ seg = [6, 4]) => K.paint(K.place(new THREE.SphereGeometry(r, seg[0], seg[1]), x, y, z, o), hex, 0);
/** A cone lying flat, its base at (x, z) and its tip `len` away along `yaw` (0 = +z), as an arm or a leg. */
const arm = (/** @type {number} */ r, /** @type {number} */ len, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ hex, segs = 3) => {
  const g = new THREE.ConeGeometry(r, len, segs); g.translate(0, len / 2, 0);
  return K.paint(K.place(g, x, y, z, { pitch: Math.PI / 2, yaw }), hex, 0);
};

/** One anemone (white, tinted per instance): a short stalk and a ring of six tentacles leaning out. */
function anemoneGeo() {
  const parts = [K.paint(K.place(new THREE.CylinderGeometry(0.1, 0.13, 0.12, 5), 0, 0.06, 0), 0xe8d8d0, 0)];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU, g = new THREE.ConeGeometry(0.028, 0.24, 3); g.translate(0, 0.12, 0);
    parts.push(K.paint(K.place(g, Math.cos(a) * 0.08, 0.11, Math.sin(a) * 0.08, { roll: -Math.cos(a) * 0.5, pitch: Math.sin(a) * 0.5 }), 0xffffff, 0));
  }
  return merged(parts);
}
/** One starfish (tinted per instance): five arms round a small middle, lying flat. */
function starfishGeo() {
  const parts = [K.paint(K.place(new THREE.CylinderGeometry(0.07, 0.08, 0.04, 5), 0, 0.02, 0), 0xffffff, 0)];
  for (let k = 0; k < 5; k++) parts.push(arm(0.06, 0.2, 0, 0.02, 0, (k / 5) * TAU, 0xffffff));
  return merged(parts);
}
/** One crab, facing +z: a wide shell, two raised claws and two eyes on stalks. */
function crabGeo() {
  return merged([
    ball(0.11, 0, 0.07, 0, 0xd8573c, { sx: 1.4, sy: 0.55, sz: 1.0 }),
    ball(0.045, -0.17, 0.09, 0.1, 0xe0694a, {}, [4, 3]), ball(0.045, 0.17, 0.09, 0.1, 0xe0694a, {}, [4, 3]),
    ball(0.02, -0.05, 0.14, 0.08, 0x1c1410, {}, [4, 2]), ball(0.02, 0.05, 0.14, 0.08, 0x1c1410, {}, [4, 2]),
  ]);
}
/** A thin limb from point `a` to point `b` (a leg, an eye stalk, an arm), `r` thick. */
const limb = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ r, /** @type {number} */ hex) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), g = new THREE.CylinderGeometry(r * 0.8, r, d.length(), 4, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return K.paint(g, hex, 0);
};
/** Button's shell: a spiral whorl, cream and rose turns climbing smaller up and back to the tip, its dark mouth open toward +z. */
function buttonShellGeo() {
  const turns = [[0.13, 0, 0.13, -0.03, 0xefdcc4], [0.09, 0.035, 0.24, -0.1, 0xd99a86], [0.06, 0.01, 0.31, -0.145, 0xf3e4d0], [0.038, -0.02, 0.355, -0.165, 0xcf8a78], [0.02, -0.03, 0.385, -0.17, 0xf3e4d0]];
  return merged([
    ...turns.map(([r, x, y, z, hex], i) => ball(r, x, y, z, hex, { sy: 0.85, roll: i * 0.3 }, i ? [6, 4] : [8, 5])),
    K.paint(K.place(new THREE.TorusGeometry(0.12, 0.016, 3, 10), 0, 0.15, -0.035, { pitch: 1.1 }), 0xd99a86, 0), // the rose band round the big turn
    K.paint(K.place(new THREE.CylinderGeometry(0.075, 0.08, 0.02, 8), 0, 0.12, 0.085, { pitch: Math.PI / 2 }), 0x5a3a2c, 0), // the mouth
  ]);
}
/** Button himself, facing +z: a red-orange body coming out of the shell's mouth (one piece with it), a big claw and a small one, eyes on stalks, four legs with feet on the sand. */
function buttonBodyGeo() {
  const O = 0xe0825a, D = 0xc8603e, I = 0x1c1410, parts = [ball(0.08, 0, 0.1, 0.11, O, { sy: 0.85, sz: 1.25 }), ball(0.055, 0, 0.12, 0.17, 0xe89068, { sy: 0.8 }, [6, 4])];
  for (const s of [-1, 1]) {
    parts.push(limb([s * 0.03, 0.15, 0.19], [s * 0.045, 0.235, 0.205], 0.011, O), ball(0.022, s * 0.047, 0.245, 0.207, I, {}, [5, 3]), ball(0.007, s * 0.052, 0.252, 0.226, 0xffffff, {}, [3, 2])); // eye stalks and eyes, a glint each
    const big = s > 0, cr = big ? 0.058 : 0.04;
    parts.push(limb([s * 0.05, 0.1, 0.17], [s * 0.085, 0.085, 0.235], 0.022, D), ball(cr, s * 0.085, 0.085, 0.235 + cr * 0.6, D, { sx: 0.8, sy: 0.7, sz: 1.3 }, [6, 4])); // the arm and the claw on it
    for (let k = 0; k < 2; k++) parts.push(limb([s * 0.05, 0.09, 0.13 - k * 0.05], [s * 0.12, 0.07, 0.15 - k * 0.05], 0.013, O), limb([s * 0.12, 0.07, 0.15 - k * 0.05], [s * 0.16, 0, 0.17 - k * 0.07], 0.011, O)); // a leg, knee up, foot on the sand
  }
  return merged(parts);
}
/** A gull standing (facing +z): white body, tail, head, a yellow beak, grey folded wings, two orange legs. */
function gullGeo() {
  return merged([
    ball(0.17, 0, 0.34, 0, 0xf4f2ee, { sx: 0.8, sy: 0.75, sz: 1.6 }), ball(0.09, 0, 0.5, 0.26, 0xf8f6f2), arm(0.05, 0.2, 0, 0.36, -0.2, Math.PI, 0xf0eee8, 4),
    arm(0.025, 0.1, 0, 0.5, 0.33, 0, 0xe8b438, 4), ball(0.015, -0.05, 0.53, 0.32, 0x1c1410, {}, [4, 2]), ball(0.015, 0.05, 0.53, 0.32, 0x1c1410, {}, [4, 2]),
    ball(0.12, -0.12, 0.36, -0.02, 0x9aa6b0, { sx: 0.35, sy: 0.7, sz: 1.5 }), ball(0.12, 0.12, 0.36, -0.02, 0x9aa6b0, { sx: 0.35, sy: 0.7, sz: 1.5 }),
    K.paint(K.place(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 3), -0.05, 0.1, 0.02), 0xe8923a, 0), K.paint(K.place(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 3), 0.05, 0.1, 0.02), 0xe8923a, 0),
  ]);
}
/** One spread wing (pivot at the shoulder, reaching out along +x). */
const wingGeo = () => K.paint(K.place(new THREE.BoxGeometry(0.55, 0.02, 0.26), 0.3, 0, 0), 0x9aa6b0, 0);
/** The stranded jellyfish: a pale bell, a frill and a few short arms lying on the board. */
function jellyGeo() {
  const parts = [K.paint(K.place(new THREE.SphereGeometry(0.26, 8, 4, 0, TAU, 0, Math.PI / 2), 0, 0, 0, { sy: 0.7 }), 0xa8c8ee, 0), K.paint(K.place(new THREE.CylinderGeometry(0.27, 0.3, 0.03, 8), 0, 0.01, 0), 0xc8b0e8, 0)];
  for (let k = 0; k < 5; k++) parts.push(arm(0.025, 0.3, 0, 0.03, 0, 2.4 + k * 0.55, 0xd8c8ea));
  return merged(parts);
}

/** @typedef {{ x: number, z: number } | undefined} CatAt */

export function createTidepoolcoveLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, cove?: { shore: number, openPools: readonly { id: string }[] } | null, audio?: Record<string, ((volume?: number, pitch?: number) => void) | undefined> | null, tier?: { bare?: boolean, rung?: number } | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const bare = !!ctx.tier && (ctx.tier.bare === true || (ctx.tier.rung ?? 0) >= 7);
  const open = new Set((ctx.cove?.openPools ?? []).map((p) => p.id));
  const shore = ctx.cove?.shore ?? 16;
  const group = new THREE.Group();
  group.name = 'tidepoolcove:life';
  scene.add(group);
  /** @type {THREE.BufferGeometry[]} */ const geos = [];
  /** @type {THREE.Material[]} */ const mats = [];
  /** @type {THREE.InstancedMesh[]} */ const instanced = [];
  const lit = (/** @type {THREE.MeshStandardMaterialParameters} */ o = {}) => { const m = litMaterial(0xffffff, { vertexColors: true, roughness: 0.85, ...o }); mats.push(m); return m; };
  const geo = (/** @type {THREE.BufferGeometry} */ g) => { geos.push(g); return g; };
  const body = lit();
  const mesh = (/** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Material} */ m, /** @type {string} */ name) => { const o = mark(new THREE.Mesh(geo(g), m)); o.name = 'tidepoolcove:' + name; return o; };
  const inst = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ n, /** @type {string} */ name, /** @type {number[]} */ tints) => {
    const im = mark(new THREE.InstancedMesh(geo(g), body, n));
    im.name = 'tidepoolcove:' + name; im.frustumCulled = false; im.count = n;
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) { c.setHex(tints[i % tints.length]); im.setColorAt(i, c); }
    group.add(im); instanced.push(im);
    return im;
  };
  const o = new THREE.Object3D();
  const put = (/** @type {THREE.InstancedMesh} */ im, /** @type {number} */ i, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ sxz, /** @type {number} */ sy) => {
    o.position.set(x, y, z); o.rotation.set(0, yaw, 0); o.scale.set(sxz, sy, sxz); o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
  };

  // ---- the pools' folk --------------------------------------------------------------------------------------------------------------------
  const anemones = inst(anemoneGeo(), bare ? Q.ANEMONES.length >> 1 : Q.ANEMONES.length, 'anemones', [0xe58aa0, 0x84c9a4, 0xf0a566, 0xc8a0e0]);
  const stars = Q.STARFISH.filter((s) => open.has(s.pool));
  const starfish = inst(starfishGeo(), Math.max(1, stars.length), 'starfish', [0xe8803c, 0xd8503c, 0xf0b070]);
  if (!stars.length) starfish.visible = false;
  stars.forEach((s, i) => put(starfish, i, s.x, 0.045, s.z, s.yaw, 1, 1)); // 0.045: just above the pool's water disc
  const crabs = inst(crabGeo(), bare ? Q.CRABS.length >> 1 : Q.CRABS.length, 'crabs', [0xffffff, 0xf0d0c0, 0xe8e0d0]);
  const fishPlan = Q.fishPlan([...open]);
  const fishN = bare ? fishPlan.length >> 1 : fishPlan.length;
  const fpos = new Float32Array(fishN * 3), fcol = new Float32Array(fishN * 3), fc = new THREE.Color();
  fishPlan.slice(0, fishN).forEach((f, i) => { fc.setHex(f.tone < 0.4 ? 0xf08a78 : f.tone < 0.8 ? 0xffffff : 0xf0c050); fcol.set([fc.r, fc.g, fc.b], i * 3); });
  const fishGeo = geo(new THREE.BufferGeometry());
  fishGeo.setAttribute('position', new THREE.BufferAttribute(fpos, 3));
  fishGeo.setAttribute('color', new THREE.BufferAttribute(fcol, 3));
  const fishMat = new THREE.PointsMaterial({ size: 0.17, sizeAttenuation: true, vertexColors: true, fog: true });
  mats.push(fishMat);
  const fish = mark(new THREE.Points(fishGeo, fishMat));
  fish.name = 'tidepoolcove:fish'; fish.frustumCulled = false;
  group.add(fish);

  // ---- Button ---------------------------------------------------------------------------------------------------------------------------
  const button = new THREE.Group();
  button.name = 'tidepoolcove:button';
  const bodyMesh = mesh(buttonBodyGeo(), body, 'button:body');
  button.add(mesh(buttonShellGeo(), body, 'button:shell'), bodyMesh);
  button.scale.setScalar(2.3);
  group.add(button);

  // ---- the gulls -----------------------------------------------------------------------------------------------------------------------------
  const gullG = geo(gullGeo()), wingG = geo(wingGeo());
  const gulls = L.GULL_SPOTS.map((_s, i) => {
    const g = new THREE.Group(); g.name = 'tidepoolcove:gull' + i;
    const m = mark(new THREE.Mesh(gullG, body)); g.add(m);
    /** @type {THREE.Mesh[]} */ const wings = [];
    if (Q.GLIDERS[i]) for (const side of [-1, 1]) { const w = mark(new THREE.Mesh(wingG, body)); w.position.set(side * 0.1, 0.4, 0); w.scale.x = side; w.visible = false; g.add(w); wings.push(w); }
    group.add(g);
    return { g, m, wings };
  });

  // ---- the jellyfish -------------------------------------------------------------------------------------------------------------------
  const jellyMat = lit({ transparent: true, opacity: 0.85 });
  const jelly = mesh(jellyGeo(), jellyMat, 'jellyfish');
  const JELLY_K = 1.5; // drawn a hand larger than life so a child can see what it is
  jelly.position.set(L.JOB_JELLY_SPOT.x - 0.1, 0.1, shore - 1.5); // on its driftwood board at the sea's edge (tidepoolcovestageb.js lays the board at z = shore - 1.5)
  jelly.rotation.y = 0.35;
  group.add(jelly);

  // ---- what the story asks of the life (src/placestory/tidepoolcove/): where Button waits, his picture over his head, and the swap of his shell for a new one (his old shell stays in the pool, a tiny crab in it).
  // All of it is made on first use, so a walk without the story draws none of it. -------------------------------------------------------------------
  /** @type {{ x: number, z: number, yaw: number } | undefined} */ let standAt;
  /** @type {keyof typeof import('./tidepoolcovebubble.js').BUBBLE_ICON | null} */ let icon = null;
  /** @type {ReturnType<typeof makeBubble> | null} */ let bubble = null;
  /** @type {{ old: THREE.Mesh, tiny: THREE.Mesh } | null} */ let moved = null;
  let fade = 0;
  const shellMesh = /** @type {THREE.Mesh} */ (button.children[0]);
  function swapShell(/** @type {number | null} */ tint) {
    if (tint === null) return;
    const home = L.BUTTON_SPOT, k = 2.3;
    const old = mesh(buttonShellGeo(), body, 'button:oldshell'), tiny = mesh(crabGeo(), body, 'button:tiny');
    old.position.set(home.x + 0.9, 0.03, -11.2); old.scale.setScalar(k); old.rotation.y = -0.6; // in his pool, at its rim
    tiny.position.set(home.x + 0.9, 0.05, -10.85); tiny.scale.setScalar(1.4); tiny.rotation.y = Math.PI;
    group.add(old, tiny);
    moved = { old, tiny };
    const mine = lit({ color: tint });
    shellMesh.material = mine; shellMesh.scale.setScalar(1.35); // his new house: bigger than the old one, in the colour of the shell she brought
  }

  // ---- per frame --------------------------------------------------------------------------------------------------------------------------
  const cp = { x: 0, z: 0, yaw: 0, w: 0 }, fp = { x: 0, z: 0 }, bp = { x: 0, z: 0, yaw: 0, go: false }, gp = { x: 0, y: 0, z: 0, yaw: 0, air: 0, flap: 0 };
  /** @type {number[]} */ const beat = L.SOUND_SPOTS.map(() => -1);
  let T = Q.STILL_T, S = 0, frames = 0, disposed = false, peek = 0;

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {CatAt} */ cat) {
    if (disposed) return;
    const step = Math.min(dt, 0.1);
    S += step;
    if (!still) T += step;
    frames++;
    if (!still || frames === 1) {
      for (let i = 0; i < anemones.count; i++) {
        const a = Q.ANEMONES[i], w = Q.notice(a.x, a.z, cat, Q.NOTICE.anemone);
        const breathe = still ? 1 : 1 + 0.07 * Math.sin(T * 1.1 + a.phase);
        put(anemones, i, a.x, 0.045, a.z, a.phase, a.s * (1 - 0.3 * w), a.s * breathe * (1 - 0.45 * w)); // they close a little for a close paw, then open again
      }
      anemones.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < crabs.count; i++) {
        Q.crabPose(i, T, cat, cp);
        put(crabs, i, cp.x, still ? 0 : Math.abs(Math.sin(T * 9 + i)) * 0.01 * cp.w, cp.z, cp.yaw, 1.3, 1.3);
      }
      crabs.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < fishN; i++) { Q.fishPose(fishPlan[i], T, fp); fpos[i * 3] = fp.x; fpos[i * 3 + 1] = 0.07; fpos[i * 3 + 2] = fp.z; }
      fishGeo.attributes.position.needsUpdate = true;
    }
    // Button: waits, then walks his short wander (the cat only changes where he looks and how far he peeks out)
    Q.routePose(Q.BUTTON_PATH, Q.SPEED.button, T, bp);
    if (standAt) { bp.x = standAt.x; bp.z = standAt.z; bp.yaw = standAt.yaw; bp.go = false; } // (the story has him wait where she can find him)
    const bw = Q.notice(bp.x, bp.z, cat, Q.NOTICE.button);
    peek = still ? 0 : peek + (bw - peek) * Math.min(1, step * 3);
    button.position.set(bp.x, 0, bp.z);
    button.rotation.y = cat && bw > 0 ? Q.turnToward(bp.yaw, Math.atan2(cat.x - bp.x, cat.z - bp.z), bw * 0.7) : bp.yaw;
    bodyMesh.position.z = 0.05 * peek; bodyMesh.scale.set(1, 1 + 0.12 * peek, 1 + 0.2 * peek);
    if (bubble) { // his picture shows once she is near, and fades in and out
      const want = icon && bw > 0 ? 1 : 0;
      if (icon) bubble.show(icon);
      fade = still ? want : fade + Math.sign(want - fade) * Math.min(Math.abs(want - fade), step * 3);
      bubble.sprite.visible = fade > 0.01;
      bubble.sprite.material.opacity = fade;
      bubble.sprite.userData.fade = fade;
      bubble.sprite.position.set(bp.x, 1.5 + (still ? 0 : Math.sin(T * 3) * 0.03), bp.z);
    }
    if (moved && !still) moved.tiny.position.y = 0.05 + Math.abs(Math.sin(T * 2.2)) * 0.015; // the tiny crab fidgets in its new house
    gulls.forEach((gl, i) => {
      Q.gullPose(i, T, gp);
      gl.g.position.set(gp.x, gp.y, gp.z);
      gl.g.rotation.y = gp.yaw;
      gl.m.rotation.x = -gp.air * 0.12;
      const wing = gp.air > 0.05;
      gl.wings.forEach((w, k) => { w.visible = wing; w.rotation.z = gp.flap * (k === 0 ? 1 : -1); });
    });
    jelly.scale.set(JELLY_K * (1 + (still ? 0 : 0.05 * Math.sin(T * 1.3))), JELLY_K * (1 + (still ? 0 : 0.09 * Math.sin(T * 1.3 + 0.6))), JELLY_K * (1 + (still ? 0 : 0.05 * Math.sin(T * 1.3))));
    const near = new Set(Q.soundsNear(cat));
    L.SOUND_SPOTS.forEach((_s, i) => {
      const k = Math.floor(S / Q.SOUND_PERIOD + i * 0.37);
      if (k === beat[i]) return;
      beat[i] = k;
      const pick = Q.SOUND_OF[i];
      if (pick && near.has(i)) audio?.[pick[0]]?.(pick[1]);
    });
  }
  update(0, 0, undefined); // the first frame is already drawn

  return {
    update,
    group,
    /** The story's hooks: where Button waits (or undefined: his own wander), his picture (or null), and his new shell (a tint: the old shell stays in the pool, a tiny crab in it; once only). */
    story: {
      stand(/** @type {typeof standAt} */ at) { standAt = at; },
      icon(/** @type {typeof icon} */ name) { icon = name; if (name && !bubble) { bubble = makeBubble(); group.add(bubble.sprite); } },
      swap(/** @type {number | null} */ tint) { if (!moved) swapShell(tint); },
      bare(/** @type {boolean} */ on) { shellMesh.visible = !on; }, // (his own shell off him while he tries another on)
    },
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({
      frames, counts: { anemones: anemones.count, starfish: stars.length, crabs: crabs.count, fish: fishN, gulls: gulls.length, button: 1, jellyfish: 1 },
      button: { x: button.position.x, z: button.position.z, yaw: button.rotation.y, peek },
      gulls: gulls.map((gl) => ({ x: gl.g.position.x, y: gl.g.position.y, z: gl.g.position.z })),
      jelly: { x: jelly.position.x, z: jelly.position.z },
      bubble: bubble && bubble.sprite.visible ? icon : null, moved: !!moved,
    }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const im of instanced) im.dispose();
      for (const g of geos.splice(0)) g.dispose();
      for (const m of mats.splice(0)) m.dispose();
      bubble?.dispose();
    },
  };
}
