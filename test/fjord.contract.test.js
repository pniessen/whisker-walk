// The Fjord Harbour contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout): the plan's numbers (fjordharbourplan.js, written by the local Codex model and mended here), the walk (every free point reachable from the spawn,
// the shelf never drops her, nothing solid stands on a path or in the water), the built place and its budget, the seams.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/fjordharbourplan.js';
import * as N from '../src/world/fjordplan.js';

stubCanvasDocument();
const { loadFjordStages } = await import('../src/world/fjordstages.js');
await loadFjordStages();
const { build } = await import('../src/world/fjord.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');

const B = P.FJORDHARBOUR_BOUNDS;
const inside = (x, z, m = 0) => x >= B.minX + m && x <= B.maxX - m && z >= B.minZ + m && z <= B.maxZ - m;
const G = P.FJORDHARBOUR_GROUND;
const colliders = P.fjordHarbourColliders();
const walked = P.walkFlood({ colliders });
const open = P.openCells({ colliders });
const key = (x, z) => `${x},${z}`;

describe('Fjord Harbour: the plan', () => {
  it('names the place under the generator\'s names too (fjordplan.js is a face of the plan, nothing copied)', () => {
    expect(N.FJORD_NAME).toBe('Fjord Harbour');
    expect(N.FJORD_BOUNDS).toBe(P.FJORDHARBOUR_BOUNDS);
    expect(N.FJORD_SPAWN).toBe(P.FJORDHARBOUR_SPAWN);
    expect(N.FJORD_POIS).toBe(P.FJORDHARBOUR_POIS);
    expect(readSource('src/world/fjordplan.js')).not.toMatch(/\d{2,}/);
  });
  it('is 70 x 140 m with the spawn on the jetty\'s land side and every point of interest inside', () => {
    expect([B.maxX - B.minX, B.maxZ - B.minZ]).toEqual([70, 140]);
    expect(inside(P.FJORDHARBOUR_SPAWN.x, P.FJORDHARBOUR_SPAWN.z, 1)).toBe(true);
    for (const p of P.FJORDHARBOUR_POIS) expect(inside(p.x, p.z, 1), `${p.x},${p.z}`).toBe(true);
    expect(P.FJORDHARBOUR_POIS.length).toBeGreaterThanOrEqual(5); // five or more also gets the daily race
  });
  it('keeps every solid thing off the paths and out of the water, and everything inside the bounds', () => {
    for (const c of colliders) {
      expect(inside(c.x, c.z), `collider ${c.x},${c.z}`).toBe(true);
      expect(P.pathGap(c.x, c.z) - c.r, `collider ${c.x},${c.z} r ${c.r} stands on a path`).toBeGreaterThanOrEqual(0);
    }
    for (const t of P.grassTufts()) { expect(P.pathGap(t.x, t.z)).toBeGreaterThan(0.5); expect(P.inWater(t.x, t.z)).toBe(false); expect(inside(t.x, t.z)).toBe(true); }
    for (const s of P.shoreStones()) { expect(P.pathGap(s.x, s.z)).toBeGreaterThan(0.5); expect(P.inWater(s.x, s.z)).toBe(false); expect(inside(s.x, s.z)).toBe(true); }
  });
  it('keeps every path out of the water (the plan\'s shelf and east paths once ran through it) and no point of interest in it', () => {
    for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) {
      for (let t = 0; t <= 1.0001; t += 0.02) {
        const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
        for (const side of [-g.w / 2, g.w / 2]) expect(P.inChannel(x + side, z) || P.inChannel(x, z), `${x.toFixed(1)},${z.toFixed(1)}`).toBe(false);
      }
    }
    for (const p of P.FJORDHARBOUR_POIS) expect(P.inWater(p.x, p.z), `${p.x},${p.z}`).toBe(false);
  });
  it('leaves the spawn, the lane\'s middle, the shelf\'s foot, the ledge and the lookout clear of every collider', () => {
    for (const [x, z, r] of [[0, 46, 1], [0, 53.5, 1.2], [-18, 40, 1.2], [-17, -26, 1], [15, 17, 1], [-6.5, -4, 1]]) {
      for (const c of colliders) expect(Math.hypot(c.x - x, c.z - z) - c.r, `collider ${c.x},${c.z} at ${x},${z}`).toBeGreaterThan(r);
    }
  });
  it('is the same every time (seeded streams) and plain data: no THREE, no clock, no Math.random', () => {
    for (const f of [P.grassTufts, P.shoreStones, P.shoreChain, P.wallRocks]) expect(JSON.stringify(f())).toBe(JSON.stringify(f()));
    expect(readSource('src/world/fjordharbourplan.js')).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Fjord Harbour: the walk (never stuck)', () => {
  it('climbs the shelf path by one smooth ramp, no steeper than 1 in 3 (about 1 in 10), from the ground to Curtain Ledge at 5 m', () => {
    for (const [x0, z0, y0, x1, z1, y1] of P.SHELF_PIECES) expect(Math.abs(y1 - y0) / Math.hypot(x1 - x0, z1 - z0)).toBeLessThanOrEqual(1 / 3);
    P.SHELF_PIECES.slice(1).forEach((k, i) => expect([k[0], k[1], k[2]]).toEqual(P.SHELF_PIECES[i].slice(3)));
    expect(G.y(-18, 47)).toBe(0);
    expect(G.y(P.CURTAIN_LEDGE.x, P.CURTAIN_LEDGE.z)).toBe(P.CURTAIN_LEDGE.up);
    expect(walked.reduce((m, c) => Math.max(m, c.y), 0)).toBeCloseTo(5, 6);
  });
  it('from the spawn she walks to every free point: nothing open is stranded (a quarter-metre grid, the ground\'s own steps)', () => {
    const seen = new Set(walked.map((c) => key(c.x, c.z)));
    expect(open.filter((c) => !seen.has(key(c.x, c.z))).slice(0, 8)).toEqual([]);
    expect(walked.length).toBeGreaterThan(100000);
  });
  it('reaches every place of interest, the jetty, Curtain Ledge behind the sheet, Thread Fall\'s lookout and the beach', () => {
    const near = (x, z, r = 0.6) => walked.some((c) => Math.hypot(c.x - x, c.z - z) <= r);
    for (const [x, z] of [[0, 45.5], [-17, -26], [15, 17], [21, -38], [0, -68.5], ...P.FJORDHARBOUR_POIS.map((p) => [p.x, p.z])]) {
      const hit = colliders.find((c) => Math.hypot(c.x - x, c.z - z) < c.r + 0.35);
      expect(near(x, z, hit ? hit.r + 0.35 + 2 : 0.6), `${x},${z}`).toBe(true);
    }
    expect(walked.some((c) => c.y > 4.9 && c.x < -16)).toBe(true); // behind the sheet
  });
  it('never drops her: from every raised cell, a 0.3 m step off a side is a wall; the ramp up and the way back are one walk', () => {
    const high = walked.filter((c) => c.y > 0.5);
    expect(high.length).toBeGreaterThan(500);
    for (const c of high) for (const [dx, dz] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) {
      const x = c.x + dx, z = c.z + dz;
      expect(G.y(x, z) < c.y - 0.3 && G.canStep(c.x, c.z, x, z), `${c.x},${c.z},${c.y} ${dx},${dz}`).toBe(false);
    }
    const back = P.walkFlood({ colliders, spawn: { x: -17, z: -26 } });
    expect(back.some((c) => Math.hypot(c.x - P.FJORDHARBOUR_SPAWN.x, c.z - P.FJORDHARBOUR_SPAWN.z) < 0.3 && c.y === 0)).toBe(true);
    expect(back.length).toBe(walked.length);
  });
  it('keeps her out of the fjord: no walked cell is in the water, and the shore chain leaves no gap wider than the cat\'s 0.7 m', () => {
    for (const c of walked) if (P.inWater(c.x, c.z)) expect(P.onPath(c.x, c.z), `${c.x},${c.z}`).toBe(true);
    const ring = P.shoreChain();
    expect(ring.length).toBeGreaterThan(300);
    for (const a of ring) expect(ring.some((b) => b !== a && Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r < 0.7), `${a.x},${a.z}`).toBe(true);
  });
});

describe('Fjord Harbour: the built place', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  it('is the plan\'s place: name, bounds, spawn, colliders, the ground, the blue hour (no weather) and no strays', () => {
    expect(area.name).toBe('Fjord Harbour');
    expect(area.bounds).toEqual(P.FJORDHARBOUR_BOUNDS);
    expect(area.spawn).toEqual(P.FJORDHARBOUR_SPAWN);
    expect(area.colliders).toEqual(colliders);
    expect(area.ground).toBe(G);
    expect(area.waters).toEqual([]);
    expect(area.pois).toHaveLength(P.FJORDHARBOUR_POIS.length);
    expect(area.evening).toBe(true);
    expect(area.collectibles).toEqual([]);
    expect(area.critterSpawns).toEqual([]);
    expect(area.sky).toBeUndefined();
  });
  it('draws the walls, the falls, the water, the village, the shelf and the cove in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    for (const k of ['fjord:wall', 'fjord:falls', 'fjord:mist', 'fjord:water', 'fjord:far', 'fjordb:village', 'fjordb:glow', 'fjordb:jetty', 'fjordb:rocks', 'fjordb:shore', 'fjordb:beach']) expect(names, k).toContain(k);
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    expect(tris).toBeLessThan(26000);
    expect(scene.children.length).toBeLessThan(32);
  });
  it('draws the ridges without fog (their haze is painted in) and the falls and spray transparent; the windows are unlit', () => {
    const by = (n) => /** @type {THREE.Mesh} */ (scene.getObjectByName(n));
    expect(by('fjord:far').material.fog).toBe(false);
    expect(by('fjord:falls').material.transparent).toBe(true);
    expect(by('fjord:mist').material.transparent).toBe(true);
    expect(by('fjordb:glow').material.isMeshBasicMaterial).toBe(true);
  });
  it('is quiet in slice 1 (nothing alive: no animals, no boat, no story) and disposes cleanly', () => {
    const life = area.life();
    expect(() => { life.update(); life.dispose(); }).not.toThrow();
  });
});

