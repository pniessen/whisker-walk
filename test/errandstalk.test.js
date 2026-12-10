// Stalk (job sets B3.5; spec 4.3): the grass, the prey, creeping close, rushing (it scurries and comes back: nothing fails), the pounce, walking off, the
// pay; and in every place that has it, the place's own prey with room to creep up on it.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 10 });

const S = await import('../src/errands/stalk.js');
const { REST_S } = await import('../src/errands/markerrand.js');
const { ERRAND_SPOTS, errandsFor } = await import('../src/errands/spots.js');
const { FLAT_GROUND, groundOf } = await import('../src/ground.js');
const { createDiscoveryLog } = await import('../src/discoveries.js');
const { createProgression } = await import('../src/progression.js');
const { isWadeableAt } = await import('../src/player.js');
const { AREA_LOADERS } = await import('../src/world/areas.js');
const { JOB_PLACES } = await import('../src/jobs/jobflag.js');
const { flood } = await import('./helpers/errandflood.js');
const { memStorage } = await import('./helpers/walkharness.js');

const AREA = { bounds: { minX: -40, maxX: 40, minZ: -40, maxZ: 40 }, colliders: [], waters: [] };
const SPOT = { x: 0, z: 0, look: 'grass', to: { x: 8, z: 0 }, prey: 'mouse' };

function rig({ breed = 'black' } = {}) {
  const scene = new THREE.Scene();
  const progression = createProgression(memStorage());
  const log = createDiscoveryLog(progression);
  const cat = new THREE.Object3D();
  cat.position.set(-20, 0, 0);
  const state = { stalking: false, pounce: 0 };
  const e = S.createStalkErrand({ scene, spot: SPOT, ground: FLAT_GROUND, area: AREA, cat, log, breed, player: () => state, pounce: () => state.pounce });
  const step = (x, z, dt = 0.1) => { cat.position.set(x, 0, z); e.update(dt); };
  const go = (x, z, pace = 3) => {
    for (let i = 0; i < 2000; i++) {
      const dx = x - cat.position.x, dz = z - cat.position.z, d = Math.hypot(dx, dz);
      if (d < 1e-6 || e.state === 'done') return;
      const k = Math.min(1, (pace * 0.1) / d);
      step(cat.position.x + dx * k, cat.position.z + dz * k);
    }
  };
  const start = () => { step(0, 0); step(0, 0); };
  return { scene, progression, e, cat, state, step, go, start };
}

