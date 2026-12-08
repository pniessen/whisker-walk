// THE STORY LINE (home's "📖" line under Today's place, and the same line on the world map's place card): one pure function,
// storyLine(place, state), so the two never disagree. A LAZY file (reached through ui/storylineseam.js), with the story words it
// reads: ui/storycard.js (where she is in a mission: chapterFor, stepOf), ui/storycardwords.js (the lines, in the word set in use),
// placestory/cards.js (the place stories' own cards) and the hooks of nextjob/nextjobwords.js. It reads the save and writes nothing.
//
//   not started : the story's hook ("Marlo needs a new shell")
//   partway     : the title and "part 2 of 7", "Last time: ...", "Next: ..." (the card's own lines)
//   story done  : "Story done ✓", and what is left there when the card says (a job, a find)
//   no story    : the place's welcome line (the job places), or null
import { chapterFor, stepOf, JOB_PAGES } from './storycard.js';
import { STORY_TEXT, JOB_CARD_TEXT, LINE_FRAMES, chapterLines } from './storycardwords.js';
import { placeTeaser, placeStoryCard } from '../placestory/cards.js';
import { PLACE_STORIES } from '../placestory/list.js';
import { STORY_HOOKS } from '../nextjob/nextjobwords.js';

// A mission's chapter by step (the table chapterFor repeats), and the save record and bit field its step is read from.
// test/storyline.test.js checks every step against chapterFor.
export const MISSION_STEPS = Object.freeze({
  moon: { rec: 'moon', bits: 'cells', chapters: ['asleep', 'power', 'power', 'bothin', 'awake', 'earth', 'loaded', 'sent'] },
  reef: { rec: 'reef', bits: 'shells', chapters: ['unmet', 'shells', 'shells', 'shells', 'tryon', 'lanterns', 'party'] },
  crystal: { rec: 'crystal', bits: 'sparks', chapters: ['unmet', 'stones', 'stones', 'stones', 'stones', 'heart', 'heart'] },
  jungle: { rec: 'jungle', bits: 'fruit', chapters: ['unmet', 'fruit', 'fruit', 'fruit', 'set', 'supper', 'supper'] },
  snowville: { rec: 'snowville', bits: 'candles', chapters: ['unmet', 'candles', 'candles', 'candles', 'warm', 'glow', 'glow'] },
  treehouse: { rec: 'treehouse', bits: 'letters', chapters: ['unmet', 'letters', 'letters', 'letters', 'bell', 'supper', 'supper'] },
});

/** @typedef {{ place: string, kind: 'hook' | 'partway' | 'done' | 'welcome', title: string, lines: string[], badge: boolean }} StoryLine */

const fill = (/** @type {string} */ t, /** @type {Record<string, unknown>} */ ctx) => t.replace(/\{(\w+)\}/g, (_, k) => (Object.hasOwn(ctx, k) ? String(ctx[k]) : ''));
const sentence = (/** @type {string} */ t) => t.charAt(0).toUpperCase() + t.slice(1);
const frame = (/** @type {'last' | 'next'} */ k, /** @type {string} */ text) => fill(LINE_FRAMES[k], { text });
const hookOf = (/** @type {string} */ place) => (Object.hasOwn(STORY_HOOKS, place) ? sentence(/** @type {Record<string, string>} */ (STORY_HOOKS)[place]) : null);

const line = (/** @type {string} */ place, /** @type {StoryLine['kind']} */ kind, /** @type {string} */ title, /** @type {string[]} */ lines) => ({ place, kind, title, lines, badge: kind === 'partway' });

