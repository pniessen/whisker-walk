// The Sunset Savanna contract: every pass's guarantees in one file. Slice 1 (layout + trail): the plan's numbers, the cat's arrival,
// that the bounds are walkable, that nothing sticks, and that the built place is what the plan says.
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
const { createGoals, GOAL_POOL, goalFits } = await import('../src/goals.js');
const { isWalkableAt } = await import('../src/player.js');

const inside = (x, z, m = 0) => x >= P.SAVANNA_BOUNDS.minX + m && x <= P.SAVANNA_BOUNDS.maxX - m && z >= P.SAVANNA_BOUNDS.minZ + m && z <= P.SAVANNA_BOUNDS.maxZ - m;

describe('Sunset Savanna: the plan', () => {
  it('names the place and pins the numbers (110 x 110 m, the spawn on the trail, the kopje, hole, acacias)', () => {
    expect(P.SAVANNA_NAME).toBe('Sunset Savanna');
    expect(P.SAVANNA_BOUNDS).toEqual({ minX: -55, maxX: 55, minZ: -55, maxZ: 55 });
    expect(P.SAVANNA_SPAWN).toEqual({ x: -40, z: 45 });
    expect(P.HOLE).toMatchObject({ cx: 0, cz: 0 });
    expect(P.KOPJE).toMatchObject({ baseX: -25, baseZ: -20 });
    expect(P.KOPJE.steps).toHaveLength(3);
    expect(P.ACACIAS).toHaveLength(28);
  });

  it('puts the cat\'s arrival in the bounds', () => {
    expect(inside(P.SAVANNA_SPAWN.x, P.SAVANNA_SPAWN.z, 2)).toBe(true);
  });

  it('places the kopje, hole, tall grass and other landmarks inside the bounds', () => {
    expect(inside(P.KOPJE.baseX, P.KOPJE.baseZ, 7)).toBe(true);
    expect(inside(P.HOLE.cx, P.HOLE.cz, 20)).toBe(true);
    for (const acc of P.ACACIAS) expect(inside(acc.x, acc.z, 1), `acacia ${acc.x},${acc.z}`).toBe(true);
    for (const poi of P.SAVANNA_POIS) expect(inside(poi.x, poi.z, 1), `poi ${poi.x},${poi.z}`).toBe(true);
  });

  it('keeps colliders (kopje, acacias, den) off the spawn', () => {
    const cs = P.savannaColliders();
    for (const c of cs) expect(Math.hypot(c.x - P.SAVANNA_SPAWN.x, c.z - P.SAVANNA_SPAWN.z) - c.r).toBeGreaterThan(2);
  });

  it('is the same every time (seeded streams: the same acacias)', () => {
    expect(JSON.stringify(P.savannaColliders())).toBe(JSON.stringify(P.savannaColliders()));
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

  it('has the watering hole as a water footprint with shallow wading', () => {
    expect(area.waters).toContainEqual(
      expect.objectContaining({
        kind: 'circle',
        id: 'hole',
        x: P.HOLE.cx,
        z: P.HOLE.cz,
        shallow: 0.4,
      }),
    );
  });

  it('has the kopje top as a perch for the photo job', () => {
    expect(area.perches).toContainEqual(expect.objectContaining(P.KOPJE.topPerch));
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
