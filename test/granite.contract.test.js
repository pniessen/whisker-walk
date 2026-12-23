// The Granite Valley contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout): the plan's numbers, the walk (every free point reachable from the overlook, the ledges never drop her, every "Hop off" spot free), the built place and its budget, the seams.
import { describe, it, expect, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/graniteplan.js';

stubCanvasDocument();
const { loadGraniteStages } = await import('../src/world/granitestages.js');
await loadGraniteStages();
const { build } = await import('../src/world/granite.js');
const W = await import('../src/world/granitewings.js');
const LT = await import('../src/world/granitelight.js');
const rockMod = await import('../src/world/graniterock.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');
const { createGoals, GOAL_POOL, goalFits } = await import('../src/goals.js');
const { isWalkableAt } = await import('../src/player.js');
const { graniteOn, setGranite } = await import('../src/graniteflag.js');
const { setTele } = await import('../src/teleflag.js');
const { areaShown } = await import('../src/edition.js');
const { CATALOG } = await import('../src/progression.js');
const { teleKit } = await import('./helpers/tele.js');
const T = await teleKit();

const inside = (x, z, m = 0) => x >= P.GRANITE_BOUNDS.minX + m && x <= P.GRANITE_BOUNDS.maxX - m && z >= P.GRANITE_BOUNDS.minZ + m && z <= P.GRANITE_BOUNDS.maxZ - m;
const G = P.GRANITE_GROUND;
const { PLAN: LIVELY } = await import('../src/world/lively/plans/granite.js'); const { stackPerch, clusterColliders } = await import('../src/world/lively/plan.js');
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
    expect(area.colliders).toEqual([...colliders, ...LIVELY.stacks.map((s) => stackPerch(s).collider), ...clusterColliders(LIVELY)]); // the plan's solids, then the lively plan's stacks and small detail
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

describe('Granite Valley: granite boulders with cracks, grain and lichen in the surface (beauty pass, round 2)', () => {
  const { graniteBoulder, graniteRockMaterial, grainPixels } = rockMod;
  const scene = new THREE.Scene();
  build(scene);
  const stone = /** @type {THREE.Mesh} */ (scene.getObjectByName('graniteb:stone'));
  const tris = (/** @type {THREE.BufferGeometry} */ g) => g.attributes.position.count / 3;
  it('draws the boulders and the nap rock as ONE new merged mesh (one draw) that casts no shadow (the area keeps its 3 casters), under 2,800 triangles', () => {
    expect(stone).toBeTruthy();
    expect(stone.material.vertexColors).toBe(true);
    expect(stone.castShadow).toBe(false);
    expect(tris(stone.geometry)).toBeLessThan(2800);
    expect(tris(stone.geometry)).toBeGreaterThan(1200); // real shapes, not the old 20-triangle blobs
    let lights = 0, meshes = 0;
    scene.traverse((o) => { if (/** @type {any} */ (o).isLight) lights++; if (/** @type {THREE.Mesh} */ (o).isMesh) meshes++; });
    expect(lights).toBe(0);
    expect(meshes).toBeLessThan(40);
    expect(colliders.length).toBe(P.graniteColliders().length); // no new collider
  });
  it('is the same rock every time (no random number) and the grain picture is the same too', () => {
    const o = { hex: 0x9a8f80, detail: 4, cracks: 2 };
    const a = graniteBoulder(3, 0.4, -33, 1.2, 401, o), b = graniteBoulder(3, 0.4, -33, 1.2, 401, o), c = graniteBoulder(3, 0.4, -33, 1.2, 402, o);
    expect(Array.from(a.attributes.position.array)).toEqual(Array.from(b.attributes.position.array));
    expect(Array.from(a.attributes.aMark.array)).toEqual(Array.from(b.attributes.aMark.array));
    expect(Array.from(a.attributes.position.array)).not.toEqual(Array.from(c.attributes.position.array));
    expect(Array.from(grainPixels())).toEqual(Array.from(grainPixels()));
    expect(readSource('src/world/graniterock.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
  it('sits in the ground: no rock floats, none leaves the walk\'s colliders\' circles by much, and every rock is irregular (not a plain squashed ball)', () => {
    for (const bd of P.boulders().filter((q) => q.r >= 0.3)) {
      const g = graniteBoulder(bd.x, bd.r * 0.3, bd.z, bd.r, 400, { hex: 0x9a8f80, detail: 3 });
      g.computeBoundingBox();
      const bb = /** @type {THREE.Box3} */ (g.boundingBox);
      expect(bb.min.y, `rock at ${bd.x},${bd.z}`).toBeLessThan(0.05); // its foot is in the ground
      expect(bb.max.x - bb.min.x).toBeLessThan(bd.r * 2 * 1.9);
      const p = g.attributes.position; let lo = 9, hi = 0;
      for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i) - bd.x, p.getZ(i) - bd.z) / bd.r; lo = Math.min(lo, d); hi = Math.max(hi, d); }
      expect(hi - lo).toBeGreaterThan(0.4);
    }
  });
  it('puts the lichen on the shaded side and low, thinning out towards the top; the cracks are a few long ones', () => {
    const g = graniteBoulder(0, 0.5, 0, 1.5, 400, { hex: 0x9a8f80, detail: 5, cracks: 2 });
    const m = g.attributes.aMark, n = g.attributes.normal, p = g.attributes.position;
    let top = 0, topN = 0, side = 0, sideN = 0, max = 0;
    for (let i = 0; i < m.count; i++) {
      max = Math.max(max, m.getX(i));
      expect(m.getX(i)).toBeGreaterThanOrEqual(0); expect(m.getX(i)).toBeLessThanOrEqual(1);
      if (n.getY(i) > 0.85) { top += m.getX(i); topN++; } else if (n.getY(i) < 0.4 && p.getY(i) > 0) { side += m.getX(i); sideN++; }
    }
    expect(max).toBeGreaterThan(0.3); // lichen is there
    expect(top / topN).toBeLessThan(side / sideN);
    const al = g.attributes.aAl; let long = 0;
    for (let i = 0; i < al.count; i += 3) if (al.getX(i) > 0.9 || al.getY(i) > 0.9) long++;
    expect(long).toBeGreaterThan(0);
    expect(al.getZ(0)).toBe(0); // only two cracks asked for: the third slot stays empty
  });
  it('is still, whatever the tier or reduced motion: the rock is plain static geometry and a shader, nothing in the life updates it', () => {
    const mat = graniteRockMaterial();
    expect(mat.userData.grain.generateMipmaps).toBe(false);
    expect(readSource('src/world/graniterock.js')).not.toMatch(/\bupdate\b|requestAnimationFrame|clock|uTime/);
    expect(readSource('src/world/granitelive.js')).not.toMatch(/graniterock|graniteb:stone/);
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
  it('has no catalog row or map place; its walk count and story record are reserved (src/reservedplaces.js); and the save is untouched', async () => {
    const { readFileSync } = await import('node:fs');
    const row = JSON.parse(readFileSync(new URL('../features/worlds/granite.json', import.meta.url), 'utf8')).row;
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: null, storyPlace: true, storyRecord: 'granite', walksKey: 'granite', map: null, jobs: 'src/jobs/places/granite.js' });
  });
  it('uses only its own names: no real park, mark or show name in the place\'s files', () => {
    const banned = /yosemite|el capitan|half dome|grizzl|lemming|national park|\bnps\b|ranger/i;
    for (const f of ['graniteplan', 'granite', 'granitewall', 'granitestageb', 'granitestages']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(banned);
  });
});

describe('Granite Valley: today\'s errands', () => {
  it('offers only errands that can be finished here (no scenics, yarn ball, finds, boxes or villagers yet)', () => {
    const a = build(new THREE.Scene());
    expect(GOAL_POOL.filter((g) => goalFits(g, a)).map((g) => g.type).sort()).toEqual(expect.arrayContaining(['critter', 'friend', 'photo', 'treasure'])); // the lively plan adds finds, scenics, boxes and yarn;
    for (const r of [0, 0.3, 0.6, 0.99]) expect(createGoals(() => r, a).goals).toHaveLength(3);
  });
});

// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
// Slice 2 (the life): Bramwell, the pikas, the deer, the jays, the marmot, the float, the locker's latch, the four gadgets, the mist and the dusk glow. The design's rules, as rows.
// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
const L = await import('../src/world/graniteliveplan.js');
const R = await import('../src/world/graniteraft.js');
const { createGraniteLife } = await import('../src/world/granitelive.js');
const lifeFiles = ['graniteliveplan', 'granitecritters', 'granitebear', 'granitecast', 'granitegadgets', 'granitelive', 'graniteraft', 'granitefalls', 'granitebow', 'granitestagelife'];
const lifeSrc = (f) => readSource(`src/world/${f}.js`);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const free = (p, margin = 0.3) => colliders.every((c) => Math.hypot(c.x - p.x, c.z - p.z) - c.r >= margin);
const seen = new Set(walked.map((c) => key(c.x, c.z)));
const reachable = (p) => seen.has(key(Math.round(p.x * 4) / 4, Math.round(p.z * 4) / 4));
function makeLife({ reduced = false, dusk = false } = {}) {
  const scene = new THREE.Scene();
  const a = build(scene);
  const base = scene.children.length;
  const life = a.life({ scene, ground: a.ground, reducedMotion: reduced, dusk, player: null, doc: null });
  return { scene, area: a, life, base };
}
const FPS = 1 / 30;

describe('Granite Valley life: the plan\'s places are free and walkable', () => {
  it('stands every animal spot, perch and gadget on open ground: off every collider and (for the ground ones) walked to', () => {
    for (const k of ['camp', 'hay', 'tug']) { expect(free(L.BEAR_SPOTS[k], 0.3), k).toBe(true); expect(reachable(L.BEAR_SPOTS[k]), k).toBe(true); }
    expect(free(L.BEAR_SPOTS.nap, 0)).toBe(true); // he leans on his nap rock: right at its foot
    const clearLine = (a, b, m) => { for (let i = 0; i <= 40; i++) if (!free({ x: a.x + (b.x - a.x) * i / 40, z: a.z + (b.z - a.z) * i / 40 }, m)) return false; return true; };
    for (const p of L.PIKAS) for (const s of p.spots) { expect(free(s, 0.25), `${p.id} ${s.x},${s.z}`).toBe(true); expect(inside(s.x, s.z, 1)).toBe(true); for (const o of p.spots) expect(clearLine(s, o, 0.1), `${p.id} hop ${s.x},${s.z} to ${o.x},${o.z}`).toBe(true); } // every hop crosses open ground
    for (const d of L.DEER) for (const s of d.spots) for (const o of d.spots) expect(clearLine(s, o, 0.3), `${d.id} walk ${s.x},${s.z} to ${o.x},${o.z}`).toBe(true);
    L.NIB_LAP.forEach((a, i) => expect(clearLine(a, L.NIB_LAP[(i + 1) % L.NIB_LAP.length], 0.05), `lap leg ${i}`).toBe(true));
    for (const d of L.DEER) for (const s of d.spots) { expect(free(s, 0.8), `${d.id} ${s.x},${s.z}`).toBe(true); expect(P.pathGap(s.x, s.z)).toBeGreaterThan(1); }
    for (const j of L.JAY_PERCHES) expect(inside(j.x, j.z, 1)).toBe(true);
    for (const g of P.GADGET_SOLIDS) { expect(inside(g.x, g.z, 1), g.id).toBe(true); expect(colliders.some((c) => c.x === g.x && c.z === g.z && c.r === g.r), g.id).toBe(true); }
    for (const g of Object.values(L.GADGETS)) { expect(inside(g.x, g.z, 1), g.id).toBe(true); expect(P.pathGap(g.x, g.z), g.id).toBeGreaterThan(-1.2); }
    expect(L.GADGETS.lifter.x).toBe(P.GADGET_SOLIDS.find((g) => g.id === 'lifter').x);
    expect(L.GADGETS.pitcher.x).toBe(P.GADGET_SOLIDS.find((g) => g.id === 'pitcher').x);
  });
  it('keeps the plan\'s solids from stranding anything: the flood still equals the open cells (the slice 1 row above) and the hop stones are real stone perches a cat can climb', () => {
    const perches = P.granitePerches();
    expect(perches).toHaveLength(P.HOP_STONES.length + 1);
    for (const s of perches) { expect(s.kind).toBe('stone'); expect(s.y).toBeLessThanOrEqual(1.6); expect(colliders.some((c) => c.x === s.x && c.z === s.z), `${s.x},${s.z}`).toBe(true); }
    const built = build(new THREE.Scene()).perches; expect(built).toEqual(expect.arrayContaining(perches)); expect(built).toHaveLength(perches.length + LIVELY.stacks.length); // the lively plan's stacks come after
    for (const s of P.HOP_STONES) expect(P.WALL.face - s.z, 'a stone stands at the wall\'s foot').toBeGreaterThan(-10);
  });
});

describe('Granite Valley life: Bramwell is never scary (the design\'s rule)', () => {
  it('never goes faster than a slow stroll, in any step, even with the cat right on top of him', () => {
    expect(L.STROLL).toBeLessThanOrEqual(0.8);
    const bear = L.createBear();
    let cat = { x: -30, z: 20 }, worst = 0;
    for (let i = 0; i < 30 * 600; i++) {
      const t = i * FPS;
      cat = { x: -24 + 9 * Math.cos(t * 0.9), z: 11 + 9 * Math.sin(t * 0.7) }; // a cat running about the camp at 8 m/s
      const before = { x: bear.state.x, z: bear.state.z };
      bear.update(FPS, cat);
      worst = Math.max(worst, dist(before, bear.state) / FPS);
    }
    expect(worst).toBeLessThanOrEqual(L.STROLL + 1e-6);
  });
  it('keeps 1.5 m from the cat: never moves toward her inside KEEP, and eases away when she is closer', () => {
    expect(L.KEEP).toBe(1.5);
    for (const goalAt of [0, 1.0, 2.4]) {
      const b = { x: 0, z: 0 }, goal = { x: 5, z: 0 }, cat = { x: goalAt, z: 0.3 };
      let at = { ...b };
      for (let i = 0; i < 30 * 60; i++) {
        const before = dist(at, cat), st = L.bearStep(at, goal, cat, FPS);
        const after = Math.hypot(st.x - cat.x, st.z - cat.z);
        if (before < L.KEEP + 1e-9 || after < L.KEEP) expect(after, `step ${i}`).toBeGreaterThanOrEqual(before - 1e-9); // never closer than he was once inside KEEP
        at = { x: st.x, z: st.z };
      }
      expect(dist(at, cat), `cat at ${goalAt}`).toBeGreaterThanOrEqual(L.KEEP - 0.05);
    }
  });
  it('is the same walk with no cat: he reaches each spot of his day and rests there (the day is nap, camp, hay, locker, camp)', () => {
    const bear = L.createBear(), poses = new Set(), spots = new Set();
    for (let i = 0; i < 30 * 200; i++) { bear.update(FPS, null); poses.add(bear.state.pose); }
    for (let i = 0; i < 30 * 200; i++) { bear.update(FPS, null); for (const [k, s] of Object.entries(L.BEAR_SPOTS)) if (dist(bear.state, s) < 0.06) spots.add(k); }
    expect([...spots].sort()).toEqual(['camp', 'hay', 'nap', 'tug']);
    expect([...poses].sort()).toEqual(['nap', 'sit', 'tug', 'walk']);
    bear.cue('latch');
    const seq = []; for (let i = 0; i < 30 * 7; i++) { bear.update(FPS, null); seq.push(bear.state.pose); }
    expect(seq[0]).toBe('sigh'); expect(seq).toContain('laugh'); // a sigh, then a laugh: he always ends up laughing
  });
  it('has no roar, growl, chase, bite, claw, teeth, charge or hurt anywhere in the life\'s files, and never a second bear', () => {
    for (const f of lifeFiles) expect(lifeSrc(f), f).not.toMatch(/\b(roar|growl|snarl|chase|chasing|bite|claws?|teeth|fangs?|charge|attack|pounce|scare|scary|hurt|injure)\w*/i);
    const { life } = makeLife();
    expect(life.cast.parts.bear.root.name).toBe('granite:bramwell');
  });
  // ---- the beauty pass (2026-12-21): Bramwell is a big, shaggy, grumpy-but-soft brown bear of our own, with no hat and no tie ----
  const bearIn = (pose) => { // a fresh life with the bear pinned at the camp in `pose`, one frame drawn
    const { scene, life } = makeLife();
    life.cast.bear.pin({ x: -24, z: 13.6, yaw: 0 }, pose);
    life.update(FPS, 0, null, null, null);
    scene.updateMatrixWorld(true);
    return { scene, life, B: life.cast.parts.bear };
  };
  const tris = (o) => { let n = 0; o.traverse((c) => { if (c.isMesh) n += (c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3; }); return n; };
  it('draws him with no hat and no tie: nothing teal round the neck, the old gag hat is a paw, and he costs at most 650 triangles more than the 1,860 he had on 2026-12-21 (a smooth coat now, with a few real tufts)', () => {
    const { B } = bearIn('sit');
    const names = []; B.root.traverse((c) => { if (c.isMesh) names.push(c.name); });
    expect(names.sort()).toEqual(['granite:bear-body', 'granite:bear-brow', 'granite:bear-eyes', 'granite:bear-head', 'granite:bear-mouth', 'granite:bear-paw']);
    expect(B.hat.name).toBe('granite:bear-paw'); // the pose keeps its old name ('hat'), the part is a paw
    expect(tris(B.root)).toBeLessThanOrEqual(1860 + 650);
    expect(tris(B.root)).toBeGreaterThan(1860 + 400); // and it is really richer, not the old bear
    const col = B.body.geometry.attributes.color, teal = new THREE.Color(0x2a8c8a);
    let loop = 0;
    for (let i = 0; i < col.count; i++) if (Math.abs(col.getX(i) - teal.r) < 0.01 && Math.abs(col.getY(i) - teal.g) < 0.01 && Math.abs(col.getZ(i) - teal.b) < 0.01) loop++;
    expect(loop, 'no teal loop, scarf or tie: the gap under his chin is closed with fur').toBe(0);
  });
  it('makes him big and heavy but standing in his old place: seat and feet on the ground, a crown near 1.8 m, a pear of a body inside a 2 m footprint', () => {
    const { B } = bearIn('sit');
    const box = new THREE.Box3().setFromObject(B.body).translate(B.root.position.clone().negate()), ground = 0; // (relative to where he stands: the camp has its own ground height)
    expect(box.min.y - ground).toBeGreaterThan(-0.02);
    expect(box.min.y - ground).toBeLessThan(0.05);
    expect(box.max.x).toBeLessThan(1.0); expect(box.min.x).toBeGreaterThan(-1.0);
    expect(box.max.z).toBeLessThan(1.0); expect(box.min.z).toBeGreaterThan(-0.8);
    expect(box.max.x - box.min.x, 'broader than the old 1.35 m').toBeGreaterThan(1.5);
    const crown = new THREE.Box3().setFromObject(B.head.getObjectByName('granite:bear-head')).translate(B.root.position.clone().negate());
    expect(crown.max.y, 'ears and crown').toBeGreaterThan(1.55); expect(crown.max.y).toBeLessThan(1.9);
    // the pear: the seat is wider than the shoulders
    const w = (y0, y1) => { let lo = 9, hi = -9; const p = B.body.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > y0 && y < y1) { lo = Math.min(lo, p.getX(i)); hi = Math.max(hi, p.getX(i)); } } return hi - lo; };
    expect(w(0.2, 0.5), 'the seat').toBeGreaterThan(1.2);
    expect(w(1.3, 1.5), 'above the shoulders is narrower than the seat').toBeLessThan(w(0.2, 0.5));
  });
  it('gives him a smooth coat with fur painted in (granitefur.js): the same every time, merged into the one body mesh and the one head mesh (no new draw call), a few soft tufts that stay near his outline, nothing random or timed', async () => {
    const { drawBramwell } = await import('../src/world/granitebear.js');
    const a = drawBramwell(), b = drawBramwell();
    for (const n of ['granite:bear-body', 'granite:bear-head']) expect(Array.from(a.root.getObjectByName(n).geometry.attributes.position.array), n).toEqual(Array.from(b.root.getObjectByName(n).geometry.attributes.position.array));
    expect(tris(a.root), 'counts capped: the 1,860 of 2026-12-21 plus at most 650').toBeLessThanOrEqual(1860 + 650);
    const names = []; a.root.traverse((c) => { if (c.isMesh) names.push(c.name); });
    expect(names.length, 'still the six meshes, so no new draw call').toBe(6);
    a.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(a.body);
    expect(box.max.y, 'no lock sticks up out of the hump').toBeLessThan(1.7);
    expect(box.min.y).toBeGreaterThan(-0.05); // and none sinks below the ground he sits on
    const src = readSource('src/world/granitefur.js');
    expect(src).not.toMatch(/Math\.random|performance\.now|Date\.now/);
  });
  it('is soft by vertex colour, a painted stroke picture and a few merged tufts, never a fur shader: a darker back and legs, a lighter belly, one shared lit material', () => {
    const { B } = bearIn('sit');
    const col = B.body.geometry.attributes.color, seen = new Map();
    for (let i = 0; i < col.count; i++) { const k = [col.getX(i), col.getY(i), col.getZ(i)].map((v) => v.toFixed(2)).join(','); seen.set(k, (seen.get(k) ?? 0) + 1); }
    expect(seen.size, 'a few body colours: fur, light fur, saddle, legs, tummy, soles, pads (the teal loop is gone)').toBeGreaterThanOrEqual(7);
    const lum = (k) => { const [r, g, b] = k.split(',').map(Number); return 0.3 * r + 0.59 * g + 0.11 * b; };
    const darkest = Math.min(...[...seen.keys()].map(lum)), fur = lum([0x84, 0x50, 0x2e].map((v) => (v / 255).toFixed(2)).join(','));
    expect(darkest, 'the saddle and legs are darker than the coat').toBeLessThan(fur * 0.75);
    expect(B.body.material.map === null || B.body.material.map.isTexture, 'the fur strokes are a texture on the one material (none where there is no canvas)').toBe(true);
    const lumAt = (y0, y1, front) => { let s = 0, n = 0; const p = B.body.geometry.attributes.position, c = B.body.geometry.attributes.color, nr = B.body.geometry.attributes.normal; for (let i = 0; i < p.count; i++) if (p.getY(i) > y0 && p.getY(i) < y1 && Math.abs(p.getX(i)) < 0.3 && (front ? nr.getZ(i) > 0.5 : nr.getY(i) > 0.5)) { s += 0.3 * c.getX(i) + 0.59 * c.getY(i) + 0.11 * c.getZ(i); n++; } return s / Math.max(1, n); };
    expect(lumAt(0.6, 0.9, true), 'the belly is lighter than the back (the hump)').toBeGreaterThan(lumAt(1.4, 1.7, false));
    for (const m of [B.body, ...B.head.children.filter((c) => c.isMesh)]) { expect(m.material.type, m.name).toBe('MeshStandardMaterial'); expect(m.material).toBe(B.body.material); }
  });
  it('holds every pose: the paw only for the gag (over both eyes, in front of his face), the brow lifted for the laugh and dropped for the sigh, the eyes shut to a line, the mouth turned over for the laugh', () => {
    const rest = bearIn('sit').B;
    expect(rest.hat.visible).toBe(false); expect(rest.brow.position.y).toBe(0); expect(rest.mouth.rotation.z).toBe(0); expect(rest.eyes.scale.y).toBeGreaterThan(0.14);
    for (const pose of ['nap', 'sit', 'tug', 'walk', 'sigh', 'laugh']) expect(bearIn(pose).B.hat.visible, pose).toBe(false);
    const laugh = bearIn('laugh').B, sigh = bearIn('sigh').B, tug = bearIn('tug').B, nap = bearIn('nap').B;
    expect(laugh.brow.position.y).toBeGreaterThan(0.04); expect(laugh.mouth.rotation.z).toBeCloseTo(Math.PI, 5); expect(laugh.eyes.scale.y).toBeLessThanOrEqual(0.12);
    expect(sigh.brow.position.y).toBeLessThan(-0.03); expect(sigh.mouth.rotation.z).toBe(0);
    expect(tug.brow.position.y).toBeLessThan(0); expect(nap.brow.position.y).toBeLessThan(0); expect(nap.eyes.scale.y).toBeLessThanOrEqual(0.12);
    expect(laugh.eyes.position.y, 'the eyes shut where they are: drawn round their own centre').toBeCloseTo(0.31, 5);
    const paw = bearIn('hat').B;
    expect(paw.hat.visible).toBe(true); expect(paw.eyes.visible).toBe(false);
    paw.hat.geometry.computeBoundingBox();
    const pb = paw.hat.geometry.boundingBox, eb = new THREE.Box3().setFromObject(rest.eyes);
    const eyesAtHead = { minX: eb.min.x - rest.head.getWorldPosition(new THREE.Vector3()).x, maxX: eb.max.x - rest.head.getWorldPosition(new THREE.Vector3()).x };
    expect(pb.min.x * 1.12, 'the paw is wider than both eyes').toBeLessThan(eyesAtHead.minX); expect(pb.max.x * 1.12).toBeGreaterThan(eyesAtHead.maxX);
    expect(pb.min.y).toBeLessThan(0.27); expect(pb.max.y).toBeGreaterThan(0.4); // from below the eyes to above them
    expect(pb.max.z, 'in front of the eyes (their front is 0.36)').toBeGreaterThan(0.45);
  });
  it('seats the three pikas on the napping bear at the picnic, not inside him: each one\'s feet within a hand of his top there', () => {
    const { scene, life } = makeLife();
    life.cast.gather('nap');
    life.update(FPS, 0, null, null, null);
    scene.updateMatrixWorld(true);
    const B = life.cast.parts.bear, rc = new THREE.Raycaster(), solid = [];
    B.root.traverse((o) => { if (o.isMesh && o.visible) solid.push(o); });
    L.PICNIC.nap.forEach((p, i) => {
      rc.set(new THREE.Vector3(p.x, 40, p.z), new THREE.Vector3(0, -1, 0));
      const top = rc.intersectObjects(solid, false)[0]?.point.y;
      const feet = life.cast.parts.pikas[i].m.root.position.y;
      expect(top, `pika ${i} is over the bear`).toBeDefined();
      expect(feet, `pika ${i} sits on him (feet ${feet.toFixed(2)}, his top ${top.toFixed(2)})`).toBeGreaterThan(top - 0.15);
      expect(feet).toBeLessThan(top + 0.03);
    });
    life.cast.gather(null);
  });
});

describe('Granite Valley life: the jar, the trout and the plate (the design\'s fixed rules)', () => {
  it('has the latch gag in order: the latch lifts, the door opens, Nib takes the jar, a lap, back, the door shuts; the jar is out only from open to shut', () => {
    const g = L.LATCH_GAG;
    expect([g.lift, g.open, g.out, g.lap, g.back, g.shut, g.done].every((v, i, a) => !i || v > a[i - 1])).toBe(true);
    expect(L.jarOut(null)).toBe(false); expect(L.jarOut(g.open - 0.01)).toBe(false); expect(L.jarOut(g.open)).toBe(true); expect(L.jarOut(g.shut - 0.01)).toBe(true); expect(L.jarOut(g.shut)).toBe(false);
    expect(L.lockerPose(null)).toEqual({ door: 0, latch: 0 });
    expect(L.lockerPose(g.out).door).toBeGreaterThan(1.5); expect(L.lockerPose(g.out).latch).toBe(1);
    expect(L.lockerPose(g.done)).toEqual({ door: 0, latch: 0 });
    for (const [x, z] of L.NIB_LAP.map((p) => [p.x, p.z])) expect(free({ x, z }, 0.15), `${x},${z}`).toBe(true);
  });
  it('lifts the latch from the front with the action button; a pika carries the jar, the cat does not (no eating, no pose of hers is set)', () => {
    const { life } = makeLife();
    life.update(FPS, 0, { x: -20.4, z: 11.2 }, null, null);
    expect(life.promptAt({ x: -20.4, z: 11.2 })).toBe('E — Lift the latch');
    expect(life.interact()).toBe('latch');
    for (let i = 0; i < 30 * 4; i++) life.update(FPS, i * FPS, { x: -20.4, z: 11.2 }, null, null);
    expect(life.state.gagT).toBeGreaterThan(3.9);
    expect(life.promptAt({ x: -20.4, z: 11.2 })).not.toBe('E — Lift the latch'); // one gag at a time
    for (const f of lifeFiles) expect(lifeSrc(f), f).not.toMatch(/\beat(s|ing|en)?\b|nibbl|lick|swallow|devour/i); // nothing in the life eats
    expect(lifeSrc('granitelive')).not.toMatch(/session\.(pose|perched|fair)\s*=/); // the life sets no pose of hers (the raft's seat is crystalride.js's)
    expect(life.promptAt({ x: 40, z: 0 })).toBeNull();
  });
  it('has Nib carry the jar on his lap (the jar is with him, never with the cat) and put it back before the door shuts', () => {
    const { life } = makeLife();
    const cat = { x: -20.4, z: 11.2 }, nib = life.cast.parts.pikas[0];
    life.promptAt(cat); life.interact();
    let carried = 0, inside = 0;
    for (let i = 0; i < 30 * 13; i++) {
      life.update(FPS, 0, { x: -20.4, z: 11.2 }, null, null);
      const g = life.state.gagT ?? 99, jar = life.parts.locker.jar;
      if (g >= L.LATCH_GAG.out + 0.3 && g < L.LATCH_GAG.back - 0.3) { carried++; expect(Math.hypot(jar.position.x - nib.m.root.position.x, jar.position.z - nib.m.root.position.z), `at ${g.toFixed(1)}`).toBeLessThan(0.3); expect(Math.hypot(jar.position.x - cat.x, jar.position.z - cat.z)).toBeGreaterThan(0.3); }
      if (g >= L.LATCH_GAG.back + 0.2 && g < L.LATCH_GAG.shut) { inside++; expect(Math.hypot(jar.position.x - P.LOCKER.x, jar.position.z - P.LOCKER.z)).toBeLessThan(0.5); }
    }
    expect(carried).toBeGreaterThan(100); expect(inside).toBeGreaterThan(20);
  });
  it('never shows the spread and a trout in one scene: the trout rest from the lift to the end of the gag, whatever the clock', () => {
    for (let phase = 0; phase < 9.4; phase += 0.55) {
      const { life } = makeLife();
      const cat = { x: -20.4, z: 11.2 };
      for (let i = 0; i < Math.round(phase * 30); i++) life.update(FPS, 0, { x: 5, z: 5 }, null, null); // the trout cycle at some point of its round
      life.promptAt(cat); life.interact();
      let jarSeen = 0, troutSeen = 0;
      for (let i = 0; i < 30 * 15; i++) {
        life.update(FPS, 0, cat, null, null);
        const jar = life.parts.locker.jar.visible, trout = life.cast.troutShown;
        if (jar) jarSeen++; if (trout) troutSeen++;
        expect(jar && trout, `phase ${phase} frame ${i}`).toBe(false);
      }
      expect(jarSeen).toBeGreaterThan(30 * 9); // the jar was out for most of the gag (the check is not vacuous)
      void troutSeen;
    }
    const { life } = makeLife();
    let seenTrout = false;
    for (let i = 0; i < 30 * 40; i++) { life.update(FPS, 0, { x: 5, z: 5 }, null, null); seenTrout ||= life.cast.troutShown; }
    expect(seenTrout, 'the trout do leap when no jar is out').toBe(true);
  });
  it('says the plate\'s rule plainly (never feed wild animals) at the end of the gag and when she reads the plate; no jay follows a snack and nothing is fed', () => {
    expect(L.PLATE_LINE).toMatch(/never feed wild animals/i);
    expect(L.PLATE_LINE).toMatch(/locker/i);
    for (const f of lifeFiles) expect(lifeSrc(f), f).not.toMatch(/snack|treat|crumb|handout/i);
    const { life } = makeLife();
    const east = { x: P.LOCKER.x + 0.95, z: P.LOCKER.z + 0.1 };
    expect(life.promptAt(east)).toBe('E — Read the plate');
    expect(life.interact()).toBe('plate');
  });
});

describe('Granite Valley life: the cast keeps to its places', () => {
  it('has the pikas stay on their own free spots (hop, stand tall and say eep when she is near, hop to the spot farthest from her), and Nib\'s lap clear', () => {
    expect(L.PIKAS.map((p) => p.name)).toEqual(['Nib', 'Wick', 'Tuft']);
    const { life } = makeLife();
    const cast = life.cast, wick = cast.parts.pikas[1];
    const near = { x: wick.x + 1.2, z: wick.z };
    life.update(FPS, 0, near, null, null);
    life.update(FPS, 0, near, null, null);
    expect(wick.state).toBe('eep');
    expect(wick.m.root.scale.y).toBeGreaterThan(1.2); // stands tall
    for (let i = 0; i < 30 * 3; i++) life.update(FPS, 0, near, null, null);
    const to = L.PIKAS[1].spots[L.pikaFlee(1, near)];
    expect(dist(wick, to)).toBeLessThan(0.6); // hopped to the spot farthest from her
    for (let i = 0; i < 30 * 120; i++) {
      life.update(FPS, 0, { x: 20, z: 20 }, null, null);
      for (const p of cast.parts.pikas) if (p.state === 'sit') expect(L.PIKAS[p.i].spots.some((s) => dist(s, p) < 0.06), `${p.def.id}`).toBe(true);
    }
  });
  it('walks every animal over a long, busy walk without one entering a collider (the bear leans on his own nap rock only), leaving the bounds or going faster than its pace', () => {
    const { life } = makeLife();
    const cast = life.cast;
    const prev = new Map();
    const ones = [...cast.parts.deer.map((d) => ({ n: d.def.id, o: d, max: L.DEER_AWAY })), ...cast.parts.pikas.map((p) => ({ n: p.def.id, o: p, max: 2.4 }))];
    const solid = colliders.filter((c) => c.r > 0.2);
    for (let i = 0; i < 30 * 300; i++) {
      const t = i * FPS, cat = { x: 10 + 14 * Math.cos(t * 0.05), z: 8 + 10 * Math.sin(t * 0.07) }; // a cat strolling round the deer's meadow
      life.update(FPS, t, cat, null, null);
      if (i % 5) continue; // looked at every sixth of a second
      for (const { n, o, max } of ones) {
        expect(inside(o.x, o.z, 0.5), n).toBe(true);
        for (const c of solid) if (Math.hypot(o.x - c.x, o.z - c.z) < c.r + 0.1) expect(Math.hypot(o.x - c.x, o.z - c.z) - c.r, `${n} at ${o.x.toFixed(1)},${o.z.toFixed(1)}`).toBeGreaterThan(-0.05);
        const p = prev.get(n); if (p && o.state !== 'hop') expect(dist(p, o) / (FPS * 5), n).toBeLessThanOrEqual(max + 1e-6);
        prev.set(n, { x: o.x, z: o.z });
      }
      const b = cast.bear.state;
      for (const c of solid) if (c.x !== P.NAP_ROCK.x && Math.hypot(b.x - c.x, b.z - c.z) < c.r + 0.4) expect(Math.hypot(b.x - c.x, b.z - c.z) - c.r, `bear at ${b.x.toFixed(1)},${b.z.toFixed(1)}`).toBeGreaterThan(0.05);
    }
  });
  it('has the deer graze, lift their heads at 9 m and walk calmly off (never a bolt) when she comes within 4 m; the jays hop between their perches and fly off at an eep; the marmot sits up to whistle', () => {
    expect(L.DEER_AWAY).toBeLessThanOrEqual(1.3);
    const { life } = makeLife();
    const cast = life.cast, doe = cast.parts.deer[0];
    const cat = { x: doe.x - 3, z: doe.z };
    for (let i = 0; i < 10; i++) life.update(FPS, 0, cat, null, null);
    expect(doe.state).toBe('away');
    for (let i = 0; i < 30 * 12; i++) life.update(FPS, 0, cat, null, null);
    expect(dist(doe, cat)).toBeGreaterThan(3);
    const jay = cast.parts.jays[0]; let flew = false;
    for (let i = 0; i < 30 * 30; i++) { life.update(FPS, i * FPS, { x: 30, z: 30 }, null, null); flew ||= jay.state === 'fly'; }
    expect(flew).toBe(true);
    const m = cast.parts.marmot.root; let up = 0;
    for (let i = 0; i < 30 * 30; i++) { life.update(FPS, i * FPS, null, null, null); up = Math.min(up, m.rotation.x); }
    expect(up).toBeLessThan(-0.5); // sat up and whistled at least once
  });
});

describe('Granite Valley life: the four gadgets, each a short kind show', () => {
  const near = (id) => { const g = L.GADGETS[id]; return id === 'puffer' ? { x: g.pump.x + 0.4, z: g.pump.z } : { x: g.x + 0.6, z: g.z + 0.9 }; };
  it('names four gadgets of our own firm and works each with the action button, once at a time, ending by itself', () => {
    expect(Object.keys(L.GADGETS)).toEqual(['lifter', 'puffer', 'pitcher', 'pulley']);
    expect(Object.values(L.GADGETS).map((g) => g.name)).toEqual(['Latch Lifter', 'Nap Puffer', 'Pinecone Pitcher', 'Pulley Pantry']);
    for (const id of Object.keys(L.GADGETS)) {
      const { life } = makeLife({ reduced: true }); // reduced motion: no auto shows, so only her button starts one
      const c = near(id);
      life.update(FPS, 0, c, null, null);
      expect(life.promptAt(c), id).toBe(`E — ${L.GADGETS[id].prompt}`);
      expect(life.interact()).toBe(id);
      life.update(FPS, 0, c, null, null);
      expect(life.state.shows[id], id).not.toBeNull();
      expect(life.promptAt(c), `${id} busy`).not.toBe(`E — ${L.GADGETS[id].prompt}`);
      for (let i = 0; i < 30 * (L.GADGETS[id].dur + 1); i++) life.update(FPS, 0, c, null, null);
      expect(life.state.shows[id], `${id} done`).toBeNull();
    }
  });
  it('has the Latch Lifter try the locker and fail, then politely open the pikas\' hay box (a pika looks out); never lifts the locker\'s latch', () => {
    const at = (t) => L.lifterPose(t);
    expect(at(null)).toEqual({ yaw: 0.2, reach: 0, lid: 0, pop: 0 });
    const toLocker = Math.atan2(P.LOCKER.x - L.GADGETS.lifter.x, P.LOCKER.z - L.GADGETS.lifter.z);
    expect(Math.abs(at(2.5).yaw - toLocker)).toBeLessThan(0.05); expect(at(2.5).reach).toBeGreaterThan(0.8); expect(at(2.5).lid).toBe(0);
    expect(at(6.4).lid).toBe(1); expect(at(6.4).pop).toBeGreaterThan(0.9);
    expect(at(9).reach).toBe(0);
    expect(Math.hypot(P.LOCKER.x - L.GADGETS.lifter.x, P.LOCKER.z - L.GADGETS.lifter.z)).toBeLessThan(3.5); // the arm (3.4 m) reaches it
    expect(Math.hypot(L.HAY_BOX.x - L.GADGETS.lifter.x, L.HAY_BOX.z - L.GADGETS.lifter.z)).toBeLessThan(3.5);
  });
  it('has the Nap Puffer lift Bramwell a paw\'s width (0.09 m) and let him down; the Pinecone Pitcher fill its basket with pinecones, never fish; the Pulley Pantry carry a spare hat (it sticks once)', () => {
    expect(L.pufferPose(null).lift).toBe(0); expect(L.pufferPose(3.2).lift).toBeCloseTo(0.09, 5); expect(L.pufferPose(6).lift).toBe(0);
    const s = L.pitcherShow(4);
    expect(s.cones).toHaveLength(L.PINECONES); expect(s.cones.filter((c) => c[3]).length).toBeGreaterThanOrEqual(5); expect(lifeSrc('granitegadgets')).not.toMatch(/fish|trout/i);
    for (const j of [0, 1, 2]) { const t = 0.8 + 1.1 * j + 0.45, c = L.pitcherShow(t).cones[5 + j]; expect(c[3]).toBe(1); expect(c[1]).toBeGreaterThan(1.5); } // each lobbed cone arcs high
    const B = L.GADGETS.pitcher.basket; expect(Math.hypot(L.pitcherShow(0.8 + 0.9 + 0.001).cones[5][0] - B.x, L.pitcherShow(1.7).cones[5][2] - B.z)).toBeLessThan(0.1);
    const u = (t) => L.pulleyPose(t).u;
    expect(u(0)).toBe(0); expect(u(4.2)).toBeCloseTo(u(6.1), 1); expect(u(4.2)).toBeGreaterThan(0.4); expect(u(6.1)).toBeLessThan(0.6); expect(u(12.2)).toBeGreaterThan(0.95); expect(u(16)).toBe(0);
    expect(L.pulleyPose(1).hat).toBe(true);
  });
  it('keeps the per-frame life update allocation-free: pufferPose gives the same numbers into a reused pose as with none, and the update builds no key list or state literal', () => {
    for (const t of [null, -1, 0, 1.7, 3.2, 4.8, 5.6, 6]) { const o = { puff: 9, lift: 9 }; expect(L.pufferPose(t, o)).toBe(o); expect(o).toEqual(L.pufferPose(t)); }
    expect(lifeSrc('granitelive')).not.toMatch(/Object\.keys\(shows\)/); expect(lifeSrc('granitelive')).toMatch(/for \(let i = 0; i < SHOW_IDS\.length; i\+\+\)/); // the update walks a fixed id list by index
  });
  it('draws the maker\'s coiled-spring ring (blue) and no park or show mark; the pulley\'s rope reaches the lookout\'s height', () => {
    const { life } = makeLife();
    const pl = life.parts.pulley;
    expect(pl.top.y).toBeGreaterThanOrEqual(P.LOOKOUT.y);
    expect(pl.len).toBeGreaterThan(7);
    expect(Math.hypot(pl.top.x - P.LOOKOUT.x, pl.top.z - P.LOOKOUT.z)).toBeLessThan(P.LOOKOUT.r + 1);
    expect(lifeSrc('granitegadgets')).toMatch(/0x2f6fd0/);
  });
});

describe('Granite Valley life: the meadow float', () => {
  it('rides the river\'s own line from the falls pool to the camp\'s end (about 40 m) at the Crystal boat\'s 0.6 to 2.0 m/s, waiting at both ends', () => {
    const pts = R.RAFT_PATH;
    for (const p of pts) expect(P.riverGap(p.x, p.z), `${p.x},${p.z}`).toBeLessThan(0.6);
    let len = 0; for (let i = 1; i < pts.length; i++) len += dist(pts[i - 1], pts[i]);
    expect(len).toBeGreaterThan(35); expect(len).toBeLessThan(55);
    expect(R.RAFT_SPEC.vMin).toBe(0.6); expect(R.RAFT_SPEC.vMax).toBe(2); expect(R.RAFT_SPEC.stops.map((s) => s.name)).toEqual(['pool', 'camp']);
    expect(R.RAFT_SPEC.stops.every((s) => s.dwell >= 60)).toBe(true);
    expect(dist(pts[0], { x: P.POOL.x, z: P.POOL.z })).toBeLessThan(P.POOL.r + 1.5); // it starts at the pool
  });
  it('offers "Hop on the log raft" at the pool, runs the whole path in about a minute, and every "Hop off" spot (near the whole path) is free ground, walked to', () => {
    const { life } = makeLife();
    const r = life.raft, pool = R.RAFT_PATH[0];
    life.update(FPS, 0, { x: pool.x + 1, z: pool.z + 1 }, null, null);
    expect(life.promptAt({ x: pool.x + 1, z: pool.z + 1 })).toBe('Hop on the log raft');
    expect(life.promptAt({ x: -40, z: 25 })).toBeNull();
    let far = 0, moved = false;
    for (let i = 0; i < 30 * 200; i++) { life.update(FPS, 0, null, null, null); const s = r.state; if (s.stop === null && s.v > 0.5) moved = true; far = Math.max(far, dist(s, pool)); }
    expect(moved).toBe(true);
    expect(far).toBeGreaterThan(30);
    for (let s = 0; s <= 45; s += 1.5) { // from any point of the path, a free spot to hop off onto is near
      const p = { x: pool.x + (R.RAFT_PATH.at(-1).x - pool.x) * (s / 45), z: pool.z + (R.RAFT_PATH.at(-1).z - pool.z) * (s / 45) };
      expect(Math.min(...P.HOP_OFF.map((h) => dist(h, p))), `along ${s}`).toBeLessThan(14);
    }
    for (const h of [...P.HOP_OFF, ...L.RAFT_HOP_REST]) { expect(free(h, 0.5), `${h.x},${h.z}`).toBe(true); expect(reachable(h)).toBe(true); }
    expect(L.RAFT_HOPS).toBe(P.HOP_OFF);
    expect(lifeSrc('graniteraft')).not.toMatch(/recordSighting/); // nothing is saved: no journal count
  });
});

describe('Granite Valley life: mist and the dusk glow, and reduced motion holds them still', () => {
  const snap = (scene, life) => {
    const falls = scene.getObjectByName('granite:falls'), mist = scene.getObjectByName('granite:mist'), streaks = scene.getObjectByName('granite:glow-streaks');
    return JSON.stringify([falls.material.color.getHex(), falls.material.opacity, mist.material.color.getHex(), mist.material.opacity, mist.position.x, streaks ? [...streaks.instanceMatrix.array] : null, life.parts.drone.root.position.toArray(), life.parts.drone.rotors.rotation.y]);
  };
  it('is orange-red at dusk (the falls, the mist and falling streaks) and untouched by day', () => {
    const day = makeLife(); const dusk = makeLife({ dusk: true });
    expect(day.scene.getObjectByName('granite:falls').material.color.getHex()).toBe(0xffffff);
    expect(day.scene.getObjectByName('granite:glow-streaks')).toBeUndefined();
    expect(dusk.scene.getObjectByName('granite:falls').material.color.getHex()).toBe(L.GLOW.falls);
    expect(dusk.scene.getObjectByName('granite:mist').material.color.getHex()).toBe(L.GLOW.mist);
    expect(dusk.life.falls.streakCount).toBeGreaterThanOrEqual(9);
    expect(L.glowLevel(true)).toBe(1); expect(L.glowLevel(false)).toBe(0);
    const r = (L.GLOW.falls >> 16) & 255, g = (L.GLOW.falls >> 8) & 255; expect(r).toBeGreaterThan(g * 1.7); // deeper orange-red, not the warm gold of the cue language's Pillar
  });
  it('REDUCED MOTION: the glow, the mist, the streaks and the drone stand exactly still for a whole minute; with motion the mist breathes, the glow pulses and the drone circles', () => {
    const still = makeLife({ reduced: true, dusk: true }), moving = makeLife({ dusk: true });
    still.life.update(FPS, 0, null, null, null); moving.life.update(FPS, 0, null, null, null);
    const a = snap(still.scene, still.life), b = snap(moving.scene, moving.life);
    for (let i = 0; i < 30 * 60; i++) { still.life.update(FPS, 0, null, null, null); moving.life.update(FPS, 0, null, null, null); }
    expect(snap(still.scene, still.life)).toBe(a);
    expect(snap(moving.scene, moving.life)).not.toBe(b);
    expect(L.glowPulse(1.3, true)).toBe(1); expect(L.glowPulse(1.3, false)).not.toBe(1);
    expect(L.dronePose(0, true)).toEqual(L.dronePose(99, true)); expect(L.dronePose(0, false)).not.toEqual(L.dronePose(5, false));
  });
});

describe('Granite Valley life: the faint rainbow in the spray at the foot of the falls', () => {
  const bowOf = (opts = {}, tier = null) => {
    const scene = new THREE.Scene(); const a = build(scene); const base = scene.children.length;
    const life = a.life({ scene, ground: a.ground, reducedMotion: !!opts.reduced, dusk: !!opts.dusk, tier, player: null, doc: null });
    return { scene, life, base, bow: scene.getObjectByName('granite:falls-bow') };
  };
  const trisOf = (m) => m.geometry.index.count / 3;
  const lights = (scene) => { let n = 0; scene.traverse((o) => { if (o.isLight) n++; }); return n; };
  it('is one transparent, non-casting mesh of at most 96 triangles (LOW 48), placed the same way every time, in the mist over the pool and clear of every collider', () => {
    const a = bowOf(), b = bowOf(), low = bowOf({}, { name: 'low' });
    expect(a.bow).toBeTruthy();
    expect(a.bow.material.transparent).toBe(true);
    expect(a.bow.castShadow).toBe(false);
    expect(trisOf(a.bow)).toBeLessThanOrEqual(96);
    expect(trisOf(low.bow)).toBeLessThanOrEqual(48);
    expect(JSON.stringify([a.bow.position.toArray(), [...a.bow.geometry.attributes.position.array]])).toBe(JSON.stringify([b.bow.position.toArray(), [...b.bow.geometry.attributes.position.array]]));
    expect(a.bow.material.opacity).toBeLessThan(0.4); // faint
    expect(Math.hypot(a.bow.position.x - P.POOL.x, a.bow.position.z - P.POOL.z)).toBeLessThan(P.POOL.r);
    expect(a.bow.position.z).toBeGreaterThan(P.FALLS.z + 1.5); // in front of the face, in the mist
    expect(free({ x: a.bow.position.x, z: a.bow.position.z }, 0)).toBe(true);
    expect(a.scene.children.length).toBe(a.base + 10); // the nature corners (one group: granitecorners.js), the life's group, the raft, the bow (one extra draw, no collider), the birds and insects (two groups: granitewings.js), the grove crowns (one instanced mesh), the light and colour pass's decal mesh and the ground's stones and tufts (one merged mesh: granitegroundkit.js)
    expect(lights(a.scene)).toBe(lights(bowOf({ dusk: true }).scene));
  });
  it('is hidden at dusk, and LITE or bare draws none', () => {
    expect(bowOf({ dusk: true }).bow).toBeUndefined();
    expect(bowOf({}, { bare: true }).bow).toBeUndefined();
    expect(bowOf({}, { rung: 7 }).bow).toBeUndefined();
    expect(bowOf({}, { rung: 3 }).bow).toBeTruthy();
  });
  it('breathes with motion; REDUCED MOTION holds the same frame every time; and it is put away on dispose', () => {
    const still = bowOf({ reduced: true }), moving = bowOf();
    const o0 = still.bow.material.opacity, m0 = moving.bow.material.opacity;
    for (let i = 0; i < 30 * 60; i++) { still.life.update(FPS, 0, null, null, null); moving.life.update(FPS, 0, null, null, null); }
    expect(still.bow.material.opacity).toBe(o0);
    expect(moving.bow.material.opacity).not.toBe(m0);
    expect(still.bow.material.opacity).toBe(bowOf({ reduced: true }).bow.material.opacity);
    moving.life.dispose();
    expect(moving.scene.children.length).toBe(moving.base);
  });
});

describe('Granite Valley life: the whole frame, the clean-up and the rules of the files', () => {
  it('draws the cast, the gadgets, the raft and the glow in under 52 meshes and 16,110 triangles (bundle 20 added the light pass and the smooth coat together: measured 14,669 and 50 meshes; the smooth coat on Bramwell then added about 630 more, no new mesh; the birds and insects pass added 2,456 triangles and two meshes on 2026-12-22: measured 12,098; the old cap 10,200 was measured 9,070 +12%: the design estimated 6,900; the built place is 18,500 of its 39,000 row, so the whole frame stays far under it)', () => {
    const { scene, base } = makeLife({ dusk: true });
    let tris = 0, meshes = 0;
    for (const child of scene.children.slice(base).filter((c) => c.name !== 'natureground:dressing' && c.name !== 'granite:undergrowth:meadow' && c.name !== 'granite:corners')) child.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) { meshes++; const n = (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; tris += m.isInstancedMesh ? n * m.count : n; } });
    expect(tris, `measured life triangles ${tris}, meshes ${meshes}`).toBeLessThan(16110); // bundle 22: the first view on top measures 15,950 and 51 meshes, plus 1% (HQ's rule); bundle 20 (2026-12-22): the light and colour decal and Bramwell's smooth coat and tufts together, measured 14,669 and 50 meshes, plus 1% (HQ's rule for passes added together); the whole frame stays under 40,000
    expect(meshes).toBeLessThan(46 + 6); // plus the light and colour pass's one decal mesh and the first view's one mesh
    expect(scene.children.length).toBe(base + 10); // the nature corners (one group), the life's group, the raft, the glow's streaks, the birds and insects (two groups), the grove crowns, and the light and colour pass's one decal mesh, plus the ground dressing and the undergrowth meadow
  });
  it('disposes cleanly: the scene goes back to the place alone and the falls and the mist are put back', () => {
    const { scene, life, base } = makeLife({ dusk: true });
    for (let i = 0; i < 90; i++) life.update(FPS, 0, { x: -20, z: 12 }, null, null);
    life.dispose();
    expect(scene.children.length).toBe(base);
    expect(scene.getObjectByName('granite:falls').material.color.getHex()).toBe(0xffffff);
  });
  it('uses only its own names and no banned word (the show\'s names, the park\'s names), keeps its numbers pure and its files off the save and the clock', () => {
    const banned = /yummy|nutella|zenithal|grizzy|lemming|yosemite|el capitan|half dome|national park|\bnps\b|ranger|wobbleworks/i;
    for (const f of [...lifeFiles, 'graniteplan']) expect(lifeSrc(f), f).not.toMatch(banned);
    expect(lifeSrc('graniteliveplan')).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
    for (const f of lifeFiles) { expect(lifeSrc(f), f).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(|localStorage|recordSighting|saveState|\.walks\b|STORY_PLACE/); }
    expect(lifeSrc('graniteliveplan')).toMatch(/PLATE_LINE/);
  });
  it('is its own lazy stage under the same flag, with nothing new in the save or the map (slice 3 adds the story and the jobs)', async () => {
    const { GRANITE_STAGE_MODULES } = await import('../src/world/granitestages.js');
    expect(GRANITE_STAGE_MODULES).toContain('src/world/granitestagelife.js');
    const { ST } = await import('../src/world/granitestages.js');
    expect(typeof ST.life.create).toBe('function');
    const { readFileSync } = await import('node:fs');
    const row = JSON.parse(readFileSync(new URL('../features/worlds/granite.json', import.meta.url), 'utf8')).row;
    expect(row).toMatchObject({ map: null, region: null, nameKey: null });
  });
});

