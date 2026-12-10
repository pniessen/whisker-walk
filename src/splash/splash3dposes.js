// The loading screen's 3-D cat: what she does, as a pure function of the clock (design: docs/superpowers/specs/2026-12-09-loading-screen-design.md).
// poseCat(cat, ending, t, stage) poses the game's own cat rig with the game's own animateCat, then adds the three motions the
// walk animator has no state for, as small edits LOCAL to the splash (it rewrites every part each frame, so nothing leaks):
//   bumWiggle     the hips swing about the shoulders while the head keeps its aim (before the pounce)
//   tumble        a true roll along the ground: onto her back, paws up, over and back onto her feet
//   tailOverNose  the nap's tail lifted off the floor and laid across the nose
import * as THREE from 'three';
import { animateCat } from '../cat/animator.js';

export const ENDINGS = /** @type {const} */ (['wave', 'bat', 'nap', 'fly']);
/** @typedef {typeof ENDINGS[number]} Ending */
export const WALK = 1.0; // s: walking in
export const ENDING_LEN = { wave: 3.0, bat: 3.0, nap: 3.0, fly: 3.0 }; // s: the ending after the walk
export const REDUCED_LEN = 1.0; // s: reduced motion: she just sits
export const DURATION = (/** @type {Ending} */ e) => WALK + ENDING_LEN[e];

const clamp01 = (/** @type {number} */ x) => Math.min(1, Math.max(0, x));
const ease = (/** @type {number} */ x) => x * x * (3 - 2 * x);

/** @typedef {{ stopZ: number, startZ: number, letterZ: number, flyZ: (frac: number) => number }} Stage */
/** @typedef {{ wobble: number, fly: { on: boolean, x: number, y: number, z: number, flap: number }, zz: number }} Props */

/** The front paw on the camera's side (front legs are 0 and 1). @param {THREE.Object3D} cat */
function nearPaw(cat) {
  cat.updateMatrixWorld(true);
  const [a, b] = cat.userData.parts.legs;
  return b.getWorldPosition(new THREE.Vector3()).x > a.getWorldPosition(new THREE.Vector3()).x ? b : a;
}

/** A slow blink forced to the moment wanted (the sit's own blink, on cue). @param {THREE.Object3D} cat @param {number} u 0..1 */
function slowBlink(cat, u) {
  const set = cat.userData.parts.head.userData.eyes;
  if (!set) return;
  const lid = 1 - 0.85 * Math.min(1, 1.6 * Math.sin(Math.PI * clamp01(u)));
  for (const e of [...set.eyes, ...set.pupils]) e.scale.y *= lid;
}

// The cat's rig faces -z. The hips swing about the shoulders (a yaw of the whole cat about a point just behind them) while
// the head turns back by the same angle and so keeps its aim; the front paws stay planted by the same counter-turn.
/** @param {THREE.Object3D} cat @param {number} yaw radians */
export function bumWiggle(cat, yaw) {
  const { head, legs } = cat.userData.parts;
  const shoulders = new THREE.Vector3(0, 0, -0.18); // on the cat's own z axis
  const before = shoulders.clone().applyEuler(cat.rotation);
  cat.rotation.y += yaw;
  // from the side a swing about the shoulders is mostly foreshortened: the rump also rises and dips and the tail lashes with it
  cat.rotation.x += 0.25 * yaw;
  cat.position.add(before.sub(shoulders.clone().applyEuler(cat.rotation))); // the shoulders stay where they were
  head.rotation.y -= yaw;
  for (let i = 0; i < 2; i++) legs[i].rotation.y -= yaw * 0.6;
  const { tailPivots } = cat.userData.parts;
  tailPivots.forEach((/** @type {THREE.Object3D} */ p, /** @type {number} */ i) => { p.rotation.y += yaw * 2.2 * (i + 1) / tailPivots.length; });
}

