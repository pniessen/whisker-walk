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

describe('the old dog on a job walk (driven, never hidden)', () => {
  const head = (c) => { const p = c.points.geometry.attributes.position.array; for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i] - 11.12) < 0.01 && Math.abs(p[i + 2] - 8.15) < 0.01) return p[i + 1]; return NaN; }; // his head point (10.6 + 0.52, 8.2 - 0.05)
  it('his points are the same, and his head and eye follow jobFlags.dog.look: asleep at 0, lifted and open at 1', () => {
    const flags = { dog: { on: false, look: 0 } };
    const c = make(flags);
    const n = shown(c), h0 = head(c);
    flags.dog.on = true; flags.dog.look = 1;
    c.update(1 / 30, near, full);
    expect(shown(c), 'the same points, and the eye\'s white now showing').toBe(n + 1);
    expect(head(c)).toBeGreaterThan(h0 + 0.1);
    flags.dog.look = 0;
    c.update(1 / 30, near, full);
    expect(head(c)).toBeCloseTo(h0, 2);
    c.dispose();
  });
  it('a walk with no job flags at all (the picture pages, the old tests) is exactly as before', () => {
    const c = make(undefined);
    const d = make({ dog: { on: false, look: 0 } });
    expect(shown(c)).toBe(shown(d));
    expect(head(c)).toBeCloseTo(head(d), 5);
    c.dispose(); d.dispose();
  });
});

describe('the House life on a job walk', () => {
  const life = (jobActive) => {
    const scene = new THREE.Scene();
    const record = build(scene);
    expect(record.jobFlags).toEqual({ dog: { on: false, look: 0 } });
    const l = record.life({ scene, jobActive, dusk: false });
    return { record, l };
  };
  it('a walk with no job: the dog is there, and there is no restoreErrand', () => {
    const { record, l } = life(false);
    expect(record.jobFlags.dog.on).toBe(false);
    expect(l.restoreErrand).toBeUndefined();
    l.dispose();
  });
  it('a job walk: restoreErrand() lets go of the dog (once, and twice is harmless), also for a job that ended mid-walk', () => {
    for (const opt of [undefined, { midWalk: true }]) {
      const { record, l } = life(true);
      expect(l.restoreErrand).toBeTypeOf('function');
      record.jobFlags.dog.on = true; record.jobFlags.dog.look = 1; // the job is driving him
      l.restoreErrand(opt);
      expect(record.jobFlags.dog).toEqual({ on: false, look: 0 });
      l.restoreErrand(opt);
      expect(record.jobFlags.dog.on).toBe(false);
      l.dispose();
    }
  });
  it('the next walk starts with the dog back, whatever the last one left', () => {
    const scene = new THREE.Scene();
    const record = build(scene);
    record.jobFlags.dog.on = true;
    record.life({ scene, jobActive: true }).dispose();
    expect(record.jobFlags.dog.on, 'a new life starts him free').toBe(false);
    const next = build(new THREE.Scene());
    expect(next.jobFlags.dog.on).toBe(false);
    const l2 = createHouseLife(new THREE.Scene(), next.house, { colliders: next.colliders, jobFlags: next.jobFlags, jobActive: false });
    expect(next.jobFlags.dog.on).toBe(false);
    l2.dispose();
  });
});