describe('stalking', () => {
  it('waits as a patch of grass; touching it shows the prey sitting a way off', () => {
    const r = rig();
    expect(r.scene.getObjectByName('errand:mark:stalk')).toBeTruthy();
    expect(r.e.prey()).toBeNull();
    r.start();
    expect(r.e.state).toBe('running');
    expect([r.e.prey().position.x, r.e.prey().position.z]).toEqual([8, 0]);
  });
  it('creeping closes the distance and ends at pouncing range: 15 paws, and it is left alone', () => {
    const r = rig();
    r.start();
    r.state.stalking = true;
    r.go(7, 0, 1.6);
    expect(r.e.state).toBe('done');
    expect(r.progression.state.points).toBe(15);
    expect(r.e.prey()).toBeTruthy();
  });
  it('walking softly does too', () => {
    const r = rig();
    r.start();
    r.go(7, 0, 1);
    expect(r.e.state).toBe('done');
  });
  it('rushing sends it scurrying; it comes back to its patch once she backs off, and she can try again', () => {
    const r = rig();
    r.start();
    r.go(5, 0);
    expect(r.e.mode()).not.toBe('sit');
    for (let i = 0; i < 20; i++) r.step(5, 0);
    expect(Math.hypot(r.e.prey().position.x - 8, r.e.prey().position.z)).toBeGreaterThan(2);
    expect(r.e.state).toBe('running');
    r.go(0, 0);
    for (let i = 0; i < 60; i++) r.step(0, 0);
    expect(r.e.mode()).toBe('sit');
    expect([r.e.prey().position.x, r.e.prey().position.z]).toEqual([8, 0]);
    r.state.stalking = true;
    r.go(7, 0, 1.6);
    expect(r.e.state).toBe('done');
    expect(r.progression.state.points).toBe(15);
  });
  it('a pounce from close lands; one from further off scares it', () => {
    const near = rig();
    near.start();
    near.state.stalking = true;
    near.go(6.3, 0, 1);
    near.state.stalking = false;
    near.state.pounce = 0.3;
    near.step(6.3, 0);
    expect(near.e.state).toBe('done');
    const far = rig();
    far.start();
    far.state.stalking = true;
    far.go(5, 0, 1);
    far.state.pounce = 0.3;
    far.step(5, 0);
    expect(far.e.mode()).toBe('bolt');
    expect(far.e.state).toBe('running');
  });
  it('a quiet cat gets closer before it bolts', () => {
    const r = rig({ breed: 'persian' });
    expect(r.e.spook).toBe(S.QUIET_SPOOK_R);
    r.start();
    r.go(8 - S.SPOOK_R + 0.2, 0);
    expect(r.e.mode()).toBe('sit');
  });
  it('walking off ends it with nothing lost; the mark returns', () => {
    const r = rig();
    r.start();
    r.step(8 - S.LEASH - 2, 0);
    expect(r.e.state).toBe('idle');
    expect(r.e.prey()).toBeNull();
    expect(r.progression.state.points).toBe(0);
  });
  it('after a rest the grass is back with no prey out', () => {
    const r = rig();
    r.start();
    r.state.stalking = true;
    r.go(7, 0, 1.6);
    r.step(7, 0, REST_S + 0.1);
    expect(r.e.state).toBe('idle');
    expect(r.e.prey()).toBeNull();
    r.e.dispose();
    expect(r.scene.children).toEqual([]);
  });
});

const PREY = { neighborhood: 'mouse', park: 'mouse', seaside: 'crab', docks: 'rat', woods: 'mouse', river: 'mouse', moor: 'rabbit', pines: 'mouse', gorge: 'mouse', farm: 'mouse', fair: 'mouse', roofs: 'bird', market: 'bird', house: 'mouse' };

describe('where there is prey', () => {
  it('is exactly these places, each with its own', () => {
    const has = JOB_PLACES.filter((p) => errandsFor(p).includes('stalk'));
    expect(has.sort()).toEqual(Object.keys(PREY).sort());
    for (const p of has) expect(ERRAND_SPOTS[p].stalk.prey, p).toBe(PREY[p]);
  });
});

describe.each(Object.keys(PREY))('the patch of %s', (place) => {
  /** @type {any} */ let area;
  /** @type {any} */ let walk;
  beforeAll(async () => {
    const pack = await AREA_LOADERS[place]();
    area = pack.world.build(new THREE.Scene(), { wind: null, gateEnds: [] });
    walk = flood(area);
  }, 120_000);

  it('has the prey on open ground she can creep to, on the same level, starting out of range', () => {
    const spot = ERRAND_SPOTS[place].stalk;
    const ground = groundOf(area);
    expect(walk.reaches(spot.to.x, spot.to.z)).toBe(true);
    const d = Math.hypot(spot.to.x - spot.x, spot.to.z - spot.z);
    expect(d).toBeGreaterThan(S.SPOOK_R + 1);
    expect(d).toBeLessThan(10);
    for (let k = 0; k <= 1; k += 0.1) {
      const x = spot.x + (spot.to.x - spot.x) * k, z = spot.z + (spot.to.z - spot.z) * k;
      expect(isWadeableAt(area, x, z), `the way at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(true);
    }
    expect(ground.sameLevel(spot.x, spot.z, spot.to.x, spot.to.z)).toBe(true);
  });
});