// A roll along the ground, u 0..1: she tips onto her back (belly toward the camera, paws in the air), rolls on over and lands on
// her feet, and travels `run` metres on the way. Rotation is about the length of her body.
/** @param {THREE.Object3D} cat @param {number} u @param {number} run */
export function tumble(cat, u, run) {
  const turn = -2 * Math.PI * ease(u); // negative: the belly turns toward the camera (+x)
  const c = 0.15; // her body's middle above the ground: the roll turns about it
  cat.rotation.z = turn;
  cat.position.x += c * Math.sin(turn) - 0.1 * Math.sin(Math.PI * u); // and a little away from the camera, so her paws-up stays on screen
  cat.position.y += c * (1 - Math.cos(turn)) + 0.03 * Math.sin(Math.PI * u);
  cat.position.z -= run * u;
}

// The nap's tail ends short of the face; this lays each link along a path of her own frame (she faces -z, her left is -x): out
// along her left flank, forward, then curling up and across the nose. k 0..1 blends from the nap's own tail to that path.
const NOSE_PATH = [[-1, -0.3, -0.6], [-0.3, -0.05, -1], [-0.05, 0, -1], [0.15, 0.7, -0.8], [0.8, 0.9, -0.1]];
/** @param {THREE.Object3D} cat @param {number} k */
export function tailOverNose(cat, k) {
  if (k <= 0) return;
  const { tailPivots } = cat.userData.parts;
  const catQ = cat.getWorldQuaternion(new THREE.Quaternion());
  const z = new THREE.Vector3(0, 0, 1), d = new THREE.Vector3(), pq = new THREE.Quaternion(), want = new THREE.Quaternion();
  tailPivots.forEach((/** @type {THREE.Object3D} */ p, /** @type {number} */ i) => {
    const dir = NOSE_PATH[Math.min(i, NOSE_PATH.length - 1)];
    /** @type {THREE.Object3D} */ (p.parent).updateWorldMatrix(true, false);
    p.parent?.getWorldQuaternion(pq);
    d.set(dir[0], dir[1], dir[2]).normalize().applyQuaternion(catQ).applyQuaternion(pq.invert()); // the link's way, in its parent's frame
    p.quaternion.slerp(want.setFromUnitVectors(z, d), k);
  });
}

/** @param {THREE.Object3D} cat @param {string} state @param {number} t @param {number} speed @param {number} jump */
const set = (cat, state, t, speed, jump) => animateCat(cat, state, t, speed, false, 1, jump);

/**
 * Pose the cat for t seconds from the start of the show; returns the props' state (the letter's wobble, the butterfly, the z).
 * @param {THREE.Object3D} cat @param {Ending} ending @param {number} t @param {Stage} st @returns {Props}
 */
