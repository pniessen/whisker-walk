// THE WATCHING TAIL TIP (cat motion, round 6; look only). While her glance stays on a critter or a bird
// (cat/headlife.js says so: userData.watching), the last two tail links swing slowly from side to side and the rest of
// the tail lies as it was. 7 glances in 10 get it, decided once per glance slot (seeded; nothing is random). The idle
// life's own twitch of the same two links fades out as this fades in (cat/idlelife.js reads the record's `watch`).
// Standing, it adds to the links' rotation.y (on the tail's mood, cat/taillife.js); sitting, the tail lies flat, so each
// of the two turns about the upright instead, or the tip would dip into the ground. Off with reduced motion.
// Allocates nothing. Its salts: watchTip (the glance's roll) and watchTipDrift (the size's drift) in cat/salts.js.
import * as THREE from 'three';
import { rnd, drift } from './idlelife.js';
import { SALTS } from './salts.js';

export const WATCH = Object.freeze({
  amp: 0.42, // rad each side at the tip link, at the most
  share: 0.45, // of that, the link before the tip
  lag: 0.5, // rad of phase by which it trails
  freq: 0.9, // Hz
  vary: Object.freeze({ size: 0.25, freq: 0.1 }), // size x (0.75 .. 1), beat x (0.9 .. 1.1)
  in: 0.35, out: 0.45, // s
  p: 0.7, // of the glances
});
const TAU = 2 * Math.PI;

/**
 * @typedef {{ kind: 'bird' | 'critter', held: number, slot: number }} Watching what she is watching (userData.watching, null when nothing): the kind, the seconds the look has been held, and the glance's slot
 * @typedef {{ p: number, watch: number, slot: number, at: number, play: boolean, side: number, freq: number }} Tip the part of the tail's record this keeps: `watch` is the swing's weight 0..1
 */

/** The swing's weight, one frame on. @param {Tip} r @param {Watching | null | undefined} w @param {number} seed @param {number} t @param {number} dt */
export function watchStep(r, w, seed, t, dt) {
  if (w && w.slot !== r.slot) { // latched: a look lost and found again in the same slot is the same one
    const v = rnd(seed, SALTS.watchTip, w.slot * 2);
    r.slot = w.slot;
    r.at = t;
    r.play = v < WATCH.p;
    r.side = v < WATCH.p / 2 ? -1 : 1;
    r.freq = WATCH.freq * (1 + WATCH.vary.freq * (2 * rnd(seed, SALTS.watchTip, w.slot * 2 + 1) - 1));
  }
  r.p = w && r.play ? Math.min(1, r.p + dt / WATCH.in) : Math.max(0, r.p - dt / WATCH.out);
  r.watch = r.p * r.p * (3 - 2 * r.p);
}

/** Drop it at once (she walked off, a new pose, a clock jump: the tail's blend covers the change). @param {Tip} r */
export function watchStop(r) { r.p = 0; r.watch = 0; }

// the two links' swing now, and the most each can be: [the one before the tip, the tip]
const S = [0, 0], M = [0, 0];
/** @param {Tip} r @param {number} seed @param {number} t */
function swing(r, seed, t) {
  const phase = TAU * r.freq * (t - r.at);
  const size = r.watch * r.side * WATCH.amp * (1 - WATCH.vary.size * (0.5 - 0.5 * drift(seed, SALTS.watchTipDrift,7.3, t)));
  S[0] = size * WATCH.share * Math.sin(phase - WATCH.lag);
  S[1] = size * Math.sin(phase);
  M[0] = Math.abs(size) * WATCH.share;
  M[1] = Math.abs(size);
}

/** Standing: add the swing to the last two links' turns. @param {Tip} r @param {Float64Array} v @param {number} tip where the tip link's turn is in v @param {number} seed @param {number} t */
export function watchTip(r, v, tip, seed, t) {
  if (!(r.watch > 0)) return;
  swing(r, seed, t);
  v[tip - 1] += S[0];
  v[tip] += S[1];
}

const _q = new THREE.Quaternion(), _inv = new THREE.Quaternion(), _turn = new THREE.Quaternion(), _up = new THREE.Vector3();
/** Sitting: swing the last two links flat over the ground, after the tail is written. Outward only, as the swish is: the tail lies against her, and the other way is into her side. @param {Tip} r @param {THREE.Object3D} tail @param {THREE.Object3D[]} pivots @param {number} seed @param {number} t @param {number} w */
export function watchLay(r, tail, pivots, seed, t, w) {
  if (!(r.watch > 0)) return;
  swing(r, seed, t);
  _q.copy(tail.quaternion);
  for (let i = 0; i < pivots.length; i++) {
    const p = pivots[i], k = i - (pivots.length - 2);
    if (k >= 0) p.quaternion.premultiply(_turn.setFromAxisAngle(_up.set(0, 1, 0).applyQuaternion(_inv.copy(_q).invert()), (S[k] + M[k]) * 0.5 * w));
    _q.multiply(p.quaternion);
  }
}
