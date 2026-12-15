// Place-job words (the lines the jobs chunk adds to the phrase table). A lazy file: imported only from src/jobs/. Job words may appear only at a job's
// finish, so there are few here; each recipe brings its own finish line. test/jobsfinish.test.js checks them.

import { rankWord } from '../wordset.js';
import { RANK_KEYS } from '../wordids.js';

export const LINES = Object.freeze({
  'job.first': 'A first time! 🌟',
  'job.ask': 'Sniff for a clue', // screen readers only (the job box's aria-label), never shown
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
  'job.item.lamp': 'lamp',
  'job.item.parcel': 'parcel',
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
  'woods.job.kitten.finish': 'Safe at last! Mother licks her kitten clean.',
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
  // A trouble she noticed while a hand-built job or an errand of the day is held (jobs/notice.js).
  'job.wait': 'Finish what you are doing first. ⏳',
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
  // What to do while a mother duck leads the way (places/duckfollow.js). No clan or series word.
  'ducks.job.follow': 'Follow the duck!',
  // Venice's three jobs (src/jobs/places/venice.js). No clan or series word.
  'venice.job.lamp.premise': 'A lamp drifts by the quay, and the ducks know where it goes.',
  'venice.job.lamp.finish': 'The lamp hangs lit, and the whole square gleams in the evening!',
  'venice.job.parcel.premise': 'A baker has a parcel that needs delivering across the bridges.',
  'venice.job.parcel.finish': 'The delivery is done! The baker nods their thanks.',
  'venice.job.pigeons.premise': 'The pigeons scatter across the square. Follow them to the well and sit.',
  'venice.job.pigeons.finish': 'The pigeons settle round the well, and you sit and watch them coo.',
  // The job set's names (src/jobs/jobset.js nameKey): a short noun phrase each, read by the welcome card's job line. No clan or series word in any.
  'job.name.docks.sardine': "Old Salty's sardines", 'job.name.docks.key': 'the stolen barge key', 'job.name.docks.kitten': 'the kitten up high',
  'job.name.woods.kitten': 'the wandering kitten', 'job.name.woods.border': 'the strange smell on the path', 'job.name.woods.elders': 'the hungry old cats',
  'job.name.park.picnic': 'the stolen sandwich',
  'job.name.neighborhood.seed': 'the stolen bird seed',
  'job.name.seaside.flag': 'the sandcastle flag',
  'job.name.river.duckling': 'the lost duckling',
  'job.name.moor.lost': 'the lost young cat',
  'job.name.pines.egg': 'the runaway egg',
  'job.name.gorge.echo': 'the echo in the caves',
  'job.name.venice.lamp': 'the lost lamp', 'job.name.venice.parcel': 'the parcel to deliver', 'job.name.venice.pigeons': 'the pigeon flock',
  'job.name.fair.juggler': "the juggler's pins",
  'job.name.roofs.pigeon': 'the lost pigeon',
  'job.name.house.toymouse': "Mochi's toy mouse",
  'job.name.farm.kitten': "the barn cat's kitten", 'job.name.farm.chicks': 'the lost chicks', 'job.name.farm.cow': "the cow's walk", 'job.name.farm.goat': 'the goat and the hat', 'job.name.farm.mice': 'the mice in the grain',
  'job.name.market.cheese': 'the rolling cheese', 'job.name.market.mouse': 'the playful mouse', 'job.name.market.glove': 'the dropped glove', 'job.name.market.pigeons': 'the cafe pigeons', 'job.name.market.bell': 'the bicycle bell', 'job.name.market.stray': 'the thin cat', 'job.name.market.fiddle': "the fiddler's song",
  'job.name.lighthouse.glasses': "the keeper's glasses", 'job.name.lighthouse.kitten': 'the missing kitten', 'job.name.lighthouse.lamp': 'the dark lamp',
  'job.name.greenhouse.hat': "the gardener's hat", 'job.name.greenhouse.seeds': 'the lost seeds', 'job.name.greenhouse.water': 'the thirsty plants',
  'job.name.moon.moonling': 'the bouncing moonling', 'job.name.moon.pebbles': 'the moon pebbles', 'job.name.moon.rounds': 'the base rounds', 'job.name.moon.guest': 'the moon guest', 'job.name.moon.bound': 'the big bounce', 'job.name.moon.rocket': 'the little rocket', 'job.name.moon.glove': 'the lost glove',
  'job.name.reef.hatchling': "Sela's little one", 'job.name.reef.camera': "the diver's camera", 'job.name.reef.lanterns': 'the dark lanterns', 'job.name.reef.glass': 'the sea glass', 'job.name.reef.school': 'the shy fish school', 'job.name.reef.shell': 'the lost shell', 'job.name.reef.rings': 'the bubble rings', 'job.name.reef.snail': 'the slow snail', 'job.name.reef.glove': 'the lost glove',
  'job.name.crystal.bat': 'the lost bat pup', 'job.name.crystal.glints': 'the missing glints', 'job.name.crystal.relight': 'the dim crystals', 'job.name.crystal.follow': 'the little light', 'job.name.crystal.change': 'the changing crystal', 'job.name.crystal.bug': 'the glow bugs', 'job.name.crystal.glove': 'the lost glove', 'job.name.crystal.tune': 'the humming wall', 'job.name.crystal.prisms': 'the turning prisms', 'job.name.crystal.moss': 'the glow moss', 'job.name.crystal.hide': 'the hiding game',
  'job.name.treehouse.kite': 'the stuck kite', 'job.name.treehouse.parcel': 'the parcel to deliver', 'job.name.treehouse.stamp': 'the missing stamp', 'job.name.treehouse.lanterns': 'the village lanterns', 'job.name.treehouse.postcard': 'the postcard', 'job.name.treehouse.acorns': 'the scattered acorns',
  'job.name.jungle.chick': 'the fallen parrot chick', 'job.name.jungle.umbrella': 'the lost umbrella', 'job.name.jungle.frog': 'the singing frog', 'job.name.jungle.boat': 'the little boat', 'job.name.jungle.vines': 'the tangled vines', 'job.name.jungle.rain': 'the rain song', 'job.name.jungle.slipper': 'the lost slipper',
  'job.name.snowville.ginger': 'the gingerbread cat', 'job.name.snowville.cones': 'the fir cones', 'job.name.snowville.otter': 'the sliding otter', 'job.name.snowville.button': 'the lost button', 'job.name.snowville.cup': 'the warm cup', 'job.name.snowville.lights': 'the village lights',
  // The job-set batches add their places' words (premise, finish, name) inside their own block (A Neighborhood+Park, B Seaside+Old House, C River+Moor, D Pines+Gorge, E Fair+Rooftops).
  // batch-A
  'neighborhood.job.glasses.premise': "Grandpa's glasses fell into the dog's yard, and the dog is dozing right there.",
  'neighborhood.job.glasses.finish': 'Grandpa puts his glasses on and smiles. The dog sleeps on!',
  'neighborhood.job.gate.premise': "A boy's garden key is stuck behind the gate. Only a cat fits through the flap.",
  'neighborhood.job.gate.finish': 'Click! The boy has his key, and the garden gate swings open.',
  'park.job.feathers.premise': 'A little girl is making a feather crown and needs three more feathers.',
  'park.job.feathers.finish': 'The crown is whole. She wears it proudly and shows you!',
  'park.job.butterfly.premise': 'An old woman lost her straw hat, and a butterfly keeps circling it.',
  'park.job.butterfly.finish': 'The hat is back on her head. The butterfly dances away!',
  'job.name.neighborhood.glasses': "Grandpa's glasses", 'job.name.neighborhood.gate': 'the key behind the gate',
  'job.name.park.feathers': 'the feather crown', 'job.name.park.butterfly': 'the hat and the butterfly',
  // batch-A end
  // batch-B
  // The Seaside's lunch and ball jobs (src/jobs/places/seaside.js) and the Old House's robin and cheese jobs (src/jobs/places/house.js). Mochi is a name; no clan or series word.
  'seaside.job.lunch.premise': "The fisherman's lunch fell in the sea, and the gulls are circling it.",
  'seaside.job.lunch.finish': 'Lunch is saved! The fisherman waves his thanks.',
  'seaside.job.ball.premise': "The wind took the kids' beach ball, and it is bouncing down the beach!",
  'seaside.job.ball.finish': 'The kids toss the ball again. What a game!',
  'house.job.robin.premise': 'A robin flew into the house and cannot find the way out.',
  'house.job.robin.finish': 'Out the window it flies, singing all the way.',
  'house.job.cheese.premise': 'A mouse took the cheese down to the cellar, and Mochi is too scared to go.',
  'house.job.cheese.finish': 'Mochi has her cheese back, and the little mouse is safe.',
  'job.name.seaside.lunch': "the fisherman's lunch", 'job.name.seaside.ball': 'the runaway beach ball',
  'job.name.house.robin': 'the lost robin', 'job.name.house.cheese': "Mochi's cheese",
  // batch-B end
  // batch-C
  // The River's kingfisher and dragonflies, the Moor's skylark and warren. No clan or series word; never the family word (so "baby rabbits").
  'river.job.kingfisher.premise': 'A kingfisher flashes between the willows. Follow it to its fishing spot!',
  'river.job.kingfisher.finish': 'Splash! The kingfisher caught a fish. What a clever bird!',
  'river.job.dragonfly.premise': 'Watch which stones the dragonflies land on. Then hop on them in the same order!',
  'river.job.dragonfly.finish': 'Up they spiral! You danced just like a dragonfly.',
  'moor.job.skylark.premise': 'A skylark is singing over the heath. Run with it across the stones to the lake!',
  'moor.job.skylark.finish': 'Up, up goes the skylark, singing just for you!',
  'moor.job.warren.premise': "Baby rabbits are playing by the warren. Creep close, and don't scare them!",
  'moor.job.warren.finish': 'A baby rabbit sniffs your nose, then they all hop home.',
  'job.name.river.kingfisher': 'the flashing kingfisher', 'job.name.river.dragonfly': 'the dancing dragonflies',
  'job.name.moor.skylark': 'the singing skylark', 'job.name.moor.warren': 'the baby rabbits',
  // batch-C end
  // batch-D
  // The Pines' owl and frog jobs. No clan or series word.
  'pines.job.owl.premise': 'A sleepy owl dropped a feather by its tree. Tiptoe in and fetch it!',
  'pines.job.owl.finish': 'The feather rests on the stones. Hoo-hoo, says the owl!',
  'job.item.feather': 'owl feather',
  'job.name.pines.owl': "the owl's feather",
  'pines.job.frog.premise': 'A frog has hopped away from the bog. Catch up with it and see where it goes!',
  'pines.job.frog.finish': 'Three frogs sing together. What a croaky song!',
  'job.name.pines.frog': 'the runaway frog',
  // The Gorge's glitter and toy jobs. The toy's owner is "a kitten" in both word sets.
  'gorge.job.glitter.premise': 'Something glitters at the back of the Glitter Cave. Copy its chimes to reach it!',
  'gorge.job.glitter.finish': 'The whole cave glows gold and sings you a little tune!',
  'job.name.gorge.glitter': 'the glittering cave',
  'gorge.job.toy.premise': "A kitten's toy mouse fell in the stream. Keep pace with it and rescue it!",
  'gorge.job.toy.finish': 'Squeak! Safe and sound. A tiny paw waves from up high.',
  'job.name.gorge.toy': 'the floating toy mouse',
  // batch-D end
  // batch-E
  // The Fairground's two jobs (fortune teller's ball, music box tune) and the Rooftops' two (the kite, the chimney game). No clan or series word.
  'fair.job.fortune.premise': "The fortune teller's crystal ball rolled away down the midway!",
  'fair.job.fortune.finish': 'The ball is back on its stand. The fortune teller smiles at you!',
  'fair.job.tune.premise': "The merry-go-round's music box lost its tune. Can you play it back?",
  'fair.job.tune.finish': 'The tune is back, and the horses go round to your music!',
  'roofs.job.kite.premise': 'A kite snagged on a chimney, and the wind keeps tugging it loose.',
  'roofs.job.kite.finish': 'The kite floats down to a happy wave from the street!',
  'roofs.job.chimneys.premise': 'The pigeons play follow-the-pigeon across the chimneys. Can you copy them?',
  'roofs.job.chimneys.finish': 'You copied every chimney! The pigeons coo and the smoke curls round.',
  'roofs.job.longleap.premise': 'A pigeon dropped something shiny on a far roof.',
  'roofs.job.longleap.finish': 'The pigeon has its thimble back. A magpie is eyeing the lantern roof.',
  'job.name.fair.fortune': 'the rolling crystal ball', 'job.name.fair.tune': "the music box's tune",
  'job.name.roofs.kite': 'the snagged kite', 'job.name.roofs.chimneys': 'the chimney game', 'job.name.roofs.longleap': 'the long leap',
  'fair.job.fortune.item': 'crystal ball',
  // batch-E end
});