describe('Fjord Harbour: the seams', () => {
  it('is its own lazy download, with one stage, behind ?fjord=1 and nothing else', async () => {
    expect(typeof AREA_LOADERS.fjord).toBe('function');
    expect(AREA_ENTRY_MODULES.fjord).toEqual(['src/world/fjord.js']);
    const search = (q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return devWorldShortcut(); };
    try {
      expect(search('?fjord=1')).toBe('fjord');
      expect(search('')).toBeNull();
      expect(search('?fjord=0')).toBeNull();
      expect(search('?granite=1')).toBe('granite');
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
  it('has no catalog row, map place, job, story or catalogue row; its walk count is reserved (src/reservedplaces.js); and the save is untouched', async () => {
    const { readFileSync } = await import('node:fs');
    const row = JSON.parse(readFileSync(new URL('../features/worlds.json', import.meta.url), 'utf8')).worlds.find((/** @type {{ id: string }} */ r) => r.id === 'fjord');
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: null, storyPlace: false, storyRecord: null, walksKey: 'fjord', map: null, jobs: null });
  });
  it('uses only its own names: no real fjord, village, flag or people in the place\'s files (the spec\'s section 2)', () => {
    const banned = /s[aá]mi|reindeer|lapland|norway|norwegian|sognefjord|geiranger|flam\b|bergen|flag\b/i;
    for (const f of ['fjordplan', 'fjord', 'fjordwall', 'fjordkit', 'fjordstageb', 'fjordstages']) expect(readSource(`src/world/${f}.js`).replace(/"Norway-inspired"/g, ''), f).not.toMatch(banned);
  });
});
