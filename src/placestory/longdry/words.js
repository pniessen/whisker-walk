// The Long Dry: the lines the story says. Lazy: the start card brings it, and later its chapters. The word for a group comes
// from the set in use (wordset.js), so no line here names the series.
import { addPhrases, phrase } from '../../clanphrases.js';
import { words } from '../../wordset.js';
import { clanName } from '../../clanhomes.js';

const group = () => words().CLAN_SUFFIX.toLowerCase();
const home = () => phrase('map.camp', '').trim(); // (the set's word for a group's home)

export const LONGDRY_LINES = Object.freeze({
  'longdry.title': 'The Long Dry',
  'longdry.deep.stones': 'Too deep here! Turn back, and cross on the stepping stones.',
  'longdry.deep.look': 'Too deep here! Turn back. The stepping stones are close: look for the gold arrow.',
  'longdry.deep.round': 'Too deep here! Turn back, and find a dry way round.',
  'longdry.card.water': 'The water is failing. Find out why.',
  'longdry.card.trust': (/** @type {number} */ n, /** @type {number} */ left) => `${n} ${group()}${n === 1 ? ' trusts' : 's trust'} you. ${left} to go.`,
  'longdry.card.gathering': () => `The ${group()}s are waiting on the island.`,
  'longdry.where.island': 'Take the sandy path to the lake and plank bridge. Walk right up to the tall rock.',
  'longdry.where.gorge': 'Cross the stepping stones, turn right, and find where the path climbs.',
  'longdry.where.pines': () => `Here the water is rising! At the sandy path’s first bend, turn left to ${clanName('pines')}’s flooded ${home()}.`,
  'longdry.card.dam': 'The Moor’s beavers need a new home.',
  'longdry.card.where.river': () => `${clanName('river')}’s old cats wait by the stepping stones. Go left. At the fork, turn sharp right.`,
  'longdry.card.where.woods': () => `${clanName('woods')}’s old cats wait by the fallen log. Follow the sandy path to the left.`,
  'longdry.where.dam': 'Follow the sandy path to the river, then go west to the wall of sticks.',
  'longdry.where.moor': () => `A ${clanName('moor')} cat is waiting just up the sandy path.`,
  'longdry.where.camp.woods': () => `Go up, cross the stepping stones to the left, and find the tall rock at ${home()}.`,
  'longdry.where.camp.river': () => `Go up and to the left, across the grass, to the tall rock at ${home()}.`,
  'longdry.where.camp.moor': () => `Go up and to the left, far across the grass, to the tall rock at ${home()}.`,
  'longdry.where.camp.pines': () => `At the sandy path’s first bend, turn left, into ${home()}.`,
  'longdry.where.camp.gorge': 'Cross the stepping stones, turn right, and climb the path to the very top.',
  'longdry.card.camp': () => `Your ${group()} is waiting for you at ${home()}.`,
});
addPhrases(LONGDRY_LINES);
