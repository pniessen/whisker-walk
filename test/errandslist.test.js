// ONE KIND OF SMALL THING TO DO (the owner, 2026-12-08: "combine daily goals and errands"): Today's errands is one list in the HUD, the three daily tallies
// and the world errand she has started; one label; and a finished tally and a finished world errand pay by one rule.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { withOffWords } from './helpers/offwords.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument({ measureText: 10 });

const { createGoals, goalRows, GOAL_POOL } = await import('../src/goals.js');
const { createDiscoveryLog, AWARDS, ERRAND_REPEAT } = await import('../src/discoveries.js');
const { createProgression } = await import('../src/progression.js');
const { phrase } = await import('../src/clanphrases.js');
const { discoveryText } = await import('../src/ui/hud.js');
const { createWalkErrands, errandPay } = await import('../src/errands/index.js');
const { ERRAND_SPOTS, errandsFor } = await import('../src/errands/spots.js');
const { FLAT_GROUND } = await import('../src/ground.js');
const { memStorage } = await import('./helpers/walkharness.js');

describe('one list', () => {
  it('draws the three tallies, her role row, then the world errands, in one array', () => {
    const goals = createGoals(() => 0.3, null);
    const world = [{ id: 'errand-hop', text: 'Hop course', type: 'errand', target: 1, progress: 0, done: false }];
    expect(goalRows(goals).map((g) => g.id)).toEqual(goals.goals.map((g) => g.id));
    expect(goalRows(goals, world)).toEqual([...goals.goals, ...world]);
    goals.bonus = { id: 'role-x', text: 'x', type: 'x', target: 1, progress: 0, done: false, role: true };
    expect(goalRows(goals, world).map((g) => g.id)).toEqual([...goals.goals.map((g) => g.id), 'role-x', 'errand-hop']);
    expect(goalRows(null, world)).toBeNull(); // no tallies (the den): no list
  });
  it('keeps the pool and the three draws as they were', () => {
    expect(GOAL_POOL.map((g) => g.id)).toEqual(['spot-critters', 'collect', 'tip-things', 'greet-cats', 'take-photos', 'get-scratches', 'yarn-play', 'dig-treasure', 'box-sit', 'scenic-spots', 'pounce-play', 'house-wing']);
    let draws = 0;
    createGoals(() => { draws += 1; return 0.5; }, null);
    expect(draws).toBe(3);
  });
  it('has one box in the HUD and none on the pause card', () => {
    const hud = readSource('src/ui/hud.js');
    expect(hud.match(/id="hud-goals"/g)).toHaveLength(1);
    expect(readSource('src/game/walkcards.js')).not.toMatch(/pause-extras|goalRows/);
  });
});

