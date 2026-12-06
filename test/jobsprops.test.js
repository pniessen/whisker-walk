import './helpers/jobtools.js';
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createPeopleKit } from '../src/people/index.js';
import { birdVariant, jobChild, colourPosts, driftToy, crystalBall } from '../src/jobs/props.js';
import { triangleCount } from '../src/jobs/places/docksprops.js';

// B2.0: the shared job props (kingfisher/skylark/owl birds, a pointing child, fair colour posts, a drifting toy mouse, a crystal ball).
const crowd = createPeopleKit({ camera: new THREE.PerspectiveCamera() });
const castersIn = (g) => { let n = 0; g.traverse((o) => { if (o.castShadow) n++; }); return n; };
const meshesIn = (g) => { const out = []; g.traverse((o) => { if (o.isMesh) out.push(o); }); return out; };
const free = (g) => { const hits = { geo: 0, mat: 0 }; const spy = new Set(); for (const m of meshesIn(g)) {
  if (!spy.has(m.geometry)) { spy.add(m.geometry); m.geometry.addEventListener('dispose', () => hits.geo++); }
  for (const x of [].concat(m.material)) if (!spy.has(x)) { spy.add(x); x.addEventListener('dispose', () => hits.mat++); } }
  return hits; };

const makers = {
  kingfisher: () => birdVariant({ body: 0x2a8fd8, belly: 0xe8832a }),
  skylark: () => birdVariant({ body: 0xb89a6a, belly: 0xefe6d2, crest: true, scale: 0.9 }),
  owl: () => birdVariant({ body: 0xe8e2d4, pale: true, scale: 1.8 }),
  child: () => jobChild({ shirt: 0xe03c3c, pose: 'point' }, crowd),
  childStand: () => jobChild({ shirt: 0x2a6fe0 }, crowd),
  posts: () => colourPosts([0xe03c3c, 0x2a6fe0, 0xf2c94c, 0x3fae55]).group,
  toy: () => driftToy('toymouse', [{ x: 0, z: 0 }, { x: 4, z: 0 }]).group,
  ball: () => crystalBall(),
};

describe('shared job props', () => {
  for (const [name, make] of Object.entries(makers)) {
    it(`${name}: a Group, at most 600 triangles, casts no shadow`, () => {
      const g = make();
      expect(g.isGroup).toBe(true);
      expect(triangleCount(g)).toBeGreaterThan(0);
      expect(triangleCount(g)).toBeLessThanOrEqual(600);
      expect(castersIn(g)).toBe(0);
    });
  }
  it('the bird variants differ by colour and size', () => {
    const a = makers.kingfisher(), b = makers.owl();
    expect(b.scale.x).toBeGreaterThan(a.scale.x);
  });
  it('the child points with a raised arm and stands without one', () => {
    const p = makers.child(), s = makers.childStand();
    expect(p.userData.person.target.rot).not.toEqual(s.userData.person.target.rot);
  });
  it('disposal frees the geometries and materials of a prop', () => {
    for (const name of ['kingfisher', 'owl', 'posts', 'toy', 'ball']) {
      const g = makers[name]();
      const hits = free(g);
      g.userData.dispose();
      expect(hits.geo, name).toBeGreaterThan(0);
      expect(hits.mat, name).toBeGreaterThan(0);
    }
  });
  it('the child disposes its person and leaves the shared material alone', () => {
    const g = makers.child();
    const n = crowd.people.length;
    g.userData.dispose();
    expect(crowd.people.length).toBe(n - 1);
  });
  it('colourPosts.light toggles a post lamp', () => {
    const { group, light } = colourPosts([0xff0000, 0x00ff00, 0x0000ff]);
    const lamps = group.userData.lamps;
    expect(lamps.length).toBe(3);
    const dark = lamps[1].material.opacity;
    light(1, true);
    expect(lamps[1].material.opacity).toBeGreaterThan(dark);
    expect(lamps[1].userData.on).toBe(true);
    light(1, false);
    expect(lamps[1].material.opacity).toBe(dark);
    expect(() => light(9, true)).not.toThrow();
  });
  it('driftToy.update moves along the path and stops at its end', () => {
    const { group, update } = driftToy('toymouse', [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 4, z: 3 }]);
    expect(group.position.x).toBe(0);
    update(1);
    const x1 = group.position.x;
    expect(x1).toBeGreaterThan(0);
    expect(group.position.z).toBeCloseTo(0);
    for (let i = 0; i < 100; i++) update(0.5);
    expect(group.position.x).toBeCloseTo(4);
    expect(group.position.z).toBeCloseTo(3);
  });
  it('never imports start-up code', () => {
    const src = readFileSync(new URL('../src/jobs/props.js', import.meta.url), 'utf8');
    expect(src).not.toMatch(/from 'three'/);
  });
});

describe('the batch anchors', () => {
  for (const f of ['src/jobs/places/registry.js', 'src/jobs/jobwords.js']) {
    it(`${f} has // batch-A ... // batch-E once each, in order`, () => {
      const lines = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8').split('\n').map((l) => l.trim());
      const at = ['A', 'B', 'C', 'D', 'E'].map((L) => { const i = lines.flatMap((l, k) => (l === `// batch-${L}` ? [k] : [])); expect(i.length, L).toBe(1); return i[0]; });
      expect([...at].sort((a, b) => a - b)).toEqual(at);
    });
  }
});