/** @param {string} place @param {import('../types/save.js').State | null | undefined} state @returns {StoryLine | null} */
export function storyLine(place, state, /** @type {{ deepOn?: boolean }} */ opts = {}) {
  const s = /** @type {import('../types/save.js').State} */ (state && typeof state === 'object' ? state : {});
  const title = (/** @type {string} */ p) => /** @type {Record<string, { title?: string } | undefined>} */ (STORY_TEXT)[p]?.title ?? '';
  // 1. the missions (Pip, Marlo, Lumi, Mossy, ...)
  if (Object.hasOwn(MISSION_STEPS, place)) {
    const M = MISSION_STEPS[/** @type {keyof typeof MISSION_STEPS} */ (place)];
    const c = chapterFor(place, s, opts);
    const ctx = /** @type {Record<string, unknown>} */ (c.ctx ?? {});
    const step = Math.min(M.chapters.length - 1, stepOf(/** @type {Record<string, unknown>} */ (/** @type {unknown} */ (s))[M.rec], M.bits));
    if (c.finished) {
      // what is left there: the card's own line for it (a cave cell, a relay)
      const more = /** @type {string[]} */ (c.keys ?? []).slice(1, 2).map((k) => fill(chapterLines(place, k)[0] ?? '', ctx)).filter(Boolean);
      return line(place, 'done', title(place), [LINE_FRAMES.done, ...more]);
    }
    if (step < 1) return line(place, 'hook', title(place), [hookOf(place) ?? title(place)]);
    const now = M.chapters[step];
    const before = M.chapters[step - 1];
    const lastLines = chapterLines(place, before);
    const nowLines = chapterLines(place, now);
    const last = fill((before === now ? nowLines[0] : lastLines[0]) ?? '', ctx);
    const next = fill(nowLines[1] ?? nowLines[0] ?? '', ctx);
    return line(place, 'partway', title(place), [`${title(place)} · ${fill(LINE_FRAMES.part, { n: step + 1, m: M.chapters.length })}`, ...(last ? [frame('last', last)] : []), ...(next ? [frame('next', next)] : [])]);
  }
  // 2. the new place stories (the Odd Sock Mystery, the Long Dry, ...)
  const teaser = Object.hasOwn(PLACE_STORIES, place) ? placeTeaser(place, s) : null;
  if (teaser) {
    const rec = s.placeStories?.[PLACE_STORIES[place].record ?? place];
    if (teaser.finished) return line(place, 'done', teaser.title, [LINE_FRAMES.done]);
    if (!(rec && (rec.step || rec.flags))) return line(place, 'hook', teaser.title, [hookOf(place) ?? teaser.line ?? teaser.title]);
    const lines = placeStoryCard(place, s, true)?.lines ?? [];
    const last = lines.length > 1 ? lines[0] : '';
    const next = lines.length ? lines[lines.length - 1] : '';
    return line(place, 'partway', teaser.title, [teaser.title, ...(last ? [frame('last', last)] : []), ...(next ? [frame('next', next)] : [])]);
  }
  // 3. the job places with a job list (the Farm, the Greenhouse): "2 of 4 jobs done", and the next one
  const T = /** @type {{ title: string, intro: string[], count: string, next: string, jobs: Record<string, string> } | undefined} */ (/** @type {Record<string, unknown>} */ (STORY_TEXT)[place]);
  if (Object.hasOwn(JOB_PAGES, place) && T?.count) {
    const c = chapterFor(place, s);
    if (c.finished) return line(place, 'done', T.title, [LINE_FRAMES.done]);
    if (!c.done?.length) return line(place, 'hook', T.title, [hookOf(place) ?? T.intro[0]]);
    return line(place, 'partway', T.title, [T.title, fill(T.count, { n: c.done.length, total: c.total }), ...(c.next ? [fill(T.next, { job: T.jobs[c.next] })] : [])]);
  }
  // 4. a place with only a welcome line (the job places)
  const W = Object.hasOwn(JOB_CARD_TEXT, place) ? JOB_CARD_TEXT[/** @type {keyof typeof JOB_CARD_TEXT} */ (place)] : null;
  if (W) return line(place, 'welcome', W.title, [W.lines[0]]);
  return null;
}