describe('one label', () => {
  it('says Today\'s errands in both word sets, and no player-facing text says goal or extras', () => {
    expect(phrase('errands.today')).toBe("Today's errands");
    withOffWords(() => { expect(phrase('errands.today')).toBe("Today's errands"); });
    for (const f of ['src/ui/hud.js', 'src/game/walkevents.js', 'src/ui/screencards.js']) {
      expect(readSource(f), f).not.toMatch(/['"`][^'"`\n]*\b[Gg]oals? (complete|done)\b|ALL GOALS|extras/);
    }
  });
  it('leads a finished tally and a finished world errand with the same words', () => {
    expect(discoveryText({ type: 'goal', label: 'errand done: Take 2 photos' })).toBe('Errand done: Take 2 photos');
    expect(discoveryText({ type: 'errand', label: 'Zoomies race done! 🏁' })).toBe('Errand done: Zoomies race done! 🏁');
  });
});

describe('one pay rule', () => {
  it('pays a tally and a world errand alike: the first of its kind in a walk 15, a repeat ERRAND_REPEAT', () => {
    expect(AWARDS.goal).toBe(AWARDS.errand);
    for (const type of ['goal', 'errand']) {
      const log = createDiscoveryLog(createProgression(memStorage()));
      expect(log.award(type, `${type}-a`, 'x')).toBe(AWARDS.goal);
      expect(log.award(type, `${type}-a`, 'x')).toBe(ERRAND_REPEAT);
    }
    expect(errandPay(0)).toBe(AWARDS.goal);
    expect(errandPay(1)).toBe(ERRAND_REPEAT);
  });
});

describe('a world errand in the list', () => {
  const place = Object.keys(ERRAND_SPOTS).find((p) => errandsFor(p).includes('hop'));
  it('shows a row when she starts it, ticks it when done, and drops it when she walks off', () => {
    const spot = ERRAND_SPOTS[place].hop;
    const cat = new THREE.Object3D();
    cat.position.set(spot.x + 50, 0, spot.z + 50);
    const log = createDiscoveryLog(createProgression(memStorage()));
    const rows = [];
    let drawn = 0;
    const session = { cat, critters: { list: [] }, areaData: {}, race: null, job: null, scent: null, fx: null };
    const errands = createWalkErrands(session, { scene: new THREE.Scene(), areaId: place, ground: FLAT_GROUND, seed: 1, log, hud: { setObjective() {} }, rows, onRows: () => { drawn += 1; } });
    expect(errands.hop).toBeTruthy();
    errands.update(0.1);
    expect(rows).toEqual([]);
    cat.position.set(spot.x, 0, spot.z);
    errands.update(0.1);
    expect(errands.hop.state).toBe('running');
    expect(rows).toEqual([{ id: 'errand-hop', text: 'Hop course', type: 'errand', target: 1, progress: 0, done: false }]);
    expect(drawn).toBe(1);
    errands.update(0.1);
    expect(drawn, 'the list is drawn when it changes, not every frame').toBe(1);
    errands.hop.abandon();
    errands.update(0.1);
    expect(rows).toEqual([]); // walked off: nothing lost, no row
    expect(drawn).toBe(2);
    // finishing: the same row, ticked, and it stays after the errand rests
    let state = 'running';
    Object.defineProperty(errands.hop, 'state', { get: () => state, configurable: true });
    errands.update(0.1);
    expect(rows).toHaveLength(1);
    state = 'done';
    errands.update(0.1);
    expect(rows[0]).toMatchObject({ id: 'errand-hop', done: true, progress: 1 });
    state = 'idle';
    errands.update(0.1);
    expect(rows[0].done).toBe(true);
    state = 'running';
    errands.update(0.1);
    expect(rows, 'a repeat keeps its one row').toHaveLength(1);
    errands.dispose();
  });
  it('keeps the same rows, frame for frame, as the plain rule over a few hundred updates', () => {
    const rows = [], reference = [];
    const log = createDiscoveryLog(createProgression(memStorage()));
    const cat = new THREE.Object3D();
    cat.position.set(1e4, 0, 1e4);
    const session = { cat, critters: { list: [] }, areaData: {}, race: null, job: null, scent: null, fx: null };
    let drawn = 0, changes = 0;
    const errands = createWalkErrands(session, { scene: new THREE.Scene(), areaId: place, ground: FLAT_GROUND, seed: 1, log, hud: { setObjective() {} }, rows, onRows: () => { drawn += 1; } });
    const kinds = ['race', 'lend', 'hop', 'sniff', 'stalk', 'brave'].filter((k) => errands[k]);
    const states = Object.fromEntries(kinds.map((k) => [k, 'idle']));
    for (const k of kinds) Object.defineProperty(errands[k], 'state', { get: () => states[k], configurable: true });
    let n = 7;
    const roll = (m) => { n = (n * 48271) % 2147483647; return n % m; };
    for (let frame = 0; frame < 400; frame++) {
      if (frame % 40 === 0) { rows.length = 0; reference.length = 0; } // a new walk's empty list: a ticked row stays for good
      if (frame % 3 === 0) states[kinds[roll(kinds.length)]] = ['idle', 'running', 'done'][roll(3)];
      errands.update(0.016);
      let changed = false;
      for (const kind of kinds) { // the rule as it was first written
        const state = states[kind], at = reference.findIndex((r) => r.id === `errand-${kind}`);
        if (at < 0 && state !== 'idle') { reference.push({ id: `errand-${kind}`, done: state === 'done' }); changed = true; }
        else if (at >= 0 && state === 'done' && !reference[at].done) { reference[at].done = true; changed = true; }
        else if (at >= 0 && state === 'idle' && !reference[at].done) { reference.splice(at, 1); changed = true; }
      }
      if (changed) changes += 1;
      expect(rows.map((r) => ({ id: r.id, done: r.done })), `frame ${frame}`).toEqual(reference);
      expect(rows.every((r) => r.progress === (r.done ? 1 : 0) && r.text)).toBe(true);
      expect(drawn).toBe(changes);
    }
    expect(changes).toBeGreaterThan(10);
    errands.dispose();
  });
});

describe('a world errand waiting to be started (play-test 2026-12-22)', () => {
  const place = Object.keys(ERRAND_SPOTS).find((p) => errandsFor(p).includes('hop'));
  const make = (at) => {
    const cat = new THREE.Object3D();
    cat.position.set(at.x, 0, at.z);
    const log = createDiscoveryLog(createProgression(memStorage()));
    const rows = [];
    let drawn = 0;
    const session = { cat, critters: { list: [] }, areaData: {}, race: null, job: null, scent: null, fx: null };
    const errands = createWalkErrands(session, { scene: new THREE.Scene(), areaId: place, ground: FLAT_GROUND, seed: 1, log, hud: { setObjective() {} }, rows, onRows: () => { drawn += 1; } });
    return { cat, rows, errands, drawn: () => drawn };
  };
  it('names the start in one line when she comes near it, and says what to do', () => {
    const flag = ERRAND_SPOTS[place].hop;
    const { errands } = make({ x: flag.x + 2, z: flag.z });
    const p = errands.offer({ x: flag.x + 2, z: flag.z });
    expect(p?.line).toMatch(/chalk/i);
    expect(p?.line).toMatch(/run onto them/i);
    expect(errands.offer({ x: flag.x + 20, z: flag.z + 60 })).toBeNull();
  });
  it("lists the nearest one in Today's errands with the way to it, and drops it once she runs one", () => {
    const flag = ERRAND_SPOTS[place].hop;
    const { errands, rows, drawn } = make({ x: flag.x + 20, z: flag.z });
    errands.update(0.6);
    expect(rows.length).toBe(0); // the started rows are never mixed with it
    const goals = createGoals(() => 0.3, null);
    const list = goalRows(goals, rows);
    expect(list.at(-1).text).toMatch(/^Hop course: the chalk marks, to the (east|west|north|south)/);
    expect(drawn()).toBe(1);
    errands.update(0.6);
    expect(drawn(), 'drawn when it changes, not every frame').toBe(1);
    errands.dispose();
  });
});

describe('while a place story step is open (play-test 2026-12-22)', () => {
  it('holds back the dig-up-a-treasure tally and the way to an errand start, so the story line comes first', () => {
    const goals = createGoals(() => 0.3, null);
    const world = Object.assign([], { start: { id: 'start', text: 'Hop course: the chalk marks, to the east' } });
    goals.goals.push({ id: 'dig-treasure', type: 'treasure', text: 'Dig up a treasure' });
    const open = goalRows(goals, world, true);
    expect(open.some((g) => g.type === 'treasure')).toBe(false);
    expect(open.some((g) => /^Hop course/.test(g.text ?? ''))).toBe(false);
    const shut = goalRows(goals, world, false);
    expect(shut.some((g) => g.type === 'treasure')).toBe(true);
    expect(shut.some((g) => /^Hop course/.test(g.text ?? ''))).toBe(true);
  });
  it('asks the story host whether a step is open', async () => {
    const { storyOpen } = await import('../src/goals.js');
    expect(storyOpen({ story: { cueOpen: () => true } })).toBe(true);
    expect(storyOpen({ story: { cueOpen: () => false } })).toBe(false);
    expect(storyOpen({})).toBe(false);
    expect(storyOpen(null)).toBe(false);
  });
});
