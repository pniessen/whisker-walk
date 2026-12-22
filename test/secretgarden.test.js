import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { DEN_SPOTS, DEN_CAMERA_WEDGE, clearsCamera } from '../src/den.js';
import { CATALOG, createProgression } from '../src/progression.js';
import { AREA_LOADERS, AREA_ENTRY_MODULES } from '../src/world/areas.js';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const { build: buildDen, DEN_FIXTURES } = await import('../src/world/den.js');
const { build: buildGarden, createGardenLife, GARDEN_COLLIDERS, GARDEN_SPAWN, GARDEN_FLAP, GARDEN_BOUNDS, GARDEN_CAMERA_WEDGE, GARDEN_HOP, GARDEN_HOMES, hideawayCats, hideawayPlan } = await import('../src/world/garden.js');
const { createGardenTrees, GARDEN_TREE_PLAN } = await import('../src/world/gardentrees.js');
const { DEN_FLAP, DEN_IVY, DEN_HOP, inFlap } = await import('../src/world/denflap.js');

const CAT_RADIUS = 0.35;
const STEP = 0.25;

function walkable(area) {
  const { minX, maxX, minZ, maxZ } = area.bounds;
  const nx = Math.round((maxX - minX) / STEP) + 1;
  const nz = Math.round((maxZ - minZ) / STEP) + 1;
  const at = (i, j) => i * nz + j;
  const open = new Uint8Array(nx * nz);
  const seen = new Uint8Array(nx * nz);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const x = minX + i * STEP, z = minZ + j * STEP;
    open[at(i, j)] = area.colliders.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + CAT_RADIUS) ? 1 : 0;
  }
  const si = Math.round((area.spawn.x - minX) / STEP);
  const sj = Math.round((area.spawn.z - minZ) / STEP);
  const stack = [];
  if (open[at(si, sj)]) { seen[at(si, sj)] = 1; stack.push([si, sj]); }
  while (stack.length) {
    const [i, j] = stack.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di, c = j + dj;
      if (a < 0 || c < 0 || a >= nx || c >= nz) continue;
      if (open[at(a, c)] && !seen[at(a, c)]) { seen[at(a, c)] = 1; stack.push([a, c]); }
    }
  }
  return {
    spawnOpen: open[at(si, sj)] === 1,
    open: open.reduce((s, v) => s + v, 0),
    joined: seen.reduce((s, v) => s + v, 0),
    reaches(x, z, range) {
      const span = Math.ceil(range / STEP);
      const ci = Math.round((x - minX) / STEP), cj = Math.round((z - minZ) / STEP);
      for (let i = ci - span; i <= ci + span; i++) for (let j = cj - span; j <= cj + span; j++) {
        if (i < 0 || j < 0 || i >= nx || j >= nz || !seen[at(i, j)]) continue;
        if (Math.hypot(minX + i * STEP - x, minZ + j * STEP - z) <= range) return true;
      }
      return false;
    },
  };
}

describe('the den\'s hidden flap', () => {
  const allDressers = Object.fromEntries(DEN_SPOTS.map((s) => [s.id, 'dresser']));
  for (const [name, placed] of [['empty', {}], ['every anchor holding the widest piece', allDressers]]) {
    it(`can be reached from the spawn with ${name}`, () => {
      const den = buildDen(new THREE.Scene(), { placed });
      const nav = walkable(den);
      expect(nav.spawnOpen).toBe(true);
      // she must be able to stand inside the flap's circle (the cat stops at |x| 8)
      expect(nav.reaches(DEN_FLAP.x, DEN_FLAP.z, DEN_FLAP.r - 0.02)).toBe(true);
      // and every anchor spot is still approachable (the ivy pot took nothing away)
      for (const spot of DEN_SPOTS) expect(nav.reaches(spot.x, spot.z, 1.4), spot.id).toBe(true);
    });
  }
  it('is behind an ivy pot that is a solid circle, short and clear of the camera wedge', () => {
    const den = buildDen(new THREE.Scene(), {});
    expect(den.colliders.some((c) => c.x === DEN_IVY.x && c.z === DEN_IVY.z && c.r === DEN_IVY.r)).toBe(true);
    const fx = DEN_FIXTURES.find((f) => f.id === 'ivy-flap');
    expect(fx).toBeTruthy();
    expect(clearsCamera(fx.x, fx.z, DEN_IVY.r, fx.h)).toBe(true);
    expect(Math.abs(DEN_FLAP.x - DEN_CAMERA_WEDGE.halfWidth)).toBeGreaterThan(0);
  });
  it('is not noticed from across the room, and the den still builds the same room around it', () => {
    const scene = new THREE.Scene();
    const den = buildDen(scene, {});
    const life = den.life({ reducedMotion: true, hop: () => { throw new Error('no hop from the spawn'); } });
    life.update(0.016, 1, { x: den.spawn.x, z: den.spawn.z });
    const glow = scene.children.find((c) => c.isMesh && c.material.transparent && c.geometry.parameters?.radius === 0.05);
    expect(glow.visible).toBe(false); // hidden until she is near
    life.update(0.5, 1, { x: -7.6, z: -1.7 });
    life.update(0.5, 2, { x: -7.6, z: -1.7 });
    expect(glow.visible).toBe(true); // a tiny glow hints it when she is close
  });
});

