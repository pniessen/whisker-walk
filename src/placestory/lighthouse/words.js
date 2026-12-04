// Pebble on Gull Rock: every line the story says (card lines and prompts). Lazy: the story and the start card bring it. A word
// set that words a line its own way puts the id in its PHRASES, and that wins (clanphrases.js); no line here names the series.
import { addPhrases } from '../../clanphrases.js';

export const PEBBLE_LINES = Object.freeze({
  'pebble.title': 'Gull Rock',
  'pebble.card': 'Pebble is out on Gull Rock, and Biscuit can’t reach her.',
  'pebble.card.still': 'Pebble is still out on Gull Rock, asleep in the sun.',
  'pebble.card.line': 'The line to the rock is up again.',
  'pebble.coil.frayed': 'big furry rope',
  'pebble.coil.short': 'little rope',
  'pebble.coil.sound': 'big smooth rope',
  'pebble.blanket': 'Pebble’s blanket',
  'pebble.take': (/** @type {string} */ what) => `E — pick up the ${what}`,
  'pebble.take.blanket': 'E — pick up Pebble’s blanket',
  'pebble.tie': 'E — take one end to the post',
  'pebble.hook': 'E — hook the rope on the post',
  'pebble.carry': 'E — carry Pebble',
  'pebble.put': 'E — put the blanket in the basket',
  'pebble.pull': 'E — pull the rope',
  'pebble.award': 'Gull Rock rescue',
});
addPhrases(PEBBLE_LINES);
