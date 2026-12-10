// The start-up side of the story line (ui/storyline.js): a slot, a loader and the HTML, nothing else. The line's words and rules
// (the story cards' tables and the place stories' cards) are a lazy chunk, fetched once the first time home or the map asks, so
// home and the map's place card draw the line a moment after they first appear (`onReady` draws them again) and never wait for it.
// Nothing here may import storyline.js statically; test/storyline.test.js reads the source to keep it so. Under vitest the chunk
// is imported at once (top-level await), as sheetseam.js does.
import { escapeHtml } from '../escapehtml.js';
import './storyline.css';

export const storyChunk = { mod: /** @type {typeof import('./storyline.js') | null} */ (import.meta.env.MODE === 'test' ? await import('./storyline.js') : null) };
const waiting = new Set(); // (each caller's own function once: a render asks every time)
let loading = /** @type {Promise<unknown> | null} */ (null);

/** Fetches the chunk once (a failed fetch is tried again at the next ask); `onReady` runs when it has arrived and was not here before. */
export function loadStoryLine(onReady = () => {}) {
  if (storyChunk.mod) return Promise.resolve();
  loading ??= import('./storyline.js').then((m) => { storyChunk.mod = m; }).catch(() => { loading = null; });
  waiting.add(onReady);
  return loading.then(() => { const run = [...waiting]; waiting.clear(); if (storyChunk.mod) for (const f of run) f(); });
}

/** The story line of a place, or null (no chunk yet, or nothing to say there). Starts the fetch. */
/** @param {string} place @param {import('../types/save.js').State | null | undefined} state */
export function storyLineOf(place, state) {
  if (!storyChunk.mod) { loadStoryLine(); return null; }
  try { return storyChunk.mod.storyLine(place, state); } catch { return null; }
}

/** True when a story is under way in this place (the map's 📖 badge). */
export const storyOnIn = (/** @type {string} */ place, /** @type {import('../types/save.js').State | null | undefined} */ state) => storyLineOf(place, state)?.badge === true;

/** The line as HTML, escaped: the first of its lines in bold, the rest as they are. '' for none. `button` (a place id): a button that opens that place's story card (home); else a plain box with the class `cls`. */
export function storyLineHtml(/** @type {import('./storyline.js').StoryLine | null} */ line, { button = '', cls = 'wm-card-storyline' } = {}) {
  if (!line) return '';
  const [first, ...rest] = line.lines;
  const inner = `<span class="dr-story-icon" aria-hidden="true">📖</span>`
    + `<span class="dr-story-text"><b>${escapeHtml(first ?? '')}</b>${rest.map((/** @type {string} */ t) => `<span>${escapeHtml(t)}</span>`).join('')}</span>`;
  const done = line.kind === 'done' ? ' done' : '';
  return button
    ? `<button type="button" class="dr-story${done}" data-dr-story="${escapeHtml(button)}" aria-label="${escapeHtml(`Story so far: ${line.title}`)}">${inner}</button>`
    : `<div class="${escapeHtml(cls)}${done}">${inner}</div>`;
}
