// THE IDLE LIFE (cat idle life, round 1, 2026-12-07): what a cat does while it
// stands or sits still. Look only. It runs at the end of animateCat, after
// every pose write, and moves only what nothing else reads for play:
//   * breathing: the chest and belly (parts.underside) swell and settle on the
//     cat's own slow rhythm, which drifts a little, so no two cats breathe in step;
//   * the slow blink: now and then, besides the lids' own (animator.js lids);
//   * the ears: each on its own timer, a quick flick or a swivel to listen;
//   * a glance: the pupils slide to one side and both ears turn that way;
//   * the tail: its curl slowly lifts and settles, and the tip twitches;
//   * a weight shift: the legs lean a hair, as if the cat moved its weight;
//   * a scratch (rare, sitting only; sitscratch.js): a hind paw up behind the ear, 4 to 6 strokes, 1.4 s in all;
//   * a lip-lick after a meal at a dish (liplick.js): a small tongue tip sweeps across the muzzle, one swallow;
//   * a sneeze (rare, 25 s apart at least): eyes squeezed, a quick head dip and shake with
//     the ears flat, a settle and a slow blink, about a second in all; then, standing, 6 in 10 wipe the nose (pawwipe.js);
//   * an air sniff (rare, her own cat only; airsniff.js): the chin up, the nose twitching, a slow look each way, 3.4 s.
// Never the body's place, turn or scale, nor the head's place or scale (the player's bumping
// and the people's touch read those: playermove.js, people/reach.js). The sneeze, its wipe, the scratch and
// the air sniff turn the head, about its own box's middle (turn.js).
//
// Installed once at start-up (main.js: installIdleLife, its own small chunk):
// until then, and in tests that pin a pose, animateCat is exactly as before.
//
// Irregular, never in sync, and deterministic: every timer is a pure function
// of (the cat's seed, a channel, t). Time is cut into slots of a channel's own
// length; a hash of (seed, channel, slot) says whether the slot holds an event,
// when in it and with what values. No Math.random, no clock, no state but the
// rest poses remembered on first use: two cats with one seed at one t pose
// alike, and a test can replay any frame. The seed is userData.idleSeed if a
// caller set one, else made once from the cat's own object id (so no two cats
// share one), the breed and userData.blinkSeed.
//
// Round 2: each cat also has its own time (idleClock: its own rate and start)
// for the animator's breathing, tail sway, ear twitch and lid rhythms, which
// every cat once did in step. t 0, the pose cats are measured in (model.js
// catDims), stays exactly 0.
//
// Reduced motion keeps the breathing and the slow blink only. Hagrid (no
// folds) and every other state (walking, sniffing, the fights, the water,
// the jump) get nothing and are put back exactly as the pose left them.

import * as THREE from 'three';
/** @typedef {THREE.Object3D['userData']} Ud */
import { BLINK, setIdleLife } from './animator.js';
import { turnHeadInPlace } from './turn.js';
import { SCRATCH, sitScratch } from './sitscratch.js';
import { airSniff, restNose } from './airsniff.js';
import { lick, lickNote, lickSwell } from './liplick.js';
import { WIPE, pawWipe } from './pawwipe.js';
import { SALTS as CH } from './salts.js'; // the channels' salts
import { oldCatOn } from '../oldcatflag.js';

