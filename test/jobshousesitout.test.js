// The Old House has its own robin (by the hall window) and its own kitchen mouse (world/housealive.js). While house-robin or house-cheese runs, the job's creature is in the house, so the
// world's one sits out; it is back when the job is put away or the walk ends.
import './helpers/jobtools.js';
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { makeDom, makeRig } from './helpers/joblive.js';
import { createPeopleKit } from '../src/people/index.js';

const dom = makeDom();
const { createHouseCreatures } = await import('../src/world/housealive.js');
const { RECIPES } = await import('../src/jobs/places/house.js');
const { startJob } = await import('../src/jobs/live.js');
afterEach(() => { dom.handlers.clear(); });

// how many points the world draws near a spot: the robin's sill and lawn, or the mouse's run along the kitchen wall (its hole, which stays, left out)
const near = (c, test) => { const p = c.points.geometry.attributes.position.array; let n = 0; for (let i = 0; i < p.length; i += 3) if (test(p[i], p[i + 1], p[i + 2])) n++; return n; };
const worldRobin = (c) => near(c, (x, y, z) => y > -100 && y < 1.4 && x > 0.8 && x < 4.2 && z > 11.4 && z < 13.2);
const worldMouse = (c) => near(c, (x, y, z) => y > -100 && y < 0.3 && x > 4.3 && x < 5.2 && z > -3.4 && z < -0.5);

function run(id, count) {
  const flags = { dog: { on: false, look: 0 } };
  const world = createHouseCreatures({ scene: new THREE.Scene(), rhythm: { day: 1, lamp: 0 }, jobFlags: flags, reducedMotion: true });
  const see = () => { world.update(0.1, { x: 8, y: 0, z: -1 }, new Set(['ground'])); return count(world); };
  expect(see(), 'there before the job').toBeGreaterThan(0);
  const r = makeRig(startJob, { dom, recipe: RECIPES.find((x) => x.id === id), scene: new THREE.Scene(), people: createPeopleKit, ground: { y: () => 0 } });
  expect(r.job).not.toBeNull();
  r.session.areaData = { jobFlags: flags };
  r.frames(5);
  return { r, see };
}

describe('the Old House: one robin, one mouse', () => {
  for (const [id, count] of [['house-robin', worldRobin], ['house-cheese', worldMouse]]) {
    it(`${id}: the world's own sits out while the job runs, and is back when the walk ends mid-job`, () => {
      const { r, see } = run(id, count);
      expect(see()).toBe(0);
      r.job.dispose();
      expect(see()).toBeGreaterThan(0);
    });
    it(`${id}: and is back once the finished job is put away`, () => {
      const { r, see } = run(id, count);
      const steps = RECIPES.find((x) => x.id === id).steps.length;
      for (let i = 0; i < steps; i++) { r.job.credit({ job: id, step: i }); r.frames(3); }
      expect(r.job.done).toBe(true);
      r.frames(200);
      r.job.dispose();
      expect(see()).toBeGreaterThan(0);
    });
  }
});
