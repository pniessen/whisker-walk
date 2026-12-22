// Skyreach's contract rows, one block per beauty pass. Big plants (skyreachtrees.js): spruce and alpenrose growing out of the rim's cloud bank, built with the nature kit.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ pointerLock: true });
const P = await import('../src/world/skyreachplan.js');
const { skyreachTreeSpots, addSkyreachTrees, TREE_SPREAD } = await import('../src/world/skyreachtrees.js');

const TRI_CAP = 2500;
const oval = (/** @type {{ x: number, z: number }} */ s) => {
  const isl = P.ISLANDS.reduce((best, i) => (Math.hypot(s.x - i.x, s.z - i.z) < Math.hypot(s.x - best.x, s.z - best.z) ? i : best));
  return { isl, k: Math.hypot((s.x - isl.x) / isl.rx, (s.z - isl.z) / isl.rz) };
};

function make(/** @type {unknown} */ tier = undefined, reducedMotion = false) {
  const scene = new THREE.Scene();
  const life = { update() {}, dispose() {} };
  const out = /** @type {any} */ (addSkyreachTrees({ scene, tier, reducedMotion }, life));
  return { scene, life: out };
}
const drawn = (/** @type {THREE.Object3D} */ root) => { /** @type {THREE.InstancedMesh[]} */ const m = []; root.traverse((o) => { if (/** @type {any} */ (o).isInstancedMesh) m.push(/** @type {THREE.InstancedMesh} */ (o)); }); return m; };
const matrices = (/** @type {THREE.Object3D} */ root) => drawn(root).map((m) => Array.from(m.instanceMatrix.array.slice(0, m.count * 16)));

describe('skyreach big plants', () => {
  it('the same seed gives the same plants', () => {
    expect(skyreachTreeSpots()).toEqual(skyreachTreeSpots());
    expect(matrices(make().scene)).toEqual(matrices(make().scene));
  });

  it('every plant stands on the rim, inside its zone', () => {
    for (const s of skyreachTreeSpots()) {
      const { k } = oval(s);
      expect(k).toBeGreaterThanOrEqual(TREE_SPREAD.min - 1e-9);
      expect(k).toBeLessThanOrEqual(TREE_SPREAD.max + 1e-9);
    }
  });

  it('none is on the path, a pad, a landing, a flower, Wisp, the bell or the cushion', () => {
    const keep = [...P.PADS, ...P.HOP_OFFS, ...P.FLOWER_SPOTS, P.BELL_SPOT, P.WISP_SPOT, P.CUSHION_SPOT, P.SKYREACH_SPAWN, P.ISLAND_A, P.ISLAND_B, P.SKYREACH_ARRIVE_B];
    for (const s of skyreachTreeSpots()) {
      for (const k of keep) if (!('rx' in k)) expect(Math.hypot(s.x - k.x, s.z - k.z)).toBeGreaterThan(4);
      const onPath = s.x > P.SKYREACH_SPAWN.x - 1 && s.x < P.PAD_A.x + 1 && Math.abs(s.z) < 3;
      expect(onPath).toBe(false);
    }
  });

  it('each stands in the rim of colliders (out of the cat\'s reach), not on the grass', () => {
    for (const s of skyreachTreeSpots()) {
      const near = P.SKYREACH_COLLIDERS.some((c) => Math.hypot(s.x - c.x, s.z - c.z) < 1.2);
      expect(near).toBe(true);
    }
  });

  it('counts and triangles are capped: at most two draws and 2,500 triangles', () => {
    const { life } = make();
    const parts = Object.values(life.trees);
    expect(parts.length).toBeLessThanOrEqual(2);
    expect(parts.reduce((n, p) => n + /** @type {any} */ (p).draws, 0)).toBeLessThanOrEqual(2);
    expect(parts.reduce((n, p) => n + /** @type {any} */ (p).count * /** @type {any} */ (p).trianglesEach, 0)).toBeLessThanOrEqual(TRI_CAP);
    expect(skyreachTreeSpots().length).toBeLessThanOrEqual(10);
  });

  it('LOW draws at most about half, LITE nothing', () => {
    const high = Object.values(make().life.trees).reduce((n, p) => n + /** @type {any} */ (p).count, 0);
    const low = Object.values(make('low').life.trees).reduce((n, p) => n + /** @type {any} */ (p).count, 0);
    expect(low).toBeLessThanOrEqual(Math.ceil(high * 0.6));
    expect(low).toBeLessThan(high);
    const lite = make('lite');
    expect(Object.values(lite.life.trees).reduce((n, p) => n + /** @type {any} */ (p).count, 0)).toBe(0);
    expect(drawn(lite.scene)).toHaveLength(0);
  });

  it('reduced motion holds one still frame', () => {
    const { scene, life } = make(undefined, true);
    const before = matrices(scene);
    life.update(0.1, 1, { x: 0, z: 0 });
    life.update(0.1, 9, { x: 1, z: 1 });
    expect(matrices(scene)).toEqual(before);
    life.dispose();
    expect(drawn(scene)).toHaveLength(0);
  });
});
