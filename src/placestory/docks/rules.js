// "Where Does the Supper Go?", pure: the grey cat's way and its looks back, the sit with the old cat, the drifting things and the
// punt's glide. No THREE, no clock, no dice.
import { PATH, COVERS, OLD, MOORINGS, PUNT, STEPS_X, DECK, DRIFT, THINGS, R } from './layout.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {keyof typeof MOORINGS} Mooring */
/** @typedef {keyof typeof THINGS} Thing */

export const FLAG = Object.freeze({ BLANKET: 1, SUPPER: 2, PUNT: 4 });
// step: 1 she has followed the grey cat home, 2 the old cat has decided, 3 both things fished out, 4 supper shared

// ---- chapter 1: the tail ----------------------------------------------------------
export const SEE_R = 15; // further off than this at a look, she has been left behind
const PACE = 1.9, TAKE_S = 1.2, LOOK_S = 1.4, GRACE_S = 0.2, HIDE_S = 1;
const CORNERS = PATH.flatMap((p, i) => (p.look === undefined ? [] : [i]));
const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

// How long the ear flicks before a look: Stealth lengthens it (1..5 stars), and so do the first two times she is seen.
export const warnFor = (/** @type {number} */ stealth, /** @type {number} */ fails) => 1.1 + 0.2 * Math.max(0, Math.min(5, stealth) - 1) + 0.6 * Math.min(fails, 2);

// Behind a barrel or crate: one of them close to her, between her and the cat.
export function hidden(/** @type {Pt} */ her, /** @type {Pt} */ cat) {
  const dx = her.x - cat.x, dz = her.z - cat.z, len = Math.hypot(dx, dz) || 1;
  return COVERS.some((c) => {
    const along = ((c.x - cat.x) * dx + (c.z - cat.z) * dz) / len;
    const off = Math.abs((c.x - cat.x) * dz - (c.z - cat.z) * dx) / len;
    return along > 0.5 && along < len && off <= 0.9 && dist(her, c) <= 2.6;
  });
}

/** @typedef {{ x: number, z: number, yaw: number, next: number, passed: number, mode: 'plate' | 'take' | 'walk' | 'flick' | 'look' | 'wash' | 'there', t: number, fails: number }} Follow */
/** @param {number} passed corners already passed (a walk picked up again) @returns {Follow} */
export function newFollow(passed) {
  const n = Math.max(0, Math.min(CORNERS.length, passed | 0));
  const at = n ? CORNERS[n - 1] : 0;
  return { x: PATH[at].x, z: PATH[at].z, yaw: 0, next: at + 1, passed: n, mode: n ? 'wash' : 'plate', t: 0, fails: 0 };
}
// Which crate to hide behind now: the one by the corner it sits washing at, else the next corner's (3: none left).
export function coverFor(/** @type {Follow} */ f) {
  const here = f.mode === 'wash' && f.passed > 0 && dist(f, PATH[CORNERS[f.passed - 1]]) < 0.1;
  return here ? f.passed - 1 : f.passed;
}
const to = (/** @type {Follow} */ f, /** @type {Follow['mode']} */ mode) => { f.mode = mode; f.t = 0; };

/** One frame. 'seen' on the frame it catches her (or finds her gone). @param {Follow} f @param {number} dt @param {Pt} her @param {{ stealth?: number }} [o] @returns {'seen' | null} */
export function stepFollow(f, dt, her, { stealth = 1 } = {}) {
  f.t += dt;
  if (f.mode === 'plate') {
    if (dist(f, her) <= R.start) to(f, 'take');
  } else if (f.mode === 'take') {
    if (f.t >= TAKE_S) to(f, 'walk');
  } else if (f.mode === 'walk') {
    let go = PACE * dt;
    while (f.mode === 'walk' && go > 0) {
      const p = PATH[f.next], dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz);
      if (d > 1e-6) f.yaw = Math.atan2(-dx, -dz); // (the cat models face -z)
      if (d > go) { f.x += (dx / d) * go; f.z += (dz / d) * go; break; }
      f.x = p.x; f.z = p.z; go -= d;
      if (f.next === PATH.length - 1) { to(f, 'there'); break; }
      f.next++;
      if (p.look !== undefined) to(f, 'flick');
    }
  } else if (f.mode === 'flick') {
    if (f.t >= warnFor(stealth, f.fails)) { to(f, 'look'); f.yaw = Math.atan2(f.x - her.x, f.z - her.z); }
  } else if (f.mode === 'look') {
    const d = dist(f, her);
    if (f.t >= GRACE_S && (d > SEE_R || !hidden(her, f))) { f.fails++; to(f, 'wash'); return 'seen'; }
    if (f.t >= LOOK_S) { f.passed++; to(f, 'walk'); }
  } else if (f.mode === 'wash') {
    if (dist(f, her) <= SEE_R && hidden(her, f)) { if (f.t >= HIDE_S) { f.passed = Math.max(f.passed, CORNERS.indexOf(f.next - 1) + 1); to(f, 'walk'); } } else f.t = 0;
  }
  return null;
}

