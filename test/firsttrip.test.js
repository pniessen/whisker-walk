// The summary's "Your first trip!" (game/walkcards.js guideSummaryLines): a walk left before the lesson's finish brings the guide
// back on the second walk, and that summary must not call it the first trip again.
import { describe, it, expect } from 'vitest';
import { guideSummaryLines } from '../src/game/walkcards.js';
import { line as tutorialLine } from '../src/tutorialwords.js';
import { createProgression } from '../src/progression.js';
import { readSource } from './helpers/readsrc.js';

const FIRST = tutorialLine('guide.summary-first');
const lesson = (hello = false) => ({ stray: { name: 'Poppy' }, gift: 0, tutorial: { did: { hello } } });
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };

describe('"Your first trip!"', () => {
  it('is said after the first walk and never after the second', () => {
    const progression = createProgression(memory());
    progression.completeWalk('neighborhood');
    expect(guideSummaryLines(lesson(), progression.state.walks)).toContain(FIRST);
    progression.completeWalk('neighborhood');
    expect(guideSummaryLines(lesson(), progression.state.walks)).not.toContain(FIRST);
  });
  it('the second walk still says who was met', () => {
    const lines = guideSummaryLines(lesson(true), { neighborhood: 2 });
    expect(lines).toEqual([tutorialLine('guide.summary-friend', { name: 'Poppy' })]);
  });
  it('a look round the den first is not a trip; a first walk somewhere else was one', () => {
    expect(guideSummaryLines(lesson(), { den: 3, neighborhood: 1 })).toContain(FIRST);
    expect(guideSummaryLines(lesson(), { neighborhood: 1, park: 1 })).not.toContain(FIRST);
  });
  it('the walk hands it the walk counts, read after this walk is counted', () => {
    const src = readSource('src/game/walk.js');
    const counted = src.indexOf('progression.completeWalk(session.areaId');
    const said = src.indexOf('guideSummaryLines(firstLesson, progression.state.walks)');
    expect(counted).toBeGreaterThan(0);
    expect(said).toBeGreaterThan(counted);
  });
});
