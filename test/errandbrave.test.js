// Brave it (job sets B3.6; spec 4.5): the paw mark, the far mark, the dog's bark, the dark, the water and back; SHE IS NEVER HURT AND NOTHING FAILS,
// backing off just waits; and in every place that has it, the far mark is somewhere a cat who cannot swim walks to, clear of the yard dog's lawn.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import { describeRows } from './helpers/table.js';

stubCanvasDocument({ measureText: 10 });

const B = await import('../src/errands/brave.js');
const { REST_S } = await import('../src/errands/markerrand.js');
const { ERRAND_SPOTS, errandsFor } = await import('../src/errands/spots.js');
const { FLAT_GROUND } = await import('../src/ground.js');
const { createDiscoveryLog } = await import('../src/discoveries.js');
const { createProgression } = await import('../src/progression.js');
const { isWadeableAt, CAT_RADIUS } = await import('../src/player.js');
const { waterClearance } = await import('../src/world/builder.js');
const { riverDist, RIVER_W } = await import('../src/world/jungleplan.js');
const { POND } = await import('../src/world/snowvilleplan.js');
const { propsFor } = await import('../src/propsets.js');
const { AREA_LOADERS } = await import('../src/world/areas.js');
const { JOB_PLACES } = await import('../src/jobs/jobflag.js');
const { flood } = await import('./helpers/errandflood.js');
const { memStorage } = await import('./helpers/walkharness.js');

const spotFor = (look, extra = {}) => ({ x: 0, z: 0, look, to: { x: 12, z: 0 }, ...extra });

function rig(look, { breed = 'tabby', extra = {} } = {}) {
  const scene = new THREE.Scene();
  const progression = createProgression(memStorage());
  const log = createDiscoveryLog(progression);
  const cat = new THREE.Object3D();
  cat.position.set(-20, 0, 0);
  let barks = 0;
  const e = B.createBraveErrand({ scene, spot: spotFor(look, extra), ground: FLAT_GROUND, cat, log, breed, audio: { bark: () => { barks++; } } });
  const step = (x, z, dt = 0.1) => { cat.position.set(x, 0, z); e.update(dt); };
  return { scene, progression, e, cat, step, barks: () => barks };
}

describe('brave it', () => {
  it('waits as a paw mark; touching it shows the far mark', () => {
    const r = rig('edge');
    expect(r.scene.getObjectByName('errand:mark:brave').visible).toBe(true);
    expect(r.e.goal.visible).toBe(false);
    r.step(0, 0);
    expect(r.e.state).toBe('running');
    expect(r.e.goal.visible).toBe(true);
    expect(r.e.goal.position.x).toBe(12);
  });
  it('reaching the far mark ends it for 15 paws; after a rest the mark is back', () => {
    const r = rig('edge');
    r.step(0, 0);
    r.step(11.5, 0);
    expect(r.e.state).toBe('done');
    expect(r.progression.state.points).toBe(15);
    r.step(11.5, 0, REST_S + 0.1);
    expect(r.e.state).toBe('idle');
    expect(r.e.goal.visible).toBe(false);
  });
  it('backing off just waits: still on, nothing lost, and she can go on when she likes', () => {
    const r = rig('dark');
    r.step(0, 0);
    r.step(6, 0);
    r.step(-15, 0);
    for (let i = 0; i < 600; i++) r.step(-15, 0, 1);
    expect(r.e.state).toBe('running');
    r.step(12, 0);
    expect(r.e.state).toBe('done');
  });
  it('only a long way off is it put away, with nothing lost', () => {
    const r = rig('edge');
    r.step(0, 0);
    r.step(-B.LEASH - 1, 0);
    expect(r.e.state).toBe('idle');
    expect(r.progression.state.points).toBe(0);
  });
  it('the dog barks as she goes by, now and then, and sooner for a fearless cat', () => {
    const shy = rig('dog', { extra: { dogAt: { x: 6, z: 8.5 } } });
    const bold = rig('dog', { breed: 'black', extra: { dogAt: { x: 6, z: 8.5 } } });
    for (const r of [shy, bold]) { r.step(0, 0); for (let i = 0; i < 40; i++) r.step(6, 0); }
    expect(shy.barks()).toBe(0); // 8.5 m off: not yet
    expect(bold.barks()).toBeGreaterThan(0);
    for (let i = 0; i < 40; i++) shy.step(6, 2);
    expect(shy.barks()).toBeGreaterThan(0);
    expect(shy.barks()).toBeLessThan(4);
    expect(shy.e.state).toBe('running');
  });
  it('the dark closes in round her as she goes, lighter for a brave cat, and is gone at the end', () => {
    const shy = rig('dark'), bold = rig('dark', { breed: 'mainecoon' });
    for (const r of [shy, bold]) { r.step(0, 0); r.step(9, 0); }
    expect(shy.e.dark.mesh.visible).toBe(true);
    expect(shy.e.dark.shade.value).toBeGreaterThan(bold.e.dark.shade.value);
    expect(shy.e.dark.shade.value).toBeLessThanOrEqual(B.DARK); // she can always see
    expect(B.DARK).toBeLessThan(0.9);
    shy.step(12, 0);
    expect(shy.e.dark.mesh.visible).toBe(false);
  });
  it('water: out to the floating thing, then home again with it', () => {
    const r = rig('water');
    r.step(0, 0);
    r.step(11.5, 0);
    expect(r.e.state).toBe('running');
    expect(r.e.stage()).toBe('back');
    expect(r.scene.getObjectByName('errand:mark:brave').visible).toBe(true);
    r.step(6, 0);
    expect(Math.hypot(r.e.goal.position.x - 6, r.e.goal.position.z)).toBeLessThan(0.7);
    r.step(0.4, 0);
    expect(r.e.state).toBe('done');
    expect(r.progression.state.points).toBe(15);
  });
  it('nothing here moves her or takes anything from her', () => {
    for (const look of ['dog', 'dark', 'water', 'edge']) {
      const r = rig(look, { extra: { dogAt: { x: 6, z: 0 } } });
      for (const [x, z] of [[0, 0], [6, 0.3], [12, 0], [3, 4]]) {
        r.step(x, z);
        expect([r.cat.position.x, r.cat.position.y, r.cat.position.z], look).toEqual([x, 0, z]);
      }
      r.e.dispose();
      expect(r.scene.children, look).toEqual([]);
    }
    const src = readSource('src/errands/brave.js');
    expect(src).not.toMatch(/cat\.(position|rotation)\.(set|copy|add|x\s*=|y\s*=|z\s*=)|perchY|setSwim|freeze/);
  });
  it('the far mark is a Pillar only while crossing out, with no Twinkle', () => {
    const r = rig('edge');
    r.step(0, 0);
    expect(r.e.state).toBe('running');
    expect(r.e.stage()).toBe('out');
    const cue = r.e.cue?.();
    expect(cue).toHaveProperty('to');
    expect(cue).not.toHaveProperty('take');
  });
  it('the way back keeps the paw mark only', () => {
    const r = rig('water');
    r.step(0, 0);
    r.step(11.5, 0);
    expect(r.e.stage()).toBe('back');
    const cue = r.e.cue?.();
    expect(cue).toHaveProperty('to');
    expect(cue).not.toHaveProperty('take');
  });
});

