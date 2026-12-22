// Clack's Grand Opening: every line the story says. Lazy: the story brings it. The same in both word sets (none names the series: a toy engine, a key, coal, a flag, a lever, four lamps), so the word sets carry no entry of their
// own (Burdock's way, src/placestory/hollow/words.js). Nobody talks: Clack clacks and shows a picture; these are the world's lines, in words. No foreign word, no real name, no real writing.
import { addPhrases } from '../../clanphrases.js';

export const TINYTOWN_LINES = Object.freeze({
  'tinytown.story.look': 'A little wind-up engine called Clack has run down. Clack, clack... clack. He is slowing, slowing, and now he stops.',
  'tinytown.story.hello': 'Clack looks at you and shows a picture: a big brass key. It rolled into the toy forest, by the hollow log.',
  'tinytown.story.wind': 'Tick, tick, tick. The key turns, his wheels spin, and puff! Then he coughs and stops. His boiler is cold. He shows a lump of coal.',
  'tinytown.story.coal1': 'One lump of coal in the bunker. One little light glows.',
  'tinytown.story.coal2': 'Two lumps, two lights. Clack gives a soft clack.',
  'tinytown.story.coal3': 'Three lumps, three lights! The boiler glows and Clack puffs. But the signal flag has blown away. He shows a flag.',
  'tinytown.story.flag': 'The flag is on its post. Next the points: Clack shows a lever, at the post.',
  'tinytown.story.points': 'Click! The lever swings, and the short way lights up in little gold dots, all the way across the table.',
  'tinytown.story.lamp1': 'The Depot lamp is lit. Clack rings his bell, and off he goes by the short way. Follow him!',
  'tinytown.story.lamp2': 'The Town lamp is lit. Ring, ring! On to the Forest Halt.',
  'tinytown.story.lamp3': 'The Forest Halt lamp is lit. One more: the Lakeside.',
  'tinytown.story.lamp4': 'The Lakeside lamp is lit! Clack runs home, ringing all the way.',
  'tinytown.story.told': 'The whole table lights up, the toy people cheer, and confetti falls. Clack is running again, and he stays by the Depot for good.',
  'tinytown.prompt.pat': 'E — pat Clack',
  'tinytown.prompt.wind': 'E — wind Clack with the key',
  'tinytown.prompt.coal': 'E — put the coal in the bunker',
  'tinytown.prompt.flag': 'E — put the flag on the signal post',
  'tinytown.prompt.lever': 'E — pull the lever',
  'tinytown.prompt.lamp': 'E — light the station lamp',
  'tinytown.item.key': 'the big brass key',
  'tinytown.item.coal': 'a lump of coal',
  'tinytown.item.flag': 'the signal flag',
});
addPhrases(TINYTOWN_LINES);