describe('the Secret Garden', () => {
  const scene = new THREE.Scene();
  const garden = buildGarden(scene, {});
  const nav = walkable(garden);

  it('is a lazy place with its own entry chunk, and is on no list or map', () => {
    expect(Object.hasOwn(AREA_LOADERS, 'garden')).toBe(true);
    expect(AREA_ENTRY_MODULES.garden).toEqual(['src/world/garden.js']);
    expect(Object.hasOwn(CATALOG.areas, 'garden')).toBe(false);
    const p = createProgression({ getItem: () => null, setItem() {} });
    expect(Object.hasOwn(p.state.walks, 'garden')).toBe(false);
    expect(p.state.unlocked.areas).not.toContain('garden');
  });

  it('has a standable landing and ground that joins it to every corner', () => {
    expect(nav.spawnOpen).toBe(true);
    expect(nav.joined / nav.open).toBeGreaterThan(0.97);
    const { minX, maxX, minZ, maxZ } = GARDEN_BOUNDS;
    for (const [x, z] of [[minX + 0.5, minZ + 0.5], [maxX - 0.5, minZ + 0.5], [minX + 0.5, maxZ - 0.5], [maxX - 0.5, maxZ - 0.5], [0, minZ + 1], [0, 0 + 2.2]]) {
      expect(nav.reaches(x, z, 0.8), `${x},${z}`).toBe(true);
    }
  });

  it('has its flap reachable, well away from the landing, and the landing is not inside it', () => {
    expect(nav.reaches(GARDEN_FLAP.x, GARDEN_FLAP.z, GARDEN_FLAP.r - 0.02)).toBe(true);
    expect(inFlap(GARDEN_FLAP, GARDEN_SPAWN.x, GARDEN_SPAWN.z)).toBe(false);
    expect(inFlap(DEN_FLAP, GARDEN_HOP.arrive.x, GARDEN_HOP.arrive.z)).toBe(false);
    expect(inFlap(GARDEN_FLAP, DEN_HOP.arrive.x, DEN_HOP.arrive.z)).toBe(false);
  });

  it('keeps the camera\'s volume behind the landing low (nothing taller than the rule)', () => {
    const w = GARDEN_CAMERA_WEDGE;
    const lo = Math.max(GARDEN_SPAWN.x - w.halfWidth, -9.5), hi = GARDEN_SPAWN.x + w.halfWidth; // (the tall west wall is beside her, not behind the camera)
    const box = new THREE.Box3();
    const tall = [];
    for (const child of scene.children) {
      child.traverse((o) => {
        if (!o.isMesh) return;
        box.setFromObject(o);
        const overlaps = box.max.x >= lo && box.min.x <= hi && box.max.z >= w.minZ && box.min.z <= 10.5;
        if (overlaps && box.max.y > w.maxH) tall.push(`${o.geometry.type}@${box.min.x.toFixed(1)},${box.min.z.toFixed(1)} h${box.max.y.toFixed(2)}`);
      });
    }
    expect(tall).toEqual([]);
    for (const c of GARDEN_COLLIDERS) expect(c.z < w.minZ || c.x < lo || c.x > hi, `collider ${c.x},${c.z}`).toBe(true);
  });

  it('draws no water body and no puddles (the fountain is a flat disc)', () => {
    expect(garden.puddles).toEqual([]);
    expect(garden.waters).toBeUndefined();
  });

  it('has dusk fireflies only at dusk, and sparkles all day', () => {
    const count = (dusk) => { const sc = new THREE.Scene(); const life = createGardenLife({ scene: sc, dusk, reducedMotion: true }); const n = sc.children.length; life.dispose(); return n; };
    expect(count(false)).toBe(1);
    expect(count(true)).toBe(2);
  });
});

