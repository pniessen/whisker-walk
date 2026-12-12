// THE LEAP: one shared way to take the cat from where she stands onto (or down off) something, along a short arc,
// instead of putting her there in one frame (playtester, 2026-12-07: she "teleports" into the ride). Used by the
// Fairground's rides (src/fairlive.js); any seat, perch or vehicle can use it.
//
// A leap has NO pre-crouch (the jump rule: jumps stay instant) and is drawn with the existing jump poses: the caller
// puts `leap.dur` into session.climbT (avatar.js plays the pounce pose and the landing thump off it) and the leap's
// rise and reach into session.leapArc (game/jumpclock.js picks the kind of jump from it: up, across or down).
// The TARGET MAY MOVE (a gondola, a coaster car): step() is handed where the target is NOW, and the leap lerps toward
// that, so she lands in the seat wherever the seat has got to. The path never goes below the ground (`floor`).
// Reduced motion: no arc and no pose, a quick slide (SLIDE_TIME) along the straight line.
// Pure and allocation-free after createLeap(); no clock, no random number.

export const LEAP_MIN = 0.3;     // s: the shortest leap with motion
export const LEAP_MAX = 0.5;     // s: the longest
export const SLIDE_TIME = 0.15;  // s: reduced motion's quick slide

/** How long a leap takes: about a third of a second, a little longer for a long or a high one. @param {number} reach metres along the ground @param {number} rise metres up (negative: down) @param {boolean} [reduced] @returns {number} */
export function leapDuration(reach, rise, reduced = false) {
  if (reduced) return SLIDE_TIME;
  return Math.min(LEAP_MAX, Math.max(LEAP_MIN, 0.26 + 0.07 * reach + 0.05 * Math.abs(rise)));
}

/** How high above the straight line the arc peaks. @param {number} reach @param {number} rise @returns {number} */
export const leapPeak = (reach, rise) => Math.min(0.7, 0.18 + 0.1 * reach + 0.06 * Math.max(0, rise));

/** @typedef {{ x: number, y: number, z: number }} Pt */

export function createLeap() {
  const L = { on: false, u: 0, dur: LEAP_MIN, x0: 0, y0: 0, z0: 0, peak: 0, reduced: false, yaw: 0, turns: false };
  return {
    state: L,
    /** Begin a leap from the cat's world position to the target's (world). @param {Pt} from @param {Pt} to @param {boolean} [reduced] @returns {{ dur: number, dx: number, dy: number, dz: number }} the leap's duration and rise and reach, for the pose */
    start(from, to, reduced = false) {
      const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
      const reach = Math.hypot(dx, dz);
      L.on = true; L.u = 0; L.reduced = reduced;
      L.x0 = from.x; L.y0 = from.y; L.z0 = from.z;
      L.dur = leapDuration(reach, dy, reduced);
      L.peak = reduced ? 0 : leapPeak(reach, dy);
      L.turns = reach > 0.05; // false on a (near) straight-up leap: there is no way to face, so callers leave her as she is
      L.yaw = L.turns ?Math.atan2(dx, dz) + Math.PI : 0; // the cat's nose is her -z (cat/model.js), as player.js turns her
      return { dur: L.dur, dx, dy, dz };
    },
    /** Advance by dt toward the target as it is now; writes the cat's world position to `out`. `floor(x, z)` is the ground's height. @param {number} dt @param {Pt} to @param {(x: number, z: number) => number} floor @param {Pt} out @returns {boolean} true on the frame she lands (out is then exactly the target) */
    step(dt, to, floor, out) {
      if (!L.on) return false;
      L.u = Math.min(1, L.u + (dt > 0 ? dt : 0) / L.dur);
      const u = L.u;
      const k = L.reduced ? u * u * (3 - 2 * u) : u;           // an arc is its own ease; a slide eases in and out
      out.x = L.x0 + (to.x - L.x0) * k;
      out.z = L.z0 + (to.z - L.z0) * k;
      const lift = 4 * L.peak * u * (1 - u);
      out.y = L.y0 + (to.y - L.y0) * k + lift;
      if (u >= 1) { L.on = false; out.x = to.x; out.y = to.y; out.z = to.z; return true; }
      const g = floor(out.x, out.z);
      if (out.y < g) out.y = g;
      return false;
    },
    /** The way she faces on the way (toward where she is going). @returns {number} */
    get yaw() { return L.yaw; },
    /** Whether this leap has a way to face: only then does a caller set `yaw`. @returns {boolean} */
    get turns() { return L.turns; },
    cancel() { L.on = false; },
  };
}
