// "Follow the duck!" (lazy jobs chunk only): the step effect 'duck-follow'. While a step in which a mother duck leads the way runs, three short words stand low
// on the screen (the owner's rule: a thing she can use says what to do). It leaves with the step. Text goes in by textContent.
import { registerStepFx } from '../kindslive.js';
import { ensureJobStyle } from '../jobbox.js';
import { phrase } from '../tools.js';

const CSS = `
#hud-job-follow {
  position: absolute; left: 50%; bottom: calc(max(16px, env(safe-area-inset-bottom)) + 52px); transform: translateX(-50%);
  width: max-content; max-width: calc(100vw - 48px); pointer-events: none; text-align: center;
  background: rgba(20,26,38,0.7); border-radius: 12px; padding: 8px 16px; font-size: 20px; font-weight: 700;
}
#hud.job-glimpse #hud-job-follow { visibility: hidden; }
html.tv #hud-job-follow { bottom: calc(var(--tv-s, 1) * 90px); font-size: calc(34px * var(--tv-s, 1)); }
`;

/** @type {import('../../types/jobs.js').StepFx<{ el: HTMLElement | null }>} */
const follow = {
  enter() {
    const hud = globalThis.document?.getElementById?.('hud');
    if (!hud) return { el: null };
    ensureJobStyle(hud, CSS);
    const el = hud.ownerDocument.createElement('div');
    el.id = 'hud-job-follow';
    el.textContent = phrase('ducks.job.follow');
    hud.appendChild(el);
    return { el };
  },
  exit(f) { f.el?.remove(); },
};
registerStepFx('duck-follow', follow);
