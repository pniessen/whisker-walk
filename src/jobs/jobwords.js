// Place-job words that belong to no one place (the lines the jobs chunk adds to the phrase table). A lazy file: imported only from src/jobs/. Job words may appear only at a job's
// finish, so there are few here; each recipe brings its own finish line. test/jobsfinish.test.js checks them.
// A place's own words (its premise and finish lines and its job names) live in src/jobs/places/<id>jobs.js, beside its rows, and join this table when that file is imported.

import { LINES, addJobWords } from './jobwordtable.js';

export { LINES };

addJobWords({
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
  'job.item.feather': 'owl feather',
  // A trouble she noticed while a hand-built job or an errand of the day is held (jobs/notice.js).
  'job.wait': 'Finish what you are doing first. ⏳',
  // What to do while a mother duck leads the way (places/duckfollow.js). No clan or series word.
  'ducks.job.follow': 'Follow the duck!',
});

// The job-set batches used to add their places' words inside their own block here; a place's words now go in its own jobs file. The anchors stay for test/jobsprops.test.js.
// batch-A
// batch-A end
// batch-B
// batch-B end
// batch-C
// batch-C end
// batch-D
// batch-D end
// batch-E
// batch-E end
