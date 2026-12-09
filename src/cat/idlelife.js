// THE IDLE LIFE (cat idle life, round 1, 2026-12-07): what a cat does while it
// stands or sits still. Look only. It runs at the end of animateCat, after
// every pose write, and moves only what nothing else reads for play:
//   * breathing: the chest and belly (parts.underside) swell and settle on the
//     cat's own slow rhythm, which drifts a little, so no two cats breathe in step;
//   * the slow blink: now and then, besides the lids' own (animator.js lids);
//   * the ears: each on its own timer, a quick flick or a swivel to listen;
//   * a glance: the pupils slide to one side and both ears turn that way;
//   * the tail: its curl slowly lifts and settles, and the tip twitches;
//   * a weight shift: the legs lean a hair, as if the cat moved its weight.
// Never the body's or the head's place, turn or scale (the player's bumping
// and the people's touch read those: playermove.js, people/reach.js).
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

export const IDLE = Object.freeze({
  still: 0.1,           // m/s: at or under this the cat is still (the lids' own idle test)
  clock: Object.freeze({ rate: [0.86, 1.14], start: 60 }), // each cat's own pace (x) and start (s)
  breath: Object.freeze({ rate: [1.5, 2.1], wobble: 1.1, wobbleEvery: 6.5, amp: 0.028 }), // rad/s; the chest's swell
  blink: Object.freeze({ every: 8.3, p: 0.4, dur: [1.1, 1.7], low: [0.35, 0.5] }),
  ear: Object.freeze({ every: 2.9, p: 0.5, flick: 0.45, flickAmp: 0.28, swivelDur: [0.9, 1.8], swivel: [0.3, 0.6] }),
  glance: Object.freeze({ every: 6.7, p: 0.55, dur: [1.4, 2.8], pupil: 0.011, ear: 0.35 }),
  tail: Object.freeze({ curlEvery: 5.3, curl: 0.32, rootLift: 0.1, twitchEvery: 3.7, p: 0.6, dur: [0.45, 0.8], twitch: 0.26 }),
  shift: Object.freeze({ every: 9.1, lean: 0.03 }),
  // The sleeper's dream (look only): a short run of front-paw twitches, an ear flick on its own side, a tail-tip flick and,
  // every ~20 s, a deeper breath (body.scale.y, a hair) that settles as a sigh. Eased in over the first `ease` seconds.
  dream: Object.freeze({
    ease: 1.5, paw: Object.freeze({ every: 14, p: 0.7, dur: [0.8, 1.4], amp: 0.2 }),
    ear: Object.freeze({ every: 9, p: 0.35, dur: [0.5, 0.8], amp: 0.22 }),
    tail: Object.freeze({ every: 11, p: 0.6, dur: [0.7, 1.1], amp: 0.2 }),
    sigh: Object.freeze({ every: 20, dur: [4, 5], amp: 0.018 }),
  }),
});
const SITS = new Set(['perch', 'requestPet']);
// the channels' salts (any distinct numbers)
const CH = { breath: 11, blink: 23, earL: 37, earR: 41, glance: 53, curl: 67, root: 71, twitch: 83, shift: 97, rate: 101, paw: 109, dEarL: 113, dEarR: 127, sigh: 131, dTail: 137 };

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
const rnd = (seed, ch, k) => hash(hash(seed, ch), k) / 4294967296;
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
function seedOf(cat) {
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
  ud.idleMoved = false;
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
  if (ud.idleMoved) putBack(ud, parts);
  if (state === 'nap') { if (!reducedMotion) dream(cat, ud, parts, t); return; }
  const standing = state === 'follow';
  if (!(standing || SITS.has(state)) || !(moveSpeed <= IDLE.still)) return;
  const w = smooth(1 - Math.max(0, moveSpeed) / IDLE.still); // eases in as the last step stops
  const seed = (ud.idleSeed ??= seedOf(cat));
  if (standing || !coated(parts.body)) breathe(parts, seed, t, w);
  slowBlink(parts.head.userData.eyes, seed, t, BLINK);
  if (reducedMotion) return;
  ud.idleMoved = true;
  const look = ud.headLife?.w > 0.01 ? 0 : glance(parts.head.userData.eyes, seed, t, w); // not while her head looks at something (headlife.js)
  ears(ud, parts, seed, t, w, look);
  tail(parts.tailPivots, seed, t, w, standing);
  if (standing) for (const leg of parts.legs) leg.rotation.z += IDLE.shift.lean * w * drift(seed, CH.shift, IDLE.shift.every, t);
}

