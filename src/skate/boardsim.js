// THE SKATEBOARD'S PHYSICS (design 2026-12-10). Pure: no THREE, no clock, no random number, nothing saved. The same inputs always give the same ride. The live wrapper
// (boardlive.js) steps it and draws it; `world` says where the board may roll (boardworld.js).
//
//   heading   radians; forward is (sin h, cos h), positive turns left
//   input     { fwd, side } in [-1, 1] in the board's own frame, and `brake` (a boolean). `jump`, `flip` and `spin` are single presses (see THE TRICKS).
//   mode      'ride' -> 'wobble' (a bump at speed) -> 'off'; 'ride' -> 'off' (the edge of the hard ground); 'ride' -> 'air' -> 'ride' | 'off' | 'wobble' (a trick). Never anything else.
//
// THE TRICKS. ollie, kickflip and spin are time in the air: the jump's own arc (a render-only `hop`), no steering, colliders still solid. A spin goes out and comes back, so she
// lands where she took off, travelling the other way. A landing that would be off the hard ground is cut short at the edge and she steps off. Tail stop: pulling back at speed;
// she stays on the board, stopped, for as long as it is held.
// (a copy of ground.js's MAX_PATH_GRADE, not an import: importing it makes start-up export one more name, which tips a place's size ceiling. test/skate.boardsim.test.js
// holds the two equal.)
export const PATH_GRADE = 1 / 3;

export const BOARD = Object.freeze({
  topSpeedOfRun: 1.6, // times her running speed
  buildSeconds: 1, // to top speed with the stick held
  coastSeconds: 2, // from top speed to a stop with the stick let go
  brakeSeconds: 0.45, // from top speed to a stop with the stick pulled back
  brakeStick: 0.7, // how far back (fwd below minus this) counts as braking
  kickTurnSpeed: 0.8, // m/s: below this a pull back turns her round instead
  turnSlow: 6, // rad/s at a standstill (the kick-turn)
  turnFast: 2, // rad/s at top speed (the carve)
  carveDrag: 0.22, // how much a tight turn at speed takes off
  leanEase: 8,
  uphillSlow: 0.15, // as walking (src/player.js UPHILL_SLOW)
  downhillGain: 0.1, // the cap downhill, over top speed
  bumpOfRun: 0.7, // times her run: this fast or faster, a bump is a wobble; slower, she slides along, and keeps only the speed that carries her along it
  wobbleSeconds: 0.45,
  subStep: 0.25, // m: the longest move between two looks at the world
  maxDt: 0.1,
  run: 3.5,
  air: Object.freeze({ ollie: 0.4, kickflip: 0.45, spin: 0.5 }), // s in the air: within the leap's own range (game/leap.js LEAP_MIN, LEAP_MAX)
  hopHeight: 0.35, // m: the walk's jump (player.js BASE_POUNCE_HOP, copied for the same reason as PATH_GRADE)
  hopFall: 2, // m/s she comes down after a bump in the air
});

/** @typedef {'ollie' | 'kickflip' | 'spin' | 'tailstop'} Trick */
/** @typedef {{ x: number, z: number, heading: number, v: number, lean: number, mode: 'ride' | 'air' | 'wobble' | 'off', run: number, t: number, why: 'edge' | 'bump' | null,
 *   trick: Trick | null, trickT: number, hop: number, air: number, from: { x: number, z: number, heading: number, v: number } | null, short: boolean, fakie: boolean }} BoardState
 * `trickT` 0..1 along the trick; `hop`: metres off the ground; `from`: where and how the trick began; `fakie`: she has spun round and the stick is still held the old way */
/** @typedef {{ fwd?: number, side?: number, brake?: boolean, jump?: boolean, flip?: boolean, spin?: boolean }} BoardInput */
/** @typedef {{ x: number, z: number, nx: number, nz: number, u: number }} Hit contact point, the surface's outward normal, and how far along the move (0..1) */
/** @typedef {{ rideable: (x: number, z: number) => boolean, blocked: (x0: number, z0: number, x1: number, z1: number) => Hit | null, slope: (x: number, z: number, heading: number) => number }} BoardWorld `slope`: rise per metre along `heading` */

const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => (v < lo ? lo : v > hi ? hi : v);
const axis = (/** @type {number | undefined} */ v) => (Number.isFinite(v) ? clamp(/** @type {number} */ (v), -1, 1) : 0);

/** @returns {BoardState} */
export function createBoard(/** @type {{ x: number, z: number, heading?: number, run?: number }} */ { x, z, heading = 0, run = BOARD.run }) {
  return { x, z, heading, v: 0, lean: 0, mode: 'ride', run: run > 0 ? run : BOARD.run, t: 0, why: null, trick: null, trickT: 0, hop: 0, air: 0, from: null, short: false, fakie: false };
}

