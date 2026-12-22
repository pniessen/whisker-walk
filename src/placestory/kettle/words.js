// The Geyser Basin story's lines: every one the story says. Lazy: the story brings it. The same in both word sets (none names the series: a ranger, a vent, a plate, a deck), so the word sets carry no entry of their own
// (Burdock's way, src/placestory/hollow/words.js). Nobody here talks: Ranger Ivy points, hums and nods, and the deck cheers; these are the world's lines, in words. No foreign word, no real name and no real place is told;
// "Ranger Ivy" is the design's own name. The wording is "warm, bubbly and puffy": no word of heat or harm (the contract test scans for them).
import { addPhrases } from '../../clanphrases.js';

export const KETTLE_LINES = Object.freeze({
  'kettle.story.look': 'A warm, bubbly morning at the boardwalk. Ranger Ivy waves from the hut door, and a little paw floats over her head.',
  'kettle.story.greeted': 'Ranger Ivy nods and points up the boardwalk at three small vents. She holds up three fingers. Three hellos: puff, puff, puff.',
  'kettle.story.plate': 'A paw plate! Stand on it for one puff. If you step off, it waits for you.',
  'kettle.story.pause': 'The plate waits. Step back on it and the puff goes on.',
  'kettle.story.hello1': 'Puff! The first vent says hello with a big puff and a chime.',
  'kettle.story.hello2': 'Puff! The second vent says hello, and the plate glows.',
  'kettle.story.hello3': 'Puff! The third vent says hello. Three hellos!',
  'kettle.story.horn': 'Far away, the horn on the ranger hut toots. The big one is called! Follow the boardwalk to the viewing deck.',
  'kettle.story.deck': 'You stand on the deck. The ground rumbles softly, and the big geyser goes up, and up, and up!',
  'kettle.story.cheer': 'The big one hangs in the air, then settles down, warm and puffy. Everyone on the deck cheers.',
  'kettle.story.told': 'Ranger Ivy stamps the map with a happy paw. The big one goes whenever you stand on the deck.',
  'kettle.story.sign': 'The map sign shows three little puffs and one big one. Three hellos: puff, puff, puff. The big one goes when you stand on the deck.',
  'kettle.story.mud': 'The mud pots say plop. Plop, plop, plop.',
  'kettle.prompt.greet': 'E — say hello to Ranger Ivy',
  'kettle.prompt.sign': 'E — read the map sign',
  'kettle.prompt.stamp': 'E — stamp the map with the ranger',
});
addPhrases(KETTLE_LINES);