export const IDLE = Object.freeze({
  still: 0.1,           // m/s: at or under this the cat is still (the lids' own idle test)
  clock: Object.freeze({ rate: [0.86, 1.14], start: 60 }), // each cat's own pace (x) and start (s)
  breath: Object.freeze({ rate: [1.5, 2.1], wobble: 1.1, wobbleEvery: 6.5, amp: 0.028 }), // rad/s; the chest's swell
  blink: Object.freeze({ every: 8.3, p: 0.4, dur: [1.1, 1.7], low: [0.35, 0.5] }),
  ear: Object.freeze({ every: 2.9, p: 0.5, flick: 0.45, flickAmp: 0.28, swivelDur: [0.9, 1.8], swivel: [0.3, 0.6] }),
  glance: Object.freeze({ every: 6.7, p: 0.55, dur: [1.4, 2.8], pupil: 0.011, ear: 0.35 }),
  tail: Object.freeze({ curlEvery: 5.3, curl: 0.32, rootLift: 0.1, twitchEvery: 3.7, p: 0.6, dur: [0.45, 0.8], twitch: 0.26 }),
  shift: Object.freeze({ every: 9.1, lean: 0.03 }),
  // a window of `win` s starts anywhere in each slot of `every` s, and the sneeze is the window's first `dur` s:
  // two are never nearer than every - (win - dur) = 25 s apart
  // the nap's ear swivel (round 3): an event of `dur` s once in `every` s; each ear's twitch lasts `twitch` s, the second starting `lag` s after the first
  napEar: Object.freeze({ every: 150, p: 0.8, dur: [0.7, 0.8], twitch: 0.4, lag: 0.35, total: 0.75, yaw: [0.35, 0.5], tip: 0.1, droop: 0.3, reduced: Object.freeze({ turn: 0.5, dur: 0.6 }) }),
  sneeze: Object.freeze({ every: 50, win: 26, p: 0.5, dur: 1, wind: 0.25, snap: 0.12, settle: 0.65, dip: 0.2, shake: 0.09, ears: 0.5 }),
  // the air sniff: it starts within the first `win` s of each slot of `every` s, so two are every - win = 126 s apart at least. up / upSit: the chin's lift standing / sitting (rad);
  // yaw: the look each way; nose: how far the nose swells in a twitch
  airSniff: Object.freeze({ every: 150, win: 24, dur: 3.4, p: 0.7, up: 0.45, upSit: 0.3, yaw: 0.12, nose: 0.35 }),
  // the yawn: a slow stretch of chin up, eyes shut, ears back, chest swell, then ease back with ear shake and blink
  yawn: Object.freeze({ every: 60, p: 0.5, dur: [2, 2], tip: 0.4, ear: 0.5, chest: 0.028 }),
});
const SITS = new Set(['perch', 'requestPet']);
// slotEvent's [shortest, longest] for the events of one fixed length, made once (not on every frame)
const SCRATCH_DUR = [SCRATCH.dur, SCRATCH.dur], SNEEZE_WIN = [IDLE.sneeze.win, IDLE.sneeze.win];
const SNIFF_SPAN = IDLE.airSniff.every - IDLE.airSniff.win, SNIFF_WIN = [SNIFF_SPAN, SNIFF_SPAN]; // so a start moves in the first win s of its slot, and two are SNIFF_SPAN apart at least