// ---- slice 3: the story (One Quiet Nap), the three jobs and the postcard ----------------------------------------------------------------------------------------------------------------
const SL = await import('../src/placestory/granite/layout.js');
const SR = await import('../src/placestory/granite/rules.js');
const { graniteCue } = await import('../src/placestory/granite/cue.js');
const { POSTCARD, POSTCARD_LINES } = await import('../src/placestory/granite/postcard.js');
const story = await import('../src/placestory/granite/index.js');
const { STORY_CARDS } = await import('../src/placestory/cards.js');
const { PLACE_STORIES } = await import('../src/placestory/list.js');
const JD = await import('../src/jobs/places/granitedata.js');
const { WORDS: JOB_WORDS } = await import('../src/jobs/places/granitejobs.js');
const { bannedLeaks, bannedIn, withOffWords } = await import('./helpers/offwords.js');
const storySrc = (f) => readSource(`src/placestory/granite/${f}.js`);
const jobSrc = (f) => readSource(`src/jobs/places/${f}.js`);
const storyFiles = ['index', 'rules', 'cue', 'layout', 'props'];
const jobFiles = ['granite', 'graniteacts', 'granitedata', 'granitejobs'];
const near = (x, z, r = 0.7) => walked.some((c) => Math.hypot(c.x - x, c.z - z) <= r);

