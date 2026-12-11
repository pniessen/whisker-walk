// The 3-D loading screen's fifth ending (owner 2026-12-10, "cat chases mouse as a cute entry scene"): a small round mouse
// scampers in, the cat trots after it low and playful, the mouse zigs back past her, she skids, turns and loses it, the mouse
// runs round behind her and hops up (her back, then her head), she looks up, then at the camera with a slow blink. Friendly
// play only: nobody is caught. The mouse's look is the Neighborhood story's mouse (grey, pink round ears and nose), rebuilt
// here so the splash does not carry that place's code. Everything is a function of the clock; the stage's z runs right to left.
import * as THREE from 'three';
import { animateCat } from '../cat/animator.js';
import { sitMove } from '../cat/sitdown.js';
import { turnHeadInPlace } from '../cat/turn.js';

const clamp01 = (/** @type {number} */ x) => Math.min(1, Math.max(0, x));
const ease = (/** @type {number} */ x) => x * x * (3 - 2 * x);
const over = (/** @type {number} */ t, /** @type {number} */ a, /** @type {number} */ b) => ease(clamp01((t - a) / (b - a)));
const during = (/** @type {number} */ t, /** @type {readonly number[]} */ [a, b]) => over(t, a, b);
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => a + (b - a) * k;

/** The moments, seconds from the start of the show. */
export const CHASE = Object.freeze({
  trot: Object.freeze([0.15, 1.3]), // she comes in after it
  skid: Object.freeze([1.15, 1.45]), turn: Object.freeze([1.35, 1.9]), search: Object.freeze([1.8, 2.45]), sit: 2.1,
  hop1: Object.freeze([2.42, 2.8]), hop2: Object.freeze([2.84, 3.16]), // up onto her back, then her head
  up: Object.freeze([3.02, 3.3]), front: Object.freeze([3.35, 3.65]), blink: Object.freeze([3.55, 4.0]),
  yaw: -2.3, // where she ends facing: her side to us, head to screen left
});

export const MOUSE_SCALE = 0.95;

export function createMouse() {
  const g = new THREE.Group();
  g.name = 'mouse'; g.visible = false;
  const mats = new Map();
  const mat = (/** @type {number} */ color) => mats.get(color) ?? mats.set(color, new THREE.MeshLambertMaterial({ color })).get(color);
  const round = new THREE.SphereGeometry(1, 16, 12);
  const ball = (/** @type {number} */ r, /** @type {number} */ color, /** @type {[number, number, number]} */ at, /** @type {[number, number, number]} */ scale = [1, 1, 1], parent = /** @type {THREE.Object3D} */ (g)) => {
    const m = new THREE.Mesh(round, mat(color));
    m.position.set(...at); m.scale.set(r * scale[0], r * scale[1], r * scale[2]);
    parent.add(m);
    return m;
  };
  ball(0.09, 0xaba3ad, [0, 0.095, -0.02], [0.95, 0.95, 1.25]).name = 'mouse-body';
  ball(0.064, 0xbab2bc, [0, 0.128, 0.1]);
  ball(0.016, 0xe07a8a, [0, 0.12, 0.167]);
  for (const s of [-1, 1]) {
    ball(0.048, 0x9a929c, [s * 0.052, 0.19, 0.075], [1, 1, 0.28]);
    ball(0.034, 0xe0a0a8, [s * 0.052, 0.19, 0.086], [1, 1, 0.2]);
    ball(0.014, 0x1c1410, [s * 0.03, 0.15, 0.148]);
    ball(0.005, 0xffffff, [s * 0.027, 0.155, 0.161]);
    ball(0.022, 0xe0a0a8, [s * 0.05, 0.018, 0.06], [1, 0.8, 1.4]);
    ball(0.024, 0xe0a0a8, [s * 0.062, 0.018, -0.07], [1, 0.75, 1.5]);
  }
  const curve = new THREE.CatmullRomCurve3([[0, 0.06, -0.12], [0.015, 0.025, -0.18], [-0.02, 0.018, -0.24], [0.01, 0.05, -0.29]].map((p) => new THREE.Vector3(...p)));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.008, 6), mat(0xe0a0a8)));
  return g;
}

/** @typedef {{ pos: THREE.Vector3, quat: THREE.Quaternion }} MouseAt */

// Its way along the ground: [time, x toward the camera, z from where she pulls up (+ is screen left), heading]. Heading 0 runs
// screen left, pi/2 at the camera, pi screen right; it only ever turns the short way, so the numbers run on.
const PI = Math.PI;
/** @param {number} entry how far left of her stop it comes on from @returns {number[][]} */
const way = (entry) => [
  [0, 0.15, entry, PI], [0.95, 0.15, -0.8, PI], [1.1, 0.2, -0.82, PI / 2], [1.22, 0.3, -0.75, 0.15], // in, and a look back
  [1.45, 0.55, -0.3, 0], [1.68, 0.5, 0.5, -0.2], [1.86, 0.05, 0.95, -PI / 2], // the zig, past her on our side
  [2.05, -0.7, 0.5, -PI + 0.15], [2.32, -0.8, -0.55, -PI - 0.1], [2.42, -0.62, -0.8, -PI * 1.6], // round behind her
];

