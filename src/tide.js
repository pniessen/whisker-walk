// THE TIDE: one small leaf module (no THREE, no clock of its own, no other import), so a place that wants the tide does not pull a place's whole download in with it.
// Tidepool Cove reads it first; the Mangrove is meant to reuse it. The owner's answer to the design's question D2/D3 (2026-12-21): the tide is REAL, so it drifts about
// 50 minutes a day against the clock and 07:00 on one day is not 07:00 on the next, and two friends in two time zones see the same sea.
//
// `tideAt(hours)` is the Lighthouse's own function (src/world/lighthousetide.js, `TD.period` 12.42 h and `TD.high` 6.2): 1 at high water, 0 at low. The only new thing is what
// is fed to it: HOURS SINCE THE EPOCH (`Date.getTime() / 3.6e6`), not the hour of the local day, which would show the same sea at the same hour every day. test/tide.test.js holds
// the two functions equal. A place reads the level ONCE when a walk starts and holds it for the walk (the sea never rises under a cat).

/** The tide's rhythm: a full cycle in 12.42 hours, high water at 6.2 hours on the clock it is fed. */
export const TIDE = Object.freeze({ period: 12.42, high: 6.2 });

const TAU = Math.PI * 2;

/** The tide, 1 at high water and 0 at low, from a number of hours. Pure. */
export const tideAt = (/** @type {number} */ hours) => 0.5 + 0.5 * Math.cos(((hours - TIDE.high) / TIDE.period) * TAU);

/** The tide at an instant: `ms` is milliseconds since the epoch (a `Date.getTime()`). The same number in every time zone. Pure. */
export const tideLevelAt = (/** @type {number} */ ms) => tideAt(ms / 3.6e6);

/** A level a caller may hand in (a test, a picture): finite numbers clamp to 0..1, anything else is no level (null). */
export function cleanLevel(/** @type {unknown} */ v) {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : null;
}

/** Where the water's edge is along an axis: `low` at low water, `high` at high water, straight between (the sea's edge moves, the ground does not). Pure. */
export const shoreBetween = (/** @type {number} */ level, /** @type {number} */ low, /** @type {number} */ high) => low + (high - low) * level;
