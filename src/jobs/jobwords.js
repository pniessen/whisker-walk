// Place-job words (the lines the jobs chunk adds to the phrase table). A lazy file: imported only from src/jobs/. Job words may appear only at a job's
// finish, so there are few here; each recipe brings its own finish line. test/jobsfinish.test.js checks them.
import { addPhrases } from '../clanphrases.js';

export const LINES = Object.freeze({
  'job.first': 'A first time! 🌟',
  'job.ask': 'Sniff for a clue', // screen readers only (the job box's aria-label), never shown
  'job.extras': "Today's extras",
});

addPhrases(LINES);
