// The Floating Market story's lines: every one the story says. Lazy: the story brings it. The same in both word sets (none names the series: a mango, herbs, noodles, flowers, a lunch mat), so the word sets carry no entry of their own
// (Burdock's way, src/placestory/hollow/words.js). The sellers hum, point, ring and nod; the few spoken lines are the design's own draft words (section 7), still for the owner's read. No foreign word, no real name, no writing.
import { addPhrases } from '../../clanphrases.js';

export const FLOATINGMARKET_LINES = Object.freeze({
  'floatingmarket.story.look': 'A bright morning on the canal. The fruit seller holds up a mango and points along the planks, over the bridge, to Gran on the far walk.',
  'floatingmarket.story.fruit': '"Oh, a mango! Thank you, little one." Gran hums, and puts it on her lunch mat.',
  'floatingmarket.story.herbs': '"My herbs are all gone. Will you fetch some?" The noodle seller points to the far walk. "Watch the blue bird."',
  'floatingmarket.story.bird': 'The blue bird flashes over the water and lands by a little bundle of herbs on the far walk.',
  'floatingmarket.story.give': 'The noodle seller sniffs the herbs, smiles, and ladles out a bowl of noodles. The flowers seller holds up a posy.',
  'floatingmarket.story.lunch': 'Gran has a lunch mat laid out by her stool. A bowl of noodles and a posy of flowers are waiting for it.',
  'floatingmarket.story.bowl': 'The steaming bowl goes on the mat.',
  'floatingmarket.story.posy': 'The flowers go in the jar on the mat.',
  'floatingmarket.story.told': '"Come and sit. There is enough for everyone." The sellers share lunch, and Gran pats the warmest mat for you.',
  'floatingmarket.prompt.fruit': 'E — give the mango to Gran',
  'floatingmarket.prompt.herbs': 'E — give the herbs to the noodle seller',
  'floatingmarket.prompt.bowl': 'E — set the bowl on the lunch mat',
  'floatingmarket.prompt.posy': 'E — put the flowers in the jar on the mat',
  'floatingmarket.item.fruit': 'a mango',
  'floatingmarket.item.herbs': 'a bundle of herbs',
  'floatingmarket.item.bowl': 'a bowl of noodles',
  'floatingmarket.item.posy': 'a posy of flowers',
});
addPhrases(FLOATINGMARKET_LINES);
