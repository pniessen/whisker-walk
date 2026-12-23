// The errands as a whole (job sets B3): a lazy chunk behind the jobs switch; the pay; what is saved (nothing); and a real walk with the switch off and on.
import { describe, it, expect, beforeAll, afterEach, beforeEach, vi } from 'vitest';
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

  it('switch on: a cue mark in an errand that throws is noted once and dropped; no cue object is left, and the sniff errand still finishes (review 2026-12-10, finding 5)', async () => {
    setJobsForced(true);
    setCuesForced(true);
    const { diagnostics } = await import('../src/diagnostics.js');
    const { ERRAND_SPOTS } = await import('../src/errands/spots.js');
    const report = vi.spyOn(diagnostics, 'note');
    const { g, s } = await walk('park');
    s.errands.update(0.1, 0.1); // the start's marks are made first
    const layer = s.errands.marks ?? s.scene; // (the errands draw their marks into their own layer: storyfirst.js hides it while a story is told)
    const add = layer.add.bind(layer), boom = new Error('an errand mark that cannot be drawn');
    let armed = true;
    const MARKS = ['cue:twinkle', 'cue:pillar', 'cue:trail', 'cue:burst']; // the errands' own marks (the Call rings a job or a trouble draws are not theirs)
    layer.add = (o) => { if (armed && MARKS.includes(String(o.name))) throw boom; return add(o); }; // (a cue mark that cannot be drawn)
    s.cat.position.set(-40, 0, 40); // far from every start: she is not walking to one, so the start's Pillar comes after its wait
    let t = 0.1;
    for (let i = 0; i < 600 && !report.mock.calls.some((c) => c[1] === boom); i++) { t += 0.1; s.errands.update(0.1, t); }
    armed = false;
    expect(report.mock.calls.filter((c) => c[0] === 'errand' && c[1] === boom)).toHaveLength(1);
    const cueNames = []; s.scene.traverse((o) => { if (MARKS.includes(String(o.name))) cueNames.push(o.name); });
    expect(cueNames).toEqual([]);
    for (let i = 0; i < 20; i++) { t += 0.1; s.errands.update(0.1, t); } // the walk goes on after the drop
    expect(report.mock.calls.filter((c) => c[0] === 'errand' && c[1] === boom)).toHaveLength(1);
    const sniff = s.errands.sniff;
    s.cat.position.set(ERRAND_SPOTS.park.sniff.x, 0, ERRAND_SPOTS.park.sniff.z);
    for (let i = 0; i < 5; i++) { t += 0.1; s.errands.update(0.1, t); }
    expect(sniff.state).toBe('running');
    const target = sniff.target();
    s.cat.position.set(target.x, 0, target.z);
    for (let i = 0; i < 5; i++) { t += 0.1; s.errands.update(0.1, t); }
    expect(sniff.state).toBe('done');
    report.mockRestore();
    g.w.endWalk();
  }, 60_000);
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

describe('the stalk errand, step 1, with the cue language on', () => {
  const AREA = { bounds: { minX: -80, maxX: 80, minZ: -80, maxZ: 80 }, colliders: [], waters: [] };
  async function stalkRig(place, extra = {}) {
    const { stubCanvasDocument } = await import('./helpers/canvas.js');
    stubCanvasDocument({ measureText: 10 });
    const THREE = await import('three');
    const { createStalkErrand } = await import('../src/errands/stalk.js');
    const { ERRAND_SPOTS } = await import('../src/errands/spots.js');
    const { FLAT_GROUND } = await import('../src/ground.js');
    const spot = ERRAND_SPOTS[place].stalk;
    const scene = new THREE.Scene();
    const cat = new THREE.Object3D();
    cat.position.set(spot.x - 3, 0, spot.z + 3);
    const log = createDiscoveryLog(createProgression(memStorage()));
    const e = createStalkErrand({ scene, spot, ground: FLAT_GROUND, area: AREA, cat, log, ...extra });
    return { e, scene, cat, spot };
  }

  // the errand's own data is as it was: spots, ids, pay and word keys (pinned from main, 2026-12-10)
  it('its spots, ids, pay and word keys are unchanged', async () => {
    const { ERRAND_SPOTS } = await import('../src/errands/spots.js');
    expect(JSON.stringify(ERRAND_SPOTS.neighborhood.stalk)).toBe('{"x":-4,"z":-10,"look":"grass","to":{"x":-6,"z":-17},"prey":"mouse"}');
    expect(JSON.stringify(ERRAND_SPOTS.farm.stalk)).toBe('{"x":12,"z":0,"look":"grass","to":{"x":12,"z":-7},"prey":"mouse"}');
    expect(errandKey('stalk')).toBe('errand-stalk');
    expect([AWARDS.errand, ERRAND_REPEAT]).toEqual([15, 3]);
    expect(Object.keys(ERRAND_LINES).filter((k) => /stalk/.test(k))).toEqual(['errand.row.stalk', 'errand.stalk.done']);
    expect(ERRAND_LINES['errand.row.stalk']).toBe('Stalk quietly');
    expect(ERRAND_LINES['errand.stalk.done']).toBe('So quiet! You crept right up. 🐾');
  });

  for (const place of ['neighborhood', 'farm']) {
    it(`${place}: before she touches the grass a mark sits on the spot and the prey is in view, within range; the first creep changes it`, async () => {
      setCuesForced(true);
      const heard = [];
      const { PREY_SEEN_R, PREY_SCALE } = await import('../src/errands/stalk.js');
      const { e, scene, cat, spot } = await stalkRig(place, { audio: { trill: (...a) => heard.push(a) }, player: () => ({ stalking: true }) });
      expect(e.state).toBe('idle');
      expect(e.cue().take).toMatchObject({ x: spot.x, z: spot.z }); // the shared Twinkle's place is the spot itself
      expect(e.cue().to).toBe(spot);
      const prey = e.prey();
      expect(prey).toBeTruthy();
      expect(scene.getObjectByName('errand:prey')).toBe(prey);
      expect(prey.visible).toBe(true);
      expect(Math.hypot(prey.position.x - spot.x, prey.position.z - spot.z)).toBeLessThanOrEqual(PREY_SEEN_R);
      expect([prey.position.x, prey.position.z]).toEqual([spot.to.x, spot.to.z]);
      cat.position.set(spot.x, 0, spot.z); // touching the grass starts it, with the same prey in the same place
      e.update(0.1); e.update(0.1);
      expect(e.state).toBe('running');
      expect(e.cue().take).toBeUndefined();
      expect([e.prey().position.x, e.prey().position.z]).toEqual([spot.to.x, spot.to.z]);
      // the first creep: it rises (and settles again), and there is one sound
      let top = 0;
      for (let i = 1; i <= 8; i++) { cat.position.set(spot.x + (spot.to.x - spot.x) * 0.03 * i, 0, spot.z + (spot.to.z - spot.z) * 0.03 * i); e.update(0.1); top = Math.max(top, e.prey().scale.y); }
      expect(top).toBeGreaterThan(PREY_SCALE);
      expect(e.prey().scale.y).toBeCloseTo(PREY_SCALE);
      expect(heard.length).toBe(2); // the start's trill, then the rustle of the first creep (and no more)
      e.dispose();
    });
  }

  it('?cues=0: the grass is the mark and no prey is out before she touches it', async () => {
    setCuesForced(false);
    const { e, scene, spot } = await stalkRig('farm');
    expect(scene.getObjectByName('errand:mark:stalk')).toBeTruthy();
    expect(e.prey()).toBeNull();
    expect(e.cue()).toEqual({ to: spot });
    e.dispose();
  });
});
