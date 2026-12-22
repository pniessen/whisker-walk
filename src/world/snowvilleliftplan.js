// =============================================================================
// SNOWVILLE'S CHAIRLIFT: THE PLAN (cat ski area, slice 2; behind ?skihill=1). Pure (no THREE, no clock, no Math.random, no ground: heights here are metres ABOVE the snow, the drawing and the
// live add the hill's snow). North is -z, metres. One cable loop: the UP line at x 4 from the bottom station (z -45.4) to the top (z -90.2), a half turn round the top wheel, the DOWN line at x 6.2,
// and a half turn round the bottom wheel. Eight chairs hang on the loop. Chair 0 is the one the loop stops for: when she is near the red mat a chair slows and WAITS at the bottom, there is nothing
// to time. The ride is world/pathride.js's open run on the UP line (steady 1.8 m/s, slower for the last metres, no steering): about 27 seconds. Nothing is saved.
// =============================================================================

const smooth = (/** @type {number} */ t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

export const LIFT = Object.freeze({
  xUp: 4, xDown: 6.2, hubX: 5.1, r: 1.1, // the two lines, the wheels' middle, and the wheels' radius (the half turn)
  zBot: -45.4, zTop: -90.2, // where the up line starts and ends
});
export const LIFT_LEN = LIFT.zBot - LIFT.zTop; // 44.8 m of up line
export const TURN_LEN = Math.PI * LIFT.r;
export const LOOP_LEN = 2 * LIFT_LEN + 2 * TURN_LEN;
export const CHAIRS = 8;
export const CHAIR_GAP = LOOP_LEN / CHAIRS; // metres between chairs: the next one is never more than about seven seconds off
export const SPEED = 1.8; // m/s: the cable's, and the ride's
export const SLOW_ZONE = 6; // the last metres of the up line, where the chair eases down to ARRIVE_SPEED
export const ARRIVE_SPEED = 0.7;
export const HANG = 1.35; // metres from the cable to the seat
export const STOP_DECEL = 0.8; // m/s^2 when the loop slows for a chair to wait
export const SPEC = Object.freeze({ id: 'chair', vMin: 0.5, vMax: SPEED, laneHalf: 0, loop: false, bumpers: false, accel: 0, ease: 0, latSpeed: 0, stops: Object.freeze([]) }); // no steering: the stick does nothing, the speed is the cable's
export const UP_PATH = Object.freeze([Object.freeze({ x: LIFT.xUp, z: LIFT.zBot }), Object.freeze({ x: LIFT.xUp, z: LIFT.zTop })]);
/** The ride's first state: the waiting chair at the bottom, at rest. */
export const START = Object.freeze({ s: 0, v: 0, lat: 0, dir: 1, x: LIFT.xUp, z: LIFT.zBot, heading: Math.PI, stop: null, dwell: 0, lastStop: null });

// ---- the cable's height over the snow ----------------------------------------------------------------------------------------------------------
/** The cable's height above the snow at `along` metres from the start of a line: low at the stations (the seat is at knee height there), high between. */
export const gripAbove = (/** @type {number} */ along) => 1.85 + 1.7 * smooth(Math.min(along, LIFT_LEN - along) / 12);
/** The seat's height above the snow at `along` metres up the line. */
export const seatAbove = (/** @type {number} */ along) => gripAbove(along) - HANG;
export const SEAT_SIDE = 0.22; // she sits this far to the left of the chair's middle (a second cat sits to her right: coop/seatpillion.js)

/** Where chair-loop distance `u` is: { x, z, heading (the way it travels), above (the cable over the snow), line }. u wraps. */
export function loopPoint(/** @type {number} */ u) {
  const v = ((u % LOOP_LEN) + LOOP_LEN) % LOOP_LEN;
  const R = LIFT.r;
  if (v <= LIFT_LEN) return { x: LIFT.xUp, z: LIFT.zBot - v, heading: Math.PI, above: gripAbove(v), line: /** @type {'up' | 'top' | 'down' | 'bottom'} */ ('up') };
  const t = v - LIFT_LEN;
  if (t <= TURN_LEN) { const a = t / R; return { x: LIFT.hubX - R * Math.cos(a), z: LIFT.zTop - R * Math.sin(a), heading: Math.atan2(Math.sin(a), -Math.cos(a)), above: gripAbove(LIFT_LEN), line: 'top' }; }
  const d = t - TURN_LEN;
  if (d <= LIFT_LEN) return { x: LIFT.xDown, z: LIFT.zTop + d, heading: 0, above: gripAbove(LIFT_LEN - d), line: 'down' };
  const a = (d - LIFT_LEN) / R;
  return { x: LIFT.hubX + R * Math.cos(a), z: LIFT.zBot + R * Math.sin(a), heading: Math.atan2(-Math.sin(a), Math.cos(a)), above: gripAbove(0), line: 'bottom' };
}

/** How far chair `i` (of CHAIRS, the one at loop position `u` for chair 0) still has to go to reach the bottom station (loop distance 0). */
export const toStation = (/** @type {number} */ u, /** @type {number} */ i) => { const p = ((u + i * CHAIR_GAP) % LOOP_LEN + LOOP_LEN) % LOOP_LEN; return (LOOP_LEN - p) % LOOP_LEN; };
/** The nearest chair to the station: { i, d }. */
export function nextChair(/** @type {number} */ u) {
  let best = { i: 0, d: Infinity };
  for (let i = 0; i < CHAIRS; i++) { const d = toStation(u, i); if (d < best.d) best = { i, d }; }
  return best;
}

// ---- the places ------------------------------------------------------------------------------------------------------------------------------------
export const MAT = Object.freeze({ x: LIFT.xUp, z: -43.0, w: 2.4, d: 1.4 }); // the red mat: stand here and the waiting chair is yours
export const BOARD_REACH = 4.6; // metres from the mat's middle (or the waiting chair) from which "Ride the lift" is offered: generous, any side
export const NEAR_MAT = 13; // the loop slows for a chair to wait when she is this near the mat
export const COMING_REACH = 7; // "Your chair is coming round" shows this near
export const TOWERS = Object.freeze([-55, -67, -79].map((z) => Object.freeze({ x: LIFT.hubX, z, along: LIFT.zBot - z })));
/** Where she is set down at the top (the summit flat, north of the wheel, clear of the hut and the firs). */
export const TOP_SPOTS = Object.freeze([{ x: 4.0, z: -92.6 }, { x: 2.7, z: -92.4 }, { x: 5.4, z: -92.6 }].map((p) => Object.freeze(p)));
/** Where "Back to the lodge" sets her down: on the base path by the lodge porch. */
export const HOME_SPOTS = Object.freeze([{ x: -9.2, z: -35.7 }, { x: -7.6, z: -35.7 }, { x: -10.8, z: -35.5 }].map((p) => Object.freeze(p)));
export const BOOTHS = Object.freeze([{ x: 8.9, z: -45.4, r: 1.1 }, { x: 8.9, z: -90.2, r: 1.1 }].map((p) => Object.freeze(p))); // the bottom and top stations' little cabins (east of the wheels)

/** Everything solid on the lift: the wheels' hubs, the towers and the two cabins. */
export function liftColliders() {
  return [
    { x: LIFT.hubX, z: LIFT.zBot, r: 0.3 }, { x: LIFT.hubX, z: LIFT.zTop, r: 0.3 },
    ...TOWERS.map((t) => ({ x: t.x, z: t.z, r: 0.3 })),
    ...BOOTHS.map((b) => ({ x: b.x, z: b.z, r: b.r })),
  ];
}
