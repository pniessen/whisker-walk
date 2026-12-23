// Bonebrook Valley, stage b: the great skeleton half out of the dig cliff, the dig tent and the museum frame, the walk-through ribs, the nest and its eggs, the lookout rock, the
// footprints and the ferns. Fills ST.b when it loads (bonebrookstages.js); bonebrook.js calls draw(scene) inside its own withLocalUuids. Plain geometry, merged by bucket.
import * as THREE from 'three';
import { ST } from './bonebrookstages.js';
import * as P from './bonebrookplan.js';
import * as K from './hollowkit.js';
import { createBonebrookLife } from './bonebrooklife.js';
import { createBonebrookBirds } from './bonebrookbirds.js'; import { addWind } from './bonebrookwind.js'; import { createBonebrookUndergrowth } from './bonebrookundergrowth.js';
import { drawTrunks, createBigPlants } from './bonebrookgreen.js';
import { withRock, rockPlan, digFade, rockGrain } from './bonebrookrock.js';
import { createFirstView } from './bonebrookfirstview.js';
import { withLight } from './bonebrooklight.js';
import { createBonebrookAnimals } from './bonebrookanimals.js';
import { dressLawn, findLawn } from './bonebrooksoil.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/bonebrook.js';

const BONE = P.LOOK.bone, WOOD = 0x8a6038, DARK = 0x4a3626, CANVAS = 0xefdcae, RED = 0xc05a3a, PRINT = 0x5e432c;
/** @typedef {(key: string, geo: THREE.BufferGeometry, hex: number, tone?: number) => void} Put */

/** A rod from a to b (a bone, a pole). */
function rod(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ r) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const g = new THREE.CylinderGeometry(r, r, d.length(), 6);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return g;
}
const ball = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, o = {}) => K.place(new THREE.SphereGeometry(r, 9, 6), x, y, z, o);

/** The long-neck in the rock: skull, a neck and back of vertebrae curving away east, ribs under the back, more bone ends along the cliff. */
function drawCliffSkeleton(/** @type {Put} */ put) {
  const { x, z, y } = P.SKELETON;
  // the dug face: overlapping broken patches of darker earth the bones lie in
  [[-1, -0.4, 2.2], [1.6, -0.5, 2.4], [3.9, 0.6, 2.7], [6.8, 0.9, 2.8], [9.4, -0.1, 2.5], [11.5, -1.2, 2], [5, -1.2, 2.4]].forEach(([dx, dy, r], i) => {
    put('dug', K.place(new THREE.CylinderGeometry(r, r, 0.9 - i * 0.012, 7), x + dx, y + dy, z - 0.45, { pitch: Math.PI / 2 }), 0xb08d62, (i % 3) * 0.35 - 0.35);
  });
  put('bones', ball(x, y, z + 0.45, 1.15, { sx: 1.15, sy: 0.9, sz: 0.6 }), BONE);
  put('bones', ball(x - 1.4, y - 0.45, z + 0.55, 0.68, { sx: 1.5, sy: 0.7, sz: 0.6 }), BONE, -0.3); // the snout
  put('dark', ball(x + 0.15, y + 0.22, z + 1.1, 0.3, { sz: 0.35 }), DARK);
  put('dark', ball(x - 1.85, y - 0.28, z + 0.96, 0.12, { sz: 0.4 }), DARK);
  for (let i = 0; i < 7; i++) put('bones', K.place(new THREE.ConeGeometry(0.1, 0.34, 4), x - 2.1 + i * 0.3, y - 1, z + 0.78, { roll: Math.PI }), BONE, 0.4);
  const spine = [[1.3, 0.3], [2.5, 1.2], [3.7, 2.1], [5.1, 2.65], [6.6, 2.8], [8.1, 2.55], [9.6, 2], [10.9, 1.25], [12, 0.4]];
  spine.forEach(([dx, dy], i) => {
    const [px, py] = i ? spine[i - 1] : [0.5, 0]; // the neck runs back to the skull
    put('bones', rod([x + px, y + py, z + 0.55], [x + dx, y + dy, z + 0.55], 0.26 - i * 0.015), BONE, -0.2);
    put('bones', ball(x + dx, y + dy, z + 0.55, 0.55 - (i > 5 ? (i - 5) * 0.09 : 0), { sz: 0.7 }), BONE, (i % 2) * 0.5);
    if (i >= 3 && i <= 6) { // ribs hanging under the back, bowed
      put('bones', rod([x + dx, y + dy - 0.3, z + 0.65], [x + dx - 0.4, y + dy - 1.8, z + 0.7], 0.17), BONE);
      put('bones', rod([x + dx - 0.4, y + dy - 1.8, z + 0.7], [x + dx - 0.05, y + dy - 3.1, z + 0.65], 0.13), BONE);
    }
  });
  for (const [dx, dy] of [[-8, 3.4], [-5.4, 0.6], [15.5, 2.9], [20, 1.2], [24, 2.8]]) { // more bone ends poking out along the cliff
    put('bones', rod([x + dx, y + dy, z + 0.6], [x + dx + 0.9, y + dy + 0.45, z + 0.65], 0.14), BONE, -0.4);
    for (const [ex, ey] of [[0, 0], [0.9, 0.45]]) put('bones', ball(x + dx + ex, y + dy + ey, z + 0.62, 0.22), BONE, -0.4);
  }
}

