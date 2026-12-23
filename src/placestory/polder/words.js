// The polder story's lines: every one the story says. Lazy: the story brings it. The same in both word sets (none names the series: a mill, a rope, a wheel, storks), so the word sets carry no entry of their own
// (Burdock's way, src/placestory/hollow/words.js). Nobody here talks: Wiek points, nods and hums; these are the world's lines, in words. "Wiek" is the one foreign word, the design's own name for the mill's cat
// (a Dutch word for a windmill's sail: a Dutch speaker should check it before a store release). Wiek's two spoken lines are the design's own.
import { addPhrases } from '../../clanphrases.js';

export const POLDER_LINES = Object.freeze({
  'polder.story.look': 'The mill has stood still all winter. Wiek, the mill\'s cat, waits by its door and points at a rope.',
  'polder.story.rope': 'The brake creaks off, but the sails stay still. Wiek lifts her nose: "The wind\'s on the other side."',
  'polder.story.wheel': 'The winch wheel creaks round, and the little windvane swings to face the wind.',
  'polder.story.spin': 'The pinwheel spins! The wind has found the mill. Wiek nods at the grass under the windvane, where a wheel of twigs waits.',
  'polder.story.twigs': 'A wheel of twigs, big enough for a stork\'s nest. The stork pole stands by the barn, over the lifting bridge and down the canal path.',
  'polder.story.nest': 'The wheel of twigs sits on top of the stork pole, a new nest. Wiek hums and trots to the bench by the pole.',
  'polder.story.bench': 'You sit on the bench beside Wiek and look out over the fields. Something white is coming, high over the tulips.',
  'polder.story.fly': 'Two storks circle the mill, round and round, and glide down to the new nest.',
  'polder.story.home': 'The storks land and clatter their beaks, and the lambs run along the slope. Wiek: "Now it\'s spring."',
  'polder.prompt.rope': 'E — pull the brake rope',
  'polder.prompt.wheel': 'E — turn the winch wheel',
  'polder.prompt.nest': 'E — lift the nest onto the pole',
  'polder.prompt.bench': 'E — sit on the bench beside Wiek',
  'polder.item.twigs': 'a wheel of twigs',
});
addPhrases(POLDER_LINES);
