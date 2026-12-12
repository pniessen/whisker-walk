// Light the Lights, the walk's side (docs/superpowers/specs/2026-12-03-light-the-lights-design.md, sections 9 and 10; the rules are in
// src/holidaylights.js). The walk marks a spark per kind in its award log (so a resume keeps them: log.entries / log.restore), counts at
// most SPARKS_A_WALK of them at walk end and gives them to the place she walked, only inside the Winter Lights window and while the Settings
// holiday choice is not Off.
//
//   markSpark(log, e)            the discovery bus handler's one call (game/walkevents.js): a counted award marks its kind
//   startWinterLights({...})     the walk's tracker, or null when the lights are not on: { lit, finish(), lines(), result }
//   winterLitFor(state, area, pick, now)   the place's lit thirds 0..3 now, or null when the lights are not on (the decor reads it)
//   takeRipple(areaId)           true once, on the walk after the place became fully lit this page-session (the tree ripple)
import { holidayYear } from '../holidays.js';
import { phrase } from '../clanphrases.js';
import { holidayKey } from '../foundwear/holidaywear.js';
import { litThirds, sparkKind, SPARK_KINDS, SPARKS_A_WALK } from '../holidaylights.js';

const SPARK = 'winter-spark-';
const START = 'winter-start-';
// The six places with a story whose saved `step` counts as a spark when it moves on in a walk.
const STORY_PLACES = Object.freeze(/** @type {const} */ (['reef', 'moon', 'crystal', 'snowville', 'treehouse', 'jungle']));
const MAX_STEP = 9;

/** The discovery bus handler's call: a counted award marks its kind on this walk's log. @param {{ mark(key: string): void }} log @param {{ type?: string, key?: string, repeat?: boolean }} e */
export function markSpark(log, e) {
  const kind = sparkKind(e);
  if (kind) log.mark(SPARK + kind);
}

/** Are the lights on: inside the Winter Lights window and the decor not Off. @param {string} pick @param {Date} now */
export const winterOn = (pick, now = new Date()) => pick !== 'off' && holidayYear('winter', now) !== null;

/** @param {{ holidayFinds?: Record<string, unknown> }} state @param {string} area @param {string} pick @param {Date} [now] @returns {number | null} */
export function winterLitFor(state, area, pick, now = new Date()) {
  const year = holidayYear('winter', now);
  return pick === 'off' || year === null ? null : litThirds(state.holidayFinds?.[holidayKey('winter', year)], area);
}

// The winter piece's name by bit (the same order as src/foundwear/holidaywear.js).
const pieceName = (/** @type {number} */ bit) => [phrase('wear.lanterncharm.name'), phrase('wear.snowcap.name'), phrase('wear.lightscarf.name'), phrase('wear.startopper.name')][bit] ?? '';

const rippling = new Set();
/** @param {string} areaId */
export function takeRipple(areaId) { return rippling.delete(areaId); }

/** @typedef {{ lit: number, newPieces: number[], full: boolean }} WinterResult */
/** @typedef {{ lit: number, result: WinterResult | null, finish(): WinterResult, lines(): string[] }} WinterLights */

/**
 * @param {{ areaId: string, progression: ReturnType<typeof import('../progression.js').createProgression>, log: ReturnType<typeof import('../discoveries.js').createDiscoveryLog>, pick: string, now?: Date }} o
 * @returns {WinterLights | null}
 */
export function startWinterLights({ areaId, progression, log, pick, now = new Date() }) {
  const lit = winterLitFor(progression.state, areaId, pick, now);
  if (lit === null) return null;
  // Each story place's step at the walk's start: noted in the log the first time (a resume finds it there, so a step taken before
  // the pause still counts).
  /** @type {Record<string, number>} */
  const start = {};
  for (const p of STORY_PLACES) {
    const marked = [...Array(MAX_STEP + 1).keys()].find((s) => log.count(`${START}${p}-${s}`) > 0);
    start[p] = marked ?? Math.min(MAX_STEP, Number(progression.state[p]?.step) || 0);
    if (marked === undefined) log.mark(`${START}${p}-${start[p]}`);
  }
  const tracker = {
    lit,
    result: /** @type {{ lit: number, newPieces: number[], full: boolean } | null} */ (null),
    // Walk end (once): the story step, then the walk's sparks (at most three) go to this place.
    finish() {
      if (tracker.result) return tracker.result;
      if (STORY_PLACES.some((p) => (Number(progression.state[p]?.step) || 0) > start[p])) log.mark(`${SPARK}story`);
      const count = Math.min(SPARKS_A_WALK, SPARK_KINDS.filter((k) => log.count(SPARK + k) > 0).length);
      tracker.result = count > 0 ? progression.recordWinterSparks(areaId, count, now) : { lit: 0, newPieces: [], full: false };
      if (tracker.result?.full) rippling.add(areaId);
      return tracker.result;
    },
    // The summary's words: the lights lit here, then each piece earned.
    lines() {
      const r = tracker.result;
      if (!r) return [];
      return [...(r.lit > 0 ? [phrase('winter.lit', r.lit)] : []), ...r.newPieces.map((bit) => phrase('winter.piece', pieceName(bit)))];
    },
  };
  return tracker;
}