function drawTent(/** @type {Put} */ put) {
  const T = P.TENT, hw = T.w / 2, slant = Math.hypot(hw, T.h), tilt = Math.atan2(hw, T.h);
  const front = T.x - T.l / 2;
  for (const s of [-1, 1]) {
    put('canvas', K.place(new THREE.BoxGeometry(T.l, slant, 0.07), T.x, T.h / 2, T.z + (s * hw) / 2, { pitch: -s * tilt }), CANVAS, s * 0.3);
    put('canvas', K.place(new THREE.BoxGeometry(0.5, slant, 0.1), front + 0.25, T.h / 2, T.z + (s * hw) / 2, { pitch: -s * tilt }), RED);
    put('wood', rod([front - 0.1, 0, T.z + s * hw], [front - 0.1, T.h + 0.35, T.z - s * 0.2], 0.06), WOOD);
  }
  const back = new THREE.BufferGeometry();
  const bx = T.x + T.l / 2 - 0.1;
  back.setAttribute('position', new THREE.Float32BufferAttribute([bx, 0, T.z + hw, bx, T.h, T.z, bx, 0, T.z - hw, bx, 0, T.z - hw, bx, T.h, T.z, bx, 0, T.z + hw], 3)); // both faces
  put('canvas', back, 0xcbb07e);
  put('wood', rod([front - 0.1, T.h, T.z], [T.x + T.l / 2 + 0.1, T.h, T.z], 0.07), WOOD);
  put('wood', rod([front - 0.1, T.h, T.z], [front - 0.1, T.h + 1.1, T.z], 0.04), WOOD);
  put('canvas', K.place(new THREE.BoxGeometry(0.04, 0.35, 0.8), front - 0.1, T.h + 0.9, T.z + 0.42), RED); // the dig flag
  // the work table in the mouth of the tent, with a skull and a bone on it, and crates by the door
  const tx = T.x - 1.2;
  put('wood', K.place(new THREE.BoxGeometry(1, 0.08, 1.8), tx, 0.62, T.z), WOOD, 0.5);
  for (const [dx, dz] of [[-0.4, -0.75], [-0.4, 0.75], [0.4, -0.75], [0.4, 0.75]]) put('wood', rod([tx + dx, 0, T.z + dz], [tx + dx, 0.62, T.z + dz], 0.05), WOOD);
  put('bones', ball(tx, 0.84, T.z - 0.45, 0.2, { sx: 1.3 }), BONE);
  put('bones', rod([tx - 0.2, 0.72, T.z + 0.15], [tx + 0.2, 0.72, T.z + 0.7], 0.06), BONE);
  for (const [dx, dz, s] of [[-2.3, 2.3, 0.8], [-1.4, 2.7, 0.55], [-2.3, -2.4, 0.65]]) put('wood', K.place(new THREE.BoxGeometry(s, s, s), T.x + dx, s / 2, T.z + dz, { yaw: 0.3 }), 0xa77a48, dz > 0 ? 0 : 0.6);
}

