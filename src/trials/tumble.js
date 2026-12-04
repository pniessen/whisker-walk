// THE SOFT TUMBLE (docs/superpowers/specs/2026-12-03-skill-trials-design.md §3.5, §6.5; the plan's Task 7): a hazard's
// hit hands her to this short scripted fall to the ground below, so every failure is "she ended up on the ground".
// Trial-only, in the lazy trial chunk; ordinary leaps (traversal.js hopAt) never change.
//
// createTumble(cat, ground, { reducedMotion }) -> { start(from, away?), update(dt) -> done, active, to, perchY, duration }.
//
// WHERE SHE LANDS (fallPoint). A course runs over raised ground (the Rooftops' roofs and the Lighthouse's gallery are
// ground heights), so "straight down" would often land her on the very roof she was on. So she drifts, up to
// MAX_DRIFT metres, to the LOWEST ground near her, the nearest such spot winning:
//   * with `away` (a flat direction: the hazard's knock, hazards.js), she drifts along it; if nothing lower lies that
//     way, she falls as if there were no `away`;
//   * without it, the same search runs in 16 directions (east first, then anticlockwise seen from above), and if the
//     ground under her is already the lowest near her she comes straight down (no drift).
// Once a spot is found she goes a little further (CLEAR, if the ground there is the same), so she lands clear of the
// rim she fell past rather than against it. A fall off the Lighthouse's railing walk (r 4.3 from the tower, over the
// gallery's floor at 13.5) blown outward lands on the plateau (6) past the gallery's rim (4.6).
//
// THE MOTION. TUMBLE_TIME seconds (TUMBLE_TIME_REDUCED with reduced motion). The drift is quick at first (an ease-out,
// so she clears the rim before she has dropped far), the height a small pop up and then a fall that speeds up, and she
// is never drawn under the ground on the way (the height is held at least at the ground under her). A soft roll
// (cat.rotation.z, if the cat has one) sways and settles to 0; with reduced motion the time is halved, the pop and
// the roll are smaller. At the end she is exactly on the ground at `to`, perchY 0, and update() returns true from then
// on (and before any start()).
//
// WHAT THE RUNNER DOES (src/trials/runner.js): the traversal must be stopped first (it would put her back on her hop's
// arc), then each frame AFTER player.update: tumble.update(dt); player.perchY = tumble.perchY; player.halt(). update()
// writes her whole position, so whatever player.update did to it is gone again. player.js draws her at ground.y + perchY, so with
// perchY 0 at the end she stands on the ground. Avatar posing writes rotation.z after this, so the roll shows only if
// the runner calls update after the pose; it is decoration either way.

/** @typedef {import('../types/trials.js').TrialVec3} TrialVec3 */
/** @typedef {import('../types/trialhazards.js').FlatDir} FlatDir */
/** @typedef {import('../types/trialhazards.js').TumbleGround} TumbleGround */
/** @typedef {import('../types/trialhazards.js').TumbleCat} TumbleCat */
/** @typedef {import('../types/trialhazards.js').Tumble} Tumble */

export const TUMBLE_TIME = 1.0; // s (the spec's limit: 1.2)
export const TUMBLE_TIME_REDUCED = 0.5; // s (limit 0.6)
export const MAX_DRIFT = 3.5; // m: how far she may drift looking for the ground below
export const CLEAR = 0.6; // m: past the rim she fell over, when the ground there is the same
const STEP = 0.1; // m: the search's step
const SAME = 0.05; // m: two grounds this close are the same height
const POP = 0.3; // m: the little pop up as she is knocked
const ROLL = 0.5; // rad
const REDUCED = 0.4; // the pop and roll's share with reduced motion

/**
 * Along one flat direction from `from`: the lowest ground within MAX_DRIFT and the nearest distance it is found at.
 * @param {TumbleGround} ground @param {TrialVec3} from @param {number} dx @param {number} dz
 */
function lowestAlong(ground, from, dx, dz) {
  let y = ground.y(from.x, from.z);
  let d = 0;
  for (let s = STEP; s <= MAX_DRIFT + 1e-9; s += STEP) {
    const g = ground.y(from.x + dx * s, from.z + dz * s);
    if (g < y - SAME) { y = g; d = s; }
  }
  return { y, d };
}

