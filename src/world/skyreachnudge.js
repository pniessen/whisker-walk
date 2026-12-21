// SKYREACH: THE GUIDANCE NUDGES (slice 4, docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md section 4: want, then path, then help, words last; no toast stream).
// Pure rules, no THREE and no clock but the walk's seconds; skyreachlife.js asks them every frame. Nothing is saved: a walk starts again.
//   * WANT: Wisp wriggles (a little hop and a hello) when the cat first comes near (skyreachlife.js).
//   * PATH: once she has said hello, Wisp drifts a short way toward the next thing to do and waits there: the next flower, the pad, the bell.
//   * HELP: if the cat has not got any closer to it (or pressed anything) for HELP.sparkleSec, a puff of sparkles rises from it, every HELP.repeatSec; after HELP.wordsSec
//     one plain line says where, once for each thing. Getting closer, or any press, starts the wait again.
import * as P from './skyreachplan.js';

export const HELP = Object.freeze({ sparkleSec: 18, repeatSec: 9, wordsSec: 40, lean: 1.8, wriggleAt: 9, closer: 1.5 }); // seconds and metres

/** @typedef {{ got: boolean[], rung: boolean }} StoryLike */
/** @typedef {{ kind: 'flower' | 'pad' | 'bell', x: number, z: number, key: string }} Target */

const onB = (/** @type {{ x: number }} */ at) => at.x > (P.ISLAND_A.x + P.ISLAND_A.rx + P.ISLAND_B.x - P.ISLAND_B.rx) / 2;
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** The next thing to do from where she stands, or null once the story is told. @param {StoryLike} story @param {{ x: number, z: number }} at @returns {Target | null} */
export function targetFor(story, at) {
  if (story.rung) return null;
  const have = story.got.filter(Boolean).length;
  const b = onB(at);
  if (have === 3) return b ? { kind: 'bell', x: P.BELL_SPOT.x, z: P.BELL_SPOT.z, key: 'bell' } : { kind: 'pad', x: P.PAD_A.x, z: P.PAD_A.z, key: 'pad-a' };
  if (b) return { kind: 'pad', x: P.PAD_B.x, z: P.PAD_B.z, key: 'pad-b' }; // glided over early: the flowers are back on A
  let best = -1;
  P.FLOWER_SPOTS.forEach((f, i) => { if (!story.got[i] && (best < 0 || dist(at, f) < dist(at, P.FLOWER_SPOTS[best]))) best = i; });
  const f = P.FLOWER_SPOTS[best];
  return { kind: 'flower', x: f.x, z: f.z, key: `flower-${best}` };
}

/** Where Wisp waits: home, or HELP.lean metres toward the target once she has met the cat. @param {Target | null} target @param {boolean} met */
export function wispSpot(target, met) {
  const home = P.WISP_SPOT;
  if (!target || !met) return { x: home.x, z: home.z };
  const d = dist(target, home) || 1;
  const k = Math.min(1, HELP.lean / d);
  return { x: home.x + (target.x - home.x) * k, z: home.z + (target.z - home.z) * k };
}

export function createNudge() {
  let key = '';
  let best = Infinity; // the closest she has been to this target
  let idle = 0;
  let sparkled = -1; // the idle second the last sparkle was at
  /** @type {Set<string>} */ const worded = new Set();
  return {
    get idle() { return idle; },
    /** Any press starts the wait again. */
    reset() { idle = 0; sparkled = -1; },
    /** @param {number} dt @param {Target | null} target @param {{ x: number, z: number }} at @returns {{ sparkle: boolean, words: Target['kind'] | null }} */
    step(dt, target, at) {
      if (!target) { idle = 0; return { sparkle: false, words: null }; }
      const d = dist(at, target);
      if (target.key !== key) { key = target.key; best = d; idle = 0; sparkled = -1; }
      if (d < best - HELP.closer) { best = d; idle = 0; sparkled = -1; }
      idle += dt;
      let sparkle = false;
      if (idle >= HELP.sparkleSec && (sparkled < 0 || idle - sparkled >= HELP.repeatSec)) { sparkle = true; sparkled = idle; }
      /** @type {Target['kind'] | null} */ let words = null;
      if (idle >= HELP.wordsSec && !worded.has(key)) { worded.add(key); words = target.kind; }
      return { sparkle, words };
    },
  };
}
