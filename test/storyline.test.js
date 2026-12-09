// The story line (src/ui/storyline.js, ui/storylineseam.js): one pure function for home and the map's place card, by state.
import { describe, it, expect } from 'vitest';
import { readSource } from './helpers/readsrc.js';
import { storyLine, MISSION_STEPS } from '../src/ui/storyline.js';
import { storyLineHtml, storyLineOf, storyOnIn } from '../src/ui/storylineseam.js';
import { chapterFor, stepOf } from '../src/ui/storycard.js';
import { STORY_TEXT, JOB_CARD_TEXT, LINE_FRAMES } from '../src/ui/storycardwords.js';
import { STORY_HOOKS } from '../src/nextjob/nextjobwords.js';
import { withOffWords } from './helpers/offwords.js';

const reef = (over) => ({ reef: { step: 0, ...over } });

describe('storyLine: a mission, by state', () => {
  it('not started: the hook, and no badge', () => {
    const l = storyLine('reef', reef());
    expect(l).toMatchObject({ kind: 'hook', badge: false, lines: [STORY_HOOKS.reef.charAt(0).toUpperCase() + STORY_HOOKS.reef.slice(1)] });
    expect(storyLine('reef', {}).kind).toBe('hook');
    expect(storyLine('reef', null).kind).toBe('hook');
  });
  it('partway: the title and part N of M, Last time and Next, in the card\'s own words', () => {
    const l = storyLine('reef', reef({ step: 1 }));
    expect(l.kind).toBe('partway');
    expect(l.badge).toBe(true);
    expect(l.lines[0]).toBe('Marlo and the Reef · part 2 of 7');
    expect(l.lines[1]).toMatch(/^Next: /); // nothing is done yet at part 2: no Last time
    expect(l.lines).toHaveLength(2);
    // the lines are the card's (chapterFor + storycardwords), so home and the card never disagree
    expect(l.lines[1]).toContain('Find three shells for him (0 of 3 so far)'); // the card's own line, the {n} filled from the save
    expect(storyLine('reef', reef({ step: 1, shells: 1 })).lines[0]).toContain('part 3 of 7'); // one shell in: the mission's own step repair
    // Last time is the last finished step's own words, and only when one is done; Next is short (goal and count, no route list)
    const later = storyLine('reef', reef({ step: 4, shells: 7 }));
    expect(later.lines.find((x) => x.startsWith('Last time: '))).toBeTruthy();
    for (const st of [1, 2, 3, 4, 5]) for (const x of storyLine('reef', reef({ step: st })).lines.slice(1)) expect(x.replace(/^(Last time|Next): /, '').split(/\s+/).length).toBeLessThanOrEqual(13);
  });
  it('story done: "Story done ✓", and what is left there when the card says', () => {
    const l = storyLine('reef', reef({ step: 7, lab: 0 }));
    expect(l).toMatchObject({ kind: 'done', badge: false });
    expect(l.lines[0]).toBe(LINE_FRAMES.done);
    expect(l.lines[1]).toMatch(/Sealab/); // the lab is still to see
  });
  it('the step table agrees with chapterFor, for every mission and every step', () => {
    const KEY = { moon: 'cells', reef: 'shells', crystal: 'sparks', jungle: 'fruit', snowville: 'candles', treehouse: 'letters' };
    for (const [place, M] of Object.entries(MISSION_STEPS)) {
      expect(M.bits).toBe(KEY[place]);
      M.chapters.forEach((ch, step) => {
        const s = { [place]: { step } };
        expect(stepOf(s[place], M.bits)).toBe(step);
        if (step === 0 || step >= M.chapters.length) return;
        expect(chapterFor(place, s).keys[0]).toBe(ch);
        expect(storyLine(place, s).lines[0]).toContain(`part ${step + 1} of ${M.chapters.length}`);
      });
      expect(chapterFor(place, { [place]: { step: M.chapters.length } }).finished).toBe(true);
    }
  });
});

