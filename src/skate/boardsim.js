// THE SKATEBOARD'S PHYSICS (design 2026-12-10). Pure: no THREE, no clock, no random number, nothing saved. The same inputs always give the same ride. The live wrapper
// (boardlive.js) steps it and draws it; `world` says where the board may roll (boardworld.js).
//
//   heading   radians; forward is (sin h, cos h), positive turns left
//   input     { fwd, side } in [-1, 1] in the board's own frame, and `brake` (a boolean). Pulling the stick back while rolling brakes too. jump, flip and spin are Task 3's.
//   mode      'ride' -> 'wobble' (a bump at speed) -> 'off'; 'ride' -> 'off' (the edge of the hard ground). 'air' is kept for the tricks. Never anything else.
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
  bumpOfRun: 0.7, // times her run: this fast or faster, a bump is a wobble; slower, she slides along
  wobbleSeconds: 0.45,
  subStep: 0.25, // m: the longest move between two looks at the world
  maxDt: 0.1,
  run: 3.5,
});

/** @typedef {{ x: number, z: number, heading: number, v: number, lean: number, mode: 'ride' | 'air' | 'wobble' | 'off', run: number, t: number, why: 'edge' | 'bump' | null }} BoardState */
/** @typedef {{ fwd?: number, side?: number, brake?: boolean, jump?: boolean, flip?: boolean, spin?: boolean }} BoardInput */
/** @typedef {{ x: number, z: number, nx: number, nz: number, u: number }} Hit contact point, the surface's outward normal, and how far along the move (0..1) */
/** @typedef {{ rideable: (x: number, z: number) => boolean, blocked: (x0: number, z0: number, x1: number, z1: number) => Hit | null, slope: (x: number, z: number, heading: number) => number }} BoardWorld `slope`: rise per metre along `heading` */

const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => (v < lo ? lo : v > hi ? hi : v);
const axis = (/** @type {number | undefined} */ v) => (Number.isFinite(v) ? clamp(/** @type {number} */ (v), -1, 1) : 0);

/** @returns {BoardState} */
export function createBoard(/** @type {{ x: number, z: number, heading?: number, run?: number }} */ { x, z, heading = 0, run = BOARD.run }) {
  return { x, z, heading, v: 0, lean: 0, mode: 'ride', run: run > 0 ? run : BOARD.run, t: 0, why: null };
}

/** The speed and the heading after a step of her stick (no movement). */
function steer(/** @type {BoardState} */ s, /** @type {BoardInput} */ input, /** @type {number} */ dt, /** @type {BoardWorld} */ world) {
  const top = s.run * BOARD.topSpeedOfRun;
  const fwd = axis(input?.fwd);
  const side = axis(input?.side);
  const mag = Math.min(1, Math.hypot(fwd, side));
  const grade = clamp(world.slope(s.x, s.z, s.heading) / PATH_GRADE, -1, 1);
  const factor = grade > 0 ? 1 - BOARD.uphillSlow * grade : 1 - BOARD.downhillGain * grade;
  const braking = !!input?.brake || (fwd < -BOARD.brakeStick && s.v > BOARD.kickTurnSpeed);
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

/** Move `s.v * dt` in sub-steps: a bump, a slide along a wall at low speed, or the edge of the hard ground. */
function roll(/** @type {BoardState} */ s, /** @type {number} */ dt, /** @type {BoardWorld} */ world) {
  const dist = s.v * dt;
  const n = Math.max(1, Math.ceil(dist / BOARD.subStep));
  const ds = dist / n;
  for (let i = 0; i < n && ds > 0; i++) {
    const fx = Math.sin(s.heading);
    const fz = Math.cos(s.heading);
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
        return;
      }
      // slowly: slide along it, as walking does
      const into = fx * hit.nx + fz * hit.nz;
      const rest = ds * (1 - hit.u);
      nx = hit.x + (fx - into * hit.nx) * rest;
      nz = hit.z + (fz - into * hit.nz) * rest;
      if (world.blocked(hit.x, hit.z, nx, nz)) { nx = hit.x; nz = hit.z; }
    }
    if (!world.rideable(nx, nz)) { toEdge(s, nx, nz, world); return; }
    s.x = nx;
    s.z = nz;
  }
}

/** @returns {BoardState} a new state; `state` is not touched */
export function stepBoard(/** @type {BoardState} */ state, /** @type {BoardInput} */ input, /** @type {number} */ dt, /** @type {BoardWorld} */ world) {
  const s = { ...state };
  const d = Number.isFinite(dt) ? clamp(dt, 0, BOARD.maxDt) : 0;
  if (s.mode === 'off') return s;
  if (s.mode === 'wobble') {
    s.t += d;
    s.lean = 0;
    if (s.t >= BOARD.wobbleSeconds) s.mode = 'off';
    return s;
  }
  steer(s, input, d, world);
  roll(s, d, world);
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
