import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const woods = await import('../src/world/woods.js');
const W = await import('../src/world/woodswind.js');
const { TREE_LIGHTS } = await import('../src/world/holidayspots.js');

// Woods contract rows (one row per beauty pass; the other themes add theirs here).

const built = (water = {}) => { const scene = new THREE.Scene(); const area = woods.build(scene, { water }); return { scene, area }; };
const crownsAll = (scene) => { const out = []; scene.traverse((o) => { if (o.userData?.canopy) out.push({ g: o, m: o.children.find((m) => m.isMesh && m.position.y > 1.5) }); }); return out; };
const isLit = (g) => TREE_LIGHTS.woods.some((t) => Math.hypot(t.x - g.position.x, t.z - g.position.z) < 1);
const crowns = (scene) => crownsAll(scene).filter((c) => !isLit(c.g)).map((c) => c.m); // the crowns that sway
const trisOf = (m) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;

describe('Woods wind and motion', () => {
  const trees = woods.woodsTreeSpots();
  const { area } = built();
  const ctx = { colliders: area.colliders, paths: woods.WOODS_PATHS, waters: woods.WOODS_WATERS, decks: [{ minX: -5.4, maxX: -3.6, minZ: -15.5, maxZ: -7.5 }, { minX: 16.5, maxX: 24.5, minZ: -29.75, maxZ: -28.25 }], trees };
  const cams = [[40, 9.5, -1, 0], [14, 8.6, -1, 0], [9.6, 30, 0, -1], [-30, -3, -1, 0], [0, 0, 1, 0], [-20, 20, 0, 1]];

  it('the same seed gives the same leaf spot', () => {
    for (let slot = 0; slot < W.LEAVES; slot++) for (let n = 0; n < 6; n++) {
      expect(W.leafSpot(slot, n, 14, 8.6, -1, 0, ctx)).toEqual(W.leafSpot(slot, n, 14, 8.6, -1, 0, ctx));
    }
  });

  it('every leaf lets go inside the wood and lands inside it, off colliders, water, decks and paths', () => {
    let found = 0;
    for (const [cx, cz, dx, dz] of cams) for (let slot = 0; slot < W.LEAVES; slot++) for (let n = 0; n < 8; n++) {
      const s = W.leafSpot(slot, n, cx, cz, dx, dz, ctx);
      if (!s) continue;
      found++;
      expect(W.leafLands(s.x1, s.z1, ctx)).toBe(true);
      expect(Math.abs(s.x0) <= 50 && Math.abs(s.z0) <= 50).toBe(true);
      expect(s.y0).toBeGreaterThan(2.5); expect(s.y0).toBeLessThan(6);
      expect(ctx.colliders.every((c) => Math.hypot(s.x1 - c.x, s.z1 - c.z) >= c.r)).toBe(true);
      expect(Math.hypot(s.x1 - s.x0, s.z1 - s.z0)).toBeGreaterThan(2); expect(Math.hypot(s.x1 - s.x0, s.z1 - s.z0)).toBeLessThan(6.6);
    }
    expect(found).toBeGreaterThan(cams.length * W.LEAVES * 8 * 0.5); // most cycles find a crown and a clear landing
  });

  it('counts are capped: 20 leaves, 10 on LOW, none on LITE and none under reduced motion; at most 500 triangles', () => {
    expect(W.leafCount('high')).toBe(20); expect(W.leafCount("low")).toBe(10); expect(W.leafCount('lite')).toBe(0); expect(W.leafCount('high', true)).toBe(0);
    expect(W.LEAVES * W.LEAF_TRIS).toBeLessThanOrEqual(500);
  });

  it('the build adds one leaf mesh of 10 triangles a leaf, gives crowns and beds their sway, and LOW and LITE and reduced motion get less', () => {
    const find = (scene) => scene.getObjectByName('woods:leaves');
    const hi = built({ quality: 'high' }); const lo = built({ quality: 'low' }); const lite = built({ quality: 'lite' }); const still = built({ quality: 'high', reducedMotion: true });
    expect(trisOf(find(hi.scene))).toBe(20 * 10);
    expect(trisOf(find(lo.scene))).toBe(10 * 10);
    expect(find(lite.scene)).toBeUndefined();
    expect(find(still.scene)).toBeUndefined();
    expect(crowns(hi.scene).every((c) => c.geometry.attributes.aSway)).toBe(true);
    expect(crowns(still.scene).every((c) => !c.geometry.attributes.aSway)).toBe(true); // reduced motion: nothing is patched, the still frame
    expect(crowns(lite.scene).every((c) => !c.geometry.attributes.aSway)).toBe(true);
  });

  it('a crown holds where it meets its trunk and no sway weight leaves 0..1; beds hold at the ground', () => {
    const { scene } = built({ quality: 'high' });
    for (const c of crowns(scene)) {
      const w = c.geometry.attributes.aSway.array;
      expect(Math.min(...w)).toBeGreaterThanOrEqual(0); expect(Math.max(...w)).toBeLessThanOrEqual(1);
      const p = c.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getZ(i)) < 0.2 && p.getY(i) < c.geometry.boundingBox.min.y + 0.3) expect(w[i]).toBeLessThan(0.1);
    }
    const reeds = scene.children.filter((o) => o.isMesh && o.geometry.attributes.aSway);
    expect(reeds.length).toBeGreaterThanOrEqual(3);
    for (const m of reeds) { const p = m.geometry.attributes.position; const w = m.geometry.attributes.aSway.array; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.03) expect(w[i]).toBe(0); }
  });

  it('the crowns that carry Winter Lights bulbs (TREE_LIGHTS.woods) stay still: no sway weights, no patched shader', () => {
    const { scene } = built({ quality: 'high' });
    const all = crownsAll(scene);
    const litCrowns = all.filter((c) => isLit(c.g));
    expect(litCrowns.length).toBe(TREE_LIGHTS.woods.length); // each lit tree has its crown in the scene
    for (const c of litCrowns) { expect(c.m.geometry.attributes.aSway).toBeUndefined(); expect(c.m.onBeforeRender).toBe(THREE.Mesh.prototype.onBeforeRender); }
    expect(all.length - litCrowns.length).toBeGreaterThan(0);
    for (const c of all.filter((x) => !isLit(x.g))) expect(c.m.geometry.attributes.aSway).toBeDefined();
  });

  it('the build is the same twice (same seed, same leaves, same sway weights)', () => {
    const a = built({ quality: 'high' }); const b = built({ quality: 'high' });
    expect(Array.from(a.scene.getObjectByName('woods:leaves').geometry.attributes.position.array)).toEqual(Array.from(b.scene.getObjectByName('woods:leaves').geometry.attributes.position.array));
    expect(Array.from(crowns(a.scene)[0].geometry.attributes.aSway.array)).toEqual(Array.from(crowns(b.scene)[0].geometry.attributes.aSway.array));
  });
});
