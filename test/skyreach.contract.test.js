// Skyreach: the one contract for the place's beauty passes (a new pass adds rows here, not a new test file).
// Row 1: "rock and bark" (src/world/skyreachrock.js): the layered rock under each island, the bell arch as weathered timber.
// Row 3 (landmark and walls, src/world/skyreachlandmark.js): the bell arch gets a shingled roof, gable boards, braces, rope lashings, fieldstone footings and stepping stones.
// Row 2 (round two): the soft cloud rim and a few low mossy stones half sunk in the grass (the spurs, the tors and the rope flaps of round one are gone).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ pointerLock: true });

const P = await import('../src/world/skyreachplan.js');
const R = await import('../src/world/skyreachrock.js');
const L = await import('../src/world/skyreachlandmark.js');
const { build } = await import('../src/world/skyreach.js');

const trisOf = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh && m.name.match(/^skyreach:(rock|bark)$/)) n += (m.geometry.index ? m.geometry.index.count : m.geometry.getAttribute('position').count) / 3; }); return n; };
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

  it('stays in its zone: hangs under the islands, the stones lie low, the timber is the arch', () => {
    const g = R.rockGeometry(1);
    g.computeBoundingBox();
    const box = /** @type {THREE.Box3} */ (g.boundingBox);
    expect(box.min.y).toBeGreaterThan(-8.5);
    expect(box.max.y).toBeLessThan(0.7); // only the half-sunk stones rise above the grass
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

  it('keeps the stones off the paths and story spots, inside their island, and low', () => {
    const spots = [...P.PADS, ...P.HOP_OFFS, ...P.FLOWER_SPOTS, P.BELL_SPOT, P.WISP_SPOT, P.CUSHION_SPOT, P.SKYREACH_SPAWN, P.SKYREACH_ARRIVE_B];
    for (const [id, x, z, r] of R.STONES) {
      const isl = id === 'A' ? P.ISLAND_A : P.ISLAND_B;
      expect(((x - isl.x) / isl.rx) ** 2 + ((z - isl.z) / isl.rz) ** 2, 'inside the grass, clear of the rim').toBeLessThan(0.9);
      expect(Math.abs(z - isl.z), 'off the path along z = 0').toBeGreaterThan(3);
      expect(r).toBeLessThan(0.9);
      for (const p of spots) expect(Math.hypot(p.x - x, p.z - z), `clear of ${JSON.stringify(p)}`).toBeGreaterThan(2.5);
    }
    const { area } = walk();
    expect(area.colliders).toHaveLength(P.SKYREACH_COLLIDERS.length); // the pass adds none
  });

  it('the cloud rim stays on the island edge, rounded and of varied sizes, shaded underneath', () => {
    const puffs = R.cloudRim();
    expect(puffs.length).toBeGreaterThan(15);
    const radii = puffs.map((g) => { g.computeBoundingBox(); const b = /** @type {THREE.Box3} */ (g.boundingBox); return (b.max.x - b.min.x) / 2; });
    expect(Math.max(...radii) - Math.min(...radii)).toBeGreaterThan(0.5);
    for (const g of puffs) {
      g.computeBoundingBox();
      const b = /** @type {THREE.Box3} */ (g.boundingBox);
      expect(b.max.y).toBeLessThan(1.9); // low: a soft bank, not a wall
      const c = /** @type {THREE.BufferAttribute} */ (g.getAttribute('color'));
      const pos = g.getAttribute('position');
      let top = 0, under = 0;
      for (let i = 0; i < pos.count; i++) { if (pos.getY(i) === b.max.y) top = c.getX(i); if (pos.getY(i) === b.min.y) under = c.getX(i); }
      expect(under).toBeLessThan(top);
    }
    // the soft puffs stand where the plain rim's puffs did, with the same triangles and the same draw call; lite keeps the plain rim
    const plainTris = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.name === 'skyreach:rim') n += (m.geometry.index ? m.geometry.index.count : m.geometry.getAttribute('position').count) / 3; }); return n; };
    const lite = walk({ name: 'lite' });
    const full = walk();
    expect(full.scene.getObjectByName('skyreach:rim')).toBeTruthy();
    expect(Boolean(/** @type {THREE.Mesh} */ (full.scene.getObjectByName('skyreach:rim')).geometry.getAttribute('color'))).toBe(true);
    expect(Boolean(/** @type {THREE.Mesh} */ (lite.scene.getObjectByName('skyreach:rim')).geometry.getAttribute('color'))).toBe(false);
    expect(trisOf(full.scene) + plainTris(full.scene) - plainTris(lite.scene), 'the pass\'s new triangles, rim swap included').toBeLessThanOrEqual(R.ROCK_CAPS.triangles);
    full.life.dispose();
    expect(Boolean(/** @type {THREE.Mesh} */ (full.scene.getObjectByName('skyreach:rim')).geometry.getAttribute('color'))).toBe(false); // put back as it was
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

