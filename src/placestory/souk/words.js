// The Souk story's lines: every one the story says. Lazy: the story brings it. The same in both word sets (none names the series: a sleepy cat, a skein of wool, trays of sun, lamps), so the word sets carry no entry of their own
// (Burdock's way, src/placestory/hollow/words.js). Nobody here talks: Cumin and the grown-ups point, hum, ring and nod; these are the world's lines, in words. No foreign word, no real name, no writing: "Cumin" is a spice, the lamp maker's cat's own name in the design.
import { addPhrases } from '../../clanphrases.js';

export const SOUK_LINES = Object.freeze({
  'souk.story.look': 'Cumin, the lamp maker\'s cat, wakes in the warm stripe and stretches. She strolls off along the bright bands and glances back at you.',
  'souk.story.court': 'The lane opens into a sunny courtyard with a fountain. Cumin hums, and the wool dyer\'s arm sweeps toward the shady corner of the arcade. A brass tray stands by the west walk.',
  'souk.story.tip': 'The tray tips, and a round spot of sun slides across the courtyard into the dark corner. A skein of wool lies there, dull as a pebble.',
  'souk.story.skein': 'You have the skein. Cumin nods toward the wool dyer, who waves from the lane.',
  'souk.story.hang': 'The wool dyer hangs the skein on the pole, and it turns bright blue in the sun. The dyer nods, and points up to the roof.',
  'souk.story.roof': 'Up on the roof stands another brass tray. Three things are lost in the shade of the courtyard below.',
  'souk.story.found': 'The roof tray tips. Light falls through the slats, and it finds a tile picture, a lamp and a sleepy cat. Everything is back in the sun.',
  'souk.story.late': 'The lamp maker nods at three lamps hanging round the courtyard. None of them glows yet. Each brass tray can send its spot of sun to one.',
  'souk.story.set': 'The tray turns, and its spot of sun lands on a lamp. The lamp glows.',
  'souk.story.told': 'All three lamps glow, and the courtyard shines. Cumin blinks at the light, yawns, and settles down for another nap.',
  'souk.prompt.tip': 'E — tip the tray to catch the sun',
  'souk.prompt.roof': 'E — tip the roof tray down through the slats',
  'souk.prompt.hang': 'E — hang the skein on the dyer\'s pole',
  'souk.prompt.set': 'E — turn the tray toward the lamp',
  'souk.item.skein': 'The dyer\'s skein',
});
addPhrases(SOUK_LINES);