/** The museum frame: a plinth, corner posts, and a skeleton with its legs, back and neck up and the skull still missing. */
function drawFrame(/** @type {Put} */ put) {
  const F = P.FRAME, hx = F.w / 2, hz = F.d / 2;
  put('wood', K.place(new THREE.BoxGeometry(F.w, 0.3, F.d), F.x, 0.15, F.z), WOOD);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const px = F.x + sx * (hx - 0.15), pz = F.z + sz * (hz - 0.15);
    put('wood', rod([px, 0.3, pz], [px, 1, pz], 0.06), WOOD);
    put('brass', ball(px, 1.05, pz, 0.1), 0xd9a846);
  }
  for (const dx of [-0.8, 0.7]) for (const dz of [-0.35, 0.35]) put('bones', rod([F.x + dx, 0.3, F.z + dz], [F.x + dx * 0.9, 1.45, F.z + dz * 0.5], 0.11), BONE);
  for (let i = 0; i < 8; i++) {
    const x = F.x - 1.05 + i * 0.3, y = 1.55 + Math.sin((i / 7) * Math.PI) * 0.3;
    put('bones', ball(x, y, F.z, 0.17), BONE, (i % 2) * 0.4);
    if (i) put('bones', rod([x - 0.3, 1.55 + Math.sin(((i - 1) / 7) * Math.PI) * 0.3, F.z], [x, y, F.z], 0.09), BONE, -0.2);
    if (i > 1 && i < 6) for (const dz of [-0.4, 0.4]) put('bones', rod([x, y, F.z], [x, y - 0.65, F.z + dz], 0.05), BONE);
  }
  for (const [x, y] of [[-1.35, 1.85], [-1.6, 2.15], [-1.8, 2.5], [-1.95, 2.85]]) put('bones', ball(F.x + x, y, F.z, 0.13), BONE);
  put('bones', rod([F.x - 1.05, 1.55, F.z], [F.x - 1.95, 2.85, F.z], 0.07), BONE, -0.2); // the neck
  put('wood', rod([F.x - 2, 0.3, F.z], [F.x - 2, 2.9, F.z], 0.04), DARK); // the rod that waits for the skull
}

function drawRibs(/** @type {Put} */ put) {
  const arches = P.ribArches();
  const crown = (/** @type {{ r: number }} */ a) => a.r * 1.12 + 0.1;
  arches.forEach((a, i) => {
    put('bones', K.place(new THREE.TorusGeometry(a.r, 0.17, 6, 18, Math.PI), a.x, 0, a.z, { sy: 1.12, yaw: a.yaw }), BONE, (i % 2) * 0.3);
    put('bones', ball(a.x, crown(a), a.z, 0.36), BONE, 0.5);
    for (const s of [-1, 1]) put('rubble', K.blob(a.x + Math.cos(a.yaw) * a.r * s, 0.05, a.z - Math.sin(a.yaw) * a.r * s, 0.38, 300 + i + s, { detail: 0, squash: 0.6 }), 0xc3a57c);
    if (i) put('bones', rod([arches[i - 1].x, crown(arches[i - 1]), arches[i - 1].z], [a.x, crown(a), a.z], 0.14), BONE);
  });
}

