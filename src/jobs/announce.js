// The job's premise, said to a screen reader (docs/reviews/2026-12-10-a11y-new-screens.md, row 6). Lazy jobs chunk only.
// A visually hidden polite live region of the job's own (not #hud-hint: the story card and the guide bubble watch that one). Nothing is drawn:
// it holds the same sentence as the job box's heading. The region goes in empty and the words follow a moment of walk time later, because many
// screen readers are silent for a live region that arrives with its text already in it. Said once a job; the job's dispose() takes it away.
import { ensureJobStyle } from './jobbox.js';

export const SAY_AFTER = 0.25; // seconds of walk (job updates) between the empty region and its words
const CSS = `
.job-say { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); border: 0; white-space: nowrap; }
`;

export function createPremiseVoice(/** @type {HTMLElement | null | undefined} */ hudRoot, /** @type {string | null | undefined} */ premise) {
  if (!hudRoot || !premise) return { tick() {}, dispose() {} };
  ensureJobStyle(hudRoot, CSS);
  const el = (hudRoot.ownerDocument ?? document).createElement('div');
  el.className = 'job-say';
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