describe('her other cats in the hideaway', () => {
  const state = (over = {}) => ({
    equipped: { cat: 'tabby', custom: 'mine1' },
    customCats: [
      { id: 'mine1', name: 'Pip', personality: 'napper', look: { coat: 'cream' } },
      { id: 'mine2', name: 'Mochi', personality: 'chaser', look: { coat: 'black' } },
    ],
    unlocked: { cats: ['tabby', 'siamese', 'persian', 'hagrid'] },
    ...over,
  });
  it('shows the cats she owns and not the one she walks', () => {
    const names = hideawayCats(state(), CATALOG).map((c) => c.name);
    expect(names).toContain('Mochi');
    expect(names).not.toContain('Pip');
    expect(names).toContain('Tabby'); // a ready-made cat she has, not walked while a made cat is
    expect(names).not.toContain('Hagrid'); // the chicken stays out
    expect(hideawayCats(state({ equipped: { cat: 'siamese', custom: null } }), CATALOG).map((c) => c.name)).not.toContain('Siamese');
  });
  it('never shows a cat she does not own, and never more than the garden has homes for', () => {
    const many = state({ unlocked: { cats: Object.keys(CATALOG.cats) } });
    expect(hideawayCats(many, CATALOG).length).toBeLessThanOrEqual(GARDEN_HOMES.length);
    expect(hideawayCats(state({ unlocked: { cats: [] }, customCats: [] }), CATALOG)).toEqual([]);
    expect(hideawayCats(state({ unlocked: { cats: ['tabby'] }, customCats: [], equipped: { cat: 'tabby', custom: null } }), CATALOG)).toEqual([]);
  });
  it('gives each cat a home and a rest, the same for the same day', () => {
    const cats = hideawayCats(state(), CATALOG);
    const a = hideawayPlan(cats, '2026-12-06');
    expect(a.map((c) => c.name)).toEqual(cats.map((c) => c.name));
    expect(hideawayPlan(cats, '2026-12-06')).toEqual(a);
    for (const c of a) expect(['nap', 'groom', 'knocked']).toContain(c.moment.act);
  });
  it('the garden hands them to the walk (areaData.hideaway) as the den cats\' own shape', () => {
    const g = buildGarden(new THREE.Scene(), {});
    const plan = g.hideaway(state(), CATALOG, '2026-12-06');
    expect(plan.length).toBeGreaterThan(0);
    for (const c of plan) expect(c).toMatchObject({ name: expect.any(String), breed: expect.any(String), home: { x: expect.any(Number), z: expect.any(Number) }, moment: { spot: 'home' } });
    expect(plan.find((c) => c.name === 'Mochi').look).toMatchObject({ coat: 'black' });
  });
});

