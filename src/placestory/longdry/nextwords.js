// The Long Dry's next stop, when it waits in ONE place: the Gathering, the dam walk, or home for the ceremony. The home screen,
// that place's card on the map, the journal and a walk anywhere else say the same line, and so does the visit that earns the
// fifth clan's trust. Start-up code (ui/nextthing.js).
import { dueOn } from './rules.js';
import { longDryOn } from '../../longdryflag.js';
import { addPhrases, phrase } from '../../clanphrases.js';
import { words } from '../../wordset.js';

const group = () => words().CLAN_SUFFIX.toLowerCase();
const PLACE = /** @type {Record<string, string>} */ ({ woods: 'the Woods', river: 'the River', moor: 'the Moor', pines: 'the Pines', gorge: 'the Gorge' });

export const NEXT_LINES = Object.freeze({
  'longdry.next.gathering': () => `Every ${group()} trusts you! Go to the Pines. They wait on the island.`,
  'longdry.next.dam': 'The beavers need a new home. Go to the Moor.',
  'longdry.next.camp': (/** @type {string} */ place) => `Your ${group()} is waiting for you at home. Go to ${place}.`,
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