/** The speed and the heading after a step of her stick (no movement). */
function steer(/** @type {BoardState} */ s, /** @type {BoardInput} */ input, /** @type {number} */ dt, /** @type {BoardWorld} */ world) {
  const top = s.run * BOARD.topSpeedOfRun;
  let fwd = axis(input?.fwd);
  let side = axis(input?.side);
  // after a spin, a stick still held the old way means "carry on", until it is let go or turned to the front
  if (s.fakie) {
    if (fwd < -0.3) { fwd = -fwd; side = -side; }
    else s.fakie = false;
  }
  const mag = Math.min(1, Math.hypot(fwd, side));
  const grade = clamp(world.slope(s.x, s.z, s.heading) / PATH_GRADE, -1, 1);
  const factor = grade > 0 ? 1 - BOARD.uphillSlow * grade : 1 - BOARD.downhillGain * grade;
  const pulled = !!input?.brake || fwd < -BOARD.brakeStick;
  const braking = !!input?.brake || (pulled && s.v > BOARD.kickTurnSpeed) || (pulled && s.trick === 'tailstop');
  if (!braking) { s.trick = null; s.trickT = 0; s.from = null; }
  else if (s.trick !== 'tailstop' && s.v > BOARD.kickTurnSpeed) { s.trick = 'tailstop'; s.trickT = 0; s.from = { x: s.x, z: s.z, heading: s.heading, v: s.v }; }
  let turn = 0;
  if (braking) s.v -= (top / BOARD.brakeSeconds) * dt;
  else if (mag > 0.05) {
    const want = -Math.atan2(side, fwd);
    const rate = BOARD.turnSlow + (BOARD.turnFast - BOARD.turnSlow) * Math.min(1, s.v / top);
    turn = clamp(want, -rate * dt, rate * dt);
    s.heading += turn;
    // turning right round: she kick-turns first, and pushes once she faces nearly that way
    const target = Math.abs(want) > 2.2 && s.v < BOARD.kickTurnSpeed ? s.v : top * mag * factor;
    if (s.v < target) s.v = Math.min(target, s.v + (top / BOARD.buildSeconds) * dt);
    else s.v = Math.max(target, s.v - (top / BOARD.coastSeconds) * dt);
  } else s.v -= (top / BOARD.coastSeconds) * dt * (1 + clamp(grade, -0.5, 1));
  const turnRate = dt > 0 ? turn / dt : 0;
  s.v -= (BOARD.carveDrag * Math.abs(turnRate) * s.v * s.v * dt) / top;
  s.v = clamp(s.v, 0, top * (1 + BOARD.downhillGain));
  if (s.trick === 'tailstop' && s.from) s.trickT = clamp(1 - s.v / s.from.v, 0, 1);
  const lean = clamp((turnRate * s.v) / (BOARD.turnFast * top), -1, 1);
  s.lean += (lean - s.lean) * Math.min(1, dt * BOARD.leanEase);
}

/** The edge of the hard ground between a good point and a bad one: she stops on the good side. */
function toEdge(/** @type {BoardState} */ s, /** @type {number} */ nx, /** @type {number} */ nz, /** @type {BoardWorld} */ world) {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 8; i++) {
    const m = (lo + hi) / 2;
    if (world.rideable(s.x + (nx - s.x) * m, s.z + (nz - s.z) * m)) lo = m;
    else hi = m;
  }
  s.x += (nx - s.x) * lo;
  s.z += (nz - s.z) * lo;
  s.mode = 'off';
  s.why = 'edge';
  s.v = 0;
  s.lean = 0;
}

/** Move `dist` metres toward `heading` in sub-steps: a bump (a wobble, and `true`), a slide along a wall at low speed, or `ok` says no and `stop` has the last word. */
function move(/** @type {BoardState} */ s, /** @type {number} */ dist, /** @type {number} */ heading, /** @type {BoardWorld} */ world, /** @type {(x: number, z: number) => boolean} */ ok, /** @type {(x: number, z: number) => void} */ stop) {
  const n = Math.max(1, Math.ceil(dist / BOARD.subStep));
  const ds = dist / n;
  for (let i = 0; i < n && ds > 0; i++) {
    const fx = Math.sin(heading);
    const fz = Math.cos(heading);
    let nx = s.x + fx * ds;
    let nz = s.z + fz * ds;
    const hit = world.blocked(s.x, s.z, nx, nz);
    if (hit) {
      if (s.v >= BOARD.bumpOfRun * s.run) {
        s.x = hit.x;
        s.z = hit.z;
        s.mode = 'wobble';
        s.why = 'bump';
        s.t = 0;
        s.v = 0;
        return true;
      }
      // slowly: slide along it, as walking does. Her speed follows what the board does: none held square against it, most of it on a glancing slide.
      // The ceiling leaves room for one more step's push, so leaning on a thing never builds up to a bump
      const into = fx * hit.nx + fz * hit.nz;
      const rest = ds * (1 - hit.u);
      nx = hit.x + (fx - into * hit.nx) * rest;
      nz = hit.z + (fz - into * hit.nz) * rest;
      let along = Math.hypot(fx - into * hit.nx, fz - into * hit.nz);
      if (world.blocked(hit.x, hit.z, nx, nz)) { nx = hit.x; nz = hit.z; along = 0; }
      const push = (BOARD.topSpeedOfRun / BOARD.buildSeconds) * BOARD.maxDt; // of her run: the most one step adds
      s.v = Math.min(s.v, along * (BOARD.bumpOfRun - push) * s.run);
    }
    if (!ok(nx, nz)) { stop(nx, nz); return false; }
    s.x = nx;
    s.z = nz;
  }
  return false;
}

