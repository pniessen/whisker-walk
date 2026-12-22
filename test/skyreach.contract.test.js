// Skyreach: the one contract for the place's beauty passes (a new pass adds rows here, not a new test file).
// Row 1: "rock and bark" (src/world/skyreachrock.js): the layered rock under each island, the tors on the rim, the bell arch as weathered timber.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ pointerLock: true });

const P = await import('../src/world/skyreachplan.js');
const R = await import('../src/world/skyreachrock.js');
const { build } = await import('../src/world/skyreach.js');

const trisOf = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh && m.name.match(/^skyreach:(rock|bark)$/)) n += m.geometry.getAttribute('position').count / 3; }); return n; };
const named = (/** @type {THREE.Object3D} */ root) => { /** @type {THREE.Mesh[]} */ const out = []; root.traverse((o) => { if (o.name === 'skyreach:rock' || o.name === 'skyreach:bark') out.push(/** @type {THREE.Mesh} */ (o)); }); return out; };
const walk = (tier = /** @type {any} */ (null), reducedMotion = false) => {
  const scene = new THREE.Scene();
  const area = build(scene);
  const life = area.life({ scene, tier, reducedMotion, player: null, audio: undefined, ground: null });
  return { scene, area, life };
};

describe('rock and bark (skyreachrock.js)', () => {
  it('draws the same thing every time: same seed, same geometry', () => {
    const a = R.rockGeometry(1).getAttribute('position').array;
    const b = R.rockGeometry(1).getAttribute('position').array;
    expect(Array.from(a)).toEqual(Array.from(b));
    expect(Array.from(R.barkGeometry().getAttribute('position').array)).toEqual(Array.from(R.barkGeometry().getAttribute('position').array));
  });

  it('is capped: at most 2,500 triangles and 2 draw calls on the full rung', () => {
    const { scene } = walk();
    expect(named(scene)).toHaveLength(2);
    expect(trisOf(scene)).toBeGreaterThan(1200);
    expect(trisOf(scene)).toBeLessThanOrEqual(R.ROCK_CAPS.triangles);
    expect(R.ROCK_CAPS.drawCalls).toBe(2);
  });

  it('LOW draws at most half, LITE none', () => {
    const full = trisOf(walk().scene);
    const low = trisOf(walk({ name: 'low' }).scene);
    expect(low).toBeGreaterThan(0);
    expect(low).toBeLessThanOrEqual(full / 2);
    expect(named(walk({ name: 'lite' }).scene)).toHaveLength(0);
    expect(R.rockDetail({ name: 'lite' })).toBe(0);
    expect(R.rockDetail({ rung: 3 })).toBe(0.5);
    expect(R.rockDetail(null)).toBe(1);
  });

  it('stays in its zone: hangs under the islands, the tors stand on the rim, the timber is the arch', () => {
    const g = R.rockGeometry(1);
    g.computeBoundingBox();
    const box = /** @type {THREE.Box3} */ (g.boundingBox);
    expect(box.min.y).toBeGreaterThan(-8.5);
    expect(box.max.y).toBeLessThan(3.2); // tors rise out of the rim, no higher
    expect(box.min.x).toBeGreaterThan(P.ISLAND_A.x - P.ISLAND_A.rx * 1.2);
    expect(box.max.x).toBeLessThan(P.ISLAND_B.x + P.ISLAND_B.rx * 1.2);
    expect(box.min.z).toBeGreaterThan(-P.ISLAND_A.rz * 1.2);
    expect(box.max.z).toBeLessThan(P.ISLAND_A.rz * 1.2);
    const bark = R.barkGeometry();
    bark.computeBoundingBox();
    const b = /** @type {THREE.Box3} */ (bark.boundingBox);
    expect(b.min.x).toBeGreaterThan(P.BELL_SPOT.x - 0.5);
    expect(b.max.x).toBeLessThan(P.BELL_SPOT.x + 0.5);
    expect(b.min.y).toBeGreaterThanOrEqual(-0.01);
    expect(b.max.y).toBeLessThan(2.6);
  });

  it('keeps off the paths and the story spots, and each tor stands on the rim colliders (no new collider)', () => {
    const spots = [...P.PADS, ...P.HOP_OFFS, ...P.FLOWER_SPOTS, P.BELL_SPOT, P.WISP_SPOT, P.CUSHION_SPOT, P.SKYREACH_SPAWN, P.SKYREACH_ARRIVE_B];
    const all = [
      ...R.torSpots(P.ISLAND_A, [38, 322, 100, 255, 165, 205]).map((s) => ({ s, isl: P.ISLAND_A })),
      ...R.torSpots(P.ISLAND_B, [35, 325, 125]).map((s) => ({ s, isl: P.ISLAND_B })),
    ];
    for (const { s, isl } of all) {
      expect(P.SKYREACH_COLLIDERS.some((c) => Math.hypot(c.x - s.x, c.z - s.z) < 0.01), 'on a rim puff').toBe(true);
      for (const p of spots) expect(Math.hypot(p.x - s.x, p.z - s.z), `clear of ${JSON.stringify(p)}`).toBeGreaterThan(4);
      expect(Math.abs(s.z - isl.z), 'off the path along z = 0').toBeGreaterThan(3);
    }
    const { area } = walk();
    expect(area.colliders).toHaveLength(P.SKYREACH_COLLIDERS.length); // the pass adds none
  });

  it('adds no light and casts no shadow', () => {
    const { scene } = walk();
    let lights = 0;
    scene.traverse((o) => { if (/** @type {THREE.Light} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
    for (const m of named(scene)) expect(m.userData.noCast).toBe(true);
  });

  it('holds still: nothing moves with the clock, so reduced motion shows the same frame', () => {
    const { scene, life } = walk(null, true);
    const before = named(scene).map((m) => m.matrixWorld.clone().toArray().join());
    for (let i = 0; i < 40; i++) life.update(1 / 30, i / 30, { x: -9, z: 0 }, { position: { y: 2 } }, undefined);
    scene.updateMatrixWorld(true);
    expect(named(scene).map((m) => m.matrixWorld.toArray().join())).toEqual(before);
    life.dispose();
    expect(named(scene)).toHaveLength(0);
  });
});