/** Where the mouse is on the ground at t (a smooth run through the way's points). @param {number} t @param {number[][]} w @param {number} i 1 x, 2 z */
function along(t, w, i) {
  let n = 1;
  while (n < w.length - 1 && w[n][0] < t) n++;
  const a = w[n - 1], b = w[n], h = b[0] - a[0], u = clamp01((t - a[0]) / h);
  // cubic Hermite: the slope at a point is that of its neighbours, none at the ends or where it turns round
  const slope = (/** @type {number} */ k) => {
    const p = w[k - 1], q = w[k + 1], c = w[k];
    if (!p || !q || (c[i] - p[i]) * (q[i] - c[i]) <= 0) return 0;
    return (q[i] - p[i]) / (q[0] - p[0]);
  };
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * a[i] + (u3 - 2 * u2 + u) * h * slope(n - 1) + (-2 * u3 + 3 * u2) * b[i] + (u3 - u2) * h * slope(n);
}

/** @param {number} t @param {number[][]} w */
function heading(t, w) {
  let n = 1;
  while (n < w.length - 1 && w[n][0] < t) n++;
  const a = w[n - 1], b = w[n];
  return mix(a[3], b[3], over(t, a[0], b[0]));
}

// Where it sits on her, measured once from the posed rig: the top of her back (in the cat's own frame) and of her head (in the head's).
/** @type {WeakMap<object, { back?: THREE.Vector3, head?: THREE.Vector3 }>} */ const perches = new WeakMap();
const _ray = new THREE.Raycaster(), _down = new THREE.Vector3(0, -1, 0), _at = new THREE.Vector3();

/** The highest point of `root` straight above or below (x, z). @param {THREE.Object3D} root @param {number} x @param {number} z */
function topOf(root, x, z) {
  _ray.set(_at.set(x, 3, z), _down);
  const hit = _ray.intersectObject(root, true).find((h) => /** @type {THREE.Mesh} */ (h.object).isMesh && h.object.visible);
  return hit ? hit.point.clone() : null;
}

/** @param {THREE.Object3D} cat */
function perchOf(cat) {
  let p = perches.get(cat);
  if (!p) { p = {}; perches.set(cat, p); }
  return p;
}

/** @param {THREE.Object3D} cat the cat as she sits @returns {{ back: THREE.Vector3, head: THREE.Vector3 }} */
function measurePerch(cat) {
  const p = perchOf(cat), { head } = cat.userData.parts;
  if (!p.back || !p.head) {
    cat.updateMatrixWorld(true);
    const spot = cat.localToWorld(new THREE.Vector3(0, 0, 0.09));
    const back = topOf(cat, spot.x, spot.z) ?? spot.setY(0.45);
    p.back = cat.worldToLocal(back);
    // between the ears: the highest of a few places over the skull's middle
    const c = head.getWorldPosition(new THREE.Vector3());
    /** @type {THREE.Vector3 | null} */ let best = null;
    for (const dx of [-0.04, 0, 0.04]) for (const dz of [-0.04, 0, 0.04]) {
      const h = topOf(head, c.x + dx, c.z + dz);
      if (h && Math.hypot(dx, dz) < 0.05 && (!best || h.y > best.y)) best = h;
    }
    p.head = head.worldToLocal(new THREE.Vector3(c.x, (best?.y ?? c.y + 0.16) - 0.012, c.z));
  }
  return /** @type {{ back: THREE.Vector3, head: THREE.Vector3 }} */ (p);
}

const _parts = /** @type {{ o: THREE.Object3D, p: THREE.Vector3, q: THREE.Quaternion, s: THREE.Vector3 }[]} */ ([]);
/** Her pose part-way from the crouched run to standing, k 0..1. @param {THREE.Object3D} cat @param {number} t @param {number} k @param {number} speed */
function runToStand(cat, t, k, speed) {
  if (k >= 1) { animateCat(cat, 'follow', t, speed); return; }
  animateCat(cat, 'stalk', t, speed);
  if (k <= 0) return;
  _parts.length = 0;
  cat.traverse((o) => { if (o !== cat) _parts.push({ o, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() }); });
  animateCat(cat, 'follow', t, speed);
  for (const { o, p, q, s } of _parts) { o.position.lerpVectors(p, o.position, k); o.quaternion.slerpQuaternions(q, o.quaternion.clone(), k); o.scale.lerpVectors(s, o.scale, k); }
}

const _q = new THREE.Quaternion(), _y = new THREE.Vector3(0, 1, 0);

/** The hop from `a` to `b`, u 0..1, `rise` metres over the higher of the two. @param {THREE.Vector3} a @param {THREE.Vector3} b @param {number} u @param {number} rise */
function hop(a, b, u, rise) {
  const at = a.clone().lerp(b, ease(u));
  // a parabola from a to b through a top above both: it never cuts the corner of what it lands on
  at.y = mix(a.y, b.y, u) + 4 * (rise + Math.abs(b.y - a.y) / 2) * u * (1 - u);
  return at;
}

