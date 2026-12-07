// The words of the den cats' wishes and feasts (src/ui/denwishes.js). A lazy file: they join the phrase table
// (src/clanphrases.js, addPhrases) when the den shop's chunk arrives, so start-up does not carry them. Each line
// is said in the word set in use: where the group comes into it, it is the set's own word for it (the family's
// clan, the everyday set's crew). test/denwishes.words.test.js reads every line in both sets.
import { addPhrases } from './clanphrases.js';
import { words } from './wordset.js';

const group = () => words().CLAN_SUFFIX.toLowerCase();

export const DEN_WISH_LINES = Object.freeze({
  'wish.tab': 'Wishes',
  'wish.none': 'No tamed cats live here yet. Feed a stray on a walk, and when it is tame it moves into the den and starts to wish.',
  // the next three take the cat's name and which wish it is (0 bowl, 1 toy, 2 cushion, as WISH_KINDS in src/denwishes.js)
  'wish.ask': (name, k) => [`${name} would love a sardine supper.`, `${name} would love a toy mouse to play with.`, `${name} would love a soft cushion to sleep on.`][k],
  'wish.give': (name, k) => [`a sardine supper for ${name}`, `a toy mouse for ${name}`, `a cushion for ${name}`][k],
  'wish.done': (name, k) => [
    `${name} eats from a new blue bowl and purrs. It stays at ${name}'s spot for good.`,
    `${name} bats the toy mouse about. It stays at ${name}'s spot for good.`,
    `${name} kneads the cushion and curls up. It stays at ${name}'s spot for good.`,
  ][k],
  'wish.has': (k) => ['Bowl ✓', 'Toy ✓', 'Cushion ✓'][k],
  'wish.wait': (name) => `${name} will have a new wish after your next walk.`,
  'wish.all': (name) => `${name} has everything it wished for.`,
  'wish.button': (price) => `Give it, ${price}`,
  'feast.title': 'A feast',
  'feast.offer': (tamed) => `You have ${tamed} tame cats. Hold a feast for your ${group()}?`,
  'feast.give': () => `a feast for your ${group()}`,
  'feast.button': (price) => `Hold the feast, ${price}`,
  'feast.next': (n) => `A feast opens when ${n} cats are tame.`,
  'feast.done': () => `The ${group()} feasts together! Every cat has a plate, and the lights stay up.`,
  'feast.held': (n) => `Feasts held: ${n}`,
});
addPhrases(DEN_WISH_LINES);
