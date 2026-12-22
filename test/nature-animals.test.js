// THE NATURE KIT, ANIMALS (src/world/natureanimal*.js): same seed gives the same result, counts and triangles are capped per tier, LITE draws none, reduced motion is
// steady, dispose frees everything, nothing is allocated per frame, the feet keep to the ground, and the cat is met calmly. Alpine Village's rows are in test/alpine.contract.test.js.
import { describe, it, expect } from 'vitest';
import v8 from 'node:v8';
import vm from 'node:vm';
import { makeAnimals, ANIMAL_CAPS, animalTier } from '../src/world/natureanimals.js';
import { makeBurrow } from '../src/world/natureanimalhome.js';
import { KINDS, animalSpec } from '../src/world/natureanimalkinds.js';
import { buildBody } from '../src/world/natureanimalbody.js';
import { MODE, MAX_STEPS } from '../src/world/natureanimalmove.js';
import { readSource } from './helpers/readsrc.js';

/** @typedef {import('../src/world/natureanimals.js').AnimalPlace} Place */
v8.setFlagsFromString('--expose_gc');
const gc = /** @type {() => void} */ (vm.runInNewContext('gc')); // so the heap can be read with the garbage swept
const heapNow = () => { gc(); gc(); return process.memoryUsage().heapUsed; };
const herd = (/** @type {number} */ n) => /** @type {Place[]} */ (Array.from({ length: n }, (_, i) => ({ kind: KINDS[i % KINDS.length], x: (i % 5) * 1.5, z: Math.floor(i / 5) * 1.5, yaw: i * 0.7 })));
const meshOf = (/** @type {{ object: import('three').Group }} */ r) => /** @type {import('three').Mesh} */ (r.object.children[0]);
const snap = (/** @type {{ object: import('three').Group }} */ r) => Array.from(meshOf(r).geometry.attributes.position.array).map((v) => Math.round(v * 1e5) / 1e5).join(',');
const FILES = ['natureanimals', 'natureanimalbody', 'natureanimalskin', 'natureanimalparts', 'natureanimalkinds', 'natureanimalmove', 'natureanimalpose', 'natureanimalhome'];

