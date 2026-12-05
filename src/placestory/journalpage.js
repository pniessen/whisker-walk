// The journal pages of the new place stories (docs/story-host.md), after the journal's own cards. Drawn from the saved record,
// so there is no journal id to save. A page appears only once its story has something to say about it: no silhouettes, no
// counts, nothing that gives a story away. Start-up code (journal.js).
import { PLACE_STORIES } from './list.js';
import { escapeHtml } from '../escapehtml.js';

const say = (/** @type {import('../types/placestory.js').StoryText} */ t) => (typeof t === 'function' ? t() : t);

/** @param {import('../types/placestory.js').PlaceStories | null | undefined} stories @returns {string} */
export function storyPagesHtml(stories, rows = PLACE_STORIES) {
  const cards = Object.entries(rows).map(([place, { journal }]) => {
    const rec = stories?.[place];
    const line = journal && rec ? journal.line(rec) : null;
    return journal && line ? `<div class="journal-card spotted story-page">
        <span class="journal-emoji">${escapeHtml(journal.emoji)}</span>
        <span class="journal-name">${escapeHtml(say(journal.title))}</span>
        <span class="journal-hint">${escapeHtml(line)}</span>
      </div>` : '';
  }).join('');
  return cards ? `<div class="journal-grid">${cards}</div>` : '';
}
