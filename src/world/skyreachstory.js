// SKYREACH: WISP'S STORY, THE GUIDANCE (slice 4, docs/superpowers/specs/2026-12-09-skyreach-design.md sections 6 and 11). Pure maths, no THREE, no clock of its own: the life (skyreachlife.js) asks it two things each frame.
//   * WANT: Wisp wants to float up and make a rainbow, and she is too small. (Her first lines, skyreachwords.js.)
//   * PATH: `goalOf` is the one next thing to do, wherever she stands (hello, a sky-flower, the pad, the bell, the pad home, the last hello). The life draws a soft beam of light over it.
//   * HELP: when nothing has moved on for HINT_SEC seconds, `hintLine` is a kind line saying what to do next and what to press; it comes round again every HINT_SEC and gets plainer the second time.
// The story ends when she tells Wisp about the rainbow after the bell (`done`); nothing is saved: each walk starts again.
import { phrase } from '../clanphrases.js';
import * as P from './skyreachplan.js';

export const HINT_SEC = 18;

/** @typedef {'hello' | 'flower' | 'pad' | 'bell' | 'home' | 'finish'} GoalKind */
/** @typedef {{ kind: GoalKind, x: number, z: number }} Goal */

const near = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * The next thing to do, from where she stands (null while she flies, while Wisp is up in the sky, or once the story is told).
 * @param {{ got: boolean[], rung: boolean, riseT: number }} story @param {{ met: boolean, done: boolean }} guide @param {{ x: number, z: number } | null | undefined} at
 * @returns {Goal | null}
 */
export function goalOf(story, guide, at) {
  if (!at || guide.done || story.riseT >= 0) return null;
  const isl = P.islandAt(at.x, at.z);
  if (!isl) return null;
  const left = P.FLOWER_SPOTS.filter((_, i) => !story.got[i]);
  if (isl.id === 'B') return story.rung || left.length > 0 ? { kind: 'home', x: P.PAD_B.x, z: P.PAD_B.z } : { kind: 'bell', x: P.BELL_SPOT.x, z: P.BELL_SPOT.z };
  if (story.rung) return { kind: 'finish', x: P.WISP_SPOT.x, z: P.WISP_SPOT.z };
  if (left.length === 0) return { kind: 'pad', x: P.PAD_A.x, z: P.PAD_A.z };
  if (!guide.met) return { kind: 'hello', x: P.WISP_SPOT.x, z: P.WISP_SPOT.z };
  const next = [...left].sort((a, b) => near(at, a) - near(at, b))[0];
  return { kind: 'flower', x: next.x, z: next.z };
}

/** The kind line for a goal; `again` is how many times it has been said already (from the second time it names the beam). @param {GoalKind} kind @param {number} again */
export function hintLine(kind, again) {
  const plain = again > 0;
  switch (kind) {
    case 'hello': return plain ? phrase('skyreach.hint.hello.plain') : phrase('skyreach.hint.hello');
    case 'flower': return plain ? phrase('skyreach.hint.flower.plain') : phrase('skyreach.hint.flower');
    case 'pad': return plain ? phrase('skyreach.hint.pad.plain') : phrase('skyreach.hint.pad');
    case 'bell': return plain ? phrase('skyreach.hint.bell.plain') : phrase('skyreach.hint.bell');
    case 'home': return plain ? phrase('skyreach.hint.home.plain') : phrase('skyreach.hint.home');
    case 'finish': return plain ? phrase('skyreach.hint.finish.plain') : phrase('skyreach.hint.finish');
    default: return '';
  }
}

/** A short key for "has anything moved on": a change in it restarts the idle count. @param {Goal | null} goal @param {{ got: boolean[], rung: boolean }} story @param {boolean} done */
export const progressKey = (goal, story, done) => `${goal?.kind ?? '-'}|${story.got.filter(Boolean).length}|${story.rung ? 1 : 0}|${done ? 1 : 0}`;
