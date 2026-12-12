// The loading screen's 3-D cat: what she does, as a pure function of the clock (design: docs/superpowers/specs/2026-12-09-loading-screen-design.md).
// poseCat(cat, ending, t, stage) poses the game's own cat rig with the game's own animateCat, then adds the three motions the
// walk animator has no state for, as small edits LOCAL to the splash (it rewrites every part each frame, so nothing leaks):
//   bumWiggle     the hips swing about the shoulders while the head keeps its aim (before the pounce)
//   tumble        a true roll along the ground: onto her back, paws up, over and back onto her feet
//   tailOverNose  the nap's tail lifted off the floor and laid across the nose
import * as THREE from 'three';
import { animateCat } from '../cat/animator.js';
import { wavePose, unshift } from './splashwave.js';
import { butterflyFlight } from './splashbutterfly.js';
import { BED, clearOfBed, stepOver } from './splashbed.js';
import { NAP_EASE, napEase, napRoot } from '../cat/napease.js';
import { chasePose } from './splashmouse.js';

export const ENDINGS = /** @type {const} */ (['wave', 'bat', 'nap', 'fly', 'mouse']);
/** @typedef {typeof ENDINGS[number]} Ending */
export const WALK = 1.0; // s: walking in
export const ENDING_LEN = { wave: 3.0, bat: 3.0, nap: 3.0, fly: 3.0, mouse: 3.0 }; // s: the ending after the walk
export const REDUCED_LEN = 1.0; // s: reduced motion: she just sits
export const DURATION = (/** @type {Ending} */ e) => WALK + ENDING_LEN[e];

export const clamp01 = (/** @type {number} */ x) => Math.min(1, Math.max(0, x));
export const ease = (/** @type {number} */ x) => x * x * (3 - 2 * x);

/** @typedef {{ stopZ: number, startZ: number, letterZ: number, letterY?: number, flyZ: (frac: number) => number }} Stage */
/** @typedef {{ wobble: number, fly: ReturnType<typeof butterflyFlight> | null, zz: number, bed?: { up: number, dip: number, z: number }, mouse?: import('./splashmouse.js').MouseAt, stop: number }} Props */

/** The front paw on the camera's side (front legs are 0 and 1). @param {THREE.Object3D} cat */
export function nearPaw(cat) {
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
  cat.position.x += c * Math.sin(turn) - 0.15 * Math.sin(Math.PI * u); // and away from the camera
  cat.position.y += c * (1 - Math.cos(turn)) + 0.13 * Math.sin(Math.PI * u); // with a little bounce: on a wide, short screen her paws-up stays above its bottom edge
  cat.position.z -= run * u;
}

// The nap's tail lies along her flank and ends under her chin. This bends its links (cyclic coordinate descent, from the tip back, each
// link taking a share of the turn so the curl stays smooth) until the tip rests on her nose, then blends the tail from the nap's own pose
// to that one by k 0..1. A pose local to the splash: it reads the rig, it changes nothing in it (poseCat rewrites every link each frame).
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _pq = new THREE.Quaternion();
/** @param {THREE.Object3D} cat @param {number} k @param {number} [lay] how far above the nose bridge the tip rests, metres */
export function tailOverNose(cat, k, lay = 0.035) {
  if (k <= 0) return;
  const { tailPivots: links, head } = cat.userData.parts;
  /** @type {THREE.Object3D | undefined} */ let nose;
  head.traverse((/** @type {THREE.Object3D} */ o) => { if (o.userData.nose) nose = o; });
  if (!nose || links.length < 2) return;
  cat.updateMatrixWorld(true);
  const target = nose.getWorldPosition(new THREE.Vector3()); target.y += lay;
  const link = links[1].position.length(); // one link's length (its own frame; the tip is that far along the last link)
  const last = links[links.length - 1];
  const tip = () => { last.updateWorldMatrix(true, false); return last.localToWorld(_a.set(0, 0, link)).clone(); };
  const start = links.map((/** @type {THREE.Object3D} */ l) => l.quaternion.clone());
  for (let it = 0; it < 30; it++) {
    for (let i = links.length - 1; i >= 0; i--) {
      const l = links[i];
      l.updateWorldMatrix(true, false); l.getWorldPosition(_p);
      const here = tip();
      _a.copy(here).sub(_p).normalize(); _b.copy(target).sub(_p).normalize();
      _q.setFromUnitVectors(_a, _b); _q.slerp(_pq.identity(), 0.4); // a share of the turn
      l.parent?.getWorldQuaternion(_pq);
      l.quaternion.premultiply(_pq.clone().invert().multiply(_q.clone()).multiply(_pq)); // the world turn, in the parent's frame
    }
  }
  const solved = links.map((/** @type {THREE.Object3D} */ l) => l.quaternion.clone());
  links.forEach((/** @type {THREE.Object3D} */ l, /** @type {number} */ i) => { l.quaternion.copy(start[i]).slerp(solved[i], k); });
}

