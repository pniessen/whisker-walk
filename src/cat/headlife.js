// THE HEAD'S LIFE (tail and head life, round 1, 2026-12-08). Look only.
//
// The head stays steady as she walks without anything here: the pose holds it still while the back bobs under it
// (cat/gait.js; test/catgait.test.js). What this adds is the glance. Standing or sitting idle, HER OWN cat now and
// then turns her head to something near (another cat, a person, a critter that is moving), holds it a moment and
// looks back, now and then with a curious tilt of the head (cat/headtilt.js). Never while anything is going on (busy below), never over a job's or a stallholder's own look
// (cat/headaim.js). The head turns about the middle of its own box (cat/turn.js turnHeadInPlace), so it stays where it was on the ground. Standing and looking at a cat or a
// person, her tail goes up in greeting (cat/taillife.js reads userData.greeting). WALKING toward one, it goes up too
// (approach below writes userData.approach: the friend's distance, else 0).
//
// A flying thing clearly over her head tips it right back instead (cat/lookup.js: its own reach, clamp and eases).
//
// Her own cat is the one the walk marks (game/avatar.js: userData.walkOf answers the walk session). When she glances
// is the idle life's seeded slots; whom, the nearest thing in front. One record per cat; no per-frame allocation.

import * as THREE from 'three';
import { turnHeadInPlace } from './turn.js';
import { slotEvent, slotIndex, drift, rnd, seedOf } from './idlelife.js';
import { armTilt, tiltRoll } from './headtilt.js';
import { SALTS } from './salts.js';
import { aimEars } from './earaim.js';
import { DOUBLE, phase, surprise, newStartle, doubles } from './doubletake.js';
import { LOOKUP, overhead, flies, lookEars, lookMax } from './lookup.js';

export const GLANCE = Object.freeze({
  every: 5.5, p: 0.65, dur: Object.freeze([1.7, 2.8]),
  still: 0.9, // s standing still before the first look
  watch: 0.25, // s a critter is watched to see that it moves
  moved: 0.01, // m it must have moved in that time
  range: 4.5, // m on the ground
  behind: 1.9, // rad off her nose: further round than this she does not look
  maxYaw: 0.75, maxUp: 0.3, maxDown: 0.2,
  in: 0.16, out: 0.2, quit: 0.07, // the ease's time constants: turning, turning back, and when something comes up
  double: DOUBLE, // the startled double-take (cat/doubletake.js): look, glance away, snap back
  soft: 0.6, // reduced motion: the turn's share, and the eases that much slower
});

// The tail-up approach (cat motion round 7). A friend ahead and getting nearer is noticed; the choice to greet them
// tail up is a seeded coin made once per approach and held to its end.
export const APPROACH = Object.freeze({
  every: 0.25, // s between looks for a friend
  near: 1.2, far: 4.5, // m: where one is noticed
  keep: 0.2, // m beyond far before one already noticed is let go
  cone: 0.5, // rad off her nose
  beside: 1, // m: nearer than this a friend is only let go once behind her
  close: 0.05, // m nearer since the last look
  recede: 0.5, // m back from the nearest it got: the friend has gone
  // m/s: above every cat's walk (catstats/effects.js paceFor), below the zoomies. The design said 1.6, a stray's pace,
  // which her own cat is over at every full step.
  maxSpeed: 4.8,
  p: 0.7, // the share of approaches made tail up
  linger: 2, // s the tail stays up after she stops: the standing greeting needs about a second to begin
  again: 2, // s: the same friend found again this soon is the same approach
});

const IDLE_STATES = new Set(['follow', 'perch', 'requestPet']);
const BIRDS = new Set(['bird', 'seagull', 'butterfly', 'firefly', 'squirrel']); // what a cat chatters at (round 6)
const TAU = 2 * Math.PI;
const wrap = (/** @type {number} */ a) => a - TAU * Math.round(a / TAU);
const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => (v < lo ? lo : v > hi ? hi : v);

