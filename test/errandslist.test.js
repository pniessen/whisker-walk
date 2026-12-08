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
});
