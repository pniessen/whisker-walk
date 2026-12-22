// WHERE AN ERRAND STARTS, SAID IN WORDS (play-test 2026-12-22, points 3 and 9: no newcomer found a start mark). Two small things, both pure data over ERRAND_SPOTS:
//  - startLine(): when she is near a start that is waiting, one short line names it and says what to do (E where E does it, else "run into it"); it goes in the
//    prompt slot (game/starpress.js), so it is one line and there is no second box.
//  - startRow(): one row for "Today's errands" while no errand runs: the nearest world errand not yet done, with the way to its start.
// A lazy file (the errands chunk). No THREE, no DOM.
import { ERRAND_SPOTS } from './spots.js';

export const NAME_R = 9; // metres: this near a waiting start, one line names it
export const ROW_R = 40; // metres: this near a waiting start, Today's errands lists it with the way to it
const flat = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

// what the start looks like (its `look` in spots.js), and what she does there: E where E does it, else run into it
const NAMES = Object.freeze({
  flag: 'The race flag: run into it to race',
  chalk: 'The chalk marks: run onto them to hop',
  grass: 'The long grass: get close, then press E to creep',
  scent: 'A scent trail: sniff the mark to follow it',
  parcel: 'A parcel waits: get close, then press E',
  stray: 'A lonely cat waits: stay close and gentle',
  dark: 'The dark spot: walk in to be brave',
  dog: 'The paw mark by the dog: step on it to be brave',
  water: 'The paw mark by the water: step on it to be brave',
  edge: 'The paw mark at the edge: step on it to be brave',
});
const ROWS = Object.freeze({ flag: 'Zoomies race: the flag', chalk: 'Hop course: the chalk marks', grass: 'Stalk quietly: the long grass', scent: 'Sniff it out: the scent mark', parcel: 'Lend a paw: the parcel', stray: 'Lend a paw: the lonely cat', dark: 'Be brave: the paw mark', dog: 'Be brave: the paw mark', water: 'Be brave: the paw mark', edge: 'Be brave: the paw mark' });

/** @param {string} look */ const nameOf = (look) => /** @type {Record<string, string>} */ (NAMES)[look] ?? null;

/**
 * The line for the nearest waiting start within NAME_R, or null.
 * @param {string} place @param {{ x: number, z: number }} at @param {(kind: string) => boolean} waiting is this kind idle, free and not done yet?
 */
export function startLine(place, at, waiting) {
  const spots = ERRAND_SPOTS[place];
  if (!spots) return null;
  /** @type { import('./spots.js').ErrandSpot | null } */ let best = null;
  let bestD = NAME_R;
  for (const [kind, spot] of Object.entries(spots)) {
    if (!spot || !waiting(kind) || !nameOf(spot.look)) continue;
    const d = flat(at, spot);
    if (d < bestD) { best = spot; bestD = d; }
  }
  return best ? nameOf(best.look) : null;
}

// the compass word for a way (north is -z, as the corner map has it)
const WAYS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
const way = (/** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) => WAYS[(Math.round(Math.atan2(to.z - from.z, to.x - from.x) / (Math.PI / 4)) + 8) % 8];

/**
 * The one row of Today's errands for the nearest waiting start: { id, text } or null. The text changes only when the way changes (about every few steps).
 * @param {string} place @param {{ x: number, z: number }} at @param {(kind: string) => boolean} waiting
 */
export function startRow(place, at, waiting) {
  const spots = ERRAND_SPOTS[place];
  if (!spots) return null;
  /** @type { import('./spots.js').ErrandSpot | null } */ let best = null;
  let bestD = ROW_R;
  for (const [kind, spot] of Object.entries(spots)) {
    if (!spot || !waiting(kind) || !(/** @type {Record<string, string>} */ (ROWS))[spot.look]) continue;
    const d = flat(at, spot);
    if (d < bestD) { best = spot; bestD = d; }
  }
  if (!best) return null;
  const text = bestD < 8 ? `${/** @type {Record<string, string>} */ (ROWS)[best.look]}, right here` : `${/** @type {Record<string, string>} */ (ROWS)[best.look]}, to the ${way(at, best)}`;
  return { id: 'errand-start', text };
}
