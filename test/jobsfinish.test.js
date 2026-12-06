import './helpers/jobtools.js';
// The place job's finish (src/jobs/finish.js) and its words (src/jobs/jobwords.js).
import { describe, it, expect } from 'vitest';
import { finishJob } from '../src/jobs/finish.js';
import { LINES } from '../src/jobs/jobwords.js';
import { addPhrases, phrase } from '../src/clanphrases.js';
import { registerJobText, jobText } from '../src/jobs/jobtext.js';
import { createDiscoveryLog, AWARDS } from '../src/discoveries.js';
import '../src/catstats/grow.js'; // (registers the growth hook)
import { createProgression } from '../src/progression.js';
import { bus } from '../src/events.js';
import { memoryStorage } from './helpers/storage.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';

addPhrases({ 'test.job.finish': 'All done, thank you!' });
const recipe = { id: 'docks-lanterns', premise: 'test.job.premise', finish: 'test.job.finish' };
addPhrases({ 'test.job.premise': 'Lanterns are out.' });
registerJobText({ 'test.job.finish': () => phrase('test.job.finish'), 'test.job.premise': () => phrase('test.job.premise') });

function rig() {
  const progression = createProgression(memoryStorage());
  const log = createDiscoveryLog(progression);
  const toasts = [];
  const off = bus.on('discovery', (e) => toasts.push(e.label));
  const views = [];
  const box = { set: (v) => views.push(v) };
  const waits = [];
  const wait = (ms) => { waits.push(ms); views.push('wait'); return Promise.resolve(); };
  const run = (extra = {}) => finishJob({ log, progression, box, recipe, place: 'docks', heading: 'H', stamps: ['a', 'b', 'c'], wait, ...extra });
  return { progression, log, toasts, views, waits, run, off };
}

describe('finishJob', () => {
  it('pays 60, plus 20 the first time ever for that job id', async () => {
    const r = rig();
    expect(await r.run()).toEqual({ paid: 80, first: true });
    r.log.startWalk(); // a new walk: awardOnce keys are per walk
    expect(await r.run()).toEqual({ paid: 60, first: false });
    r.off();
  });
  it('the box gets the finish view, then null after the 6 s wait', async () => {
    const r = rig();
    await r.run();
    expect(r.views).toEqual([{ heading: 'H', stamps: ['a', 'b', 'c'], current: 3, finish: 'All done, thank you!' }, 'wait', null]);
    expect(r.waits).toEqual([6000]);
    r.off();
  });
  it('the finish line reaches the child exactly once (the first-time bonus has its own short label)', async () => {
    const r = rig();
    await r.run();
    expect(r.toasts.filter((t) => t === 'All done, thank you!')).toHaveLength(1);
    expect(r.toasts).toContain('A first time! 🌟');
    r.off();
  });
  it('records the job as done', async () => {
    const r = rig();
    await r.run();
    expect(r.progression.state.jobs.done['docks-lanterns']).toBe(1);
    expect(AWARDS.placejob).toBe(60);
    r.off();
  });
});

describe('every finished job pays', () => {
  it('a second, different job in the same walk pays and grows too; the same job twice is paid once', async () => {
    const r = rig();
    expect(await r.run()).toEqual({ paid: 80, first: true });
    expect(await r.run({ recipe: { ...recipe, id: 'docks-sardine' } })).toEqual({ paid: 80, first: true });
    expect(r.toasts.filter((t) => t === 'All done, thank you!')).toHaveLength(2);
    expect(await r.run({ recipe: { ...recipe, id: 'docks-sardine' } })).toEqual({ paid: 0, first: false });
    r.off();
  });
  it('grows the stats the job trains (its row\'s), not a fixed pair', async () => {
    const r = rig();
    await r.run({ recipe: { ...recipe, id: 'docks-sardine' } }); // heart, senses
    const grow = r.progression.state.catStats[r.progression.state.equipped.cat]?.grow ?? {};
    expect(grow.heart).toBeGreaterThan(0);
    expect(grow.senses).toBeGreaterThan(0);
    expect(grow.agility ?? 0).toBe(0);
    expect(grow.courage ?? 0).toBe(0);
    r.off();
  });
});

describe('the finish toast', () => {
  it('reads exactly the finish line, and the first-time line as it is (no "You spotted")', async () => {
    const { stubCanvasDocument } = await import('./helpers/canvas.js');
    stubCanvasDocument();
    const { discoveryText } = await import('../src/ui/hud.js');
    for (const line of ['Old Salty purrs. He\'ll remember that.', 'A first time! 🌟']) {
      expect(discoveryText({ type: 'placejob', label: line })).toBe(line);
      expect(discoveryText({ type: 'placejobfirst', label: line })).toBe(line);
    }
  });
});

describe('jobText', () => {
  it('resolves premise and finish through the registered literals, and throws on an unknown id', () => {
    expect(jobText(recipe, 'premise')).toBe('Lanterns are out.');
    expect(jobText(recipe, 'finish')).toBe('All done, thank you!');
    expect(() => jobText({ finish: 'nope.id' }, 'finish')).toThrow(/no job text/);
  });
});

describe('a disposed box', () => {
  it('is not set to null again after the wait', async () => {
    const r = rig();
    const box = { disposed: false, set: (v) => r.views.push(v) };
    await finishJob({ log: r.log, progression: r.progression, box, recipe, place: 'docks', heading: 'H', stamps: ['a'], wait: async () => { box.disposed = true; } });
    expect(r.views).toHaveLength(1);
    r.off();
  });
});

describe('the words', () => {
  it('are short, in the table, and free of series words in the everyday set', () => {
    expect(Object.keys(LINES).filter((k) => !k.startsWith('job.item.') && !k.startsWith('job.name.') && !/^[a-z]+\.job\./.test(k)).sort()).toEqual(['job.ask', 'job.extras', 'job.first']); // (a place's own premise and finish lines are checked in its test; the job.name.* lines in test/jobset.test.js)
    for (const id of Object.keys(LINES)) {
      expect(phrase(id).length).toBeLessThanOrEqual(90);
      withOffWords(() => { expect(bannedIn(phrase(id)), id).toBeNull(); });
    }
    expect(phrase('job.first')).toBe('A first time! 🌟');
    expect(phrase('job.extras')).toBe("Today's extras");
  });
});
