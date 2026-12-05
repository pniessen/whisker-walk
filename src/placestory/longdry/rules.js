// The Long Dry's rules, pure (docs/superpowers/specs/2026-12-03-long-dry-design.md): the five territories, what the saved record
// says, and what is due on a walk. The record is the ordinary place-story record, state.placeStories.longdry (../save.js):
//
//   step     0 not started, 1 prologue done, 2 Gathering done, 3 dam done, 4 ceremony done
//   flags    bits 0-4: that territory's clan trusts her; bits 5-9: that territory's clue
//   slot[0]  the territory the story started in (1-5, 0 none), fixed at the prologue
//   keeps    bit 0: the beaver stick
//   done     the ceremony is over
//
// The bits and the home numbers are in TERRITORIES' order, which is therefore SAVED: never reorder it.

export const TERRITORIES = Object.freeze(['woods', 'river', 'moor', 'pines', 'gorge']);
export const STEP = Object.freeze({ start: 0, prologue: 1, gathering: 2, dam: 3, ceremony: 4 });
export const trustBit = (/** @type {string} */ t) => 1 << TERRITORIES.indexOf(t);
export const clueBit = (/** @type {string} */ t) => 1 << (TERRITORIES.length + TERRITORIES.indexOf(t));

/** @typedef {{ step: number, done: boolean, home: string | null, trusted: string[], clues: string[] }} Saga */
/** @typedef {{ kind: 'prologue' | 'visit' | 'gathering' | 'dam' | 'ceremony', home: string, trusted: number, left: number }} Due */

/** @param {{ step?: number, done?: number, flags?: number, slot?: number[] } | null | undefined} rec @returns {Saga} */
export function readSaga(rec) {
  const flags = rec?.flags ?? 0;
  return {
    step: Math.min(rec?.step ?? 0, STEP.ceremony),
    done: rec?.done === 1,
    home: TERRITORIES[(rec?.slot?.[0] ?? 0) - 1] ?? null,
    trusted: TERRITORIES.filter((t) => flags & trustBit(t)),
    clues: TERRITORIES.filter((t) => flags & clueBit(t)),
  };
}

// What a solo walk in `area` has of the story, or null. `mine`: her clan now. With none picked the story waits.
/** @param {string} area @param {Parameters<typeof readSaga>[0]} rec @param {string | null | undefined} mine @returns {Due | null} */
export function dueOn(area, rec, mine) {
  const saga = readSaga(rec);
  if (!TERRITORIES.includes(/** @type {string} */ (mine)) || saga.done || saga.step >= STEP.ceremony) return null;
  const home = saga.home ?? /** @type {string} */ (mine);
  const due = (/** @type {Due['kind']} */ kind) => ({ kind, home, trusted: saga.trusted.length, left: TERRITORIES.length - saga.trusted.length });
  if (saga.step === STEP.start) return area === home ? due('prologue') : null;
  if (saga.step === STEP.prologue) {
    if (TERRITORIES.every((t) => t === home || saga.trusted.includes(t))) return area === 'pines' ? due('gathering') : null;
    return TERRITORIES.includes(area) && area !== home && !saga.trusted.includes(area) ? due('visit') : null;
  }
  if (saga.step === STEP.gathering) return area === 'moor' ? due('dam') : null;
  return area === mine ? due('ceremony') : null; // (the ceremony is with her clan now, not the one she started from)
}

// Is the water of `area` low on this walk (a look only, spec 5)? From her prologue until the dam opens it.
/** @param {string} area @param {Parameters<typeof readSaga>[0]} rec @param {string | null | undefined} mine */
export function dryNow(area, rec, mine) {
  const saga = readSaga(rec);
  if (saga.done || saga.step >= STEP.dam) return false;
  return saga.step > STEP.start || dueOn(area, rec, mine)?.kind === 'prologue';
}
