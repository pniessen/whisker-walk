// The Sunset Savanna contract: every pass's guarantees in one file. Slice 1 (layout + trail): the plan's numbers, the cat's arrival,
// that the bounds are walkable, that nothing sticks, a scripted walk round the landmarks, and that the built place is what the plan says.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/savannaplan.js';

stubCanvasDocument();
const { loadSavannaStages } = await import('../src/world/savannastages.js');
await loadSavannaStages();
const { build } = await import('../src/world/savanna.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');
const { GOAL_POOL, goalFits } = await import('../src/goals.js');
const { isWalkableAt } = await import('../src/player.js');

const inside = (x, z, m = 0) => x >= P.SAVANNA_BOUNDS.minX + m && x <= P.SAVANNA_BOUNDS.maxX - m && z >= P.SAVANNA_BOUNDS.minZ + m && z <= P.SAVANNA_BOUNDS.maxZ - m;

describe('Sunset Savanna: the plan', () => {
  it('names the place and pins the numbers (110 x 110 m, the spawn on the arrival track, the kopje, hole, acacias)', () => {
    expect(P.SAVANNA_NAME).toBe('Sunset Savanna');
    expect(P.SAVANNA_BOUNDS).toEqual({ minX: -55, maxX: 55, minZ: -55, maxZ: 55 });
    expect(P.SAVANNA_SPAWN).toEqual({ x: -40, z: 45 });
    expect(P.HOLE).toMatchObject({ cx: 0, cz: 0, r: 9 });
    expect(P.KOPJE.tiers).toHaveLength(3);
    expect(P.ACACIAS).toHaveLength(28);
    expect(P.SAFARI_STOPS).toHaveLength(5);
  });

  it('puts the arrival in the bounds', () => {
    expect(inside(P.SAVANNA_SPAWN.x, P.SAVANNA_SPAWN.z, 2)).toBe(true);
  });

  it('places the kopje, hole, tall grass, ribbon line and every acacia and point of interest inside the bounds', () => {
    for (const t of P.KOPJE.tiers) expect(inside(t.x, t.z, 3), `tier ${t.x},${t.z}`).toBe(true);
    expect(inside(P.HOLE.cx, P.HOLE.cz, P.HOLE.mudR)).toBe(true);
    expect(inside(P.TALL_GRASS_PATCH.minX, P.TALL_GRASS_PATCH.minZ, 1) && inside(P.TALL_GRASS_PATCH.maxX, P.TALL_GRASS_PATCH.maxZ, 1)).toBe(true);
    expect(inside(P.RIBBON_LINE.x1, P.RIBBON_LINE.z1, 1) && inside(P.RIBBON_LINE.x2, P.RIBBON_LINE.z2, 1)).toBe(true);
    for (const acc of P.ACACIAS) expect(inside(acc.x, acc.z, 1), `acacia ${acc.x},${acc.z}`).toBe(true);
    for (const poi of P.SAVANNA_POIS) expect(inside(poi.x, poi.z, 1), `poi ${poi.x},${poi.z}`).toBe(true);
  });

  it('keeps colliders (kopje, acacias, den, poles) off the spawn', () => {
    for (const c of P.savannaColliders()) expect(Math.hypot(c.x - P.SAVANNA_SPAWN.x, c.z - P.SAVANNA_SPAWN.z) - c.r).toBeGreaterThan(2);
  });

  it('draws the trail as a closed loop clear of the pool and every collider, with its stops in order on the loop', () => {
    const loop = P.TRAIL_LOOP;
    expect(loop.length).toBeGreaterThan(24);
    let length = 0;
    loop.forEach((p, i) => { const q = loop[(i + 1) % loop.length]; length += Math.hypot(q.x - p.x, q.z - p.z); });
    expect(length).toBeGreaterThan(190);
    expect(length).toBeLessThan(240);
    for (const p of loop) {
      expect(inside(p.x, p.z, 4), `loop ${p.x},${p.z}`).toBe(true);
      expect(Math.hypot(p.x - P.HOLE.cx, p.z - P.HOLE.cz), 'the trail keeps 8 m off the water').toBeGreaterThan(P.HOLE.r + 8);
      for (const c of P.savannaColliders()) expect(Math.hypot(p.x - c.x, p.z - c.z) - c.r, `collider ${c.x},${c.z}`).toBeGreaterThan(2.5);
    }
    const shares = P.SAFARI_STOPS.map((s) => s.s);
    expect(shares.every((s) => s >= 0 && s < 1)).toBe(true);
    expect(shares).toEqual([...shares].sort((x, y) => x - y));
    expect(P.trailDistance(P.SAVANNA_SPAWN.x, P.SAVANNA_SPAWN.z)).toBeLessThan(0.01);
  });

  it('is the same every time (seeded streams: the same acacias)', () => {
    expect(JSON.stringify(P.savannaColliders())).toBe(JSON.stringify(P.savannaColliders()));
    expect(JSON.stringify(P.ACACIAS)).toBe(JSON.stringify(P.ACACIAS));
  });

  it('is plain data: no THREE, no clock, no Math.random in the plan', () => {
    const src = readSource('src/world/savannaplan.js');
    expect(src).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Sunset Savanna: the built place', () => {
  const scene = new THREE.Scene();
  const area = build(scene);

  it('is the plan\'s place: name, bounds, spawn, colliders, the always-evening look, no weather and no strays', () => {
    expect(area.name).toBe('Sunset Savanna');
    expect(area.bounds).toEqual(P.SAVANNA_BOUNDS);
    expect(area.spawn).toEqual(P.SAVANNA_SPAWN);
    expect(area.colliders).toEqual(P.savannaColliders());
    expect(area.evening).toBe(true);
    expect(area.strayCap).toBe(0);
  });

  it('has the watering hole as a water footprint with a wading rim, and draws its water from that record', () => {
    expect(area.waters).toContainEqual(expect.objectContaining({ kind: 'circle', id: 'hole', x: P.HOLE.cx, z: P.HOLE.cz, r: P.HOLE.r, shallow: P.HOLE.shallow }));
    expect(area.waterFx).toHaveLength(1);
  });

  it('has the kopje as three perches, one hop each, the top a lookout for the photo job', () => {
    expect(area.perches.map((p) => p.y)).toEqual([0.8, 1.6, 2.4]);
    expect(area.perches[2]).toMatchObject({ x: P.KOPJE_TOP.x, z: P.KOPJE_TOP.z, vantage: true });
  });

  it('draws what the plan says, in a handful of merged meshes', () => {
    const names = scene.children.map((c) => c.name);
    expect(names).toEqual(expect.arrayContaining(['mud', 'savanna:leaf', 'savanna:bark', 'savanna:rock', 'savanna:tuft', 'savanna:pole', 'savanna:den']));
    expect(names.filter((n) => n.startsWith('savanna:')).length).toBeLessThan(10);
  });

  it('life is quiet in slice 1 (no animals, no jobs, no story yet) and disposes cleanly', () => {
    const life = area.life();
    expect(() => { life.update(); life.dispose(); }).not.toThrow();
  });

  it('never sticks the cat: every 0.5 m grid point is joined to the arrival (or is blocked by collider/water)', () => {
    const n = 220, at = (i) => P.SAVANNA_BOUNDS.minX + i * 0.5;
    const open = (i, j) => i >= 0 && j >= 0 && i <= n && j <= n && isWalkableAt(area, at(i), at(j));
    const start = [Math.round((P.SAVANNA_SPAWN.x - at(0)) * 2), Math.round((P.SAVANNA_SPAWN.z - at(0)) * 2)];
    const seen = new Set([String(start)]), stack = [start];
    while (stack.length) {
      const [i, j] = stack.pop() ?? start;
      for (const [p, q] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
        if (!seen.has(`${p},${q}`) && open(p, q)) {
          seen.add(`${p},${q}`);
          stack.push([p, q]);
        }
      }
    }
    const stranded = [];
    for (let i = 0; i <= n; i++) {
      for (let j = 0; j <= n; j++) {
        if (open(i, j) && !seen.has(`${i},${j}`)) stranded.push([at(i), at(j)]);
      }
    }
    expect(stranded).toEqual([]);
  });
});

describe('Sunset Savanna: the walk simulation', () => {
  const area = build(new THREE.Scene());
  const step = 0.5, n = 220, at = (i) => P.SAVANNA_BOUNDS.minX + i * step;
  const cell = (v) => Math.round((v - P.SAVANNA_BOUNDS.minX) / step);
  const open = (i, j) => i >= 0 && j >= 0 && i <= n && j <= n && isWalkableAt(area, at(i), at(j));
  const key = (i, j) => i * 1000 + j;
  /** The shortest walkable run of grid points from one spot to another (null when there is none). */
  function route(a, b) {
    const from = new Map([[key(cell(a.x), cell(a.z)), -1]]);
    const queue = [[cell(a.x), cell(a.z)]];
    for (let h = 0; h < queue.length; h++) {
      const [i, j] = queue[h];
      if (i === cell(b.x) && j === cell(b.z)) {
        const out = [];
        for (let k = key(i, j); k !== -1; k = from.get(k) ?? -1) out.push({ x: at(Math.floor(k / 1000)), z: at(k % 1000) });
        return out.reverse();
      }
      for (const [p, q] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
        if (!from.has(key(p, q)) && open(p, q)) { from.set(key(p, q), key(i, j)); queue.push([p, q]); }
      }
    }
    return null;
  }
  /** The nearest open grid point to a spot (a landmark's own centre may be a rock or deep water). */
  function nearOpen(p) {
    for (let r = 0; r < 40; r++) {
      for (let di = -r; di <= r; di++) {
        for (let dj = -r; dj <= r; dj++) {
          if (Math.max(Math.abs(di), Math.abs(dj)) === r && open(cell(p.x) + di, cell(p.z) + dj)) return { x: at(cell(p.x) + di), z: at(cell(p.z) + dj) };
        }
      }
    }
    return p;
  }

  it('walks spawn, the kopje, the hole\'s bank, the tall grass, the ribbon line and back to the spawn with no blocked step', () => {
    const stops = [P.SAVANNA_SPAWN, nearOpen({ x: P.KOPJE.tiers[0].x + 2.5, z: P.KOPJE.tiers[0].z + 2.5 }), nearOpen({ x: P.HOLE.cx, z: P.HOLE.cz + P.HOLE.r + 3 }),
      nearOpen({ x: 42, z: 34 }), nearOpen({ x: (P.RIBBON_LINE.x1 + P.RIBBON_LINE.x2) / 2, z: P.RIBBON_LINE.z1 - 1.5 }), P.SAVANNA_SPAWN];
    let blocked = 0, steps = 0;
    for (let k = 1; k < stops.length; k++) {
      const run = route(stops[k - 1], stops[k]);
      expect(run, `a way from stop ${k - 1} to stop ${k}`).not.toBeNull();
      for (const p of run ?? []) { steps++; if (!isWalkableAt(area, p.x, p.z)) blocked++; }
    }
    expect(steps).toBeGreaterThan(200);
    expect(blocked).toBe(0);
  });

  it('reaches the kopje\'s first rock, the den\'s mouth and the safari trail all round from the arrival', () => {
    const goals = [nearOpen(P.KOPJE.tiers[0]), nearOpen({ x: P.KOPJE_DEN.x + 1.6, z: P.KOPJE_DEN.z + 1.6 }), ...P.TRAIL_LOOP.filter((_, i) => i % 4 === 0)];
    for (const g of goals) expect(route(P.SAVANNA_SPAWN, g), `a way to ${g.x},${g.z}`).not.toBeNull();
  });
});

describe('Sunset Savanna: the seams', () => {
  it('is its own lazy download, behind ?savanna=1 and nothing else', async () => {
    expect(typeof AREA_LOADERS.savanna).toBe('function');
    expect(AREA_ENTRY_MODULES.savanna).toEqual(['src/world/savanna.js']);
    const search = (q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return devWorldShortcut(); };
    try {
      expect(search('?savanna=1')).toBe('savanna');
      expect(search('')).toBeNull();
      expect(search('?savanna=0')).toBeNull();
      expect(search('?snowville=1')).toBeNull();
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });

  it('has no catalog row or map place yet; its walk count is reserved (src/reservedplaces.js)', async () => {
    const { readFileSync } = await import('node:fs');
    const row = JSON.parse(readFileSync(new URL('../features/worlds.json', import.meta.url), 'utf8')).worlds.find((/** @type {{ id: string }} */ r) => r.id === 'savanna');
    expect(row).toMatchObject({ budget: 'area', gate: null, flag: null, storyPlace: false, storyRecord: null, walksKey: 'savanna', map: null });
  });
});

describe('Sunset Savanna: today\'s errands', () => {
  it('offers only errands that can be finished here (no scenics, yarn ball, finds, boxes or villagers yet)', () => {
    const area = build(new THREE.Scene());
    expect(GOAL_POOL.filter((g) => goalFits(g, area)).map((g) => g.type).sort()).toEqual(['critter', 'photo']);
  });
});