export function poseCat(cat, ending, t, st) {
  /** @type {Props} */
  const props = { wobble: -1, fly: { on: false, x: 0.1, y: 0.5, z: 0, flap: 0 }, zz: -1 };
  cat.position.setScalar(0); cat.rotation.set(0, 0, 0); // the splash's floor is y = 0
  const stop = ending === 'bat' ? st.letterZ + 0.95 : st.stopZ;
  const x = (/** @type {number} */ u) => st.startZ + (stop - st.startZ) * ease(clamp01(u));
  if (t < WALK) { cat.position.z = x(t / WALK); set(cat, 'follow', t, 1.5 * (1 - 0.3 * ease(t / WALK)), 0); return props; }
  const s = t - WALK; // seconds into the ending
  cat.position.z = stop;
  if (ending === 'wave') {
    set(cat, 'requestPet', t, 0, 0);
    const p = clamp01((s - 0.35) / 0.3), down = 1 - clamp01((s - 1.6) / 0.3); // paw up at 0.35, waving until 1.6
    if (p > 0 && down > 0) {
      const leg = nearPaw(cat);
      leg.rotation.x = 1.9 * ease(p) * down + 0.22 * Math.sin(s * 13) * down;
      leg.rotation.z = 0.2 * Math.sin(s * 13) * down;
    }
    slowBlink(cat, (s - 1.9) / 0.9);
  } else if (ending === 'bat') {
    const hit = st.letterZ + 0.55; // where she lands, nose at the letter
    if (s < 0.2) set(cat, 'follow', t, 0, 0);
    else if (s < 0.9) { // the crouch, then the bum wiggle
      set(cat, 'stalk', t, 0, 0); cat.position.z = stop;
      bumWiggle(cat, 0.3 * Math.sin((s - 0.2) * 26) * clamp01((s - 0.35) / 0.12));
    } else if (s < 1.25) { const u = (s - 0.9) / 0.35; set(cat, 'pounce', t, 0, u); cat.position.z = stop + (hit - stop) * u; cat.position.y = 0.18 * Math.sin(Math.PI * u); }
    else if (s < 1.45) { set(cat, 'land', t, 0, (s - 1.25) / 0.2); cat.position.z = hit; }
    else if (s < 1.95) { // the swipe raises legs[0], the far paw from the side: move it to the near one
      set(cat, 'swipe', t, 0, 0); cat.position.z = hit; if (s > 1.6) props.wobble = s - 1.6;
      const far = cat.userData.parts.legs[0], near = nearPaw(cat);
      if (near !== far) { near.rotation.x = -far.rotation.x; far.rotation.x = 0.12; }
    } else { set(cat, 'requestPet', t, 0, 0); cat.position.z = hit; props.wobble = s - 1.6; }
  } else if (ending === 'nap') {
    const R = 0.2, CIRCLE = 1.2, TURN = 0.25, SIT = 0.2;
    if (s < CIRCLE) { // two turns on the spot she picked
      const ry = (s / CIRCLE) * 4 * Math.PI;
      cat.rotation.y = ry; cat.position.set(R * (Math.cos(ry) - 1), 0, stop - R * Math.sin(ry));
      set(cat, 'follow', t, 1.5, 0);
    } else {
      cat.position.z = stop;
      cat.rotation.y = Math.PI * ease(clamp01((s - CIRCLE) / TURN)); // she settles with her left side to the camera, where the tail curls
      const n = s - CIRCLE - TURN - SIT; // seconds into the nap
      if (n < 0) set(cat, s < CIRCLE + TURN ? 'follow' : 'requestPet', t, 0, 0);
      else {
        set(cat, 'nap', t, 0, 0);
        tailOverNose(cat, ease(clamp01((n - 0.15) / 0.5)));
        props.zz = n - 0.3;
      }
    }
  } else { // fly: a butterfly drifts in, she hops after it and tumbles
    const gone = clamp01((s - 0.9) / 1.1);
    props.fly = { on: s > 0 && gone < 1, x: 0.1, y: 0.55 + 0.06 * Math.sin(s * 5) + 0.9 * ease(gone), z: st.flyZ(1.05 - 0.3 * clamp01(s / 0.9) - 0.2 * ease(gone)), flap: 0.25 + 0.75 * Math.abs(Math.sin(s * 22)) };
    if (s < 0.9) set(cat, 'requestPet', t, 0, 0);
    else if (s < 1.3) { const u = (s - 0.9) / 0.4; set(cat, 'pounce', t, 0, u); cat.position.z = stop - 0.4 * u; cat.position.y = 0.26 * Math.sin(Math.PI * u); }
    else if (s < 1.5) { set(cat, 'land', t, 0, (s - 1.3) / 0.2); cat.position.z = stop - 0.4; }
    else if (s < 2.6) { set(cat, 'roll', t, 0, 0); cat.position.z = stop - 0.4; tumble(cat, (s - 1.5) / 1.1, 0.35); }
    else { set(cat, 'requestPet', t, 0, 0); cat.position.z = stop - 0.75; }
  }
  return props;
}
