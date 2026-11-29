// Place-job words (the lines the jobs chunk adds to the phrase table). A lazy file: imported only from src/jobs/. Job words may appear only at a job's
// finish, so there are few here; each recipe brings its own finish line. test/jobsfinish.test.js checks them.

export const LINES = Object.freeze({
  'job.first': 'A first time! 🌟',
  'job.ask': 'Sniff for a clue', // screen readers only (the job box's aria-label), never shown
  'job.extras': "Today's extras",
  // what a carried job item is called in the E prompts ("E — pick up the sardine"); one per kind in recipe.js's ITEM_KINDS
  'job.item.sardine': 'sardine',
  'job.item.key': 'key',
  'job.item.kitten': 'kitten',
  'job.item.mouse': 'toy mouse',
  'job.item.fish': 'fish',
  'job.item.sea-glass': 'piece of sea glass',
  'job.item.camera': 'camera',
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
});

