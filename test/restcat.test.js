import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readdirSync, readFileSync } from 'node:fs';
import { restCatGeometry, restTriCount } from '../src/cat/restcat.js';
import { decimate } from '../src/cat/decimate.js';
import { readSource } from './helpers/readsrc.js';

// The scenery cats of the Docks story (two) and the Fairground (the stray) are the walk's own cat model,
// baked in one pose (src/cat/restcat.js), not a cat a place draws from its own boxes and balls. 2026-12-10, owner: the street cats looked like a cruder, different model.
const LOOK = Object.freeze({ base: 0x8f939c, belly: 0xe6e6ea, accent: 0x6a6d78, stripes: true });
const size = (g) => { g.computeBoundingBox(); return g.boundingBox.getSize(new THREE.Vector3()); };

describe('restCatGeometry: the walk\'s own cat, baked into one mesh', () => {
  for (const pose of ['sit', 'nap', 'groom']) {
    it(`${pose}: a vertex-coloured geometry of the full cat, on y 0, a cat's size`, () => {
      const g = restCatGeometry(LOOK, pose);
      expect(g.attributes.position && g.attributes.normal && g.attributes.color).toBeTruthy();
      expect(g.index).toBeNull();
      expect(restTriCount(g)).toBeGreaterThan(3000); // the stray build is about 4,600 + the details: a low-poly cat would be a few hundred
      g.computeBoundingBox();
      expect(g.boundingBox.min.y).toBeCloseTo(0, 5);
      const s = size(g);
      expect(Math.max(s.x, s.y, s.z)).toBeGreaterThan(0.4);
      expect(Math.max(s.x, s.y, s.z)).toBeLessThan(1.3);
    });
  }
  it('sits taller than it lies', () => {
    expect(size(restCatGeometry(LOOK, 'sit')).y).toBeGreaterThan(size(restCatGeometry(LOOK, 'nap')).y + 0.1);
  });
  it('gives the same geometry object for the same arguments, and a new one for another coat', () => {
    expect(restCatGeometry(LOOK, 'sit')).toBe(restCatGeometry({ ...LOOK }, 'sit'));
    expect(restCatGeometry({ ...LOOK, base: 0x202020 }, 'sit')).not.toBe(restCatGeometry(LOOK, 'sit'));
  });
  it('keeps the coat: a ginger cat is ginger, a calico has three colours', () => {
    const mean = (g) => { const c = g.attributes.color; const m = [0, 0, 0]; for (let i = 0; i < c.count; i++) { m[0] += c.getX(i); m[1] += c.getY(i); m[2] += c.getZ(i); } return m.map((v) => v / c.count); };
    const ginger = mean(restCatGeometry({ base: 0xe08a36, belly: 0xfbefd8, accent: 0xa85a1a }, 'sit'));
    expect(ginger[0]).toBeGreaterThan(ginger[2] * 1.4);
    const grey = mean(restCatGeometry(LOOK, 'sit'));
    expect(Math.abs(grey[0] - grey[2])).toBeLessThan(0.12);
  });
  it('paints the tip of the tail when asked', () => {
    const white = (g) => { const c = g.attributes.color; let n = 0; for (let i = 0; i < c.count; i++) if (c.getX(i) > 0.99 && c.getY(i) > 0.99 && c.getZ(i) > 0.99) n++; return n; };
    expect(white(restCatGeometry(LOOK, 'sit'))).toBe(0);
    expect(white(restCatGeometry(LOOK, 'sit', { tip: 0xffffff }))).toBeGreaterThan(8);
  });
  it('flicks its tail on request: another shape, as many triangles', () => {
    const a = restCatGeometry(LOOK, 'sit'); const b = restCatGeometry(LOOK, 'sit', { flick: true });
    expect(b).not.toBe(a);
    expect(restTriCount(b)).toBe(restTriCount(a));
    expect(Array.from(b.attributes.position.array)).not.toEqual(Array.from(a.attributes.position.array));
  });
});

