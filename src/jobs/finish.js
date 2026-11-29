// A place job's finish (place jobs, Task 8): the ONLY place a job's words may appear between its opening and its end. Pays the job, records it,
// shows the finished job box for a few seconds, then clears it. The finish line reaches the child once, as the discovery toast of the first award.
// A lazy file (imported from src/jobs/ only).
import { phrase } from '../clanphrases.js';
import { recordJobDone } from './jobsave.js';
import './jobwords.js';
import { jobText } from './jobtext.js';

export const FINISH_SHOW_MS = 6000;

// -> Promise<{ paid, first }>. `box` is the job box (jobbox.js): box.set(view | null).
export async function finishJob({ log, progression, box, recipe, place, heading, stamps, wait = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const line = jobText(recipe, 'finish');
  let paid = log.awardOnce('placejob', 'place-job', line) || 0;
  const { first } = recordJobDone(progression, recipe.id, place);
  if (first) paid += log.awardOnce('placejobfirst', 'place-job-first', phrase('job.first')) || 0;
  box.set({ heading, stamps, current: stamps.length, finish: line });
  await wait(FINISH_SHOW_MS);
  if (!box.disposed) box.set(null);
  return { paid, first };
}
