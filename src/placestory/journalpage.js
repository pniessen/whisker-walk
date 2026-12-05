// The journal pages of the new place stories (docs/story-host.md), after the journal's own cards. Drawn from the saved record,
// so there is no journal id to save. A page appears only once its story has something to say about it: no silhouettes, no
// counts, nothing that gives a story away. Start-up code (journal.js).
import { PLACE_STORIES } from './list.js';
import { cleanRecord } from './save.js';
import { longDryOn } from '../longdryflag.js';
import { longDryNext } from './longdry/nextwords.js';
import { words } from '../wordset.js';
import { escapeHtml } from '../escapehtml.js';

const say = (/** @type {import('../types/placestory.js').StoryText} */ t) => (typeof t === 'function' ? t() : t);

/** @param {import('../types/placestory.js').PlaceStories | null | undefined} stories @returns {string} */
export function storyPagesHtml(stories, rows = PLACE_STORIES, /** @type {string | null | undefined} */ mine = null) {
  const cards = Object.entries(rows).map(([place, { journal, record }]) => {
    // (the Long Dry's page is there, empty, as soon as its switch is on, and not at all with it off)
    const rec = record === 'longdry' ? (longDryOn() ? stories?.[record] ?? cleanRecord({}) : null) : stories?.[record ?? place];
    const line = journal && rec ? journal.line(rec, words().CLAN_SUFFIX.toLowerCase()) : null;
    const next = record === 'longdry' && line ? longDryNext({ clanPick: { mine }, placeStories: stories ?? {} })?.text : null;
    return journal && line ? `<div class="journal-card spotted story-page">
        <span class="journal-emoji">${escapeHtml(journal.emoji)}</span>
        <span class="journal-name">${escapeHtml(say(journal.title))}</span>
        <span class="journal-hint">${escapeHtml(line)}</span>${next ? `
        <span class="journal-hint">${escapeHtml(next)}</span>` : ''}
      </div>` : '';
  }).join('');
  return cards ? `<div class="journal-grid">${cards}</div>` : '';
}