/**
 * @typedef {{ position: THREE.Vector3, visible?: boolean, userData: THREE.Object3D['userData'] }} Seen
 * What the glance reads of the walk session (game/session.js).
 * @typedef {{ group?: Seen }} Held
 * @typedef {{ started?: boolean, fight?: unknown, chasing?: unknown, freezeTime?: number, rest?: unknown, lookAt?: unknown, notice?: unknown, glimpseHold?: boolean, autoTrot?: unknown, leaping?: boolean,
 *   pounceTime?: number, climbT?: number, landTime?: number, sniffTime?: number, boxTime?: number, traversal?: { busy?: boolean }, perched?: { ride?: unknown, swim?: unknown } | null,
 *   crossing?: unknown, clanFight?: { uiShowing?: unknown }, findCard?: unknown, trial?: { busy?: boolean } | null, cameraMode?: boolean, storyCard?: { isOpen?(): boolean } | null,
 *   job?: { active?: boolean, done?: boolean, over?: boolean } | null, critters?: { list?: (Held & { type?: string, hidden?: boolean, scratch?: unknown })[] },
 *   remotes?: { list?: Held[] }, clanCats?: { list?: Held[] }, strayCats?: { strays?: Held[] }, denCats?: { list?: Held[] }, farm?: { groups?: Seen[] } }} Walk
 * @typedef {import('./watchtip.js').Watching} Watching
 * @typedef {{ t: number, still: number, w: number, yaw: number, up: number, on: boolean, armed: number, target: Seen | null, rise: number, friend: boolean, watching: Watching,
 *   startle: import('./doubletake.js').Startle, prick: boolean,
 *   high: boolean, long: number, cool: number } & import('./headtilt.js').TiltRecord} HeadRecord `high`: this look is a look up; `long`: how long it has been; `cool`: no other before then
 * @typedef {{ to: Seen | null, last: Seen | null, lostAt: number, count: number, carry: boolean, min: number, stop: number, looked: number, look: number, listed: boolean, d: WeakMap<Seen, number>, at: WeakMap<Seen, number> }} ApproachRecord
 */

// Anything going on that is hers to attend to: no glance then.
/** @param {Walk} s */
export function busy(s) {
  if (!s.started || s.fight || s.chasing || (s.freezeTime ?? 0) > 0 || s.rest || s.lookAt || s.notice || s.glimpseHold || s.autoTrot || s.leaping) return true;
  if ((s.pounceTime ?? 0) > 0 || (s.climbT ?? 0) > 0 || (s.landTime ?? 0) > 0 || (s.sniffTime ?? 0) > 0 || (s.boxTime ?? 0) > 0 || s.traversal?.busy) return true;
  if (s.perched?.ride || s.perched?.swim || s.crossing || s.clanFight?.uiShowing || s.findCard || s.trial?.busy || s.cameraMode) return true;
  if (s.storyCard?.isOpen?.() || (s.job?.active && !s.job.done && !s.job.over)) return true;
  const list = s.critters?.list; // a head scratch: a person's hand is on her head
  if (list) for (let i = 0; i < list.length; i++) if (list[i].scratch) return true;
  return false;
}

/** @param {Held[] | undefined} cats @param {(o: Seen, up: number, friend: boolean, moving: boolean) => void} see */
function seeCats(cats, see) {
  if (cats) for (let i = 0; i < cats.length; i++) { const g = cats[i].group; if (g) see(g, 0.45, true, false); }
}

