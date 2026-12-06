// The Long Dry's next stop, when it waits in ONE place: the Gathering, the dam walk, or home for the ceremony. The home screen,
// that place's card on the map, the journal and a walk anywhere else say the same line, and so does the visit that earns the
// fifth clan's trust. Start-up code (ui/nextthing.js).
import { TERRITORIES, STEP, dueOn, readSaga } from './rules.js';
import { longDryOn } from '../../longdryflag.js';
import { addPhrases, phrase } from '../../clanphrases.js';
import { words } from '../../wordset.js';
import { clanName } from '../../clanhomes.js';

const group = () => words().CLAN_SUFFIX.toLowerCase();
const PLACE = /** @type {Record<string, string>} */ ({ woods: 'the Woods', river: 'the River', moor: 'the Moor', pines: 'the Pines', gorge: 'the Gorge' });

export const NEXT_LINES = Object.freeze({
  'longdry.next.gathering': () => `Every ${group()} trusts you! Go to the Pines. They wait on the island.`,
  'longdry.next.here': 'Story waits here!',
  'longdry.next.dam': 'The beavers need a new home. Go to the Moor.',
  'longdry.next.camp': (/** @type {string} */ place) => `Your ${group()} is waiting for you at home. Go to ${place}.`,
  'longdry.page.stick': '🪵 A stick with tooth marks.',
  'longdry.page.print': '🦶 A print with a flat tail.',
  'longdry.page.ripples': '💦 Big rings by a wall of sticks.',
  'longdry.page.swamp': '🌊 Water pouring into the swamp.',
  'longdry.page.pond': '🏞️ A new pond on the Moor.',
  'longdry.page.visit': (/** @type {string} */ list) => `Still to visit: ${list}.`,
  'longdry.page.start': (/** @type {string} */ place) => `Your story starts at ${place}.`,
});
addPhrases(NEXT_LINES);

/** @param {{ placeStories?: Record<string, { step?: number, done?: number, flags?: number, slot?: number[] }>, clanPick?: { mine?: string | null } } | null | undefined} state @returns {{ kind: 'gathering' | 'dam' | 'camp', place: string, text: string } | null} */
export function longDryNext(state) {
  const mine = state?.clanPick?.mine;
  if (!longDryOn() || !mine) return null;
  const rec = state?.placeStories?.longdry;
  for (const place of ['pines', 'moor', mine]) {
    const kind = dueOn(place, rec, mine)?.kind;
    if (kind === 'gathering') return { kind, place, text: phrase('longdry.next.gathering') };
    if (kind === 'dam') return { kind, place, text: phrase('longdry.next.dam') };
    if (kind === 'ceremony') return { kind: 'camp', place, text: phrase('longdry.next.camp', PLACE[place]) };
  }
  return null;
}

// The journal page's lines under its count: each clue she has in a few words (TERRITORIES' order), who is still to visit,
// and where the story waits.
const CLUES = [
  () => phrase('longdry.page.stick'), () => phrase('longdry.page.print'), () => phrase('longdry.page.ripples'),
  () => phrase('longdry.page.swamp'), () => phrase('longdry.page.pond'),
];
/** @param {Parameters<typeof longDryNext>[0]} state @returns {string[]} */
export function longDryPageLines(state) {
  const saga = readSaga(state?.placeStories?.longdry);
  const lines = CLUES.filter((_, i) => saga.clues.includes(TERRITORIES[i])).map((say) => say());
  const mine = state?.clanPick?.mine;
  const left = TERRITORIES.filter((t) => !saga.trusted.includes(t));
  if (mine && saga.step === STEP.start && !saga.done) lines.push(phrase('longdry.page.start', PLACE[mine]));
  else if (saga.step === STEP.prologue && left.length) lines.push(phrase('longdry.page.visit', left.map((t) => `${clanName(t)} (${PLACE[t]})`).join(', ')));
  const next = longDryNext(state);
  if (next) lines.push(next.text);
  return lines;
}