function drawNest(/** @type {Put} */ put) {
  const N = P.NEST;
  put('rubble', K.place(new THREE.CylinderGeometry(N.r, N.r + 0.3, 0.25, 14), N.x, 0.12, N.z), P.LOOK.soil);
  for (let k = 0; k < 2; k++) put('wood', K.place(new THREE.TorusGeometry(N.r - 0.3 - k * 0.14, 0.22 - k * 0.04, 6, 16), N.x, 0.38 + k * 0.2, N.z, { pitch: Math.PI / 2, yaw: k }), 0x7d5c30, k);
  for (const [dx, dz, c] of [[-0.35, 0.1, 0xf3ecd8], [0.25, -0.3, 0xd7e6d6], [0.3, 0.35, 0xf0dfc4]]) {
    put('eggs', ball(N.x + dx, 0.68, N.z + dz, 0.3, { sy: 1.35 }), c);
    for (const [ex, ey, ez] of [[0.26, 0.86, 0.08], [0.1, 1.02, 0.16], [-0.14, 0.9, 0.22], [-0.24, 0.98, -0.06]]) put('eggs', ball(N.x + dx + ex, ey, N.z + dz + ez, 0.045), 0xb08a5a);
  }
}

/** The lookout: three steps of stone going up to a flat top (the climb comes with its job). */
function drawLookout(/** @type {Put} */ put) {
  const L = P.LOOKOUT;
  [[0, 0, L.r, 1.1], [0.5, -0.4, L.r * 0.7, 2.3], [0.9, -0.8, L.r * 0.42, 3.5]].forEach(([dx, dz, r, h], i) => {
    put('rubble', K.place(new THREE.CylinderGeometry(r * 0.9, r, h, 9), L.x + dx, h / 2, L.z + dz), P.LOOK.stone[i], i - 1);
  });
  put('wood', rod([L.x + 0.9, 3.5, L.z - 0.8], [L.x + 0.9, 4.9, L.z - 0.8], 0.05), WOOD);
  put('canvas', K.place(new THREE.BoxGeometry(0.9, 0.45, 0.04), L.x + 1.38, 4.65, L.z - 0.8), RED);
}

function drawPrints(/** @type {Put} */ put) {
  for (const f of P.FOOTPRINTS) {
    const flat = (/** @type {number} */ dx, /** @type {number} */ dz, /** @type {number} */ r, /** @type {number} */ sz) => {
      const g = new THREE.CircleGeometry(r, 10);
      g.rotateX(-Math.PI / 2);
      g.scale(1, 1, sz);
      g.translate(dx, 0, dz);
      return K.place(g, f.x, 0.04, f.z, { yaw: f.yaw });
    };
    put('prints', flat(0, 0, 0.42, 1), PRINT);
    for (const dx of [-0.38, 0, 0.38]) put('prints', flat(dx, 0.55 - Math.abs(dx) * 0.4, 0.15, 1.9), PRINT);
  }
}

/** A frond: a flat blade from (x, y, z) outward at `ang`, rising by `rise`, `len` long. */
function frond(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ ang, /** @type {number} */ len, /** @type {number} */ rise, /** @type {number} */ wide) {
  const g = new THREE.ConeGeometry(wide, len, 4);
  g.scale(1, 1, 0.18);
  g.rotateX(Math.PI / 2);
  g.translate(0, 0, len / 2);
  g.rotateX(-rise);
  g.rotateY(ang);
  g.translate(x, y, z);
  return g;
}
function drawGreen(/** @type {Put} */ put) {
  for (const f of P.ferns()) {
    for (let k = 0; k < 6; k++) put('ferns', frond(f.x, 0.05, f.z, f.hue * 6.3 + k * 1.05, (0.65 + (k % 3) * 0.12) * f.s, 0.75 - (k % 2) * 0.25, 0.13 * f.s), 0x4f9440, f.hue * 2 - 1 + (k % 2) * 0.4);
  }
  drawTrunks(put); // the tree ferns' trunks (their crowns and the edge conifers are the life's: bonebrookgreen.js)
}

