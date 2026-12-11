// One thing on the E button (clarity pass). While a job, story or errand step is open and its target is within reach, the walk's other offers
// (a stray's nose, an acorn, a mark, a nap) and other systems' tips keep quiet; they are back the moment the step is done or she walks away.
export const STEP_NEAR = 5; // metres

/** @typedef {{ x: number, z: number }} Spot */
/** @typedef {{ near?(at: Spot, button?: boolean): boolean }} Asks */
/** @typedef {{ job?: Asks | null, story?: Asks | null, errands?: Asks | null, quest?: { state: string, target?: unknown } | null, farm?: { jobs?: { objective?(): { target?: unknown } | null | undefined } | null } | null }} Walk */

export const nearAny = (/** @type {Spot} */ at, /** @type {unknown[]} */ points) =>
  points.some((p) => !!p && Math.hypot(/** @type {Spot} */ (p).x - at.x, /** @type {Spot} */ (p).z - at.z) <= STEP_NEAR);

// `own`: the place's own mission already offers a line here. A place job answers with its own reach (jobs/shared.js HUSH).
// `button`: only the claims that want the E button itself (a race's or a hop course's hoops are run through, so they do not).
export function stepNear(/** @type {Walk} */ s, /** @type {Spot} */ at, /** @type {unknown} */ own, button = false) {
  return !!(own || s.job?.near?.(at) || s.story?.near?.(at) || s.errands?.near?.(at, button)
    || nearAny(at, [s.quest?.state === 'active' ? s.quest.target : null, s.farm?.jobs?.objective?.()?.target]));
}
