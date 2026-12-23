// The First Water: every line the story says, one for every step (so a young reader is told what to do next in words as well as pictures). Lazy: the story brings it. The same in both word sets (none names the series: a tortoise,
// a roadrunner, a bighorn lamb and a desert), so the word sets carry no entry of their own (the Hollow's way, src/placestory/hollow/words.js). The animals never talk: they point, hum, nod and peep, and these are the world's lines;
// "Up on the bank!" is the design's own. No foreign words and no names but the three the design gives (Mosey, Skitter, Rusk).
import { addPhrases } from '../../clanphrases.js';

export const REDROCKDESERT_LINES = Object.freeze({
  // chapter 1, the dry pool
  'redrockdesert.story.look': 'Mosey the old tortoise rests in the shade of the juniper. She hums and nods at you. Walk over and say hello.',
  'redrockdesert.story.hello': 'Mosey hums, and a little drop floats over her head. She points her nose at the rock pool and starts to walk. Walk with her.',
  'redrockdesert.story.pool': 'Mosey stops at the rock pool and looks down. Look into the pool too.',
  'redrockdesert.story.empty': 'The pool is dry! There is only sand and little stones. Mosey sighs, then looks up at the sky.',
  // chapter 2, the first water
  'redrockdesert.story.skitter': 'Skitter the roadrunner dashes up the road, peeping. Follow her to the top of the dry wash, where the water will start.',
  'redrockdesert.story.head': 'Skitter points at a far grey cloud, then back at the juniper. Go and sit in the shade, and watch the sky.',
  'redrockdesert.story.rain': 'A soft shower falls far away behind the buttes. You are dry in the shade. Sit and watch it.',
  'redrockdesert.story.bow': 'The shower is over, and a rainbow stands in the sky! Mosey hums.',
  'redrockdesert.story.run': 'Water is coming down the dry wash! Go to Skitter at the top of the wash, up on the high bank.',
  'redrockdesert.story.runs': 'Here it comes! Run along the high bank beside the water, down to the pool.',
  'redrockdesert.story.waits.mosey': 'Mosey has stopped to wait for you. Walk back to her, and she will go on. The pin shows where she is.',
  'redrockdesert.story.waits.skitter': 'Skitter has stopped to wait for you. Walk back to Skitter, and she will go on. The pin shows where she is.',
  'redrockdesert.story.waits.rusk': 'Rusk has stopped to wait for you. Walk back to Rusk, and the walk will go on. The pin shows where Rusk is.',
  'redrockdesert.story.bank': 'Mosey calls, "Up on the bank!" The water waits until you are up on the bank.',
  'redrockdesert.story.full': 'The water fills the pool! Run down to it and splash in the shallows.',
  'redrockdesert.story.splash': 'Splash! The pool is full, and Mosey hums. The rainbow fades in the drops.',
  // chapter 3, the stone windows
  'redrockdesert.story.gap': 'Skitter points north, through the Gap between the buttes. Did the high pools fill too? Follow her through the long shadows.',
  'redrockdesert.story.landing': 'You are through the Gap. A young bighorn lamb called Rusk waits by the cairn. Walk up and say hello.',
  'redrockdesert.story.rusk': 'Rusk hops once and points toward the stone fins, where a tiny bird is singing. Follow Rusk.',
  'redrockdesert.story.wren': 'A little canyon wren sings among the rocks. Listen to it.',
  'redrockdesert.story.slot': 'The wren flits into a narrow slot between the fins. Rusk points: follow into the slot, to its little stone window.',
  'redrockdesert.story.peek': 'Through the little stone window, two bighorn stand on a far ledge, calm and quiet. Rusk hums.',
  'redrockdesert.story.potholes': 'Rusk points back toward the potholes. The rain filled them too! Go and sit beside one.',
  'redrockdesert.story.pothole': 'Tiny bright things swim in the little pool. You sit quietly and watch them.',
  'redrockdesert.story.frame': 'The sun is going down. Rusk trots to the big arch in the bowl. Go and sit on the worn stone beside it.',
  'redrockdesert.story.sun': 'The arch holds the red sun, like a picture frame. Rusk steps in beneath it.',
  'redrockdesert.story.told': 'The sky turns deep blue, and the first stars come out. The first water has come, and the desert is glad. Mosey hums, far away.',
  // what to press
  'redrockdesert.prompt.hello': 'E — say hello to Mosey',
  'redrockdesert.prompt.look': 'E — look into the pool',
  'redrockdesert.prompt.sit': 'E — sit in the shade and watch the sky',
  'redrockdesert.prompt.splash': 'E — splash in the pool',
  'redrockdesert.prompt.rusk': 'E — say hello to Rusk',
  'redrockdesert.prompt.wren': 'E — listen to the wren',
  'redrockdesert.prompt.peek': 'E — peek through the little window',
  'redrockdesert.prompt.pothole': 'E — sit beside the pool',
  'redrockdesert.prompt.frame': 'E — sit on the worn stone and watch the sun',
});
addPhrases(REDROCKDESERT_LINES);