const LOOKS = { neighborhood: 'dog', seaside: 'water', docks: 'dark', woods: 'dark', river: 'water', pines: 'water', gorge: 'dark', farm: 'dog', fair: 'dark', house: 'dark', lighthouse: 'water', moon: 'edge', reef: 'dark', crystal: 'dark', jungle: 'water', snowville: 'edge' };

describe('where there is something to be brave about', () => {
  it('is exactly these places', () => {
    const has = JOB_PLACES.filter((p) => errandsFor(p).includes('brave'));
    expect(has.sort()).toEqual(Object.keys(LOOKS).sort());
    for (const p of has) expect(ERRAND_SPOTS[p].brave.look, p).toBe(LOOKS[p]);
  });
});

describeRows('the brave way of every place that has one', Object.keys(LOOKS), ({ it, beforeAll }, place) => {
  beforeAll(() => setCuesForced(false));
  /** @type {any} */ let area;
  /** @type {any} */ let walk;
  beforeAll(async () => {
    const pack = await AREA_LOADERS[place]();
    area = pack.world.build(new THREE.Scene(), { wind: null, gateEnds: [] });
    walk = flood(area);
  }, 120_000);
  const spot = ERRAND_SPOTS[place].brave;
  const along = () => Array.from({ length: 21 }, (_, i) => ({ x: spot.x + (spot.to.x - spot.x) * (i / 20), z: spot.z + (spot.to.z - spot.z) * (i / 20) }));

  it('a cat who cannot swim walks from the mark to the far mark', () => {
    expect(walk.reaches(spot.x, spot.z)).toBe(true);
    expect(walk.reaches(spot.to.x, spot.to.z)).toBe(true);
    expect(isWadeableAt(area, spot.to.x, spot.to.z)).toBe(true);
    expect(Math.hypot(spot.to.x - spot.x, spot.to.z - spot.z)).toBeGreaterThan(3);
  });
  it('is what it says', () => {
    if (LOOKS[place] === 'water') {
      // really in the water (the Jungle's river is its own bed), and shallow all the way
      if (place === 'jungle') expect(riverDist(spot.to.x, spot.to.z)).toBeLessThan(RIVER_W);
      else expect(waterClearance(area.waters, spot.to.x, spot.to.z)).toBeLessThan(0);
      for (const p of along()) expect(isWadeableAt(area, p.x, p.z), `deep at ${p.x}, ${p.z}`).toBe(true);
    }
    if (place === 'snowville') expect(Math.hypot(spot.to.x - POND.x, spot.to.z - POND.z)).toBeLessThan(POND.r); // out on the ice
    if (LOOKS[place] === 'dog') expect(spot.dogAt).toBeTruthy();
  });
  it('never crosses the yard dog\'s lawn, so the dog never chases her off it', () => {
    const yard = propsFor(place)?.dogYard;
    if (!yard) return;
    for (const p of along()) expect(Math.hypot(p.x - yard.x, p.z - yard.z), `at ${p.x}, ${p.z}`).toBeGreaterThan(yard.r + CAT_RADIUS + 0.5);
  });
});