// Every thing near enough to look at, to `see` (thing, its eye height over its feet, is it a cat or a person, must it move).
/** @param {Walk} s @param {(o: Seen, up: number, friend: boolean, moving: boolean, type?: string) => void} see */
export function around(s, see) {
  seeCats(s.remotes?.list, see); // one call each, no array: this is walked while she walks (approach below)
  seeCats(s.clanCats?.list, see);
  seeCats(s.strayCats?.strays, see);
  seeCats(s.denCats?.list, see);
  const critters = s.critters?.list;
  if (critters) for (let i = 0; i < critters.length; i++) {
    const c = critters[i];
    if (!c.group || c.hidden) continue;
    if (c.type === 'villager') see(c.group, 1.2, true, false);
    else see(c.group, 0.15, false, true, c.type);
  }
  const farm = s.farm?.groups;
  if (farm) for (let i = 0; i < farm.length; i++) see(farm[i], 0.5, false, true);
}

// The scan's scratch (one cat looks at a time; no closure is made per scan).
let _cat = /** @type {THREE.Object3D | null} */ (null), _best = /** @type {Seen | null} */ (null), _score = 0, _up = 0, _friend = false, _bird = false;
let _high = false, _rested = true; // the look up: is the chosen thing overhead, and is she past the last one's cooldown
/** @param {Seen} o */
const note = (o) => { const u = o.userData; u.seenX = o.position.x; u.seenZ = o.position.z; };
/** @param {Seen} o @param {number} up @param {boolean} friend @param {boolean} moving @param {string} [type] */
function weigh(o, up, friend, moving, type) {
  const cat = /** @type {THREE.Object3D} */ (_cat);
  if (o === cat || o.visible === false) return;
  const dx = o.position.x - cat.position.x, dz = o.position.z - cat.position.z;
  const d = Math.hypot(dx, dz);
  const dy = o.position.y - cat.position.y;
  const high = _rested && flies(type) && overhead(cat, o, up, false); // a look up reaches further and higher
  if (!(d > 0.15) || (!high && !(d <= GLANCE.range && Math.abs(dy) <= 2))) return;
  if (Math.abs(wrap(Math.atan2(-dx, -dz) - cat.rotation.y)) > GLANCE.behind) return;
  if (moving && !(Math.hypot(o.position.x - (o.userData.seenX ?? o.position.x), o.position.z - (o.userData.seenZ ?? o.position.z)) > GLANCE.moved)) return;
  const far = Math.abs(dy) > 2 ? Math.hypot(d, dy) : d; // high up counts its height too: nearer still wins
  const score = moving ? far * 0.7 : far; // something stirring catches the eye first
  if (score < _score) { _score = score; _best = o; _up = up; _friend = friend; _bird = BIRDS.has(type ?? ''); _high = high; }
}

// Aim r at its target: the turn and lift from her head to it (held to the glance's limits), eased so a target moving
// past never flicks the head. @param first: take it outright (the look has no weight yet).
// In the double-take the head goes to `mul` of the bearing and `upAdd` more pitch, eased with time constant `tau` (0: the glance's own rate).
/** @param {THREE.Object3D} cat @param {HeadRecord} r @param {number} dt @param {boolean} first @param {number} [mul] @param {number} [upAdd] @param {number} [tau] */
function aim(cat, r, dt, first, mul = 1, upAdd = 0, tau = 0) {
  const o = r.target;
  if (!o) return;
  const head = cat.userData.parts.head;
  const dx = o.position.x - cat.position.x, dz = o.position.z - cat.position.z;
  const yaw = mul * clamp(wrap(Math.atan2(-dx, -dz) - cat.rotation.y), -GLANCE.maxYaw, GLANCE.maxYaw);
  const dy = o.position.y + r.rise - (cat.position.y + head.position.y * cat.scale.y);
  const up = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -GLANCE.maxDown, r.high ? lookMax(cat) : GLANCE.maxUp) + upAdd;
  if (!Number.isFinite(yaw) || !Number.isFinite(up)) return;
  if (first) { r.yaw = yaw; r.up = up; return; }
  if (tau > 0) { const e = 1 - Math.exp(-dt / tau); r.yaw += (yaw - r.yaw) * e; r.up += (up - r.up) * e; return; }
  const most = 4 * dt;
  r.yaw += clamp(yaw - r.yaw, -most, most);
  r.up += clamp(up - r.up, -most, most);
}

