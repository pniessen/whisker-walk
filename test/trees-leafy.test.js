// The leafy shared trees (treecrowns.js, treetrunks.js, treepines.js, treewillow.js): what must stay as it was on main, and what is capped.
// The old trees stay behind ?trees=old (setTreesOld(true)), so "as on main" is measured live against them, plus the numbers recorded from main below.
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const b = await import('../src/world/builder.js');
const { setTreesOld } = await import('../src/treesflag.js');
const { setTextureTier } = await import('../src/render/textures.js');
const { createWind, WIND_CLOCK } = await import('../src/render/wind.js');
const { trunkRadius } = await import('../src/world/treetrunks.js');

afterEach(() => { setTreesOld(null); setTextureTier('high'); });

const SPOTS = [[0, 0], [5, 5], [-8, 13], [22, -17], [-30, 30], [41.3, -7.7], [12.5, 8.25], [-3.2, -44.1]];
const KINDS = ['oak', 'birch', 'round', 'old'];
const tris = (/** @type {THREE.Object3D} */ o) => { let n = 0; o.traverse((m) => { const g = /** @type {THREE.Mesh} */ (m).geometry; if (g) n += (g.index ? g.index.count : g.attributes.position.count) / 3; }); return n; }; // (indexed or not)
const draws = (/** @type {() => unknown} */ fn) => { const real = Math.random; let n = 0; Math.random = () => { n++; return 0.5; }; try { fn(); } finally { Math.random = real; } return n; };
const wind = { add() {} };

// Recorded from main (66f5aee6e), HIGH tier, over 60 hashed spots a kind: the crown's mean widest radius and lowest and highest point in its own frame.
const MAIN_CROWN = { oak: { r: 1.91, lo: -0.99, hi: 1.29 }, birch: { r: 1.09, lo: -1.58, hi: 1.6 }, round: { r: 1.61, lo: -1.44, hi: 1.43 }, old: { r: 2.32, lo: -1.3, hi: 1.56 } };
// main's trunk: CylinderGeometry(rTop, 0.35, 2) (the birch's (0.16, 0.24), the old oak's (0.3, 0.35)), so the radius at world height y is linear.
const MAIN_TRUNK = { oak: [0.35, 0.25], round: [0.35, 0.25], old: [0.35, 0.3], birch: [0.24, 0.16] };

