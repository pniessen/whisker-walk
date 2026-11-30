// Place-job words (the lines the jobs chunk adds to the phrase table). A lazy file: imported only from src/jobs/. Job words may appear only at a job's
// finish, so there are few here; each recipe brings its own finish line. test/jobsfinish.test.js checks them.

import { rankWord } from '../wordset.js';
import { RANK_KEYS } from '../wordids.js';

export const LINES = Object.freeze({
  'job.first': 'A first time! 🌟',
  'job.ask': 'Sniff for a clue', // screen readers only (the job box's aria-label), never shown
  'job.extras': "Today's extras",
  // what a carried job item is called in the E prompts ("E — pick up the sardine"); one per kind in recipe.js's ITEM_KINDS
  'job.item.sardine': 'sardine',
  'job.item.key': 'key',
  'job.item.kitten': 'kitten',
  'job.item.mouse': 'mouse',
  'job.item.fish': 'fish',
  'job.item.sea-glass': 'piece of sea glass',
  'job.item.camera': 'camera',
  'job.item.seedbag': 'seed bag',
  'job.item.sandwich': 'sandwich',
  'job.item.pin': 'juggling pin',
  'job.item.chick': 'chick',
  'job.item.cheese': 'cheese',
  'job.item.toymouse': 'toy mouse',
  'job.item.flag': 'flag',
  'job.item.glasses': 'glasses',
  'job.item.kite': 'kite',
  'job.item.hat': 'straw hat',
  'job.item.egg': 'duck egg',
  'job.item.gingerbread': 'gingerbread cat',
  'job.item.parrotchick': 'parrot chick',
  'job.item.batpup': 'bat pup',
  'job.item.duckling': 'duckling',
  'job.item.frog': 'frog',
  // The Docks' three jobs (src/jobs/places/docks.js): one premise on the Ready card, one finish line.
  'docks.job.sardine.premise': 'Old Salty is hungry, and the fish market is full of sardines.',
  'docks.job.sardine.finish': "Old Salty purrs. He'll remember that.",
  'docks.job.key.premise': "A sneaky rat has run off with the old barge's key.",
  'docks.job.key.finish': 'The barge door swings open. What a cosy surprise!',
  'docks.job.kitten.premise': 'A kitten is stuck up high, and its mother is calling.',
  'docks.job.kitten.finish': 'Safe at last! Mother nuzzles her kitten.',
  // The Reef's three jobs (src/jobs/places/reef.js)
  'reef.job.hatchling.premise': 'Sela keeps circling the kelp. Her little one is missing.',
  'reef.job.hatchling.finish': 'The little turtle snuggles under Sela. Safe and sound!',
  'reef.job.camera.premise': 'Something is flashing by the octopus. It looks like a diver\'s camera!',
  'reef.job.camera.finish': 'Click! The divers take her picture. What a catch!',
  'reef.job.lanterns.premise': 'The lantern corals have gone dark, and the Glow Cave is shining.',
  'reef.job.lanterns.finish': 'The lanterns light up and the whole reef celebrates!',
  // The Woods' three jobs (src/jobs/places/woods.js). No clan or series word (nor camp): "the old cats", "a stranger", "home".
  'woods.job.kitten.premise': 'A little kitten has wandered off, and its mother is calling.',
  'woods.job.kitten.finish': 'Home at last! Mother licks her kitten clean.',
  'woods.job.border.premise': 'Something smells strange on the north path, and a cat is bristling.',
  'woods.job.border.finish': 'The stranger is gone, and the border is safe again.',
  'woods.job.elders.premise': 'The old cats are hungry, and the brambles are full of mice.',
  'woods.job.elders.finish': 'The old cats feast and purr. Thank you!',
  // The Park's job (src/jobs/places/park.js)
  'park.job.picnic.premise': 'A squirrel stole the picnic sandwich, and a little girl is hungry.',
  'park.job.picnic.finish': 'Lunch is saved. She shares the crust with you!',
  // The Neighbourhood's seed job (src/jobs/places/neighborhood.js)
  'neighborhood.job.seed.premise': 'A squirrel ran off with the bird seed, and the little birds are hungry.',
  'neighborhood.job.seed.finish': 'The birds are eating again. They sing just for you!',
  // The Farm's job (src/jobs/places/farm.js)
  'farm.job.kitten.premise': "The barn cat's kitten wandered into the wheat, and she is calling for it.",
  'farm.job.kitten.finish': 'Back in the hayloft, safe and warm with Mum.',
  // The Market's job (src/jobs/places/market.js). No clan or series word, so it reads the same in every word set.
  'market.job.cheese.premise': 'A cheese rolled off the cheese stall, and it is still rolling!',
  'market.job.cheese.finish': 'The cheese is home. You get a tiny nibble!',
  // The Fairground's juggler job (src/jobs/places/fair.js)
  'fair.job.juggler.premise': "The juggler's pins flew everywhere, and the show starts soon.",
  'fair.job.juggler.finish': 'The show goes on, and the crowd cheers for you!',
  // The Rooftops' job (src/jobs/places/roofs.js). No clan or series word.
  'roofs.job.pigeon.premise': 'The youngest pigeon got lost on the clock tower and cannot fly home.',
  'roofs.job.pigeon.finish': 'Home to the loft! The pigeons coo a thank-you.',
  // The Seaside's job (src/jobs/places/seaside.js). No clan or series word.
  'seaside.job.flag.premise': 'A gull stole the flag off a sand castle, and the little boy is sad.',
  'seaside.job.flag.finish': 'The castle has its flag again. Best castle on the beach!',
  // The Old House's job (src/jobs/places/house.js). Mochi is a name, no clan or series word.
  'house.job.toymouse.premise': 'Mochi lost her toy mouse, and she will not nap without it.',
  'house.job.toymouse.finish': 'Mochi curls up with her mouse and falls asleep.',
  // Lighthouse Point's job (src/jobs/places/lighthouse.js). No clan or series word.
  'lighthouse.job.glasses.premise': 'The keeper lost her glasses, and a crab is carrying them off!',
  'lighthouse.job.glasses.finish': 'The keeper can see again, and Biscuit purrs.',
  // The Treehouse Village's job (src/jobs/places/treehouse.js). No clan or series word.
  'treehouse.job.kite.premise': "The children's kite is stuck high in the treetops.",
  'treehouse.job.kite.finish': 'The kite flies again! The children wave to you.',
  // The Greenhouse's job (src/jobs/places/greenhouse.js). No clan or series word.
  'greenhouse.job.hat.premise': 'A little bird took the gardener\'s straw hat for a nest!',
  'greenhouse.job.hat.finish': 'The gardener has her hat back. Thank you, cat!',
  'jungle.job.chick.premise': 'A baby parrot fell from its nest, and the parrots are calling.',
  'jungle.job.chick.finish': 'Back in the nest! The parrots sing a jungle song.',
  // The Crystal Cave's job (src/jobs/places/crystal.js). No clan or series word.
  'crystal.job.bat.premise': 'A baby bat is lost in the dark, and its mother is squeaking.',
  'crystal.job.bat.finish': 'Mother and baby, together again. The crystals shine!',
  // The Moon's job (src/jobs/places/moon.js). No clan or series word.
  'moon.job.moonling.premise': 'A little moonling bounced away, and its mum is calling from the crater.',
  'moon.job.moonling.finish': 'Home! The moonlings glow brighter, just for you.',
  // Snowville's job (src/jobs/places/snowville.js). No clan or series word.
  'snowville.job.ginger.premise': "The baker's gingerbread went missing, and there are crumbs in the snow.",
  'snowville.job.ginger.finish': 'The gingerbread is back. The baker gives you a warm crumb!',
  // The Moor's job (src/jobs/places/moor.js). The young cat's rank is read from the word set in use when the card is shown, never typed here; no other clan word.
  'moor.job.lost.premise': () => `A young ${rankWord(RANK_KEYS.apprentice)} is lost on the heath, and a storm is coming.`,
  'moor.job.lost.finish': 'Safe at home before the rain. Well done!',
  // The Gorge's job (src/jobs/places/gorge.js). The young cat's rank is read from the word set in use when the card is shown, never typed here; no other clan word.
  'gorge.job.echo.premise': () => `A young ${rankWord(RANK_KEYS.apprentice)} is lost in the caves, and her mew echoes.`,
  'gorge.job.echo.finish': 'Up on the ledge, safe at home. What a climb!',
  // The River's job (src/jobs/places/river.js). No clan or series word ("the ducks", "the reeds").
  'river.job.duckling.premise': 'A duckling drifted off into the reeds, and its mother is calling.',
  'river.job.duckling.finish': 'Back with the family! The ducks paddle home.',
  // The Pines' job (src/jobs/places/pines.js). No clan or series word.
  'pines.job.egg.premise': 'A duck egg rolled into the lake, and the ducks are worried.',
  'pines.job.egg.finish': 'The egg is safe in the nest. Soon it will hatch!',
});
