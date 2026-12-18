// Every test file starts with every place's job rows and words in (src/jobs/allrows.js), as the game has them once the map card or a walk has asked:
// the job set and the job words are filled place by place from src/jobs/places/<id>jobs.js, and a test that reads JOB_SET or LINES reads the whole of them.
import { loadAllRows } from '../../src/jobs/allrows.js';

await loadAllRows();