describe('the lighter level of detail', () => {
  for (const tris of [320, 450, 1000, 1500]) {
    it(`tris ${tris}: at most that many triangles (a little over where the ears are left whole), still on y 0 and the same size`, () => {
      const full = restCatGeometry(LOOK, 'nap');
      const lite = restCatGeometry(LOOK, 'nap', { tris });
      expect(restTriCount(lite)).toBeLessThanOrEqual(tris + 40);
      expect(restTriCount(lite)).toBeGreaterThan(tris * 0.6);
      lite.computeBoundingBox();
      expect(lite.boundingBox.min.y).toBeCloseTo(0, 5);
      const a = size(full); const b = size(lite);
      expect(Math.abs(a.x - b.x)).toBeLessThan(0.12);
      expect(Math.abs(a.z - b.z)).toBeLessThan(0.12);
    });
  }
  it('keeps the ears: the lighter cat is as tall as the full one when sitting', () => {
    expect(Math.abs(size(restCatGeometry(LOOK, 'sit', { tris: 450 })).y - size(restCatGeometry(LOOK, 'sit')).y)).toBeLessThan(0.06);
  });
  it('decimate: a cube of 12 triangles cut to 6 stays a closed-looking shape inside its box, and never grows', () => {
    const box = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
    box.setAttribute('color', new THREE.BufferAttribute(new Float32Array(box.attributes.position.count * 3).fill(0.5), 3));
    const out = decimate(box, 6);
    expect(restTriCount(out)).toBeLessThanOrEqual(12);
    expect(out.attributes.normal).toBeTruthy();
    out.computeBoundingBox();
    expect(out.boundingBox.max.x).toBeLessThanOrEqual(0.5 + 1e-6);
    expect(out.boundingBox.min.x).toBeGreaterThanOrEqual(-0.5 - 1e-6);
  });
});

describe('no place draws a cat from its own boxes again', () => {
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : e.name.endsWith('.js') ? [`${dir}/${e.name}`] : []));
  const files = walk(new URL('../src', import.meta.url).pathname).filter((f) => !f.includes('/src/cat/'));
  // a function or constant named for a cat's own geometry (catGeometry, kittenGeometry, sleeperGeometry, sitterGeometry) or a function that builds a cat (buildBarnCat)
  const DEFINES = /\b(?:function|const|let)\s+(\w*(?:[Cc]at|[Kk]itten|[Ss]itter|[Ss]leeper)\w*Geometry|build[A-Z]\w*Cat)\b/g;
  // The places that still draw a cat of their own, each with the reason. A new entry is a decision (the owner's), not a convenience; a place that moves to the cat model comes off the list (the last test here checks).
  const OWN = {
    'src/farmmodels.js': 'the Farm\'s barn cat and three kittens: the Farm\'s small-meshes row (test/farm.contract.test.js, 2,618 triangles inside the 75,000 aim) has room for about 700 triangles of cats, and the cat model at that size breaks up into shards (checked 2026-12-10); needs the owner to widen the row',
    'src/world/treehousecatmesh.js': 'the Treehouse\'s three tree cats (about 450 triangles each): the village stands at its whole-frame ceiling of 60,413 triangles (test/treehouse.contract.test.js, 58 to spare), and the cat model at 460 triangles looks rougher than these (checked 2026-12-10); needs the owner to widen the row, or the village to get cheaper elsewhere',
    'src/world/roofs.js': 'the Rooftops\' two sleepers on their sills (about 320 triangles each): the couch-play row for the Rooftops (test/coopbudget.test.js, 67,900) has 127 triangles to spare over them, and the cat model at 320 looks worse than these (checked 2026-12-10, it passes at about 1,500 each); needs the owner to widen the row',
  };

  it('the low-poly cat model of the Docks story and the Fairground is gone from them', () => {
    for (const f of ['placestory/docks/props.js', 'fairpals.js']) expect(readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), f).not.toMatch(/treehousecatmesh/);
  });
  const rel = (f) => f.slice(f.indexOf('/src/') + 1);
  const USES_MODEL = /cat\/(?:restcat|model)\.js/; // the cat model itself (buildCat) or the baked one
  it('a place that defines a cat geometry builds it from the cat model (it imports cat/restcat.js), unless it is listed with its reason', () => {
    const own = [];
    for (const f of files) {
      const text = readSource(rel(f));
      for (const m of text.matchAll(DEFINES)) if (!USES_MODEL.test(text) && !OWN[rel(f)]) own.push(`${rel(f)}: ${m[1]}`);
    }
    expect(own).toEqual([]);
  });
  it('every place on the list of own cats still draws one (a fixed place comes off the list)', () => {
    for (const f of Object.keys(OWN)) {
      const text = readSource(f);
      expect(USES_MODEL.test(text) ? 0 : [...text.matchAll(DEFINES)].length, f).toBeGreaterThan(0);
      expect(OWN[f].length, f).toBeGreaterThan(40);
    }
  });
  it('the places that were fixed use the baked cat', () => {
    for (const f of ['placestory/docks/props.js', 'fairpals.js']) expect(readSource(`src/${f}`), f).toMatch(/cat\/restcat\.js/);
  });
  it('restcat and decimate read no clock and draw no random number', () => {
    for (const f of ['src/cat/restcat.js', 'src/cat/decimate.js']) expect(readSource(f), f).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});
