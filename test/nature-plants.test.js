// The nature kit's plants (src/world/natureplant*.js): same seed same result, triangle and draw caps per tier, LITE draws nothing, reduced motion holds still,
// dispose frees everything, and update allocates nothing.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import * as K from '../src/world/natureplant.js';
import { readSource } from './helpers/readsrc.js';

const spots = Array.from({ length: 24 }, (_, i) => ({ x: (i % 6) * 1.3 - 3, z: Math.floor(i / 6) * 1.3 - 2, scale: 0.9 + (i % 3) * 0.1 }));
const BUILDERS = /** @type {[string, (o: any) => any, number][]} */ ([
  ['grass clump', K.makeGrassClump, 180],
  ['tulips', (o) => K.makeFlowers({ ...o, head: 'tulip' }), 45],
  ['daisies', (o) => K.makeFlowers({ ...o, head: 'daisy' }), 230],
  ['bells', (o) => K.makeFlowers({ ...o, head: 'bell' }), 220],
  ['spikes', (o) => K.makeFlowers({ ...o, head: 'spike' }), 275],
  ['reeds', K.makeReeds, 320],
  ['fern', K.makeFern, 220],
  ['shrub', K.makeShrub, 290],
  ['broadleaf crown', (o) => K.makeTreeCrown({ ...o, kind: 'broadleaf' }), 840],
  ['poplar crown', (o) => K.makeTreeCrown({ ...o, kind: 'poplar' }), 230],
  ['conifer crown', (o) => K.makeTreeCrown({ ...o, kind: 'conifer' }), 275],
  ['willow crown', (o) => K.makeTreeCrown({ ...o, kind: 'willow' }), 560],
]);
/** @param {THREE.Object3D} root */
const meshes = (root) => { /** @type {THREE.InstancedMesh[]} */ const out = []; root.traverse((o) => { if (/** @type {any} */ (o).isMesh) out.push(/** @type {THREE.InstancedMesh} */ (o)); }); return out; };
const trisEach = (/** @type {THREE.InstancedMesh} */ m) => m.geometry.attributes.position.count / 3;
const fingerprint = (/** @type {any} */ r) => { const m = meshes(r.object)[0]; return [Array.from(m.geometry.attributes.position.array).join(), Array.from(m.instanceMatrix.array.slice(0, m.count * 16)).join(), Array.from((m.instanceColor?.array ?? []).slice(0, m.count * 3)).join()].join('|'); };

describe.each(BUILDERS)('nature kit: %s', (_name, make, cap) => {
  const opts = (/** @type {object} */ o = {}) => ({ placements: spots, seed: 4, colours: [0xc0392b, 0xe8c33a], tier: 'high', ...o });
  it('is one draw call with a triangle count under its cap, and LOW is smaller', () => {
    const hi = make(opts()), lo = make(opts({ tier: 'low' }));
    const mh = meshes(hi.object), ml = meshes(lo.object);
    expect(mh).toHaveLength(1);
    expect(mh[0].count).toBe(spots.length);
    expect(trisEach(mh[0])).toBeLessThanOrEqual(cap);
    expect(ml).toHaveLength(1);
    expect(ml[0].count).toBeLessThan(mh[0].count);
    expect(ml[0].count).toBeGreaterThan(0);
    expect(trisEach(ml[0])).toBeLessThanOrEqual(trisEach(mh[0]));
    hi.dispose(); lo.dispose();
  });
  it('gives the same result for the same seed, and a different one for another', () => {
    const a = make(opts()), b = make(opts()), c = make(opts({ seed: 99 }));
    expect(fingerprint(a)).toBe(fingerprint(b));
    expect(fingerprint(c)).not.toBe(fingerprint(a));
    for (const r of [a, b, c]) r.dispose();
  });
  it('draws nothing on LITE', () => {
    const r = make(opts({ tier: { rung: 5 } }));
    expect(meshes(r.object)).toHaveLength(0);
    expect(() => { r.update(1, { x: 0, z: 0 }); r.dispose(); r.dispose(); }).not.toThrow();
  });
  it('holds one still frame under reduced motion', () => {
    const r = make(opts({ reducedMotion: true })), u = /** @type {any} */ (meshes(r.object)[0].material).userData.plantUniforms;
    r.update(1, { x: 0, z: 0 });
    const before = [u.uTime.value, u.uCat.value.z];
    r.update(40, { x: 1, z: 1 });
    expect([u.uTime.value, u.uCat.value.z]).toEqual(before);
    expect(u.uCat.value.z).toBe(0);
    r.dispose();
  });
  it('moves with the clock, and the cat\'s push reaches only the soft plants', () => {
    const r = make(opts()), u = /** @type {any} */ (meshes(r.object)[0].material).userData.plantUniforms;
    r.update(1, { x: 0, z: 0 });
    r.update(2.5, { x: 0, z: 0 });
    expect(u.uTime.value).toBe(2.5);
    expect(u.uCat.value.z > 0).toBe(u.uPush.value > 0);
    r.dispose();
  });
  it('frees its geometry and material on dispose, twice over', () => {
    const r = make(opts()), m = meshes(r.object)[0];
    let freed = 0;
    m.geometry.addEventListener('dispose', () => freed++);
    /** @type {THREE.Material} */ (m.material).addEventListener('dispose', () => freed++);
    r.dispose(); r.dispose();
    expect(freed).toBeGreaterThanOrEqual(2);
    expect(r.object.children).toHaveLength(0);
  });
  it('allocates nothing in update', () => {
    const r = make(opts({ near: 6 })), cat = { x: 0, z: 0 };
    for (let i = 0; i < 50; i++) { cat.x += 0.05; r.update(i * 0.016, cat); } // warm up (the first calls build the near ring)
    const before = process.memoryUsage().heapUsed;
    for (let i = 50; i < 20050; i++) { cat.x += 0.0001; r.update(i * 0.016, cat); }
    expect(process.memoryUsage().heapUsed - before).toBeLessThan(3_000_000); // a new object every frame would be megabytes more than this
    r.dispose();
  });
});

