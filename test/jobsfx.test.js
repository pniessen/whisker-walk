import './helpers/jobtools.js';
// The shared sight cues (src/jobs/fx.js): a shaft of light and rings from a calling actor. Build and dispose cleanly, cast nothing, hold still when reduced.
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { makeDom, makeRig } from './helpers/joblive.js';

const { startJob, registerEnding } = await import('../src/jobs/live.js');
const { hasStepFx } = await import('../src/jobs/kindslive.js');
const { buildShaft, buildRings, SHAFT } = await import('../src/jobs/fx.js');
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