// Beauty pass "big plants" (gardentrees.js): every tree of the garden is the nature kit's. (This world has no garden.contract.test.js; its own test file takes the rows.)
describe('the Secret Garden: big plants (the kit trees)', () => {
  const PLAN = [...GARDEN_TREE_PLAN.west, ...GARDEN_TREE_PLAN.east, ...GARDEN_TREE_PLAN.poplar];
  const drawn = (tier, reducedMotion = false) => { const scene = new THREE.Scene(), trees = createGardenTrees({ scene, tier, reducedMotion }); return { scene, trees }; };
  const crowns = (scene) => { const out = []; scene.traverse((o) => { if (o.isInstancedMesh && o.name.startsWith('natureplant:') && !o.name.endsWith(':shadow')) out.push(o); }); return out; };
  const uTime = (scene) => crowns(scene)[0].material.userData.plantUniforms.uTime.value;

  it('draws the same trees for the same plan, in three instanced draws, with no light and nothing in the way', () => {
    const a = drawn('high'), b = drawn('high');
    const mats = (w) => crowns(w.scene).map((m) => Array.from(m.instanceMatrix.array));
    expect(mats(a)).toEqual(mats(b));
    expect(crowns(a.scene).length).toBe(3);
    expect(a.trees.stats().calls).toBe(5); // three crowns and two draws of apples
    a.scene.traverse((o) => { expect(o.isLight).toBeFalsy(); });
    expect(PLAN.length).toBeLessThanOrEqual(20);
    for (const m of crowns(a.scene)) expect(m.castShadow).toBe(false);
  });
  it('keeps the apple trees on their old circles, and every other tree outside the walls, off the landing, the paths and her homes', () => {
    const apples = [GARDEN_TREE_PLAN.west[0], ...GARDEN_TREE_PLAN.east.slice(0, 2)];
    for (const t of apples) expect(GARDEN_COLLIDERS.some((c) => Math.hypot(c.x - t.x, c.z - t.z) < 0.05 && c.r >= 0.4), `apple ${t.x},${t.z}`).toBe(true);
    const { minX, maxX, minZ, maxZ } = GARDEN_BOUNDS;
    for (const t of PLAN.filter((p) => !apples.includes(p))) {
      expect(t.x < minX - 0.3 || t.x > maxX + 0.3 || t.z < minZ - 0.3 || t.z > maxZ + 0.3, `outside the bounds ${t.x},${t.z}`).toBe(true); // nothing the cat can reach needs a collider
      expect(t.scale).toBeLessThanOrEqual(1); // never above the kit's natural size
    }
    for (const t of PLAN) {
      expect(Math.hypot(t.x - GARDEN_SPAWN.x, t.z - GARDEN_SPAWN.z)).toBeGreaterThan(3);
      for (const h of GARDEN_HOMES) expect(Math.hypot(t.x - h.x, t.z - h.z), `home ${h.id}`).toBeGreaterThan(1.4);
      const onPath = Math.abs(t.x) < 0.8 && Math.abs(t.z) < 9.9 || Math.abs(t.z) < 0.8 && Math.abs(t.x) < 9.9;
      expect(onPath, `path ${t.x},${t.z}`).toBe(false);
    }
    // nothing near the camera's volume behind the landing
    const w = GARDEN_CAMERA_WEDGE;
    for (const t of PLAN) expect(t.z < w.minZ || Math.abs(t.x - GARDEN_SPAWN.x) > w.halfWidth + 1.5 || t.z > 10.3, `wedge ${t.x},${t.z}`).toBe(true);
  });
  it('hangs small apples on the three apple trees only, each inside the crown\'s reach, fewer on LOW and none on LITE', () => {
    const count = (tier) => { const { scene } = drawn(tier); let n = 0; scene.traverse((o) => { if (o.name === 'garden:apples') n += o.count; }); return n; };
    const hi = count('high'), lo = count('low');
    expect(hi).toBeGreaterThanOrEqual(12); expect(hi).toBeLessThanOrEqual(30);
    expect(lo).toBeGreaterThan(0); expect(lo).toBeLessThanOrEqual(hi / 2 + 3); expect(count('lite')).toBe(0);
    const { scene } = drawn('high'), ms = []; scene.traverse((o) => { if (o.name === 'garden:apples') ms.push(o); });
    const v = new THREE.Matrix4(), trees = [GARDEN_TREE_PLAN.west[0], ...GARDEN_TREE_PLAN.east.slice(0, 2)];
    for (const m of ms) for (let i = 0; i < m.count; i++) {
      m.getMatrixAt(i, v); const p = new THREE.Vector3().setFromMatrixPosition(v);
      const near = trees.some((t) => Math.hypot(p.x - t.x, p.z - t.z) < 2.6 * t.scale);
      expect(near, 'apple ' + i).toBe(true); expect(p.y).toBeGreaterThan(1.6); expect(p.y).toBeLessThan(3.6);
    }
  });
  it('keeps to its triangle cap, LOW at most half and LITE small, every tree crowned on every setting', () => {
    const hi = drawn('high'), lo = drawn('low'), lite = drawn('lite');
    expect(hi.trees.stats().triangles).toBeLessThanOrEqual(9200); // 7800 for the crowns, plus the apples (round two)
    expect(lo.trees.stats().triangles).toBeLessThanOrEqual(hi.trees.stats().triangles / 2);
    expect(lite.trees.stats().triangles).toBeLessThanOrEqual(PLAN.length * 48);
    for (const w of [hi, lo, lite]) expect(crowns(w.scene).reduce((n, m) => n + m.count, 0)).toBe(PLAN.length); // keep: 'all': no tree is bare or missing
  });
  it('moves with the walk\'s clock, holds one still frame under reduced motion, and adds no collider', () => {
    const live = buildGarden(new THREE.Scene(), { water: { quality: 'high', reducedMotion: false } });
    const sc = new THREE.Scene(), g = buildGarden(sc, { water: { quality: 'high', reducedMotion: false } }), l = g.life({ scene: sc, reducedMotion: false });
    l.update(0.1, 2, { x: 0, z: 4 }); l.update(0.1, 9, { x: 1, z: 4 });
    expect(uTime(sc)).toBe(9);
    l.dispose();
    const sc2 = new THREE.Scene(), g2 = buildGarden(sc2, { water: { quality: 'high', reducedMotion: true } }), h = g2.life({ scene: sc2, reducedMotion: true });
    h.update(0.1, 2, { x: 0, z: 4 });
    const still = uTime(sc2);
    h.update(0.1, 9, { x: 1, z: 4 });
    expect(uTime(sc2)).toBe(still);
    expect(g2.colliders.length).toBe(live.colliders.length);
    expect(g2.colliders).toEqual(GARDEN_COLLIDERS.map((c) => ({ ...c })));
    h.dispose();
    expect(crowns(sc2)).toEqual([]);
  });
});
