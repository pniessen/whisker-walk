// Skyreach: the one contract for the place's beauty passes (a new pass adds rows here, not a new test file).
// Row 1: "rock and bark" (src/world/skyreachrock.js): the layered rock under each island, the bell arch as weathered timber.
// Row 3 (birds and insects, src/world/skyreachwings.js): three swallows over the islands, three butterflies and a bee on the sky-flowers.
// Row 3 (landmark and walls, src/world/skyreachlandmark.js): the bell arch gets a shingled roof, gable boards, braces, rope lashings, fieldstone footings and stepping stones.
// Row 2 (round two): the soft cloud rim and a few low mossy stones half sunk in the grass (the spurs, the tors and the rope flaps of round one are gone).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ pointerLock: true });

const P = await import('../src/world/skyreachplan.js');
const R = await import('../src/world/skyreachrock.js');
const W = await import('../src/world/skyreachwings.js');
const L = await import('../src/world/skyreachlandmark.js');
const { build } = await import('../src/world/skyreach.js');
const F = await import('../src/world/skyreachfirst.js');
const { skyreachTreeSpots, addSkyreachTrees, TREE_SPREAD } = await import('../src/world/skyreachtrees.js');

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

describe('birds and insects (skyreachwings.js)', () => {
  const wingMeshes = (/** @type {THREE.Object3D} */ root) => { /** @type {THREE.Mesh[]} */ const out = []; root.traverse((o) => { if (o.name === 'skyreach:swallows:mesh' || o.name === 'skyreach:insects:mesh') out.push(/** @type {THREE.Mesh} */ (o)); }); return out; };
  const tris = (/** @type {THREE.Object3D} */ root) => wingMeshes(root).reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.getAttribute('position').count) / 3, 0);
  const frames = (/** @type {ReturnType<typeof walk>} */ w, n = 90) => { for (let i = 0; i < n; i++) w.life.update(1 / 30, i / 30, { x: -9, z: 0 }, { position: { y: 2 } }, undefined); w.scene.updateMatrixWorld(true); };

  it('is capped: 2 draw calls, at most 4,000 triangles, same seed same result', () => {
    const a = walk(), b = walk();
    expect(wingMeshes(a.scene)).toHaveLength(2);
    expect(W.WINGS_CAPS.drawCalls).toBe(2);
    expect(tris(a.scene)).toBeGreaterThan(2500);
    expect(tris(a.scene)).toBeLessThanOrEqual(W.WINGS_CAPS.triangles);
    frames(a); frames(b);
    expect(Array.from(wingMeshes(a.scene)[0].geometry.getAttribute('position').array)).toEqual(Array.from(wingMeshes(b.scene)[0].geometry.getAttribute('position').array));
    expect(Array.from(wingMeshes(a.scene)[1].geometry.getAttribute('position').array)).toEqual(Array.from(wingMeshes(b.scene)[1].geometry.getAttribute('position').array));
  });

  it('LOW draws at most half, LITE none', () => {
    const full = tris(walk().scene), low = tris(walk({ name: 'low' }).scene);
    expect(low).toBeGreaterThan(0);
    expect(low).toBeLessThanOrEqual(full / 2);
    expect(wingMeshes(walk({ name: 'lite' }).scene)).toHaveLength(0);
  });

  it('keeps the swallows over the islands and the insects on the sky-flowers, clear of the paths and colliders', () => {
    for (const s of W.SWALLOWS) {
      expect(s.y, 'high enough to clear the cat and the arch').toBeGreaterThan(2);
      expect(s.y).toBeLessThan(8);
      expect(s.x).toBeGreaterThan(P.SKYREACH_BOUNDS.minX);
      expect(s.x).toBeLessThan(P.SKYREACH_BOUNDS.maxX);
    }
    for (const i of W.INSECTS) {
      const near = P.FLOWER_SPOTS.some((f) => Math.hypot(f.x - i.x, f.z - i.z) < 1.2);
      expect(near, 'starts at a sky-flower').toBe(true);
      expect(i.y).toBeLessThan(1.4);
      expect(P.SKYREACH_COLLIDERS.some((c) => Math.hypot(c.x - i.x, c.z - i.z) < c.r + 1), 'off the rim').toBe(false);
    }
    expect(W.INSECTS.filter((i) => i.kind === 'butterfly').length).toBeLessThanOrEqual(6);
    expect(new Set(W.SWALLOWS.map((s) => s.x + ',' + s.z)).size).toBe(W.SWALLOWS.length);
    const { area } = walk();
    expect(area.colliders).toHaveLength(P.SKYREACH_COLLIDERS.length); // the pass adds none
  });

  it('adds no light and no shadow; reduced motion holds one steady frame; dispose takes them away', () => {
    const w = walk(null, true);
    let lights = 0;
    w.scene.traverse((o) => { if (/** @type {THREE.Light} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
    for (const m of wingMeshes(w.scene)) expect(m.userData.noCast).toBe(true);
    const snap = () => wingMeshes(w.scene).map((m) => Array.from(m.geometry.getAttribute('position').array).join());
    const before = snap();
    frames(w, 60);
    expect(snap()).toEqual(before);
    w.life.dispose();
    expect(wingMeshes(w.scene)).toHaveLength(0);
  });
});

// Row 3: big plants (src/world/skyreachtrees.js): spruce and alpenrose growing out of the rim's cloud bank, built with the nature kit.
const TRI_CAP = 2500;
const oval = (/** @type {{ x: number, z: number }} */ s) => {
  const isl = P.ISLANDS.reduce((best, i) => (Math.hypot(s.x - i.x, s.z - i.z) < Math.hypot(s.x - best.x, s.z - best.z) ? i : best));
  return { isl, k: Math.hypot((s.x - isl.x) / isl.rx, (s.z - isl.z) / isl.rz) };
};
function makeTrees(/** @type {unknown} */ tier = undefined, reducedMotion = false) {
  const scene = new THREE.Scene();
  const life = { update() {}, dispose() {} };
  const out = /** @type {any} */ (addSkyreachTrees({ scene, tier, reducedMotion }, life));
  return { scene, life: out };
}
const drawn = (/** @type {THREE.Object3D} */ root) => { /** @type {THREE.InstancedMesh[]} */ const m = []; root.traverse((o) => { if (/** @type {any} */ (o).isInstancedMesh) m.push(/** @type {THREE.InstancedMesh} */ (o)); }); return m; };
const matrices = (/** @type {THREE.Object3D} */ root) => drawn(root).map((m) => Array.from(m.instanceMatrix.array.slice(0, m.count * 16)));
const countOf = (/** @type {any} */ life) => Object.values(life.trees).reduce((n, p) => n + /** @type {any} */ (p).count, 0);

describe('big plants (skyreachtrees.js)', () => {
  it('the same seed gives the same plants', () => {
    expect(skyreachTreeSpots()).toEqual(skyreachTreeSpots());
    expect(matrices(makeTrees().scene)).toEqual(matrices(makeTrees().scene));
  });

  it('every plant stands on the rim, inside its zone', () => {
    for (const s of skyreachTreeSpots()) {
      const { k } = oval(s);
      expect(k).toBeGreaterThanOrEqual(TREE_SPREAD.min - 1e-9);
      expect(k).toBeLessThanOrEqual(TREE_SPREAD.max + 1e-9);
    }
  });

  it('none is on the path, a pad, a landing, a flower, Wisp, the bell or the cushion', () => {
    const keep = [...P.PADS, ...P.HOP_OFFS, ...P.FLOWER_SPOTS, P.BELL_SPOT, P.WISP_SPOT, P.CUSHION_SPOT, P.SKYREACH_SPAWN, P.SKYREACH_ARRIVE_B];
    for (const s of skyreachTreeSpots()) {
      for (const k of keep) expect(Math.hypot(s.x - k.x, s.z - k.z)).toBeGreaterThan(4);
      expect(s.x > P.SKYREACH_SPAWN.x - 1 && s.x < P.PAD_A.x + 1 && Math.abs(s.z) < 3).toBe(false);
    }
  });

  it('each stands in the rim of colliders (out of the cat\'s reach), not on the grass', () => {
    for (const s of skyreachTreeSpots()) expect(P.SKYREACH_COLLIDERS.some((c) => Math.hypot(s.x - c.x, s.z - c.z) < 1.2)).toBe(true);
  });

  it('counts and triangles are capped: at most two draws and 2,500 triangles', () => {
    const parts = Object.values(makeTrees().life.trees);
    expect(parts.length).toBeLessThanOrEqual(2);
    expect(parts.reduce((n, p) => n + /** @type {any} */ (p).draws, 0)).toBeLessThanOrEqual(2);
    expect(parts.reduce((n, p) => n + /** @type {any} */ (p).count * /** @type {any} */ (p).trianglesEach, 0)).toBeLessThanOrEqual(TRI_CAP);
    expect(skyreachTreeSpots().length).toBeLessThanOrEqual(10);
  });

  it('LOW draws at most about half, LITE nothing', () => {
    const high = countOf(makeTrees().life);
    const low = countOf(makeTrees('low').life);
    expect(low).toBeLessThanOrEqual(Math.ceil(high * 0.6));
    expect(low).toBeLessThan(high);
    const lite = makeTrees('lite');
    expect(countOf(lite.life)).toBe(0);
    expect(drawn(lite.scene)).toHaveLength(0);
  });

  it('reduced motion holds one still frame', () => {
    const { scene, life } = makeTrees(undefined, true);
    const before = matrices(scene);
    life.update(0.1, 1, { x: 0, z: 0 });
    life.update(0.1, 9, { x: 1, z: 1 });
    expect(matrices(scene)).toEqual(before);
    life.dispose();
    expect(drawn(scene)).toHaveLength(0);
  });
});

// Row 4: the first view (src/world/skyreachfirst.js): tussock clumps across the arrival meadow, stones along the path edge and round the first pad.
describe('first view (skyreachfirst.js)', () => {
  const meshes = (/** @type {THREE.Object3D} */ root) => { /** @type {THREE.Mesh[]} */ const out = []; root.traverse((o) => { if (o.name === 'skyreach:tussocks' || o.name === 'skyreach:pebbles') out.push(/** @type {THREE.Mesh} */ (o)); }); return out; };
  const tris = (/** @type {THREE.Object3D} */ root) => meshes(root).reduce((n, m) => n + m.geometry.getAttribute('position').count / 3, 0);
  const arrays = (/** @type {THREE.Object3D} */ root) => meshes(root).map((m) => Array.from(m.geometry.getAttribute('position').array));

  it('the same seed gives the same result', () => {
    expect(F.tussockSpots()).toEqual(F.tussockSpots());
    expect(F.stoneSpots()).toEqual(F.stoneSpots());
    expect(arrays(walk().scene)).toEqual(arrays(walk().scene));
  });

  it('is capped: 2 draw calls, at most 1,500 triangles', () => {
    const { scene } = walk();
    expect(meshes(scene)).toHaveLength(2);
    expect(F.FIRST_CAPS.drawCalls).toBe(2);
    expect(tris(scene)).toBeGreaterThan(900);
    expect(tris(scene)).toBeLessThanOrEqual(F.FIRST_CAPS.triangles);
  });

  it('keeps inside its zone and off the path, the pads, the story spots, the stones and the rim', () => {
    const keep = [...P.PADS, ...P.HOP_OFFS, ...P.FLOWER_SPOTS, P.WISP_SPOT, P.BELL_SPOT, P.CUSHION_SPOT];
    for (const t of F.tussockSpots()) {
      expect(t.x).toBeGreaterThanOrEqual(F.TUSSOCK_ZONE.minX - 1);
      expect(t.x).toBeLessThanOrEqual(F.TUSSOCK_ZONE.maxX + 1);
      expect(Math.abs(t.z), 'off the path').toBeGreaterThan(F.PATH_HALF + 0.9);
      expect(Math.hypot(t.x / P.ISLAND_A.rx, t.z / P.ISLAND_A.rz), 'clear of the rim').toBeLessThan(0.95);
      for (const k of keep) expect(Math.hypot(t.x - k.x, t.z - k.z)).toBeGreaterThan(1.2);
      expect(t.h).toBeLessThan(0.9);
    }
    for (const s of F.stoneSpots()) {
      expect(s.r).toBeLessThan(0.3);
      expect(P.PADS.every((p) => Math.hypot(p.x - s.x, p.z - s.z) > p.r + 0.2), 'off the pad discs').toBe(true);
      expect(Math.abs(s.z) > F.PATH_HALF + 0.05 || s.x > P.PAD_A.x, 'off the path').toBe(true);
      expect(P.SKYREACH_COLLIDERS.some((c) => Math.hypot(c.x - s.x, c.z - s.z) < c.r + s.r)).toBe(false);
    }
    expect(walk().area.colliders).toHaveLength(P.SKYREACH_COLLIDERS.length); // the pass adds none
  });

  it('LOW draws at most half, LITE none', () => {
    const full = tris(walk().scene), low = tris(walk({ name: 'low' }).scene);
    expect(low).toBeGreaterThan(0);
    expect(low).toBeLessThanOrEqual(full / 2);
    expect(meshes(walk({ name: 'lite' }).scene)).toHaveLength(0);
  });

  it('adds no light and no shadow; reduced motion holds one steady frame; dispose takes it away', () => {
    const w = walk(null, true);
    let lights = 0;
    w.scene.traverse((o) => { if (/** @type {THREE.Light} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
    for (const m of meshes(w.scene)) expect(m.userData.noCast).toBe(true);
    const before = arrays(w.scene);
    for (let i = 0; i < 40; i++) w.life.update(1 / 30, i / 30, { x: -9, z: 0 }, { position: { y: 2 } }, undefined);
    expect(arrays(w.scene)).toEqual(before);
    w.life.dispose();
    expect(meshes(w.scene)).toHaveLength(0);
  });

  // Row 4 (round two): wind and motion. The same tussocks sway in the kit's gusts through their material; nothing new is drawn.
  it('wind: the tussocks sway with the clock, the pebbles do not, and reduced motion holds one still frame', () => {
    const key = (/** @type {THREE.Scene} */ sc, /** @type {string} */ n) => /** @type {THREE.Mesh} */ (sc.getObjectByName(n)).material.customProgramCacheKey();
    const step = (/** @type {any} */ w, /** @type {number} */ t) => w.life.update(1 / 30, t, { x: -9, z: 0 }, { position: { y: 2 } }, undefined);
    const w = walk();
    expect(key(w.scene, 'skyreach:tussocks')).toContain('grasswind');
    expect(key(w.scene, 'skyreach:pebbles')).not.toContain('grasswind');
    expect(meshes(w.scene)).toHaveLength(2); // no new draw call
    const fv = /** @type {any} */ (w.life).firstView;
    step(w, 1);
    const t1 = fv.wind.uniforms.uTime.value;
    step(w, 9);
    expect(fv.wind.uniforms.uTime.value).not.toBe(t1);
    const r = walk(null, true), rv = /** @type {any} */ (r.life).firstView, t0 = rv.wind.uniforms.uTime.value;
    step(r, 1); step(r, 9);
    expect(rv.wind.uniforms.uTime.value).toBe(t0);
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

// Row 4: light and color (src/world/skyreachlight.js): soft sun swathes, contact shade under the stand, the stones and the arch, the path's worn centre, one decal mesh.
const LT = await import('../src/world/skyreachlight.js');
describe('light and color (skyreachlight.js)', () => {
  const lightMesh = (/** @type {THREE.Object3D} */ root) => /** @type {THREE.Mesh | undefined} */ (root.getObjectByName('skyreach:light'));
  const trisL = (/** @type {THREE.Mesh | undefined} */ m) => (m ? m.geometry.getAttribute('position').count / 3 : 0);
  const SPOTS = skyreachTreeSpots();

  it('same seed, same result; one draw call, at most 500 triangles, no light, no shadow', () => {
    const a = walk(), b = walk();
    expect(Array.from(lightMesh(a.scene)?.geometry.getAttribute('position').array ?? [])).toEqual(Array.from(lightMesh(b.scene)?.geometry.getAttribute('position').array ?? []));
    expect(trisL(lightMesh(a.scene))).toBeGreaterThan(300);
    expect(trisL(lightMesh(a.scene))).toBeLessThanOrEqual(LT.LIGHT_CAPS.triangles);
    expect(LT.LIGHT_CAPS.drawCalls).toBe(1);
    const meshes = []; a.scene.traverse((o) => { if (o.name === 'skyreach:light') meshes.push(o); });
    expect(meshes).toHaveLength(1);
    expect(/** @type {THREE.Mesh} */ (meshes[0]).userData.noCast).toBe(true);
    let lights = 0; a.scene.traverse((o) => { if (/** @type {THREE.Light} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
  });

  it('stays inside the islands, a hair above the grass, and no piece is a hard-edged one (alpha is nothing at the rim of each)', () => {
    const g = /** @type {THREE.Mesh} */ (lightMesh(walk().scene)).geometry;
    const pos = g.getAttribute('position'), col = g.getAttribute('color');
    expect(col.itemSize).toBe(4);
    let soft = 0;
    for (let i = 0; i < pos.count; i++) {
      expect(pos.getY(i)).toBeGreaterThan(0.03);
      expect(pos.getY(i)).toBeLessThan(0.1);
      expect(P.ISLANDS.some((isl) => ((pos.getX(i) - isl.x) / isl.rx) ** 2 + ((pos.getZ(i) - isl.z) / isl.rz) ** 2 < 1.02) || pos.getX(i) < P.PAD_A.x + 1, 'over cloud, not open air').toBe(true);
      if (col.getW(i) === 0) soft++;
    }
    expect(soft, 'most vertices are the faded edge').toBeGreaterThan(pos.count / 2);
  });

  it('shade under the stand lies inboard of the rim and off the path, pads and story spots', () => {
    const pieces = LT.lightPieces(SPOTS);
    expect(pieces.length).toBeGreaterThan(30);
    const stand = pieces.filter((p) => p.a === 0.5);
    expect(stand).toHaveLength(SPOTS.length);
    for (const p of stand) {
      const cx = p.pts.filter((_, i) => i % 3 === 0).reduce((s, v) => s + v, 0) / (p.pts.length / 3);
      const cz = p.pts.filter((_, i) => i % 3 === 1).reduce((s, v) => s + v, 0) / (p.pts.length / 3);
      expect(Math.abs(cz) < 2.5 && cx > P.SKYREACH_SPAWN.x && cx < P.PAD_A.x + 2, 'off the path').toBe(false);
      for (const k of [...P.PADS, ...P.FLOWER_SPOTS, P.BELL_SPOT, P.WISP_SPOT, P.CUSHION_SPOT]) expect(Math.hypot(cx - k.x, cz - k.z)).toBeGreaterThan(1.5);
    }
  });

  it('LOW draws at most half, LITE none', () => {
    const full = trisL(lightMesh(walk().scene));
    const low = trisL(lightMesh(walk({ name: 'low' }).scene));
    expect(low).toBeGreaterThan(0);
    expect(low).toBeLessThanOrEqual(full / 2);
    expect(lightMesh(walk({ name: 'lite' }).scene)).toBeUndefined();
  });

  it('holds still under reduced motion, and dispose takes it away', () => {
    const { scene, life } = walk(null, true);
    const m = /** @type {THREE.Mesh} */ (lightMesh(scene));
    const before = Array.from(m.geometry.getAttribute('position').array).join();
    for (let i = 0; i < 30; i++) life.update(1 / 30, i / 30, { x: -9, z: 0 }, { position: { y: 2 } }, undefined);
    expect(Array.from(m.geometry.getAttribute('position').array).join()).toBe(before);
    life.dispose();
    expect(lightMesh(scene)).toBeUndefined();
  });
});

// Row 7: nature corners (src/world/skyreachcorners.js): a fallen spruce log with bracket fungi, a lichen boulder with a cushion plant, a skylark's nest; kit ferns.
describe('nature corners (skyreachcorners.js)', () => {
  const NC = /** @type {Promise<typeof import('../src/world/skyreachcorners.js')>} */ (import('../src/world/skyreachcorners.js'));
  const find = (/** @type {THREE.Object3D} */ root) => { /** @type {THREE.Mesh[]} */ const out = []; root.traverse((o) => { if (/^skyreach:corner/.test(o.name) && /** @type {THREE.Mesh} */ (o).isMesh) out.push(/** @type {THREE.Mesh} */ (o)); }); return out; };
  const triOf = (/** @type {THREE.Mesh} */ m) => (m.geometry.index ? m.geometry.index.count : m.geometry.getAttribute('position').count) / 3 * (/** @type {THREE.InstancedMesh} */ (m).isInstancedMesh ? /** @type {THREE.InstancedMesh} */ (m).count : 1);
  const all = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { if ((o.name === 'skyreach:corners' || o.parent?.name === 'skyreach:corner-ferns' || o.name === 'skyreach:corner-ferns') && /** @type {THREE.Mesh} */ (o).isMesh) n += triOf(/** @type {THREE.Mesh} */ (o)); }); return n; };
  const draws = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { if ((o.name === 'skyreach:corners' || o.parent?.name === 'skyreach:corner-ferns' || o.name === 'skyreach:corner-ferns') && /** @type {THREE.Mesh} */ (o).isMesh) n++; }); return n; };

  it('the same seed gives the same result', async () => {
    const N = await NC;
    const a = Array.from(N.cornerGeometry(1).getAttribute('position').array);
    expect(Array.from(N.cornerGeometry(1).getAttribute('position').array)).toEqual(a);
    expect(N.cornerSpots()).toEqual(N.cornerSpots());
  });

  it('is capped: at most 2 draw calls and 2,500 triangles in all (ferns included)', async () => {
    const N = await NC;
    const { scene } = walk();
    expect(draws(scene)).toBeLessThanOrEqual(N.CORNER_CAPS.drawCalls);
    expect(all(scene)).toBeGreaterThan(800);
    expect(all(scene)).toBeLessThanOrEqual(N.CORNER_CAPS.triangles);
  });

  it('stays inside the island, off the path, the pads, the story spots, the first view\'s stones and the rim, and adds only its five solid circles', async () => {
    const N = await NC;
    const keep = [...P.PADS, ...P.HOP_OFFS, ...P.FLOWER_SPOTS, P.WISP_SPOT, P.BELL_SPOT, P.CUSHION_SPOT, P.SKYREACH_SPAWN];
    for (const s of N.cornerSpots()) {
      expect(Math.abs(s.z) - s.r, 'off the path').toBeGreaterThan(F.PATH_HALF + 0.3);
      expect(Math.hypot(s.x / P.ISLAND_A.rx, s.z / P.ISLAND_A.rz), 'clear of the rim').toBeLessThan(0.8);
      for (const k of keep) expect(Math.hypot(s.x - k.x, s.z - k.z) - s.r).toBeGreaterThan(0.6);
    }
    // the corners are solid: three 0.35 m circles along the log (so the cat cannot stand in it), two 0.5 m circles on the boulder
    const mine = P.SKYREACH_COLLIDERS.filter((c) => N.cornerSpots().some((s) => Math.hypot(c.x - s.x, c.z - s.z) < 0.6 && (c.r === 0.35 || c.r === 0.5)));
    expect(mine.filter((c) => c.r === 0.35)).toHaveLength(3);
    expect(mine.filter((c) => c.r === 0.5)).toHaveLength(2);
    expect(walk().area.colliders).toHaveLength(P.SKYREACH_COLLIDERS.length);
  });

  it('LOW draws at most half, LITE none', () => {
    const full = all(walk().scene), low = all(walk({ name: 'low' }).scene);
    expect(low).toBeGreaterThan(0);
    expect(low).toBeLessThanOrEqual(full / 2);
    expect(find(walk({ name: 'lite' }).scene).filter((m) => triOf(m) > 0)).toHaveLength(0);
  });

  it('adds no light and no shadow; reduced motion holds one steady frame; dispose takes it away', () => {
    const w = walk(null, true);
    let lights = 0;
    w.scene.traverse((o) => { if (/** @type {THREE.Light} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
    const m = /** @type {THREE.Mesh} */ (w.scene.getObjectByName('skyreach:corners'));
    expect(m.userData.noCast).toBe(true);
    const before = Array.from(m.geometry.getAttribute('position').array).join();
    for (let i = 0; i < 30; i++) w.life.update(1 / 30, i / 30, { x: -9, z: 0 }, { position: { y: 2 } }, undefined);
    expect(Array.from(m.geometry.getAttribute('position').array).join()).toBe(before);
    w.life.dispose();
    expect(w.scene.getObjectByName('skyreach:corners')).toBeUndefined();
    expect(w.scene.getObjectByName('skyreach:corner-ferns')).toBeUndefined();
  });
});

// Row 4: ground texture (src/world/skyreachground.js): the nature kit's painted meadow on both grass tops, and a sprinkle of granite stones, pebbles and tufts.
describe('ground texture (skyreachground.js)', () => {
  const G = /** @type {Promise<typeof import('../src/world/skyreachground.js')>} */ (import('../src/world/skyreachground.js'));
  const dressOf = (/** @type {THREE.Scene} */ scene) => /** @type {THREE.Mesh[]} */ (scene.children.filter((o) => o.name === 'natureground:dressing' && /** @type {THREE.Mesh} */ (o).isMesh));
  const trisIn = (/** @type {THREE.Mesh} */ m) => m.geometry.getAttribute('position').count / 3;

  it('paints the grass tops with the kit and hides the flat path strip; the old look comes back on dispose', () => {
    const { scene, life } = walk();
    const grass = /** @type {THREE.Mesh} */ (scene.getObjectByName('skyreach:grass'));
    expect(/** @type {THREE.Material} */ (grass.material).name).toBe('natureground:meadow');
    expect(String(/** @type {THREE.Material} */ (grass.material).customProgramCacheKey())).toContain('skyshade'); // the cloud shadows still reach it
    expect(/** @type {THREE.Object3D} */ (scene.getObjectByName('skyreach:path')).visible).toBe(false);
    life.dispose();
    expect(/** @type {THREE.Material} */ (grass.material).name).not.toBe('natureground:meadow');
    expect(/** @type {THREE.Object3D} */ (scene.getObjectByName('skyreach:path')).visible).toBe(true);
  });

  it('same seed, same places; inside the islands, off the path, pads, story spots and colliders; counts capped', async () => {
    const { skyreachDressingPlacements, rimDist, GROUND_CAPS, SKYREACH_PATHS } = await G;
    const a = skyreachDressingPlacements();
    expect(a).toEqual(skyreachDressingPlacements());
    expect(a.length).toBeGreaterThan(30);
    const tris = a.reduce((n, p) => n + (p.kind === 'tuft' ? 54 : p.kind === 'stone' ? 21 : 6), 0);
    expect(tris).toBeLessThanOrEqual(2500);
    expect(a.filter((p) => p.kind === 'tuft').length).toBeLessThanOrEqual(GROUND_CAPS.tufts);
    const seg = SKYREACH_PATHS[0].segs[0];
    for (const p of a) {
      expect(rimDist(p.x, p.z)).toBeGreaterThan(2);
      expect(Math.abs(p.z)).toBeGreaterThan(0.8 + (seg[1] === 0 && p.x > seg[0] && p.x < seg[2] ? 0 : -0.8));
      for (const pad of P.PADS) expect(Math.hypot(p.x - pad.x, p.z - pad.z)).toBeGreaterThan(pad.r);
      for (const f of P.FLOWER_SPOTS) expect(Math.hypot(p.x - f.x, p.z - f.z)).toBeGreaterThan(1.2);
      expect(Math.hypot(p.x - P.BELL_SPOT.x, p.z - P.BELL_SPOT.z)).toBeGreaterThan(1.8);
      for (const c of P.SKYREACH_COLLIDERS) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r);
    }
  });

  it('one draw call; LOW draws about half, LITE none; reduced motion is the same frame', () => {
    const full = dressOf(walk().scene);
    expect(full).toHaveLength(1);
    const high = trisIn(full[0]);
    expect(high).toBeGreaterThan(0);
    expect(high).toBeLessThanOrEqual(2500);
    const low = dressOf(walk({ name: 'low' }).scene);
    expect(low).toHaveLength(1);
    expect(trisIn(low[0])).toBeLessThanOrEqual(high * 0.6);
    expect(trisIn(low[0])).toBeLessThan(high);
    expect(dressOf(walk({ name: 'lite', label: 'lite', rung: 5, shadows: false }).scene).every((m) => trisIn(m) === 0)).toBe(true);
    const still = walk(null, true);
    const before = Array.from(dressOf(still.scene)[0].geometry.getAttribute('position').array);
    still.life.update(0.1, 5, { x: 0, z: 0 }, /** @type {any} */ ({ position: { y: 1 } }));
    still.life.update(0.1, 50, { x: 3, z: 1 }, /** @type {any} */ ({ position: { y: 1 } }));
    expect(Array.from(dressOf(still.scene)[0].geometry.getAttribute('position').array)).toEqual(before);
  });
});

// Row 3: undergrowth (src/world/skyreachundergrowth.js): an alpine meadow and harebells on the banks beside the path, built with the nature kit.
const U = await import('../src/world/skyreachundergrowth.js');

describe('undergrowth (skyreachundergrowth.js)', () => {
  const meshesOf = (/** @type {THREE.Object3D} */ root) => { /** @type {THREE.InstancedMesh[]} */ const m = []; root.traverse((o) => { if (/** @type {any} */ (o).isInstancedMesh && o.parent?.name.match(/^natureplant:(meadow|flowers)/)) m.push(/** @type {THREE.InstancedMesh} */ (o)); }); return m; };
  const mats = (/** @type {THREE.Object3D} */ root) => meshesOf(root).map((m) => Array.from(m.instanceMatrix.array.slice(0, m.count * 16)));
  const stats = (/** @type {any} */ life) => /** @type {{ count: number, trianglesEach: number, draws: number }[]} */ (life.undergrowth);
  const all = () => [...U.undergrowthTufts(), ...U.harebellSpots()];

  it('the same seed gives the same places and the same plants', () => {
    expect(U.undergrowthTufts()).toEqual(U.undergrowthTufts());
    expect(U.harebellSpots()).toEqual(U.harebellSpots());
    expect(mats(walk().scene)).toEqual(mats(walk().scene));
    expect(U.undergrowthTufts().length).toBeGreaterThan(10);
    expect(U.harebellSpots().length).toBeGreaterThan(2);
  });

  it('every plant is on island A, off the path, the spawn, the pad, Wisp, the flowers, the stones and the colliders', () => {
    const keep = [...P.PADS, ...P.FLOWER_SPOTS, P.WISP_SPOT, P.SKYREACH_SPAWN];
    for (const s of all()) {
      expect(P.insideIsland(P.ISLAND_A, s.x, s.z)).toBe(true);
      expect(Math.abs(s.z) < 1.9 && s.x < P.PAD_A.x + 2.5).toBe(false);
      for (const k of keep) expect(Math.hypot(s.x - k.x, s.z - k.z)).toBeGreaterThan(1.5);
      for (const st of R.STONES) if (st[0] === 'A') expect(Math.hypot(s.x - /** @type {number} */ (st[1]), s.z - /** @type {number} */ (st[2]))).toBeGreaterThan(/** @type {number} */ (st[3]));
      for (const c of P.SKYREACH_COLLIDERS) expect(Math.hypot(s.x - c.x, s.z - c.z)).toBeGreaterThan(c.r);
    }
  });

  it('counts are capped: at most two draws and 2,500 triangles', () => {
    const parts = stats(walk().life);
    expect(parts.length).toBeLessThanOrEqual(2);
    expect(parts.reduce((n, p) => n + p.draws, 0)).toBeLessThanOrEqual(U.UNDERGROWTH_CAPS.drawCalls);
    expect(parts.reduce((n, p) => n + p.count * p.trianglesEach, 0)).toBeLessThanOrEqual(U.UNDERGROWTH_CAPS.triangles);
    expect(parts.reduce((n, p) => n + p.count, 0)).toBeGreaterThan(20);
  });

  it('LOW draws at most about half, LITE nothing', () => {
    const n = (/** @type {any} */ life) => stats(life).reduce((s, p) => s + p.count, 0);
    const high = n(walk().life);
    const low = n(walk('low').life);
    expect(low).toBeLessThanOrEqual(Math.ceil(high * 0.6));
    expect(low).toBeLessThan(high);
    const lite = walk('lite');
    expect(n(lite.life)).toBe(0);
    expect(meshesOf(lite.scene)).toHaveLength(0);
  });

  it('reduced motion holds one still frame, and dispose takes it all away', () => {
    const { scene, life } = walk(null, true);
    const before = mats(scene);
    expect(before.length).toBe(2);
    life.update(0.1, 1, { x: 0, z: 0 });
    life.update(0.1, 9, { x: 1, z: 1 });
    expect(mats(scene)).toEqual(before);
    life.dispose();
    expect(meshesOf(scene)).toHaveLength(0);
  });
});

// Row 5: water and weather (src/world/skyreachweather.js): the spruce's winged seeds, made with the nature kit, one draw.
const WX = await import('../src/world/skyreachweather.js');
describe('water and weather (skyreachweather.js)', () => {
  const pieces = (/** @type {THREE.Object3D} */ root) => { /** @type {THREE.Mesh[]} */ const out = []; root.traverse((o) => { if ((o.name === 'naturewater:drift') && /** @type {THREE.Mesh} */ (o).isMesh) out.push(/** @type {THREE.Mesh} */ (o)); }); return out; };
  const tris = (/** @type {THREE.Object3D} */ root) => pieces(root).reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count : m.geometry.getAttribute('position').count) / 3, 0);

  it('same seed, same result; one draw call, at most 2,500 triangles, no light', () => {
    const a = walk(), b = walk();
    expect(pieces(a.scene)).toHaveLength(1);
    expect(WX.WEATHER_CAPS.drawCalls).toBe(1);
    expect(tris(a.scene)).toBeGreaterThan(100);
    expect(tris(a.scene)).toBeLessThanOrEqual(WX.WEATHER_CAPS.triangles);
    expect(pieces(a.scene).map((m) => Array.from(m.geometry.getAttribute('position').array).join())).toEqual(pieces(b.scene).map((m) => Array.from(m.geometry.getAttribute('position').array).join()));
    let lights = 0; a.scene.traverse((o) => { if (/** @type {THREE.Light} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
  });

  it('the seeds come from over the grass, and no collider is added', () => {
    const src = WX.weatherSources();
    expect(src.length).toBeGreaterThan(3);
    for (const s of src) expect(P.ISLANDS.some((i) => ((s.x - i.x) / i.rx) ** 2 + ((s.z - i.z) / i.rz) ** 2 < 1.2), 'at an island').toBe(true);
    expect(walk().area.colliders).toHaveLength(P.SKYREACH_COLLIDERS.length); // no collider added
  });

  it('LOW draws at most half, LITE none', () => {
    const full = tris(walk().scene), low = tris(walk({ name: 'low' }).scene);
    expect(low).toBeGreaterThan(0);
    expect(low).toBeLessThanOrEqual(full / 2 + 1);
    expect(pieces(walk({ name: 'lite' }).scene)).toHaveLength(0);
  });

  it('holds still under reduced motion, and dispose takes it away', () => {
    const { scene, life } = walk(null, true);
    const key = () => pieces(scene).map((m) => Array.from(m.geometry.getAttribute('position').array).join()).join('|');
    const before = key();
    for (let i = 0; i < 30; i++) life.update(1 / 30, i / 30, { x: -9, z: 0 }, { position: { y: 2 } }, undefined);
    expect(key()).toBe(before);
    life.dispose();
    expect(pieces(scene)).toHaveLength(0);
  });
});
