// The play-test's wish and its two measures (scripts/playtest/wish.mjs, results.mjs, batch.mjs, judge.mjs): the player is told
// only a name the game itself shows, a long errand has room to be finished, and finding is counted apart from doing.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ITEMS, itemById } from '../scripts/playtest/items.mjs';
import { wishFor, playerPrompt } from '../scripts/playtest/wish.mjs';
import { budgetFor, createJudge, STUCK_AFTER, QUICK_STUCK_AFTER, LONG_START_AFTER, LONG_FINISH_AFTER } from '../scripts/playtest/judge.mjs';
import { MAX_ACTIONS } from '../scripts/playtest/session.mjs';
import { measures, recordRun } from '../scripts/playtest/results.mjs';
import { nextRun } from '../scripts/playtest/batch.mjs';
import { parseArgs } from '../scripts/playtest/run.mjs';

const SRC = new URL('../src/', import.meta.url);
const allSource = () => readdirSync(SRC, { recursive: true }).filter((f) => String(f).endsWith('.js'))
  .map((f) => readFileSync(new URL(String(f), SRC), 'utf8')).join('\n').replaceAll("\\'", "'");
const base = readFileSync(new URL('../scripts/playtest/player.md', import.meta.url), 'utf8');

describe('the wish', () => {
  it('is there for every item, in words the game itself has', () => {
    const source = allSource();
    for (const item of ITEMS) {
      const wish = wishFor(item);
      expect(wish.length, item.id).toBeGreaterThan(3);
      expect(source, `${item.id}: ${wish}`).toContain(wish);
    }
  });
  it('names the thing, not the way to it', () => {
    expect(wishFor(itemById('woods-errand-race'))).toBe('Zoomies race');
    expect(wishFor(itemById('docks-sardine'))).toBe("Old Salty's sardines");
    expect(wishFor(itemById('moon-day-pebbles'))).toBe('the moon pebbles');
    expect(wishFor(itemById('story-moon'))).toBe('Pip on the Moon');
    expect(wishFor(itemById('story-park'))).toBe('The Blackbirds’ Tree');
    for (const item of ITEMS) expect(wishFor(item), item.id).not.toMatch(/\bE —|press|walk to|jump|follow|carry|go to|find the/i);
  });
  it('replaces "errands are only extras", and leaves the instructions alone without one', () => {
    expect(base).toContain('only extras');
    expect(playerPrompt(base, null)).toBe(base);
    const said = playerPrompt(base, 'Zoomies race');
    expect(said).toContain('Today you want to do: Zoomies race.');
    expect(said).not.toContain('only extras');
  });
  it('is given unless the run asks for none', () => {
    expect(parseArgs(['--item', 'docks-sardine']).wish).toBe(true);
    expect(parseArgs(['--item', 'docks-sardine', '--no-wish']).wish).toBe(false);
  });
});

describe('a long errand\'s budget', () => {
  it('is longer to finish than to start, and fits in one session', () => {
    const of = (id, wished = false) => { const b = budgetFor(itemById(id).watch, wished); return [b(0), b(1)]; };
    const budget = budgetFor(itemById('woods-errand-race').watch);
    expect([budget(0), budget(1)]).toEqual([LONG_START_AFTER, LONG_FINISH_AFTER]);
    expect(of('moon-day-pebbles')).toEqual([LONG_START_AFTER, LONG_FINISH_AFTER]);
    expect(LONG_START_AFTER + LONG_FINISH_AFTER).toBeLessThanOrEqual(MAX_ACTIONS);
    expect(of('docks-sardine')).toEqual([STUCK_AFTER, STUCK_AFTER]);
    expect(of('farm-finds')).toEqual([QUICK_STUCK_AFTER, QUICK_STUCK_AFTER]);
    expect(of('story-reef-lab', true)).toEqual([LONG_START_AFTER, STUCK_AFTER]); // setting off to find it takes longer than one step of it
  });
  it('is what the judge counts, step by step', () => {
    const judge = createJudge({ target: 'j', stuckAfter: (step) => (step === 0 ? 2 : 4) });
    const none = { job: null, index: 0, steps: null, done: false };
    const going = { job: 'j', index: 0, steps: ['errand'], done: false };
    expect([judge.act(none), judge.act(none)]).toEqual([{}, { barrier: 0 }]);
    judge.skipped(going);
    expect([1, 2, 3, 4].map(() => judge.act(going).barrier)).toEqual([undefined, undefined, undefined, 1]);
  });
});

const run = (result, extra = {}) => ({ result, stuck: result === 'stuck' ? [0] : [], steps: [], ...extra });
const wished = (result, extra = {}) => run(result, { wish: 'Zoomies race', ...extra });

describe('finding and doing are two numbers', () => {
  it('counts a find from the runs with no wish only, and a finish from any', () => {
    expect(measures([run('stuck'), wished('passed')])).toEqual({ found: false, foundAndDone: false, done: true, unwished: 'stuck once', wished: 'passed' });
    const started = run('stuck', { stuck: [1], steps: [{ step: 0, result: 'unaided' }] });
    expect(measures([started, wished('stuck'), wished('stuck')])).toMatchObject({ found: true, done: false, wished: 'stuck repeatedly' });
    expect(measures([run('passed')])).toMatchObject({ found: true, foundAndDone: true, done: true, wished: 'passed' });
    expect(measures([run('stuck', { steps: [{ step: 0, result: 'blocked' }] })]).found).toBe(false);
  });
  it('runs once with no wish, then with one: once, and twice more only where stuck again', () => {
    expect(nextRun([], 3)).toEqual({ wish: false, pass: 1 });
    expect(nextRun([run('passed')], 3)).toBeNull();
    expect(nextRun([run('stuck'), run('stuck'), run('stuck')], 3)).toEqual({ wish: true, pass: 1 });
    expect(nextRun([run('stuck'), wished('passed')], 3)).toBeNull();
    expect(nextRun([run('stuck'), wished('stuck')], 3)).toEqual({ wish: true, pass: 2 });
    expect(nextRun([run('stuck'), wished('stuck'), wished('stuck'), wished('stuck')], 3)).toBeNull();
    expect(nextRun([run('stuck'), wished('error'), wished('error'), wished('error')], 3)).toBeNull();
  });
  it('keeps the wish with the run, and its pictures apart from the first round\'s', () => {
    const dir = mkdtempSync(join(tmpdir(), 'pt-wish-'));
    try {
      const outDir = join(dir, 'out');
      mkdirSync(outDir);
      writeFileSync(join(outDir, 'look-001.jpg'), 'x');
      const judge = { place: 'x', target: 'x', done: false, playerActions: 60, otherJobs: [], steps: [], barriers: [{ step: 0, kind: 'find', picture: 'look-001.jpg', screen: '', tried: [] }] };
      const done = recordRun({ docs: dir, outDir, date: '2026-01-01', item: itemById('woods-errand-race'), judge, usage: null, wish: 'Zoomies race' });
      expect(done.wish).toBe('Zoomies race');
      expect(done.barriers[0].picture).toBe('woods-errand-race-step1-wish.jpg');
      expect(readFileSync(join(dir, 'items', 'woods-errand-race.md'), 'utf8')).toContain('The player\'s wish: “Zoomies race”.');
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
