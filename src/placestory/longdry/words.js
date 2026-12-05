// The Long Dry: the lines the story says. Lazy: the start card brings it, and later its chapters. The word for a group comes
// from the set in use (wordset.js), so no line here names the series.
import { addPhrases, phrase } from '../../clanphrases.js';
import { words } from '../../wordset.js';
import { clanName } from '../../clanhomes.js';

const group = () => words().CLAN_SUFFIX.toLowerCase();

export const LONGDRY_LINES = Object.freeze({
  'longdry.title': 'The Long Dry',
  'longdry.card.water': 'The water is failing. Find out why.',
  'longdry.card.trust': (/** @type {number} */ n, /** @type {number} */ left) => `${n} ${group()}${n === 1 ? ' trusts' : 's trust'} you. ${left} to go.`,
  'longdry.card.gathering': () => `The ${group()}s are waiting on the island.`,
  'longdry.where.island': 'Follow the sandy path to the lake, then cross the plank bridge.',
  'longdry.where.gorge': 'Cross the stepping stones, turn right, and find where the path climbs.',
  'longdry.where.pines': () => `Here the water is rising! At the sandy path’s first bend, turn left to ${clanName('pines')}’s flooded ${phrase('map.camp', '').trim()}.`,
  'longdry.card.dam': 'The Moor’s beavers need a new home.',
  'longdry.card.where.river': () => `${clanName('river')}’s old cats wait at the stepping stones, where the sandy path ends.`,
  'longdry.where.dam': 'Follow the sandy path to the river, then go west to the wall of sticks.',
  'longdry.where.moor': () => `A ${clanName('moor')} cat is waiting just up the sandy path.`,
  'longdry.card.camp': () => `Your ${group()} is waiting for you at ${phrase('map.camp', '').trim()}.`, // (the set's word for a group's home)
});
addPhrases(LONGDRY_LINES);
