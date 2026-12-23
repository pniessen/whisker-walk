// The Zinc Quays story's lines: every one the story says. Lazy: the story brings it. The same in both word sets (none names the series: a booksellers' cat, a box, postcards, a loaf, a pigeon, lamps, a stamp), so the word sets carry no entry
// of their own (Burdock's way, src/placestory/hollow/words.js). Nobody here talks: Zinc points, hums, nods and stamps; these are the world's lines, in words. The one foreign word is Zinc's name (the design's own working name, flagged
// for a French reader before it ships); no real person, no real writing, no real place name: the quays are a made-up river town.
import { addPhrases } from '../../clanphrases.js';

export const PARIS_LINES = Object.freeze({
  'paris.story.look': 'A grey-blue cat sleeps by the last green box on the quay. He is Zinc, and he keeps the boxes. Over his head floats a little postcard.',
  'paris.story.met': 'Zinc yawns, hums, and lifts the lid. The box is empty! The wind has taken the day\'s postcards. Three of them blew away.',
  'paris.story.card0': 'The first postcard is back in the box. Zinc taps the lid, then points across the water to the cafe tables.',
  'paris.story.card1': 'The second postcard is in. Zinc hums, and points at the bridge, high over the river.',
  'paris.story.card2': 'All three postcards are home in the box. Zinc nods. Then he looks up at the zinc roof.',
  'paris.story.loafLook': 'A pigeon sits high on the zinc roof and cannot come down. The bakery smells of warm bread, and a long loaf waits by the door.',
  'paris.story.loafTake': 'The long loaf is warm. Carry it to the foot of the zinc roof.',
  'paris.story.loaf': 'The pigeon flutters down to the loaf, and her friends come to share the crumbs. Zinc hums. Evening is coming.',
  'paris.story.lamps': 'Cross the bridge. The lamps light, one by one, as you pass them.',
  'paris.story.wait': 'Zinc stops, turns round and waits for you with a little meow.',
  'paris.story.lamp':'A round white lamp lights up.',
  'paris.story.lit': 'All four lamps are lit. The far tower stands plain and dark against the sky. Zinc is waiting by the carousel.',
  'paris.story.ride': 'You and Zinc sit by the carousel and watch it turn. He stamps the postcard with a little round stamp: a bridge. Round lights twinkle all around.',
  'paris.story.told': 'The postcard has its stamp. Zinc stays by the carousel, and you can sit with him whenever you like.',
  'paris.story.again': 'Zinc purrs, and the carousel goes round.',
  'paris.story.out': 'Someone has set it down by the box for you.',
  'paris.story.outLoaf': 'Someone has set the loaf down by the zinc roof for you.',
  'paris.prompt.greet': 'E — say hello to Zinc',
  'paris.prompt.card': 'E — put the postcard in the box',
  'paris.prompt.loaf': 'E — set the loaf down for the pigeon',
  'paris.prompt.ride': 'E — sit with Zinc by the carousel',
  'paris.prompt.again': 'E — sit with Zinc again',
  // the iron tower (src/world/paristowerlife.js): what to press at each spot
  'paris.prompt.towerTelescope': 'E — look through the telescope',
  'paris.prompt.towerPigeons': 'E — peek at the pigeons',
  'paris.prompt.towerPaint': 'E — dab some paint',
  'paris.prompt.towerRivet': 'E — tap the loose rivet',
  'paris.prompt.towerBird': 'E — send the paper bird',
  'paris.prompt.towerLook': 'E — sit and look',
  'paris.prompt.towerLiftUp': 'E — ride the basket up',
  'paris.prompt.towerLiftDown': 'E — ride the basket down',
  'paris.item.card': 'a postcard',
  'paris.item.loaf': 'a long loaf',
});
addPhrases(PARIS_LINES);