// The nap, in seconds into the ending: she steps over the rim into the bed (to `step`), walks two circles and a half so as to lie with her
// left side to the camera (to `circle`), lets herself down into a curl (to `curled`), and the tail comes over her nose as the cushion gives.
// `from` is how far short of the bed's middle she stops walking; `mid` is where the curled cat's middle is from her own origin.
export const NAP = Object.freeze({ from: 1.18, step: 0.55, circle: 1.65, curled: 2.35, mid: Object.freeze({ x: 0.04, z: 0.15 }) });

/** @param {THREE.Object3D} cat @param {Stage} st @param {number} t @param {Props} props */
function napPose(cat, st, t, props) {
  const s = t - WALK, bed = st.stopZ;
  const over = (/** @type {number} */ a, /** @type {number} */ b) => clamp01((s - a) / (b - a));
  if (s < NAP.step) { // up and in
    const u = over(0, NAP.step);
    cat.position.set(0, BED.floor * ease(u) + 0.13 * Math.sin(Math.PI * u), bed + NAP.from * (1 - ease(u)));
    set(cat, 'follow', t, 1.2, 0);
    stepOver(cat, bed);
  } else if (s < NAP.circle) { // round and round on the cushion, slowing
    const u = over(NAP.step, NAP.circle), ry = 5 * Math.PI * ease(u), r = 0.05 * Math.sin(Math.PI * u);
    cat.rotation.y = ry;
    cat.position.set(r * (Math.cos(ry) - 1), BED.floor, bed - r * Math.sin(ry));
    set(cat, 'follow', t, 1.4 * (1 - ease(u)), 0);
    stepOver(cat, bed);
  } else { // down into the curl: the loaf's own settle (napease.js), stepped by the splash's clock
    const k = over(NAP.circle, NAP.curled), e = ease(k);
    cat.rotation.y = Math.PI;
    cat.position.set(-NAP.mid.x * e, BED.floor, bed - NAP.mid.z * e);
    settle(cat, t, k);
    tailOverNose(cat, ease(over(2.1, 2.65)));
    keepTailUp(cat, (x, z) => clearOfBed(x, z - bed));
    props.zz = s - 2.2;
  }
  const dip = 0.016 * Math.sin(Math.PI * over(1.95, 2.55)) + 0.009 * ease(over(1.95, 2.4)); // it gives, and rises a little again
  cat.position.y -= dip * over(1.95, 2.0);
  if (props.bed) props.bed.dip = dip;
}

/** The nap's settle at k 0..1, from standing to the curled loaf. @param {THREE.Object3D} cat @param {number} t @param {number} k */
function settle(cat, t, k) {
  const rec = cat.userData.napRec;
  if (rec) { rec.p = 0; rec.bt = 0; } // from standing again each frame: the pose stays a function of the clock alone
  const { head } = cat.userData.parts;
  set(cat, 'follow', t, 0, 0); napEase(cat, 'follow', 0, false); napRoot(cat, 'follow');
  const high = head.position.clone();
  set(cat, 'nap', t, 0, 0);
  const low = head.position.clone();
  napEase(cat, 'nap', k * NAP_EASE.inn, false); napRoot(cat, 'nap');
  // the head comes down with the body: left to its own later run, the neck stretches (the game re-fits the neck after its ease; this does not)
  head.position.lerpVectors(high, low, ease(clamp01((k - 0.05) / 0.65)));
}

