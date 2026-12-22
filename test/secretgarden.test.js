import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { DEN_SPOTS, DEN_CAMERA_WEDGE, clearsCamera } from '../src/den.js';
import { CATALOG, createProgression } from '../src/progression.js';
import { AREA_LOADERS, AREA_ENTRY_MODULES } from '../src/world/areas.js';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';

stubCanvasDocument();
const { build: buildDen, DEN_FIXTURES } = await import('../src/world/den.js');
const { build: buildGarden, createGardenLife, GARDEN_COLLIDERS, GARDEN_SPAWN, GARDEN_FLAP, GARDEN_BOUNDS, GARDEN_CAMERA_WEDGE, GARDEN_HOP, GARDEN_HOMES, hideawayCats, hideawayPlan } = await import('../src/world/garden.js');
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

// ---- the rock and bark beauty pass (src/world/gardenrockbark.js): weathering painted on the walls, trees, gate, fountain and beds -----------------------------------------------------------------
describe('The Secret Garden: rock and bark (beauty pass)', () => {
  const tris = (g) => (g.attributes.position?.count ?? 0) / 3;
  const lifeOf = (tier, rm = true) => { const s = new THREE.Scene(); const life = buildGarden(s, {}).life({ scene: s, reducedMotion: rm, tier }); return { s, life }; };
  const rockbarks = (s) => { const out = []; s.traverse((o) => { if (o.name === 'garden:rockbark') out.push(o); }); return out; };
  let R;
  const load = async () => (R ??= await import('../src/world/gardenrockbark.js'));
  it('draws HIGH in full, LOW at most half, LITE none, the same every time, within 2,500 triangles', async () => {
    const M = await load();
    expect(M.rockBarkLevel(null)).toBe('high');
    expect(M.rockBarkLevel({ name: 'low' })).toBe('low');
    expect(M.rockBarkLevel({ shadows: false })).toBe('low');
    expect(M.rockBarkLevel({ rung: 3 })).toBe('low');
    expect(M.rockBarkLevel({ bare: true })).toBe('lite');
    expect(M.rockBarkLevel({ rung: 7 })).toBe('lite');
    const hi = M.rockBarkGeometry(M.rockBarkPlan('high')), lo = M.rockBarkGeometry(M.rockBarkPlan('low')), lite = M.rockBarkGeometry(M.rockBarkPlan('lite'));
    expect(tris(hi)).toBeGreaterThan(1500);
    expect(tris(hi)).toBeLessThanOrEqual(2500);
    expect(tris(lo)).toBeLessThanOrEqual(tris(hi) / 2 + 1);
    expect(tris(lite)).toBe(0);
    expect(M.rockBarkPlan('high')).toEqual(M.rockBarkPlan('high'));
    expect(Array.from(M.rockBarkGeometry(M.rockBarkPlan('high')).attributes.position.array).join()).toBe(Array.from(hi.attributes.position.array).join());
    const p = M.rockBarkPlan('high');
    for (const [k, cap] of [['moss', 24], ['streaks', 40], ['stones', 50], ['foot', 70], ['piers', 8]]) expect(p[k].length, k).toBeLessThanOrEqual(cap);
  });
  it('stays inside the garden and off the walkable ground: the wall work is beyond her bounds, the trunk sleeves hug their trees, the beds and fountain are painted where they stand', async () => {
    const M = await load();
    const g = M.rockBarkGeometry(M.rockBarkPlan('high')), pos = g.attributes.position;
    const trees = GARDEN_COLLIDERS.filter((c) => c.r === 0.4);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      expect(Math.abs(x) <= 10.3 && Math.abs(z) <= 10.3 && y >= -0.06 && y <= 3.6, 'vertex ' + i + ' inside the walls').toBe(true);
      if (Math.abs(x) > 9.1 || Math.abs(z) > 9.1) continue; // the wall foot, outside the cat's bounds
      expect(GARDEN_COLLIDERS.some((c) => Math.hypot(x - c.x, z - c.z) <= c.r + 0.2) || (Math.abs(x) <= 6.6 && y < 0.3) || y < 0.12, 'vertex ' + i + ' on a solid thing or flat on the ground').toBe(true);
    }
    for (const t of trees) {
      const one = M.rockBarkPlan('high').trees.find((q) => q.x === t.x && q.z === t.z);
      expect(one, 'a sleeve for the tree at ' + t.x).toBeTruthy();
      const s = M.rockBarkGeometry({ ...M.rockBarkPlan('lite'), trees: [one] }).attributes.position;
      for (let i = 0; i < s.count; i++) expect(Math.hypot(s.getX(i) - t.x, s.getZ(i) - t.z)).toBeLessThanOrEqual(0.5 * one.s + 0.1);
    }
    for (const f of ['N', 'W', 'E']) for (const m of M.rockBarkPlan('high').stones.filter((q) => q.f === f)) expect(M.FACES[f].skip(m.u, 0.2)).toBe(false);
  });
  it('is one non-casting mesh with no light and no new collider, nothing at LITE, and frees what it made', () => {
    const hi = lifeOf(null), lo = lifeOf({ name: 'low' }), lite = lifeOf({ bare: true });
    expect(rockbarks(hi.s)).toHaveLength(1);
    expect(rockbarks(lo.s)).toHaveLength(1);
    expect(rockbarks(lite.s)).toHaveLength(0);
    expect(rockbarks(hi.s)[0].castShadow).toBe(false);
    expect(rockbarks(hi.s)[0].material.vertexColors).toBe(true);
    let lights = 0; hi.s.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
    expect(buildGarden(new THREE.Scene(), {}).colliders).toEqual(GARDEN_COLLIDERS);
    for (const r of [hi, lo, lite]) { r.life.dispose(); r.life.dispose(); }
    expect(rockbarks(hi.s)).toHaveLength(0);
  });
  it('holds the same frame under reduced motion and when the clock runs, and uses no random draw or clock', () => {
    const frame = (rm) => {
      const { s, life } = lifeOf(null, rm);
      const a = Array.from(rockbarks(s)[0].geometry.attributes.position.array).join();
      for (let i = 0; i < 20; i++) life.update(0.1, i, { x: 0, z: 9 });
      const b = Array.from(rockbarks(s)[0].geometry.attributes.position.array).join();
      life.dispose();
      return [a, b];
    };
    const [a, b] = frame(true), [c, d] = frame(false);
    for (const x of [b, c, d]) expect(x).toBe(a);
    expect(readSource('src/world/gardenrockbark.js')).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(|canvas|fillText/);
  });
});
