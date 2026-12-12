import './helpers/jobtools.js';
// The shared sight cues (src/jobs/fx.js): a shaft of light and rings from a calling actor. Build and dispose cleanly, cast nothing, hold still when reduced.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { makeDom, makeRig } from './helpers/joblive.js';

const { startJob, registerEnding } = await import('../src/jobs/live.js');
const { hasStepFx } = await import('../src/jobs/kindslive.js');
const { buildShaft, buildRings, SHAFT, SHAFT_FADE, shaftFade } = await import('../src/jobs/fx.js');
const { TEST_RECIPES } = await import('../src/jobs/testrecipes.js');

let dom, scene;
beforeEach(() => { dom = makeDom(); scene = new THREE.Scene(); registerEnding('test-ending', () => ({ update: () => false, dispose() {} })); });
afterEach(() => dom.restore());
const casters = (root) => { let n = 0; root.traverse((o) => { if (o.isMesh && o.castShadow) n++; }); return n; };
const geoms = () => { const g = new Set(); scene.traverse((o) => { if (o.geometry) g.add(o.geometry); }); return g.size; };

describe('shaft', () => {
  it('is registered, tall enough to be seen from 50 m, soft, casts nothing, sways, and frees what it made', () => {
    expect(hasStepFx('shaft')).toBe(true);
    expect(hasStepFx('callring')).toBe(true);
    expect(SHAFT.height).toBeGreaterThanOrEqual(18);
    const s = buildShaft({ x: 3, y: 1, z: 4 });
    scene.add(s.group);
    expect(s.group.position.toArray()).toEqual([3, 1, 4]);
    expect(casters(s.group)).toBe(0);
    s.group.traverse((o) => { if (o.isMesh) { expect(o.material.transparent).toBe(true); expect(o.material.depthWrite).toBe(false); expect(o.material.opacity).toBeLessThanOrEqual(0.7); } }); // see-through: never solid
    s.update(1.3);
    expect(s.group.rotation.z).not.toBe(0);
    s.dispose();
    expect(scene.children).toHaveLength(0);
    expect(s.group.parent).toBe(null);
  });
  // The owner, 2026-11-29: the column was too strong, a wall of light beside the cat. It is faint, and fades further as the cat walks up.
  it('is faint, fades as the cat comes near, and is back to its full (faint) strength from far off, reduced motion too', () => {
    for (const reduced of [false, true]) {
      const s = buildShaft({ x: 0, z: 0 }, { reduced });
      const op = () => s.group.children.map((m) => m.material.opacity);
      s.update(1, { x: 40, z: 0 });
      const far = op();
      for (const o of far) expect(o).toBeLessThanOrEqual(0.25);
      s.update(1, { x: 2, z: 0 });
      const near = op();
      for (let i = 0; i < far.length; i++) { expect(near[i]).toBeLessThan(far[i] * 0.4); expect(near[i]).toBeGreaterThan(0); }
      s.update(1, { x: 0, z: 30 });
      expect(op()).toEqual(far);
      s.dispose();
    }
    expect(shaftFade(Infinity)).toBe(1);
    expect(shaftFade(SHAFT_FADE.far)).toBe(1);
    expect(shaftFade(0)).toBe(SHAFT_FADE.nearLeft);
  });
  it('does not sway under reduced motion', () => {
    const s = buildShaft({ x: 0, z: 0 }, { reduced: true });
    s.update(1.3); s.update(2.9);
    expect(s.group.rotation.z).toBe(0);
    expect(s.group.rotation.x).toBe(0);
    s.dispose();
  });
});

describe('rings', () => {
  it('spread and fade from the actor, then go; they free everything', () => {
    const pos = { x: 1, y: 2, z: 3 };
    const r = buildRings(scene, () => pos);
    const before = geoms();
    r.update(0.1);
    const shown = scene.children.filter((o) => o.visible);
    expect(shown).toHaveLength(1);
    expect(shown[0].position.toArray()).toEqual([1, 2.5, 3]);
    const small = shown[0].scale.x;
    r.update(0.5);
    expect(shown[0].scale.x).toBeGreaterThan(small);
    r.update(2);
    expect(scene.children.filter((o) => o.visible).length).toBeLessThanOrEqual(1); // the next one has just begun
    expect(casters(scene)).toBe(0);
    r.dispose();
    expect(scene.children).toHaveLength(0);
    expect(before).toBeGreaterThan(0);
  });
  it('are still under reduced motion: one ring half spread, never growing', () => {
    const r = buildRings(scene, () => ({ x: 0, z: 0 }), { reduced: true });
    r.update(0.1);
    const ring = scene.children.find((o) => o.visible);
    const size = ring.scale.x;
    r.update(0.2);
    expect(ring.scale.x).toBe(size);
    r.dispose();
  });
  it('callring follows the named actor through a real job step and leaves nothing behind', () => {
    const rec = JSON.parse(JSON.stringify(TEST_RECIPES.follow));
    rec.steps[1].fx = ['callring', 'shaft'];
    rec.steps[1].beacon.actor = { who: 'pup', act: 'look' };
    const r = makeRig(startJob, { dom, recipe: rec, scene });
    r.frames(2);
    r.job.credit({ job: rec.id, step: 0 }); r.frames(5);
    expect(scene.children.some((o) => o.name === 'job-shaft')).toBe(true);
    expect(scene.children.some((o) => o.isMesh && o.material?.transparent && o.visible)).toBe(true);
    expect(r.note.mock.calls).toEqual([]);
    r.job.dispose();
    expect(scene.children).toHaveLength(0);
  });
});

