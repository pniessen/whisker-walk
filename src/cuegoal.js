// THE GOAL PLACES' PILLAR (on by default, ?cues=0 turns it off; docs/superpowers/specs/2026-12-08-cue-language-design.md). A place with its own "go here" mark (the Moon's ring, a lantern's
// light, a race's next hoop) shows the one shared Pillar instead. This is only the doorway: the mark (cuegoallive.js) is fetched with the flag on, so a staged
// place carries next to nothing of it in its own download (test/lazybuild.test.js holds each one to its total).
import { cuesOn } from './cues.js';
import { note } from './diagnostics.js';

/** @typedef {{ x: number, y?: number, z: number }} Pt */
/** @typedef {{ add(o: unknown): unknown, children?: readonly unknown[] }} GoalScene */
/** @typedef {{ update(dt: number, at: Pt | null | undefined, cat?: Pt | null, busy?: unknown): void, readonly shown: boolean, dispose(): void }} GoalMark */
/** `up`: the Pillar's code is in. A caller hides its own ring or column only then, so a failed download leaves the old mark. @typedef {GoalMark & { readonly up: boolean }} GoalDoor */

let noted = false;
/** @type {Promise<typeof import('./cuegoallive.js')> | null} */ let marks = null;
/** The mark's code (one fetch however many places ask; a failed one is forgotten, so the next place tries again). */
export const loadMarks = () => (marks ??= import('./cuegoallive.js').catch((err) => { marks = null; throw err; }));

/** @param {GoalScene} scene @param {{ rank?: number, onUp?: () => void }} [o] onUp: once, when the mark is in. @returns {GoalDoor | null} null with ?cues=0 */
export function goalPillar(scene, { rank = 0, onUp } = {}) {
  if (!cuesOn()) return null;
  let real = /** @type {GoalMark | null} */ (null), gone = false;
  loadMarks().then((m) => { if (!gone) { real = m.goalMarkNow(scene, rank); onUp?.(); } }, (err) => { if (!noted) note('area', err); noted = true; }); // no network: no mark, and the old one stays
  return {
    get up() { return !!real; },
    get shown() { return !!real?.shown; },
    update: (dt, at, cat, busy) => real?.update(dt, at, cat, busy),
    dispose() { gone = true; real?.dispose(); },
  };
}