ST.b = Object.freeze({
  draw(/** @type {THREE.Scene} */ scene) {
    const M = K.hollowMaterials();
    const kit = K.createKit('bonebrookb');
    /** @type {Put} */ const put = (key, geo, hex, tone = 0) => kit.put(key, M.paint, K.paint(geo, hex, tone), { noCast: key === 'prints' || key === 'ferns' });
    for (const drawPart of [drawCliffSkeleton, drawTent, drawFrame, drawRibs, drawNest, drawLookout, drawPrints, drawGreen]) drawPart(put);
    for (const m of kit.meshes()) scene.add(m);
    const lawn = findLawn(scene);
    if (lawn) dressLawn(lawn); // the grain map, bump and patch map on the lawn's own material (bonebrooksoil.js)
  },
  colliders: () => [],
  lively: livelyStage(LIVELY),
  life: (/** @type {Parameters<typeof createBonebrookLife>[0] & { tier?: Parameters<typeof withRock>[1]['tier'] }} */ ctx) => addWind(withAnimals(withFirstView(withBirds(/** @type {ReturnType<typeof createBonebrookLife>} */ (withLight(withRock(createBonebrookLife({ ...ctx, plants: createBigPlants, rock: { rockPlan, digFade, rockGrain } }), ctx), ctx)), ctx), ctx), ctx), ctx), // (the frogs and a turtle: bonebrookanimals.js; then the wind: bonebrookwind.js) slice 2: the herd and Digby (bonebrooklife.js), the big plants (bonebrookgreen.js), the rock pass (bonebrookrock.js), the light and shade (bonebrooklight.js), then the birds and insects (bonebrookbirds.js)
});

/** The raven, the soarer and the dragonflies ride on the life: they move with its update and go with its dispose. */
function withBirds(/** @type {ReturnType<typeof createBonebrookLife>} */ life, /** @type {Parameters<typeof createBonebrookBirds>[0]} */ ctx) {
  const birds = createBonebrookBirds({ ...ctx, scene: life.group }), update = life.update, done = life.dispose;
  const ground = createBonebrookUndergrowth({ ...ctx, scene: life.group }); // the undergrowth (bonebrookundergrowth.js): meadow drifts and fern groups, rides along
  let clock = 0;
  life.update = (dt, t, cat) => { update(dt, t, cat); clock += Math.min(dt, 0.1); birds.update(clock, cat); ground.update(clock, cat); };
  life.dispose = () => { birds.dispose(); ground.dispose(); done.call(life); };
  return Object.assign(life, { birds, ground });
}

/** The first view's ferns and reeds (bonebrookfirstview.js) ride on the life the same way. */
function withFirstView(/** @type {ReturnType<typeof withBirds>} */ life, /** @type {Parameters<typeof createFirstView>[0] extends infer C ? Omit<C, 'scene'> : never} */ ctx) {
  const view = createFirstView({ ...ctx, scene: life.group }), update = life.update, done = life.dispose;
  if (!view) return life;
  let clock = 0;
  life.update = (dt, t, cat) => { update(dt, t, cat); clock += Math.min(dt, 0.1); view.update(clock, cat); };
  life.dispose = () => { view.dispose(); done.call(life); };
  return Object.assign(life, { firstView: view });
}

/** The frogs and the turtle on the brook's banks (bonebrookanimals.js) ride on the life the same way. */
function withAnimals(/** @type {ReturnType<typeof withFirstView>} */ life, /** @type {Parameters<typeof createBonebrookAnimals>[0] extends infer C ? Omit<C, 'scene'> : never} */ ctx) {
  const animals = createBonebrookAnimals({ ...ctx, scene: life.group }), update = life.update, done = life.dispose;
  let clock = 0;
  life.update = (dt, t, cat) => { update(dt, t, cat); clock += Math.min(dt, 0.1); animals.update(clock, cat); };
  life.dispose = () => { animals.dispose(); done.call(life); };
  return Object.assign(life, { animals });
}
