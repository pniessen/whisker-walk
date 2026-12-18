// The journal pages of the new place stories (docs/story-host.md), after the journal's own cards. Drawn from the saved record,
// so there is no journal id to save. A page appears only once its story has something to say about it: no silhouettes, no
// counts, nothing that gives a story away. Start-up code (journal.js).
import { PLACE_STORIES } from './list.js';
import { cleanRecord } from './save.js';
import { begunOrNone } from './begun.js';
import { scenesOn } from '../scenesflag.js';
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
/** @param {import('../types/placestory.js').StoryBook} b @param {import('../types/placestory.js').PlaceStoryRecord} rec @param {string} emoji @param {string} title @param {string} line @param {string} [extra] the Watch again buttons */
function bookHtml(b, rec, emoji, title, line, extra = '', today = dayStamp()) {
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
        ${extra}
      </div>`;
}

// "Watch again" (cut scenes, slice 2; docs/superpowers/specs/2026-12-12-cutscenes-design.md, section 3.2). One button per scene of the
// page that she has seen. Drawn only with ?scenes=1 and only where the place can be reached (`reach`). The button walks there and
// plays that scene once (home base: homebaseclick.js; the walk: scenes/run.js). Its words say what it does and where it goes.
// The cut scenes each story page offers 'Watch again' for: the scene ids are <place>-<when>, bit 0 for open and 1 for end (the scenes' own files).
/** @type {Record<string, ('open' | 'end')[]>} */
export const WATCHABLE = { neighborhood: ['open', 'end'], fair: ['open', 'end'], house: ['open', 'end'], lighthouse: ['open', 'end'], docks: ['open', 'end'], roofs: ['open', 'end'], park: ['open', 'end'], greenhouse: ['open', 'end'], seaside: ['open'], farm: ['open', 'end'], snowville: ['open', 'end'], market: ['open', 'end'], venice: ['open', 'end'] };
const WATCH_WORDS = { open: 'Watch again: the beginning (walks there)', end: 'Watch again: the ending (walks there)' };
/** Her seen state for a scene, derived (design 3.3): its bit, or a story already past its opening (open) or told (end). @param {import('../types/placestory.js').PlaceStoryRecord} rec @param {'open' | 'end'} when */
const sceneSeenIn = (rec, when) => ((rec.seen ?? 0) & (1 << (when === 'open' ? 0 : 1))) !== 0 || (when === 'open' ? (rec.step ?? 0) > 0 || rec.done === 1 : rec.done === 1);
/** @param {string} place @param {import('../types/placestory.js').PlaceStoryRecord} rec @param {(place: string) => boolean} reach */
const watchHtml = (place, rec, reach) => (!scenesOn() || !reach(place) ? '' : (WATCHABLE[place] ?? []).filter((when) => sceneSeenIn(rec, when))
  .map((when) => `<button type="button" class="hb-journal-friends" data-scene-watch="${escapeHtml(`${place}-${when}`)}">${escapeHtml(WATCH_WORDS[when])}</button>`).join(''));

/**
 * @param {import('../types/placestory.js').PlaceStories | null | undefined} stories
 * @param {Record<string, import('../types/placestory.js').StoryRow>} [rows]
 * @param {string | null | undefined} [mine]
 * @param {(place: string) => boolean} [reach] whether the walker can go to the place now (the Watch again buttons need it)
 * @returns {string}
 */
export function storyPagesHtml(stories, rows = PLACE_STORIES, mine = null, reach = () => true) {
  const cards = Object.entries(rows).map(([place, { journal, record }]) => {
    // (the Long Dry's page is there, empty, as soon as its switch is on, and not at all with it off; a record of only `seen` is no record)
    const rec = record === 'longdry' ? (longDryOn() ? stories?.[record] ?? cleanRecord({}) : null) : begunOrNone(stories?.[record ?? place]);
    const line = journal && rec && (place !== 'seaside' || raftOn()) && (place !== 'greenhouse' || teaselOn()) && (place !== 'farm' || roundupOn()) && (place !== 'snowville' || pocketOn()) ? journal.line(rec, words().CLAN_SUFFIX.toLowerCase()) : null;
    const more = record === 'longdry' && line ? longDryPageLines({ clanPick: { mine }, placeStories: stories ?? {} }) : [];
    const watch = journal && line && rec ? watchHtml(place, rec, reach) : '';
    if (journal?.book && line && rec) return bookHtml(journal.book, rec, journal.emoji, say(journal.title), line, watch);
    return journal && line ? `<div class="journal-card spotted story-page"${more.length ? ' style="grid-column:1/-1"' : ''}>
        <span class="journal-emoji">${escapeHtml(journal.emoji)}</span>
        <span class="journal-name">${escapeHtml(say(journal.title))}</span>
        ${[line, ...more].map((text) => `<span class="journal-hint">${escapeHtml(text)}</span>`).join('')}
        ${watch}
      </div>` : '';
  }).join('');
  return cards ? `<div class="journal-grid">${cards}</div>` : '';
}

// The Long Dry's page is under way, so it stands at the top of the journal; the other stories' pages stay under the finds.
export const storyPagesAboveHtml = (/** @type {import('../types/placestory.js').PlaceStories | null | undefined} */ stories, /** @type {string | null | undefined} */ mine, /** @type {(place: string) => boolean} */ reach = () => true) => storyPagesHtml(stories, { woods: PLACE_STORIES.woods }, mine, reach);
export const storyPagesBelowHtml = (/** @type {import('../types/placestory.js').PlaceStories | null | undefined} */ stories, /** @type {(place: string) => boolean} */ reach = () => true) => storyPagesHtml(stories, Object.fromEntries(Object.entries(PLACE_STORIES).filter(([place]) => place !== 'woods')), null, reach);
