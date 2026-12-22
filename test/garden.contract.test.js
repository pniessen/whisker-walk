// The Secret Garden's contract rows. Beauty passes add rows here (not a new test file).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';

const { build, GARDEN_COLLIDERS, GARDEN_BOUNDS } = await import('../src/world/garden.js');
const K = await import('../src/world/natureground.js');
const GG = await import('../src/world/gardenground.js');

describe('Secret Garden: the painted ground (the shared nature kit, src/world/natureground*.js; gardenground.js)', () => {
  const scene = new THREE.Scene();
  build(scene);
  const lawn = /** @type {THREE.Mesh} */ (scene.getObjectByName('garden:ground'));
  const plan = { colliders: GARDEN_COLLIDERS, beds: [{ x: -4.2, z: -2.8 }, { x: -4.2, z: 3.0 }, { x: 4.2, z: -2.8 }, { x: 4.2, z: 3.0 }], trees: [{ x: -7, z: -6.6, s: 1.15 }, { x: 7.6, z: 6.4, s: 1 }, { x: 7.5, z: -3.2, s: 0.95 }], ring: { x: 6.6, z: -6.6, r: 1.7 }, fountain: { x: 0, z: 0, r: 1.3 }, bench: { x: 5.6, z: 5.4 }, wall: 10, half: GARDEN_BOUNDS.maxX };
  const recipe = GG.gardenGroundRecipe(plan);
  const bytes = K.paintBytes(recipe);
  const at = (/** @type {number} */ x, /** @type {number} */ z) => { const R = recipe.box, i = Math.floor(((x - R.minX) / (R.maxX - R.minX)) * bytes.w), j = Math.floor(((z - R.minZ) / (R.maxZ - R.minZ)) * bytes.h), o = (j * bytes.w + i) * 4; return [...bytes.data.slice(o, o + 4)]; };
  const lum = (/** @type {number[]} */ t) => t[0] + t[1] + t[2];

  it('paints the lawn itself, edge to edge (no new ground mesh, no flat path sheets), with the same bytes every time', () => {
    expect(lawn.material).toBeInstanceOf(K.PaintedGroundMaterial);
    expect(scene.children.filter((c) => c.name.startsWith('natureground'))).toEqual([]);
    expect(Math.max(bytes.w, bytes.h)).toBeLessThanOrEqual(1024);
    expect(recipe.box).toEqual({ minX: -11, maxX: 11, minZ: -11, maxZ: 11 });
    expect(K.paintBytes(GG.gardenGroundRecipe(plan)).data).toEqual(bytes.data);
    const flat = scene.children.filter((c) => c.isMesh && c.geometry.type === 'BoxGeometry' && Math.abs(c.position.y - 0.015) < 1e-6);
    expect(flat).toEqual([]); // the gravel paths were boxes laid on the lawn
  });

  it('keeps the gravel paths calm, pale and the clearest strip; the open lawn carries its own pattern', () => {
    for (const [x, z] of [[0, 6], [0, -6], [6, 0], [-6, 0], [2.05, 0]]) {
      const t = at(x, z);
      expect(t[3] / 255, `path ${x},${z}`).toBeLessThan(0.3);
      expect(lum(t), `path ${x},${z}`).toBeGreaterThan(lum(at(-6.5, 7.5)) + 60);
    }
    expect(at(-6.5, 7.5)[3] / 255).toBeGreaterThan(0.3);
  });

  it('strews stones, pebbles and tufts in the life: one mesh, same every time, inside the lawn, off paths and colliders, about half on LOW, none on LITE, the old lawn back on dispose', () => {
    const counts = /** @type {Record<string, number>} */ ({});
    for (const [name, tier] of /** @type {[string, unknown][]} */ ([['high', null], ['low', { name: 'low', rung: 3 }], ['lite', { name: 'low', label: 'lite', rung: 5 }]])) {
      const local = new THREE.Scene(), a2 = build(local);
      const life = a2.life({ scene: local, reducedMotion: true, tier });
      const d = /** @type {THREE.Mesh} */ (local.getObjectByName('natureground:dressing'));
      counts[name] = d?.isMesh ? d.geometry.attributes.position.count / 3 : 0;
      const ground = /** @type {THREE.Mesh} */ (local.getObjectByName('garden:ground'));
      expect(ground.material).toBeInstanceOf(K.PaintedGroundMaterial);
      life.dispose();
      expect(ground.material).not.toBeInstanceOf(K.PaintedGroundMaterial);
      expect(local.getObjectByName('natureground:dressing')).toBeUndefined();
    }
    expect(counts.high).toBeGreaterThan(300);
    expect(counts.high).toBeLessThan(2500); // the pass's budget
    expect(counts.low / counts.high).toBeGreaterThan(0.3);
    expect(counts.low / counts.high).toBeLessThan(0.7);
    expect(counts.lite).toBe(0);
    const a = GG.gardenDressingPlacements(plan), b = GG.gardenDressingPlacements(plan);
    expect(a).toEqual(b);
    expect(a.filter((p) => p.kind === 'tuft').length).toBeLessThanOrEqual(24);
    expect(a.filter((p) => p.kind === 'stone').length).toBeLessThanOrEqual(18);
    expect(a.filter((p) => p.kind === 'pebble').length).toBeLessThanOrEqual(80);
    for (const p of a) {
      expect(Math.abs(p.x)).toBeLessThan(GARDEN_BOUNDS.maxX);
      expect(Math.abs(p.z)).toBeLessThan(GARDEN_BOUNDS.maxZ);
      for (const c of GARDEN_COLLIDERS) expect(Math.hypot(p.x - c.x, p.z - c.z), `${p.kind} ${p.x},${p.z}`).toBeGreaterThan(c.r);
      expect(Math.abs(p.x) > 0.8 && Math.abs(p.z) > 0.8 || Math.hypot(p.x, p.z) < 1, `${p.kind} on a path ${p.x},${p.z}`).toBe(true);
    }
  });
});
