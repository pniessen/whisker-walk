// THE HEAD-BUNT (cat motion round 5, look only; installed with the cat's life, catlife.js).
// Standing, greeting a cat within BUNT.range, once in a glance at its middle her head slides forward and presses
// (a small push at 4 Hz), eyes half shut, tipped and rolled a little to the friend's side, then draws back. The tail
// keeps its greeting (cat/taillife.js reads userData.greeting, untouched). Cats only: villagers count as friends for
// the glance (cat/headlife.js) but get no bunt. None starts while the curious tilt plays (cat/headtilt.js): the rolls would add.
//
// Only the head and the lids (animator.js lids' seam, userData.lidLift) are written, over the pose, so nothing piles up
// from frame to frame. The cat's place, heading and collision never change: while the head is out, userData.drawnShift
// takes it back for the soft bumps' measure (playermove.js), as a sit's move does (cat/sitdown.js).
// Pure in the cat's seed, the animation time t and its one record (userData.headBunt). Cats with folds only.
import * as THREE from 'three';
import { turnHeadInPlace } from './turn.js';
import { slotEvent, slotIndex, rnd } from './idlelife.js';
import { GLANCE } from './headlife.js';
import { TILT } from './headtilt.js';
import { SALTS } from './salts.js';

export const BUNT = Object.freeze({
  range: 0.9, keep: 1.1, // m on the ground: to start, and the most the friend may drift while it plays
  hold: 0.5, // s the friend must have been that near (a passer-by gets none)
  from: 0.22, to: 0.55, // the share of the glance in which it may start
  p: 0.6, // the share of such glances that get one (her own coin per glance)
  in: 0.35, press: 0.25, out: 0.45, // s
  slide: 0.06, push: 0.006, rate: 4, // m forward, m of push, Hz
  tip: 0.07, roll: 0.25, lid: 0.6, // rad nose down, rad to the friend's side, how far the lids come down (0..1)
  soft: Object.freeze({ slide: 0.03, tip: 0.035, roll: 0.12, long: 4 / 3 }), // reduced motion: smaller, 1.4 s, no push
});
const LENGTH = BUNT.in + BUNT.press + BUNT.out;

const smooth = (/** @type {number} */ x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/**
 * @typedef {{ t: number, held: number, friend: import('./headlife.js').Seen | null, slot: number, start: number, side: number,
 *   head: THREE.Object3D, d: Float64Array, shift: (k: number) => void }} BuntRecord
 */

/** @param {THREE.Object3D} head @returns {BuntRecord} */
function record(head) {
  const d = new Float64Array(6); // what the last frame added to the head: position, rotation
  return {
    t: -1, held: 0, friend: null, slot: NaN, start: -1, side: 1, head, d,
    shift: (k) => {
      const p = head.position, r = head.rotation;
      p.set(p.x + k * d[0], p.y + k * d[1], p.z + k * d[2]);
      r.set(r.x + k * d[3], r.y + k * d[4], r.z + k * d[5]);
    },
  };
}

// The ground distance to a friend that is a cat (the walk's cats are built with tail pivots; people are not), else Infinity.
/** @param {THREE.Object3D} cat @param {import('./headlife.js').HeadRecord} h */
function near(cat, h) {
  const o = h.target;
  if (!o || !h.friend || o.visible === false || !o.userData.parts?.tailPivots || o.userData.breed === 'hagrid') return Infinity;
  return Math.hypot(o.position.x - cat.position.x, o.position.z - cat.position.z);
}

/** After headLife (it reads the glance and userData.greeting), before the tail. @param {THREE.Object3D} cat @param {string} state @param {number} t @param {boolean} reducedMotion */
export function headBunt(cat, state, t, reducedMotion) {
  const ud = cat.userData, parts = ud.parts;
  let r = /** @type {BuntRecord | undefined} */ (ud.headBunt);
  if (r && ud.drawnShift === r.shift) ud.drawnShift = null;
  const h = /** @type {import('./headlife.js').HeadRecord | undefined} */ (ud.headLife);
  if (!ud.walkOf?.() || !h || ud.breed === 'hagrid' || !parts?.head || !parts.legs?.[0]?.userData.folds) return;
  if (!r) r = ud.headBunt = record(parts.head);
  const dt = t - r.t;
  r.t = t;
  // still, following and free (headLife's own count of it: 0 while she moves or anything is going on)
  const idle = state === 'follow' && h.still > 0 && dt >= 0 && dt <= 0.25;
  const d = idle ? near(cat, h) : Infinity;
  r.held = d <= BUNT.range && h.target === r.friend ? r.held + dt : 0;
  r.friend = h.target;
  if (!idle) { r.start = -1; return; }
  if (r.start < 0) arm(cat, r, h, t);
  if (r.start < 0) return;
  const long = reducedMotion ? BUNT.soft.long : 1;
  const s = (t - r.start) / long;
  if (s >= LENGTH || !(near(cat, h) <= BUNT.keep)) { r.start = -1; return; }
  draw(cat, r, s, reducedMotion);
}

// Start one, if this glance is the moment: greeting, the friend held near, its middle not yet passed and no bunt in it.
/** @param {THREE.Object3D} cat @param {BuntRecord} r @param {import('./headlife.js').HeadRecord} h @param {number} t */
function arm(cat, r, h, t) {
  const ud = cat.userData;
  if (!ud.greeting || r.held < BUNT.hold || t - h.tiltAt < TILT.other + TILT.easeSoft) return;
  const seed = ud.idleSeed ?? 0;
  const u = slotEvent(seed, SALTS.headGlance, GLANCE.every, GLANCE.p, /** @type {number[]} */ (GLANCE.dur), t);
  if (!(u >= BUNT.from && u <= BUNT.to)) return;
  const slot = slotIndex(seed, SALTS.headGlance, GLANCE.every, t);
  if (slot === r.slot) return;
  r.slot = slot;
  if (rnd(seed, SALTS.headBunt, slot) >= BUNT.p) return;
  r.start = t;
  r.side = h.yaw > 0 ? 1 : -1; // + turns her nose left
}

// The head s seconds into the bunt, over the pose.
/** @param {THREE.Object3D} cat @param {BuntRecord} r @param {number} s @param {boolean} reducedMotion */
function draw(cat, r, s, reducedMotion) {
  const outAt = BUNT.in + BUNT.press;
  const k = s < BUNT.in ? smooth(s / BUNT.in) : 1 - smooth((s - outAt) / BUNT.out);
  if (!(k > 0)) return; // its first frame is the pose's own
  const m = reducedMotion ? BUNT.soft : BUNT;
  const pushing = !reducedMotion && s > BUNT.in && s < outAt;
  const slide = m.slide * k + (pushing ? BUNT.push * Math.sin(2 * Math.PI * BUNT.rate * (s - BUNT.in)) : 0);
  const head = r.head, p = head.position, q = head.rotation, d = r.d;
  const x = p.x, y = p.y, z = p.z, rx = q.x, ry = q.y, rz = q.z;
  // rotation.x + lifts the nose; rotation.z - tips the top of the head to her right
  turnHeadInPlace(cat, head, -m.tip * k, 0, r.side * m.roll * k);
  p.z -= slide; // her nose is -z
  d[0] = p.x - x; d[1] = p.y - y; d[2] = p.z - z; d[3] = q.x - rx; d[4] = q.y - ry; d[5] = q.z - rz;
  cat.userData.drawnShift = r.shift;
  cat.userData.lidLift = -BUNT.lid * k;
}