// The glance's step: arm on a new slot, choose after GLANCE.watch, hold, let go.
/** @param {THREE.Object3D} cat @param {HeadRecord} r @param {Walk} s @param {number} t @param {number} dt @param {boolean} idle */
function look(cat, r, s, t, dt, idle) {
  const ud = cat.userData;
  const free = idle && !busy(s) && !(ud.headAim?.w > 0) && !(ud.noticeAim?.w > 0) && !ud.flankRub?.on; // nor while she rubs a friend (cat/flankrub.js)
  r.still = free ? r.still + dt : 0;
  const seed = ud.idleSeed ?? 0;
  const on = r.still > GLANCE.still && slotEvent(seed, SALTS.headGlance, GLANCE.every, GLANCE.p, /** @type {number[]} */ (GLANCE.dur), t) >= 0;
  if (on && !r.on && !(r.w > 0.01)) { r.armed = 0; r.target = null; r.high = false; r.tiltAt = -Infinity; around(s, note); }
  else if (on && r.armed >= 0) {
    r.armed += dt;
    if (r.armed >= GLANCE.watch) {
      _cat = cat; _best = null; _score = Infinity; _high = false;
      _rested = !(r.cool - t > 0 && r.cool - t <= LOOKUP.cooldown); // (a clock set back does not hold her)
      around(s, weigh);
      r.target = _best; r.rise = _up; r.friend = _friend; r.armed = -1;
      r.high = _high; r.long = 0;
      r.watching.kind = _bird ? 'bird' : 'critter';
      r.watching.slot = slotIndex(seed, SALTS.headGlance,GLANCE.every, t);
      _cat = null; _best = null;
      aim(cat, r, dt, true);
      if (r.target && !r.high) armTilt(r, seed, t); // a look up carries no curious tilt: its hat limits were measured level
    }
  }
  if (!on) r.armed = -1;
  r.on = on;
  return free;
}

// The approach's scratch, as the glance's above.
let _rec = /** @type {ApproachRecord | null} */ (null), _found = /** @type {Seen | null} */ (null), _near = 0;
/** how far off her nose o is (rad) @param {THREE.Object3D} cat @param {Seen} o */
const bearing = (cat, o) => Math.abs(wrap(Math.atan2(cat.position.x - o.position.x, cat.position.z - o.position.z) - cat.rotation.y));
/** @param {Seen} o @param {number} _lift @param {boolean} friend */
function spot(o, _lift, friend) {
  const cat = /** @type {THREE.Object3D} */ (_cat), u = /** @type {ApproachRecord} */ (_rec);
  if (!friend || o === cat || o.visible === false) return;
  if (o === u.to) u.listed = true;
  const d = Math.hypot(o.position.x - cat.position.x, o.position.z - cat.position.z);
  const closing = u.at.get(o) === u.look - 1 && /** @type {number} */ (u.d.get(o)) - d >= APPROACH.close;
  u.d.set(o, d);
  u.at.set(o, u.look);
  if (closing && d >= APPROACH.near && d <= APPROACH.far && d < _near && Math.abs(o.position.y - cat.position.y) <= 2 && bearing(cat, o) <= APPROACH.cone) { _near = d; _found = o; }
}

/** The approach is over. @param {THREE.Object3D} cat @param {ApproachRecord} u @param {number} t */
function letGo(cat, u, t) {
  if (u.to) { u.last = u.to; u.lostAt = t; u.to = null; }
  cat.userData.approach = 0;
}

