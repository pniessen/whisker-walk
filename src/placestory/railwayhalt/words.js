// Hazel Halt's story lines: every one the story says. Lazy: the story brings it. The same in both word sets (none names the series: a station, a ticket, a hen, a pond), so the word sets carry no entry of
// their own (Burdock's way, src/placestory/hollow/words.js). Nobody here talks: the stationmaster and the hen point, hum, ring and nod; these are the world's lines, in words. No names, no foreign words,
// no real railway, no real writing. Nothing is late and nothing is lost.
import { addPhrases } from '../../clanphrases.js';

export const RAILWAYHALT_LINES = Object.freeze({
  'railwayhalt.story.look': 'The stationmaster is stamping tickets, and she drops one. She looks at the shelter bench, then at you, and hums.',
  'railwayhalt.story.ticket': 'You sniff out a little paper ticket. The stationmaster is on the platform, in the west.',
  'railwayhalt.story.stamp': 'Thump! The stationmaster stamps the ticket with a green stamp. She points down the line, to the pond.',
  'railwayhalt.story.gust': 'A little breeze lifts the ticket and puffs it along the path.',
  'railwayhalt.story.post': 'The ticket goes in the post at Far End. A cream hen trots down to the pond bank.',
  'railwayhalt.story.sit': 'Sit a moment on the platform by the bench, and watch the hen.',
  'railwayhalt.story.pond': 'The hen wades into the shallows and clucks. Three ducks paddle over to say hello.',
  'railwayhalt.story.home': 'The stationmaster rings her bell and nods. Back on the platform, whenever you like.',
  'railwayhalt.story.told': 'The flag goes up, green. A happy hen, three ducks and a stamped ticket: the Ticket Cat did it.',
  'railwayhalt.prompt.stamp': 'E — give the stationmaster the ticket',
  'railwayhalt.prompt.post': 'E — put the ticket in the post',
  'railwayhalt.item.ticket': 'a paper ticket',
  'railwayhalt.item.stamped': 'a stamped ticket',
});
addPhrases(RAILWAYHALT_LINES);
