// Place-job text lookup (a lazy file, imported only from src/jobs/). A recipe's `premise` and `finish` are phrase ids, but the phrase-table guard
// (test/clanphrases.test.js) wants every phrase() call to spell its id as a literal. So each place file registers a small table of literal
// calls, one thunk per id: registerJobText({ 'docks.job.finish': () => phrase('docks.job.finish') }), and jobText resolves a recipe's id through it.
import { phrase } from './tools.js';
import { note } from '../diagnostics.js';

const TABLE = /** @type {Map<string, () => string>} */ (new Map());

// The preview frame (bars, banner, skip hint) is its own lazy chunk (previewframe.js), fetched when a glimpse starts. The loader lives here, not in
// glimpselive.js, because this file's chunk is fetched with the jobs core and the runner's own chunk is at its ceiling. Returns the closer.
export function loadPreviewFrame(/** @type {HTMLElement} */ hudRoot, /** @type {string | null | undefined} */ title, /** @type {boolean | undefined} */ skipHint, /** @type {boolean} */ reduced) {
  let close = /** @type {(() => void) | null} */ (null);
  let open = true;
  void import('./previewframe.js').then((m) => { if (open) close = m.createPreviewFrame(hudRoot, title, skipHint, phrase('frame.skipHint'), reduced); }, (err) => { note('ui', err); return undefined; }); // a failed chunk: noted, the glimpse runs on without its bars
  return () => { open = false; close?.(); };
}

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

// The job's premise, said to a screen reader (docs/reviews/2026-12-10-a11y-new-screens.md, row 6). It lives here because this file's chunk is
// fetched with the jobs core, and the runner's own chunk is at its ceiling.
// A visually hidden polite live region of the job's own (not #hud-hint: the story card and the guide bubble watch that one). Nothing is drawn:
// it holds the same sentence as the job box's heading. The region goes in empty and the words follow a moment of walk time later, because many
// screen readers are silent for a live region that arrives with its text already in it. Said once a job; the job's dispose() takes it away.
// (Its class is not `job-say`: that is the job card's visible next-step line.)
export const SAY_AFTER = 0.25; // seconds of walk (job updates) between the empty region and its words

export function createPremiseVoice(/** @type {HTMLElement | null | undefined} */ hudRoot, /** @type {string | null | undefined} */ premise) {
  if (!hudRoot || !premise) return { tick() {}, dispose() {} };
  const el = (hudRoot.ownerDocument ?? document).createElement('div');
  el.className = 'job-announce';
  el.setAttribute('style', 'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);border:0;white-space:nowrap'); // hidden from the eye, not from a screen reader
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  hudRoot.appendChild(el);
  let wait = SAY_AFTER;
  let said = false;
  return {
    tick(/** @type {number} */ dt) {
      if (said || (wait -= dt) > 0) return;
      said = true;
      el.textContent = premise;
    },
    dispose() { said = true; el.remove(); },
  };
}