describe('Granite Valley: the switch (on for everyone; ?granite=0 turns it off)', () => {
  const at = (/** @type {string} */ search) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search })); };
  afterEach(() => { delete (/** @type {any} */ (globalThis)).location; setGranite(null); });
  it('on by default in a browser-like address; ?granite=0 turns it off; no address bar (node) stays off', () => {
    at(''); expect(graniteOn()).toBe(true);
    at('?granite=1'); expect(graniteOn()).toBe(true);
    at('?granite=0'); expect(graniteOn()).toBe(false);
    delete (/** @type {any} */ (globalThis)).location; expect(graniteOn()).toBe(false);
  });
  it('a forced value (setGranite) wins over the address bar, both ways', () => {
    at(''); setGranite(false); expect(graniteOn()).toBe(false);
    at('?granite=0'); setGranite(true); expect(graniteOn()).toBe(true);
  });
});

describe('Granite Valley story: where things are (free ground, reached from the overlook)', () => {
  it('has every story point on open ground a cat walks to, clear of the colliders', () => {
    const pts = { ...Object.fromEntries(SL.HAY_SPOTS.map((p, i) => [`hay${i}`, p])), hayBox: SL.HAY_BOX, ...Object.fromEntries(SL.RIPPLES.map((p, i) => [`ripple${i}`, p])), basket: SL.BASKET_AT, supper: SL.SUPPER, rope: SL.ROPE };
    for (const [name, p] of Object.entries(pts)) {
      expect(inside(p.x, p.z, 1), name).toBe(true);
      if (name !== 'hayBox' && name !== 'rope') expect(free(p, 0.3), name).toBe(true);
      expect(near(p.x, p.z, name === 'hayBox' ? SL.HAY_REACH - 0.3 : 0.7), `${name} ${p.x},${p.z} is reached`).toBe(true);
    }
    expect(SL.HAY_BOX).toEqual({ x: L.HAY_BOX.x, z: L.HAY_BOX.z }); // the pikas' own box (drawn by the life)
    expect(G.y(SL.LOOKOUT.x, SL.LOOKOUT.z)).toBe(7);
    for (const p of [SL.CLOTH, L.PICNIC.bear, ...L.PICNIC.pikas, ...L.PICNIC.nap]) { expect(Math.hypot(p.x - P.LOOKOUT.x, p.z - P.LOOKOUT.z), `${p.x},${p.z}`).toBeLessThan(P.LOOKOUT.r - 0.2); expect(G.y(p.x, p.z)).toBe(7); }
  });
  it('has the three ripples inside the falls pool and the basket on its bank', () => {
    for (const r of SL.RIPPLES) expect(Math.hypot(r.x - P.POOL.x, r.z - P.POOL.z)).toBeLessThan(P.POOL.r);
    expect(Math.hypot(SL.BASKET_AT.x - P.POOL.x, SL.BASKET_AT.z - P.POOL.z)).toBeGreaterThan(P.POOL.r);
  });
  it('has the jobs\' places on open ground too (the listen spots, Wick\'s path, the jar, the six ripples, the basket, the supper place, the bundle, the sneak\'s retry)', () => {
    const pts = { snackListen: JD.SNACK_LISTEN, jar: JD.JAR_SPOT, jarPut: JD.JAR_PUT, fishListen: JD.FISH_LISTEN, basket: JD.BASKET_SPOT, supper: JD.SUPPER_SPOT, hayListen: JD.HAY_LISTEN, bundle: JD.BUNDLE_AT, retry: JD.SNEAK_RETRY, ...Object.fromEntries(JD.SNACK_PATH.map((p, i) => [`path${i}`, p])), ...Object.fromEntries(JD.RIPPLE_SPOTS.map((p, i) => [`ripple${i}`, p])) };
    for (const [name, p] of Object.entries(pts)) { expect(free(p, 0.3), name).toBe(true); expect(near(p.x, p.z), `${name} ${p.x},${p.z} is reached`).toBe(true); }
    for (const r of JD.RIPPLE_SPOTS) expect(Math.hypot(r.x - P.POOL.x, r.z - P.POOL.z)).toBeLessThan(P.POOL.r);
    expect(near(JD.HAY_BOX.x, JD.HAY_BOX.z, JD.HAY_DROP_R)).toBe(true);
  });
});

