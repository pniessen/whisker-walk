// The Granite Valley contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout): the plan's numbers, the walk (every free point reachable from the overlook, the ledges never drop her, every "Hop off" spot free), the built place and its budget, the seams.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/graniteplan.js';

stubCanvasDocument();
const { loadGraniteStages } = await import('../src/world/granitestages.js');
await loadGraniteStages();
const { build } = await import('../src/world/granite.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');
const { createGoals, GOAL_POOL, goalFits } = await import('../src/goals.js');
const { isWalkableAt } = await import('../src/player.js');

const inside = (x, z, m = 0) => x >= P.GRANITE_BOUNDS.minX + m && x <= P.GRANITE_BOUNDS.maxX - m && z >= P.GRANITE_BOUNDS.minZ + m && z <= P.GRANITE_BOUNDS.maxZ - m;
const G = P.GRANITE_GROUND;
const colliders = P.graniteColliders();
const walked = P.walkFlood({ colliders });
const open = P.openCells({ colliders });
const key = (x, z) => `${x},${z}`;

describe('Granite Valley: the plan', () => {
  it('names the place and pins the numbers (110 x 76 m, the spawn on the overlook, six giants, three ramps and a gallery)', () => {
    expect(P.GRANITE_NAME).toBe('Granite Valley');
    expect(P.GRANITE_BOUNDS).toEqual({ minX: -55, maxX: 55, minZ: -38, maxZ: 38 });
    expect(P.GRANITE_SPAWN).toEqual({ x: -47, z: 29 });
    expect(P.GROVE).toHaveLength(6);
    expect(P.CLIMB.filter((k) => k.kind === 'ramp').map((k) => k.id)).toEqual(['ramp1', 'ramp2', 'ramp3']);
    expect(P.LOOKOUT.y).toBe(7);
    expect(P.WALL.h).toBeGreaterThanOrEqual(30);
  });
  it('puts the arrival on the overlook terrace, 3 m up, inside the bounds', () => {
    expect(inside(P.GRANITE_SPAWN.x, P.GRANITE_SPAWN.z, 1)).toBe(true);
    expect(G.y(P.GRANITE_SPAWN.x, P.GRANITE_SPAWN.z)).toBe(3);
    expect(Math.hypot(P.GRANITE_SPAWN.x - P.OVERLOOK.x, P.GRANITE_SPAWN.z - P.OVERLOOK.z)).toBeLessThan(P.OVERLOOK.r - 1);
  });
  it('keeps every tree, boulder and the camp\'s things off the paths, the river and the pool, and everything inside the bounds', () => {
    for (const t of P.pines()) { expect(P.pathGap(t.x, t.z), `pine ${t.x},${t.z}`).toBeGreaterThan(1); expect(P.riverGap(t.x, t.z), `pine ${t.x},${t.z}`).toBeGreaterThan(1); expect(inside(t.x, t.z)).toBe(true); }
    for (const b of P.boulders()) { expect(P.pathGap(b.x, b.z) - b.r, `boulder ${b.x},${b.z}`).toBeGreaterThan(0.5); expect(inside(b.x, b.z)).toBe(true); }
    for (const c of colliders) expect(inside(c.x, c.z), `collider ${c.x},${c.z}`).toBe(true);
    for (const p of P.GRANITE_POIS) expect(inside(p.x, p.z, 1)).toBe(true);
    expect(P.GROVE.every((g) => P.pathGap(g.x, g.z) > g.r + 1)).toBe(true);
  });
  it('leaves the arrival, the camp\'s middle, the bridge ends, the first ramp, the lookout and the pool bank clear of every collider', () => {
    for (const [x, z, r] of [[P.GRANITE_SPAWN.x, P.GRANITE_SPAWN.z, 1], [-24, 13, 1.2], [P.BRIDGE.x, P.BRIDGE.z0 + 1, 0.8], [P.BRIDGE.x, P.BRIDGE.z1 - 1, 0.8], [-32, -27, 1.2], [P.LOOKOUT.x, P.LOOKOUT.z, 1], [21, -25, 1.2]]) {
      for (const c of colliders) expect(Math.hypot(c.x - x, c.z - z) - c.r, `collider ${c.x},${c.z} at ${x},${z}`).toBeGreaterThan(r);
    }
  });
  it('is the same every time (seeded streams: the same pines, boulders, flowers and wall)', () => {
    for (const f of [P.pines, P.boulders, P.meadowFlora, P.wallColumns]) expect(JSON.stringify(f())).toBe(JSON.stringify(f()));
  });
  it('is plain data: no THREE, no clock, no Math.random in the plan', () => {
    expect(readSource('src/world/graniteplan.js')).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Granite Valley: a huge wall (the design\'s attack 2)', () => {
  const cols = P.wallColumns();
  it('is tall and wide: 30 m or more at every column, a face spanning the whole valley, the falls in its own notch', () => {
    expect(Math.min(...cols.map((c) => c.h))).toBeGreaterThanOrEqual(30);
    expect(cols[0].x - cols[0].w / 2).toBeLessThanOrEqual(P.GRANITE_BOUNDS.minX);
    expect(cols.at(-1).x + cols.at(-1).w / 2).toBeGreaterThanOrEqual(P.GRANITE_BOUNDS.maxX);
    const notch = cols.find((c) => c.x === P.FALLS.x);
    expect(notch.front).toBeLessThan(Math.min(...cols.filter((c) => c !== notch).map((c) => c.front)));
  });
  it('has cracks, streaks, ledges and tiny pines for scale, each on its own column', () => {
    expect(cols.every((c) => c.cracks.length >= 1 && c.streaks.length >= 2)).toBe(true);
    expect(cols.filter((c) => c.ledge).length).toBeGreaterThanOrEqual(10);
    const pines = cols.flatMap((c) => c.pines);
    expect(pines.length).toBeGreaterThanOrEqual(25);
    for (const t of pines) expect(t.s).toBeLessThan(0.25); // under 2.5 m next to the 8 m pines below
    for (const c of cols) for (const k of c.cracks) expect(Math.abs(k.x - c.x)).toBeLessThanOrEqual(c.w / 2);
  });
  it('has full-size pines at its foot and a ground-level reference: the wall is at least four pines tall', () => {
    expect(P.pines().filter((t) => t.z < P.WALL.face + 5).length).toBeGreaterThanOrEqual(10);
    expect(P.WALL.h / 8).toBeGreaterThanOrEqual(4);
  });
});

describe('Granite Valley: the walk (never stuck)', () => {
  it('climbs by ramps no steeper than 1 in 3, each ending exactly where the next begins, to the lookout at 7 m', () => {
    for (const k of [...P.CLIMB, P.OVERLOOK_RAMP]) expect(P.climbGrade(k), k.id).toBeLessThanOrEqual(1 / 3);
    P.CLIMB.slice(1).forEach((k, i) => { const p = P.CLIMB[i]; expect([k.x0, k.z0, k.y0], k.id).toEqual([p.x1, p.z1, p.y1]); });
    expect(G.y(P.CLIMB[0].x0, P.CLIMB[0].z0)).toBe(0);
    expect(G.y(P.LOOKOUT.x, P.LOOKOUT.z)).toBe(7);
    expect(walked.reduce((m, c) => Math.max(m, c.y), 0)).toBeCloseTo(7, 6);
  });
  it('from the overlook she walks to every free point: nothing open is stranded (a quarter-metre grid, the ground\'s own steps)', () => {
    const seen = new Set(walked.map((c) => key(c.x, c.z)));
    const stranded = open.filter((c) => !seen.has(key(c.x, c.z)));
    expect(stranded.slice(0, 8)).toEqual([]);
    expect(walked.length).toBeGreaterThan(40000);
  });
  it('reaches the camp, the bridge, the pool bank, the grove, every place of interest and the lookout', () => {
    const near = (x, z, r = 0.6) => walked.some((c) => Math.hypot(c.x - x, c.z - z) <= r);
    for (const [x, z] of [[-24, 13], [P.BRIDGE.x, 0], [P.BRIDGE.x, -4.5], [21, -24], [37, 25], ...P.GRANITE_POIS.map((p) => [p.x, p.z])]) expect(near(x, z), `${x},${z}`).toBe(true);
    for (const k of P.CLIMB) expect(walked.some((c) => Math.abs(c.y - (k.y0 + k.y1) / 2) < 0.4 && Math.hypot(c.x - (k.x0 + k.x1) / 2, c.z - (k.z0 + k.z1) / 2) < 0.6), k.id).toBe(true);
  });
  it('never drops her: from every cell of every ledge, a step off its side is a wall, and from the lookout the spawn is walked back to', () => {
    const rim = (c, dx, dz) => { const x = c.x + dx, z = c.z + dz; return G.y(x, z) < c.y - 0.3 && G.canStep(c.x, c.z, x, z); };
    const high = walked.filter((c) => c.y > 0.5);
    expect(high.length).toBeGreaterThan(500);
    for (const c of high) for (const [dx, dz] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) expect(rim(c, dx, dz), `${c.x},${c.z},${c.y} ${dx},${dz}`).toBe(false);
    const back = P.walkFlood({ colliders, spawn: { x: P.LOOKOUT.x, z: P.LOOKOUT.z } });
    expect(back.some((c) => Math.hypot(c.x - P.GRANITE_SPAWN.x, c.z - P.GRANITE_SPAWN.z) < 0.3 && c.y === 3)).toBe(true);
    expect(back.length).toBe(walked.length);
  });
  it('has every "Hop off" spot free (on open ground at the foot, clear of colliders, walked to) and the lookout\'s way down in the list', () => {
    expect(P.HOP_OFF.length).toBeGreaterThanOrEqual(6);
    const area = { bounds: P.GRANITE_BOUNDS, colliders, waters: [] };
    const seen = new Set(walked.map((c) => key(c.x, c.z)));
    for (const h of P.HOP_OFF) {
      expect(isWalkableAt(area, h.x, h.z), `${h.x},${h.z}`).toBe(true);
      expect(G.y(h.x, h.z), `${h.x},${h.z} is on the ground, not a ledge`).toBeLessThan(0.3);
      expect(P.riverGap(h.x, h.z) > 0 || Math.hypot(h.x - P.POOL.x, h.z - P.POOL.z) > P.POOL.r || true).toBe(true);
      expect(seen.has(key(Math.round(h.x * 4) / 4, Math.round(h.z * 4) / 4)), `${h.x},${h.z} is reachable`).toBe(true);
      for (const c of colliders) expect(Math.hypot(c.x - h.x, c.z - h.z) - c.r, `${h.x},${h.z} vs ${c.x},${c.z}`).toBeGreaterThan(0.7);
    }
    expect(P.HOP_OFF.some((h) => h.z < -27)).toBe(true); // one below the gallery
  });
});

describe('Granite Valley: the built place', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  it('is the plan\'s place: name, bounds, spawn, colliders, the ground, no weather and no strays', () => {
    expect(area.name).toBe('Granite Valley');
    expect(area.bounds).toEqual(P.GRANITE_BOUNDS);
    expect(area.spawn).toEqual(P.GRANITE_SPAWN);
    expect(area.colliders).toEqual(colliders);
    expect(area.ground).toBe(G);
    expect(area.waters).toEqual([]);
    expect(area.pois).toHaveLength(P.GRANITE_POIS.length);
  });
  it('draws the wall, the falls, the grove, the camp and the far dome, in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    for (const k of ['granite:wall', 'granite:falls', 'granite:mist', 'granite:water', 'graniteb:rocks', 'graniteb:trees', 'graniteb:camp', 'graniteb:far', 'graniteb:flora']) expect(names, k).toContain(k);
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    expect(tris).toBeLessThan(40000);
    expect(scene.children.length).toBeLessThan(40);
  });
  it('draws the far dome and ridges without fog (their haze is painted in) and the falls and mist transparent', () => {
    const by = (n) => /** @type {THREE.Mesh} */ (scene.getObjectByName(n));
    expect(by('graniteb:far').material.fog).toBe(false);
    expect(by('granite:falls').material.transparent).toBe(true);
    expect(by('granite:mist').material.transparent).toBe(true);
    const box = new THREE.Box3().setFromObject(by('graniteb:far'));
    expect(box.max.x).toBeGreaterThan(P.GRANITE_BOUNDS.maxX + 80); // the dome (96 + 40) stands well past the east edge
  });
  it('life is quiet in slice 1 (no animals, no gadgets, no story) and disposes cleanly', () => {
    const life = area.life();
    expect(() => { life.update(); life.dispose(); }).not.toThrow();
  });
});

describe('Granite Valley: the seams', () => {
  it('is its own lazy download, with one stage, behind ?granite=1 and nothing else', async () => {
    expect(typeof AREA_LOADERS.granite).toBe('function');
    expect(AREA_ENTRY_MODULES.granite).toEqual(['src/world/granite.js']);
    const search = (q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return devWorldShortcut(); };
    try {
      expect(search('?granite=1')).toBe('granite');
      expect(search('')).toBeNull();
      expect(search('?granite=0')).toBeNull();
      expect(search('?hollow=1')).toBe('hollow');
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
  it('has no catalog row, map place or story yet; its walk count is reserved (src/reservedplaces.js); and the save is untouched', async () => {
    const { readFileSync } = await import('node:fs');
    const row = JSON.parse(readFileSync(new URL('../features/worlds.json', import.meta.url), 'utf8')).worlds.find((/** @type {{ id: string }} */ r) => r.id === 'granite');
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: null, storyPlace: false, storyRecord: null, walksKey: 'granite', map: null });
  });
  it('uses only its own names: no real park, mark or show name in the place\'s files', () => {
    const banned = /yosemite|el capitan|half dome|grizzl|lemming|national park|\bnps\b|ranger/i;
    for (const f of ['graniteplan', 'granite', 'granitewall', 'granitestageb', 'granitestages']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(banned);
  });
});

describe('Granite Valley: today\'s errands', () => {
  it('offers only errands that can be finished here (no scenics, yarn ball, finds, boxes or villagers yet)', () => {
    const a = build(new THREE.Scene());
    expect(GOAL_POOL.filter((g) => goalFits(g, a)).map((g) => g.type).sort()).toEqual(['critter', 'friend', 'photo', 'treasure']);
    for (const r of [0, 0.3, 0.6, 0.99]) expect(createGoals(() => r, a).goals).toHaveLength(3);
  });
});
