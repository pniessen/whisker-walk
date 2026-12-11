// THE LISTENING PAW (cat motion round 5, look only; docs/superpowers/specs/2026-12-10-cat-motion-round-5-design.md).
// While a job's notice cue holds her attention (headaim.js aimNotice: her head and ears have turned), now and then one
// forepaw eases up, its wrist bent, is held with a slight drift, and eases back. It writes the leg's height and swing after
// the pose, as askpet.js does, and tips the paw at the wrist. Which cues get it is seeded per cat. Her place, heading and
// scale are never touched; Hagrid (no folds) and a cat that is not the walk's own (no walkOf) get nothing.
import { rnd, seedOf } from './idlelife.js';
import { SALTS } from './salts.js';
import { placePaw } from './limbs.js';

export const LISTEN = Object.freeze({
  weight: 0.6, p: 0.6, wait: 0.2, down: 0.45, // the notice's weight to count; the share of cues; s before the paw stirs; s to set it down
  poses: Object.freeze(['follow', 'requestPet', 'perch']), still: 0.1, // m/s
  full: Object.freeze({ lift: 0.04, swing: 0.2, wrist: 0.55, up: 0.5, hold: 3, drift: 0.02 }), // m, rad, rad, s, s, rad
  calm: Object.freeze({ lift: 0.018, swing: 0.09, wrist: 0.25, up: 0.8, hold: 1.5, drift: 0 }), // reduced motion
});
const HZ = 0.6; // the held paw's drift
const NO_MOVE = Object.freeze({ x: 0, y: 0, z: 0 });
/** @param {number} x */
const smooth = (x) => { const u = x < 0 ? 0 : x > 1 ? 1 : x; return u * u * (3 - 2 * u); };

/** @typedef {{ n: number, heard: boolean, at: number, off: number, leg: number, up: number, hold: number, bent: import('three').Object3D | null, tip: number }} ListenRecord */

// How far up the paw is (0..1) at t: it starts to rise at `at` and starts down at `off`.
/** @param {ListenRecord} r @param {number} t */
export function listenEnvelope(r, t) {
  const rise = smooth((Math.min(t, r.off) - r.at) / r.up);
  return t > r.off ? rise * smooth(1 - (t - r.off) / LISTEN.down) : rise;
}

// The paw's tip put back as built. If the pose has since placed the paw itself (a new fold, a walking stride: limbs.js
// placePaw), its tip is no longer the one written here, and it is left alone.
/** @param {ListenRecord} r */
function straighten(r) {
  const leg = r.bent;
  if (leg?.userData.fold === 'stand' && leg.userData.paw.rotation.x === r.tip) placePaw(leg, /** @type {import('three').Vector3} */ (NO_MOVE), 0, false);
  r.bent = null;
}

/** @param {import('three').Object3D} cat @param {string} state @param {number} t @param {number} moveSpeed @param {boolean} reducedMotion */
export function listenPaw(cat, state, t, moveSpeed, reducedMotion) {
  const ud = cat.userData, legs = ud.parts?.legs;
  if (!ud.walkOf || ud.breed === 'hagrid' || !legs?.[0]?.userData.folds) return;
  const heard = ud.noticeAim?.w > LISTEN.weight;
  let r = /** @type {ListenRecord | undefined} */ (ud.listen);
  if (!r) {
    if (!heard) return;
    r = ud.listen = { n: 0, heard: false, at: Infinity, off: Infinity, leg: 0, up: 1, hold: 0, bent: null, tip: 0 };
  }
  const how = reducedMotion ? LISTEN.calm : LISTEN.full;
  const still = LISTEN.poses.includes(state) && !(moveSpeed > LISTEN.still);
  if (!still) { r.at = r.off = Infinity; r.heard = heard; if (r.bent) straighten(r); return; } // the pose and gait have her legs
  const rubbing = !!ud.flankRub?.on; // she leans on a friend, her feet planted (flankrub.js)
  if (heard && !r.heard && !rubbing && ud.wipedAt !== t && !(listenEnvelope(r, t) > 0)) { // a new cue, with the paw down (and not rubbing or wiping, pawwipe.js): does this one lift it?
    const seed = (ud.idleSeed ??= seedOf(cat)), n = ++r.n;
    r.at = r.off = Infinity;
    if (rnd(seed, SALTS.listenPaw, n * 2) < LISTEN.p) {
      const yaw = ud.noticeAim.yaw; // the paw on the side of the sound (+ is her left), else the seed's
      r.leg = Math.abs(yaw) > 0.15 ? (yaw > 0 ? 0 : 1) : +(rnd(seed, SALTS.listenPaw, n * 2 + 1) < 0.5);
      r.at = t + LISTEN.wait; r.up = how.up; r.hold = how.hold;
    }
  }
  r.heard = heard;
  if (r.at !== Infinity && (r.off === Infinity || t < r.off + LISTEN.down)) ud.listenAt = t; // the paw is spoken for
  if (r.at !== Infinity && r.off === Infinity) {
    if (!heard || rubbing) r.off = t;
    else if (t >= r.at + r.up + r.hold) r.off = r.at + r.up + r.hold;
  }
  const e = r.at === Infinity ? 0 : listenEnvelope(r, t);
  if (!(e > 0)) { if (r.bent) straighten(r); return; }
  const leg = legs[r.leg], other = legs[1 - r.leg];
  if (state === 'requestPet') { // the ask-to-be-petted reach (askpet.js) gives way, so the two never add up or lift both paws
    const y = Math.min(leg.position.y, other.position.y), x = Math.max(leg.rotation.x, other.rotation.x);
    for (const l of [leg, other]) { l.position.y += (y - l.position.y) * e; l.rotation.x += (x - l.rotation.x) * e; }
  }
  leg.position.y += how.lift * e;
  leg.rotation.x -= (how.swing + how.drift * Math.sin(2 * Math.PI * HZ * (t - r.at))) * e;
  if (leg.userData.fold === 'stand') {
    if (r.bent && r.bent !== leg) straighten(r);
    placePaw(leg, /** @type {import('three').Vector3} */ (NO_MOVE), -how.wrist * e, false);
    r.bent = leg;
    r.tip = leg.userData.paw.rotation.x;
  }
}