describe('nature kit: animals', () => {
  it('gives the same animals for the same seed, and others for another seed', () => {
    const run = (/** @type {number} */ seed) => { const a = makeAnimals({ animals: herd(6), seed }); for (let i = 0; i < 300; i++) a.update(i / 30, { x: 2, z: 6 }); const out = snap(a); a.dispose(); return out; };
    expect(run(4)).toBe(run(4));
    expect(run(4)).not.toBe(run(5));
  });
  it('builds every kind as one skin under 900 triangles, leaner on LOW, each its own shape', () => {
    expect(KINDS.length).toBeGreaterThanOrEqual(20);
    const shapes = new Set();
    for (const k of KINDS) {
      const hi = buildBody(animalSpec(k).body), lo = buildBody(animalSpec(k).body, { low: true });
      expect(hi.triangles, k).toBeGreaterThan(300);
      expect(hi.triangles, k).toBeLessThanOrEqual(900);
      expect(lo.triangles, k).toBeLessThan(hi.triangles * 0.8);
      for (let i = 0; i < hi.wt.length; i++) expect(hi.wt[i]).toBeGreaterThanOrEqual(0); // two bones a vertex, blended: no loose pieces
      shapes.add(`${Math.round(hi.size.len * 100)}:${Math.round(hi.size.height * 100)}:${hi.triangles}`);
    }
    expect(shapes.size).toBe(KINDS.length);
  });
  it('draws a whole group, whatever the kinds, in one draw call', () => {
    const a = makeAnimals({ animals: herd(10), seed: 1 });
    expect(a.info.drawCalls).toBe(1);
    expect(a.object.children.length).toBe(1);
    expect(a.info.count).toBe(10);
    a.dispose();
  });
  it('caps the count per tier: LOW about half with leaner bodies, LITE none', () => {
    const many = herd(30);
    const hi = makeAnimals({ animals: many }), lo = makeAnimals({ animals: many, quality: 'low' }), lite = makeAnimals({ animals: many, quality: 'lite' });
    expect(hi.info.count).toBe(ANIMAL_CAPS.high);
    expect(lo.info.count).toBe(ANIMAL_CAPS.low);
    expect(lite.info.count).toBe(0);
    expect(lite.info.drawCalls).toBe(0);
    expect(lite.object.children.length).toBe(0);
    const six = herd(6), h6 = makeAnimals({ animals: six }), l6 = makeAnimals({ animals: six, quality: 'low' });
    expect(l6.info.count).toBe(3);
    expect(l6.info.triangles).toBeLessThan(h6.info.triangles / 2);
    expect([animalTier(0), animalTier(2), animalTier(3), animalTier(5), animalTier(6), animalTier(7)]).toEqual(['high', 'high', 'low', 'low', 'lite', 'lite']);
    for (const r of [hi, lo, lite, h6, l6]) r.dispose();
  });
  it('holds one steady frame under reduced motion, and moves without it', () => {
    const still = makeAnimals({ animals: herd(6), seed: 2, reducedMotion: true });
    const first = snap(still);
    for (let i = 0; i < 90; i++) still.update(i / 10, { x: 0.5, z: 0.5 });
    expect(snap(still)).toBe(first);
    still.dispose();
    const m = makeAnimals({ animals: herd(6), seed: 2 });
    for (let i = 0; i < 90; i++) m.update(i / 10, null);
    expect(snap(m)).not.toBe(first);
    m.dispose();
  });
  it('keeps the feet on a slope: the lowest point of each body sits on the ground under it', () => {
    const ground = (/** @type {number} */ x, /** @type {number} */ z) => 2 + x * 0.25 + z * 0.1;
    for (const kind of ['marmot', 'hare', 'fox', 'lizard', 'heron']) {
      const a = makeAnimals({ animals: [{ kind, x: 3, z: 2, yaw: 0.4 }], ground, seed: 3 });
      for (let i = 0; i < 120; i++) a.update(i / 20, null);
      const arr = meshOf(a).geometry.attributes.position.array, s = a.animals[0];
      let low = Infinity;
      for (let i = 0; i < arr.length; i += 3) low = Math.min(low, arr[i + 1] - ground(arr[i], arr[i + 2]));
      expect(Math.abs(low), kind).toBeLessThan(0.03 + s.size.len * 0.06);
      a.dispose();
    }
  });
  it('meets the cat calmly: looks up, sits up, trots a little way off (a marmot to its den), and settles to watch her', () => {
    const a = makeAnimals({ animals: [{ kind: 'marmot', x: 0, z: 0, yaw: 0, den: [0, -1.5] }], seed: 3 });
    const s = a.animals[0];
    for (let i = 0; i < 60; i++) a.update(i / 20, { x: 40, z: 40 });
    expect(s.alert).toBeLessThan(0.05);
    for (let i = 1; i <= 60; i++) a.update(3 + i / 20, { x: 0, z: 6 }); // within notice, beyond near: up and watching
    expect(s.alert).toBeGreaterThan(0.8);
    expect(s.mode).toBe(MODE.watch);
    expect(s.sit).toBeGreaterThan(0.5);
    const cat = { x: 0, z: 2 };
    a.update(6.05, cat);
    expect(s.mode).toBe(MODE.away);
    let fastest = 0, px = s.x, pz = s.z;
    for (let i = 1; i <= 160; i++) { a.update(6.05 + i / 20, cat); fastest = Math.max(fastest, Math.hypot(s.x - px, s.z - pz) * 20); px = s.x; pz = s.z; }
    expect(Math.hypot(s.x, s.z + 1.5)).toBeLessThan(0.4); // home, at the burrow
    expect(fastest).toBeLessThan(2.5); // a trot, not a bolt
    expect(s.mode).toBe(MODE.watch);
    const toCat = Math.atan2(cat.x - s.x, cat.z - s.z), off = Math.abs(Math.atan2(Math.sin(toCat - s.yaw), Math.cos(toCat - s.yaw)));
    expect(off).toBeLessThan(0.6); // turned round to face her
    a.dispose();
  });
  it('steps at a pace its legs can keep: no small leg flickers, walking or going off, and the feet do not slide', () => {
    for (const kind of KINDS) {
      const { act } = animalSpec(kind), cat = { x: 0, z: 0.7 }, dt = 1 / 60;
      if (act.gait === 'hop' || act.shy === 'hide') continue;
      const a = makeAnimals({ animals: [{ kind, x: 0, z: 0, den: [0, -2] }], seed: 5 }), s = a.animals[0];
      let most = 0, went = 0, ph = s.phase, px = s.x, pz = s.z;
      for (let i = 1; i <= 240; i++) { a.update(i * dt, cat); most = Math.max(most, (s.phase - ph) / dt); went += Math.hypot(s.x - px, s.z - pz); ph = s.phase; px = s.x; pz = s.z; }
      expect(most, kind).toBeGreaterThan(0.2);
      expect(most, kind).toBeLessThanOrEqual(MAX_STEPS + 1e-6);
      expect(went, kind).toBeGreaterThan(0.1); // it does get out of her way
      a.dispose();
    }
  });
  it("keeps a turtle's neck under its shell", () => {
    const { body } = animalSpec('turtle'), all = buildBody(body).pos, bare = buildBody({ ...body, extra: { ...body.extra, shell: undefined } }).pos;
    const crest = /** @type {Map<number, number>} */ (new Map()); // the shell's ridge: the top of each of its rings, back to front (its points follow the body's own)
    for (let i = bare.length; i < all.length; i += 3) { const z = Math.round(all[i + 2] * 1e4) / 1e4; crest.set(z, Math.max(crest.get(z) ?? 0, all[i + 1])); }
    const ridge = [...crest].sort((a, b) => a[0] - b[0]), front = ridge[ridge.length - 1][0];
    let seen = 0;
    for (let i = 0; i < bare.length; i += 3) {
      const z = bare[i + 2], k = ridge.findIndex((r) => r[0] >= z);
      if (z < 0 || z > front * 0.85 || k < 1) continue;
      const [z0, y0] = ridge[k - 1], [z1, y1] = ridge[k], top = y0 + ((y1 - y0) * (z - z0)) / (z1 - z0);
      expect(bare[i + 1], `the body at ${z.toFixed(3)} m`).toBeLessThan(top);
      seen++;
    }
    expect(seen).toBeGreaterThan(20);
  });
  it('tucks in instead of moving off when the kind hides (turtle, hedgehog)', () => {
    for (const kind of ['turtle', 'hedgehog']) {
      expect(animalSpec(kind).act.shy, kind).toBe('hide');
      const a = makeAnimals({ animals: [{ kind, x: 0, z: 0 }], seed: 2 }), s = a.animals[0];
      for (let i = 0; i < 60; i++) a.update(i / 20, { x: 0, z: 0.8 });
      expect(s.hide, kind).toBeGreaterThan(0.9);
      expect(Math.hypot(s.x, s.z), kind).toBeLessThan(0.3);
      a.dispose();
    }
  });
  it('keeps a group a body apart, out of step, and every vertex finite over a long walk', () => {
    const many = /** @type {Place[]} */ (Array.from({ length: 5 }, (_, i) => ({ kind: 'hare', x: (i % 3) * 0.7, z: Math.floor(i / 3) * 0.7 })));
    const a = makeAnimals({ animals: many, seed: 9 });
    let nearest = 9;
    for (let i = 0; i < 900; i++) {
      a.update(i / 20, i > 400 ? { x: 1 + (i % 13) * 0.2, z: 1 } : null);
      if (i > 60) for (let p = 0; p < 5; p++) for (let q = p + 1; q < 5; q++) nearest = Math.min(nearest, Math.hypot(a.animals[p].x - a.animals[q].x, a.animals[p].z - a.animals[q].z));
    }
    expect(nearest).toBeGreaterThan(0.15);
    expect(new Set(a.animals.map((s) => Math.round(s.phase * 100))).size).toBe(5);
    const arr = meshOf(a).geometry.attributes.position.array;
    for (let i = 0; i < arr.length; i++) expect(Number.isFinite(arr[i])).toBe(true);
    a.dispose();
  });
  it('frees everything on dispose, twice, for the animals and the burrow', () => {
    for (const r of [makeAnimals({ animals: herd(4) }), makeBurrow({ homes: [{ x: 0, z: 0 }], seed: 2 })]) {
      const mesh = meshOf(r);
      let freed = 0;
      mesh.geometry.addEventListener('dispose', () => freed++);
      /** @type {import('three').Material} */ (mesh.material).addEventListener('dispose', () => freed++);
      r.dispose(); r.dispose();
      expect(freed).toBe(2);
      expect(r.object.children.length).toBe(0);
      expect(() => r.update(1, null)).not.toThrow();
    }
  });
  it('allocates nothing per frame: the same buffers, and the heap does not grow', () => {
    const a = makeAnimals({ animals: herd(12), seed: 7 });
    const arr = meshOf(a).geometry.attributes.position.array;
    for (let i = 0; i < 200; i++) a.update(i / 30, { x: 2, z: 2 });
    const before = heapNow();
    for (let i = 0; i < 3000; i++) a.update(7 + i / 30, { x: 2 + (i % 9) * 0.3, z: 2 });
    expect(heapNow() - before).toBeLessThan(400_000);
    expect(meshOf(a).geometry.attributes.position.array).toBe(arr);
    a.dispose();
  });
  it('makes a burrow in one draw call, smaller on LOW and none on LITE', () => {
    const homes = [{ x: 0, z: 0, yaw: 0.3 }, { x: 3, z: 1 }];
    const hi = makeBurrow({ homes, seed: 4 }), lo = makeBurrow({ homes, seed: 4, quality: 'low' }), lite = makeBurrow({ homes, quality: 'lite' });
    expect(hi.info.drawCalls).toBe(1);
    expect(hi.object.children.length).toBe(1);
    expect(hi.info.triangles / homes.length).toBeLessThan(900);
    expect(lo.info.triangles).toBeLessThan(hi.info.triangles);
    expect(lite.info.count).toBe(0);
    expect(lite.object.children.length).toBe(0);
    expect(snap(makeBurrow({ homes, seed: 4 }))).toBe(snap(hi));
    for (const r of [hi, lo, lite]) r.dispose();
  });
  it('is seeded and clock-driven, small files, and only the two builders import three', () => {
    for (const f of FILES) {
      const src = readSource(`src/world/${f}.js`);
      expect(src, f).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
      expect(src.split('\n').length, f).toBeLessThan(500);
      if (f !== 'natureanimals' && f !== 'natureanimalhome') expect(src, f).not.toMatch(/from 'three'/);
      expect(src, f).not.toMatch(/import \* as THREE|PointLight|SpotLight|new Points\(/);
    }
  });
});
