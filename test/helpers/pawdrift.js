import * as THREE from 'three';
import { animateCat } from '../../src/cat/animator.js';
import { buildCat } from '../../src/cat/model.js';
import { strideFor } from '../../src/cat/gait.js';
import { kittenProportions } from '../../src/kitten.js';

// Measures how far each planted paw drifts over the ground while the real pose code
// (animateCat, 'follow') drives a cat through a scripted walk. The cat is moved by the
// script exactly as the game moves her (position and heading), the pose never moves her.
// A paw is planted while it is in contact with the ground (see measure); its drift is the widest the paw's
// ground spot strays within one planted run (metres), and as a share of the stride at that speed.

/** A tabby, or a kitten (the game's own proportions); off: with planted.js switched off, as it was before @param {boolean} [kit] @param {boolean} [off] */
export function makeCat(kit = false, off = false) {
  const cat = kit ? kittenProportions(buildCat('calico', undefined, { kitten: true })) : buildCat('tabby');
  if (off) cat.userData.plantOff = true;
  return cat;
}

export const FPS = 60;
const DT = 1 / FPS;
/** A paw is on the ground below this height over its standing one (m). */
export const GROUND = 0.012;

/** @typedef {{ name: string, secs: number, speed: (t: number) => number, turn: (t: number) => number, slope?: number }} Scenario slope: the ground rises this much ahead of her (rad), the group tilted to it as ground.js leanOnGround does */

const ramp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t0, /** @type {number} */ t1) => (/** @type {number} */ t) => (t <= t0 ? a : t >= t1 ? b : a + ((b - a) * (t - t0)) / (t1 - t0));
const flat = (/** @type {number} */ v) => () => v;

/** @type {Scenario[]} */
export const SCENARIOS = [
  { name: 'slow walk', secs: 6, speed: flat(0.6), turn: flat(0) },
  { name: 'walk', secs: 6, speed: flat(1.4), turn: flat(0) },
  { name: 'trot', secs: 6, speed: flat(2.4), turn: flat(0) },
  { name: 'run', secs: 6, speed: flat(3.5), turn: flat(0) },
  { name: 'speeding up', secs: 5, speed: ramp(0, 3.5, 1, 3), turn: flat(0) },
  { name: 'stopping', secs: 5, speed: ramp(3.5, 0, 2.5, 3.5), turn: flat(0) },
  { name: 'wide turn', secs: 8, speed: flat(1.4), turn: flat(0.45) },
  { name: 'turn on the spot', secs: 6, speed: flat(0), turn: (t) => (t > 1 ? 1.6 : 0) },
];
/** The same walk and stop up and down a slope of about 11 degrees. @type {Scenario[]} */
export const SLOPES = [
  { name: 'walk uphill', secs: 6, speed: flat(1.4), turn: flat(0), slope: 0.2 },
  { name: 'walk downhill', secs: 6, speed: flat(1.4), turn: flat(0), slope: -0.2 },
  { name: 'stopping downhill', secs: 5, speed: ramp(3, 0, 2, 2.6), turn: flat(0), slope: -0.2 },
];

/** @param {THREE.Object3D} cat */
function rest(cat) {
  animateCat(cat, 'follow', 0, 0, false);
  cat.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  return cat.userData.parts.legs.map((/** @type {THREE.Object3D} */ l) => l.userData.paw.getWorldPosition(v.set(0, 0, 0)).y);
}

/**
 * Drive `cat` through `sc` and report the drift of each planted run of each paw.
 * whole false: a paw counts as planted while it is in contact (on the ground by the gait, or standing, and within GROUND of its standing height); true: for the whole stance the gait gives it, however high its arc lifts it (a heel not yet lifting).
 * @param {THREE.Object3D} cat @param {Scenario} sc @param {boolean} [whole]
 * @returns {{ runs: { leg: number, drift: number, share: number, lift: number, k: number }[], maxStep: number, minY: number, endX: number, endZ: number, endYaw: number, frames: { x: number, y: number, z: number, rx: number, st: number }[][] }}
 */
