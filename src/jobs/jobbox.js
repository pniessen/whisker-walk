// The job box (place jobs, Task 7): while a job runs it takes the goals box's
// place. A heading (the job's premise) and one numbered blank a step; a done
// step shows its small picture (a "stamp"), never words. Lives in the lazy
// jobs chunk, so it brings its own CSS. All text goes in by textContent.
import { phrase } from './tools.js';
const STYLE_ID = 'hud-job-style';
const CSS = `
.hud-job {
  position: absolute; top: calc(max(16px, env(safe-area-inset-top)) + 48px); left: max(16px, env(safe-area-inset-left));
  background: rgba(20,26,38,0.55); border-radius: 10px; padding: 8px 12px;
  font-size: 14px; max-width: 300px; text-shadow: 0 1px 1px rgba(0,0,0,0.6);
}
.hud-job.hidden { display: none; }
.hud-job.tap { pointer-events: auto; z-index: 2; cursor: pointer; touch-action: manipulation; }
#hud.job-on #hud-goals { display: none; }
#hud.job-glimpse .hud-job { visibility: hidden; } /* the caption says the same words, and on a phone it would sit over the box */
.hud-job .job-head { font-weight: 700; margin-bottom: 4px; overflow-wrap: anywhere; }
.hud-job .job-say { margin-bottom: 5px; font-size: 13px; line-height: 1.25; color: #ffe9b8; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
html.phone .hud-job .job-say, body.touch-mode .hud-job .job-say { margin-bottom: 3px; font-size: 12px; }
html.tv .hud-job .job-say, html.tv body.touch-mode .hud-job .job-say { font-size: calc(24px * var(--tv-s, 1)); margin-bottom: calc(8px * var(--tv-s, 1)); }
.hud-job ol { list-style: none; margin: 0; padding: 0; display: flex; gap: 6px; flex-wrap: wrap; }
.hud-job li { min-width: 28px; height: 28px; line-height: 28px; text-align: center; font-size: 20px; border-radius: 8px; background: rgba(255,255,255,0.1); }
.hud-job li.now { background: rgba(255,246,226,0.35); animation: job-now 1.4s ease-in-out infinite; }
.hud-job li.pop { animation: job-pop 0.45s ease-out; }
.hud-job .job-finish { font-size: 20px; }
.hud-job.reduced li.now, .hud-job.reduced li.pop { animation: none; }
@keyframes job-now { 0%, 100% { opacity: 0.7; } 50% { opacity: 1; } }
@keyframes job-pop { 0% { transform: scale(0.3); } 70% { transform: scale(1.3); } 100% { transform: scale(1); } }
@media (max-width: 480px) {
  .hud-job { font-size: 14px; line-height: 1.2; padding: 6px 9px;
    max-width: calc(100vw - max(16px, env(safe-area-inset-left)) - max(16px, env(safe-area-inset-right)) - var(--map-size) - 12px); }
}
@media (max-width: 800px) and (max-height: 500px) { .hud-job { max-width: 220px; } }
/* A phone (and a narrow or tablet touch screen): small type, the whole line (it wraps), then the stamps; the box steps aside while a hint bubble is up. */
html.phone .hud-job, body.touch-mode .hud-job { max-width: 220px; padding: 4px 10px; }
html.phone .hud-job .job-head, body.touch-mode .hud-job .job-head { margin-bottom: 2px; font-size: 13px; }
html.phone .hud-job li, body.touch-mode .hud-job li { min-width: 24px; height: 24px; line-height: 24px; font-size: 16px; }
@media (max-width: 900px) { body.touch-mode #hud.hinting:not(.hint-chip) .hud-job { display: none; } }
/* TV mode and the Board: the same size as the goals box it stands in for (tv.css: 28 px, 560 px wide, 76 px down), all scaled by --tv-s.
   html.tv body.touch-mode outranks the phone rules above (the Board plays by touch). */
html.tv .hud-job, html.tv body.touch-mode .hud-job {
  top: calc(var(--tv-s, 1) * 76px); font-size: calc(28px * var(--tv-s, 1)); line-height: 1.25; max-width: calc(560px * var(--tv-s, 1));
  padding: calc(10px * var(--tv-s, 1)) calc(16px * var(--tv-s, 1)); border-radius: calc(14px * var(--tv-s, 1));
}
html.tv .hud-job .job-head, html.tv body.touch-mode .hud-job .job-head { font-size: calc(28px * var(--tv-s, 1)); margin-bottom: calc(8px * var(--tv-s, 1)); }
html.tv .hud-job ol { gap: calc(8px * var(--tv-s, 1)); }
html.tv .hud-job li, html.tv body.touch-mode .hud-job li {
  min-width: calc(48px * var(--tv-s, 1)); height: calc(48px * var(--tv-s, 1)); line-height: calc(48px * var(--tv-s, 1)); font-size: calc(32px * var(--tv-s, 1)); border-radius: calc(10px * var(--tv-s, 1));
}
html.tv .hud-job .job-finish { font-size: calc(28px * var(--tv-s, 1)); }
`;