const _from = new THREE.Vector3(), _to = new THREE.Vector3(), _turn = new THREE.Quaternion(), _parent = new THREE.Quaternion();
/** Bends any tail link that would dip under `floorAt` (metres, at its end) back up to it, root first, so it never sweeps through the bed. @param {THREE.Object3D} cat @param {(x: number, z: number) => number} floorAt */
export function keepTailUp(cat, floorAt) {
  const links = cat.userData.parts.tailPivots;
  if (links.length < 2) return;
  const len = links[1].position.length();
  cat.updateMatrixWorld(true);
  for (const l of links) {
    l.updateWorldMatrix(true, false);
    const at = l.getWorldPosition(_p);
    _from.set(0, 0, len); l.localToWorld(_from).sub(at); // the link, from its joint to its end
    const reach = _from.length(), low = Math.min(floorAt(at.x + _from.x, at.z + _from.z), at.y + reach * 0.95);
    if (at.y + _from.y >= low) continue;
    const up = Math.max(-1, Math.min(1, (low - at.y) / reach)), flat = Math.hypot(_from.x, _from.z) || 1;
    _to.set(_from.x / flat * Math.sqrt(1 - up * up), up, _from.z / flat * Math.sqrt(1 - up * up));
    _turn.setFromUnitVectors(_from.normalize(), _to);
    l.parent?.getWorldQuaternion(_parent);
    l.quaternion.premultiply(_parent.clone().invert().multiply(_turn).multiply(_parent));
  }
}

export const BAT_HIT =1.25; // s into the bat ending: the paw meets the letter (onLetter(0))

// The swipe at the top of the leap: the near paw is the one that reaches (the animator's swipe raises the far one from this side).
/** @param {THREE.Object3D} cat @param {number} t */
function batPaw(cat, t) {
  set(cat, 'swipe', t, 0, 0);
  const far = cat.userData.parts.legs[0], near = nearPaw(cat);
  if (near !== far) { near.rotation.x = -far.rotation.x; far.rotation.x = 0.12; }
}

// Where the paw is at the top of the leap, so the paw (not her nose) meets the letter: how high she must spring for it to reach the letter
// (st.letterY, metres above the floor; the splash measures it from the real logo) and how far ahead of her origin it is (`reach`, a
// negative z: she faces -z). Found once by posing her at the top of the leap, standing at the origin, and measuring the paw.
/** @type {WeakMap<object, { lift: number, reach: number }>} */ const leaps = new WeakMap();
/** @param {THREE.Object3D} cat @param {Stage} st @param {number} t */
function batLeap(cat, st, t) {
  const known = leaps.get(st);
  if (known) return known;
  cat.position.setScalar(0); cat.rotation.set(0.55, 0, 0); batPaw(cat, t);
  cat.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(nearPaw(cat));
  const leap = { lift: Math.min(1.1, Math.max(0.18, (st.letterY ?? 0.3) - box.max.y)), reach: Math.min(-0.2, box.min.z) };
  leaps.set(st, leap);
  cat.position.setScalar(0); cat.rotation.set(0, 0, 0);
  return leap;
}

/** @param {THREE.Object3D} cat @param {string} state @param {number} t @param {number} speed @param {number} jump */
export const set = (cat, state, t, speed, jump) => animateCat(cat, state, t, speed, false, 1, jump);

/**
 * Pose the cat for t seconds from the start of the show; returns the props' state (the letter's wobble, the butterfly, the z).
 * @param {THREE.Object3D} cat @param {Ending} ending @param {number} t @param {Stage} st @returns {Props}
 */