/** Is she walking up to a friend? Writes userData.approach. @param {THREE.Object3D} cat @param {Walk} s @param {number} t @param {number} dt @param {string} state @param {number} moveSpeed */
function approach(cat, s, t, dt, state, moveSpeed) {
  const ud = cat.userData, A = APPROACH;
  const u = /** @type {ApproachRecord} */ (ud.tailUp ??= { to: null, last: null, lostAt: -1e9, count: 0, carry: false, min: 0, stop: 0, looked: -1e9, look: 0, listed: false, d: new WeakMap(), at: new WeakMap() });
  const walking = moveSpeed > 0.1;
  if (state !== 'follow' || !(dt > 0) || !(moveSpeed < A.maxSpeed) || (!walking && !u.to) || busy(s)) { letGo(cat, u, t); return; }
  if (!(t >= u.looked && t - u.looked < A.every)) {
    u.looked = t; u.look++; u.listed = false;
    _cat = cat; _rec = u; _found = null; _near = Infinity;
    around(s, spot);
    if (u.to && !u.listed) letGo(cat, u, t);
    else if (!u.to && _found && walking) {
      if (_found !== u.last || t - u.lostAt > A.again) u.carry = rnd((ud.idleSeed ??= seedOf(cat)), SALTS.tailUp, ++u.count) < A.p;
      u.to = _found; u.min = _near; u.stop = 0;
    }
    _cat = null; _rec = null; _found = null;
  }
  const o = u.to;
  if (!o) { ud.approach = 0; return; }
  const d = Math.hypot(o.position.x - cat.position.x, o.position.z - cat.position.z);
  u.min = Math.min(u.min, d);
  u.stop = walking ? 0 : u.stop + dt;
  if (o.visible === false || d > A.far + A.keep || d > u.min + A.recede || u.stop > A.linger || bearing(cat, o) > (d < A.beside ? Math.PI / 2 : A.cone)) { letGo(cat, u, t); return; }
  ud.approach = u.carry ? Math.max(d, 0.01) : 0;
}

// The ears go back to rest (the pose's own) after the double-take pricked them.
/** @param {THREE.Object3D} cat @param {HeadRecord} r */
function earsRest(cat, r) { if (r.prick) { r.prick = false; aimEars(cat, null, 0); } }

// The double-take: begin on a surprise she is free to see (once the cooldown is over and the seeded draw says so), then run it by
// the clock: the target's bearing, a swing away, the snap back. Not at all in reduced motion (today's glance stays). True while it holds.
/** @param {THREE.Object3D} cat @param {HeadRecord} r @param {Walk} s @param {number} t @param {number} dt @param {boolean} free @param {boolean} reduced */
function startled(cat, r, s, t, dt, free, reduced) {
  const st = r.startle;
  if (reduced) { st.at = -1; return false; }
  const c = surprise(st, cat, s, t, GLANCE.range, GLANCE.behind);
  if (c && free && st.at < 0 && t >= st.until && doubles(cat.userData.idleSeed ?? 0, st.n++)) { st.at = t; st.until = t + DOUBLE.cooldown; }
  if (st.at < 0) return false;
  const u = t - st.at;
  const g = st.who?.group;
  if (!free || u >= DOUBLE.hold || !g || g.visible === false) { st.at = -1; return false; }
  r.target = /** @type {Seen} */ (g); r.rise = 0.15; r.friend = false; r.prick = true; r.high = false; // (the double-take is never a look up)
  const P = phase(u);
  aim(cat, r, dt, false, P.mul, P.up, P.tau);
  return true;
}

// A look up goes on while the thing stays overhead and in front, LOOKUP.hold at the most; then it is over for good.
/** @param {THREE.Object3D} cat @param {HeadRecord} r @param {number} t @param {number} dt @param {number} want */
function lookingUp(cat, r, t, dt, want) {
  const o = r.target;
  r.long += dt;
  if (!want || !o || r.long > LOOKUP.hold || !overhead(cat, o, r.rise, true)
    || Math.abs(wrap(Math.atan2(cat.position.x - o.position.x, cat.position.z - o.position.z) - cat.rotation.y)) > GLANCE.behind) {
    r.target = null;
    return 0;
  }
  r.cool = t + LOOKUP.cooldown;
  return 1;
}

