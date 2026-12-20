// Stalk (job sets B3.5; spec 4.3): the grass, the prey, creeping close, rushing (it scurries and comes back: nothing fails), the pounce, walking off, the
// pay; and in every place that has it, the place's own prey with room to creep up on it.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 10 });

await import('../src/crittermodels.js'); // the rounded animals a walk really draws (game/walkcritters.js loads them)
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
const { createCueErrands } = await import('../src/errands/cueerrands.js');
const { buildCat } = await import('../src/cat/model.js');
const { animateCat } = await import('../src/cat/animator.js');
const { ROLE_RULES } = await import('../src/catrole.js');
const { RANK_KEYS } = await import('../src/wordids.js');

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

const PREY = { neighborhood: 'mouse', park: 'mouse', seaside: 'crab', docks: 'rat', woods: 'mouse', river: 'mouse', moor: 'rabbit', pines: 'mouse', gorge: 'mouse', farm: 'mouse', fair: 'mouse', roofs: 'bird', market: 'bird', house: 'mouse', savanna: 'butterfly', granite: 'butterfly' };

describe('where there is prey', () => {
  it('is exactly these places, each with its own', () => {
    const has = JOB_PLACES.filter((p) => errandsFor(p).includes('stalk'));
    expect(has.sort()).toEqual(Object.keys(PREY).sort());
    for (const p of has) expect(ERRAND_SPOTS[p].stalk.prey, p).toBe(PREY[p]);
  });
});

// The drawn prey against the cat (review finding 1: a rat 2.1 m long, a rabbit taller than she is).
describe('the size of the prey, with the cue language on', () => {
  // length = the longer way along the ground (a crab is wider than it is long), in the prey's own frame
  const size = (/** @type {THREE.Object3D} */ o) => {
    const turn = o.rotation.y;
    o.rotation.y = 0;
    o.updateMatrixWorld(true);
    const s = new THREE.Box3().setFromObject(o, true).getSize(new THREE.Vector3());
    o.rotation.y = turn;
    return { long: Math.max(s.x, s.z), tall: s.y };
  };
  // the player's cat (a tabby, standing), the smallest ready-made cat (the birthday kitten), and her own cat as a clan kit (0.6, catrole.js)
  const cats = () => {
    const stand = (/** @type {string} */ breed, scale = 1) => {
      const c = buildCat(breed);
      c.scale.multiplyScalar(scale);
      animateCat(c, 'follow', 0, 0, false);
      return size(c);
    };
    return { tabby: stand('tabby'), kitten: stand('ribbonkit'), kit: stand('tabby', ROLE_RULES.scale[RANK_KEYS.kit]) };
  };

  it.each(Object.keys(PREY))('%s: no longer and no taller than the cat, sitting and as it rises', (place) => {
    setCuesForced(true);
    const spot = ERRAND_SPOTS[place].stalk;
    const cat = new THREE.Object3D();
    cat.position.set(spot.x, 0, spot.z);
    const e = S.createStalkErrand({ scene: new THREE.Scene(), spot, ground: FLAT_GROUND, area: AREA, cat, log: createDiscoveryLog(createProgression(memStorage())), player: () => ({ stalking: true }) });
    const { tabby, kitten, kit } = cats();
    const drawn = /** @type {any} */ (e.prey()).getObjectByProperty('isMesh', true);
    expect(drawn.material.vertexColors, 'measuring the rounded shape, not the plain one').toBe(true);
    const sitting = size(e.prey());
    for (const [name, c] of Object.entries({ tabby, kitten, kit })) {
      expect(sitting.long, `${place}: longer than the ${name}`).toBeLessThan(c.long);
      expect(sitting.tall, `${place}: taller than the ${name}`).toBeLessThan(c.tall);
    }
    expect(sitting.long, 'still big enough to see from the start').toBeGreaterThan(0.5);
    let top = 0;
    for (let i = 0; i < 10; i++) { e.update(0.1); top = Math.max(top, size(e.prey()).tall); }
    expect(top).toBeGreaterThan(sitting.tall * 1.4); // it still rises where she can see it
    expect(top).toBeLessThan(kitten.tall);
    e.dispose();
  });

  it('the mice (the Neighborhood and the Farm among them) are drawn at PREY_SCALE, sized from the rounded shape', () => {
    expect(S.PREY_SCALE).toBe(3.3);
    expect(S.PREY_SCALES).not.toHaveProperty('mouse');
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

// The "take me" star says taking it starts something new on this walk (clarity review of 2026-12-10, finding 6).
describe('the "take me" star on the grass, with the cue language on', () => {
  function cued() {
    setCuesForced(true);
    const scene = new THREE.Scene();
    const log = createDiscoveryLog(createProgression(memStorage()));
    const cat = new THREE.Object3D();
    cat.position.set(-5, 0, 0);
    const session = { cat, job: { active: false, busyOwn: false }, glimpseHold: false };
    const state = { stalking: true };
    const e = S.createStalkErrand({ scene, spot: SPOT, ground: FLAT_GROUND, area: AREA, cat, log, blocked: () => session.job.active || session.job.busyOwn, player: () => state });
    const cue = createCueErrands(session, { stalk: e }, { scene, ground: FLAT_GROUND, log });
    const step = (x, dt = 0.1) => { cat.position.set(x, 0, 0); e.update(dt); cue.update(dt); };
    const stars = () => scene.children.filter((o) => o.name === 'cue:twinkle').length;
    const finish = () => {
      step(0); step(0);
      for (let x = 0; x <= 7 && e.state !== 'done'; x += 0.16) step(x);
    };
    return { e, session, step, stars, finish, dispose: () => { cue.dispose(); e.dispose(); } };
  }

  it('is gone once the stalk is done and has rested back to idle; the stalk can still be done again', () => {
    const r = cued();
    r.step(-5);
    expect(r.stars()).toBe(1);
    r.finish();
    expect(r.e.state).toBe('done');
    r.step(-5, REST_S + 0.1);
    r.step(-5);
    expect(r.e.state).toBe('idle');
    expect(r.stars()).toBe(0);
    r.step(0); // touching the grass again starts it as before
    expect(r.e.state).toBe('running');
    r.dispose();
  });

  it.each(['active', 'busyOwn'])('is hidden during a job (%s) and is back when the job ends', (flag) => {
    const r = cued();
    r.step(-5);
    r.session.job[flag] = true;
    r.step(-5);
    expect(r.stars()).toBe(0);
    r.session.job[flag] = false;
    r.step(-5);
    expect(r.stars()).toBe(1);
    r.dispose();
  });

  it("is hidden during a job's opening glimpse too", () => {
    const r = cued();
    r.session.glimpseHold = true;
    r.step(-5);
    expect(r.stars()).toBe(0);
    r.dispose();
  });
});

describe('the prey as a cue mark', () => {
  it('is a Pillar only (to), not a Twinkle (take)', () => {
    const r = rig();
    r.start();
    expect(r.e.prey()).toBeTruthy();
    const cue = r.e.cue?.();
    expect(cue).toHaveProperty('to');
    expect(cue.to).toEqual(r.e.prey().position);
    expect(cue).not.toHaveProperty('take');
  });
});