export function poseCat(cat, ending, t, st) {
  /** @type {Props} */
  const props = { wobble: -1, fly: null, zz: -1, stop: 0 };
  cat.position.setScalar(0); cat.rotation.set(0, 0, 0); // the splash's floor is y = 0
  unshift(cat); // the wave's weight shift, off again before she is posed
  if (ending === 'mouse') { // the chase (splashmouse.js) keeps its own clock from the first frame
    props.stop = st.stopZ;
    const chase = chasePose(cat, st, t);
    props.mouse = chase.mouse;
    if (chase.blink >= 0) slowBlink(cat, chase.blink);
    return props;
  }
  const leap = ending === 'bat' ? batLeap(cat, st, t) : null;
  const apex = st.letterZ - (leap?.reach ?? 0); // her origin at the top of the leap: the paw is on the letter
  const stop = leap ? apex + 0.42 : ending === 'nap' ? st.stopZ + NAP.from : st.stopZ; // a leap's distance short of the letter; a step short of the bed
  props.stop = stop; // the kitten (splash3dkitten.js) stays behind where she stops
  const x = (/** @type {number} */ u) => st.startZ + (stop - st.startZ) * ease(clamp01(u));
  if (ending === 'nap') props.bed = { up: (t - 0.3) / 0.55, dip: 0, z: st.stopZ }; // it puffs in as she arrives
  if (t < WALK) { cat.position.z = x(t / WALK); set(cat, 'follow', t, 1.5 * (1 - 0.3 * ease(t / WALK)), 0); return props; }
  const s = t - WALK; // seconds into the ending
  cat.position.z = stop;
  if (ending === 'wave') {
    set(cat, 'requestPet', t, 0, 0);
    wavePose(cat, nearPaw(cat), s); // a bent leg, the paw beside her chin (splashwave.js)
    slowBlink(cat, (s - 1.9) / 0.9);
  } else if (ending === 'bat') {
    const hit = apex + 0.3; // she rebounds off the letter and lands short of it, so she is whole on a narrow screen
    if (s >= BAT_HIT) props.wobble = s - BAT_HIT;
    if (s < 0.2) set(cat, 'follow', t, 0, 0);
    else if (s < 0.9) { // the crouch, then the bum wiggle
      set(cat, 'stalk', t, 0, 0); cat.position.z = stop;
      bumWiggle(cat, 0.3 * Math.sin((s - 0.2) * 26) * clamp01((s - 0.35) / 0.12));
    } else if (s < 1.6) { // the leap: the k is higher than she is tall, so she springs up at it, and the paw meets it at the top (BAT_HIT)
      const u = (s - 0.9) / 0.7, arc = Math.sin(Math.PI * u);
      cat.position.z = u < 0.5 ? stop + (apex - stop) * ease(u * 2) : apex + (hit - apex) * ease((u - 0.5) * 2);
      if (Math.abs(u - 0.5) < 0.14) batPaw(cat, t); else set(cat, 'pounce', t, 0, Math.min(1, u * 1.4));
      cat.rotation.x = 0.55 * arc;
      cat.position.y = (leap?.lift ?? 0) * arc;
    } else if (s < 1.8) { set(cat, 'land', t, 0, (s - 1.6) / 0.2); cat.position.z = hit; }
    else { set(cat, 'requestPet', t, 0, 0); cat.position.z = hit; }
  } else if (ending === 'nap') napPose(cat, st, t, props);
  else { // fly: a butterfly drifts in, she hops after it and tumbles
    props.fly = butterflyFlight(s, st.flyZ);
    if (s < 0.9) set(cat, 'requestPet', t, 0, 0);
    else if (s < 1.3) { const u = (s - 0.9) / 0.4; set(cat, 'pounce', t, 0, u); cat.position.z = stop - 0.4 * u; cat.position.y = 0.26 * Math.sin(Math.PI * u); }
    else if (s < 1.5) { set(cat, 'land', t, 0, (s - 1.3) / 0.2); cat.position.z = stop - 0.4; }
    else if (s < 2.6) { set(cat, 'roll', t, 0, 0); cat.position.z = stop - 0.4; tumble(cat, (s - 1.5) / 1.1, 0.35); }
    else { set(cat, 'requestPet', t, 0, 0); cat.position.z = stop - 0.75; }
  }
  return props;
}
