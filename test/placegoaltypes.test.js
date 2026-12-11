import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const { createGoals, GOAL_POOL, goalFits } = await import('../src/goals.js');
const { mulberry32 } = await import('../src/rng.js');
const { yarnSpotsFor, yarnSpotFor } = await import('../src/propsets.js');
const { createScent } = await import('../src/scent.js');
const { strayHomes } = await import('../src/world/snowvillestrays.js'); // the four homes (the area itself gets them from a lazy stage)
const HOMES = strayHomes();

// The Crystal Cave, Jungle, Reef and Snowville used to list three goal types, so every walk dealt the same three.
// Each type added here is shown finishable in that place's own data: the yarn ball (avatar.js bats it: awardOnce('play')),
// a buried treat (scent.js digAt, interactions.js 'dig' prompt: awardOnce('treasure')) and, in Snowville, a hello to a stray
// (straycare.js: awardOnce('friend')). A type nothing in the place can finish is not listed (goalFits).
const PLACES = {
  crystal: ['collectible', 'photo', 'scenic', 'play', 'treasure'],
  jungle: ['collectible', 'photo', 'scenic', 'play', 'treasure'],
  reef: ['collectible', 'photo', 'scenic', 'play', 'treasure'],
  snowville: ['collectible', 'photo', 'scenic', 'play', 'treasure', 'friend'],
};
const AREAS = {};
for (const id of Object.keys(PLACES)) AREAS[id] = (await import(`../src/world/${id}.js`)).build(new THREE.Scene());
const SEEDS = Array.from({ length: 400 }, (_, i) => 1000 + i * 7919);

function finishable(id, area, goal) {
  switch (goal.type) {
    case 'collectible': case 'scenic': return true; // the three it always had; their finds come from the place's lazy stage, unchanged here
    case 'play': { const spot = yarnSpotFor(id, '2026-12-09'); return yarnSpotsFor(id).length > 0 && !!spot; }
    case 'treasure': {
      const scent = createScent(new THREE.Scene(), area, mulberry32(7)); // two treats lie near points of interest; a cat standing on one digs it up
      return area.pois.length > 0 && probeDig(scent, area);
    }
    case 'friend': return HOMES.length >= goal.target;
    case 'photo': return true; // a photo is on offer anywhere outdoors
    default: return false;
  }
}
// walk a grid over the place until digAt finds a treat: proves one is really buried within a cat's reach
function probeDig(scent, area) {
  const b = area.bounds ?? { minX: -60, maxX: 60, minZ: -60, maxZ: 60 };
  const x0 = b.minX ?? -b.x ?? -60, x1 = b.maxX ?? b.x ?? 60, z0 = b.minZ ?? -b.z ?? -60, z1 = b.maxZ ?? b.z ?? 60;
  for (let x = x0; x <= x1; x += 1) for (let z = z0; z <= z1; z += 1) if (scent.digAt({ x, y: 0, z })) return true;
  return false;
}

describe('more kinds of goals in the Cave, Jungle, Reef and Snowville', () => {
  for (const [id, types] of Object.entries(PLACES)) {
    describe(id, () => {
      const area = AREAS[id];
      it('lists five or more goal types, exactly the ones above', () => {
        expect([...area.goalTypes]).toEqual(types);
        expect(area.goalTypes.length).toBeGreaterThanOrEqual(5);
      });
      it('every listed type has a goal in the pool that fits here', () => {
        for (const t of types) expect(GOAL_POOL.some((g) => g.type === t && goalFits(g, area)), t).toBe(true);
      });
      it('every goal drawn can be finished here, and the new types are drawn', () => {
        const seen = new Set();
        for (const seed of SEEDS) for (const g of createGoals(mulberry32(seed), area).goals) { seen.add(g.type); expect(finishable(id, area, g), `seed ${seed}: ${g.id}`).toBe(true); }
        for (const t of types) expect(seen.has(t), t).toBe(true);
      });
      it('plays each added type to done', () => {
        for (const t of types.filter((x) => !['collectible', 'photo', 'scenic'].includes(x))) {
          const goal = GOAL_POOL.find((g) => g.type === t);
          expect(finishable(id, area, goal), t).toBe(true);
        }
        // a walk that dealt the type finishes it by noting it target times
        for (const t of types.filter((x) => !['collectible', 'photo', 'scenic'].includes(x))) {
          const seed = SEEDS.find((s) => createGoals(mulberry32(s), area).goals.some((g) => g.type === t));
          const goals = createGoals(mulberry32(seed), area);
          const goal = goals.goals.find((g) => g.type === t);
          let res;
          for (let i = 0; i < goal.target; i++) res = goals.note(t);
          expect(goal.done, t).toBe(true);
          expect(res.completed?.id).toBe(goal.id);
        }
      });
      it('two seeds deal different goal sets across 20 walks', () => {
        const sets = (base) => new Set(Array.from({ length: 20 }, (_, i) => createGoals(mulberry32(base + i), area).goals.map((g) => g.id).sort().join()));
        expect(sets(1).size).toBeGreaterThan(3);
        expect(sets(5000).size).toBeGreaterThan(3);
        expect([...sets(1)].join('|')).not.toBe([...sets(5000)].join('|'));
      });
      it('co-walkers with the same seed draw the same goals, from data both devices build the same way', () => {
        const other = AREAS[id];
        for (const seed of SEEDS.slice(0, 40)) {
          expect(createGoals(mulberry32(seed), area).goals.map((g) => g.id)).toEqual(createGoals(mulberry32(seed), other).goals.map((g) => g.id));
        }
      });
    });
  }
  it('Snowville keeps its four friendly strays, enough for a hello goal of three', () => {
    expect(HOMES.length).toBe(4);
    expect(AREAS.snowville.strayCap).toBe(4);
  });
  it('the others have no strays, so none lists friend', () => {
    for (const id of ['crystal', 'jungle', 'reef']) { expect(AREAS[id].strays).toBe(false); expect(AREAS[id].goalTypes).not.toContain('friend'); }
  });
});
