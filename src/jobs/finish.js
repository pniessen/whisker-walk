// A place job's finish (place jobs, Task 8): the ONLY place a job's words may appear between its opening and its end. Pays the job, records it,
// shows the finished job box for a few seconds, then clears it. The finish line reaches the child once, as the discovery toast of the first award.
// A lazy file (imported from src/jobs/ only).
import { phrase, recordJobDone } from './tools.js';
import { jobText } from './jobtext.js';

export const FINISH_SHOW_MS = 6000;

// Pays the job and records it, once, the moment its last step is done (the ending scene and the finish box come after, and a walk left during
// them has already been paid). -> { paid, first, line }.
export function payJob({ log, progression, recipe, place }) {
  const line = jobText(recipe, 'finish');
  let paid = log.awardOnce('placejob', 'place-job', line) || 0;
  const { first } = recordJobDone(progression, recipe.id, place);
  if (first) paid += log.awardOnce('placejobfirst', 'place-job-first', phrase('job.first')) || 0;
  return { paid, first, line };
}

// -> Promise<{ paid, first }>. `box` is the job box (jobbox.js): box.set(view | null). `result` = what payJob already returned (the live job pays
// at its last step); without it the job is paid here.
export async function finishJob({ log, progression, box, recipe, place, heading, stamps, result, wait = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const { paid, first, line } = result ?? payJob({ log, progression, recipe, place });
  box.set({ heading, stamps, current: stamps.length, finish: line });
  await wait(FINISH_SHOW_MS);
  if (!box.disposed) box.set(null);
  return { paid, first };
}
