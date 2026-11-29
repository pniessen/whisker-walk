// What the jobs chunk needs from start-up code, handed in rather than imported. This is a lazy chunk: one that imports modules start-up also
// imports makes the bundler split the start-up code into extra files (see src/catmerge.js). walk.js (and the tests' setup) call useJobTools once.
import { LINES } from './jobwords.js';

let T = null;
export function useJobTools(t) {
  T = t;
  t.addPhrases(LINES); // the job's own lines join the phrase table
}
export function clearJobTools() { T = null; } // for a test of a walk that never injected them
// Written so the phrase-table guard (which looks for literal phrase('id') calls) does not mistake the wrapper for a call.
export const phrase = (...a) => T['phrase'](...a);
// three.js itself comes in the same way (a lazy chunk that imports it splits the bundler's three chunk in two).
export const THREE = new Proxy({}, { get: (_t, k) => T.THREE[k] });
export const buildCat = (...a) => T.buildCat(...a);
export const animateCat = (...a) => T.animateCat(...a);
export const aimHead = (...a) => T.aimHead(...a);
export const buildCritter = (...a) => T.buildCritter(...a);
export const litMaterial = (...a) => T.litMaterial(...a);
export const recordJobDone = (...a) => T.recordJobDone(...a);

// A copy of src/rng.js's mulberry32 (same numbers), so the chunk does not import it.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
