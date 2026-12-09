// The two lines of the old "next thing" row that must not be lost, now in the story line's place on home: the first-walk line
// ("A friend is waiting outside. Tap Explore!", ui/nextthing.js rule 2) and the pick-your-home line (rule 4). Same words, same taps.
// Every other rule of that row is gone from home. First walk comes first, then pick your home, then (not here) the story line.
import { escapeHtml } from '../escapehtml.js';
import { nextThing } from './nextthing.js';
import { CATALOG } from '../progression.js';
import { note } from '../diagnostics.js';

/** @param {import('../types/save.js').State} s @param {{ catalog: typeof CATALOG, touch: boolean }} ctx @returns {string} the button, or '' when neither line is due */
export function promptHtml(s, { catalog, touch }) {
  let t;
  try { t = nextThing(s, { catalog, guideName: s.tutorial?.guide ?? null, touch }); } catch (err) { note('ui', err); return ''; }
  if ((t.rule !== 2 && t.rule !== 4) || !t.text || !t.action) return '';
  return `<button type="button" class="dr-story dr-prompt" data-prompt="${escapeHtml(t.action)}" data-prompt-rule="${Number(t.rule) || 0}">`
    + `<span class="dr-story-icon" aria-hidden="true">${escapeHtml(t.pic || '')}</span><span class="dr-story-text"><b>${escapeHtml(t.text)}</b></span></button>`;
}

/** A tap on the prompt: 'pick' brings the clan cards up, anything else presses Explore. Returns true when it was a prompt tap. */
export function promptTap(/** @type {EventTarget | { closest?: (sel: string) => Element | null } | null} */ target, /** @type {{ pick: () => void, start: () => void }} */ run) {
  const el = /** @type {{ closest?: (sel: string) => Element | null } | null} */ (target)?.closest?.('[data-prompt]');
  if (!el) return false;
  if (el.getAttribute('data-prompt') === 'pick') run.pick(); else run.start();
  return true;
}
