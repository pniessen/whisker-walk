// Place-job text lookup (a lazy file, imported only from src/jobs/). A recipe's `premise` and `finish` are phrase ids, but the phrase-table guard
// (test/clanphrases.test.js) wants every phrase() call to spell its id as a literal. So each place file registers a small table of literal
// calls, one thunk per id: registerJobText({ 'docks.job.finish': () => phrase('docks.job.finish') }), and jobText resolves a recipe's id through it.
const TABLE = /** @type {Map<string, () => string>} */ (new Map());

export function registerJobText(/** @type {Record<string, () => string>} */ thunks) {
  for (const [id, fn] of Object.entries(thunks)) TABLE.set(id, fn);
}

// jobText(recipe, 'premise' | 'finish') -> the line, in the word set now chosen.
export function jobText(/** @type {{ premise?: string, finish?: string } | undefined} */ recipe, /** @type {string} */ which) {
  if (which !== 'premise' && which !== 'finish') throw new Error(`jobText only reads a job's premise or finish, never "${which}"`); // no step text, structurally
  const id = /** @type {string} */ (recipe?.[which]);
  const fn = TABLE.get(id);
  if (!fn) throw new Error(`no job text registered for ${which} "${id}"`);
  return fn();
}
