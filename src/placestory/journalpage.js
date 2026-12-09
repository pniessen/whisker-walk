// The journal pages of the new place stories (docs/story-host.md), after the journal's own cards. Drawn from the saved record,
// so there is no journal id to save. A page appears only once its story has something to say about it: no silhouettes, no
// counts, nothing that gives a story away. Start-up code (journal.js).
import { PLACE_STORIES } from './list.js';
import { cleanRecord } from './save.js';
import { longDryOn } from '../longdryflag.js';
import { raftOn } from '../raftflag.js';
import { moonflowerOn } from '../moonflowerflag.js';
import { longDryPageLines } from './longdry/nextwords.js';
import { words } from '../wordset.js';
import { escapeHtml } from '../escapehtml.js';

const say = (/** @type {import('../types/placestory.js').StoryText} */ t) => (typeof t === 'function' ? t() : t);

/** @param {import('../types/placestory.js').PlaceStories | null | undefined} stories @returns {string} */
export function storyPagesHtml(stories, rows = PLACE_STORIES, /** @type {string | null | undefined} */ mine = null) {
  const cards = Object.entries(rows).map(([place, { journal, record }]) => {
    // (the Long Dry's page is there, empty, as soon as its switch is on, and not at all with it off)
    const rec = record === 'longdry' ? (longDryOn() ? stories?.[record] ?? cleanRecord({}) : null) : stories?.[record ?? place];
    const line = journal && rec && (place !== 'seaside' || raftOn()) && (place !== 'greenhouse' || moonflowerOn()) ? journal.line(rec, words().CLAN_SUFFIX.toLowerCase()) : null;
    const more = record === 'longdry' && line ? longDryPageLines({ clanPick: { mine }, placeStories: stories ?? {} }) : [];
    return journal && line ? `<div class="journal-card spotted story-page"${more.length ? ' style="grid-column:1/-1"' : ''}>
        <span class="journal-emoji">${escapeHtml(journal.emoji)}</span>
        <span class="journal-name">${escapeHtml(say(journal.title))}</span>
        ${[line, ...more].map((text) => `<span class="journal-hint">${escapeHtml(text)}</span>`).join('')}
      </div>` : '';
  }).join('');
  return cards ? `<div class="journal-grid">${cards}</div>` : '';
}

// The Long Dry's page is under way, so it stands at the top of the journal; the other stories' pages stay under the finds.
export const storyPagesAboveHtml = (/** @type {import('../types/placestory.js').PlaceStories | null | undefined} */ stories, /** @type {string | null | undefined} */ mine) => storyPagesHtml(stories, { woods: PLACE_STORIES.woods }, mine);
export const storyPagesBelowHtml = (/** @type {import('../types/placestory.js').PlaceStories | null | undefined} */ stories) => storyPagesHtml(stories, Object.fromEntries(Object.entries(PLACE_STORIES).filter(([place]) => place !== 'woods')));