/**
 * Where a fall from `from` lands (see the top of this file): a point on the ground.
 * @param {TumbleGround} ground
 * @param {TrialVec3} from
 * @param {FlatDir | null | undefined} away
 * @returns {TrialVec3}
 */
export function fallPoint(ground, from, away) {
  const below = ground.y(from.x, from.z);
  const len = away ? Math.hypot(away.x, away.z) : 0;
  const all = lowestOverall(ground, from);
  let best = all;
  let given = false;
  if (len > 1e-9 && away) {
    const dx = away.x / len, dz = away.z / len;
    const a = lowestAlong(ground, from, dx, dz);
    // that way, when it reaches the lowest ground near (a lower roof on the way is no landing: the slates are walled in,
    // roofsplan.js VOID), or (where nothing near is lower) straight down with a drift along it
    if ((a.y < below - SAME && a.y <= all.y + SAME) || !(all.y < below - SAME)) { best = { ...a, dx, dz }; given = true; }
  }
  if (best.d === 0 && !given) return { x: from.x, y: below, z: from.z };
  // a little further, if the ground there is the same
  for (const extra of [CLEAR, CLEAR / 2]) {
    const x = from.x + best.dx * (best.d + extra), z = from.z + best.dz * (best.d + extra);
    const g = ground.y(x, z);
    if (Math.abs(g - best.y) <= SAME) return { x, y: g, z };
  }
  const x = from.x + best.dx * best.d, z = from.z + best.dz * best.d;
  return { x, y: ground.y(x, z), z };
}

/** The lowest ground near `from` in 16 directions (the nearest wins a tie; east first). @param {TumbleGround} ground @param {TrialVec3} from */
function lowestOverall(ground, from) {
  let best = { y: ground.y(from.x, from.z), d: 0, dx: 1, dz: 0 };
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8;
    const dx = Math.cos(a), dz = -Math.sin(a);
    const r = lowestAlong(ground, from, dx, dz);
    if (r.y < best.y - SAME || (Math.abs(r.y - best.y) <= SAME && r.d < best.d)) best = { ...r, dx, dz };
  }
  return best;
}

/**
 * The soft tumble (see the top of this file).
 * @param {TumbleCat} cat
 * @param {TumbleGround} ground
 * @param {{ reducedMotion?: boolean }} [opts]
 * @returns {Tumble}
 */
export function createTumble(cat, ground, { reducedMotion = false } = {}) {
  const duration = reducedMotion ? TUMBLE_TIME_REDUCED : TUMBLE_TIME;
  const amp = reducedMotion ? REDUCED : 1;
  const from = { x: 0, y: 0, z: 0 };
  /** @type {TrialVec3} */
  let to = { x: 0, y: 0, z: 0 };
  let time = 0;
  let active = false;
  let perchY = 0;

  /** @param {number} x @param {number} y @param {number} z */
  function place(x, y, z) {
    const p = cat.position;
    if (p.set) p.set(x, y, z);
    else { p.x = x; p.y = y; p.z = z; }
  }

  return {
    get active() { return active; },
    get to() { return { ...to }; },
    get perchY() { return perchY; },
    duration,
    start(p, away) {
      from.x = p.x; from.y = p.y; from.z = p.z;
      to = fallPoint(ground, from, away);
      time = 0;
      active = true;
      perchY = Math.max(0, from.y - ground.y(from.x, from.z));
    },
    update(dt) {
      if (!active) return true;
      time = Math.min(duration, time + (dt > 0 ? dt : 0));
      const w = time / duration;
      if (w >= 1) {
        place(to.x, to.y, to.z);
        if (cat.rotation) cat.rotation.z = 0;
        perchY = 0;
        active = false;
        return true;
      }
      const m = 1 - (1 - w) * (1 - w) * (1 - w); // the drift: quick at first
      const x = from.x + (to.x - from.x) * m;
      const z = from.z + (to.z - from.z) * m;
      const under = ground.y(x, z);
      const y = Math.max(under, from.y + (to.y - from.y) * w * w + POP * amp * 4 * w * (1 - w));
      place(x, y, z);
      if (cat.rotation) cat.rotation.z = ROLL * amp * Math.sin(Math.PI * w) * Math.sin(3 * Math.PI * w);
      perchY = y - under;
      return false;
    },
  };
}
