// Sniff out (job sets B3.4; spec 4.4): the scent mark, the trail that shows near her (further for a keen nose), the hidden thing, walking off, the pay;
// and in every place, that a trail can be laid to somewhere she can walk to.
import { eachRow } from './helpers/eachrow.js';
import { describe, it, expect, beforeEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 10 });

const { createSniffErrand, sniffTargets, trailFor, REVEAL, KEEN_REVEAL, REACH_R, MIN_TRAIL, PRINT_GAP, LEASH } = await import('../src/errands/sniff.js');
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

const AREA = { bounds: { minX: -40, maxX: 40, minZ: -40, maxZ: 40 }, colliders: [], waters: [], collectibles: [{ x: 30, z: 0 }, { x: 0, z: 30 }, { x: 4, z: 0 }, { x: 20, z: 20, y: 2 }], pois: [] };
const SPOT = { x: 0, z: 0, look: 'scent' };

function rig({ breed = 'black', seed = 3, ...extra } = {}) {
  const scene = new THREE.Scene();
  const progression = createProgression(memStorage());
  const log = createDiscoveryLog(progression);
  const cat = new THREE.Object3D();
  cat.position.set(-20, 0, 0);
  const e = createSniffErrand({ scene, spot: SPOT, ground: FLAT_GROUND, area: AREA, cat, log, breed, seed, ...extra });
  const step = (x, z, dt = 0.1) => { cat.position.set(x, 0, z); e.update(dt); };
  return { scene, progression, e, cat, step };
}

describe('the trail', () => {
  it('ends at one of the finds on the ground, far enough to follow', () => {
    expect(sniffTargets(SPOT, AREA)).toEqual([{ x: 30, z: 0 }, { x: 0, z: 30 }]); // not the near one, nor the one up high
    expect(MIN_TRAIL).toBeGreaterThan(4);
  });
  it('is laid from the mark; only the prints near her show', () => {
    const r = rig();
    expect(r.scene.getObjectByName('errand:mark:sniff')).toBeTruthy();
    expect(r.scene.getObjectByName('errand:print')).toBeFalsy();
    r.step(0, 0);
    expect(r.e.state).toBe('running');
    expect(r.e.reveal).toBe(REVEAL);
    const prints = r.e.trail();
    expect(prints.length).toBeGreaterThan(MIN_TRAIL / PRINT_GAP - 2);
    for (const p of prints) expect(p.mesh.visible).toBe(Math.hypot(p.x, p.z) <= REVEAL);
    const t = r.e.target();
    expect(Math.hypot(prints.at(-1).x - t.x, prints.at(-1).z - t.z)).toBeLessThanOrEqual(PRINT_GAP + 0.01);
  });
  it('a keen nose smells it from further off', () => {
    const r = rig({ breed: 'tabby' });
    r.step(0, 0);
    expect(r.e.reveal).toBe(KEEN_REVEAL);
    expect(r.e.trail().filter((p) => p.mesh.visible).length).toBeGreaterThan(REVEAL / PRINT_GAP + 2);
  });
  it('the thing shows when she is near; reaching it ends it for 15 paws, and the next trail goes somewhere else', () => {
    const r = rig();
    r.step(0, 0);
    const t = { ...r.e.target() };
    const thing = r.scene.getObjectByName('errand:hidden');
    expect(thing.visible).toBe(false);
    r.step(t.x - 2.5 * Math.sign(t.x), t.z - 2.5 * Math.sign(t.z));
    expect(thing.visible).toBe(true);
    r.step(t.x - (REACH_R - 0.2) * Math.sign(t.x), t.z - (REACH_R - 0.2) * Math.sign(t.z));
    expect(r.e.state).toBe('done');
    expect(r.progression.state.points).toBe(15);
    r.step(-20, -20, REST_S + 0.1);
    expect(r.e.state).toBe('idle');
    expect(r.scene.getObjectByName('errand:hidden')).toBeFalsy();
    r.step(-20, -20);
    r.step(0, 0);
    expect(r.e.target()).not.toEqual(t);
  });
  it('walking off ends it with nothing lost', () => {
    const r = rig();
    r.step(0, 0);
    const t = r.e.target();
    r.step(t.x ? -LEASH - 5 : 0, t.x ? 0 : -LEASH - 5);
    expect(r.e.state).toBe('idle');
    expect(r.scene.getObjectByName('errand:print')).toBeFalsy();
    expect(r.progression.state.points).toBe(0);
  });
  it('with nowhere to lead, it does not start', () => {
    const r = rig({ area: { ...AREA, collectibles: [] } });
    r.step(0, 0);
    expect(r.e.state).toBe('idle');
  });
});

describe('the trails of every sniff place', () => {
  const PLACES = JOB_PLACES.filter((p) => errandsFor(p).includes('sniff'));
  it('lead somewhere she can walk to, round the walls and the water', () => eachRow(PLACES, String, async (place) => {
    const pack = await AREA_LOADERS[place]();
    const area = pack.world.build(new THREE.Scene(), { wind: null, gateEnds: [] });
    const walk = flood(area);
    const spot = ERRAND_SPOTS[place].sniff;
    const targets = sniffTargets(spot, area);
    expect(targets.length).toBeGreaterThan(0);
    for (const t of targets) {
      const at = `to (${t.x}, ${t.z})`;
      expect(walk.reaches(t.x, t.z, REACH_R), at).toBe(true);
      const prints = trailFor(spot, t, area, groundOf(area));
      expect(prints.length, at).toBeGreaterThan(8);
      const open = prints.filter((p) => isWadeableAt(area, p.x, p.z)).length;
      expect(open / prints.length, `${at}: prints in walls`).toBeGreaterThan(0.9);
    }
  }), 600_000);
});