// One style element for everything the jobs chunk draws. `extra` is appended once (keyed by its first selector).
export function ensureJobStyle(/** @type {HTMLElement} */ hudRoot, extra = '') {
  const doc = hudRoot.ownerDocument ?? document;
  let st = doc.getElementById(STYLE_ID);
  if (!st) {
    st = doc.createElement('style');
    st.id = STYLE_ID;
    st.textContent = CSS;
    (doc.head ?? hudRoot).appendChild(st);
  }
  const key = extra.trim().split(/\s*\{/)[0];
  if (extra && !st.textContent.includes(key)) st.textContent += extra;
  return st;
}

export function createJobBox(/** @type {HTMLElement} */ hudRoot, { reduced = false, onTap = /** @type {(() => void) | null} */ (null) } = {}) {
  const doc = hudRoot.ownerDocument ?? document;
  ensureJobStyle(hudRoot);
  const el = doc.createElement('div');
  el.className = 'hud-job hidden' + (reduced ? ' reduced' : '');
  const goals = hudRoot.querySelector('#hud-goals');
  if (goals && typeof goals.after === 'function') goals.after(el); else hudRoot.appendChild(el);
  if (typeof onTap === 'function') {
    // Tapping the box asks for help (the pad's X and E do the same). Only the box takes pointer events; the camera-look drag underneath must not start from it.
    el.classList.add('tap');
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', phrase('job.ask'));
    el.addEventListener('pointerdown', (/** @type {Event} */ e) => { e.stopPropagation?.(); });
    el.addEventListener('click', (/** @type {Event} */ e) => { e.stopPropagation?.(); onTap(); });
  }
  /** @type {(string | null)[]} */ let prev = [];
  let disposed = false;

  function set(/** @type {{ heading: string, stamps: (string | null)[], current: number, finish?: string, say?: string } | null} */ view) {
    if (!view) {
      el.classList.add('hidden');
      hudRoot.classList.remove('job-on');
      el.replaceChildren();
      prev = [];
      return;
    }
    const head = doc.createElement('div');
    head.className = 'job-head';
    head.textContent = view.heading;
    /** @type {HTMLElement[]} */ const kids = [head];
    if (view.finish) {
      const fin = doc.createElement('div');
      fin.className = 'job-finish';
      fin.textContent = view.finish;
      kids.push(fin);
    } else {
      if (view.say) {
        const say = doc.createElement('div');
        say.className = 'job-say';
        say.textContent = view.say;
        kids.push(say);
      }
      const ol = doc.createElement('ol');
      view.stamps.forEach((/** @type {string | null} */ st, /** @type {number} */ i) => {
        const li = doc.createElement('li');
        const done = typeof st === 'string' && st !== '';
        li.textContent = done ? st : '○';
        if (!done && i === view.current) li.classList.add('now');
        if (done && !reduced && !prev[i]) li.classList.add('pop');
        ol.appendChild(li);
      });
      kids.push(ol);
    }
    prev = view.stamps.slice();
    el.replaceChildren(...kids);
    el.classList.remove('hidden');
    hudRoot.classList.add('job-on');
  }
  function dispose() {
    disposed = true;
    el.remove();
    hudRoot.classList.remove('job-on');
  }
  return { set, dispose, get disposed() { return disposed; } };
}