describe('stairglow and lightpool', () => {
  it('light a list of points one after another, still when reduced, and free everything', async () => {
    const { buildStairs, buildPool, STAIR } = await import('../src/jobs/fx.js');
    expect(hasStepFx('stairglow')).toBe(true);
    expect(hasStepFx('lightpool')).toBe(true);
    const pts = [{ x: 0, y: 1, z: 0 }, { x: 0, y: 2, z: 0 }, { x: 1, y: 3, z: 0 }];
    const s = buildStairs(pts);
    scene.add(s.group);
    const op = () => s.group.children.map((c) => c.material.opacity);
    s.update(0.5 * STAIR.gap); // the first is lit, the others not yet
    const a = op();
    expect(a[0]).toBeGreaterThan(a[1]);
    s.update(STAIR.gap + 0.5 * STAIR.lit * 0.5);
    const b = op();
    expect(b[1]).toBeGreaterThan(a[1]);
    expect(casters(s.group)).toBe(0);
    s.dispose();
    expect(scene.children).toHaveLength(0);
    const still = buildStairs(pts, { reduced: true });
    still.update(0.3); const x = still.group.children.map((c) => c.material.opacity); still.update(1.7);
    expect(still.group.children.map((c) => c.material.opacity)).toEqual(x);
    still.dispose();
    const pool = buildPool({ x: 1, z: 2 });
    scene.add(pool.mesh);
    pool.update(1);
    expect(pool.mesh.material.opacity).toBeGreaterThan(0.2);
    pool.dispose();
    expect(scene.children).toHaveLength(0);
  });
});

describe('clearzone', () => {
  it('eases strays out of the step\'s spots, stops them wandering back, and leaves far ones alone', async () => {
    const { pushStrays, clearSpots, CLEAR } = await import('../src/jobs/fx.js');
    expect(hasStepFx('clearzone')).toBe(true);
    const spots = clearSpots({ where: { x: 0, z: 0, r: 2 }, beacon: { at: { x: 1, z: 1 }, shaft: [{ x: 20, z: 0 }] } });
    expect(spots).toHaveLength(3);
    const near = { group: new THREE.Group(), target: { x: 0, z: 0 }, state: 'wander' };
    near.group.position.set(2, 0, 0);
    const far = { group: new THREE.Group(), target: { x: 5, z: 5 }, state: 'wander' };
    far.group.position.set(-30, 0, 0);
    for (let i = 0; i < 100; i++) pushStrays([near, far], spots.slice(0, 2), 0.1);
    expect(Math.hypot(near.group.position.x, near.group.position.z)).toBeGreaterThanOrEqual(CLEAR.radius - 0.5);
    expect(near.state).toBe('idle');
    expect(near.target).toBe(null);
    expect(far.group.position.x).toBe(-30);
    expect(far.state).toBe('wander');
    pushStrays(undefined, spots, 0.1); // no strays: nothing happens
  });
});

describe('a slender beam (grad, goneNear, distBoost)', () => {
  it('is gone close to its target, full far off, brighter the farther off, and brighter at the foot than the top', () => {
    const s = buildShaft({ x: 0, z: 0 }, { scale: 1.4, grad: 6, goneNear: 15, distBoost: 1.5, reduced: true });
    const op = () => s.group.children.map((m) => m.material.opacity);
    s.update(0, { x: 10, z: 0 }); expect(s.group.children.every((m) => m.visible === false)).toBe(true);
    s.update(0, { x: 40, z: 0 }); const mid = op(); expect(s.group.children.every((m) => m.visible)).toBe(true);
    s.update(0, { x: 120, z: 0 }); const far = op();
    expect(far[0]).toBeGreaterThan(mid[0]);
    expect(far[0]).toBeGreaterThan(far[5]); // the lowest band over the highest
    expect(s.group.children.length).toBe(7); // six bands and the core
    s.dispose();
  });
  it('without the options it is the old single column', () => {
    const s = buildShaft({ x: 0, z: 0 });
    expect(s.group.children.length).toBe(2);
    s.dispose();
  });
});
