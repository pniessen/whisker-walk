// CLIMBING A STAIR (cat stair climb, 2026-12-08; docs/superpowers/specs/2026-12-07-cat-gait-design.md). On a 'stair'
// crossing (the Lighthouse's flights; traversal.js STAIR_SPEED) she walks her own gait while the rail rises under her.
// Here a rising flight is drawn as a climb, laid over that gait AFTER the pose (traversallive.js late, the stair branch),
// as the landing's give is laid over the walk (cat/landgive.js): the fore paws reach on up the flight, the hind legs push
// off behind, the back arches into the slope and bobs less than on the flat, the head looks up the flight and the tail
// stays low. LOOK ONLY: no matrix of the cat's group, nothing a bump, a carried thing or a person reads (the head's place
// is left alone: only its tip), and the crossing's speed, rail and collision are not touched. A descent keeps the walk,
// only the head follows the slope down. Lazy (loaded on the first stair); allocates nothing.
//
// Under reduced motion the layer is a held pose: the reach and the push are their mean (they do not follow the stride) and
// the bob (which reduced motion already drops) is left as it is.
// State: cat.userData.stairClimb = { s, t } (the climb's share, -1 .. 1 by the grade, eased; the time of its last frame).
import { gaitBob, trotShare } from './gait.js';

export const CLIMB = Object.freeze({
  reach: 0.2, push: 0.14, // rad: the fore legs' extra swing forward, the hind legs' extra swing back (at the stride's end)
  bob: 0.55, // the share of the walk's bob that stays on a climb
  arch: 0.05, // rad: the back's extra nose-up
  head: 0.14, tail: 0.25, // rad: the head's tip up the flight (down it on a descent), the tail's drop
  from: 0.06, full: 0.24, // the grade (rad) where the climb starts and where it is whole
  ease: 8, gap: 0.25, // 1/s; s: a gap longer than this starts the climb afresh
});

/** @param {number} x @param {number} lo @param {number} hi */
const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);

// The climb's share for a rail pitch (rad, + going up): 0 on the level, 1 on a steep flight, negative down one.
/** @param {number} pitch */
export const climbShare = (pitch) => Math.sign(pitch) * clamp((Math.abs(pitch) - CLIMB.from) / (CLIMB.full - CLIMB.from), 0, 1);

// One frame of the climb on a stair crossing, after the pose. `pitch`: the rail's grade along her nose (rad, + up);
// `speed`: her speed on it (m/s).
/** @param {import('three').Object3D} cat @param {number} dt @param {number} t @param {boolean} reducedMotion @param {number} pitch @param {number} speed */
export function stairClimb(cat, dt, t, reducedMotion, pitch, speed) {
  const { body, head, tail, legs } = cat.userData.parts;
  if (!legs || legs.length < 4 || !cat.userData.base || cat.userData.breed === 'hagrid') return; // Hagrid's rig (and a bare group) is left alone
  const c = (cat.userData.stairClimb ??= { s: 0, t: NaN });
  const target = climbShare(pitch);
  c.s = t - c.t > 0 && t - c.t < CLIMB.gap ? c.s + (target - c.s) * (1 - Math.exp(-CLIMB.ease * dt)) : target;
  c.t = t;
  const up = c.s > 0 ? c.s : 0;
  if (!(c.s > 1e-4 || c.s < -1e-4)) return;
  for (let i = 0; i < 4; i++) {
    const leg = legs[i], amp = leg.userData.gaitAmp, sw = amp > 0 ? clamp(leg.rotation.x / amp, -1, 1) : 0; // the swing's share (stride.js has spent the phase)
    if (i < 2) leg.rotation.x += up * CLIMB.reach * (reducedMotion ? 0.5 : sw > 0 ? sw : 0); // the fore paw reaches as it comes forward
    else leg.rotation.x -= up * CLIMB.push * (reducedMotion ? 0.5 : sw < 0 ? -sw : 0); // the hind paw pushes off as it trails
  }
  const g = cat.userData.gaitClock;
  if (!reducedMotion && g) body.position.y -= (1 - CLIMB.bob) * up * gaitBob(g.ph, trotShare(speed));
  body.rotation.x += CLIMB.arch * up;
  head.rotation.x -= CLIMB.head * c.s;
  tail.rotation.x += CLIMB.tail * up;
}