describe('shared trees: same build every time, same objects as before', () => {
  it('a tree, willow, pine and stand draw the same number of ids as the old ones (the area builds pin their Math.random counts)', () => {
    const things = {
      oak: () => b.tree(3, 4, 1, { kind: 'oak', wind }), birch: () => b.tree(3, 4, 1, { kind: 'birch', wind }), round: () => b.tree(3, 4, 1, { kind: 'round' }), old: () => b.tree(3, 4, 1, { kind: 'old' }),
      willow: () => b.willow(3, 4, 1, { wind }), pine: () => b.pine(3, 4, 1, { wind }), stand: () => b.pineStand([{ x: 1, z: 2, scale: 1 }, { x: 5, z: 2, scale: 1 }], 3), bush: () => b.bush(3, 4, { wind }),
    };
    for (const [name, make] of Object.entries(things)) {
      setTreesOld(true);
      const was = draws(make);
      setTreesOld(false);
      expect(draws(make), name).toBe(was);
      setTextureTier('low');
      expect(draws(make), `${name} (LOW)`).toBe(was);
      setTextureTier('high');
    }
  });

  it('shadows: wherever the old tree cast one the new one does, as many casting meshes, from the same meshes (HQ 2026-12-22)', async () => {
    const { assignShadowCastersFor } = await import('../src/render/rig.js');
    const things = {
      oak: () => b.tree(3, 4, 1, { kind: 'oak' }), birch: () => b.tree(3, 4, 1, { kind: 'birch' }), old: () => b.tree(3, 4, 1, { kind: 'old' }),
      willow: () => b.willow(3, 4, 1, {}), pine: () => b.pine(3, 4, 1, {}), stand: () => b.pineStand([{ x: 1, z: 2, scale: 1 }, { x: 5, z: 2, scale: 1 }], 3),
    };
    const casters = (/** @type {() => THREE.Object3D} */ make) => { const g = make(); assignShadowCastersFor(g); let n = 0, all = 0; g.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh) { all++; if (o.castShadow) n++; } }); return [n, all]; };
    for (const [name, make] of Object.entries(things)) {
      setTreesOld(true);
      const was = casters(make);
      setTreesOld(false);
      expect(casters(make), name).toEqual(was);
      expect(was[0], `${name} casts at all`).toBeGreaterThan(0);
    }
  });

  it('the same spot gives the same geometry, byte for byte, and no Math.random is read for the shape', () => {
    for (const kind of KINDS) {
      for (const [x, z] of SPOTS) {
        const a = b.tree(x, z, 1, { kind }), c = b.tree(x, z, 1, { kind });
        for (let i = 0; i < 2; i++) {
          const p = /** @type {THREE.Mesh} */ (a.children[i]).geometry.attributes, q = /** @type {THREE.Mesh} */ (c.children[i]).geometry.attributes;
          for (const name of Object.keys(p)) expect(Array.from(p[name].array), `${kind} ${x},${z} ${name}`).toEqual(Array.from(q[name].array));
        }
      }
    }
    const real = Math.random; Math.random = () => { throw new Error('Math.random read'); };
    try { for (const kind of KINDS) b.canopyGeometry(5, 5, kind).dispose(); } catch (e) { if (/Math.random read/.test(String(e)) === false) throw e; } finally { Math.random = real; }
  });

  it('the old trees are what ?trees=old shows: smooth blobs, a plain cylinder trunk, 18 box strands', () => {
    setTreesOld(true);
    const g = b.tree(5, 5, 1, { kind: 'oak' });
    expect(/** @type {THREE.Mesh} */ (g.children[0]).geometry.parameters.radiusBottom).toBe(0.35);
    expect(tris(b.willow(3, 4).getObjectByName('willowCurtain'))).toBe(18 * 12);
  });

  it('the crown keeps its size: the mean widest radius and the lowest and highest point are within 5 percent of main', () => {
    for (const kind of KINDS) {
      const r = [], lo = [], hi = [];
      for (let i = 0; i < 60; i++) {
        const x = Math.round((b.hash01(i, 3, 7) - 0.5) * 24000) / 100, z = Math.round((b.hash01(i, 4, 8) - 0.5) * 24000) / 100;
        const geo = b.canopyGeometry(x, z, kind), p = geo.attributes.position;
        let a = 1e9, c = -1e9;
        for (let v = 0; v < p.count; v++) { a = Math.min(a, p.getY(v)); c = Math.max(c, p.getY(v)); }
        r.push(geo.userData.r); lo.push(a); hi.push(c);
      }
      const mean = (/** @type {number[]} */ v) => v.reduce((s, n) => s + n, 0) / v.length, M = MAIN_CROWN[kind], span = M.hi - M.lo;
      expect(Math.abs(mean(r) / M.r - 1), `${kind} radius`).toBeLessThan(0.05);
      expect(Math.abs(mean(lo) - M.lo) / span, `${kind} underside`).toBeLessThan(0.05);
      expect(Math.abs(mean(hi) - M.hi) / span, `${kind} top`).toBeLessThan(0.05);
    }
  });

  it('the trunk has main\'s radius from 0.45 m up (the cat\'s height and the colliders), and its foot is no wider than 0.35', () => {
    for (const kind of KINDS) {
      const [rb, rt] = MAIN_TRUNK[kind];
      for (const y of [0.45, 1, 1.55, 2]) expect(trunkRadius(kind, y), `${kind} at ${y}`).toBeCloseTo(rb + (rt - rb) * (y / 2), 9);
      for (const [x, z] of SPOTS) {
        const t = /** @type {THREE.Mesh} */ (b.tree(x, z, 1, { kind }).children[0]).geometry, p = t.attributes.position;
        for (let v = 0; v < p.count; v++) { // nothing under the ground, and the foot (root ridges and all) inside the 0.5 collider
          const y = p.getY(v) + 1, h = Math.hypot(p.getX(v), p.getZ(v));
          expect(y, `${kind} under the ground`).toBeGreaterThanOrEqual(-1e-6);
          if (y < 0.05) expect(h, `${kind} foot`).toBeLessThanOrEqual(0.35 + 1e-6);
        }
        // the rings above the lobed foot: round, main's radius about their own centre (the lean moves the centre, never the radius)
        for (const ry of [0.45, 1, 1.55, 2]) {
          const ring = [];
          for (let v = 0; v < p.count; v++) if (Math.abs(p.getY(v) + 1 - ry) < 1e-6) ring.push([p.getX(v), p.getZ(v)]);
          const cx = ring.reduce((s, q) => s + q[0], 0) / ring.length, cz = ring.reduce((s, q) => s + q[1], 0) / ring.length;
          for (const q of ring) expect(Math.hypot(q[0] - cx, q[1] - cz), `${kind} ring ${ry}`).toBeCloseTo(rb + (rt - rb) * (ry / 2), 4);
        }
      }
    }
  });
});

