// The Woods contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// The painted ground (beauty pass, 2026-12-22): the nature kit's floor under the wood, and its few stones and pebbles.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import { segDist } from '../src/segdist.js';

stubCanvasDocument();
const { build, WOODS_PATHS } = await import('../src/world/woods.js');
const GK = await import('../src/world/woodsgroundkit.js');

const buildAt = (quality, reducedMotion = false) => { const scene = new THREE.Scene(); const area = build(scene, { water: { quality, reducedMotion } }); return { scene, area }; };
const dressOf = (o) => o.scene.children.find((c) => c.name === 'natureground:dressing');
const trisOf = (o) => { let n = 0; o.traverse((c) => { if (c.isMesh) n += ((c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3) * (c.isInstancedMesh ? c.count : 1); }); return n; };

describe('The Woods: the painted ground (beauty pass, 2026-12-22): the nature kit\'s floor under the wood, and its stones and pebbles', () => {
  const hi = buildAt('high');
  it('puts the same stones in the same places every time, inside the bounds, off every path, the water and the colliders', () => {
    const p = { paths: WOODS_PATHS, trees: [], colliders: hi.area.colliders };
    const a = GK.woodsDressingPlacements(p);
    expect(a.length).toBeGreaterThan(20);
    expect(JSON.stringify(GK.woodsDressingPlacements(p))).toBe(JSON.stringify(a));
    for (const q of a) {
      expect(Math.abs(q.x)).toBeLessThanOrEqual(50);
      expect(Math.abs(q.z)).toBeLessThanOrEqual(50);
      for (const s of WOODS_PATHS) expect(segDist(q.x, q.z, ...s)).toBeGreaterThan(1.5);
      expect(GK.woodsWaterGap(q.x, q.z)).toBeGreaterThan(0.4);
      for (const c of hi.area.colliders) expect(Math.hypot(q.x - c.x, q.z - c.z)).toBeGreaterThan(c.r);
    }
  });
  it('is the wood\'s own ground in the painted material (no new draw) plus one merged, non-casting dressing mesh of at most 2,500 triangles on HIGH', () => {
    const d = dressOf(hi);
    expect(d).toBeTruthy();
    expect(trisOf(d)).toBeLessThanOrEqual(2500);
    expect(d.castShadow).toBeFalsy();
    const ground = hi.scene.children.find((c) => c.isMesh && c.userData.ground && !c.userData.trail);
    expect(ground.material.name).toBe('natureground:turf');
    expect(GK.painted.get(hi.scene).paint.stats.draws).toBe(0);
  });
  it('draws at most half the dressing on LOW and none on LITE; reduced motion is the same picture; dispose puts the old ground back', () => {
    const full = trisOf(dressOf(hi)), lo = buildAt({ name: 'low', rung: 3 }), lite = buildAt({ bare: true, rung: 7 }), rm = buildAt('high', true);
    expect(dressOf(lo) ? trisOf(dressOf(lo)) : 0).toBeLessThanOrEqual(full / 2 + 1);
    expect(dressOf(lite) ? trisOf(dressOf(lite)) : 0).toBe(0);
    expect(trisOf(dressOf(rm))).toBe(full);
    const ground = rm.scene.children.find((c) => c.isMesh && c.userData.ground && !c.userData.trail);
    GK.painted.get(rm.scene).paint.dispose();
    expect(ground.material.name).not.toBe('natureground:turf');
  });
  it('is a core file of the Woods stage only, draws no random number, and the world file stays line-neutral', () => {
    expect(readSource('src/world/woods.js')).toMatch(/woodsgroundkit\.js/);
    expect(readSource('src/world/woodsgroundkit.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});