/** Take off, if a button was pressed. One trick at a time; a tail stop gives way to it. */
function takeOff(/** @type {BoardState} */ s, /** @type {BoardInput} */ input) {
  const trick = input?.spin ? 'spin' : input?.flip ? 'kickflip' : input?.jump ? 'ollie' : null;
  if (!trick) return;
  s.mode = 'air';
  s.trick = trick;
  s.trickT = 0;
  s.air = 0;
  s.lean = 0;
  s.short = false;
  s.fakie = false;
  s.from = { x: s.x, z: s.z, heading: s.heading, v: s.v };
}

/** A step in the air: the jump's arc over a straight line (a spin: out and back), and the landing. */
function fly(/** @type {BoardState} */ s, /** @type {number} */ dt, /** @type {BoardWorld} */ world) {
  const from = /** @type {NonNullable<BoardState['from']>} */ (s.from);
  const spin = s.trick === 'spin';
  const time = BOARD.air[/** @type {keyof typeof BOARD.air} */ (s.trick)];
  const was = s.air;
  s.air = Math.min(time, s.air + dt);
  const k = s.air / time;
  s.trickT = k;
  s.hop = BOARD.hopHeight * 4 * k * (1 - k);
  if (spin) s.heading = from.heading + Math.PI * k;
  // metres along the take-off heading by time t, and where that puts the landing
  const along = (/** @type {number} */ t) => (spin ? (from.v * time * Math.sin((Math.PI * t) / time)) / Math.PI : from.v * t);
  const d = along(s.air) - along(was);
  const left = along(time) - along(was);
  const fx = Math.sin(from.heading);
  const fz = Math.cos(from.heading);
  // landing on hard ground: fly over whatever is between. Not: roll no further than the hard ground goes
  const lands = !s.short && world.rideable(s.x + fx * left, s.z + fz * left);
  const ok = (/** @type {number} */ x, /** @type {number} */ z) => lands || (!s.short && world.rideable(x, z));
  if (move(s, Math.abs(d), d < 0 ? from.heading + Math.PI : from.heading, world, ok, () => { s.short = true; })) { s.trick = null; s.trickT = 0; return; }
  if (k < 1) return;
  s.hop = 0;
  s.trick = null;
  s.trickT = 0;
  const hard = world.rideable(s.x, s.z);
  if (s.short || !hard) {
    if (!hard) { s.x = from.x; s.z = from.z; }
    s.mode = 'off';
    s.why = 'edge';
    s.v = 0;
    return;
  }
  s.mode = 'ride'; // (with the take-off's speed, less what a slide along something in the air took)
  if (spin) { s.heading = from.heading + Math.PI; s.fakie = true; }
}

/** @returns {BoardState} a new state; `state` is not touched */
export function stepBoard(/** @type {BoardState} */ state, /** @type {BoardInput} */ input, /** @type {number} */ dt, /** @type {BoardWorld} */ world) {
  const s = { ...state };
  const d = Number.isFinite(dt) ? clamp(dt, 0, BOARD.maxDt) : 0;
  if (s.mode === 'off') return s;
  if (s.mode === 'wobble') {
    s.t += d;
    s.lean = 0;
    s.hop = Math.max(0, s.hop - BOARD.hopFall * d);
    if (s.t >= BOARD.wobbleSeconds) { s.mode = 'off'; s.hop = 0; }
    return s;
  }
  if (s.mode === 'ride') takeOff(s, input);
  if (s.mode === 'air') { fly(s, d, world); return s; }
  steer(s, input, d, world);
  const rolled = move(s, s.v * d, s.heading, world, world.rideable, (nx, nz) => toEdge(s, nx, nz, world));
  if (rolled || s.mode !== 'ride') { s.trick = null; s.trickT = 0; }
  return s;
}

/** Where she stands when she gets off: beside the board, then behind, then wider and wider rings. Hard ground first, any free ground next; the board's own spot last of all
 * (it is where she was riding, so it is clear). `free(x, z)` says a cat on foot may stand there. */
export function stepOffSpot(/** @type {{ x: number, z: number, heading: number }} */ board, /** @type {(x: number, z: number) => boolean} */ free, /** @type {(x: number, z: number) => boolean} */ rideable) {
  const at = (/** @type {number} */ turn, /** @type {number} */ r) => ({ x: board.x + Math.sin(board.heading + turn) * r, z: board.z + Math.cos(board.heading + turn) * r });
  const spots = [at(Math.PI / 2, 0.7), at(-Math.PI / 2, 0.7), at(Math.PI, 0.8)];
  for (let r = 0.6; r <= 4.01; r += 0.35) for (let i = 0; i < 16; i++) spots.push(at(Math.PI / 2 + (i * Math.PI) / 8, r));
  return spots.find((p) => free(p.x, p.z) && rideable(p.x, p.z)) ?? spots.find((p) => free(p.x, p.z)) ?? { x: board.x, z: board.z };
}