describe('shared trees: triangles per kind and tier are capped', () => {
  // HIGH measured (whole tree, trunk and limbs included): oak 326-386, birch 220, round 312, old 468, willow 584, pine 176. Main: oak 220, birch 172, round 180, old 280, willow 357, pine 120.
  const CAP = { oak: 400, birch: 240, round: 330, old: 490 };
  const CAP_LOW = { oak: 215, birch: 175, round: 215, old: 290 }; // about today's cost: oak 220, birch 172, round 180, old 280 (measured 204, 156, 204, 204)
  for (const kind of KINDS) {
    it(`${kind}: HIGH under ${CAP[kind]}, LOW under ${CAP_LOW[kind]}`, () => {
      for (const [x, z] of SPOTS) {
        setTextureTier('high');
        expect(tris(b.tree(x, z, 1, { kind })), `${kind} HIGH`).toBeLessThanOrEqual(CAP[kind]);
        setTextureTier('low');
        expect(tris(b.tree(x, z, 1, { kind })), `${kind} LOW`).toBeLessThanOrEqual(CAP_LOW[kind]);
      }
    });
  }
  it('willow HIGH under 620 (old 357), pine HIGH under 190 (old 120); LOW keeps the old willow and pine', () => {
    for (const [x, z] of SPOTS) {
      setTextureTier('high');
      expect(tris(b.willow(x, z)), 'willow').toBeLessThanOrEqual(620);
      expect(tris(b.pine(x, z)), 'pine').toBeLessThanOrEqual(190);
      setTextureTier('low');
      setTreesOld(true); const w = tris(b.willow(x, z)), p = tris(b.pine(x, z)); setTreesOld(false);
      expect(tris(b.willow(x, z)), 'willow LOW').toBe(w);
      expect(tris(b.pine(x, z)), 'pine LOW').toBe(p);
    }
  });
  it('a pine has the same vertex and index counts at every spot (a stand\'s fade cuts its index into equal ranges)', () => {
    const counts = new Set();
    for (const [x, z] of SPOTS) {
      const g = b.pine(x, z);
      counts.add(g.children.map((c) => `${/** @type {THREE.Mesh} */ (c).geometry.attributes.position.count}/${/** @type {THREE.Mesh} */ (c).geometry.index?.count}`).join(','));
    }
    expect(counts.size).toBe(1);
  });
});

describe('shared trees: the wind moves leaves and tips, never the trunk, and holds still under reduced motion', () => {
  it('crown vertices carry a bend weight, the trunk carries none, and the weights are 0..1', () => {
    for (const kind of KINDS) {
      const g = b.tree(5, 5, 1, { kind });
      const bend = /** @type {THREE.Mesh} */ (g.children[1]).geometry.attributes.aBend;
      expect(bend, kind).toBeTruthy();
      let max = 0;
      for (let i = 0; i < bend.count; i++) { expect(bend.getX(i)).toBeGreaterThanOrEqual(0); expect(bend.getX(i)).toBeLessThanOrEqual(1); max = Math.max(max, bend.getX(i)); }
      expect(max, `${kind} has free tips`).toBe(1);
      expect(/** @type {THREE.Mesh} */ (g.children[0]).geometry.attributes.aBend, `${kind} trunk is rigid`).toBeUndefined();
    }
    const w = b.willow(5, 5);
    expect(/** @type {THREE.Mesh} */ (w.getObjectByName('willowCurtain')).geometry.attributes.aBend).toBeTruthy();
  });
  it('reduced motion: the wind clock never leaves 0 and no tree is turned', () => {
    WIND_CLOCK.value = 0;
    const still = createWind({ reducedMotion: true }), g = b.tree(5, 5, 1, { kind: 'oak' });
    /** @type {any} */ (still).add(g, { sizeHint: 1, amplitude: 0.05 });
    for (let t = 0; t < 30; t += 0.7) still.update(t);
    expect(WIND_CLOCK.value).toBe(0);
    expect(g.rotation.x).toBe(0);
    expect(g.rotation.z).toBe(0);
    const moving = createWind({}), h = b.tree(7, 7, 1, { kind: 'oak' });
    /** @type {any} */ (moving).add(h, { sizeHint: 1, amplitude: 0.05 });
    moving.update(4.2);
    expect(WIND_CLOCK.value).toBe(4.2);
    WIND_CLOCK.value = 0;
  });
});

describe('shared trees: the crown has depth and a broken outline', () => {
  it('a crown is lighter on top than underneath, and its leaf cards leave the lump outline', () => {
    for (const kind of KINDS) {
      const geo = b.canopyGeometry(5, 5, kind), p = geo.attributes.position, c = geo.attributes.color;
      let up = 0, upN = 0, dn = 0, dnN = 0;
      for (let v = 0; v < p.count; v++) { const k = (c.getX(v) + c.getY(v) + c.getZ(v)) / 3; if (p.getY(v) > 0.4) { up += k; upN++; } else if (p.getY(v) < -0.4) { dn += k; dnN++; } }
      expect(up / upN - dn / dnN, kind).toBeGreaterThan(0.15);
      expect(p.count / 3, `${kind} has leaf cards and lumps`).toBeGreaterThan(100);
    }
  });
  it('neighbours differ: nine oaks in a row are nine different crowns', () => {
    const seen = new Set();
    for (let i = 0; i < 9; i++) seen.add(Array.from(b.canopyGeometry(i * 3.7, 1.3, 'oak').attributes.position.array.slice(0, 40)).join(','));
    expect(seen.size).toBe(9);
  });
});