describe('storyLine: the other places', () => {
  it('a job place with a job list: hook, then the count and the next job, then done', () => {
    expect(storyLine('farm', {}).kind).toBe('hook');
    const part = storyLine('farm', { journal: { jobchicks: 1 } });
    expect(part).toMatchObject({ kind: 'partway', badge: true });
    expect(part.lines[0]).toBe(STORY_TEXT.farm.title);
    expect(part.lines[1]).toBe('1 of 4 jobs done.');
    expect(part.lines[2]).toMatch(/^Next: /);
    expect(storyLine('farm', { journal: { jobchicks: 1, jobcow: 1, jobgoat: 1, jobmice: 1 } }).kind).toBe('done');
  });
  it('a place story (the Odd Sock Mystery): its hook, then Last time and Next from its card, then done', () => {
    expect(storyLine('neighborhood', {}).lines[0]).toBe('Socks keep vanishing');
    const part = storyLine('neighborhood', { placeStories: { neighborhood: { step: 1, flags: 7 } } });
    expect(part.kind).toBe('partway');
    expect(part.lines[0]).toBe('The Odd Sock Mystery');
    expect(part.lines[1]).toMatch(/^Last time: /);
    expect(part.lines[1].split(/\s+/).length).toBeLessThanOrEqual(15);
    expect(part.lines).toHaveLength(2); // a place story's card has no text for the next step
    expect(storyLine('neighborhood', { placeStories: { neighborhood: { done: true, step: 4, flags: 0 } } }).kind).toBe('done');
  });
  it('a place with only a welcome line says it; a place with nothing says nothing', () => {
    expect(storyLine('gorge', {})).toMatchObject({ kind: 'welcome', lines: [JOB_CARD_TEXT.gorge.lines[0]], badge: false });
    expect(storyLine('den', {})).toBeNull();
    expect(storyLine('nowhere', {})).toBeNull();
  });
});

describe('storyLine: the word sets', () => {
  // (the tests run with the family's words in use; withOffWords is the everyday set)
  it('reads its words when asked, in the set in use: the same story, and no word of the series in the everyday set', () => {
    const part = { moon: { step: 1, cells: 1 } };
    const family = storyLine('moon', part);
    const everyday = withOffWords(() => storyLine('moon', part));
    expect(everyday.lines).toEqual(family.lines); // the mission's lines read the same in both sets
    for (const p of ['reef', 'moon', 'crystal', 'jungle', 'snowville', 'treehouse', 'farm', 'neighborhood', 'gorge']) {
      for (const state of [{}, reef({ step: 2, shells: 2 })]) {
        const text = withOffWords(() => (storyLine(p, state)?.lines ?? []).join(' '));
        expect(text).not.toMatch(/clan|warrior|silverpelt/i);
      }
    }
  });
  it('the done line is the same frame in both sets', () => {
    const done = { moon: { step: 8, cells: 7, relay: 31 } };
    expect(storyLine('moon', done).lines[0]).toBe('Story done ✓');
    expect(withOffWords(() => storyLine('moon', done).lines[0])).toBe('Story done ✓');
  });
});

describe('the seam and the HTML', () => {
  it('draws escaped text, as a button on home and a box on the map card', () => {
    const l = { place: 'reef', kind: 'partway', title: '<b>x</b>', lines: ['<img src=x onerror=1>', 'Next: a & b'], badge: true };
    const box = storyLineHtml(l);
    expect(box).not.toContain('<img');
    expect(box).toContain('&lt;img');
    expect(box).toContain('class="wm-card-storyline"');
    const btn = storyLineHtml(l, { button: 'reef' });
    expect(btn).toMatch(/^<button type="button" class="dr-story" data-dr-story="reef" aria-label="Story so far: &lt;b&gt;x&lt;\/b&gt;">/);
    expect(storyLineHtml(null)).toBe('');
  });
  it('asks the loaded chunk, and the badge is only for a story under way', () => {
    expect(storyLineOf('reef', reef({ step: 2, shells: 3 })).kind).toBe('partway');
    expect(storyOnIn('reef', reef({ step: 2, shells: 3 }))).toBe(true);
    expect(storyOnIn('reef', reef())).toBe(false);
    expect(storyOnIn('reef', reef({ step: 7 }))).toBe(false);
  });
  it('the seam never imports the chunk statically (it is lazy: the start-up size)', () => {
    const src = readSource('src/ui/storylineseam.js');
    expect(src).not.toMatch(/^import[^\n]*['"]\.\/storyline\.js['"]/m);
    expect(src).toMatch(/import\('\.\/storyline\.js'\)/);
    for (const f of ['src/ui/dressingroom.js', 'src/ui/placecard.js', 'src/ui/homebase.js', 'src/worldwalk/views.js']) {
      expect(readSource(f)).not.toMatch(/from '(\.\.?\/)+(ui\/)?storyline\.js'/);
    }
  });
});
