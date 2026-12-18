// CLIMBING A STAIR (cat stair climb, 2026-12-08; docs/superpowers/specs/2026-12-07-cat-gait-design.md). On a 'stair'
// crossing (the Lighthouse's flights; traversal.js STAIR_SPEED) she walks her own gait while the rail rises under her.
// Here a rising flight is drawn as a climb, laid over that gait AFTER the pose (traversallive.js late, the stair branch),
// as the landing's give is laid over the walk (cat/landgive.js): the fore paws reach on up the flight, the hind legs push
// off behind, the back arches into the slope and bobs less than on the flat, the head looks up the flight and the tail
// stays low. LOOK ONLY: no matrix of the cat's group, nothing a bump, a carried thing or a person reads (the head's place
// is left alone: only its tip), and the crossing's speed, rail and collision are not touched. A descent keeps the walk,
// only the head follows the slope down (below: stairDescend, the descent's own layer). Lazy (loaded on the first stair); allocates nothing.
//
// Under reduced motion the layer is a held pose: the reach and the push are their mean (they do not follow the stride) and
// the bob (which reduced motion already drops) is left as it is.
// State: cat.userData.stairClimb = { s, t, n, hop, deep } (the climb's share, -1 .. 1 by the grade, eased; the time of its last
// frame; the flight ends reached; the hop's start time or -1; the deepest descent share since the last ledge).
//
// GOING DOWN (cat stair descent, docs/superpowers/specs/2026-12-10-cat-motion-stair-descent-design.md): the fore paws brace
// out ahead, the haunches sink with the tail up (the landing's give on the hind legs), and now and then a small spring off the
// last step onto the ledge (y only, a seeded coin per flight end). Parts only, never the cat's group. Reduced motion: held
// brace, half haunches, no hop.
import { gaitBob, trotShare } from './gait.js';
import { giveLeg, giveLift } from './landgive.js';
import { rnd, seedOf } from './idlelife.js';
import { SALTS } from './salts.js';
import { oldCatOn } from '../oldcatflag.js';

export const CLIMB = Object.freeze({
  reach: 0.2, push: 0.14, // rad: the fore legs' extra swing forward, the hind legs' extra swing back (at the stride's end)
  bob: 0.55, // the share of the walk's bob that stays on a climb
  arch: 0.05, // rad: the back's extra nose-up
  head: 0.14, tail: 0.25, // rad: the head's tip up the flight (down it on a descent), the tail's drop
  from: 0.06, full: 0.24, // the grade (rad) where the climb starts and where it is whole
  ease: 8, gap: 0.25, // 1/s; s: a gap longer than this starts the climb afresh
});

// The descent. brace: the fore legs' extra rad forward (+ swing x the swing's forward share); bodyBrace, back, body: the
// back's nose-up (rad) and drop (m); tail: rad up, tailY m down; give: the hind legs' give (landgive.js); mine: a cat's
// strength is mine .. 1 x these (by her seed). hop: the spring off the last step (it starts as the share rises past `at`,
// having reached `deep`; `time` s; `lift` m in y; fore/hind/back rad; `coin` the chance, per flight end).
export const DESCENT = Object.freeze({
  brace: 0.24, swing: 0.08, bodyBrace: 0.03, back: 0.11, body: 0.016, tail: 0.45, tailY: 0.032, give: 0.7, mine: 0.7,
  hop: Object.freeze({ at: -0.3, deep: 0.6, time: 0.3, lift: 0.05, fore: 0.45, hind: 0.55, back: 0.12, coin: 0.4, minSpeed: 1.2 }),
});

/** @param {number} x @param {number} lo @param {number} hi */
const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);

// The climb's share for a rail pitch (rad, + going up): 0 on the level, 1 on a steep flight, negative down one.
/** @param {number} pitch */
export const climbShare = (pitch) => Math.sign(pitch) * clamp((Math.abs(pitch) - CLIMB.from) / (CLIMB.full - CLIMB.from), 0, 1);