describe('nature kit: plants, together', () => {
  it('draws only the placements near the cat when `near` is given, and none of the far ones', () => {
    const wide = Array.from({ length: 400 }, (_, i) => ({ x: (i % 20) * 3, z: Math.floor(i / 20) * 3 }));
    const r = K.makeFlowers({ placements: wide, head: 'daisy', seed: 1, near: 10 });
    r.update(0, { x: 0, z: 0 });
    const m = meshes(r.object)[0];
    expect(m.count).toBeGreaterThan(5);
    expect(m.count).toBeLessThan(60);
    for (let i = 0; i < m.count; i++) expect(Math.hypot(m.instanceMatrix.array[i * 16 + 12], m.instanceMatrix.array[i * 16 + 14])).toBeLessThanOrEqual(10.001);
    r.update(1, { x: 57, z: 57 });
    const x0 = m.instanceMatrix.array[12];
    expect(Math.hypot(x0 - 57, m.instanceMatrix.array[14] - 57)).toBeLessThanOrEqual(10.001);
    r.dispose();
  });
  it('keeps the trunk rigid: a tree crown\'s lowest vertices carry no bend', () => {
    const r = K.makeTreeCrown({ placements: [{ x: 0, z: 0 }], seed: 2 });
    const g = meshes(r.object)[0].geometry, p = g.attributes.position, b = g.attributes.aBend;
    let rigid = 0;
    for (let i = 0; i < p.count; i++) { if (p.getY(i) < 1.2) { expect(b.getX(i)).toBe(0); rigid++; } }
    expect(rigid).toBeGreaterThan(20);
    r.dispose();
  });
  it('has an update that makes no object, array or closure', () => {
    const src = readSource('src/world/natureplantbase.js'), body = src.slice(src.indexOf('function update('), src.indexOf('function dispose('));
    expect(body.length).toBeGreaterThan(300);
    expect(body).not.toMatch(/\bnew\b|=>|\[\.\.\.|\.map\(|\.filter\(|\.slice\(|\.subarray\(|`/);
  });
  it('uses the lawn\'s wind direction, no Math.random and no clock of its own', () => {
    const base = readSource('src/world/natureplantbase.js');
    expect(base).toMatch(/WIND_DIR/);
    for (const f of ['natureplant', 'natureplantbase', 'natureplantgeo', 'natureplantflora', 'natureplantwoody']) {
      const src = readSource(`src/world/${f}.js`);
      expect(src, f).not.toMatch(/Math\.random|performance\.now|Date\.now/);
      expect(src.split('\n').length, f).toBeLessThan(500);
    }
  });
});
