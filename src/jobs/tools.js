// What the jobs chunk needs from start-up code, handed in rather than imported. This is a lazy chunk: one that imports modules start-up also
// imports makes the bundler split the start-up code into extra files (see src/catmerge.js). walk.js (and the tests' setup) call useJobTools once.
import { LINES } from './jobwords.js';
import { setWordSink } from './jobwordtable.js';

/** @type {Record<string, Function> & { THREE?: Record<string, unknown> }} */ let T = {}; // (loose on purpose: the tools are whatever walk.js hands in)
export function useJobTools(/** @type {typeof T} */ t) {
  T = t;
  t.addPhrases(LINES); // the job's own lines join the phrase table (every place's, as its jobs file is imported, from now on)
  setWordSink(/** @type {Parameters<typeof setWordSink>[0]} */ (t.addPhrases));
}
export function clearJobTools() { T = {}; setWordSink(null); } // for a test of a walk that never injected them
// Written so the phrase-table guard (which looks for literal phrase('id') calls) does not mistake the wrapper for a call.
export const phrase = (/** @type {unknown[]} */ ...a) => T['phrase'](...a);
// A line a recipe carries, read through the table so a word set may say its own.
export const sayPhrase = (/** @type {string} */ id, /** @type {string} */ words) => { T['addPhrases']?.({ [id]: words }); return /** @type {string} */ (T['phrase'] ? T['phrase'](id) : words); };
export const inputKind = () => /** @type {string} */ (T['inputKind']?.() ?? 'keys');
export const padText = (/** @type {string} */ s) => /** @type {string} */ (T['padText']?.(s) ?? s);
// three.js itself comes in the same way (a lazy chunk that imports it splits the bundler's three chunk in two).
export const THREE = /** @type {typeof import('three')} */ (new Proxy({}, { get: (_t, k) => (T.THREE || {})[/** @type {string} */ (k)] }));
export const buildCat = (/** @type {unknown[]} */ ...a) => T.buildCat(...a);
export const animateCat = (/** @type {unknown[]} */ ...a) => T.animateCat(...a);
export const aimHead = (/** @type {unknown[]} */ ...a) => T.aimHead(...a);
export const buildCritter = (/** @type {unknown[]} */ ...a) => T.buildCritter(...a);
export const litMaterial = (/** @type {unknown[]} */ ...a) => T.litMaterial(...a);
export const recordJobDone = (/** @type {unknown[]} */ ...a) => T.recordJobDone(...a);

// A copy of src/rng.js's mulberry32 (same numbers), so the chunk does not import it.
export function mulberry32(/** @type {number} */ seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
