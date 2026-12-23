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
  dark: 'The paw mark by the dark: step on it to be brave',
  dog: 'The paw mark by the dog: step on it to be brave',
  water: 'The paw mark by the water: step on it to be brave',
  edge: 'The paw mark at the edge: step on it to be brave',
  lost: 'Your neighbour has lost something: walk up to them',
});
const ROWS = Object.freeze({ flag: 'Zoomies race: the flag', chalk: 'Hop course: the chalk marks', grass: 'Stalk quietly: the long grass', scent: 'Sniff it out: the scent mark', parcel: 'Lend a paw: the parcel', stray: 'Lend a paw: the lonely cat', dark: 'Be brave: the paw mark', dog: 'Be brave: the paw mark', water: 'Be brave: the paw mark', edge: 'Be brave: the paw mark', lost: 'Lend a paw: your neighbour' });

/** @param {string} look */ const nameOf = (look) => /** @type {Record<string, string>} */ (NAMES)[look] ?? null;

/** @typedef {{ x: number, z: number, look: string }} StartAt */
/** @typedef {(kind: string, spot: StartAt) => StartAt} SpotOf where a kind starts on this walk, when not at its spot (a lost thing: the neighbour) */
/** @type {SpotOf} */ const asListed = (_kind, spot) => spot;

/**
 * The line for the nearest waiting start within NAME_R, or null.
 * @param {string} place @param {{ x: number, z: number }} at @param {(kind: string) => boolean} waiting is this kind idle, free and not done yet?
 * @param {SpotOf} [spotOf]
 */
export function startLine(place, at, waiting, spotOf = asListed) {
  const spots = ERRAND_SPOTS[place];
  if (!spots) return null;
  /** @type {StartAt | null} */ let best = null;
  let bestD = NAME_R;
  for (const [kind, listed] of Object.entries(spots)) {
    if (!listed || !waiting(kind)) continue;
    const spot = spotOf(kind, listed);
    if (!nameOf(spot.look)) continue;
    const d = flat(at, spot);
    if (d < bestD) { best = spot; bestD = d; }
  }
  return best ? nameOf(best.look) : null;
}

// the compass word for a way (north is -z, as the corner map has it)
const WAYS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
const way = (/** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) => WAYS[(Math.round(Math.atan2(to.z - from.z, to.x - from.x) / (Math.PI / 4)) + 8) % 8];

export const HERE_R = 3; // metres: this near, the row says "right here"
const far = (/** @type {number} */ d) => (d < 10 ? 'very near' : d < 22 ? 'near' : 'a little way');

/**
 * The one row of Today's errands for the nearest waiting start: { id, text, x, z } or null (x, z: the corner map shows it). The text changes only when the way
 * or the distance word changes (about every few steps).
 * @param {string} place @param {{ x: number, z: number }} at @param {(kind: string) => boolean} waiting @param {SpotOf} [spotOf]
 */
export function startRow(place, at, waiting, spotOf = asListed) {
  const spots = ERRAND_SPOTS[place];
  if (!spots) return null;
  const rows = /** @type {Record<string, string>} */ (ROWS);
  /** @type {StartAt | null} */ let best = null;
  let bestD = ROW_R;
  for (const [kind, listed] of Object.entries(spots)) {
    if (!listed || !waiting(kind)) continue;
    const spot = spotOf(kind, listed);
    if (!rows[spot.look]) continue;
    const d = flat(at, spot);
    if (d < bestD) { best = spot; bestD = d; }
  }
  if (!best) return null;
  const text = bestD < HERE_R ? `${rows[best.look]}, right here` : `${rows[best.look]}, to the ${way(at, best)}, ${far(bestD)}`;
  return { id: 'errand-start', text, x: best.x, z: best.z };
}
