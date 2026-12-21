// The Long Hill story's lines: every one the story says. Lazy: the story brings it. The same in both word sets (none names the series: a tea tray, a leaf, a fox, a bench), so the word sets carry no entry of their own
// (Burdock's way, src/placestory/hollow/words.js). Nobody here talks: the cats and the fox point, hum and nod; these are the world's lines, in words. No foreign word, no real name, no real writing, and no rite:
// nobody bows, prays or offers anything (the spec's R1); a tray of tea is carried to a friend.
import { addPhrases } from '../../clanphrases.js';

export const HILLPATH_LINES = Object.freeze({
  'hillpath.story.look': 'The tea-house cat sits in the yard and hums. Over her head floats a little tea tray.',
  'hillpath.story.met': 'The tea-house cat nods slowly and points a paw up the long hill. A young fox sits on the path, watching the way up.',
  'hillpath.story.sat': 'You sit beside the young fox. She leans a little closer, then flicks an ear toward the side track, where a pale leaf lies.',
  'hillpath.story.leaf': 'A fallen leaf, dry and pale. Another lies a little further along.',
  'hillpath.story.leaves': 'The last leaf lies at the edge of a hidden grove. The bamboo creaks softly and the air smells green.',
  'hillpath.story.grove': 'The hidden grove is cool and quiet, and the tall stalks lean together overhead. The tea-house cat has left a tray on its stand in the yard.',
  'hillpath.story.tray': 'The tea tray, warm and steady. Slowly, slowly: there is no hurry on the long hill.',
  'hillpath.story.served': 'The old cat nods and sets the tray down by the lookout. The whole valley lies below, and far down the path the young fox watches, no longer shy.',
  'hillpath.story.told': 'Tea at the top, a grove found, a fox who sat with you. The long hill is quiet, and everyone is glad.',
  'hillpath.prompt.greet': 'E — say hello to the tea-house cat',
  'hillpath.prompt.sit': 'E — sit beside the young fox',
  'hillpath.prompt.leaf': 'E — pick up the fallen leaf',
  'hillpath.prompt.grove': 'E — rest in the bamboo grove',
  'hillpath.prompt.serve': 'E — set the tea tray down by the old cat',
  'hillpath.item.tray': 'the tea tray',
});
addPhrases(HILLPATH_LINES);