/**
 * Poses the cat t seconds into the show and says where the mouse is. The cat's position and heading are reset by the caller.
 * @param {THREE.Object3D} cat @param {{ startZ: number, stopZ: number }} st @param {number} t @returns {{ mouse: MouseAt, blink: number }}
 */
export function chasePose(cat, st, t) {
  const stop = st.stopZ, from = st.startZ + 0.45, { head } = cat.userData.parts;
  if (!perchOf(cat).back) { // her sit, measured once before the show begins (she is still at the origin)
    animateCat(cat, 'requestPet', t + 10, 0); sitMove(cat, 'requestPet', t + 10, 0, false);
    measurePerch(cat);
  }
  const u = clamp01((t - CHASE.trot[0]) / (CHASE.trot[1] - CHASE.trot[0]));
  const run = ease(u);
  const turned = during(t, CHASE.turn), skid = Math.sin(Math.PI * clamp01((t - CHASE.skid[0]) / (CHASE.skid[1] + 0.15 - CHASE.skid[0])));
  cat.position.z = mix(from, stop, run) - 0.07 * skid;
  cat.rotation.y = CHASE.yaw * turned;
  cat.position.y = 0.06 * Math.sin(Math.PI * turned); // a little hop round
  const speed = u < 1 ? 2.2 * (1 - 0.6 * over(t, 0.95, CHASE.trot[1])) : 0.9 * Math.sin(Math.PI * turned);
  if (t < CHASE.sit) {
    runToStand(cat, t, over(t, CHASE.skid[0], CHASE.skid[1]), speed);
    sitMove(cat, 'follow', t, speed, false);
  } else {
    animateCat(cat, 'requestPet', t, 0);
    sitMove(cat, 'requestPet', t, 0, false); // the game's own way down into a sit
  }
  cat.rotation.x += 0.14 * skid; // sat back on her heels as she skids

  // her head: after the mouse, then this way and that, up at what is on it, then round to us
  const look = during(t, CHASE.search), up = during(t, CHASE.up) * (1 - during(t, CHASE.front)), front = during(t, CHASE.front);
  const yaw = 0.55 * Math.sin(2 * Math.PI * look) * (1 - up) + 0.38 * front + 0.35 * over(t, 1.2, 1.4) * (1 - over(t, 1.6, 1.8));
  const pitch = 0.34 * up - 0.12 * Math.sin(Math.PI * look);
  if (yaw || pitch) turnHeadInPlace(cat, head, pitch, yaw, 0);

  const entry = st.startZ - stop;
  const w = way(entry);
  const ground = new THREE.Vector3(along(Math.min(t, CHASE.hop1[0]), w, 1), 0, stop + along(Math.min(t, CHASE.hop1[0]), w, 2));
  const face = heading(Math.min(t, CHASE.hop1[0]), w);
  ground.y = 0.018 * Math.abs(Math.sin(t * 22)) * (1 - over(t, 2.3, 2.45)) * (1 - over(t, 0.9, 1) * (1 - over(t, 1.2, 1.3))); // scamper
  const mouse = { pos: ground, quat: new THREE.Quaternion().setFromAxisAngle(_y, face) };
  if (t < CHASE.hop1[0]) return { mouse, blink: -1 };

  // up it goes, to where the finished sit has her back and her head
  cat.updateMatrixWorld(true);
  const perch = measurePerch(cat);
  const back = cat.localToWorld(perch.back.clone()), top = head.localToWorld(perch.head.clone());
  const onHead = head.getWorldQuaternion(new THREE.Quaternion()).multiply(_q.setFromAxisAngle(_y, PI)); // its nose the way hers points
  const body = cat.getWorldQuaternion(new THREE.Quaternion()).multiply(_q.setFromAxisAngle(_y, PI));
  if (t < CHASE.hop2[0]) {
    const k = clamp01((t - CHASE.hop1[0]) / (CHASE.hop1[1] - CHASE.hop1[0]));
    mouse.pos = hop(ground, back, mix(k, ease(k), 0.6), 0.14);
    mouse.quat.slerp(body, over(k, 0, 1));
  } else {
    const k = clamp01((t - CHASE.hop2[0]) / (CHASE.hop2[1] - CHASE.hop2[0]));
    mouse.pos = hop(back, top, mix(k, ease(k), 0.6), 0.1);
    mouse.quat.copy(body).slerp(onHead, ease(k));
  }
  return { mouse, blink: clamp01((t - CHASE.blink[0]) / (CHASE.blink[1] - CHASE.blink[0])) };
}


/** @param {THREE.Object3D} mouse @param {MouseAt | null | undefined} at null: not in this ending */
export function placeMouse(mouse, at) {
  mouse.visible = !!at;
  if (!at) return;
  mouse.position.copy(at.pos);
  mouse.quaternion.copy(at.quat);
  mouse.scale.setScalar(MOUSE_SCALE);
}
