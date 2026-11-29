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
});