// a 32-bit integer hash of the integers (a, b)
/** @param {number} a @param {number} b */
function hash(a, b) {
  let x = Math.imul((a | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ (b | 0);
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return (x ^ (x >>> 16)) >>> 0;
}
// the k-th number (0..1) of a cat's stream on one channel
/** @param {number} seed @param {number} ch @param {number} k */
export const rnd = (seed, ch, k) => hash(hash(seed, ch), k) / 4294967296;
/** @param {number} r @param {number} lo @param {number} hi */
const lerp = (r, lo, hi) => lo + (hi - lo) * r;
/** @param {number} x */
const smooth = (x) => x * x * (3 - 2 * x);

// The event in t's slot on this channel: its progress 0..1, or -1 if none is
// on now. EV[0], EV[1] are the event's own two random values (0..1).
const EV = [0, 0];
/** @param {number} seed @param {number} ch @param {number} every @param {number} p @param {number[]} dur @param {number} t */
export function slotEvent(seed, ch, every, p, dur, t) {
  const x = t / every + rnd(seed, ch, 0x7ffff); // each cat's slots start at its own time
  const n = Math.floor(x);
  if (rnd(seed, ch, n * 5) >= p) return -1;
  const d = Math.min(every * 0.9, lerp(rnd(seed, ch, n * 5 + 1), dur[0], dur[1]));
  const start = (every - d) * rnd(seed, ch, n * 5 + 2);
  const u = ((x - n) * every - start) / d;
  if (!(u >= 0 && u < 1)) return -1;
  EV[0] = rnd(seed, ch, n * 5 + 3); EV[1] = rnd(seed, ch, n * 5 + 4);
  return u;
}
export const eventValues = () => EV;
// Which slot t is in on this channel (what slotEvent counts by).
/** @param {number} seed @param {number} ch @param {number} every @param {number} t */
export const slotIndex = (seed, ch, every, t) => Math.floor(t / every + rnd(seed, ch, 0x7ffff));
// A slow drift in -1..1: smooth steps between a random value per knot.
/** @param {number} seed @param {number} ch @param {number} every @param {number} t */
export function drift(seed, ch, every, t) {
  const x = t / every + rnd(seed, ch, 0x7fffe);
  const n = Math.floor(x);
  const a = rnd(seed, ch, n * 2 + 1) * 2 - 1, b = rnd(seed, ch, n * 2 + 3) * 2 - 1;
  return a + (b - a) * smooth(x - n);
}
// a flat-topped bump over 0..1: eases up over the first `edge`, holds, eases down
/** @param {number} u @param {number} edge */
const plateau = (u, edge) => (u < edge ? smooth(u / edge) : u > 1 - edge ? smooth((1 - u) / edge) : 1);

/** @param {THREE.Object3D} cat */
export function seedOf(cat) {
  const ud = cat.userData;
  let h = hash(cat.id, Math.round((ud.blinkSeed ?? 0) * 1e6));
  for (const ch of String(ud.breed ?? '')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h | 0;
}

/**
 * The cat's own time for the animator's resting rhythms: t at its own rate,
 * from its own start. Hagrid, and t 0, are left as they are.
 * @param {import('three').Object3D} cat
 * @param {number} t
 */
export function idleClock(cat, t) {
  const ud = cat.userData;
  if (t === 0 || ud.breed === 'hagrid') return t;
  const seed = (ud.idleSeed ??= seedOf(cat));
  const rate = (ud.idleRate ??= lerp(rnd(seed, CH.rate, 1), IDLE.clock.rate[0], IDLE.clock.rate[1]));
  const start = (ud.idleStart ??= IDLE.clock.start * rnd(seed, CH.rate, 2));
  return t * rate + start;
}

const _v = new THREE.Vector3();

// The rest poses this writes about, kept on first use: the ears' turn (the
// same record aimEars keeps, so a later notice turns from the true rest) and
// each pupil's place on its eye.
/** @param {Ud} ud @param {Ud} parts */
function rests(ud, parts) {
  const { earL, earR } = parts;
  ud.earBase ??= { x: earL.rotation.x, y: earL.rotation.y, xr: earR.rotation.x, yr: earR.rotation.y };
  const eyes = parts.head.userData.eyes;
  if (eyes) for (const p of eyes.pupils) p.userData.lookRest ??= p.position.clone();
}

// Put back what the last frame's idle life moved and the pose does not rewrite
// (the ears' x and y, the pupils' places).
/** @param {Ud} ud @param {Ud} parts */
function putBack(ud, parts) {
  const b = ud.earBase;
  parts.earL.rotation.x = b.x; parts.earL.rotation.y = b.y;
  parts.earR.rotation.x = b.xr; parts.earR.rotation.y = b.yr;
  const eyes = parts.head.userData.eyes;
  if (eyes) for (const p of eyes.pupils) p.position.copy(p.userData.lookRest);
  restNose(ud);
  ud.idleMoved = false;
}

// THE EAR SEAM: the ears have one writer. A head motion never writes the ears'
// x and y: it sets ud.earShare = { x, y } (one persistent record, zero when
// idle) and this puts the ears at earBase + share in every state, reduced
// motion and walking too; a zero share puts them back at earBase exactly.
/** @param {Ud} ud @param {Ud} parts */
function shareEars(ud, parts) {
  const s = ud.earShare, on = !!(s && (s.x || s.y));
  if (!on && !ud.earShared) return;
  const x = on ? s.x : 0, y = on ? s.y : 0, b = ud.earBase;
  parts.earL.rotation.x = b.x + x; parts.earL.rotation.y = b.y + y;
  parts.earR.rotation.x = b.xr + x; parts.earR.rotation.y = b.yr + y;
  ud.earShared = on;
}

/**
 * @param {import('three').Object3D} cat
 * @param {string} state
 * @param {number} t
 * @param {number} moveSpeed
 * @param {boolean} reducedMotion
 */
export function idleLife(cat, state, t, moveSpeed, reducedMotion) {
  const ud = cat.userData, parts = ud.parts;
  if (!parts?.earL || !parts.head || ud.breed === 'hagrid' || !parts.legs?.[0]?.userData.folds) return;
  rests(ud, parts);
  lickNote(cat, t, rollLick);
  if (ud.idleMoved) putBack(ud, parts);
  shareEars(ud, parts);
  if (state === 'nap') { napEars(ud, parts, ud.idleSeed ??= seedOf(cat), t, reducedMotion); elderLyingStretch(cat, ud, parts, ud.idleSeed ??= seedOf(cat), t, reducedMotion); return; }
  const standing = state === 'follow';
  if (!(standing || SITS.has(state)) || !(moveSpeed <= IDLE.still)) return;
  const w = smooth(1 - Math.max(0, moveSpeed) / IDLE.still); // eases in as the last step stops
  const seed = (ud.idleSeed ??= seedOf(cat));
  if (standing || !coated(parts.body)) breathe(parts, seed, t, w, lickSwell(ud, t));
  slowBlink(parts.head.userData.eyes, seed, t, BLINK);
  if (reducedMotion) return;
  ud.idleMoved = true;
  const look = ud.headLife?.w > 0.01 ? 0 : glance(parts.head.userData.eyes, seed, t, w); // not while her head looks at something (headlife.js)
  ears(ud, parts, seed, t, w, look);
  if (!ud.tailChase?.on) sneeze(cat, parts, seed, t, w, standing); // not while she chases her tail (its own head-look guard: nor while her head looks at something)
  yawn(cat, parts, seed, t, w); // not while her head looks at something (yawn checks this)
  if (!(ud.headLife?.w > 0.01) && lick(cat, parts.head, t, w)) { const set = parts.head.userData.eyes; if (set) lidsTo(set, ud.lipLick.open, BLINK); } // nor while her head looks at something
  sniffAir(cat, parts, seed, t, w, !standing); // it eases itself out when something comes up (airsniff.js)
  tail(parts.tailPivots, seed, t, w * (1 - (ud.tailTap?.w ?? 0)), standing, (1 - (ud.tailLife?.watch ?? 0)) * (1 - 0.7 * Math.min(1, ud.tailWrap?.p ?? 0))); // eased out for the ground tap (tailtap.js); the watching tip takes the twitch's place (watchtip.js); small over her paws (tailwrap.js)
  if (!standing && !(ud.headLife?.w > 0.01)) scratch(cat, seed, t, w); // nor while her head looks at something
  if (standing) for (const leg of parts.legs) leg.rotation.z += IDLE.shift.lean * w * drift(seed, CH.shift, IDLE.shift.every, t);
}

// The air sniff's slot. A sitting cat gives it up whole if a scratch falls anywhere in it (both turn the head): the
// scratch is longer than the gaps between the moments asked.
/** @param {THREE.Object3D} cat @param {Ud} parts @param {number} seed @param {number} t @param {number} w @param {boolean} sit */
function sniffAir(cat, parts, seed, t, w, sit) {
  if (!cat.userData.walkOf) return; // her own cat only
  const A = IDLE.airSniff;
  let u = slotEvent(seed, CH.airSniff, A.every, A.p, SNIFF_WIN, t);
  const side = EV[0] < 0.5 ? -1 : 1, q = u * SNIFF_SPAN; // seconds into it (the span's first dur seconds hold it)
  if (q >= A.dur) u = -1;
  if (u >= 0 && sit) for (let at = 0; at <= 3; at++) {
    if (slotEvent(seed, CH.scratch, SCRATCH.every, SCRATCH.p, SCRATCH_DUR, t - q + at * A.dur / 3) >= 0) u = -1;
  }
  airSniff(cat, parts, u < 0 ? -1 : q, side, t, w, sit, A);
}

/** @param {THREE.Object3D} cat @param {number} n */
const rollLick = (cat, n) => rnd(cat.userData.idleSeed ??= seedOf(cat), CH.lick, n); // the lip-lick's coin for her n-th meal

// THE NAP'S EAR SWIVEL: now and then a sleeping cat's one ear turns out and tips back (0.4 s), then the other follows
// (it starts 0.05 s before the first ends), then both are back. Only the ears: the closed eyes, breathing and body are the pose's.
/** @param {Ud} ud @param {Ud} parts @param {number} seed @param {number} t @param {boolean} reduced */
function napEars(ud, parts, seed, t, reduced) {
  const N = IDLE.napEar, R = reduced ? N.reduced : { turn: 1, dur: N.total };
  const u = slotEvent(seed, CH.napEar, N.every, N.p, N.dur, t);
  if (u < 0) return;
  const q = u * N.total * N.total / R.dur; // seconds on the full-length clock (reduced motion plays it in R.dur)
  const first = EV[0] < 0.5 ? 0 : 1, amount = lerp(EV[1], N.yaw[0], N.yaw[1]) * R.turn;
  const b = ud.earBase, sx = ud.earShare?.x ?? 0, sy = ud.earShare?.y ?? 0;
  for (let i = 0; i < 2; i++) {
    const x = (q - (i === first ? 0 : N.lag)) / N.twitch;
    if (!(x > 0 && x < 1)) continue;
    const k = Math.sin(Math.PI * x), ear = i ? parts.earR : parts.earL, side = i ? 1 : -1;
    ear.rotation.y = (i ? b.yr : b.y) + sy - side * amount * k;
    ear.rotation.x = (i ? b.xr : b.x) + sx - N.tip * R.turn * k;
    ear.rotation.z *= 1 - N.droop * R.turn * k;
    ud.idleMoved = true;
  }
}

// THE ELDER'S LYING STRETCH: now and then while a napping elder is fully settled,
// both forepaws slide slowly forward and the chin lifts, then everything goes back (3.5 s).
// Eyes stay shut, the head tips in place only, the body never moves.
/** @param {import('three').Object3D} cat @param {Ud} ud @param {Ud} parts @param {number} seed @param {number} t @param {boolean} reduced */
function elderLyingStretch(cat, ud, parts, seed, t, reduced) {
  if (!ud.elder || !oldCatOn()) return; // ?oldcat=1 only (oldcatflag.js)
  const rec = ud.napRec;
  if (!rec || rec.p < 1) return; // only when fully settled
  if (reduced) return; // reduced motion: no lying stretch
  const u = slotEvent(seed, CH.elderStretch, 24, 0.7, [3.5, 3.5], t);
  if (u < 0) return;
  // 0 to 1.4 s: reach out; 1.4 to 2.3 s: hold; 2.3 to 3.5 s: return
  const dur = 3.5;
  const reach = 1.4, hold = 2.3;
  const q = u * dur; // seconds into the stretch
  let paw = 0, chin = 0;
  if (q < reach) {
    const k = smooth(q / reach);
    paw = 0.09 * k; // 9 cm = 0.09 m
    chin = 0.28 * k; // 0.28 rad
  } else if (q < hold) {
    paw = 0.09;
    chin = 0.28;
  } else {
    const k = smooth((dur - q) / (dur - hold));
    paw = 0.09 * k;
    chin = 0.28 * k;
  }
  if (paw !== 0 || chin !== 0) {
    // Move forepaws forward and swing them
    for (const leg of [parts.legs[0], parts.legs[1]]) {
      leg.position.z += paw;
      const swing = 0.2 * (paw / 0.09);
      leg.rotation.x += swing;
    }
    // Tip the head in place, so its midpoint doesn't move
    if (chin !== 0) turnHeadInPlace(cat, parts.head, chin, 0, 0);
    ud.idleMoved = true;
  }
}

/** @param {THREE.Object3D} cat @param {number} seed @param {number} t @param {number} w */
function scratch(cat, seed, t, w) {
  const u = slotEvent(seed, CH.scratch, SCRATCH.every, SCRATCH.p, SCRATCH_DUR, t);
  if (u >= 0) sitScratch(cat, u, EV[0], EV[1], w);
}

// Wearing a coat (a draped piece that is not a cape's cloth: model.js). The
// sitting chest lies close under it and would show through as it swelled.
function coated(/** @type {THREE.Object3D} */ body) {
  for (let i = 0; i < body.children.length; i++) {
    const ud = body.children[i].userData;
    if (ud.drape && !ud.capeGeo) return true;
  }
  return false;
}

// The chest and belly swell (x, y) about the chest's centre, as the animator
// scales it (keepChestUnderHead): position = c − K·c, so a scale change k moves
// it by −c·k. Standing and sitting (the sit's drop is a plain move, which
// this adds to), and only while the underside is not moved aside or turned.
/** @param {Ud} parts @param {number} seed @param {number} t @param {number} w @param {number} swallow the lip-lick's extra swell */
function breathe(parts, seed, t, w, swallow) {
  const u = parts.underside;
  const c = u?.userData.chestCentre;
  if (!c || u.userData.aside || u.rotation.y) return;
  const B = IDLE.breath;
  const rate = lerp(rnd(seed, CH.breath, 1), B.rate[0], B.rate[1]);
  const phase = t * rate + B.wobble * drift(seed, CH.breath, B.wobbleEvery, t) + 6.283 * rnd(seed, CH.breath, 2);
  const k = B.amp * w * (0.5 + 0.5 * Math.sin(phase)) + swallow * w;
  const kx = u.scale.x * k, ky = u.scale.y * k;
  u.scale.x += kx; u.scale.y += ky;
  u.position.x -= c[0] * kx; u.position.y -= c[1] * ky;
}

// The idle slow blink: closes the lids further than the lids' own pass left
// them, never opens them. The same writes as animator.js lids (about the
// scales it remembered, userData.lidScale) with the pupil at its rest width.
/** @param {Ud} set @param {number} seed @param {number} t @param {typeof BLINK} L */
function slowBlink(set, seed, t, L) {
  if (!set) return;
  const B = IDLE.blink;
  const u = slotEvent(seed, CH.blink, B.every, B.p, B.dur, t);
  if (u < 0) return;
  lidsTo(set, 1 - (1 - lerp(EV[0], B.low[0], B.low[1])) * plateau(u, 0.3), L);
}

// Close the lids to `open` (1 open .. 0 shut) if they are not shut further already.
/** @param {Ud} set @param {number} open @param {typeof BLINK} L */
function lidsTo(set, open, L) {
  const e0 = set.eyes[0], b0 = e0.userData.lidScale;
  if (!b0 || e0.scale.y / b0.y <= open) return;
  const lid = Math.max(L.shut, open);
  for (const e of set.eyes) { const b = e.userData.lidScale; e.scale.y = b.y * lid; }
  for (const p of set.pupils) {
    const b = p.userData.lidScale;
    p.scale.set(b.x * (1 + (L.lineWide - 1) * (1 - open)), b.y * Math.max(L.line, lid), b.z);
  }
}

// Is the sneeze, or the paw wipe that may follow it, on at t? (the cold paw keeps off the leg then: coldlife.js)
/** @param {number} seed @param {number} t */
export function sneezing(seed, t) {
  const S = IDLE.sneeze, u = slotEvent(seed, CH.sneeze, S.every, S.p, SNEEZE_WIN, t);
  return u >= 0 && u * S.win < S.dur + WIPE.dur;
}

// The sneeze, in one second: the head lifts a hair and the eyes squeeze shut
// (0.25 s), a fast snap (0.12 s) dips the head forward and shakes it, the ears
// flat, then it settles and the eyes open in a slow blink. The head turns about
// its box's middle, so it stays where it was on the ground. Standing, the paw
// wipe may follow (pawwipe.js), only on from a sneeze that was really drawn
// (userData.sneezed: when either was last drawn). Never while her head looks at
// something; a look that begins during the wipe eases the paw down.
/** @param {THREE.Object3D} cat @param {Ud} parts @param {number} seed @param {number} t @param {number} w @param {boolean} standing */
function sneeze(cat, parts, seed, t, w, standing) {
  const S = IDLE.sneeze;
  const u = slotEvent(seed, CH.sneeze, S.every, S.p, SNEEZE_WIN, t);
  const q = u * S.win; // seconds into the sneeze (the window's first second holds it)
  if (u < 0) return;
  const ud = cat.userData, looking = ud.headLife?.w ?? 0;
  if (q >= S.dur) {
    if (!standing || ud.rideDo || ud.flankRub?.on || !(t >= ud.sneezed && t - ud.sneezed <= 0.25) || looking >= 1) return; // (nor while she rubs a friend: flankrub.js)
    if (t >= ud.listenAt && t - ud.listenAt <= 0.25) { ud.sneezed = -Infinity; return; } // a paw lifted to listen (listenpaw.js): no wipe this time
    ud.sneezed = t;
    if (pawWipe(cat, q - S.dur, EV[1], w * (1 - Math.max(0, looking)))) ud.wipedAt = t; // her fore paw is taken
    return;
  }
  if (looking > 0.01) return;
  ud.sneezed = standing ? t : -Infinity; // a sneeze sat through gets no wipe
  const side = EV[0] < 0.5 ? -1 : 1;
  const sn = (q - S.wind) / S.snap, st = (q - S.wind - S.snap) / (S.settle - S.wind - S.snap);
  let dip = 0, shake = 0, squeeze = 0.9, flat = 0;
  if (q < S.wind) { const k = smooth(q / S.wind); dip = -0.25 * k; squeeze *= k; flat = 0.3 * k; } // anticipation
  else if (q < S.wind + S.snap) { const k = smooth(sn); dip = -0.25 + 1.25 * k; shake = Math.sin(Math.PI * 2 * sn) * (1 - 0.3 * sn); flat = 0.3 + 0.7 * k; } // the snap
  else if (q < S.settle) { const k = smooth(st); dip = 1 - k; shake = 0.35 * Math.sin(Math.PI * 4 * st) * (1 - st); flat = 1 - k; } // the settle
  else squeeze *= 1 - smooth((q - S.settle) / (S.dur - S.settle)); // the slow blink open
  if (dip || shake) turnHeadInPlace(cat, parts.head, S.dip * dip * w, S.shake * shake * side * w, 0);
  if (flat) {
    parts.earL.rotation.x += S.ears * flat * w;
    parts.earR.rotation.x += S.ears * flat * w;
  }
  const set = parts.head.userData.eyes;
  if (set && squeeze) lidsTo(set, 1 - squeeze * w, BLINK);
}

// THE YAWN: a rare idle motion where a still cat tips her head back and yawns
// (chin up, eyes squeezed, ears back, chest swell, ear shake, blink). Never
// while her head looks at something; a look that begins during drops it at once.
/** @param {THREE.Object3D} cat @param {Ud} parts @param {number} seed @param {number} t @param {number} w */
function yawn(cat, parts, seed, t, w) {
  const Y = IDLE.yawn;
  const u = slotEvent(seed, CH.yawn, Y.every, Y.p, Y.dur, t);
  if (u < 0) return;
  const ud = cat.userData, looking = ud.headLife?.w ?? 0;
  if (looking > 0.01) return;
  const q = u * Y.dur[0]; // seconds into the yawn (0..2)
  let pitch = 0, squeeze = 0, earBack = 0, earShake = 0, chest = 0;
  // 0 - 0.6 s: head eases back, ears begin to go back
  if (q < 0.6) {
    const k = smooth(q / 0.6);
    pitch = Y.tip * k;
    earBack = Y.ear * k;
  }
  // 0.6 - 1.0 s: held with chest swell
  else if (q < 1.0) {
    pitch = Y.tip;
    earBack = Y.ear;
  }
  // 1.0 - 1.4 s: head comes forward
  else if (q < 1.4) {
    const k = smooth((1.4 - q) / 0.4);
    pitch = Y.tip * k;
    earBack = Y.ear * k;
  }
  // after 1.4 s: at rest
  else {
    pitch = 0;
    earBack = 0;
  }
  // 0.1 - 0.5 s: eyes squeeze shut, 0.5 - 1.2 s: stay shut, 1.2 - 1.7 s: eyes open
  if (q >= 0.1 && q < 0.5) squeeze = smooth((q - 0.1) / 0.4); // squeeze from 0 to 1
  else if (q >= 0.5 && q < 1.2) squeeze = 1; // stay fully squeezed
  else if (q >= 1.2 && q < 1.7) squeeze = 1 - smooth((q - 1.2) / 0.5); // unsqueeze from 1 to 0
  // 1.35 - 2.0 s: ear shake
  if (q >= 1.35 && q < 2.0) {
    earShake = Math.sin(Math.PI * 8 * (q - 1.35)) * smooth((2.0 - q) / 0.65);
  }
  // 0.6 - 1.0 s: chest swell
  if (q >= 0.6 && q < 1.0) chest = Y.chest * smooth((q - 0.6) / 0.4);
  // Apply head pitch (capped at 0.25 rad when hat is worn)
  const hatOn = parts.head.userData.hatRoot ? 1 : 0;
  const maxPitch = 0.25 * hatOn + Y.tip * (1 - hatOn);
  if (pitch) turnHeadInPlace(cat, parts.head, Math.min(pitch, maxPitch) * w, 0, 0);
  // Apply ear positions: set x to shift back, add shake to z
  const b = ud.earBase, sx = ud.earShare?.x ?? 0, sy = ud.earShare?.y ?? 0;
  parts.earL.rotation.x = b.x + sx - earBack * w;
  parts.earL.rotation.z += earShake * w;
  parts.earR.rotation.x = b.xr + sx - earBack * w;
  parts.earR.rotation.z += earShake * w;
  // Apply eye lids
  const set = parts.head.userData.eyes;
  if (set) lidsTo(set, 1 - squeeze * w, BLINK);
  // Apply chest swell
  if (chest) {
    const ub = parts.underside;
    const c = ub?.userData.chestCentre;
    if (c) {
      const k = ub.scale.x * chest;
      ub.scale.x += k;
      ub.scale.y += k;
      ub.position.x -= c[0] * k;
      ub.position.y -= c[1] * k;
    }
  }
  ud.idleMoved = true;
}

// The glance: the pupils slide along their eyes toward one side (the
// catchlights stay, as a reflection does). Returns the look's side × weight
// (−1 the cat's left .. 1 its right), which the ears follow.
/** @param {Ud} set @param {number} seed @param {number} t @param {number} w */
function glance(set, seed, t, w) {
  const G = IDLE.glance;
  const u = slotEvent(seed, CH.glance, G.every, G.p, G.dur, t);
  if (u < 0) return 0;
  const side = (EV[0] < 0.5 ? -1 : 1) * lerp(EV[1], 0.6, 1);
  const look = side * plateau(u, 0.12) * w;
  if (set) for (const p of set.pupils) {
    _v.set(G.pupil * look, 0, 0).applyQuaternion(p.quaternion);
    p.position.add(_v);
  }
  return look;
}

// Each ear on its own timer: a flick (a quick double twitch outward) or a
// swivel (the opening turned out, held, turned back). A glance turns both
// toward its side as well.
/** @param {Ud} ud @param {Ud} parts @param {number} seed @param {number} t @param {number} w @param {number} look */
function ears(ud, parts, seed, t, w, look) {
  const E = IDLE.ear, b = ud.earBase, sx = ud.earShare?.x ?? 0, sy = ud.earShare?.y ?? 0;
  for (let i = 0; i < 2; i++) {
    const ear = i ? parts.earR : parts.earL, side = i ? 1 : -1;
    let yaw = IDLE.glance.ear * look, out = 0;
    const u = slotEvent(seed, i ? CH.earR : CH.earL, E.every, E.p, E.swivelDur, t);
    if (u >= 0) {
      // a flick is over in the event's first third: two quick pulses
      if (EV[0] < E.flick) out = u < 1 / 3 ? E.flickAmp * Math.sin(Math.PI * 6 * u) ** 2 : 0;
      else yaw += -side * lerp(EV[1], E.swivel[0], E.swivel[1]) * plateau(u, 0.2);
    }
    ear.rotation.y = (i ? b.yr : b.y) + sy + yaw * w;
    ear.rotation.x = (i ? b.xr : b.x) + sx - 0.5 * out * w;
    ear.rotation.z += side * out * w;
  }
}

// The tail: the curl's lift drifts (the root a little, the outer links more),
// and now and then the last two links twitch side to side. Sitting, the tail
// lies round the cat: only the twitch, sideways along the ground.
/** @param {THREE.Object3D[]} pivots @param {number} seed @param {number} t @param {number} w @param {boolean} standing @param {number} flick the twitch's share */
function tail(pivots, seed, t, w, standing, flick) {
  if (!pivots?.length) return;
  const T = IDLE.tail, n = pivots.length;
  if (standing) {
    const curl = T.curl * w * drift(seed, CH.curl, T.curlEvery, t);
    pivots[0].rotation.x -= T.rootLift * w * drift(seed, CH.root, T.curlEvery * 1.7, t);
    for (let i = 2; i < n; i++) pivots[i].rotation.x -= curl * (i - 1) / (n - 2);
  }
  const u = slotEvent(seed, CH.twitch, T.twitchEvery, T.p, T.dur, t);
  if (u < 0) return;
  const beats = 2 + Math.floor(EV[0] * 2);
  const s = flick * T.twitch * w * Math.sin(u * Math.PI * 2 * beats) * Math.sin(Math.PI * u) * (EV[1] < 0.5 ? -1 : 1);
  pivots[n - 1].rotation.y += s;
  if (n > 1) pivots[n - 2].rotation.y += 0.5 * s;
}

// Turn the idle life on for every cat animateCat poses (main.js, at start-up).
export const installIdleLife = () => setIdleLife(idleLife, idleClock);
