// The errands as a whole (job sets B3): a lazy chunk behind the jobs switch; the pay; what is saved (nothing); and a real walk with the switch off and on.
import { describe, it, expect, beforeAll, afterEach, beforeEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import { readFileSync, globSync } from 'node:fs';
import { fakeDocument, walkHarness, areas } from './helpers/walkharness.js';
import { neutralise } from './helpers/readsrc.js';

globalThis.document = fakeDocument();
globalThis.location = { search: '' }; // (a job walk reads the address bar for the split screen)

const { setJobsForced } = await import('../src/jobs/jobflag.js');
const { createDiscoveryLog, AWARDS, ERRAND_REPEAT } = await import('../src/discoveries.js');
const { createProgression } = await import('../src/progression.js');
const { sparkKind } = await import('../src/holidaylights.js');
const { discoveryText } = await import('../src/ui/hud.js');
const { bus } = await import('../src/events.js');
const { errandPay, errandKey, createErrand } = await import('../src/errands/index.js');
const { payErrand } = await import('../src/errands/pay.js');
const { ERRAND_LINES } = await import('../src/errands/errandwords.js');
const { bannedIn } = await import('./helpers/offwords.js');
const { memStorage } = await import('./helpers/walkharness.js');

afterEach(() => setJobsForced(null));

describe('a lazy chunk', () => {
  it('nothing outside src/errands imports it except by import()', () => {
    for (const f of globSync('src/**/*.js').map((p) => p.split('\\').join('/'))) {
      if (f.startsWith('src/errands/')) continue;
      const src = neutralise(readFileSync(f, 'utf8'));
      expect(/^\s*(import|export)\b[^\n]*from\s*['"][./]*errands\//m.test(src), f).toBe(false);
    }
  });
});

describe('the pay', () => {
  it('15 the first time of a kind in a walk, 3 after, and the key says which kind', () => {
    expect([AWARDS.errand, ERRAND_REPEAT, errandPay(0), errandPay(1), errandPay(7)]).toEqual([15, 3, 15, 3, 3]);
    const progression = createProgression(memStorage());
    const log = createDiscoveryLog(progression);
    const heard = [];
    const off = bus.on('discovery', (e) => heard.push(e));
    expect(payErrand(log, 'lend', ERRAND_LINES['errand.lend.stray'])).toEqual({ points: 15, first: true });
    expect(payErrand(log, 'lend', ERRAND_LINES['errand.lend.stray'])).toEqual({ points: 3, first: false });
    expect(payErrand(log, 'race', ERRAND_LINES['errand.race.paid'])).toEqual({ points: 15, first: true });
    off?.();
    expect(heard.map((e) => [e.type, e.key, e.points])).toEqual([['errand', errandKey('lend'), 15], ['errand', errandKey('lend'), 3], ['errand', errandKey('race'), 15]]);
    expect(progression.state.points).toBe(33);
  });
  it('adds no saved tally: nothing about an errand is in the save', () => {
    const storage = memStorage();
    const progression = createProgression(storage);
    const log = createDiscoveryLog(progression);
    payErrand(log, 'race', ERRAND_LINES['errand.race.paid']);
    expect(progression.state.feats.errand).toBeUndefined();
    progression.recordFeat('errand');
    expect(progression.state.feats.errand).toBeUndefined();
  });
  it('the toast is the line, led by "Errand done:" as a finished tally is, the first race of a walk still sparks the Winter Lights, and the line says no banned word', () => {
    expect(discoveryText({ type: 'errand', label: 'Marlo is so glad! 💗', repeat: true })).toBe('Errand done: Marlo is so glad! 💗');
    expect(sparkKind({ type: 'errand', key: 'errand-race', repeat: false })).toBe('race');
    for (const [id, line] of Object.entries(ERRAND_LINES)) {
      expect(bannedIn(line), id).toBeFalsy();
      expect(line, id).not.toMatch(/\bkit\b/i);
    }
  });
  it('an errand that does not fit the place is null', () => { // (what fits is all built: test/errandspots.test.js)
    expect(createErrand('lend', { place: 'greenhouse' })).toBeNull();
    expect(createErrand('brave', { place: 'park' })).toBeNull();
    expect(createErrand('stalk', { place: 'moon' })).toBeNull();
    expect(createErrand('race', { place: 'den' })).toBeNull();
  });
});

describe('a real walk', () => {
  beforeAll(async () => { await Promise.all(['park', 'gorge', 'house', 'greenhouse', 'reef'].map((id) => areas.ensure(id))); }, 120_000);
  const walk = async (areaId) => {
    const g = walkHarness({ save: (p) => { p.state.tutorial = { ...p.state.tutorial, first: 'done' }; } });
    await g.w.startWalkWhenReady({ areaOverride: areaId });
    return { g, s: g.getSession() };
  };

  it('switch off: no errands, and the daily race is as it was (its own pad and prompt)', async () => {
    setJobsForced(false);
    const { g, s } = await walk('park');
    expect(s.errands ?? null).toBeNull();
    expect(s.race.promptAt(s.race.pad)).toBe('E — start today’s zoomies race! 🏁');
    expect(s.race.rings.length).toBe(5);
    expect(s.race.pay).toBeUndefined();
    g.w.endWalk();
  }, 60_000);

  it('switch on: the flag takes the race\'s place, on the same course; lend a paw is out; nothing is saved', async () => {
    setJobsForced(false);
    const plain = await walk('park');
    const course = plain.s.race.rings.map((r) => [r.x, r.z]);
    plain.g.w.endWalk();
    setJobsForced(true);
    const { g, s } = await walk('park');
    expect(s.errands.race).toBe(s.race);
    expect(s.errands.lend.kind).toBe('lend');
    expect([s.errands.hop.kind, s.errands.sniff.kind, s.errands.stalk.kind, s.errands.brave]).toEqual(['hop', 'sniff', 'stalk', null]); // the Park has no Brave it
    for (const n of ['hop', 'sniff', 'stalk']) expect(s.scene.getObjectByName(`errand:mark:${n}`), n).toBeTruthy();
    for (const e of [s.errands.hop, s.errands.sniff, s.errands.stalk]) e.update(0.1);
    expect(s.race.rings.map((r) => [r.x, r.z])).toEqual(course);
    expect(s.race.promptAt(s.race.pad)).toBeNull();
    expect(s.race.pad.x).toBeCloseTo(-5);
    expect(s.race.pad.z).toBeCloseTo(3);
    expect(s.scene.getObjectByName('errand:marker')).toBeTruthy();
    expect(JSON.stringify(g.progression.state)).not.toMatch(/errand/);
    g.w.endWalk();
  }, 60_000);

  it('switch on: a story still to be told never holds the errands back', async () => {
    setJobsForced(true);
    const { g, s } = await walk('reef'); // her Reef story has not begun, so no place job there
    expect(s.job).toBeNull();
    expect(s.errands.race).toBe(s.race);
    expect(s.errands.lend.deed).toBe('deliver');
    g.w.endWalk();
  }, 60_000);

  it('switch on: the Gorge keeps its climb, the House gets a course of its own, the Greenhouse has no lend a paw', async () => {
    setJobsForced(true);
    const gorge = await walk('gorge');
    expect(gorge.s.race.kind).toBe('climb');
    gorge.g.w.endWalk();
    const house = await walk('house');
    expect(house.s.race.rings.length).toBe(5);
    house.g.w.endWalk();
    const green = await walk('greenhouse');
    expect(green.s.errands.lend).toBeNull();
    expect(green.s.errands.race).toBeTruthy();
    green.g.w.endWalk();
  }, 120_000);
});

describe('cat stats', () => {
  it('a race run as an errand grows speed once, through the real log and tally', async () => {
    const { startGrowthWatch } = await import('../src/catstats/grow.js');
    const progression = createProgression(memStorage());
    const log = createDiscoveryLog(progression);
    startGrowthWatch(progression.state, log);
    const speed = () => Object.values(progression.state.catStats).reduce((n, r) => n + (r.grow?.speed ?? 0), 0);
    payErrand(log, 'race', ERRAND_LINES['errand.race.paid']);
    const once = speed();
    expect(once).toBeGreaterThan(0);
    progression.recordFeat('race'); // main.js's tally, straight after the pay
    expect(speed()).toBe(once);
    expect(progression.state.feats.errand).toBeUndefined();
  });
});
