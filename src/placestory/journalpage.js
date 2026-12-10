// The journal pages of the new place stories (docs/story-host.md), after the journal's own cards. Drawn from the saved record,
// so there is no journal id to save. A page appears only once its story has something to say about it: no silhouettes, no
// counts, nothing that gives a story away. Start-up code (journal.js).
import { PLACE_STORIES } from './list.js';
import { cleanRecord } from './save.js';
import { longDryOn } from '../longdryflag.js';
import { raftOn } from '../raftflag.js';
import { teaselOn } from '../teaselflag.js';
import { roundupOn } from '../roundupflag.js';
import { pocketOn } from '../pocketflag.js';
import { longDryPageLines } from './longdry/nextwords.js';
import { words } from '../wordset.js';
import { escapeHtml } from '../escapehtml.js';
import { dayStamp } from './park/rules.js';

const say = (/** @type {import('../types/placestory.js').StoryText} */ t) => (typeof t === 'function' ? t() : t);

// A bonus story's book on the shelf (docs/superpowers/specs/2026-12-09-bonus-episodes-design.md, section 6): its day pips (solid: a day done;
// dashed: today's stage waits on the next walk there) and its keepsake spot. Nothing counts down, nothing turns red, no price, no lock.
/** @param {import('../types/placestory.js').StoryBook} b @param {import('../types/placestory.js').PlaceStoryRecord} rec @param {string} emoji @param {string} title @param {string} line */
function bookHtml(b, rec, emoji, title, line, today = dayStamp()) {
  const pip = (/** @type {number} */ i) => {
    const style = i < rec.step ? 'background:#ffd94a;border:2px solid #ffd94a' : i === rec.step && !rec.done && rec.slot[0] !== today ? 'background:rgba(255,255,255,.1);border:2px dashed #fff' : 'background:rgba(255,255,255,.28);border:2px solid #fff';
    return `<span class="story-pip" style="display:inline-block;width:18px;height:18px;border-radius:50%;margin-right:6px;${style}"></span>`;
  };
  const colour = /^#[0-9a-f]{6}$/i.test(b.colour) ? b.colour : '#b9823a';
  return `<div class="journal-card spotted story-page story-book" style="grid-column:1/-1;background:${escapeHtml(colour)};color:#fff">
        <span class="journal-emoji">${escapeHtml(emoji)}</span>
        <span class="journal-name">${escapeHtml(title)}</span>
        <span class="journal-hint" style="color:#fff">${escapeHtml(`${b.where} · ${b.days} days`)}</span>
        <span class="story-pips" style="display:block;margin:6px 0">${Array.from({ length: b.days }, (_, i) => pip(i)).join('')}</span>
        <span class="journal-hint" style="color:#fff">${escapeHtml(`Keepsake: ${b.keepEmoji} ${b.keep} ${rec.keeps & 1 ? '(yours, to wear)' : '(to wear)'}`)}</span>
        <span class="journal-hint" style="color:#fff">${escapeHtml(line)}</span>
      </div>`;
}

/** @param {import('../types/placestory.js').PlaceStories | null | undefined} stories @returns {string} */
export function storyPagesHtml(stories, rows = PLACE_STORIES, /** @type {string | null | undefined} */ mine = null) {
  const cards = Object.entries(rows).map(([place, { journal, record }]) => {
    // (the Long Dry's page is there, empty, as soon as its switch is on, and not at all with it off)
    const rec = record === 'longdry' ? (longDryOn() ? stories?.[record] ?? cleanRecord({}) : null) : stories?.[record ?? place];
    const line = journal && rec && (place !== 'seaside' || raftOn()) && (place !== 'greenhouse' || teaselOn()) && (place !== 'farm' || roundupOn()) && (place !== 'snowville' || pocketOn()) ? journal.line(rec, words().CLAN_SUFFIX.toLowerCase()) : null;
    const more = record === 'longdry' && line ? longDryPageLines({ clanPick: { mine }, placeStories: stories ?? {} }) : [];
    if (journal?.book && line && rec) return bookHtml(journal.book, rec, journal.emoji, say(journal.title), line);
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