export function measure(cat, sc, whole = false) {
  const legs = cat.userData.parts.legs;
  const standY = rest(cat);
  const faceZ = legs[0].userData.hipZ ?? legs[0].position.z; // front hips lie ahead of the hind ones: +/- z
  const fwd = Math.sign(faceZ - legs[2].position.z) || 1;
  cat.position.set(0, 0, 0); cat.rotation.y = 0;
  if (sc.slope) { cat.rotation.order = 'YXZ'; cat.rotation.x = sc.slope; }
  const tilt = sc.slope ?? 0;
  const n = Math.round(sc.secs * FPS);
  const v = new THREE.Vector3();
  const frames = legs.map(() => /** @type {{ x: number, y: number, z: number }[]} */ ([]));
  const down = legs.map(() => /** @type {boolean[]} */ ([]));
  const wide = legs.map(() => /** @type {boolean[]} */ ([]));
  const T0 = 100;
  let minY = Infinity, maxStep = 0, prevX = /** @type {number[] | null} */ (null);
  for (let k = 0; k < n; k++) {
    const t = k * DT, speed = sc.speed(t);
    cat.rotation.y += sc.turn(t) * DT;
    const y = cat.rotation.y;
    cat.position.x += Math.sin(y) * fwd * speed * DT * Math.cos(tilt);
    cat.position.z += Math.cos(y) * fwd * speed * DT * Math.cos(tilt);
    cat.position.y += speed * DT * Math.sin(tilt);
    animateCat(cat, 'follow', T0 + t, speed, false);
    cat.updateMatrixWorld(true);
    const rx = legs.map((/** @type {THREE.Object3D} */ l) => l.rotation.x);
    if (prevX) for (let i = 0; i < 4; i++) maxStep = Math.max(maxStep, Math.abs(rx[i] - prevX[i]));
    prevX = rx;
    for (let i = 0; i < 4; i++) {
      legs[i].userData.paw.getWorldPosition(v.set(0, 0, 0));
      const gy = -v.z * Math.tan(tilt), above = v.y - standY[i] - gy; // over the ground under the paw (the slope runs along -z)
      minY = Math.min(minY, above);
      frames[i].push({ x: v.x, y: above, z: v.z, rx: rx[i], st: cat.userData.plant ? cat.userData.plant.paws[i].s : -1 });
      const standing = sc.speed(t) <= 0.1, stance = standing || legs[i].userData.stance === 1;
      down[i].push(stance && above < GROUND);
      wide[i].push(standing ? above < GROUND : stance && (legs[i].userData.stride?.w ?? 0) < 0.02);
    }
  }
  const runs = [];
  for (let i = 0; i < 4; i++) {
    let start = -1;
    const close = (/** @type {number} */ end) => {
      if (start < 0 || end - start < 4) { start = -1; return; }
      let d = 0;
      for (let a = start; a < end; a++) for (let b = a + 1; b < end; b++) d = Math.max(d, Math.hypot(frames[i][a].x - frames[i][b].x, frames[i][a].z - frames[i][b].z));
      const mid = sc.speed(((start + end) / 2) * DT), stride = mid > 0.3 ? (mid * 2 * Math.PI) / strideFor(cat, mid).freq : 0;
      let lift = 0;
      for (let a = start; a < end; a++) lift = Math.max(lift, frames[i][a].y);
      runs.push({ leg: i, drift: d, share: stride > 0 ? d / stride : 0, lift, k: start });
      start = -1;
    };
    for (let k = 1; k < n; k++) {
      const planted = (whole ? wide : down)[i][k];
      if (planted) { if (start < 0) start = k; } else close(k);
    }
    close(n);
  }
  const last = frames[0].length - 1;
  return { runs, maxStep, minY, endX: cat.position.x, endZ: cat.position.z, endYaw: cat.rotation.y, frames: frames.map((f) => f.slice(0, last + 1)) };
}

/** Worst and mean drift (m) over the runs of `m`, skipping the first and last second of a scenario's runs. @param {ReturnType<typeof measure>} m */
export function summary(m) {
  const runs = /** @type {{ drift: number, share: number, lift: number }[]} */ (m.runs);
  const lift = runs.reduce((a, r) => Math.max(a, r.lift), 0);
  const worst = runs.reduce((a, r) => Math.max(a, r.drift), 0);
  const mean = runs.length ? runs.reduce((a, r) => a + r.drift, 0) / runs.length : 0;
  const share = runs.reduce((a, r) => Math.max(a, r.share), 0);
  return { worst, mean, share, lift, n: runs.length, maxStep: m.maxStep, minY: m.minY };
}