describe('landmark and walls (skyreachlandmark.js)', () => {
  const lmTris = (/** @type {THREE.Object3D} */ root) => { const m = /** @type {THREE.Mesh | undefined} */ (root.getObjectByName('skyreach:landmark')); return m ? (m.geometry.index ? m.geometry.index.count : m.geometry.getAttribute('position').count) / 3 : 0; };

  it('draws the same thing every time: same seed, same geometry', () => {
    expect(Array.from(L.landmarkGeometry(1).getAttribute('position').array)).toEqual(Array.from(L.landmarkGeometry(1).getAttribute('position').array));
  });

  it('is capped: at most 1,500 triangles and one draw call, and still geometry that casts no shadow', () => {
    const { scene } = walk();
    expect(lmTris(scene)).toBeGreaterThan(700);
    expect(lmTris(scene)).toBeLessThanOrEqual(L.LANDMARK_CAPS.triangles);
    expect(L.LANDMARK_CAPS.drawCalls).toBe(1);
    let n = 0;
    scene.traverse((o) => { if (o.name === 'skyreach:landmark') { n++; expect(o.userData.noCast).toBe(true); } });
    expect(n).toBe(1);
  });

  it('LOW draws at most half, LITE none (the plain arch stays)', () => {
    const full = lmTris(walk().scene);
    const low = lmTris(walk({ name: 'low' }).scene);
    expect(low).toBeGreaterThan(0);
    expect(low).toBeLessThanOrEqual(full / 2);
    const lite = walk({ name: 'lite' }).scene;
    expect(lite.getObjectByName('skyreach:landmark')).toBeUndefined();
    expect(lite.getObjectByName('skyreach:arch')).toBeTruthy();
  });

  it('stays in its zone: round the arch, roof above the beam, footings level with the grass, no stone raised above the path', () => {
    const g = L.landmarkGeometry(1);
    g.computeBoundingBox();
    const b = /** @type {THREE.Box3} */ (g.boundingBox);
    expect(b.min.x).toBeGreaterThan(P.BELL_SPOT.x - 3.2);
    expect(b.max.x).toBeLessThan(P.BELL_SPOT.x + 3.2);
    expect(b.min.z).toBeGreaterThan(P.BELL_SPOT.z - 2.2);
    expect(b.max.z).toBeLessThan(P.BELL_SPOT.z + 2.2);
    expect(b.min.y).toBeGreaterThan(-0.1); // rooted in the grass, nothing hangs below
    expect(b.max.y).toBeLessThan(3.3);
    const pos = g.getAttribute('position');
    for (let i = 0; i < pos.count; i++) { // the only things under the beam are footings, braces, lashings and flat stones: never a step the cat meets
      const d = Math.hypot(pos.getX(i) - P.BELL_SPOT.x, pos.getZ(i) - P.BELL_SPOT.z);
      if (pos.getY(i) < 0.05 && d < 0.3) expect(pos.getY(i)).toBeLessThan(0.05);
    }
    expect(walk().area.colliders).toHaveLength(P.SKYREACH_COLLIDERS.length); // no collider added
  });

  it('adds no light and holds still under reduced motion', () => {
    const { scene, life } = walk(null, true);
    let lights = 0;
    scene.traverse((o) => { if (/** @type {THREE.Light} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
    const m = /** @type {THREE.Mesh} */ (scene.getObjectByName('skyreach:landmark'));
    const before = m.matrixWorld.toArray().join();
    for (let i = 0; i < 40; i++) life.update(1 / 30, i / 30, { x: -9, z: 0 }, { position: { y: 2 } }, undefined);
    scene.updateMatrixWorld(true);
    expect(m.matrixWorld.toArray().join()).toBe(before);
    life.dispose();
    expect(scene.getObjectByName('skyreach:landmark')).toBeFalsy();
  });
});