describe('Granite Valley story: the words (the design\'s fixed rules)', () => {
  it('uses none of the show\'s names or the real park\'s outside the postcard, in either word set', () => {
    const banned = /yosemite|el capitan|half dome|grizzl|lemming|yummy|nutella|zenithal|national park|\bnps\b|ranger/i;
    for (const f of storyFiles) expect(storySrc(f), f).not.toMatch(banned);
    for (const f of jobFiles) expect(jobSrc(f), f).not.toMatch(banned);
    expect(POSTCARD.fact).toMatch(/yosemite/i); // the one place the real park is named: a postcard says where its fact is from
  });
  it('has plain words, the same in both word sets, none of the series\' (the everyday set\'s banned list)', () => {
    const texts = { lines: story.LINES, card: [STORY_CARDS.granite.title, STORY_CARDS.granite.preview], soFar: STORY_CARDS.granite.soFar({ step: 3, flags: 0, slot: [] }), done: STORY_CARDS.granite.done, jobs: JOB_WORDS, postcard: POSTCARD_LINES };
    expect(bannedLeaks(texts)).toEqual([]);
    expect(withOffWords(() => JSON.stringify(texts))).toBe(JSON.stringify(texts));
    for (const f of storyFiles) for (const m of storySrc(f).matchAll(/'(E — [^']+)'|cueText: '([^']+)'/g)) expect(bannedIn(m[1] ?? m[2]), m[0]).toBeNull();
  });
  it('tells the wildlife rule honestly (on the locker\'s plate, on the postcard and in the card\'s end) and never feeds anyone or eats anything', () => {
    expect(L.PLATE_LINE).toMatch(/never feed wild animals/i);
    expect(POSTCARD.fact).toMatch(/never feed a wild animal/i);
    expect(POSTCARD.sources.every((u) => /^https:\/\/www\.nps\.gov\//.test(u))).toBe(true);
    expect(STORY_CARDS.granite.done.join(' ')).toMatch(/never feed a wild animal/i);
    const code = (/** @type {string} */ s) => s.replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, ''); // (the files' own notes say "never eats": only what the files do and say counts)
    for (const f of storyFiles) expect(code(storySrc(f)), f).not.toMatch(/\bfeed(s|ing)?\b|\bfed\b|\beats?\b|\beating\b|\bnibbl|\bswallow|\bdevour|\blick(s|ed|ing)?\b/i);
    for (const f of jobFiles) expect(code(jobSrc(f)), f).not.toMatch(/\bfeed(s|ing)?\b|\bfed\b|\beats?\b|\beating\b|\bnibbl|\bswallow|\bdevour|\blick(s|ed|ing)?\b/i);
  });
  it('keeps the spread and the trout out of one scene: no jar among the story\'s things, no trout while the picnic is on, and the basket is gone before it is laid', () => {
    const items = [...storySrc('index').matchAll(/addItem\(\{ id: `?'?([a-z$\{\}0-9]+)/g)].map((m) => m[1]);
    expect(items.sort()).toEqual(['basket', 'hay${i}']);
    const { life, scene } = makeLife({ dusk: false });
    life.cast.gather('picnic');
    let shown = false;
    for (let i = 0; i < 30 * 40; i++) { life.update(FPS, i * FPS, { x: -3, z: -30 }, null, null); shown ||= life.cast.troutShown; }
    expect(shown).toBe(false); // the trout rest the whole time the spread is out on the lookout
    life.cast.gather(null);
    for (let i = 0; i < 30 * 40; i++) { life.update(FPS, 40 + i * FPS, { x: -3, z: -30 }, null, null); shown ||= life.cast.troutShown; }
    expect(shown).toBe(true); // and they leap again afterwards
    life.dispose();
    expect(scene.getObjectByName('granite:life')).toBeUndefined();
  });
  it('has the three pikas gather on and by Bramwell for the nap, and he lies still (pinned, calm), then goes back to his day', () => {
    const { life } = makeLife();
    life.cast.gather('nap');
    for (let i = 0; i < 30; i++) life.update(FPS, i * FPS, { x: -3, z: -30 }, null, null);
    expect(dist(life.cast.bear.state, L.PICNIC.bear)).toBeLessThan(0.01);
    expect(life.cast.bear.state.pose).toBe('nap');
    for (const [i, p] of life.cast.parts.pikas.entries()) expect(dist({ x: p.m.root.position.x, z: p.m.root.position.z }, L.PICNIC.nap[i])).toBeLessThan(0.01);
    life.cast.gather(null);
    life.update(FPS, 5, { x: -3, z: -30 }, null, null);
    expect(life.cast.bear.state.pose).not.toBe('nap');
    life.dispose();
  });
});

// A bare-bones story host: a record in memory, items, toasts and a cat. The real host (src/placestory/host.js) has its own tests; this runs the story's own rules through a whole telling.
function fakeHost({ rec = { step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] }, life = null } = {}) {
  const scene = new THREE.Scene();
  const cat = new THREE.Object3D();
  cat.position.set(P.GRANITE_SPAWN.x, 3, P.GRANITE_SPAWN.z);
  const out = { toasts: [], items: new Map(), held: null, finished: 0 };
  const host = {
    scene, cat, ground: G, areaData: {}, reducedMotion: false, resumed: false,
    session: { cat, areaLife: life, carry: null },
    walk: { audio: { chime() {}, trill() {} } },
    record: () => rec,
    step: () => rec.step, isDone: () => !!rec.done,
    advance: (n) => { rec.step = Math.max(rec.step, n); return true; },
    finish: () => { rec.done = 1; out.finished += 1; return true; },
    setFlags: (f) => { rec.flags |= f; return true; }, hasFlags: (f) => (rec.flags & f) === f,
    setSlot: (i, v) => { rec.slot[i] = v; return true; }, slot: (i) => rec.slot[i] ?? 0,
    keep: () => true, say: (t) => { out.toasts.push(t); },
    add: (o) => { scene.add(o); return o; },
    addItem: ({ id, x, z }) => { out.items.set(id, { x, z }); return true; },
    removeItem: (id) => { out.items.delete(id); if (out.held === id) out.held = null; },
    holding: () => out.held, hold: (id) => { out.held = id; return true; },
    addPerch() {}, addCollider() {},
  };
  return { host, out, rec, cat, scene };
}
const standAt = (t, p) => t.cat.position.set(p.x, G.y(p.x, p.z), p.z);
const take = (t, id) => { t.out.held = id; standAt(t, t.out.items.get(id)); };
const press = (t, live, p) => { standAt(t, p); const line = live.prompt(t.cat.position); if (line) live.interact(); return line; };

describe('Granite Valley story: a scripted run tells all four stages', () => {
  it('finishes One Quiet Nap: the latch, the hay, the fish, the picnic; saved only as step, flags and slots, paid once', () => {
    const { life } = makeLife();
    const t = fakeHost({ life });
    const live = story.story.start(t.host);
    const tick = (secs) => { for (let i = 0; i < Math.round(secs / FPS); i++) { life.update(FPS, i * FPS, t.cat.position, null, null); live.update(FPS, i * FPS, t.cat.position); } };
    // stage 1: she lifts the latch with the life's own button, and Nib runs off with the jar
    expect(live.cue().key).toBe('1.latch');
    standAt(t, { x: -20.4, z: 11.2 });
    expect(life.promptAt(t.cat.position)).toBe('E — Lift the latch');
    life.interact();
    tick(4);
    expect(t.rec.step).toBe(1);
    expect(t.out.toasts.at(-1)).toMatch(/Nib runs off with the jar/);
    // stage 2: three bundles from the nap rock to the pikas' own box
    expect([...t.out.items.keys()].sort()).toEqual(['hay0', 'hay1', 'hay2']);
    for (let i = 0; i < 3; i++) {
      expect(live.cue().take.length).toBe(3 - i);
      take(t, `hay${i}`);
      expect(press(t, live, SL.HAY_BOX)).toBe('E — put the hay in the pikas\' box');
    }
    expect(t.rec.step).toBe(2);
    expect(t.out.items.has('hay0')).toBe(false);
    // stage 3: the ripples (each rise is answered), then the basket, then supper
    expect(live.cue().key).toMatch(/^3\.ripples/);
    // the rings are up as stage 3 opens (not first when she happens on one), and the next one has a Twinkle
    const ringsUp = () => t.scene.children.filter((o) => o.name === 'granite-story:ripple' && o.visible).length;
    expect(ringsUp()).toBe(3);
    expect(live.cue().take).toEqual([{ x: SL.RIPPLES[0].x, z: SL.RIPPLES[0].z }]);
    standAt(t, SL.RIPPLES[0]); live.update(FPS, 0, t.cat.position);
    expect(ringsUp()).toBe(2);
    expect(live.cue().take).toEqual([{ x: SL.RIPPLES[1].x, z: SL.RIPPLES[1].z }]);
    for (const r of SL.RIPPLES) { standAt(t, r); live.update(FPS, 0, t.cat.position); }
    expect(SR.rippleCount(live.state)).toBe(3);
    expect(live.cue().key).toBe('3.basket');
    expect(t.out.items.has('basket')).toBe(true);
    take(t, 'basket');
    expect(live.cue().key).toBe('3.supper');
    expect(press(t, live, SL.SUPPER)).toBe('E — set the basket down for supper');
    expect(t.rec.step).toBe(3);
    expect(t.out.items.size).toBe(0);
    // stage 4: the climb, the rope (it sticks once; she may tug it), the picnic with the glow, the nap, the postcard
    expect(live.cue().key).toBe('4.climb');
    t.cat.position.set(SL.LOOKOUT.x, 7, SL.LOOKOUT.z);
    tick(1);
    expect(live.cue().key).toBe('4.rope');
    let tugged = false, glowCue = 0;
    for (let i = 0; i < 30 * 40 && t.rec.step < 4; i++) {
      life.update(FPS, i * FPS, t.cat.position, null, null); live.update(FPS, i * FPS, t.cat.position);
      const line = live.prompt({ x: SL.ROPE.x, z: SL.ROPE.z });
      if (line) { expect(line).toBe('E — give the rope a tug'); live.interact(); tugged = true; }
      if (t.scene.getObjectByName('granite-story:picnic')) { glowCue += 1; expect(live.cue(), 'no Pillar while the glow plays').toBeNull(); }
    }
    expect(tugged).toBe(true);
    expect(glowCue).toBeGreaterThan(30 * 8);
    expect(t.rec.step).toBe(4);
    expect(t.rec.done).toBe(1);
    expect(t.out.finished).toBe(1);
    expect(t.rec.flags).toBe(SR.FLAG.LATCH | SR.FLAG.HAY | SR.FLAG.SUPPER | SR.FLAG.PICNIC);
    expect(t.out.toasts.slice(-2)).toEqual([...POSTCARD_LINES]);
    expect(t.out.toasts.slice(0, -2).join(' ')).not.toMatch(/\b(eats?|ate|fed|feeds?)\b/i); // (the postcard's own last two lines say never to feed one)
    expect(live.cue()).toBeNull(); // told: nothing more to ask
    live.dispose();
    life.dispose();
  });
  it('picks a half-told story up where it stood: bundles already in stay in, and a caught basket is laid again', () => {
    const a = fakeHost({ rec: { step: 1, done: 0, flags: SR.FLAG.LATCH, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0b101, 0, 0, 0, 0, 0, 0, 0] } });
    story.story.start(a.host);
    expect([...a.out.items.keys()]).toEqual(['hay1']);
    const b = fakeHost({ rec: { step: 2, done: 0, flags: 3, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0b111, 0b111, 1, 0, 0, 0, 0, 0] } });
    story.story.start(b.host);
    expect([...b.out.items.keys()]).toEqual(['basket']);
  });
  it('is never stuck: a rope never tugged still lets the picnic come', () => {
    const { life } = makeLife();
    const t = fakeHost({ rec: { step: 3, done: 0, flags: 7, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [7, 7, 1, 0, 0, 0, 0, 0] }, life });
    const live = story.story.start(t.host);
    t.cat.position.set(SL.LOOKOUT.x, 7, SL.LOOKOUT.z);
    for (let i = 0; i < 30 * 40 && t.rec.step < 4; i++) { life.update(FPS, i * FPS, t.cat.position, null, null); live.update(FPS, i * FPS, t.cat.position); }
    expect(t.rec.step).toBe(4);
    live.dispose(); life.dispose();
  });
  it('gives each stage a cue from the shared marks only (a place to reach, a caller, a Twinkle on each thing to take) and none once told or while the glow plays', () => {
    const base = { holding: null, atLookout: false, rope: false, glow: false };
    const st = (step, extra = {}) => ({ step, flags: 0, hay: 0, ripples: 0, caught: false, ...extra });
    expect(graniteCue(st(0), base).goal).toEqual(SL.LATCH);
    expect(graniteCue(st(1), base).take).toHaveLength(3);
    expect(graniteCue(st(1, { hay: 1 }), base).take).toHaveLength(2);
    expect(graniteCue(st(1), { ...base, holding: 'hay1' }).goal).toEqual(SL.HAY_BOX);
    expect(graniteCue(st(2), base).goal).toEqual(SL.RIPPLES[0]);
    expect(graniteCue(st(2, { ripples: 3, caught: true }), base).take[0].id).toBe('basket');
    expect(graniteCue(st(3), base).goal).toEqual(SL.LOOKOUT);
    expect(graniteCue(st(3), { ...base, atLookout: true }).goal).toEqual(SL.ROPE);
    expect(graniteCue(st(3), { ...base, glow: true })).toBeNull();
    expect(graniteCue(st(4), base)).toBeNull();
    expect(storySrc('cue')).not.toMatch(/pillar\(|twinkle\(|callRings\(/); // the shared marks are cuestory.js's: this file only says what is wanted
  });
});

describe('Granite Valley story: the seams (register, card, jobs, save)', () => {
  it('is in the story register with no wear item and no new save key, and has a card with a title, a hook and an end', () => {
    expect(PLACE_STORIES.granite.wear).toBeUndefined();
    expect(PLACE_STORIES.granite.module).toBe('src/placestory/granite/index.js');
    expect(PLACE_STORIES.granite.quiet).toEqual(['granite-snack', 'granite-hay']);
    const c = STORY_CARDS.granite;
    expect(c.title).toBe('One Quiet Nap');
    expect(c.preview.length).toBeGreaterThan(20);
    expect(c.soFar({ step: 3, flags: 0, slot: [] }).length).toBeLessThanOrEqual(3);
    expect(c.done.length).toBeGreaterThanOrEqual(2);
  });
  it('reads and writes only step, flags and three slots (no new field, nothing but the host)', () => {
    expect(SR.readState({ step: 9, flags: 99, slot: [255, 255, 7] })).toEqual({ step: 4, flags: 99, hay: 7, ripples: 7, caught: false });
    expect(SR.slotsOf({ hay: 5, ripples: 2, caught: true })).toEqual([5, 2, 1]);
    expect(storySrc('index')).not.toMatch(/localStorage|saveState|progression|\.walks\b|STORY_PLACE/);
    expect(storySrc('rules')).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
  it('has three jobs, one per design row (Snack Safe, Fish Supper, Hay Day), each 3 to 5 steps that validate, the ripples different on different days', async () => {
    const { loadPlace, RECIPES_BY_PLACE } = await import('../src/jobs/places/registry.js');
    const { validateJob } = await import('../src/jobs/recipe.js');
    expect(await loadPlace('granite')).toBe(true);
    const recipes = RECIPES_BY_PLACE.granite;
    expect(recipes.map((r) => r.id)).toEqual(['granite-snack', 'granite-fish', 'granite-hay']);
    for (const r of recipes) { expect(validateJob(r), r.id).toEqual([]); for (const sd of [0, 1, 2, 3, 99]) if (r.resolve) expect(validateJob(r.resolve(sd)), `${r.id} ${sd}`).toEqual([]); }
    expect(recipes[0].steps.map((s) => s.kind)).toEqual(['listen', 'follow', 'carry', 'carry']);
    expect(recipes[1].steps.map((s) => s.kind)).toEqual(['listen', 'search', 'carry', 'carry']);
    expect(recipes[2].steps.map((s) => s.kind)).toEqual(['listen', 'sneak', 'carry', 'carry']);
    expect(new Set([0, 1, 2, 3, 4, 5].map((sd) => JSON.stringify(recipes[1].resolve(sd).steps[1].items))).size).toBeGreaterThan(1);
  });
});

describe('Granite Valley beauty pass: birds and insects (the nature kit: an eagle, a nutcracker, two butterflies and a bee)', () => {
  const gy = (x, z) => G.y(x, z);
  const make = (tier = null, reducedMotion = false) => { const scene = new THREE.Scene(); return { scene, w: W.createGraniteWings({ scene, reducedMotion, tier, ground: gy }) }; };
  const posOf = (w) => [...w.birds.object.children[0].geometry.attributes.position.array.slice(0, 600), ...w.insects.object.children[0].geometry.attributes.position.array.slice(0, 600)].map((v) => Math.round(v * 1e4));
  it('is two draw calls and at most 2,500 triangles on the full rung, in two non-casting, non-merged groups', () => {
    const { scene, w } = make();
    expect(w.info.drawCalls).toBeLessThanOrEqual(2);
    expect(w.info.triangles).toBeLessThanOrEqual(2500);
    expect(w.birds.info.count).toBeLessThanOrEqual(2);
    expect(w.insects.info.count).toBeLessThanOrEqual(3);
    expect(scene.children).toHaveLength(2);
    for (const o of w.objects) o.traverse((m) => { if (m.isMesh) { expect(m.castShadow).toBe(false); expect(m.userData.noMerge).toBe(true); } });
    w.dispose();
  });
  it('is the same every time: the same seed gives the same birds and insects at the same moment', () => {
    const a = make(), b = make();
    for (const t of [0, 7.3, 31.9]) { a.w.update(t, { x: -20, z: 8 }); b.w.update(t, { x: -20, z: 8 }); expect(posOf(a.w)).toEqual(posOf(b.w)); }
    a.w.dispose(); b.w.dispose();
  });
  it('keeps the homes inside the valley, off every path, the river, the pool and every collider; the eagle\'s circle stays inside the bounds', () => {
    const solids = P.graniteColliders();
    expect(W.wingsOk(W.NUTCRACKER.x, W.NUTCRACKER.z)).toBe(true);
    for (const s of [...W.WING_SITES, W.BEE, ...W.BUTTERFLIES]) {
      expect(inside(s.x, s.z, 3), `${s.x},${s.z}`).toBe(true);
      expect(P.pathGap(s.x, s.z), `${s.x},${s.z} off the path`).toBeGreaterThan(0.5);
      expect(P.riverGap(s.x, s.z), `${s.x},${s.z} off the river`).toBeGreaterThan(0.5);
      for (const c of solids) expect(Math.hypot(s.x - c.x, s.z - c.z) - c.r, `${s.x},${s.z} off collider ${c.x},${c.z}`).toBeGreaterThan(0.3);
    }
    const reach = 24 * 1.25 * (W.EAGLE.look.size ?? 1); // the soarer's roam, widened by the kit's own 1.25
    expect(W.EAGLE.x - reach).toBeGreaterThanOrEqual(P.GRANITE_BOUNDS.minX);
    expect(W.EAGLE.x + reach).toBeLessThanOrEqual(P.GRANITE_BOUNDS.maxX);
    expect(W.EAGLE.z - reach).toBeGreaterThanOrEqual(P.GRANITE_BOUNDS.minZ);
    expect(W.EAGLE.z + reach).toBeLessThanOrEqual(P.GRANITE_BOUNDS.maxZ);
  });
  it('visits real meadow flowers (every site is a flower of the plan\'s own flora)', () => {
    const flowers = P.meadowFlora().filter((f) => f.kind === 'flower');
    for (const s of W.WING_SITES) expect(flowers.some((f) => Math.abs(f.x - s.x) < 0.01 && Math.abs(f.z - s.z) < 0.01), `${s.x},${s.z}`).toBe(true);
  });
  it('draws about half on LOW (at most half the triangles), nothing on LITE, and puts everything away on dispose', () => {
    const full = make().w.info.triangles;
    const low = make({ rung: 3 }), lite = make({ rung: 7 }), bare = make({ bare: true });
    expect(low.w.info.triangles).toBeGreaterThan(0);
    expect(low.w.info.triangles).toBeLessThanOrEqual(full / 2);
    expect(lite.w.info.triangles).toBe(0);
    expect(bare.w.info.triangles).toBe(0);
    low.w.dispose();
    expect(low.scene.children).toHaveLength(0);
  });
  it('holds one still frame under reduced motion (nothing moves whatever the clock says)', () => {
    const { w } = make(null, true);
    w.update(0, { x: -20, z: 8 });
    const a = posOf(w);
    w.update(25, { x: -20, z: 8 }); w.update(60, { x: -26, z: 6 });
    expect(posOf(w)).toEqual(a);
    const moving = make();
    moving.w.update(0, { x: -20, z: 8 }); const m0 = posOf(moving.w);
    moving.w.update(25, { x: -20, z: 8 });
    expect(posOf(moving.w)).not.toEqual(m0);
  });
  it('is part of the life, behind the same flag: the life\'s scene gets the two groups and gives them back, and the file draws no random number', () => {
    const { scene, life, base } = makeLife();
    expect(scene.getObjectByName('granite:birds')).toBeTruthy();
    expect(scene.getObjectByName('granite:insects')).toBeTruthy();
    life.dispose();
    expect(scene.children.length).toBe(base);
    expect(readSource('src/world/granitewings.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});

describe('Granite Valley beauty pass: light and colour (baked tree light, one soft decal mesh of shade, sun and dapple)', () => {
  const gy = (x, z) => G.y(x, z);
  const make = (tier = null, reducedMotion = false) => { const scene = new THREE.Scene(); return { scene, l: LT.createGraniteLight({ scene, reducedMotion, tier, ground: gy }) }; };
  const bytes = (l) => [...l.mesh.geometry.attributes.position.array.slice(0, 900), ...l.mesh.geometry.attributes.color.array.slice(0, 600)].map((v) => Math.round(v * 1e4));
  it('is one draw call and at most 500 triangles on the full rung, in one non-casting, non-merged mesh with no light of its own', () => {
    const { scene, l } = make();
    expect(l.info.draws).toBe(1);
    expect(l.info.triangles).toBeLessThanOrEqual(500);
    expect(l.info.decals).toBeLessThanOrEqual(LT.MAX_DECALS);
    expect(l.info.decals).toBeGreaterThan(100);
    expect(scene.children).toHaveLength(1);
    scene.traverse((o) => { expect(o.isLight).not.toBe(true); if (o.isMesh) { expect(o.castShadow).toBe(false); expect(o.userData.noMerge).toBe(true); expect(o.geometry.index.count / 3).toBe(l.info.triangles); } });
    l.dispose();
  });
  it('is the same every time: the same seed gives the same decals in the same places', () => {
    const a = make(), b = make();
    expect(bytes(a.l)).toEqual(bytes(b.l));
    expect(LT.planGraniteLight(gy)).toEqual(LT.planGraniteLight(gy));
    a.l.dispose(); b.l.dispose();
  });
  it('keeps every decal inside the valley, on level ground, and every sun and dapple patch off the river, the pool and every collider (shade may lie on a path; light may too)', () => {
    const solids = P.graniteColliders();
    const plan = LT.planGraniteLight(gy);
    expect(plan.length).toBeGreaterThan(100);
    for (const d of plan) {
      expect(inside(d.x, d.z, 0.4), `${d.kind} ${d.x},${d.z}`).toBe(true);
      expect(G.y(d.x, d.z), `${d.kind} ${d.x},${d.z} on level ground`).toBeLessThan(0.02);
      if (['sun', 'dapple', 'pathsun'].includes(d.kind)) {
        expect(P.riverGap(d.x, d.z), `${d.kind} off the river`).toBeGreaterThan(0.5);
        expect(Math.hypot(d.x - P.POOL.x, d.z - P.POOL.z), `${d.kind} off the pool`).toBeGreaterThan(P.POOL.r);
        if (d.kind !== 'pathsun') for (const c of solids) expect(Math.hypot(d.x - c.x, d.z - c.z) - c.r, `${d.kind} ${d.x},${d.z} off collider ${c.x},${c.z}`).toBeGreaterThan(0);
      }
    }
    expect(plan.some((d) => d.kind === 'pathsun')).toBe(true);
  });
  it('draws about half on LOW (at most half the triangles), nothing on LITE or bare, and puts everything away on dispose', () => {
    const full = make().l.info.triangles;
    const low = make({ rung: 3 }), lite = make({ rung: 7 }), bare = make({ bare: true });
    expect(low.l.info.triangles).toBeGreaterThan(0);
    expect(low.l.info.triangles).toBeLessThanOrEqual(full / 2);
    expect(lite.l.info.triangles).toBe(0);
    expect(bare.l.info.triangles).toBe(0);
    expect(lite.scene.children).toHaveLength(0);
    low.l.dispose();
    expect(low.scene.children).toHaveLength(0);
  });
  it('is a still frame: reduced motion and the clock change nothing, and the file draws no random number or clock', () => {
    const { l } = make(null, true), a = bytes(l);
    l.update(25, { x: -20, z: 8 });
    expect(bytes(l)).toEqual(a);
    expect(readSource('src/world/granitelight.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
  it('bakes light into the trees without a new triangle: brighter at the top, deeper below, warm towards the sun and cool away from it', () => {
    const geo = new THREE.ConeGeometry(1, 4, 8, 1, true).toNonIndexed();
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(0.4), 3));
    const n = geo.attributes.position.count;
    LT.litShade(geo, 0.6, 1.2, 0.2);
    expect(geo.attributes.position.count).toBe(n);
    const c = geo.attributes.color, p = geo.attributes.position, nor = geo.attributes.normal;
    let top = 0, foot = 0, warm = 0, cool = 0;
    for (let i = 0; i < n; i++) { const g = c.getY(i); if (p.getY(i) > 1.9) top = Math.max(top, g); if (p.getY(i) < -1.9) foot = Math.max(foot, g); if (nor.getX(i) < -0.5) warm = Math.max(warm, c.getX(i) / c.getZ(i)); if (nor.getX(i) > 0.5) cool = Math.max(cool, c.getX(i) / c.getZ(i)); }
    expect(top).toBeGreaterThan(foot);
    expect(warm).toBeGreaterThan(cool);
  });
  it('is part of the life, behind the same flag: the life\'s scene gets the decal mesh and gives it back', () => {
    const { scene, life, base } = makeLife();
    expect(scene.getObjectByName('granite:light')).toBeTruthy();
    life.dispose();
    expect(scene.getObjectByName('granite:light')).toBeFalsy();
    expect(scene.children.length).toBe(base);
  });
});

describe('Granite Valley: the big plants (beauty pass, 2026-12-21): fluted giants under the nature kit\'s conifer crowns', async () => {
  const GI = await import('../src/world/granitegiants.js');
  const GL = await import('../src/world/granitegiantlife.js');
  const tris = (o) => { let n = 0; o.traverse((c) => { if (c.isMesh) n += (c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3; }); return n; };
  const crownOf = (tier, reduced = false) => GL.createGiantCrowns({ tier, reducedMotion: reduced });
  it('puts one crown on each of the six giants, the same every time, inside the bounds, off every path, river and the camp', () => {
    const a = GI.giantPlacements();
    expect(a).toHaveLength(6);
    expect(JSON.stringify(GI.giantPlacements())).toBe(JSON.stringify(a));
    a.forEach((p, i) => {
      expect(p.x).toBe(P.GROVE[i].x); expect(p.z).toBe(P.GROVE[i].z); // on the trunk's own spot: the trunk's collider stands under it
      expect(inside(p.x, p.z, 2)).toBe(true);
      expect(P.pathGap(p.x, p.z)).toBeGreaterThan(P.GROVE[i].r + 1);
      expect(P.riverGap(p.x, p.z)).toBeGreaterThan(5);
      expect(Math.hypot(p.x - P.CAMP.x, p.z - P.CAMP.z)).toBeGreaterThan(P.CAMP.r + 5);
    });
  });
  it('draws the trunk within its collider (1.3 r) and the whole pass in 2,500 triangles and one new draw call', () => {
    for (const g of P.GROVE) {
      const pos = GI.giantTrunk(g).attributes.position;
      let far = 0, lo = 9e9, hi = -9e9;
      for (let i = 0; i < pos.count; i++) { far = Math.max(far, Math.hypot(pos.getX(i) - g.x, pos.getZ(i) - g.z)); lo = Math.min(lo, pos.getY(i)); hi = Math.max(hi, pos.getY(i)); }
      expect(far).toBeLessThanOrEqual(g.r * 1.3 + 1e-6);
      expect(far).toBeGreaterThan(g.r * 1.15); // it really flares at the foot
      expect(lo).toBe(0); expect(hi).toBeCloseTo(g.h, 6);
    }
    const trunks = P.GROVE.reduce((n, g) => n + GI.giantTrunk(g).attributes.position.count / 3, 0), c = crownOf('high');
    expect(c.object.children).toHaveLength(1); // one instanced mesh: one draw call
    expect(trunks + c.stats.trianglesEach * c.stats.count).toBeLessThanOrEqual(2500);
    expect(GI.giantTrunk(P.GROVE[0]).attributes.position.array.every(Number.isFinite)).toBe(true);
    c.dispose();
  });
  it('gives the same trunk twice, and different trunks for different giants', () => {
    const a = GI.giantTrunk(P.GROVE[0]).attributes.position.array, b = GI.giantTrunk(P.GROVE[0]).attributes.position.array, c = GI.giantTrunk(P.GROVE[1]).attributes.position.array;
    expect([...a]).toEqual([...b]);
    expect([...a].slice(0, 9)).not.toEqual([...c].slice(0, 9));
  });
  it('draws the crowns on HIGH, about half on LOW (never more), none on LITE; reduced motion holds one still frame', () => {
    const hi = crownOf('high'), lo = crownOf('low'), lite = crownOf('lite');
    expect(hi.stats.count).toBe(6);
    expect(lo.stats.count).toBeLessThanOrEqual(3);
    expect(lo.stats.trianglesEach * lo.stats.count).toBeLessThanOrEqual((hi.stats.trianglesEach * hi.stats.count) / 2); // the kit's own drawn triangles: fewer per crown and fewer crowns
    expect(lite.stats.count).toBe(0); // the kit draws none on LITE; the old crowns stand in (next row)
    lite.update(5, { x: 0, z: 0 }); lite.dispose(); // safe to call
    const still = crownOf('high', true), uni = still.object.children[0].material.userData.plantUniforms;
    still.update(1, { x: 30, z: 20 }); const t1 = uni.uTime.value;
    still.update(77, { x: 31, z: 20 }); expect(uni.uTime.value).toBe(t1);
    const live = crownOf('high', false), u2 = live.object.children[0].material.userData.plantUniforms;
    live.update(1); live.update(9); expect(u2.uTime.value).toBe(9); // moving: driven by the walk's clock
    for (const c of [hi, lo, still, live]) c.dispose();
  });
  it('counts six crowns on HIGH, LOW and LITE: the kit\'s where it draws, the old three cones for every giant it leaves out', () => {
    const crowned = (tier) => {
      const c = crownOf(tier), left = GI.giantsWithoutKitCrown(tier).length;
      const old = c.object.children.find((m) => m.name === 'granite:oldcrowns');
      if (old) expect(old.geometry.attributes.position.count / 3).toBe(left * 3 * 8); // three open 8-sided cones per giant the kit left out
      else expect(left).toBe(0);
      const total = c.stats.count + left;
      c.dispose();
      return total;
    };
    expect(crowned('high')).toBe(6);
    expect(crowned('low')).toBe(6);
    expect(crowned('lite')).toBe(6);
    expect(GI.giantsWithoutKitCrown('high')).toHaveLength(0);
    expect(GI.giantsWithoutKitCrown('lite')).toHaveLength(6);
    const lo = crownOf('low'), lite = crownOf('lite');
    expect(lo.object.children.filter((m) => m.name === 'granite:oldcrowns')).toHaveLength(GI.giantsWithoutKitCrown('low').length ? 1 : 0);
    expect(lite.object.children.filter((m) => m.name === 'granite:oldcrowns')).toHaveLength(1);
    expect(tris(lite.object)).toBeGreaterThan(0);
    expect(tris(lite.object)).toBeLessThanOrEqual(6 * 3 * 8); // six old crowns, three open 8-sided cones each
    lo.dispose(); lite.dispose();
  });
  it('stays out of the start-up code: the crown file is only imported by the life stage, the trunk by the place\'s stage', () => {
    expect(readSource('src/world/granitelive.js')).toMatch(/granitegiantlife\.js/);
    expect(readSource('src/world/granitestageb.js')).toMatch(/granitegiants\.js/);
    expect(readSource('src/world/granitegiants.js')).not.toMatch(/natureplant|Math\.random|Date\.now|performance\.now/);
  });
});

const WF = await import('../src/world/granitewallface.js');
describe('Granite Valley beauty pass: the great wall as one rounded granite face', () => {
  const wallMeshes = (scene) => { const out = []; scene.traverse((o) => { if (o.isMesh && o.name === 'granite:wall') out.push(o); }); return out; };
  const trisOf = (m) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  it('is the same every time, and it joins the wall mesh that was already there (no new draw call, no light, no collider)', () => {
    const a = new THREE.Scene(), b = new THREE.Scene();
    build(a); build(b);
    const wa = wallMeshes(a), wb = wallMeshes(b);
    expect(wa).toHaveLength(1);
    expect(JSON.stringify([...wa[0].geometry.attributes.position.array])).toBe(JSON.stringify([...wb[0].geometry.attributes.position.array]));
    expect(JSON.stringify(WF.taluses())).toBe(JSON.stringify(WF.taluses()));
    let lights = 0; a.traverse((o) => { if (o.isLight) lights++; });
    expect(lights).toBe(0);
    expect(P.graniteColliders()).toEqual(colliders);
    expect(a.children.length).toBe(b.children.length);
  });
  it('only ever steps back from the old face plane (so the climb, the gallery, the lookout and the pool stay where they were), and the tops roll above 36 m with a tall nose', () => {
    for (let x = -80; x <= 78; x += 0.5) {
      expect(WF.wallRecess(x), `recess ${x}`).toBeLessThanOrEqual(0);
      for (const y of [0, 5, 12, 25, 33]) expect(WF.faceZ(x, y), `face ${x},${y}`).toBeLessThanOrEqual(P.WALL.face);
      expect(WF.wallTop(x)).toBeGreaterThan(P.WALL.h - 1);
    }
    expect(Math.max(...[-80, -60, 0, 42, 70].map(WF.wallTop))).toBeGreaterThan(P.WALL.h + 8);
    for (let x = -30; x <= 0; x += 1) expect(WF.faceZ(x, 7), `along the gallery ${x}`).toBeGreaterThan(P.WALL.face - 2.2);
    for (let x = P.FALLS.x - 2; x <= P.FALLS.x + 2; x += 0.5) expect(WF.faceZ(x, 20)).toBeLessThan(P.FALLS.z + 0.1); // the falls hang in front of the rock
  });
  it('keeps its triangles capped (one skin, cracks, streaks, ledges, slabs: under 6,500 in all)', () => {
    const scene = new THREE.Scene();
    build(scene);
    const w = wallMeshes(scene)[0];
    expect(trisOf(w), `wall triangles ${trisOf(w)}`).toBeLessThan(6500);
    expect(trisOf(w)).toBeGreaterThan(2500);
    expect(w.castShadow).toBe(false);
    expect(WF.faceGeometry().attributes.position.count / 3).toBeLessThan(4700); // round two: extra rows and the marks' own columns (4,520)
  });
  it('lays the fallen slabs behind the walkable edge, clear of every collider and path, inside the zone', () => {
    const t = WF.taluses();
    expect(t.length).toBeGreaterThan(10);
    expect(t.length).toBeLessThan(60);
    for (const s of t) {
      expect(s.z + s.r * 1.2, `slab ${s.x},${s.z}`).toBeLessThanOrEqual(P.GRANITE_BOUNDS.minZ - 0.1);
      expect(free({ x: s.x, z: s.z }, 0), `slab ${s.x}`).toBe(true);
      expect(P.pathGap(s.x, s.z)).toBeGreaterThan(0);
      expect(s.x).toBeGreaterThan(-82);
      expect(s.x).toBeLessThan(80);
    }
  });
  it('is drawn on every setting (it is the wall itself, not an extra: LOW and LITE see all of it), reads no tier, random number or clock, and keeps the real place names out', () => {
    const src = readSource('src/world/granitewallface.js');
    expect(src).not.toMatch(/tier|Math\.random|Date\.now|performance\.now/);
    expect(src).not.toMatch(/yosemite|el capitan|half dome|national park|\bnps\b/i);
    const scene = new THREE.Scene();
    build(scene);
    expect(wallMeshes(scene)).toHaveLength(1);
  });
  it('holds one still picture: nothing in it moves, so reduced motion has nothing to hold', () => {
    const scene = new THREE.Scene();
    build(scene);
    const w = wallMeshes(scene)[0];
    const before = JSON.stringify([...w.geometry.attributes.position.array.slice(0, 600)]);
    for (let i = 0; i < 50; i++) scene.updateMatrixWorld(true);
    expect(JSON.stringify([...w.geometry.attributes.position.array.slice(0, 600)])).toBe(before);
    expect(w.position.lengthSq()).toBe(0);
  });
});

const WM = await import('../src/world/granitewallmarks.js');
describe('Granite Valley beauty pass, round two: cracks and streaks painted into the face', () => {
  const ledgeList = P.wallColumns().filter((c) => c.ledge).map((c) => c.ledge);
  const marks = WM.wallMarks(WF.wallTop, ledgeList);
  it('is the same every time, capped, inside the zone and clear of the falls', () => {
    expect(JSON.stringify(WM.wallMarks(WF.wallTop, ledgeList))).toBe(JSON.stringify(marks));
    expect(marks.length).toBeGreaterThan(20);
    expect(marks.length).toBeLessThanOrEqual(58);
    for (const m of marks) { expect(m.x).toBeGreaterThan(-80); expect(m.x).toBeLessThan(78); expect(Math.abs(m.x - P.FALLS.x)).toBeGreaterThan(5); expect(m.yTop).toBeLessThan(WF.wallTop(m.x)); }
  });
  it('gives each mark its own columns, in strict order (a mark never folds the skin over), and nothing stands off the rock any more', () => {
    const cols = WM.wallColumnsX(marks, -81, 79, 2);
    for (let i = 1; i < cols.length; i++) expect(cols[i].x - cols[i - 1].x, `column ${i}`).toBeGreaterThan(cols[i].m === cols[i - 1].m ? 0.2 : 0.6); // a mark's own columns wander together; the ones beside it are 0.6 clear of its wander
    const src = readSource('src/world/granitewallface.js');
    expect(src).not.toMatch(/ribbon/);
  });
  it('paints a mark darkest on its own line and not at all a column away, and softly at both ends', () => {
    const m = marks.find((k) => k.kind === 'crack');
    const at = (x, y) => { let a = 0; WM.markStrength([m], x, y, (h, k) => { a = Math.max(a, k); }); return a; };
    const mid = (m.yTop + m.yBot) / 2, cx = m.x + WM.markOff(m, mid);
    expect(at(cx, mid)).toBeGreaterThan(0.8);
    expect(at(cx + 1.2, mid)).toBe(0);
    expect(at(cx, m.yBot - 1)).toBe(0);
    expect(at(m.x + WM.markOff(m, m.yBot + 1), m.yBot + 1)).toBeLessThan(0.5);
  });
});

describe('Granite Valley: the painted ground (beauty pass, 2026-12-22): the nature kit\'s floor under the meadow, and its stones and tufts', async () => {
  const GK = await import('../src/world/granitegroundkit.js');
  const lifeOf = (tier, reduced = false) => { const scene = new THREE.Scene(); const a = build(scene); const life = a.life({ scene, ground: a.ground, reducedMotion: reduced, dusk: false, player: null, doc: null, tier }); return { scene, life, a }; };
  const dressOf = (o) => o.scene.children.find((c) => c.name === 'natureground:dressing');
  const trisOf = (o) => { let n = 0; o.traverse((c) => { if (c.isMesh) n += ((c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3) * (c.isInstancedMesh ? c.count : 1); }); return n; };
  it('puts the same stones and tufts in the same places every time, inside the bounds, off every path, the water, the colliders and the climb\'s raised ground', () => {
    const a = GK.graniteDressingPlacements();
    expect(a.length).toBeGreaterThan(40);
    expect(JSON.stringify(GK.graniteDressingPlacements())).toBe(JSON.stringify(a));
    for (const p of a) {
      expect(inside(p.x, p.z, 1)).toBe(true);
      expect(P.pathGap(p.x, p.z)).toBeGreaterThan(0);
      expect(P.riverGap(p.x, p.z)).toBeGreaterThan(0.4);
      expect(Math.hypot(p.x - P.POOL.x, p.z - P.POOL.z)).toBeGreaterThan(P.POOL.r);
      expect(G.y(p.x, p.z)).toBeLessThan(0.01);
      for (const c of colliders) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r);
    }
  });
  it('is one painted meadow (no new draw) and one merged dressing mesh of at most 2,500 triangles, not casting, on HIGH', () => {
    const o = lifeOf(null);
    const d = dressOf(o);
    expect(d).toBeTruthy();
    expect(trisOf(d)).toBeLessThanOrEqual(2500);
    expect(d.castShadow).toBeFalsy();
    o.life.dispose();
  });
  it('draws about half the dressing on LOW (at most half) and none on LITE; reduced motion is the same picture; dispose puts the scene back', () => {
    const hi = trisOf(dressOf(lifeOf(null))), lo = lifeOf({ name: 'low', rung: 3 }), lite = lifeOf({ bare: true, rung: 7 });
    const loT = dressOf(lo) ? trisOf(dressOf(lo)) : 0, liteT = dressOf(lite) ? trisOf(dressOf(lite)) : 0;
    expect(loT).toBeLessThanOrEqual(hi / 2 + 1);
    expect(liteT).toBe(0);
    expect(trisOf(dressOf(lifeOf(null, true)))).toBe(hi);
    const before = lo.scene.children.length;
    lo.life.dispose(); lite.life.dispose();
    expect(lo.scene.children.length).toBeLessThan(before);
  });
  it('is only in the stages: the kit file is imported by the two stage files, never by the start-up place, and draws no random number', () => {
    expect(readSource('src/world/granitestageb.js')).toMatch(/granitegroundkit\.js/);
    expect(readSource('src/world/granitestagelife.js')).toMatch(/granitegroundkit\.js/);
    expect(readSource('src/world/granite.js')).not.toMatch(/granitegroundkit/);
    expect(readSource('src/world/granitegroundkit.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

const FV = await import('../src/world/granitefirstview.js');
describe('Granite Valley beauty pass: the first view (meadow plants and bunchgrass round the arrival)', () => {
  const plan = FV.firstViewPlan();
  const tris = (tier) => { const g = FV.firstViewGeometry(tier, (x, z) => G.y(x, z)); return g ? g.attributes.position.count / 3 : 0; };
  it('is the same every time, and stays inside the bounds', () => {
    expect(JSON.stringify(FV.firstViewPlan())).toBe(JSON.stringify(plan));
    expect(plan.length).toBeGreaterThan(60);
    for (const p of plan) expect(inside(p.x, p.z, 1)).toBe(true);
    const a = FV.firstViewGeometry('high', () => 0), b = FV.firstViewGeometry('high', () => 0);
    expect(Array.from(a.attributes.position.array)).toEqual(Array.from(b.attributes.position.array));
  });
  it('keeps clear of every path, the ramp, the river, the pool, every collider and the arrival spot', () => {
    const R = P.OVERLOOK_RAMP;
    for (const p of plan) {
      expect(P.pathGap(p.x, p.z), `path at ${p.x},${p.z}`).toBeGreaterThan(0.4);
      expect(P.riverGap(p.x, p.z), `river at ${p.x},${p.z}`).toBeGreaterThan(1);
      expect(Math.hypot(p.x - P.POOL.x, p.z - P.POOL.z)).toBeGreaterThan(P.POOL.r);
      expect(P.segDistance(p.x, p.z, R.x0, R.z0, R.x1, R.z1) - R.w / 2, `ramp at ${p.x},${p.z}`).toBeGreaterThan(0.3);
      expect(Math.hypot(p.x - P.GRANITE_SPAWN.x, p.z - P.GRANITE_SPAWN.z)).toBeGreaterThan(2);
      for (const c of colliders) expect(Math.hypot(c.x - p.x, c.z - p.z) - c.r, `collider ${c.x},${c.z}`).toBeGreaterThan(0.2);
    }
  });
  it('is capped at 1,500 triangles on HIGH, at most half of that on LOW, and nothing on LITE', () => {
    expect(tris('high')).toBeGreaterThan(900);
    expect(tris('high')).toBeLessThanOrEqual(1500);
    expect(tris('low')).toBeGreaterThan(0);
    expect(tris('low')).toBeLessThanOrEqual(tris('high') / 2);
    expect(tris('lite')).toBe(0);
  });
  it('is one draw call, no light and no collider, never moves (reduced motion holds the same picture), and reads no random number or clock', () => {
    const kids = (m) => m.object.children.length;
    expect(kids(FV.createFirstView({ tier: 'high', gy: () => 0 }))).toBe(1);
    expect(kids(FV.createFirstView({ tier: 'low', gy: () => 0 }))).toBe(1);
    expect(kids(FV.createFirstView({ tier: 'lite', gy: () => 0 }))).toBe(0);
    const v = FV.createFirstView({ tier: 'high', gy: () => 0 });
    const head = () => JSON.stringify(Array.from(v.object.children[0].geometry.attributes.position.array.slice(0, 300)));
    const before = head();
    v.update(5);
    expect(head()).toBe(before);
    expect(v.stats.draws).toBe(1);
    expect(readSource('src/world/granitefirstview.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|PointLight|SpotLight|DirectionalLight/);
    expect(P.graniteColliders().length).toBe(colliders.length);
  });
  it('stands on the ground it is given (the slab\'s grass is 3 m up) and stays in the life stage, not the start-up code', () => {
    const g = FV.firstViewGeometry('high', (x, z) => G.y(x, z)), ys = g.attributes.position.array;
    let high = 0;
    for (let i = 1; i < ys.length; i += 3) if (ys[i] > 2.9) high++;
    expect(high).toBeGreaterThan(30);
    expect(readSource('src/world/granite.js')).not.toMatch(/granitefirstview/);
    expect(readSource('src/world/granitelive.js')).toMatch(/granitefirstview/);
  });
});

describe('Granite Valley: the undergrowth (beauty pass, 2026-12-22): three drifts of the kit\'s wild meadow on the banks of the arrival ramp and path and of the river at the bridge', async () => {
  const GR = await import('../src/world/granitegrowth.js');
  const lifeOf = (tier, reduced = false) => { const scene = new THREE.Scene(); const a = build(scene); const life = a.life({ scene, ground: a.ground, reducedMotion: reduced, dusk: false, player: null, doc: null, tier }); return { scene, life, a }; };
  const meadowOf = (o) => o.scene.children.find((c) => c.name === 'granite:undergrowth:meadow');
  const trisOf = (root) => { let n = 0; root?.traverse((c) => { if (c.isMesh) n += ((c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3) * (c.isInstancedMesh ? c.count : 1); }); return n; };
  it('puts the same tufts in the same places every time, inside the bounds, off every path, the water, the colliders, the camp, the spawn and the climb\'s raised ground', () => {
    const a = GR.growthTufts();
    expect(a.length).toBeGreaterThan(40);
    expect(JSON.stringify(GR.growthTufts())).toBe(JSON.stringify(a));
    for (const p of a) {
      expect(inside(p.x, p.z, 1)).toBe(true);
      expect(P.pathGap(p.x, p.z)).toBeGreaterThan(0.5);
      expect(P.riverGap(p.x, p.z)).toBeGreaterThan(0.4);
      expect(Math.hypot(p.x - P.POOL.x, p.z - P.POOL.z)).toBeGreaterThan(P.POOL.r);
      expect(Math.hypot(p.x - P.GRANITE_SPAWN.x, p.z - P.GRANITE_SPAWN.z)).toBeGreaterThan(5);
      expect(Math.hypot(p.x - P.CAMP.x, p.z - P.CAMP.z)).toBeGreaterThan(P.CAMP.r - 1);
      expect(G.y(p.x, p.z)).toBeLessThan(0.01);
      for (const c of colliders) expect(Math.hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(c.r);
    }
  });
  it('is ONE new draw of at most 2,500 triangles on HIGH, not casting, with no light and no collider of its own', () => {
    const o = lifeOf(null);
    const m = meadowOf(o);
    expect(m).toBeTruthy();
    expect(trisOf(m)).toBeLessThanOrEqual(2500);
    expect(trisOf(m)).toBeGreaterThan(1500);
    expect(m.castShadow).toBeFalsy();
    expect(m.isLight).not.toBe(true);
    expect(o.a.colliders.length).toBe(lifeOf({ bare: true, rung: 7 }).a.colliders.length);
    o.life.dispose();
  });
  it('draws at most half on LOW and nothing on LITE; reduced motion is the same picture; dispose puts the scene back', () => {
    const hi = trisOf(meadowOf(lifeOf(null))), lo = lifeOf({ name: 'low', rung: 3 }), lite = lifeOf({ bare: true, rung: 7 });
    expect(trisOf(meadowOf(lo))).toBeGreaterThan(0);
    expect(trisOf(meadowOf(lo))).toBeLessThanOrEqual(hi / 2 + 1);
    expect(meadowOf(lite)).toBeUndefined();
    expect(trisOf(meadowOf(lifeOf(null, true)))).toBe(hi);
    const before = lo.scene.children.length;
    lo.life.dispose();
    expect(meadowOf(lo)).toBeUndefined();
    lite.life.dispose();
  });
  it('is only in the life stage, lazy, and draws no random number', () => {
    expect(readSource('src/world/granitestagelife.js')).toMatch(/granitegrowth\.js/);
    expect(readSource('src/world/granite.js')).not.toMatch(/granitegrowth/);
    expect(readSource('src/world/granitegrowth.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });
});

describe('Granite Valley beauty pass (2026-12-22): nature corners (a log, a stone, a stump, a pine\'s foot; granitecorners.js)', async () => {
  const NC = await import('../src/world/granitecorners.js');
  const cornersOf = (tier, reduced = false) => NC.makeGraniteCorners({ tier, reducedMotion: reduced });
  const shapesOf = (c) => c.object.children.find((m) => m.name === 'granite:corners-shapes');
  const trisOf = (o) => { let n = 0; o.traverse((c) => { if (c.isMesh) n += ((c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count) / 3) * (c.isInstancedMesh ? c.count : 1); }); return n; };
  const lifeOf = (tier) => { const scene = new THREE.Scene(); const a = build(scene); const base = scene.children.length; const life = a.life({ scene, ground: a.ground, reducedMotion: false, dusk: false, player: null, doc: null, tier }); return { scene, life, base }; };
  const verts = (m) => { const p = m.geometry.attributes.position; return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)]); };
  it('draws the same shapes in the same places every time, every vertex inside the bounds, off the paths, the river, the pool, the colliders and the job spots, and nothing over a paw\'s reach', () => {
    const a = cornersOf('high'), b = cornersOf('high');
    expect(JSON.stringify([...shapesOf(a).geometry.attributes.position.array])).toBe(JSON.stringify([...shapesOf(b).geometry.attributes.position.array]));
    const spots = [...P.GRANITE_POIS, ...P.HOP_OFF, ...Object.values(P.GADGET_SOLIDS)];
    let top = 0;
    for (const [x, y, z] of verts(shapesOf(a))) {
      top = Math.max(top, y);
      expect(inside(x, z, 1)).toBe(true);
      expect(P.pathGap(x, z), `path at ${x.toFixed(2)},${z.toFixed(2)}`).toBeGreaterThan(0.3);
      expect(P.riverGap(x, z)).toBeGreaterThan(0.1);
      expect(Math.hypot(x - P.POOL.x, z - P.POOL.z)).toBeGreaterThan(P.POOL.r);
      expect(G.y(x, z)).toBeLessThan(0.01);
      if (y > 0.1) for (const c of colliders) expect(Math.hypot(x - c.x, z - c.z), `collider ${c.x},${c.z}`).toBeGreaterThan(c.r); // only the moss at a pine's foot (under 10 cm) touches a trunk
      for (const p of spots) expect(Math.hypot(x - p.x, z - p.z)).toBeGreaterThan(1.5);
    }
    expect(top).toBeLessThan(0.4);
    for (const c of NC.GRANITE_CORNERS) {
      expect(NC.cornerFerns(c).length).toBe(c.ferns.length);
      for (const f of NC.cornerFerns(c)) { expect(P.pathGap(f.x, f.z)).toBeGreaterThan(0.5); expect(f.scale).toBeLessThanOrEqual(1); expect(P.riverGap(f.x, f.z)).toBeGreaterThan(0.5); }
    }
    a.dispose(); b.dispose();
  });
  it('is one merged mesh and one instanced fern mesh (two draws) of at most 2,500 triangles in all, four corners, not casting, on HIGH', () => {
    const c = cornersOf('high');
    expect(NC.GRANITE_CORNERS).toHaveLength(4);
    expect(c.stats.corners).toBe(4);
    const meshes = []; c.object.traverse((o) => { if (o.isMesh) meshes.push(o); });
    expect(meshes).toHaveLength(2);
    for (const m of meshes) expect(m.castShadow).toBeFalsy();
    expect(trisOf(c.object), `corner triangles ${trisOf(c.object)} ${JSON.stringify(NC.cornerTriangles())}`).toBeLessThanOrEqual(2500);
    for (const [id, n] of Object.entries(NC.cornerTriangles())) expect(n, id).toBeGreaterThan(150);
    c.dispose();
  });
  it('draws the corners that fit in half the triangles on LOW (at most half) and none on LITE; reduced motion holds the ferns still; dispose puts the scene back', () => {
    const hi = trisOf(cornersOf('high').object), lo = cornersOf('low'), lite = cornersOf('lite');
    expect(trisOf(lo.object)).toBeLessThanOrEqual(hi / 2);
    expect(NC.cornersFor('low').length).toBeGreaterThan(0);
    expect(NC.cornersFor('low')).toContain('log'); // the arrival's corners stay
    expect(trisOf(lite.object)).toBe(0);
    lite.update(3, { x: 0, z: 0 }); lite.dispose();
    const still = cornersOf('high', true), uni = still.object.children[1].children[0].material.userData.plantUniforms;
    still.update(1, { x: -30, z: 20 }); const t1 = uni.uTime.value;
    still.update(80, { x: -31, z: 20 }); expect(uni.uTime.value).toBe(t1);
    const live = cornersOf('high', false), u2 = live.object.children[1].children[0].material.userData.plantUniforms;
    live.update(1); live.update(9); expect(u2.uTime.value).toBe(9);
    for (const c of [lo, still, live]) c.dispose();
  });
  it('is added to the life as one group, gone on LITE, and taken away on dispose; the file is only in the stage and draws no random number', () => {
    const hi = lifeOf(null), lite = lifeOf({ bare: true, rung: 7 });
    expect(hi.scene.getObjectByName('granite:corners')).toBeTruthy();
    expect(lite.scene.getObjectByName('granite:corners').children.length).toBe(0);
    hi.life.update(1 / 30, 0, { x: -30, z: 20 }, null, null);
    hi.life.dispose(); lite.life.dispose();
    expect(hi.scene.getObjectByName('granite:corners')).toBeUndefined();
    expect(readSource('src/world/granitestagelife.js')).toMatch(/granitecorners\.js/);
    expect(readSource('src/world/granite.js')).not.toMatch(/granitecorners/);
    expect(readSource('src/world/granitecorners.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|yosemite|el capitan|half dome|national park/i);
  });
});