// The descent's layer, after the climb's lines: `down` 0 .. 1 (the share), `held` under reduced motion.
/** @param {import('three').Object3D} cat @param {import('three').Object3D[]} legs @param {number} down @param {boolean} held */
function stairDescend(cat, legs, down, held) {
  const { body, tail } = cat.userData.parts, D = DESCENT;
  const mine = D.mine + (1 - D.mine) * rnd(cat.userData.idleSeed ??= seedOf(cat), SALTS.stairHop, 0x7fffd), h = down * mine * (held ? 0.5 : 1);
  for (let i = 0; i < 2; i++) {
    const leg = legs[i], amp = leg.userData.gaitAmp, sw = amp > 0 ? clamp(leg.rotation.x / amp, -1, 1) : 0;
    leg.rotation.x += down * (D.brace + D.swing * (held ? 0.5 : sw > 0 ? sw : 0)); // the fore paw lands further out and props her
  }
  for (let i = 2; i < 4; i++) { // the hips sink, the paws stay put
    const leg = legs[i], ud = leg.userData;
    if (!ud.stride || !ud.folds) continue;
    giveLeg(leg, true, D.give * h, Number.isFinite(ud.stride.w) ? ud.stride.w : 0);
    leg.position.y -= D.give * h * giveLift(leg, true);
  }
  body.rotation.x += D.bodyBrace * down + D.back * h;
  body.position.y -= D.body * h;
  tail.rotation.x -= D.tail * h;
  tail.position.y -= D.tailY * h;
}

// The spring off the last step: parts only, y only (and the legs' swing), `u` 0 .. 1 over the hop's time.
/** @param {import('three').Object3D} cat @param {import('three').Object3D[]} legs @param {number} u */
function stairHop(cat, legs, u) {
  const { body, head, tail } = cat.userData.parts, H = DESCENT.hop, k = Math.sin(Math.PI * u), r = k * (1 - u / 2);
  for (const o of [body, head, tail, ...legs]) o.position.y += H.lift * k;
  for (let i = 0; i < 4; i++) legs[i].rotation.x += i < 2 ? H.fore * r : -H.hind * r;
  body.rotation.x += H.back * k;
}

// One frame of the climb on a stair crossing, after the pose. `pitch`: the rail's grade along her nose (rad, + up);
// `speed`: her speed on it (m/s).
/** @param {import('three').Object3D} cat @param {number} dt @param {number} t @param {boolean} reducedMotion @param {number} pitch @param {number} speed */
export function stairClimb(cat, dt, t, reducedMotion, pitch, speed) {
  const { body, head, tail, legs } = cat.userData.parts;
  if (!legs || legs.length < 4 || !cat.userData.base || cat.userData.breed === 'hagrid') return; // Hagrid's rig (and a bare group) is left alone
  const c = (cat.userData.stairClimb ??= { s: 0, t: NaN, n: 0, hop: -1, deep: 0 });
  const target = climbShare(pitch), was = c.s, kept = t - c.t > 0 && t - c.t < CLIMB.gap;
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
  if (!reducedMotion && g) {
    const isElder = cat.userData.elder === true && oldCatOn();
    body.position.y -= (1 - CLIMB.bob) * up * gaitBob(g.ph, trotShare(speed, isElder), isElder);
  }
  body.rotation.x += CLIMB.arch * up;
  head.rotation.x -= CLIMB.head * c.s;
  tail.rotation.x += CLIMB.tail * up;
  const down = c.s < 0 ? -c.s : 0, H = DESCENT.hop;
  if (down > c.deep) c.deep = down;
  if (kept && was < H.at && c.s >= H.at) { // she has just left the slope: a spring, if this flight's coin says so
    if (c.deep >= H.deep && !reducedMotion && speed >= H.minSpeed && rnd(cat.userData.idleSeed ??= seedOf(cat), SALTS.stairHop, c.n++) < H.coin) c.hop = t;
    c.deep = 0;
  }
  if (down > 0) stairDescend(cat, legs, down, reducedMotion);
  if (c.hop >= 0) {
    const u = (t - c.hop) / H.time;
    if (u >= 1 || reducedMotion) c.hop = -1; else stairHop(cat, legs, u);
  }
}
