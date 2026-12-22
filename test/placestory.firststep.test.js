// A new player must be told what to do first (play-test 2026-12-22, point 1): on a NEW save, on the real walk, every place story opens
// its first step by itself, with a map pin to lead her. The Venice story never did (its rules were one step behind its prompts).
import './helpers/jobtools.js';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { walkHarness, areas, fakeDocument } from './helpers/walkharness.js';
import { setCuesForced } from '../src/cues.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import { PLACE_STORIES } from '../src/placestory/list.js';

// Stories whose first step is meant to wait for something other than a visit (a thing she must do first), each with its reason.
const LONGDRY = 'a Long Dry chapter: it opens when the clan pick and the calendar say so (dueOn), not on a visit';
const WAITS = {
  lighthouse: 'opens only after the keeper\'s kitten job (journal lhjobkitten 2), which has its own walk (test/cuechecks.test.js follows it)',
  roofs: 'opens only once she holds the skills the rooftops need (src/placestory/roofs/index.js)',
  woods: LONGDRY, river: LONGDRY, moor: LONGDRY, pines: LONGDRY, gorge: LONGDRY,
};

beforeAll(() => setCuesForced(true));
afterAll(() => setCuesForced(null));

describe('every place story opens its first step on a new save', () => {
  it.each(Object.keys(PLACE_STORIES))('%s', async (place) => {
    if (WAITS[place]) return;
    const was = { doc: globalThis.document, loc: globalThis.location };
    globalThis.location = { search: '?raft=1&pocket=1&roundup=1&teasel=1&jobs=0' };
    globalThis.document = fakeDocument();
    try {
      await areas.ensureAll([place]);
      await loadPlaceStory(place, false, (_, err) => { throw err; });
      const h = walkHarness({ save: (p) => { p.setTutorialFirst('done'); p.state.unlocked.areas.push(place); p.setArea(place); } });
      h.w.startWalk({ areaOverride: place });
      const session = h.getSession();
      let t = 0;
      for (let i = 0; i < 60; i++) { t += 0.05; session.story?.update(0.05, t, session.cat.position); session.story?.afterCamera?.(0.05); }
      expect(session.story, `${place}: the story is running`).toBeTruthy();
      expect(session.cuePin, `${place}: a first step is open (a map pin leads her)`).toBeTruthy();
      h.w.endWalk();
    } finally {
      globalThis.document = was.doc;
      globalThis.location = was.loc;
    }
  }, 60000);
});