// The sleeper's dream (the nap pose, animator.js): written after the pose, adds
// to the front legs' and ears' angles, the tail tip and the body's height-scale
// only; never the body's or the head's place or turn. A pure function of
// (seed, t); at t 0 and under reduced motion (the caller) nothing.
/** @param {THREE.Object3D} cat @param {Ud} ud @param {Ud} parts @param {number} t */
function dream(cat, ud, parts, t) {
  const D = IDLE.dream, seed = (ud.idleSeed ??= seedOf(cat));
  const w = smooth(Math.min(1, Math.max(0, t / D.ease)));
  if (!(w > 0)) return;
  ud.idleMoved = true;
  const u = slotEvent(seed, CH.paw, D.paw.every, D.paw.p, D.paw.dur, t);
  if (u >= 0) {
    const beats = 3 + Math.floor(EV[0] * 3), a = D.paw.amp * w * Math.sin(Math.PI * u);
    parts.legs[0].rotation.x += a * Math.sin(u * Math.PI * 2 * beats);
    parts.legs[1].rotation.x += a * lerp(EV[1], 0.4, 1) * Math.sin(u * Math.PI * 2 * beats + 1.3);
  }
  const b = ud.earBase;
  for (let i = 0; i < 2; i++) {
    const ear = i ? parts.earR : parts.earL, side = i ? 1 : -1;
    const e = slotEvent(seed, i ? CH.dEarR : CH.dEarL, D.ear.every, D.ear.p, D.ear.dur, t);
    ear.rotation.x = i ? b.xr : b.x;
    if (e < 0) continue;
    const out = D.ear.amp * w * Math.sin(Math.PI * 4 * e) ** 2 * Math.sin(Math.PI * e);
    ear.rotation.x -= 0.5 * out;
    ear.rotation.z += side * out;
  }
  const n = parts.tailPivots?.length;
  const f = n ? slotEvent(seed, CH.dTail, D.tail.every, D.tail.p, D.tail.dur, t) : -1;
  if (f >= 0) parts.tailPivots[n - 1].rotation.y += D.tail.amp * w * Math.sin(f * Math.PI * 4) * Math.sin(Math.PI * f) * (EV[0] < 0.5 ? -1 : 1);
  const s = slotEvent(seed, CH.sigh, D.sigh.every, 2, D.sigh.dur, t); // p 2: every slot holds one
  if (s >= 0) parts.body.scale.y += D.sigh.amp * w * Math.sin(Math.PI * s) ** 2;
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
/** @param {Ud} parts @param {number} seed @param {number} t @param {number} w */
function breathe(parts, seed, t, w) {
  const u = parts.underside;
  const c = u?.userData.chestCentre;
  if (!c || u.userData.aside || u.rotation.y) return;
  const B = IDLE.breath;
  const rate = lerp(rnd(seed, CH.breath, 1), B.rate[0], B.rate[1]);
  const phase = t * rate + B.wobble * drift(seed, CH.breath, B.wobbleEvery, t) + 6.283 * rnd(seed, CH.breath, 2);
  const k = B.amp * w * (0.5 + 0.5 * Math.sin(phase));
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
  const open = 1 - (1 - lerp(EV[0], B.low[0], B.low[1])) * plateau(u, 0.3);
  const e0 = set.eyes[0], b0 = e0.userData.lidScale;
  if (!b0 || e0.scale.y / b0.y <= open) return;
  const lid = Math.max(L.shut, open);
  for (const e of set.eyes) { const b = e.userData.lidScale; e.scale.y = b.y * lid; }
  for (const p of set.pupils) {
    const b = p.userData.lidScale;
    p.scale.set(b.x * (1 + (L.lineWide - 1) * (1 - open)), b.y * Math.max(L.line, lid), b.z);
  }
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
  const E = IDLE.ear, b = ud.earBase;
  for (let i = 0; i < 2; i++) {
    const ear = i ? parts.earR : parts.earL, side = i ? 1 : -1;
    let yaw = IDLE.glance.ear * look, out = 0;
    const u = slotEvent(seed, i ? CH.earR : CH.earL, E.every, E.p, E.swivelDur, t);
    if (u >= 0) {
      // a flick is over in the event's first third: two quick pulses
      if (EV[0] < E.flick) out = u < 1 / 3 ? E.flickAmp * Math.sin(Math.PI * 6 * u) ** 2 : 0;
      else yaw += -side * lerp(EV[1], E.swivel[0], E.swivel[1]) * plateau(u, 0.2);
    }
    ear.rotation.y = (i ? b.yr : b.y) + yaw * w;
    ear.rotation.x = (i ? b.xr : b.x) - 0.5 * out * w;
    ear.rotation.z += side * out * w;
  }
}

// The tail: the curl's lift drifts (the root a little, the outer links more),
// and now and then the last two links twitch side to side. Sitting, the tail
// lies round the cat: only the twitch, sideways along the ground.
/** @param {THREE.Object3D[]} pivots @param {number} seed @param {number} t @param {number} w @param {boolean} standing */
function tail(pivots, seed, t, w, standing) {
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
  const s = T.twitch * w * Math.sin(u * Math.PI * 2 * beats) * Math.sin(Math.PI * u) * (EV[1] < 0.5 ? -1 : 1);
  pivots[n - 1].rotation.y += s;
  if (n > 1) pivots[n - 2].rotation.y += 0.5 * s;
}

// Turn the idle life on for every cat animateCat poses (main.js, at start-up).
export const installIdleLife = () => setIdleLife(idleLife, idleClock);
