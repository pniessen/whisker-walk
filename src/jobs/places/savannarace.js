// THE GAZELLE RACE (job D): a one-line sprint with a rubber band and no loss. A pure mover (no THREE, no clock, no random number), read by the jobs chunk through registerMover.
// The gazelle waits at the start pole until she comes near, then runs the 40 m line to the finish pole. Its pace follows the gap: faster when she is ahead, slower when she is behind, so the
// two stay close, and it can never be slow enough to take long (MIN) nor fast enough to be out of reach (MAX). At the pole it waits for her a few seconds, and then the race is over: both
// have won. Standing still, walking or sprinting all end the same way, well inside a minute.
export const RACE = Object.freeze({ MIN: 1.8, BASE: 3.4, MAX: 6, K: 0.35, START_R: 5, WAIT: 4, END_R: 6, MAX_SECS: 40 });
const MAX_DT = 0.1;
const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.max(lo, Math.min(hi, v));

/** The gazelle's pace when the cat is `gap` metres ahead of it along the line (negative: behind). */
export const racePace = (/** @type {number} */ gap) => clamp(RACE.BASE + RACE.K * gap, RACE.MIN, RACE.MAX);

/** @param {{ from: { x: number, z: number }, to: { x: number, z: number } }} spec the start and the finish of the line */
export function raceMover({ from, to }) {
  const len = Math.hypot(to.x - from.x, to.z - from.z), dx = (to.x - from.x) / len, dz = (to.z - from.z) / len;
  const along = (/** @type {{ x: number, z: number }} */ p) => (p.x - from.x) * dx + (p.z - from.z) * dz;
  return {
    init() { return { x: from.x, z: from.z, s: 0, mode: 'wait', started: false, done: false, t: 0, held: 0, v: 0 }; },
    step(/** @type {{ x: number, z: number, s: number, mode: string, started: boolean, done: boolean, t: number, held: number, v: number }} */ s, /** @type {{ x: number, z: number }} */ cat, /** @type {number} */ dt) {
      dt = Math.min(dt, MAX_DT);
      if (s.done) return { ...s };
      const n = { ...s };
      const a = along(cat);
      if (!s.started) {
        if (Math.hypot(cat.x - from.x, cat.z - from.z) > RACE.START_R && a < 1) return n; // it waits at the pole for her
        n.started = true;
      }
      n.t = s.t + dt;
      if (s.s < len) {
        const v = n.t > RACE.MAX_SECS ? RACE.MAX : racePace(a - s.s); // (a rubber band, and a ceiling on the whole race)
        n.v = v; n.mode = 'run';
        n.s = Math.min(len, s.s + v * dt);
        n.x = from.x + dx * n.s; n.z = from.z + dz * n.s;
        return n;
      }
      n.v = 0; n.mode = 'finish';
      n.held = s.held + dt;
      if (n.held >= RACE.WAIT || a >= len - RACE.END_R) n.done = true; // she arrived, or it has waited long enough: both win
      return n;
    },
  };
}
