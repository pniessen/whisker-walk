// The Gorge's three troubles (job sets): each can be noticed on a walk, and each has its own creature in the world. gorge-echo waits beside the spawn, so it is noticed only
// when she walks right up to the ginger cat: before, it began on the first frame and the other two could not be noticed until it was done.
import './helpers/jobtools.js';
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const { RECIPES } = await import('../src/jobs/places/gorge.js');
const G = await import('../src/jobs/places/gorgedata.js');
const { createJobSet, troubleAnchor } = await import('../src/jobs/notice.js');

const [ECHO, GLITTER, TOY] = RECIPES;
const rig = () => {
  const scene = new THREE.Scene(), session = {}, started = [], notes = [];
  const set = createJobSet({ session, scene, audio: null, note: (_k, err) => notes.push(err) }, RECIPES, (r) => {
    started.push(r.id);
    return { active: true, done: false, over: false, recipe: r, update() {}, afterCamera() {}, ask() {}, snapshot: () => null, dispose() {} };
  });
  // she walks in straight legs, 0.2 m a frame
  const at = { x: G.SPAWN.x, z: G.SPAWN.z };
  const walk = (to) => {
    const from = { ...at }, n = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.2));
    for (let i = 0; i <= n; i++) {
      at.x = from.x + ((to.x - from.x) * i) / n; at.z = from.z + ((to.z - from.z) * i) / n;
      set.update(0.1, i / 10, at, null);
    }
  };
  const stop = () => { for (let i = 0; i < 15; i++) set.update(0.1, 20 + i / 10, at, null); }; // (she stands where she is)
  return { scene, set, started, notes, walk, stop, at };
};

describe('the Gorge troubles', () => {
  it('standing at the spawn starts nothing', () => {
    const { walk, started } = rig();
    walk(G.SPAWN);
    expect(started).toEqual([]);
  });
  it('the glitter is noticed on the way east from the spawn, past the ginger cat', () => {
    const { walk, started } = rig();
    walk({ x: -18, z: G.SPAWN.z });
    walk({ x: -6.6, z: -11 });
    expect(started).toEqual([GLITTER.id]);
  });
  it('the toy is noticed up the stream, and the echo by walking up to the ginger cat', () => {
    const a = rig();
    a.walk({ x: -18, z: -9 });
    a.walk({ x: -11, z: -38 });
    expect(a.started).toEqual([TOY.id]);
    const b = rig();
    b.walk(troubleAnchor(ECHO));
    expect(b.started, 'not as she walks into it').toEqual([]);
    b.stop();
    expect(b.started).toEqual([ECHO.id]);
  });
  it('each waits with its own thing in the world, beside the little creature every trouble has', () => {
    const { scene, notes, walk } = rig();
    walk(G.SPAWN);
    expect(notes).toEqual([]);
    const names = scene.children.map((o) => o.name);
    expect(names).toContain('cat-actor');
    expect(names).toContain('gorge-crystal');
    expect(names).toContain('gorge-toy');
    expect(names.filter((n) => n.startsWith('critter-'))).toHaveLength(3);
    const spot = (name) => scene.children.find((o) => o.name === name).position;
    for (const [name, r] of [['cat-actor', ECHO], ['gorge-crystal', GLITTER], ['gorge-toy', TOY]]) {
      expect(spot(name).x).toBeCloseTo(troubleAnchor(r).x);
      expect(spot(name).z).toBeCloseTo(troubleAnchor(r).z);
    }
  });
  it('they are gone once a job begins', () => {
    const { scene, walk, stop } = rig();
    walk(troubleAnchor(ECHO));
    stop();
    expect(scene.children.map((o) => o.name).filter((n) => n.startsWith('critter-') || ['cat-actor', 'gorge-crystal', 'gorge-toy'].includes(n))).toEqual([]);
  });
});
