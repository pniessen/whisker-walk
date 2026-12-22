// Temple Garden's story lines: every one the story says. Lazy: the story brings it. The same in both word sets (none names the series: a turtle, a pond, a leaf, a cushion), so the word sets carry no entry of their own
// (Lavender's way, src/placestory/lavender/words.js). Moss never talks: she nods, looks and points, and a little picture floats over what she means; these are the world's lines, in words. No foreign word but "koi", which the
// Greenhouse already uses; no real name; no worship, prayer or offering.
import { addPhrases } from '../../clanphrases.js';

export const TEMPLEGARDEN_LINES = Object.freeze({
  'templegarden.story.look': 'Moss the little turtle sits in the moss garden. She has never seen the pond. She looks at the far water, then at you, and a little blue picture floats over her head.',
  'templegarden.story.follow': 'Moss nods and walks along behind you, slowly, slowly. If you are quick, she will wait for you, and catch up when you stop.',
  'templegarden.story.bank': 'Moss is at the water! The big pond shines, and the stepping stones go all the way across. Sit down by the water, and she will sit with you.',
  'templegarden.story.sit': 'You sit very still by the water. The ripples go round and round.',
  'templegarden.story.koi': 'Orange fish, white fish and gold fish drift in to see you. The heron steps back to its rock, and Moss blinks at the fish with big round eyes.',
  'templegarden.story.leaf': 'Moss looks at the water, then at the grove path. A fallen bamboo leaf lies there. A little boat, just for her!',
  'templegarden.story.carry': 'The long leaf is light as a feather. Carry it back to the water, where Moss is waiting.',
  'templegarden.story.float': 'The leaf floats on the pond. Moss climbs on, and off she paddles among the fish.',
  'templegarden.story.swim': 'Moss goes round and round, and the fish go round with her.',
  'templegarden.story.out': 'Moss paddles back to the bank, dripping and happy.',
  'templegarden.story.veranda': 'The sun is low and golden, and the stone lanterns glow along the path. Moss yawns. A soft cushion waits on the tea house veranda.',
  'templegarden.story.told': 'Moss curls up on the cushion and falls asleep. The lanterns are lit, the fish are quiet, and the garden is still.',
  'templegarden.prompt.sit': 'E — sit by the water and watch the koi',
  'templegarden.prompt.leaf': 'E — float the leaf for Moss',
  'templegarden.prompt.bed': 'E — let Moss curl up on the cushion',
  'templegarden.item.leaf': 'a fallen bamboo leaf',
});
addPhrases(TEMPLEGARDEN_LINES);
