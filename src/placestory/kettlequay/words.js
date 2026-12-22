// The Kettle Quay story's lines: every one the story says. Lazy: the story brings it. The same in both word sets (none names the series: a ferry, a kitten, a plate, a lamp), so the word sets carry no entry of their own
// (Burdock's way, src/placestory/hollow/words.js). NO LINE HERE IS SAID BY A NAMED PERSON: they are the world's own narration (the shopkeepers' six confirmed lines are src/world/kettlequayfolkdata.js's; the story
// shows the deckhand's own confirmed line again at the end, taken from that table, never copied). No foreign word, no real name, no postcard (the reader has not seen its text). Every line is in the pull request as "not yet read".
import { addPhrases } from '../../clanphrases.js';

export const KETTLEQUAY_LINES = Object.freeze({
  'kettlequay.story.look': 'Evening on the quay. The lamps are coming on, the last ferry is tied up at the end, and a plate is waiting for you by the fish corner.',
  'kettlequay.story.plate': 'Good. The quay looks after its cats. More plates are out at the other doors, so take any three more, in any order you like.',
  'kettlequay.story.round': 'Four plates, and every door lamp is warm. The ferry\'s kitten has wandered off the deck to find a warm wall. The tea garden has the warmest walls.',
  'kettlequay.story.nearer': 'A warm wall in the tea garden, up the path on the east side of the quay.',
  'kettlequay.story.found': 'The ferry\'s kitten is fast asleep on the garden wall. You sit down beside it. After a while it wakes, yawns, stretches, and is ready to go home.',
  'kettlequay.story.home': 'The kitten trots after you. The deck is at the far end of the quay, where the gangway is lit.',
  'kettlequay.story.wait': 'The kitten sits down and waits for you. There is no hurry.',
  'kettlequay.story.told': 'You and the kitten sit down together on the deck. The deck lamp glows, and out on the strait the lights come on, one by one.',
  'kettlequay.prompt.sit': 'E — sit down beside the kitten',
  'kettlequay.prompt.deck': 'E — sit down on the deck with the kitten',
});
addPhrases(KETTLEQUAY_LINES);