/** The head's life, after pose() and its fits, before the neck is fitted. Her own cat only. @param {THREE.Object3D} cat @param {string} state @param {number} t @param {number} moveSpeed @param {boolean} reducedMotion */
export function headLife(cat, state, t, moveSpeed, reducedMotion) {
  const ud = cat.userData, parts = ud.parts;
  const s = ud.walkOf?.(); // only her own cat is marked
  if (!s || ud.breed === 'hagrid' || !parts?.head || !parts.legs?.[0]?.userData.folds) return;
  lookEars(ud, 0); // set again below, while she looks up
  ud.greeting = false;
  ud.watching = null; // set below: what she is watching, for the other glance motions (cat/watchtip.js)
  let r = /** @type {HeadRecord | undefined} */ (ud.headLife);
  if (!r) r = ud.headLife = { t, still: 0, w: 0, yaw: 0, up: 0, on: false, armed: -1, target: null, rise: 0, friend: false, startle: newStartle(), prick: false, high: false, long: 0, cool: 0, watching: /** @type {Watching} */ ({ kind: 'critter', held: 0, slot: 0 }), tiltAt: -Infinity, tiltSide: 1, tiltFlip: false, firedSlot: NaN, firedAt: -Infinity };
  let dt = t - r.t;
  const jumped = !(dt >= 0 && dt <= 0.25);
  if (jumped) { r.still = 0; r.w = 0; r.target = null; r.armed = -1; r.on = false; r.startle.at = -1; earsRest(cat, r); dt = 0; }
  r.t = t;
  approach(cat, s, t, dt, state, moveSpeed); // a clock jump (dt 0) ends it

  if (!IDLE_STATES.has(state)) { r.w = 0; r.still = 0; r.target = null; r.armed = -1; r.on = false; r.startle.at = -1; earsRest(cat, r); if (!reducedMotion) surprise(r.startle, cat, s, t, GLANCE.range, GLANCE.behind); return; } // the pose's own head from the first frame
  const free = look(cat, r, s, t, dt, moveSpeed <= 0.1);
  const dbl = startled(cat, r, s, t, dt, free, reducedMotion);
  let want = free && (dbl || r.on || r.high) && r.target && r.target.visible !== false ? 1 : 0; // a look up outlasts its slot
  if (r.high && !dbl) want = lookingUp(cat, r, t, dt, want);
  const slow = reducedMotion ? 1 / GLANCE.soft : 1;
  const ease = r.high && !dbl ? LOOKUP : GLANCE;
  const tau = (dbl ? DOUBLE.tau[0] : want ? ease.in : free ? ease.out : GLANCE.quit) * slow;
  r.w += (want - r.w) * (1 - Math.exp(-dt / tau));
  if (want && !dbl) aim(cat, r, dt, false);
  r.watching.held = r.w > 0.9 ? r.watching.held + dt : 0;
  if (want && !r.friend && !r.prick && r.w > 0.5) ud.watching = r.watching; // a surprise's look is no watching (and may be at a stray)
  if (!want && r.w < 1e-3) { r.w = 0; earsRest(cat, r); return; }
  const k = r.w * (reducedMotion ? GLANCE.soft : 1);
  // a hair of tilt with every look, and now and then the curious tilt (headtilt.js)
  turnHeadInPlace(cat, parts.head, r.up * k, r.yaw * k, (0.05 * drift(ud.idleSeed ?? 0, SALTS.headRollDrift, 4.1, t) + tiltRoll(r, t, reducedMotion)) * k);
  if (r.prick && r.target) { // ears up and toward it, never flat: the double-take's own extra prick over a glance's
    aimEars(cat, r.target.position, r.w);
    const { earL, earR } = parts;
    if (earL && earR) { earL.rotation.x -= DOUBLE.prick * r.w; earR.rotation.x -= DOUBLE.prick * r.w; }
  }
  ud.greeting = !!want && r.friend && state === 'follow';
  if (r.high) lookEars(ud, LOOKUP.earShare * r.up * k);
}
