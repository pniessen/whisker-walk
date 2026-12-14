import { eachRow } from './helpers/eachrow.js';
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { COURSES } from '../src/trials/courses.js';
import { createHazards } from '../src/trials/hazards.js';
import { createTumble } from '../src/trials/tumble.js';
import { hazardPhase } from '../src/trials/core.js';

// The hazards and the tumble (plan Task 7): each hit rule only in its window and condition, every hazard keeps its tell and
// its hit under reduced motion, dispose removes every mesh, and the tumble ends grounded in time.
const specs = COURSES.flatMap((c) => c.hazards.map((h) => ({ course: c, spec: h })));
// A time when the hazard is in `phase` (searched on a fine grid over one period).
const timeIn = (spec, phase) => { for (let t = 0; t < spec.rhythm.period * 2; t += 0.05) if (hazardPhase(spec.rhythm, t) === phase) return t; throw new Error('no such phase'); };
const near = (spec) => ({ x: spec.at.x, y: spec.at.y, z: spec.at.z });
const far = { x: 500, y: 0, z: 500 };
const holdsFor = (spec) => spec.kind === 'washing' ? [{ id: spec.gap, s: 0.5 }, null, 'x'] : spec.kind === 'wave' ? [{ id: spec.gap, s: 0.6 }, null, 'x'] : spec.kind === 'wind' ? [null, spec.crossing, 'x'] : [null, null, 'x'];

describe('every hazard', () => {
  for (const rm of [false, true]) {
    it(`every hazard: hits only in its active window and under its condition (reduced motion ${rm})`, () => eachRow(specs, (r) => r.spec.id, ({ course, spec }) => {
      const scene = new THREE.Group();
      const hz = createHazards({ ...course, hazards: [spec] }, { scene, reducedMotion: rm });
      const [hop, crossing] = holdsFor(spec);
      const cat = spec.kind === 'washing' || spec.kind === 'wind' ? far : near(spec);
      const speed = 1;
      hz.update(timeIn(spec, 'idle'));
      expect(hz.hits(cat, hop, crossing, speed)).toBeNull();
      hz.update(timeIn(spec, 'tell'));
      expect(hz.phases()[spec.id]).toBe('tell'); // the warning is there, reduced motion or not
      expect(hz.hits(cat, hop, crossing, speed)).toBeNull();
      hz.update(timeIn(spec, 'active'));
      expect(hz.hits(cat, hop, crossing, speed)).toBe(spec.id);
      // not under another condition
      expect(hz.hits(far, null, null, 0)).toBeNull();
      hz.dispose();
    }));
  }
  it('every hazard: dispose removes every mesh it added', () => eachRow(specs, (r) => r.spec.id, ({ course, spec }) => {
    const scene = new THREE.Group();
    const hz = createHazards({ ...course, hazards: [spec] }, { scene });
    expect(scene.children.length).toBe(1);
    hz.dispose();
    expect(scene.children.length).toBe(0);
  }));
});

describe('the tumble', () => {
  for (const [rm, limit] of [[false, 1.2], [true, 0.6]]) {
    it(`ends grounded at the ground height below, within ${limit} s (reduced motion ${rm})`, () => {
      const cat = new THREE.Group();
      cat.position.set(3, 8, 4);
      const player = { perchY: 2 };
      const tumble = createTumble(cat, { y: () => 0 }, { reducedMotion: rm, player });
      tumble.start(cat.position);
      let t = 0;
      while (!tumble.update(1 / 60)) { t += 1 / 60; expect(t).toBeLessThan(limit + 0.1); }
      expect(cat.position.y).toBe(0);
      expect(cat.rotation.z).toBe(0);
      expect(player.perchY).toBe(0);
    });
  }
  it('does not roll with reduced motion', () => {
    const cat = new THREE.Group();
    cat.position.set(0, 5, 0);
    const tumble = createTumble(cat, { y: () => 0 }, { reducedMotion: true });
    tumble.start(cat.position);
    tumble.update(0.2);
    expect(cat.rotation.z).toBe(0);
  });
});