// ---- chapter 2: the old cat -------------------------------------------------------
export const SIT_S = 5;
const BACK_S = 1.6, MIN_D = 1, MAX_D = 3.4, STIR = 0.03;
/** @typedef {{ still: number, back: number, last: Pt | null }} Sit */
/** @returns {Sit} */
export const newSit = () => ({ still: 0, back: 0, last: null });
/** @param {Sit} s @param {number} dt @param {Pt} her @returns {'decided' | 'back' | null} */
export function stepSit(s, dt, her) {
  const moved = s.last ? dist(s.last, her) : 0;
  s.last = { x: her.x, z: her.z };
  const d = dist(her, OLD);
  if (s.back > 0) { s.back = Math.max(0, s.back - dt); return null; }
  if (d < MIN_D || d > MAX_D || moved > STIR) {
    const was = s.still;
    s.still = 0;
    if (was > 0.5 && d <= MAX_D + 1) { s.back = BACK_S; return 'back'; }
    return null;
  }
  s.still += dt;
  return s.still >= SIT_S ? 'decided' : null;
}

// ---- chapter 3: the punt and the drifting things ----------------------------------
/** @typedef {{ at: Mooring, to: Mooring | null, x: number, z: number, legs: Pt[], dx: number, dz: number }} Punt */
/** @param {Mooring} at @returns {Punt} */
export const newPunt = (at) => ({ at, to: null, x: MOORINGS[at].x, z: MOORINGS[at].z, legs: [], dx: 0, dz: 0 });
// The points it passes through. To or from the barge it runs mid-canal first, clear of the red boat moored at x 25.
/** @param {Mooring} from @param {Mooring} dest @returns {Pt[]} */
export function route(from, dest) {
  const mid = from === 'barge' || dest === 'barge' ? [{ x: STEPS_X, z: 0 }] : [];
  return [...mid, { x: MOORINGS[dest].x, z: MOORINGS[dest].z }];
}
export function pushOff(/** @type {Punt} */ p, /** @type {Mooring} */ dest) {
  if (p.to || dest === p.at) return;
  p.to = dest;
  p.legs = route(p.at, dest);
}
// One steady speed, round the corner too. True on the frame it arrives.
export function stepPunt(/** @type {Punt} */ p, /** @type {number} */ dt) {
  if (!p.to) return false;
  let go = PUNT.speed * dt;
  while (p.legs.length) {
    const dx = p.legs[0].x - p.x, dz = p.legs[0].z - p.z, d = Math.hypot(dx, dz);
    if (d > 1e-6) { p.dx = dx / d; p.dz = dz / d; }
    if (d > go) { p.x += p.dx * go; p.z += p.dz * go; break; }
    p.x = p.legs[0].x; p.z = p.legs[0].z; go -= d; p.legs.shift();
  }
  if (p.legs.length) return false;
  p.at = p.to; p.to = null;
  return true;
}

// What the button would do for a rider moored at `at` who looks along (fx, fz): the mooring or the thing beside her ('ashore' at a
// step, 'find' at the barge) that lies nearest her view. The barge only once the punt is hers.
/** @param {Mooring} at @param {number} fx @param {number} fz @param {boolean} hers @returns {Mooring | 'ashore' | 'find'} */
export function pickTarget(at, fx, fz, hers) {
  const here = MOORINGS[at];
  let best = /** @type {Mooring | 'ashore' | 'find'} */ ('ashore'), score = -Infinity;
  const ask = (/** @type {Mooring | 'ashore' | 'find'} */ id, /** @type {Pt} */ p) => {
    const dx = p.x - here.x, dz = p.z - here.z;
    const s = (dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1);
    if (s > score) { score = s; best = id; }
  };
  for (const id of /** @type {Mooring[]} */ (Object.keys(MOORINGS))) if (id !== at && (hers || id !== 'barge')) ask(id, MOORINGS[id]);
  if (here.land) ask('ashore', here.land); else ask('find', DECK);
  return best;
}

// Where a thing rides: past mid-canal, on the far side from the steps the punt lies at.
export const laneOf = (/** @type {Thing} */ kind, /** @type {Mooring} */ from) => (from === 'south' ? 1 : -1) * THINGS[kind].lane + 0;
/** @typedef {{ kind: Thing, x: number, z: number, t: number, passed: boolean }} Drift */
/** @param {Thing} kind @param {Mooring} from @returns {Drift} */
export const newDrift = (kind, from) => ({ kind, x: DRIFT.from, z: laneOf(kind, from), t: 0, passed: false });
// One frame. 'missed' when it goes by the punt's line; 'round' when its time is up and the next one is due.
/** @param {Drift} d @param {number} dt @param {number} misses @returns {'missed' | 'round' | null} */
export function stepDrift(d, dt, misses) {
  d.t += dt;
  d.x += THINGS[d.kind].speed * (misses >= 3 ? DRIFT.slow : 1) * dt;
  if (d.t >= DRIFT.every) return 'round';
  if (!d.passed && d.x > STEPS_X + DRIFT.catchR + 0.3) { d.passed = true; return 'missed'; }
  return null;
}
// Agility (1..5 stars) widens the catch; a punt still at its steps is always out of reach.
export const catchRadius = (/** @type {number} */ agility) => DRIFT.catchR + DRIFT.wider * Math.max(0, Math.min(5, agility) - 1);
export const caught = (/** @type {Drift} */ d, /** @type {Punt} */ p, /** @type {number} */ agility) => dist(d, p) <= catchRadius(agility);
