// Place jobs, the Old House (area-jobs): on a job walk the world's old dog (a few points on the parlour rug, world/housealive.js) sits out, because the job's own old dog lies there;
// restoreErrand() puts him back (the job did not start, or ended early); the job's ending puts him back too. The house has no errand, so the dog is all there is to quiet.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { canvasStub } from './helpers/growriver.js';

vi.stubGlobal('document', canvasStub);

await (await import('../src/world/housestages.js')).loadHouseStages(); // the house's lazy stages
const A = await import('../src/world/housealive.js');
const { HOUSE_LAMPS } = await import('../src/world/houseplan.js');
const { build } = await import('../src/world/house.js');
const { createHouseLife } = await import('../src/world/houselife.js');

const day = { day: 1, lamp: 0, fire: 0.8 };
const near = { x: 7, y: 0, z: 8.2 }; // on the rug, where he opens an eye
const full = new Set(['ground', 'upstairs', 'attic']);
const shown = (c) => { const p = c.points.geometry.attributes.position.array; let n = 0; for (let i = 1; i < p.length; i += 3) if (p[i] > -100) n++; return n; };
const make = (jobFlags) => { const scene = new THREE.Scene(); const c = A.createHouseCreatures({ scene, lamps: HOUSE_LAMPS, rhythm: day, jobFlags }); c.update(1 / 30, near, full); return c; };

describe('the old dog on a job walk', () => {
  it('his points are hidden while jobFlags.dogAway is set, and shown again the frame it is cleared', () => {
    const flags = { dogAway: false };
    const c = make(flags);
    const withDog = shown(c);
    flags.dogAway = true;
    c.update(1 / 30, near, full);
    const without = shown(c);
    expect(withDog - without, 'the dog is a body, a head, a snout, two ears, a tail and a few Zs').toBeGreaterThanOrEqual(8);
    flags.dogAway = false;
    c.update(1 / 30, near, full);
    expect(shown(c)).toBe(withDog);
    c.dispose();
  });
  it('a walk with no job flags at all (the picture pages, the old tests) is exactly as before', () => {
    const c = make(undefined);
    const d = make({ dogAway: false });
    expect(shown(c)).toBe(shown(d));
    c.dispose(); d.dispose();
  });
});

describe('the House life on a job walk', () => {
  const life = (jobActive) => {
    const scene = new THREE.Scene();
    const record = build(scene);
    expect(record.jobFlags).toEqual({ dogAway: false });
    const l = record.life({ scene, jobActive, dusk: false });
    return { record, l };
  };
  it('a walk with no job: the dog is there, and there is no restoreErrand', () => {
    const { record, l } = life(false);
    expect(record.jobFlags.dogAway).toBe(false);
    expect(l.restoreErrand).toBeUndefined();
    l.dispose();
  });
  it('a job walk: the dog sits out, restoreErrand() brings him back (once, and twice is harmless), also for a job that ended mid-walk', () => {
    for (const opt of [undefined, { midWalk: true }]) {
      const { record, l } = life(true);
      expect(record.jobFlags.dogAway).toBe(true);
      expect(l.restoreErrand).toBeTypeOf('function');
      l.restoreErrand(opt);
      expect(record.jobFlags.dogAway).toBe(false);
      l.restoreErrand(opt);
      expect(record.jobFlags.dogAway).toBe(false);
      l.dispose();
    }
  });
  it('the next walk starts with the dog back, whatever the last one left', () => {
    const scene = new THREE.Scene();
    const record = build(scene);
    record.life({ scene, jobActive: true }).dispose();
    expect(record.jobFlags.dogAway).toBe(true); // (a job walk's life leaves it set; a new walk builds a new area, so a fresh flag)
    const next = build(new THREE.Scene());
    expect(next.jobFlags.dogAway).toBe(false);
    const l2 = createHouseLife(new THREE.Scene(), next.house, { colliders: next.colliders, jobFlags: next.jobFlags, jobActive: false });
    expect(next.jobFlags.dogAway).toBe(false);
    l2.dispose();
  });
});
