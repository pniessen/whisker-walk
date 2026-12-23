// Story first (src/storyfirst.js): while a world's own story is untold, the errands wait (one folded line, no rings, no race pad), unless she opened
// the panel on this visit; worlds without a story, a finished story, the guided first walk and ?storyfirst=0 keep the old rule.
import { describe, it, expect, afterEach } from 'vitest';
import { storyFirstOn, setStoryFirstForced, storyUnfinished, errandsLater, openErrands, errandsOpened, holdErrands } from '../src/storyfirst.js';
import { storyOpen } from '../src/goals.js';
import { phrase } from '../src/clanphrases.js';

const place = (done) => ({ story: { host: { isDone: () => done } } });
const own = (done) => ({ areaStory: { done: () => done } });
afterEach(() => { setStoryFirstForced(null); globalThis.location = undefined; });

describe('story first', () => {
  it('is on by default and ?storyfirst=0 turns it off', () => {
    expect(storyFirstOn()).toBe(true);
    globalThis.location = /** @type {never} */ ({ search: '?storyfirst=0' });
    expect(storyFirstOn()).toBe(false);
    expect(errandsLater(place(false))).toBe(false);
    globalThis.location = /** @type {never} */ ({ search: '?storyfirst=1' });
    expect(storyFirstOn()).toBe(true);
  });
  it('waits for a place story and for a world\'s own story, not for a told one or none', () => {
    expect(storyUnfinished(place(false))).toBe(true);
    expect(storyUnfinished(place(true))).toBe(false);
    expect(storyUnfinished(own(false))).toBe(true);
    expect(storyUnfinished(own(true))).toBe(false);
    expect(storyUnfinished({})).toBe(false);
    expect(storyUnfinished(null)).toBe(false);
    expect(errandsLater({})).toBe(false);
    expect(errandsLater(own(false))).toBe(true);
    expect(errandsLater({ ...own(false), lesson: {} })).toBe(false); // (the guided first walk shows its own goals)
  });
  it('opening the panel on this visit brings the errands back, for this visit only', () => {
    const a = place(false), b = place(false);
    expect(errandsOpened(a)).toBe(false);
    openErrands(a);
    expect(errandsOpened(a)).toBe(true);
    expect(errandsLater(a)).toBe(false);
    expect(errandsLater(b)).toBe(true);
  });
  it('folds the panel (goals.js storyOpen) while the story waits', () => {
    expect(storyOpen(own(false))).toBe(true);
    expect(storyOpen(own(true))).toBe(false);
    setStoryFirstForced(false);
    expect(storyOpen(own(false))).toBe(false);
    expect(phrase('errands.later')).toBe('Errands: later');
  });
  it('puts away the race pad and the errand marks while waiting, and gives back only what it put away', () => {
    let done = false;
    const s = { areaStory: { done: () => done }, race: { group: { visible: true }, state: 'idle', held: false }, errands: { marks: { visible: true } } };
    holdErrands(s);
    expect(s.race.group.visible).toBe(false); expect(s.race.held).toBe(true); expect(s.errands.marks.visible).toBe(false);
    done = true;
    holdErrands(s);
    expect(s.race.group.visible).toBe(true); expect(s.race.held).toBe(false); expect(s.errands.marks.visible).toBe(true);
    const hidden = { areaStory: { done: () => true }, race: { group: { visible: false }, state: 'idle', held: false } };
    holdErrands(hidden);
    expect(hidden.race.group.visible).toBe(false); // (someone else's hiding: left alone)
    const running = { areaStory: { done: () => false }, race: { group: { visible: true }, state: 'running', held: false } };
    holdErrands(running);
    expect(running.race.group.visible).toBe(true); // (a race already run is not taken away)
  });
});
