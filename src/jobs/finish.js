// A place job's finish (place jobs, Task 8): the ONLY place a job's words may appear between its opening and its end. Pays the job, records it,
// shows the finished job box for a few seconds, then clears it. The finish line reaches the child once, as the discovery toast of the first award.
// A lazy file (imported from src/jobs/ only).
import { phrase, recordJobDone } from './tools.js';
import { jobText } from './jobtext.js';
import { JOB_SET } from './jobset.js';

export const FINISH_SHOW_MS = 6000;

/** @typedef {{ awardOnce: (kind: string, key: string, line: string) => number | undefined | null }} PayLog */
/** @typedef {Parameters<typeof import('./jobsave.js').recordJobDone>[0]} Progression */
/** @typedef {{ id: string, finish: string, premise: string }} JobRecipe */
// Pays the job and records it, once, the moment its last step is done (the ending scene and the finish box come after, and a walk left during
// them has already been paid). -> { paid, first, line }.
export function payJob(/** @type {{ log: PayLog, progression: Progression, recipe: JobRecipe, place: string }} */ { log, progression, recipe, place }) {
  const line = jobText(recipe, 'finish');
  // Keyed by the job, so a second, different job in one walk pays too (the same one finishing twice does not). The key also carries the stats the job's row
  // trains (jobset.js), which is what the card promised and what grows (catstats/grow.js reads them off it).
  const stats = JOB_SET.find((r) => r.id === recipe.id)?.stats ?? [];
  let paid = log.awardOnce('placejob', `place-job:${recipe.id}:${stats.join('-')}`, line) || 0;
  const { first } = recordJobDone(progression, recipe.id, place);
  if (first) paid += log.awardOnce('placejobfirst', `place-job-first:${recipe.id}`, phrase('job.first')) || 0;
  return { paid, first, line };
}

// -> Promise<{ paid, first }>. `box` is the job box (jobbox.js): box.set(view | null). `result` = what payJob already returned (the live job pays
// at its last step); without it the job is paid here.
export async function finishJob(/** @type {{ log: PayLog, progression: Progression, box: { set(view: object | null): void, disposed?: boolean }, recipe: JobRecipe, place: string, heading: string, stamps: (string | null)[], result?: ReturnType<typeof payJob> | null, wait?: (ms: number) => Promise<unknown> }} */ { log, progression, box, recipe, place, heading, stamps, result, wait = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const { paid, first, line } = result ?? payJob({ log, progression, recipe, place });
  box.set({ heading, stamps, current: stamps.length, finish: line });
  await wait(FINISH_SHOW_MS);
  if (!box.disposed) box.set(null);
  return { paid, first };
}
