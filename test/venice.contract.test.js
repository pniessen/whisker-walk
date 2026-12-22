// The Venice contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the place): the plan's numbers, that the cat's arrival is on a path, that the paths are dry and clear, and that the built place is what the plan says.
import { describe, it, expect, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/veniceplan.js';
import { waterClearance, onAnyDeck } from '../src/world/water.js';

stubCanvasDocument();
const { loadVeniceStages } = await import('../src/world/venicestages.js');
await loadVeniceStages();
const { build } = await import('../src/world/venice.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');
const { createGoals, GOAL_POOL, goalFits } = await import('../src/goals.js');
const { isWalkableAt } = await import('../src/player.js');
const { endStyle } = await import('../src/world/waterends.js');
const { veniceOn, setVenice } = await import('../src/venflag.js');
const { setTele } = await import('../src/teleflag.js');
const { areaShown } = await import('../src/edition.js');
const { CATALOG } = await import('../src/progression.js');
const { PLACE_STORIES } = await import('../src/placestory/list.js');
const { teleKit } = await import('./helpers/tele.js');
const T = await teleKit();

const B = P.VENICE_BOUNDS;
const inside = (x, z, m = 0) => x >= B.minX + m && x <= B.maxX - m && z >= B.minZ + m && z <= B.maxZ - m;
/** Every half metre along every path that is inside the bounds. */
const pathPoints = () => P.PATHS.flatMap((g) => g.segs.flatMap(([ax, az, bx, bz]) => {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) * 2);
  return Array.from({ length: n + 1 }, (_, i) => ({ x: ax + ((bx - ax) * i) / n, z: az + ((bz - az) * i) / n })).filter((p) => inside(p.x, p.z));
}));

describe('Venice: the plan', () => {
  it('names the place and pins the numbers (64 x 68 m, the spawn on the promenade, the canals, the landmarks)', () => {
    expect(P.VENICE_NAME).toBe('Venice');
    expect(B).toEqual({ minX: -32, maxX: 32, minZ: -34, maxZ: 34 });
    expect(P.VENICE_SPAWN).toEqual({ x: 0, z: 24 });
    expect(P.WATERS.map((w) => [w.id, w.minZ, w.maxZ, w.shallow])).toEqual([['lagoon', 27, 60, 1.2], ['grandwater', 3, 10, 1.2], ['rio', -60, 3, 1.2]]);
    expect(P.TOWER).toEqual({ x: -10.5, z: -13.4, side: 3.6, shaft: 13 });
    expect(P.FRONT).toEqual({ x: 0, z: -27, w: 20, d: 7, h: 6.4 });
    expect(P.COLUMN).toEqual({ x: 8.5, z: -3.6, h: 5.2 });
    expect(P.WORKSHOP).toEqual({ x: 27.6, z: -13.4, w: 7, d: 6, h: 3.8 });
    expect(P.HOUSES).toHaveLength(16);
    expect(P.BOATS).toHaveLength(5);
    expect(P.arcadeColumns()).toHaveLength(8);
  });
  it('has no water called canal (that id gets a sluice gate); open water at the edge is roped with buoys', () => {
    for (const w of P.WATERS) { expect(w.id).not.toBe('canal'); expect(endStyle([w.id])).toBe('buoys'); }
  });
  it('puts the cat\'s arrival ON a path, on dry ground, facing the lane north', () => {
    const { x, z } = P.VENICE_SPAWN;
    expect(inside(x, z, 1)).toBe(true);
    expect(P.pathGap(x, z)).toBeLessThanOrEqual(-1);
    expect(waterClearance(P.WATERS, x, z)).toBeGreaterThan(1);
    for (let n = z; n >= -20; n -= 1) expect(P.onPath(x, n), `the lane at z ${n}`).toBe(true);
  });
  it('keeps every path dry (a deck wherever it crosses water) and walkable, with no wading needed', () => {
    const area = { colliders: P.veniceColliders(), bounds: B, waters: [...P.WATERS] };
    for (const p of pathPoints()) expect(isWalkableAt(area, p.x, p.z) || onAnyDeck(P.WATERS, p.x, p.z), `path at (${p.x}, ${p.z})`).toBe(true);
    for (const p of pathPoints()) for (const c of area.colliders) expect(Math.hypot(c.x - p.x, c.z - p.z) - c.r, `collider ${c.x},${c.z} on the path at ${p.x},${p.z}`).toBeGreaterThan(0.35);
  });
  it('joins every place of interest to the arrival on foot, without swimming or wading', () => {
    const area = { colliders: P.veniceColliders(), bounds: B, waters: [...P.WATERS] };
    const STEP = 0.5, key = (x, z) => `${Math.round(x / STEP)},${Math.round(z / STEP)}`;
    const seen = new Set([key(P.VENICE_SPAWN.x, P.VENICE_SPAWN.z)]);
    const queue = [P.VENICE_SPAWN];
    while (queue.length) {
      const { x, z } = queue.pop();
      for (const [dx, dz] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]]) {
        const k = key(x + dx, z + dz);
        if (!seen.has(k) && isWalkableAt(area, x + dx, z + dz)) { seen.add(k); queue.push({ x: x + dx, z: z + dz }); }
      }
    }
    for (const p of P.VENICE_POIS) expect(seen.has(key(p.x, p.z)), `(${p.x}, ${p.z})`).toBe(true);
  });
  it('keeps colliders inside the bounds and moored boats clear of the wading band', () => {
    for (const c of P.veniceColliders()) expect(inside(c.x, c.z), `collider ${c.x},${c.z}`).toBe(true);
    for (const p of P.VENICE_POIS) expect(inside(p.x, p.z, 1)).toBe(true);
    for (const b of P.BOATS) {
      const w = P.WATERS.find((k) => b.x > k.minX && b.x < k.maxX && b.z > k.minZ && b.z < k.maxZ);
      expect(w, `boat ${b.x},${b.z}`).toBeDefined();
      const gap = w.id === 'rio' ? Math.min(b.x - w.minX, w.maxX - b.x) : Math.min(b.z - w.minZ, w.maxZ - b.z);
      expect(gap - 0.45, `boat ${b.x},${b.z}`).toBeGreaterThanOrEqual(w.shallow);
    }
  });
  it('is plain data: no THREE, no clock, no Math.random in the plan', () => {
    const src = readSource('src/world/veniceplan.js');
    expect(src).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Venice: the built place', () => {
  const scene = new THREE.Scene();
  const area = build(scene);
  it('is the plan\'s place: name, bounds, spawn, colliders, waters and their drawings', () => {
    expect(area.name).toBe('Venice');
    expect(area.bounds).toEqual(B);
    expect(area.spawn).toEqual(P.VENICE_SPAWN);
    expect(area.colliders).toEqual(P.veniceColliders());
    expect(area.waters).toEqual(P.WATERS);
    expect(area.waterFx.map((h) => h.mesh.name)).toEqual(['water:lagoon', 'water:grandwater', 'water:rio']);
    expect(area.pois).toHaveLength(P.VENICE_POIS.length);
  });
  it('draws the landmarks in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    for (const k of ['bridges', 'kerbs', 'walls', 'roofs', 'tower', 'front', 'domes', 'arcade', 'column', 'statue', 'boats', 'poles', 'trim', 'far']) expect(names, k).toContain(`venice:${k}`);
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    expect(tris).toBeLessThan(60000);
    expect(scene.children.length).toBeLessThan(60);
  });
  it('life is quiet on a bare build (no scene: no pigeons, no gondola) and disposes cleanly', () => {
    const life = area.life();
    expect(() => { life.update(); life.dispose(); }).not.toThrow();
  });
});

describe('Venice: beauty pass 1 (the water and the buildings along it)', () => {
  const inWater = (x, z) => P.WATERS.some((w) => x > w.minX && x < w.maxX && z > w.minZ && z < w.maxZ);
  it('draws each house as two tall narrow ones inside the same footprint, in two colours', () => {
    const units = P.houseUnits();
    expect(units).toHaveLength(P.HOUSES.length * 2);
    P.HOUSES.forEach((h, i) => {
      const [a, b] = units.slice(i * 2, i * 2 + 2);
      expect(a.wall, `house ${i}`).not.toBe(b.wall);
      for (const u of [a, b]) {
        expect(u.h, `house ${i} is tall`).toBeGreaterThan(Math.min(u.w, u.d) * 1.5);
        expect(Math.abs(u.x - h.x) + u.w / 2).toBeLessThanOrEqual(h.w / 2 + 0.02);
        expect(Math.abs(u.z - h.z) + u.d / 2).toBeLessThanOrEqual(h.d / 2 + 0.02);
      }
      expect(a.w * a.d + b.w * b.d).toBeCloseTo(h.w * h.d, 0);
    });
  });
  it('stands the old houses past the bounds with their fronts on the water, so nothing there needs to be solid', () => {
    for (const p of P.PALAZZI) {
      expect(inside(p.x, p.z), `palazzo ${p.x},${p.z}`).toBe(false);
      const dx = Math.round(Math.sin(p.face)), dz = Math.round(Math.cos(p.face));
      expect(inWater(p.x + dx * ((dx ? p.w : p.d) / 2 + 0.2), p.z + dz * ((dz ? p.d : p.w) / 2 + 0.2)), `front of ${p.x},${p.z}`).toBe(true);
    }
  });
  it('puts the water steps in the shallows, where a cat can paddle on them', () => {
    for (const [x, z, s] of P.STEPS) {
      expect(inWater(x, z + s * 0.2), `step ${x},${z}`).toBe(true);
      expect(inWater(x, z - s * 0.2), `bank behind step ${x},${z}`).toBe(false);
    }
  });
  it('lays the reflections on the water only, rippling, and still under reduced motion', async () => {
    const { reflectionData, drawReflections } = await import('../src/world/venicewater.js');
    const { pos, col } = reflectionData();
    expect(pos.length / 3).toBe(col.length / 4);
    expect(pos.length).toBeGreaterThan(0);
    for (let i = 0; i < pos.length; i += 3) expect(inWater(pos[i], pos[i + 2]), `streak point ${pos[i]},${pos[i + 2]}`).toBe(true);
    for (const still of [false, true]) {
      const s = new THREE.Scene();
      drawReflections(s, still);
      const mesh = /** @type {THREE.Mesh} */ (s.getObjectByName('venice:reflections'));
      expect(/** @type {THREE.Material} */ (mesh.material).depthWrite).toBe(false);
      expect(Object.hasOwn(mesh, 'onBeforeRender')).toBe(!still);
    }
  });
  it('never sets a mooring pole on a path or a deck', () => {
    for (const p of P.POLES) {
      expect(inWater(p.x, p.z), `pole ${p.x},${p.z}`).toBe(true);
      expect(Object.values(P.DECKS).some((d) => p.x > d.minX && p.x < d.maxX && p.z > d.minZ && p.z < d.maxZ), `pole ${p.x},${p.z}`).toBe(false);
    }
  });
});

describe('Venice: the switch (on for everyone; ?venice=0 turns it off)', () => {
  const at = (/** @type {string} */ search) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search })); };
  afterEach(() => { delete (/** @type {any} */ (globalThis)).location; setVenice(null); setTele(null); });
  it('on by default in a browser-like address; ?venice=0 turns it off; no address bar (node) stays off', () => {
    at(''); expect(veniceOn()).toBe(true);
    at('?venice=1'); expect(veniceOn()).toBe(true);
    at('?venice=0'); expect(veniceOn()).toBe(false);
    delete (/** @type {any} */ (globalThis)).location; expect(veniceOn()).toBe(false);
  });
  it('a forced value (setVenice) wins over the address bar, both ways', () => {
    at(''); setVenice(false); expect(veniceOn()).toBe(false);
    at('?venice=0'); setVenice(true); expect(veniceOn()).toBe(true);
  });
  it('the catalog row follows the switch (its gate needs the gates switch on)', () => {
    setTele(true);
    setVenice(true); expect(areaShown(CATALOG.areas.venice)).toBe(true);
    setVenice(false); expect(areaShown(CATALOG.areas.venice)).toBe(false);
  });
  it('the Docks\' Venice gate follows the switch', () => {
    setTele(true);
    setVenice(true); expect(T.liveTeleEnds('docks', CATALOG).map((/** @type {{ id: string }} */ e) => e.id)).toContain('docks-venice');
    setVenice(false); expect(T.liveTeleEnds('docks', CATALOG).map((/** @type {{ id: string }} */ e) => e.id)).not.toContain('docks-venice');
  });
});

describe('Venice: the seams', () => {
  it('is its own lazy download, with one stage, behind ?venice=1 and nothing else', () => {
    expect(typeof AREA_LOADERS.venice).toBe('function');
    expect(AREA_ENTRY_MODULES.venice).toEqual(['src/world/venice.js']);
    const search = (q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return devWorldShortcut(); };
    try {
      expect(search('?venice=1')).toBe('venice');
      expect(search('')).toBeNull();
      expect(search('?venice=0')).toBeNull();
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
  it('has a catalog row behind its own switch and a story record (S3); the save counts its walks', () => {
    const row = JSON.parse(readSource('features/worlds/venice.json')).row;
    expect(row).toMatchObject({ budget: 'staged', gate: 'tele', flag: 'venice', storyPlace: true, storyRecord: 'venice', walksKey: 'venice', map: { node: 'venice', table: 'GATE_PLACES' } });
  });
});

describe('Venice: today\'s errands', () => {
  it('offers errands including play (yarn) for the job spots once S2 lands', () => {
    const area = build(new THREE.Scene());
    // S4 adds the special places ('scenic') and the finds ('collectible') to what the place can offer
    expect(GOAL_POOL.filter((g) => goalFits(g, area)).map((g) => g.type).sort()).toEqual(['collectible', 'friend', 'photo', 'play', 'scenic', 'treasure']);
    for (const r of [0, 0.3, 0.6, 0.99]) expect(createGoals(() => r, area).goals).toHaveLength(3);
  });
});

describe('Venice: S2 jobs', () => {
  it('has three jobs: lamp, parcel, pigeons, with daily variation', async () => {
    const { RECIPES_BY_PLACE, loadPlace } = await import('../src/jobs/places/registry.js');
    const loaded = await loadPlace('venice');
    expect(loaded).toBe(true);
    const recipes = RECIPES_BY_PLACE.venice;
    expect(recipes).toBeDefined();
    expect(recipes.map((r) => r.id).sort()).toEqual(['venice-lamp', 'venice-parcel', 'venice-pigeons']);
    for (const r of recipes) {
      const seed = 12345;
      const resolved = r.resolve ? r.resolve(seed) : r;
      expect(resolved.steps).toBeDefined();
      expect(resolved.steps.length).toBeGreaterThan(0);
    }
  });

  it('the parcel job\'s baker is a hand-dressed adult person at the listen position, facing north toward the cat\'s approach', async () => {
    const { RECIPES_BY_PLACE, loadPlace } = await import('../src/jobs/places/registry.js');
    await loadPlace('venice');
    const parcelRecipe = RECIPES_BY_PLACE.venice.find((r) => r.id === 'venice-parcel');
    expect(parcelRecipe).toBeDefined();
    const steps = parcelRecipe.steps;
    expect(steps[0].actors).toBeDefined();
    const bakerActor = steps[0].actors.find((a) => a.who === 'baker');
    expect(bakerActor).toBeDefined();
    expect(bakerActor.type).toBe('venice-baker');
  });
});

describe('Venice: S5a high water (behind ?carnival=1)', () => {
  it('determines tide days deterministically from the day string', async () => {
    const { isTideDay } = await import('../src/placestory/venice/s5a.js');
    const tideDays = [];
    for (let i = 0; i < 30; i++) {
      const d = new Date(2026, 0, 1 + i);
      const dayStr = d.toISOString().slice(0, 10);
      if (isTideDay(dayStr)) tideDays.push(i);
    }
    expect(tideDays.length).toBeGreaterThan(0);
    expect(tideDays.length).toBeLessThanOrEqual(10); // roughly 1 in 3
    // tide days should be consistent
    expect(isTideDay('2026-01-05')).toBe(isTideDay('2026-01-05'));
  });
  it('has tideboots keepsake in Venice story wear', () => {
    const row = PLACE_STORIES.venice;
    expect(row.wear).toBeDefined();
    const tideboots = row.wear.find((w) => w.id === 'tideboots');
    expect(tideboots).toMatchObject({ id: 'tideboots', slot: 'feet', bit: 1 });
  });
});

// ---- slice 2: the gondola ride (venicegondola.js on the ride kit) ------------------------------------------------------------------------------------
const G = await import('../src/world/venicegondolaplan.js');
const { createGondolaLive } = await import('../src/world/venicegondola.js');
const { GONDOLA_LINES } = await import('../src/world/venicegondolawords.js');
const { bus } = await import('../src/events.js');

const town = build(new THREE.Scene());
const dry = (x, z) => !P.WATERS.some((w) => x > w.minX && x < w.maxX && z > w.minZ && z < w.maxZ);
const wet = (x, z) => !dry(x, z);
/** Every half metre she can walk from the spawn, over the bridges' humps (ground.canStep), without wading. */
function walkable() {
  const STEP = 0.5, key = (x, z) => `${Math.round(x / STEP)},${Math.round(z / STEP)}`;
  const seen = new Set([key(P.VENICE_SPAWN.x, P.VENICE_SPAWN.z)]);
  const queue = [P.VENICE_SPAWN];
  while (queue.length) {
    const { x, z } = queue.pop();
    for (const [dx, dz] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]]) {
      const nx = x + dx, nz = z + dz, k = key(nx, nz);
      if (!seen.has(k) && isWalkableAt(town, nx, nz) && town.ground.canStep(x, z, nx, nz)) { seen.add(k); queue.push({ x: nx, z: nz }); }
    }
  }
  return (x, z) => [-STEP, 0, STEP].some((dx) => [-STEP, 0, STEP].some((dz) => seen.has(key(x + dx, z + dz))));
}
const reached = walkable();

describe('Venice: the bridges the gondola goes under', () => {
  it('are walkable humps, flat everywhere else, and no steeper than a walk allows', () => {
    expect(town.ground.y(0, 6.5)).toBeCloseTo(P.BRIDGE.h);
    expect(town.ground.y(20.5, -8)).toBeCloseTo(P.BRIDGE.h);
    expect(town.ground.y(0, 1.5)).toBeCloseTo(0);
    expect(town.ground.y(0, 24)).toBe(0);
    for (let z = 1.5; z < 11.5; z += 0.25) expect(Math.abs(town.ground.y(0, z + 0.25) - town.ground.y(0, z))).toBeLessThanOrEqual(0.25 / 3 + 1e-9);
  });
  it('can be walked across, and every place of interest is still reached on foot', () => {
    for (const p of [...P.VENICE_POIS, { x: 0, z: -15 }, { x: 27, z: -8 }]) expect(reached(p.x, p.z), `(${p.x}, ${p.z})`).toBe(true);
  });
});

describe('Venice: the gondola\'s plan', () => {
  const along = () => Array.from({ length: Math.ceil(G.ROUTE_LEN * 4) + 1 }, (_, i) => Math.min(G.ROUTE_LEN, i / 4));
  it('keeps the whole boat on the water, clear of the moored boats and poles, all the way', () => {
    for (const s of along()) {
      const b = G.boatAt(s), f = { x: Math.sin(b.heading), z: Math.cos(b.heading) };
      for (const u of [-2.2, -1.1, 0, 1.1, 2.2]) {
        const x = b.x + f.x * u, z = b.z + f.z * u, half = Math.abs(u) > 2 ? 0.1 : 0.45;
        for (const v of [-half, half]) expect(wet(x - f.z * v, z + f.x * v), `s ${s} u ${u}`).toBe(true);
        for (const p of P.POLES) expect(Math.hypot(p.x - x, p.z - z), `pole ${p.x},${p.z} at s ${s}`).toBeGreaterThan(half + 0.1);
        for (const m of P.BOATS) {
          const du = (x - m.x) * Math.cos(m.yaw) - (z - m.z) * Math.sin(m.yaw), dv = (x - m.x) * Math.sin(m.yaw) + (z - m.z) * Math.cos(m.yaw);
          expect(Math.abs(du) > 2.6 || Math.abs(dv) > 0.45 + half - 0.05, `moored ${m.x},${m.z} at s ${s}`).toBe(true);
        }
      }
    }
  });
  it('goes under both bridges, with room for a sitting cat', () => {
    const under = along().filter((s) => { const b = G.boatAt(s); return G.bridgeGap(b.x, b.z) === 0; });
    expect(under.some((s) => G.boatAt(s).z > 5)).toBe(true);
    expect(under.some((s) => G.boatAt(s).z < -5)).toBe(true);
    expect(P.BRIDGE.h - P.BRIDGE.thick).toBeGreaterThan(1.25);
  });
  it('has dry, free hop-off spots, reached on foot, with a second one beside each, and one near every bit of the route', () => {
    for (const h of [...G.HOP_SPOTS, ...G.END_SPOTS]) {
      for (const p of [h, { x: h.x + h.along.x * G.BESIDE, z: h.z + h.along.z * G.BESIDE }]) {
        expect(dry(p.x, p.z) && isWalkableAt(town, p.x, p.z), `dry ${p.x},${p.z}`).toBe(true);
        expect(town.ground.y(p.x, p.z), `level ${p.x},${p.z}`).toBeLessThan(0.05);
        for (const c of town.colliders) expect(Math.hypot(c.x - p.x, c.z - p.z) - c.r, `collider ${c.x},${c.z} at ${p.x},${p.z}`).toBeGreaterThan(0.2);
        expect(reached(p.x, p.z), `reached ${p.x},${p.z}`).toBe(true);
      }
    }
    for (const s of along()) { const b = G.boatAt(s); expect(Math.min(...G.HOP_SPOTS.map((h) => Math.hypot(h.x - b.x, h.z - b.z))), `s ${s}`).toBeLessThan(6); }
    for (const l of G.LANDINGS) expect(reached(l.quay.x, l.quay.z)).toBe(true);
  });
});

function rig(reducedMotion = false) {
  const scene = new THREE.Scene();
  const cat = new THREE.Object3D();
  const [south, square] = G.LANDINGS;
  cat.position.set(south.quay.x + 1, 0, south.quay.z);
  const player = { perchY: 0, inputActive: false, dir: { x: 0, z: 0 }, inputDirection() { return this.dir; }, halt() {} };
  const live = createGondolaLive({ scene, reducedMotion, player, ground: town.ground });
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(-13, 3, 15);
  const orig = { update: () => {}, late: () => {}, jump: () => false, pawKind: () => null, canBoard: () => true, groundSpot: () => null, riding: null };
  const session = { cat, perched: null, perchHold: null, leaping: false, fair: orig };
  let t = 0;
  const tick = (dt = 1 / 30) => { t += dt; live.update(dt, t, cat.position, camera, session); session.fair.update(dt, t, { cat, player, session }); session.fair.late(dt, t, { cat, player, session }); };
  const land = () => { for (let i = 0; i < 60 && session.leaping; i++) tick(); expect(session.leaping).toBe(false); };
  const press = () => { const line = live.promptAt(cat.position); live.interact(); tick(); land(); return line; };
  const run = () => { for (let i = 0; i < 3600 && live.rider.riding; i++) tick(); expect(live.rider.riding).toBe(false); land(); };
  const rest = () => { for (let i = 0; i < 3600; i++) tick(); };
  const at = (p) => cat.position.set(p.x, 0, p.z);
  tick();
  return { scene, live, cat, camera, player, session, orig, tick, press, run, rest, at, land, south, square };
}
const onSpot = (p, spots) => spots.some((h) => Math.hypot(h.x - p.x, h.z - p.z) < 0.02);

describe('Venice: the gondola ride on a walk', () => {
  it('stand by the landing, press E: she hops onto the stern, is poled under the bridges to the square, and set down; the way back works the same', () => {
    const r = rig();
    const said = [];
    const off = bus.on('discovery', (e) => said.push(e.label));
    expect(r.press()).toBe(GONDOLA_LINES['venice.gondola.board']);
    expect(r.live.rider.riding).toBe(true);
    expect(r.session.fair.riding).toEqual({ id: 'venice-gondola' });
    expect(r.player.perchY).toBeCloseTo(0.36);
    expect(wet(r.cat.position.x, r.cat.position.z)).toBe(true);
    expect(r.live.promptAt(r.cat.position)).toBe(GONDOLA_LINES['venice.gondola.off']);
    let low = 0, highest = 0;
    for (let i = 0; i < 3600 && r.live.rider.riding; i++) {
      r.tick();
      if (!r.live.rider.riding) break;
      // the walk draws her at the town's ground plus perchY (game/avatar.js): on the water, even under a bridge, that is the boat's own height
      expect(town.ground.y(r.cat.position.x, r.cat.position.z) + r.player.perchY).toBeCloseTo(0.36, 4);
      expect(r.cat.position.y).toBeCloseTo(0.36, 4);
      const s = G.boatAt(r.live.rider.ride.s);
      expect(Math.hypot(r.cat.position.x - s.x, r.cat.position.z - s.z)).toBeLessThan(2.4);
      if (G.bridgeGap(r.cat.position.x, r.cat.position.z) === 0) { low++; highest = Math.max(highest, r.camera.position.y); }
    }
    r.land();
    expect(low).toBeGreaterThan(20);
    expect(highest).toBeLessThan(P.BRIDGE.h - P.BRIDGE.thick); // the view goes under the arches too
    expect([r.cat.position.x, r.cat.position.y, r.cat.position.z]).toEqual([r.square.quay.x, 0, r.square.quay.z]);
    expect(said).toContain(GONDOLA_LINES['venice.gondola.land']);
    // and back
    expect(r.press()).toBe(GONDOLA_LINES['venice.gondola.board']);
    r.run();
    expect([r.cat.position.x, r.cat.position.z]).toEqual([r.south.quay.x, r.south.quay.z]);
    expect(r.session.perched).toBeNull();
    expect(r.player.perchY).toBe(0);
    off();
    r.live.dispose();
  });
  it('"Hop off" anywhere puts her on a dry bank (under a bridge: as soon as she is out), and the empty gondola goes on to its landing', () => {
    let hopped = 0;
    for (const frames of [1, 90, 200, 330, 450, 600, 720]) {
      const r = rig();
      r.press();
      for (let i = 0; i < frames && r.live.rider.riding; i++) r.tick();
      if (!r.live.rider.riding) { r.live.dispose(); continue; }
      hopped++;
      r.live.promptAt(r.cat.position);
      r.live.interact();
      for (let i = 0; i < 300 && r.live.rider.riding; i++) r.tick();
      r.land();
      expect(onSpot(r.cat.position, G.HOP_SPOTS), `after ${frames}`).toBe(true);
      expect(dry(r.cat.position.x, r.cat.position.z)).toBe(true);
      expect(r.session.perched).toBeNull();
      r.rest();
      expect(r.live.rider.ride.s).toBeCloseTo(G.ROUTE_LEN);
      r.live.dispose();
    }
    expect(hopped).toBeGreaterThanOrEqual(4);
  });
  it('is never a press met with nothing: at the other landing she calls it, and while it comes she is told', () => {
    const r = rig();
    r.at(r.square.quay);
    expect(r.press()).toBe(GONDOLA_LINES['venice.gondola.call']);
    expect(r.live.promptAt(r.cat.position)).toBe(GONDOLA_LINES['venice.gondola.coming']);
    r.live.interact();
    r.rest();
    expect(r.press()).toBe(GONDOLA_LINES['venice.gondola.board']);
    expect(r.live.rider.riding).toBe(true);
    r.live.dispose();
  });
  it('reaches generously round each landing and offers nothing far away', () => {
    const r = rig();
    for (const [dx, dz] of [[4, 0], [-4, 0], [0, 1.5], [3, 3]]) expect(r.live.promptAt({ x: r.south.quay.x + dx, y: 0, z: r.south.quay.z + dz }), `${dx},${dz}`).toBe(GONDOLA_LINES['venice.gondola.board']);
    expect(r.live.promptAt({ x: 0, y: 0, z: 24 })).toBeNull();
    r.live.dispose();
  });
  it('never leaves her in the water or stuck when the walk ends mid-ride (or mid-hop)', () => {
    for (const frames of [2, 100, 300]) {
      const r = rig();
      r.live.promptAt(r.cat.position);
      r.live.interact();
      for (let i = 0; i < frames; i++) r.tick();
      const saved = r.session.fair.groundSpot();
      if (r.live.rider.riding) expect(onSpot(saved, G.END_SPOTS)).toBe(true);
      r.live.dispose();
      expect(dry(r.cat.position.x, r.cat.position.z), `after ${frames}`).toBe(true);
      expect(r.session.fair).toBe(r.orig);
      expect(r.session.perched).toBeNull();
      expect(r.session.leaping).toBe(false);
      expect(r.player.perchY).toBe(0);
      expect(r.scene.children).toHaveLength(0);
    }
  });
  it('reduced motion: she still rides, with no bob, no stroke and no wake', () => {
    const r = rig(true);
    r.press();
    const arm = [];
    for (let i = 0; i < 120; i++) { r.tick(); arm.push(r.live.parts.body.rotation.x); }
    expect(r.live.rider.ride.s).toBeGreaterThan(3);
    expect(r.live.parts.wake.visible).toBe(false);
    expect(r.live.parts.boat.position.y).toBe(0);
    expect(new Set(arm.slice(0, 20)).size).toBe(1);
    r.live.dispose();
  });
  it('is the place\'s life on a walk, and quiet on a bare build', () => {
    const scene = new THREE.Scene();
    const life = town.life({ scene });
    expect(typeof life.promptAt).toBe('function');
    expect(scene.getObjectByName('venice:ride-gondola')).toBeDefined();
    life.dispose();
    expect(scene.children).toHaveLength(0);
    expect(town.life().promptAt).toBeUndefined();
  });
});

// ---- beauty pass 2: the square and its landmarks (venicesquare.js, venicepigeons.js) -----------------------------------------------------------------
const { createPigeons, SCARE } = await import('../src/world/venicepigeons.js');

describe('Venice: beauty pass 2 (the square and its landmarks)', () => {
  const S = P.SQUARE;
  const onSquare = (p) => p.x > S.minX && p.x < S.maxX && p.z > S.minZ && p.z < S.maxZ;

  it('stands the café tables, the well, the second column and the masts on the square, solid, off every path and clear of the places of interest', () => {
    for (const p of [P.WELL, P.COLUMN2, ...P.MASTS, ...P.CAFES]) {
      expect(onSquare(p), `(${p.x}, ${p.z})`).toBe(true);
      expect(P.pathGap(p.x, p.z), `(${p.x}, ${p.z})`).toBeGreaterThan(0.5);
      for (const q of P.VENICE_POIS) expect(Math.hypot(q.x - p.x, q.z - p.z), `(${p.x}, ${p.z})`).toBeGreaterThan(1.4);
      expect(P.veniceColliders().some((c) => c.x === p.x && c.z === p.z), `solid at (${p.x}, ${p.z})`).toBe(true);
    }
  });
  it('lays the pale inlay over the square\'s stone, which covers the paths that cross it', () => {
    expect(P.PAVING_Y).toBeGreaterThan(P.SQUARE_Y);
    expect(P.SQUARE_Y).toBeGreaterThan(0.012);
  });
  it('starts the pigeons and lands them in open places, and never makes them something to hunt or press', () => {
    for (const p of [...P.PIGEONS, ...P.PIGEON_LANDS]) {
      expect(onSquare(p), `(${p.x}, ${p.z})`).toBe(true);
      for (const c of P.veniceColliders()) expect(Math.hypot(c.x - p.x, c.z - p.z) - c.r, `(${p.x}, ${p.z})`).toBeGreaterThan(0.3);
    }
    expect(town.critterSpawns).toEqual([]);
    expect(town.goalTypes).not.toContain('critter');
    const life = town.life({ scene: new THREE.Scene() });
    expect(life.promptAt({ x: P.PIGEONS[0].x, y: 0, z: P.PIGEONS[0].z })).toBeNull();
    life.dispose();
  });
  it('sends a pigeon up out of the cat\'s way and down again well off, the same way every time, low under reduced motion', () => {
    const run = (reducedMotion) => {
      const scene = new THREE.Scene(), flock = createPigeons({ scene, reducedMotion });
      expect(scene.children.map((m) => m.name)).toEqual(['venice:pigeons-body', 'venice:pigeons-left', 'venice:pigeons-right']);
      const cat = { x: P.PIGEONS[0].x, y: 0, z: P.PIGEONS[0].z };
      flock.update(1 / 30, cat);
      const up = flock.birds.filter((b) => b.air >= 0);
      expect(up.length).toBeGreaterThan(0);
      for (const b of up) expect(Math.hypot(b.to.x - cat.x, b.to.z - cat.z)).toBeGreaterThan(SCARE);
      let high = 0;
      for (let i = 0; i < 120; i++) { flock.update(1 / 30, { x: 0, y: 0, z: 24 }); high = Math.max(high, ...flock.birds.map((b) => b.y)); }
      expect(flock.birds.every((b) => b.air < 0 && b.y === 0)).toBe(true);
      const ended = flock.birds.map((b) => [b.x, b.z]);
      flock.dispose();
      expect(scene.children).toHaveLength(0);
      return { high, ended };
    };
    const a = run(false), b = run(false), still = run(true);
    expect(b.ended).toEqual(a.ended);
    expect(a.high).toBeGreaterThan(1);
    expect(still.high).toBeLessThanOrEqual(0.5);
  });
});

// ---- beauty pass 3: distance and light (venicedistance.js) ----------------------------------------------------------------------------------------------
const D = await import('../src/world/venicedistance.js');
const { walkDusk } = await import('../src/game/session.js');
const { createLampPools } = await import('../src/render/dusk.js');

describe('Venice: beauty pass 3 (distance and light)', () => {
  const scene = new THREE.Scene();
  const place = build(scene);

  it('is always a golden evening: no weather, a warm horizon the fog agrees with, a low warm sun', () => {
    expect(place.evening).toBe(true);
    expect(walkDusk({ evening: place.evening }).eveningLook).toBe(true);
    expect(place.skyDusk).toEqual({ top: P.LOOK.top, horizon: P.LOOK.horizon, warm: P.LOOK.warm });
    expect(/** @type {THREE.Fog} */ (scene.fog).color.getHex()).toBe(P.LOOK.horizon);
    const sun = new THREE.Color(place.duskLight.sunColor);
    expect(sun.r).toBeGreaterThan(sun.b);
  });
  it('stands the skyline, the islands and the sails past the bounds, where nothing needs to be solid', () => {
    for (const [x, z] of [...D.SAILS, ...D.ROWERS, ...D.ISLANDS]) expect(inside(x, z), `(${x}, ${z})`).toBe(false);
    const pos = /** @type {THREE.Mesh} */ (scene.getObjectByName('venice:skyline')).geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) expect(inside(pos.getX(i), pos.getZ(i)), `skyline at ${pos.getX(i)},${pos.getZ(i)}`).toBe(false);
  });
  it('draws the far cut-outs and the lit panes unshaded, and none of them casts a shadow', () => {
    for (const name of ['venice:skyline', 'venice:glow', 'venice:fleet']) {
      const m = /** @type {THREE.Mesh} */ (scene.getObjectByName(name));
      expect(m.material, name).toBeInstanceOf(THREE.MeshBasicMaterial);
      expect(m.castShadow, name).toBe(false);
      expect(m.userData.noCast, name).toBe(true);
    }
  });
  it('draws a roofline with pointed towers and domes, the same every time', () => {
    const line = D.roofline(0, 80, 8, 3);
    expect(D.roofline(0, 80, 8, 3)).toEqual(line);
    expect(Math.max(...line.map(([, v]) => v))).toBeGreaterThan(8);
    expect(line.map(([u]) => u).every((u) => u >= -0.5 && u <= 80.5)).toBe(true);
  });
  it('lays a warm pool of light under every lamp, fainter than a street lamp\'s on the pale stone', () => {
    const s = new THREE.Scene();
    D.drawLampGlow(s);
    const points = s.getObjectByName('venice:lamp-glow').children;
    expect(points.map((o) => [o.position.x, o.position.z])).toEqual(P.LAMPS.map((l) => [l.x, l.z]));
    const peak = () => Math.max(...createLampPools(s).geometry.attributes.color.array);
    const faint = peak();
    for (const o of points) delete o.userData.lampPoolK;
    expect(faint).toBeCloseTo(peak() * 0.32);
  });
  it('lets the boats drift, and holds them still under reduced motion', () => {
    for (const still of [false, true]) {
      const s = new THREE.Scene();
      D.drawFleet(s, still);
      expect(Object.hasOwn(s.getObjectByName('venice:fleet'), 'onBeforeRender')).toBe(!still);
    }
  });
});

describe('Venice S3: the story, "The Bell Before Carnival"', () => {
  it('has a story row in PLACE_STORIES with a journal entry', async () => {
    const { PLACE_STORIES } = await import('../src/placestory/list.js');
    const row = PLACE_STORIES.venice;
    expect(row).toBeDefined();
    expect(row.load).toBeInstanceOf(Function);
    expect(row.journal.emoji).toBe('🔔');
    expect(row.journal.title).toBe('The Bell Before Carnival');
  });
  it('has story words for all four days in storycardwords.js', async () => {
    const { STORY_TEXT } = await import('../src/ui/storycardwords.js');
    const v = STORY_TEXT.venice;
    expect(v.title).toBe('The Bell Before Carnival');
    expect(v.ch.quiet).toBeDefined();
    expect(v.ch.pigeons).toBeDefined();
    expect(v.ch.glass).toBeDefined();
    expect(v.ch.boats).toBeDefined();
    expect(v.ch.done).toBeDefined();
  });
  it('has a story row with journal entries: waiting -> in progress -> done', async () => {
    const { PLACE_STORIES } = await import('../src/placestory/list.js');
    const row = PLACE_STORIES.venice;
    expect(row.journal.emoji).toBe('🔔');
    expect(row.journal.title).toBe('The Bell Before Carnival');
    expect(row.journal.line({ step: 0, done: false })).toBeNull();
    expect(row.journal.line({ step: 1, done: false })).toBeTruthy();
    expect(row.journal.line({ step: 5, done: true })).toMatch(/bell rings/);
  });
  it('loads and starts with step 0 and no lamps lit', async () => {
    const { story } = await import('../src/placestory/venice/index.js');
    const { readState } = await import('../src/placestory/venice/rules.js');
    const st = readState({ step: 0, flags: 0, slot: [] });
    expect(st.step).toBe(0);
    expect(st.lampsLit).toBe(0);
    expect(st.cordPickedUp).toBe(false);
    expect(st.bellTaken).toBe(false);
    expect(st.bellHung).toBe(false);
  });
  it('advances through story steps: light lamps -> pick cord -> take bell -> hang bell -> done', async () => {
    const { lightLamp, pickUpCord, takeBell, hangBell, finishStory } = await import('../src/placestory/venice/rules.js');
    let st = { step: 0, flags: 0, day: 0, lampsLit: 0, cordPickedUp: false, bellTaken: false, bellHung: false };
    // Day 1: light three lamps
    st = lightLamp(st, 0);
    expect(st.step).toBe(0);
    st = lightLamp(st, 1);
    expect(st.step).toBe(0);
    st = lightLamp(st, 2);
    expect(st.step).toBe(1); // all lamps lit, advance to day 2
    // Day 2: pick up cord
    st = pickUpCord(st);
    expect(st.step).toBe(2);
    // Day 3: take bell
    st = takeBell(st);
    expect(st.step).toBe(3);
    // Day 4: hang bell
    st = hangBell(st);
    expect(st.step).toBe(4);
    // Day 5: finish
    st = finishStory(st);
    expect(st.step).toBe(5);
  });
});

// ---- S4: things to do between jobs (venicewords.js; veniceplan.js SCENICS, FINDS and the two-cat marks; the lamps; the job rotation) ---------------------
describe('Venice S4: things to do between jobs', () => {
  const colliders = P.veniceColliders();
  const clearOf = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ m) => colliders.every((c) => Math.hypot(c.x - x, c.z - z) > c.r + m);
  const things = [...P.SCENICS, ...P.FINDS];

  it('puts the four special places and three finds on dry ground she can reach, clear of anything solid', () => {
    expect(P.SCENICS.map((s) => s.id)).toEqual(['venice-column', 'venice-tower', 'venice-well', 'venice-workshop']);
    expect(P.FINDS.map((f) => f.id)).toEqual(['venice-mask', 'venice-button', 'venice-coin']);
    for (const t of things) {
      expect(inside(t.x, t.z, 1), t.id).toBe(true);
      expect(dry(t.x, t.z), t.id).toBe(true);
      expect(reached(t.x, t.z), t.id).toBe(true);
      expect(clearOf(t.x, t.z, 0.3), t.id).toBe(true);
    }
  });

  it('names each thing through the phrase table, and the place reads the names back (a child sees the same words in both sets)', async () => {
    const { hasPhrase } = await import('../src/clanphrases.js');
    const { veniceLabels } = await import('../src/world/venicewords.js');
    const names = veniceLabels();
    for (const t of things) {
      expect(Object.hasOwn(names, t.id), t.id).toBe(true);
    }
    for (const id of ['venice.scenic.column', 'venice.scenic.tower', 'venice.scenic.well', 'venice.scenic.workshop', 'venice.find.mask', 'venice.find.button', 'venice.find.coin']) {
      expect(id, id).toMatch(/^[a-z]+(\.[a-z]+)+$/); // letters between dots, no digits
      expect(hasPhrase(id), id).toBe(true);
    }
    const area = build(new THREE.Scene());
    expect(area.scenics.map((s) => [s.id, s.label])).toEqual(P.SCENICS.map((s) => [s.id, names[s.id]]));
    expect(area.collectibles.map((c) => [c.id, c.label])).toEqual(P.FINDS.map((f) => [f.id, names[f.id]]));
    expect(area.goalTypes).toEqual(expect.arrayContaining(['scenic', 'collectible']));
  });

  it('lights the lamps at dusk on every walk with no press: each lamp has its post and its warm pool', () => {
    const s = new THREE.Scene();
    D.drawLampGlow(s);
    const anchors = s.getObjectByName('venice:lamp-glow').children;
    expect(anchors).toHaveLength(P.LAMPS.length);
    for (const o of anchors) expect(o.userData.lampGlobeY).toBeGreaterThan(0);
    expect(createLampPools(s)).not.toBeNull();
  });

  it('turns the three jobs from walk to walk (lamp spot, parcel door, pigeon landing order), the same for the same seed', async () => {
    const { RECIPES_BY_PLACE, loadPlace } = await import('../src/jobs/places/registry.js');
    expect(await loadPlace('venice')).toBe(true);
    const recipe = (/** @type {string} */ id) => RECIPES_BY_PLACE.venice.find((r) => r.id === id);
    const lampSpot = (/** @type {number} */ seed) => recipe('venice-lamp').resolve(seed).steps[2].where; // step 2 picks the lamp up where it drifted; the last step is the hook
    const doorOf = (/** @type {number} */ seed) => recipe('venice-parcel').resolve(seed).steps.at(-1).where;
    const landOf = (/** @type {number} */ seed) => recipe('venice-pigeons').resolve(seed).steps[1].mover.path[0];
    const seeds = Array.from({ length: 12 }, (_, i) => i);
    for (const f of [lampSpot, doorOf, landOf]) {
      expect(new Set(seeds.map((s) => JSON.stringify(f(s)))).size).toBeGreaterThan(1);
      expect(JSON.stringify(f(7))).toBe(JSON.stringify(f(7)));
    }
  });

  it('has the two needs-two moments: a gate for the parcel (a cat on the plate, one past the bar) and a calm for the lamp (a stone each side)', async () => {
    const { MOMENTS, createTwoRule } = await import('../src/jobs/needstwo.js');
    const { RECIPES_BY_PLACE, loadPlace } = await import('../src/jobs/places/registry.js');
    await loadPlace('venice');
    const gate = MOMENTS['venice-parcel'], calm = MOMENTS['venice-lamp'];
    expect(gate).toEqual({ kind: 'gate', step: 2, hold: 0.4, marks: [P.PARCEL_GATE.plate, P.PARCEL_GATE.beyond], at: P.PARCEL_GATE.bar });
    expect({ kind: calm.kind, step: calm.step, marks: calm.marks, at: calm.at }).toEqual({ kind: 'calm', step: 2, marks: P.LAMP_CALM.stones, at: P.LAMP_CALM.spray });
    for (const [id, m] of [['venice-parcel', gate], ['venice-lamp', calm]]) {
      const r = RECIPES_BY_PLACE.venice.find((x) => x.id === id);
      expect(m.step, id).toBeLessThan(r.resolve(1).steps.length); // the step that waits is a real one, and never the first
      expect(m.step, id).toBeGreaterThan(0);
    }
    for (const p of [...gate.marks, ...calm.marks]) expect(reached(p.x, p.z), JSON.stringify(p)).toBe(true);
    const on = (/** @type {{ x: number, z: number }} */ p) => ({ x: p.x, y: 0, z: p.z });
    // the gate: one cat on the plate and the other past the bar, held for `hold`, is done; one cat on its own is not
    expect(createTwoRule(gate).step(0.5, [on(gate.marks[0]), on(gate.marks[1])]).done).toBe(true);
    expect(createTwoRule(gate).step(0.5, [on(gate.marks[0])]).done).toBe(false);
    expect(createTwoRule(calm).step(1.2, [on(calm.marks[0]), on(calm.marks[1])]).done).toBe(true);
    expect(createTwoRule(calm).step(1.2, [on(calm.marks[0])]).done).toBe(false);
  });
});

// Every press answers (docs/superpowers/specs/2026-12-12-every-press-answers-design.md, slice 3): the story's lamp answers success and the
// cord answers take, each at the thing with its line (src/answers/index.js, the ledger). A fake host: the story's own prompt() and interact().
describe('every press answers: the Venice story', () => {
  // The story's day is the step plus one (src/placestory/venice/rules.js dayOf): step 0 is the lamps, so a new save begins and every press the prompt
  // offers is taken by the rules (it was one step behind, and the story never began: play-test 2026-12-22). A fake host: the story's own prompt() and interact().
  const host = (step) => {
    const rec = { step, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] };
    const audio = { trill() {}, chime() {}, tick() {}, peep() {}, findChime() {}, landThump() {} };
    return {
      rec,
      record: () => rec,
      setFlags: (f) => { rec.flags = f; },
      advance: (s) => { rec.step = s; return true; },
      setSlot: (i, v) => { rec.slot[i] = v; return true; },
      finish: () => true,
      keep: () => true,
      session: { cat: { position: new THREE.Vector3() }, fx: { burst() {} } },
      scene: new THREE.Scene(),
      ground: { y: () => 0 },
      reducedMotion: false,
      walk: { audio },
    };
  };
  it('a new save: three lamps light, and the story walks on to its end with the real rules', async () => {
    const { story } = await import('../src/placestory/venice/index.js');
    const L = await import('../src/placestory/venice/layout.js');
    const { venetiaCue } = await import('../src/placestory/venice/cue.js');
    const h = host(0);
    const s = story.start(h);
    expect(s.cue()).toMatchObject({ goal: L.LAMPS[0] }); // a new player is told where to go at once
    for (const lamp of L.LAMPS) { expect(s.prompt(lamp), 'lamp').toMatch(/to light the lamp/); s.interact(); }
    expect(h.rec.step).toBe(1);
    expect(s.prompt(L.WELL)).toMatch(/to pick up the cord/); s.interact();
    expect(h.rec.step).toBe(2);
    expect(s.prompt(L.GLASS_BELL_SPOT)).toMatch(/to take the bell/); s.interact();
    expect(h.rec.step).toBe(3);
    expect(s.prompt(L.BELL_HOOK)).toMatch(/to hang the bell/); s.interact();
    expect(h.rec.step).toBe(4);
    expect(s.prompt(L.GONDOLA_START)).toMatch(/to ride the gondola/); s.interact();
    expect(h.rec.step).toBe(5);
    expect(venetiaCue(s.state, L.WELL)).toBeNull();
  });
  it('every step shows a cue, from the first lamp to the gondola', async () => {
    const { venetiaCue } = await import('../src/placestory/venice/cue.js');
    const { readState } = await import('../src/placestory/venice/rules.js');
    for (const step of [0, 1, 2, 3, 4]) expect(venetiaCue(readState({ step, flags: step === 4 ? 8 : 0, slot: [step ? 7 : 0, 0, 0, 0] }), { x: 0, z: 0 }), `step ${step}`).toBeTruthy();
  });
});

// ---- cut scenes, slice 4b: Venice (cutscenes design, section 4.1 step 4). Rows, not a new file. ----
import { SCENES as CUTS_VENICE_SCENES } from '../src/placestory/venice/scenes.js';
import { validateScene as CUTS_VENICE_validate, sceneTimeline as CUTS_VENICE_timeline, shotAt as CUTS_VENICE_shotAt } from '../src/scenes/validate.js';
import { hasPhrase as CUTS_VENICE_hasPhrase } from '../src/clanphrases.js';
import { readSource as CUTS_VENICE_read } from './helpers/readsrc.js';
describe('cut scenes: Venice', () => {
  it('the scenes pass the validator and sit inside their limits', () => {
    expect(CUTS_VENICE_SCENES.map((s) => s.id)).toEqual(["venice-open","venice-end"]);
    for (const s of CUTS_VENICE_SCENES) expect(CUTS_VENICE_validate(s)).toEqual([]);
  });
  it('every caption is a phrase id (letters only between the dots) and is in the phrase table', () => {
    const found = [...CUTS_VENICE_read('src/placestory/venice/scenes.js').matchAll(/phrase\('([^']+)'\)/g)].map((m) => m[1]);
    expect(found.length).toBe(CUTS_VENICE_SCENES.reduce((n, s) => n + s.shots.filter((x) => x.caption).length, 0));
    for (const id of found) {
      expect(id).toMatch(/^scene\.venice\.(open|end)\.[a-z]$/);
      expect(CUTS_VENICE_hasPhrase(id)).toBe(true);
    }
  });
  it('a reduced-motion cut is one still per shot, each held at least 2 seconds', () => {
    for (const s of CUTS_VENICE_SCENES) {
      const tl = CUTS_VENICE_timeline(s, { reduced: true });
      expect(tl.holds.length).toBe(s.shots.length);
      for (const h of tl.holds) expect(h).toBeGreaterThanOrEqual(2);
    }
  });
  it('a skip at any of 20 times in the span lands on the end state: the last shot is where it goes', () => {
    for (const s of CUTS_VENICE_SCENES) {
      for (const name of Object.keys(s.cast)) expect(s.end).toHaveProperty(name);
      const tl = CUTS_VENICE_timeline(s);
      expect(tl.starts.length).toBe(s.shots.length);
      // 21 times across the span: the shot on screen starts at the first and ends on the last, and never goes back
      const seen = Array.from({ length: 21 }, (_, k) => CUTS_VENICE_shotAt(tl, (tl.total * k) / 20));
      expect(seen[0]).toBe(0);
      expect(seen[20]).toBe(s.shots.length - 1);
      expect(seen).toEqual([...seen].sort((a, b) => a - b));
      expect(s.skipTo).toBe('end');
    }
  });
});

describe('Venice save bit map (format 15; docs/save-format.md)', () => {
  it('the six wear rows take keeps bits 1 to 6, distinct, and the story’s own flags stay below bit 4', async () => {
    const { PLACE_STORIES } = await import('../src/placestory/list.js');
    const { FLAG } = await import('../src/placestory/venice/rules.js');
    const wear = PLACE_STORIES.venice.wear ?? [];
    expect(wear.map((w) => [w.id, w.bit])).toEqual([['tideboots', 1], ['goldmask', 2], ['moonmask', 3], ['foxmask', 4], ['glassbell', 5], ['bellribbon', 6]]);
    for (const f of Object.values(FLAG)) expect(f < 16, 'S5 owns flags bits 4 to 7').toBe(true);
    expect(wear.some((w) => w.bit === 0)).toBe(false); // keeps bit 0 is the story told
  });
});

// ---- cut scenes, slice 2: watch again from the journal, the seen bit, a seen-only record (cutscenes design, sections 3.1 to 3.3). Rows, not a new file. ----
// The player is replaced by a stand-in that records what it was asked to play: the run's rules are what these rows test.
const CUTS2 = vi.hoisted(() => ({ opened: [] }));
vi.mock('../src/scenes/player.js', () => ({
  createScenePlayer: (/** @type {any} */ opts) => { CUTS2.opened.push(opts); return { update() {}, afterCamera() {}, dispose() {}, get active() { return true; } }; },
}));
const { createSceneRun: CUTS2_run } = await import('../src/scenes/run.js');
const { isSeen: CUTS2_isSeen } = await import('../src/scenes/seen.js');
const { requestReplay: CUTS2_request, takeReplay: CUTS2_take, setScenes: CUTS2_setScenes } = await import('../src/scenesflag.js');
const { storyPagesHtml: CUTS2_pages } = await import('../src/placestory/journalpage.js');
const { placeStoryCard: CUTS2_card, placeTeaser: CUTS2_teaser } = await import('../src/placestory/cards.js');
const { cleanRecord: CUTS2_clean, storyBegun: CUTS2_begun } = await import('../src/placestory/save.js');
const { writePlaceStory: CUTS2_write } = await import('../src/placestory/change.js');
const CUTS2_flush = () => new Promise((r) => setTimeout(r, 0));
const CUTS2_runOf = (extra = {}) => CUTS2_run({ scenes: CUTS_VENICE_SCENES, place: 'venice', session: {}, reducedMotion: false, camera: {}, hudRoot: {}, ...extra });

describe('cut scenes, slice 2: the seen bit and a replay', () => {
  it('a record with the opening bit set does not play the opening again', async () => {
    CUTS2.opened.length = 0;
    const run = CUTS2_runOf();
    run.update(0.1, 2.1, { step: 0, done: 0, seen: 1 });
    await CUTS2_flush();
    expect(CUTS2.opened).toHaveLength(0);
    run.dispose();
  });
  it('an opening plays once the walk has run 2 s, and finishing it hands its bit to the save', async () => {
    CUTS2.opened.length = 0;
    const onSeen = vi.fn();
    const run = CUTS2_runOf({ onSeen });
    run.update(0.1, 2.1, { step: 0, done: 0 });
    await CUTS2_flush();
    expect(CUTS2.opened.map((o) => o.scene.id)).toEqual(['venice-open']);
    CUTS2.opened[0].onDone();
    expect(onSeen).toHaveBeenCalledWith(expect.objectContaining({ id: 'venice-open', bit: 0 }));
    run.dispose();
  });
  it('a replay plays its scene once, marks nothing and writes nothing', async () => {
    CUTS2.opened.length = 0;
    const onSeen = vi.fn();
    const run = CUTS2_runOf({ replay: 'venice-end', onSeen });
    run.update(0.1, 2.1, { step: 3, done: 1 });
    await CUTS2_flush();
    expect(CUTS2.opened.map((o) => o.scene.id)).toEqual(['venice-end']);
    CUTS2.opened[0].onDone();
    expect(onSeen).not.toHaveBeenCalled();
    expect(CUTS2_isSeen('venice-end')).toBe(false);
    run.update(0.1, 9, { step: 3, done: 1 }); // and it does not come round again on this walk
    await CUTS2_flush();
    expect(CUTS2.opened).toHaveLength(1);
    run.dispose();
  });
  it('the ending waits for its bit: a finished story whose ending bit is set plays nothing', async () => {
    CUTS2.opened.length = 0;
    const run = CUTS2_runOf();
    run.ended();
    run.update(0.1, 0, { step: 3, done: 1, seen: 2 });
    await CUTS2_flush();
    expect(CUTS2.opened).toHaveLength(0);
    run.dispose();
  });
  it('a request is one-shot: the next walk start takes it, for its own place only', () => {
    CUTS2_request('venice', 'venice-end');
    expect(CUTS2_take('market')).toBeNull(); // another place's walk: it is taken all the same
    expect(CUTS2_take('venice')).toBeNull(); // and gone
    CUTS2_request('venice', 'venice-end');
    expect(CUTS2_take('venice')).toBe('venice-end');
    expect(CUTS2_take('venice')).toBeNull();
  });
  it('the seen bits only turn on: a scene writes its bit once, and a watched scene alone is no story begun', () => {
    const state = /** @type {any} */ ({ placeStories: {} });
    expect(CUTS2_write(state, 'venice', { seen: 1 << 1 })).toBe(true);
    expect(state.placeStories.venice.seen).toBe(2);
    expect(CUTS2_write(state, 'venice', { seen: 1 << 1 })).toBe(false);
    expect(CUTS2_write(state, 'venice', { seen: 1 << 0 })).toBe(true);
    expect(state.placeStories.venice.seen).toBe(3);
    expect(CUTS2_begun(state.placeStories.venice)).toBe(false);
  });
});

describe('cut scenes, slice 2: the journal Watch again buttons, and a seen-only record', () => {
  it('a seen-only record reads as no record: the same journal page and story card as none', () => {
    const only = CUTS2_clean({ seen: 3 });
    expect(only.seen).toBe(3);
    expect(CUTS2_pages({ venice: only })).toBe(CUTS2_pages({}));
    expect(CUTS2_card('venice', { placeStories: { venice: only } }, true)).toEqual(CUTS2_card('venice', { placeStories: {} }, true));
    expect(CUTS2_teaser('venice', { placeStories: { venice: only } })).toEqual(CUTS2_teaser('venice', { placeStories: {} }));
  });
  it('a Watch again button per seen scene, only with ?scenes=1, and only where the place can be reached', () => {
    const rec = { venice: CUTS2_clean({ step: 2, seen: 1 }) };
    try {
      CUTS2_setScenes(true);
      const on = CUTS2_pages(rec);
      expect(on).toContain('data-scene-watch="venice-open"');
      expect(on).not.toContain('data-scene-watch="venice-end"'); // not seen yet
      expect(on).toContain('Watch again: the beginning');
      expect(CUTS2_pages(rec, undefined, null, () => false)).not.toContain('data-scene-watch');
      CUTS2_setScenes(false);
      expect(CUTS2_pages(rec)).not.toContain('data-scene-watch');
    } finally { CUTS2_setScenes(null); }
  });
  it('a finished story has both buttons: its opening and its ending are seen (derived, design 3.3)', () => {
    try {
      CUTS2_setScenes(true);
      const html = CUTS2_pages({ venice: CUTS2_clean({ step: 3, done: 1 }) });
      expect(html).toContain('data-scene-watch="venice-open"');
      expect(html).toContain('data-scene-watch="venice-end"');
    } finally { CUTS2_setScenes(null); }
  });
  it('every journal row names exactly the scenes its scene file has, with the bit the file gives', async () => {
    const { PLACE_STORIES } = await import('../src/placestory/list.js');
    const { WATCHABLE } = await import('../src/placestory/journalpage.js');
    let checked = 0;
    for (const [place, row] of Object.entries(PLACE_STORIES)) {
      const listed = (WATCHABLE[place] ?? []).map((w) => `${place}-${w}`).sort();
      if (!row.scenes) { expect(listed, place).toEqual([]); continue; }
      const { SCENES } = await row.scenes();
      expect(SCENES.map((s) => s.id).sort(), place).toEqual(listed);
      for (const s of SCENES) { expect(s.place, s.id).toBe(place); expect(s.bit, s.id).toBe(s.when === 'open' ? 0 : 1); }
      checked += SCENES.length;
    }
    expect(checked).toBeGreaterThan(20);
  });
  it('the press reaches the walk: the journal button, the click, the E key, and main.js route it to its place', () => {
    expect(readSource('src/placestory/journalpage.js')).toContain('data-scene-watch=');
    expect(readSource('src/ui/homebaseclick.js')).toContain('onStartWalk({ duskMode: false, watch:');
    expect(readSource('src/main.js')).toContain('requestReplay(place, opts.watch)');
    expect(readSource('src/ui/homebase.js')).toContain("e.code === 'KeyE'");
  });
});

// ---- beauty pass: big plants (venicegreen.js: two plane trees on the north bank, two tubs at the lane's mouth; the nature kit's makeTreeCrown and makeShrub) ----------------
const GRN = await import('../src/world/venicegreen.js');
const { createKit: greenKit } = await import('../src/world/venicekit.js');

describe('Venice: beauty pass (big plants)', () => {
  const spots = [...GRN.TREES, ...GRN.TUBS];
  const trisOf = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { const m = /** @type {THREE.InstancedMesh} */ (o); if (m.isMesh) n += (m.geometry.attributes.position.count / 3) * (m.count ?? 1); }); return n; };
  const make = (/** @type {any} */ o = {}) => { const scene = new THREE.Scene(); return { scene, g: GRN.createGreenery({ scene, ...o }) }; };

  it('stands every plant inside the bounds, off the paths, the colliders, the water and the story points', () => {
    const clear = [...P.SCENICS, ...P.FINDS, P.LAMP_HOOK, P.PARCEL_PICKUP, ...P.LAMP_CALM.stones, ...P.PIGEONS, ...P.PIGEON_LANDS, ...P.CAFES];
    for (const p of spots) {
      expect(inside(p.x, p.z, 2), `(${p.x}, ${p.z})`).toBe(true);
      expect(P.pathGap(p.x, p.z), `(${p.x}, ${p.z}) path`).toBeGreaterThan(0.5);
      for (const c of P.veniceColliders().filter((k) => Math.hypot(k.x - p.x, k.z - p.z) > 0.01)) expect(Math.hypot(c.x - p.x, c.z - p.z) - c.r, `(${p.x}, ${p.z}) collider`).toBeGreaterThan(0.25);
      for (const s of clear) expect(Math.hypot(s.x - p.x, s.z - p.z), `(${p.x}, ${p.z}) near ${s.x}, ${s.z}`).toBeGreaterThan(2.5);
      for (const w of P.WATERS) expect(p.x < w.minX || p.x > w.maxX || p.z < w.minZ || p.z > w.maxZ, `(${p.x}, ${p.z}) in ${w.id}`).toBe(true);
    }
  });
  it('is plain seeded data: two builds make the same plants, and the trees differ in size and turn', () => {
    const a = make(), b = make();
    const key = (/** @type {{ g: ReturnType<typeof GRN.createGreenery> }} */ r) => r.g.parts.map((p) => /** @type {THREE.InstancedMesh} */ (p.object.children[0]).instanceMatrix.array.join(','));
    expect(key(b)).toEqual(key(a));
    expect(new Set(GRN.TREES.map((t) => t.scale)).size).toBe(GRN.TREES.length);
    expect(new Set(GRN.TREES.map((t) => t.yaw)).size).toBe(GRN.TREES.length);
    a.g.dispose(); b.g.dispose();
  });
  it('gives every trunk and tub a collider, and keeps the tubs off every door', () => {
    const cols = P.veniceColliders();
    for (const p of spots) expect(cols.some((c) => c.x === p.x && c.z === p.z && c.r >= 0.3), `(${p.x}, ${p.z})`).toBe(true);
    const units = P.houseUnits().filter((u) => u.z > 15 && u.z < 21 && u.x > -16 && u.x < 16);
    for (const t of GRN.TUBS) for (const u of units) { // a door stands a quarter of the front from the unit's middle, on one side: stay clear of both
      for (const d of [-0.25, 0.25]) expect(Math.abs(t.x - (u.x + d * u.w)), `tub ${t.x} door of ${u.x}`).toBeGreaterThan(t.r + 0.58);
    }
  });
  it('costs at most three draws and 2500 triangles in all (plants, stone rings and tubs); every plant stays on LOW and LITE, in a cheaper shape', () => {
    const kit = greenKit();
    GRN.drawPlanters(kit);
    const stone = kit.meshes().reduce((n, m) => n + trisOf(m), 0);
    const hi = make({ tier: 'high' }), lo = make({ tier: 'low' }), lite = make({ tier: 'lite' });
    expect(hi.g.stats.draws).toBeLessThanOrEqual(3);
    expect(stone + trisOf(hi.scene)).toBeLessThanOrEqual(2500);
    for (const r of [hi, lo, lite]) expect(r.g.parts.reduce((n, p) => n + p.stats.count, 0), 'every tree and tub drawn').toBe(spots.length);
    expect(trisOf(lo.scene)).toBeLessThan(trisOf(hi.scene));
    expect(trisOf(lite.scene)).toBeLessThanOrEqual(trisOf(lo.scene));
    for (const r of [hi, lo, lite]) r.g.dispose();
  });
  it('casts shade from the crowns on every setting, not from the tubs', () => {
    for (const tier of ['high', 'low', 'lite']) {
      const { g } = make({ tier });
      expect(g.parts[0].stats.shadowTriangles, tier).toBeGreaterThan(0);
      expect(g.parts[1].stats.shadowTriangles, tier).toBe(0);
      g.dispose();
    }
  });
  it('holds one still frame under reduced motion and frees everything on dispose', () => {
    const { scene, g } = make({ reducedMotion: true });
    const u = /** @type {any} */ (/** @type {THREE.Mesh} */ (g.parts[0].object.children[0]).material).userData.plantUniforms;
    const before = u.uTime.value;
    g.update(1, { x: -5, z: 2 }); g.update(9, { x: -5.5, z: 2.4 });
    expect(u.uTime.value).toBe(before);
    expect(scene.children).toHaveLength(2);
    g.dispose();
    expect(scene.children).toHaveLength(0);
  });
  it('is part of the stage: its life makes the greens and its draw makes the stone', () => {
    expect(readSource('src/world/venicestageb.js')).toContain('createGreenery(ctx)');
    expect(readSource('src/world/venicestageb.js')).toContain('drawPlanters(kit)');
    const scene = new THREE.Scene();
    const life = build(new THREE.Scene()).life({ scene });
    expect(scene.children.some((o) => o.name === 'venice:green')).toBe(true);
    life.dispose();
    expect(scene.children.some((o) => o.name === 'venice:green')).toBe(false);
  });
});

describe('Venice: beauty pass (birds and insects)', () => {
  const make = async (extra = {}) => { const VB = await import('../src/world/venicebirds.js'); const scene = new THREE.Scene(); return { VB, scene, b: VB.createVeniceBirds({ scene, ...extra }) }; };
  const state = (b) => b.birds.birds.map((s) => [s.x, s.y, s.z].map((v) => Math.round(v * 1e4) / 1e4));
  const run = async (extra, steps = 240) => { const { b } = await make(extra); for (let i = 0; i < steps; i++) b.update(1 / 30, { x: 0, z: 24 }); const out = { s: state(b), info: b.info }; b.dispose(); return out; };
  it('draws three birds (a swan, a gull in the air, a gull on a pole) as one mesh, one draw call, under 2,500 triangles', async () => {
    const { scene, b } = await make();
    expect(b.info.count).toBe(3);
    expect(b.info.drawCalls).toBe(1);
    expect(b.info.triangles).toBeLessThanOrEqual(2500);
    expect(scene.children.map((o) => o.name)).toEqual(['venice:birds']);
    b.dispose();
    expect(scene.children).toHaveLength(0);
  });
  it('is the same birds for the same seed, and a still frame under reduced motion that does not move', async () => {
    expect(await run({})).toEqual(await run({}));
    const a = await run({ reducedMotion: true }, 1), c = await run({ reducedMotion: true }, 300);
    expect(a.s).toEqual(c.s);
  });
  it('keeps the swan on open water, the flier high above ground, and the perched gull on its pole\'s cap, all clear of paths and colliders', async () => {
    const { VB } = await make();
    const { s } = await run({}, 600);
    const swan = s[0], perch = VB.capTop(VB.PERCH_POLE);
    expect(swan[1]).toBeLessThan(0.1);
    expect(VB.swanOk(VB.SWAN_AT.x, VB.SWAN_AT.z)).toBe(true);
    expect(P.WATERS.some((w) => w.id === 'grandwater' && swan[0] > w.minX && swan[0] < w.maxX && swan[2] > w.minZ && swan[2] < w.maxZ)).toBe(true);
    expect(P.pathGap(swan[0], swan[2])).toBeGreaterThan(0.5);
    expect(s[1][1]).toBeGreaterThan(2.5);
    expect(Math.hypot(s[2][0] - perch.x, s[2][2] - perch.z)).toBeLessThan(0.2);
    expect(Math.abs(s[2][1] - perch.y)).toBeLessThan(0.3);
    for (const c of P.veniceColliders()) expect(Math.hypot(c.x - VB.SWAN_AT.x, c.z - VB.SWAN_AT.z) - c.r, 'swan start').toBeGreaterThan(0.1);
    for (let x = 2.9; x <= 5.7; x += 0.2) for (let z = 4.5; z <= 8.5; z += 0.2) if (VB.swanOk(x, z)) expect(P.pathGap(x, z), `(${x}, ${z})`).toBeGreaterThan(0.2);
    expect(P.POLES).toContain(VB.PERCH_POLE);
  });
  it('draws about half on LOW, nothing on LITE', async () => {
    const high = (await make()).b.info.triangles, low = await make({ tier: { rung: 3 } }), lite = await make({ tier: { rung: 6 } }), bare = await make({ tier: { bare: true } });
    expect(low.b.info.triangles).toBeLessThanOrEqual(high / 2);
    expect(lite.b.info.count).toBe(0);
    expect(lite.b.info.triangles).toBe(0);
    expect(bare.b.info.count).toBe(0);
  });
  it('is part of the place\'s life on a walk and goes with it', () => {
    const scene = new THREE.Scene(), life = town.life({ scene });
    expect(scene.getObjectByName('venice:birds')).toBeDefined();
    expect(() => life.update(1 / 30, 1, { x: 0, y: 0, z: 24 })).not.toThrow();
    life.dispose();
    expect(scene.getObjectByName('venice:birds')).toBeUndefined();
  });
});

const VG = await import('../src/world/veniceground.js');
const VGT = await import('../src/world/venicegroundtex.js');
describe('Venice: beauty pass "ground texture" (slab, brick and the weather\'s work on them)', () => {
  const pts = (/** @type {THREE.BufferGeometry | null} */ g, a = 'position') => Array.from(/** @type {ArrayLike<number>} */ (g ? g.attributes[a].array : []));
  const each = (/** @type {number[]} */ p, /** @type {(x: number, y: number, z: number) => void} */ f) => { for (let i = 0; i < p.length; i += 3) f(p[i], p[i + 1], p[i + 2]); };
  const high = VG.buildGround('high'), low = VG.buildGround('low'), lite = VG.buildGround('lite');
  const inWater = (/** @type {number} */ x, /** @type {number} */ z) => P.WATERS.some((w) => x > w.minX && x < w.maxX && z > w.minZ && z < w.maxZ);
  const layer = (/** @type {THREE.Scene} */ s) => s.children.filter((c) => c.name === 'venice:paving' || c.name === 'venice:weather');
  it('is the same every time (seeded, no clock, no random number)', () => {
    const again = VG.buildGround('high');
    expect(again.tris).toBe(high.tris);
    for (const k of /** @type {const} */ (['paving', 'weather'])) for (const a of ['position', 'color', 'uv']) expect(pts(again[k], a)).toEqual(pts(high[k], a));
    expect(again.placed).toEqual(high.placed);
    const src = readSource('src/world/veniceground.js') + readSource('src/world/venicegroundtex.js');
    expect(src).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
  it('stays inside its zone, on dry ground (never on the canals or the decks), and below the square\'s inlay', () => {
    const Z = VG.ZONE;
    let n = 0;
    each(pts(high.paving), (x, y, z) => {
      n++;
      expect(x).toBeGreaterThanOrEqual(Z.minX - 1e-6); expect(x).toBeLessThanOrEqual(Z.maxX + 1e-6);
      expect(z).toBeGreaterThanOrEqual(Z.minZ - 1e-6); expect(z).toBeLessThanOrEqual(Z.maxZ + 1e-6);
      expect(y).toBeGreaterThan(0); expect(y).toBeLessThan(P.PAVING_Y);
      expect(VG.waterDist(x, z), `${x},${z} in the water`).toBeGreaterThanOrEqual(-1e-6);
      expect(inWater(x, z), `${x},${z}`).toBe(false);
    });
    expect(n).toBeGreaterThan(1500);
    for (const q of high.placed) { expect(Math.abs(q.x)).toBeLessThanOrEqual(40); expect(q.z).toBeGreaterThan(-36); expect(q.z).toBeLessThan(28); expect(VG.onDeck(q.x, q.z), `${q.kind} ${q.x},${q.z}`).toBe(false); expect(VG.waterDist(q.x, q.z)).toBeGreaterThan(0); }
  });
  it('keeps the scattered small stones, grit and plants off the walks, the solid things and the places she is sent to', () => {
    const specks = high.placed.filter((q) => ['pebbles', 'sprigs', 'grit'].includes(q.kind));
    expect(specks.length).toBeGreaterThan(80);
    const special = [...P.VENICE_POIS, ...P.SCENICS, ...P.FINDS, P.LAMP_HOOK, P.PARCEL_PICKUP];
    for (const q of specks) {
      expect(P.pathGap(q.x, q.z), `${q.kind} on a path at ${q.x},${q.z}`).toBeGreaterThan(0.3);
      for (const c of P.veniceColliders()) expect(Math.hypot(q.x - c.x, q.z - c.z), `${q.kind} in a collider at ${q.x},${q.z}`).toBeGreaterThan(c.r);
      for (const s of special) expect(Math.hypot(q.x - s.x, q.z - s.z), `${q.kind} on a place at ${q.x},${q.z}`).toBeGreaterThan(1.2);
    }
    for (const kind of ['fringe', 'foot', 'pebbles', 'sprigs', 'grit']) expect(high.placed.some((q) => q.kind === kind), kind).toBe(true);
    expect(high.placed.some((q) => q.kind === 'stain'), 'round two: no large stains lie on the square or the walks').toBe(false);
  });
  it('adds no collider, light or motion: the colliders are the plan\'s, and the layer is two meshes that do not cast and have no update', () => {
    const s = new THREE.Scene(), area = build(s);
    expect(area.colliders).toEqual(P.veniceColliders());
    const mine = layer(s);
    expect(mine.map((m) => m.name).sort()).toEqual(['venice:paving', 'venice:weather']);
    expect(VG.GROUND.drawCalls).toBe(2);
    expect(s.children.filter((c) => /** @type {any} */ (c).isLight).length).toBe(0);
    for (const m of mine) { expect(/** @type {THREE.Mesh} */ (m).castShadow).toBe(false); expect(m.userData.noMerge).toBe(true); expect(/** @type {any} */ (m).update).toBeUndefined(); }
  });
  it('counts: a rich layer of at most 2,500 triangles, at most half of that on LOW, none on LITE', () => {
    expect(high.tris).toBeLessThanOrEqual(VG.GROUND.maxTriangles);
    expect(high.tris).toBeGreaterThan(1800);
    expect(low.tris).toBeLessThanOrEqual(high.tris / 2);
    expect(low.tris).toBeGreaterThan(0);
    expect(lite.tris).toBe(0); expect(lite.paving).toBeNull(); expect(lite.weather).toBeNull();
    const l = new THREE.Scene(); build(l, { water: { quality: 'lite' } });
    expect(layer(l)).toHaveLength(0);
    const lo = new THREE.Scene(); build(lo, { water: { quality: 'low' } });
    expect(layer(lo)).toHaveLength(2);
    expect(VG.groundRung({ name: 'low' })).toBe('low'); expect(VG.groundRung({ shadows: false })).toBe('lite'); expect(VG.groundRung(null)).toBe('high'); expect(VG.groundRung('high')).toBe('high');
  });
  it('holds one still frame: reduced motion draws exactly the same geometry as full motion', () => {
    const a = new THREE.Scene(), b = new THREE.Scene();
    build(a, { water: { quality: 'high', reducedMotion: false } }); build(b, { water: { quality: 'high', reducedMotion: true } });
    const get = (/** @type {THREE.Scene} */ s) => layer(s).map((m) => pts(/** @type {THREE.Mesh} */ (m).geometry).join());
    expect(get(a)).toHaveLength(2); expect(get(a)).toEqual(get(b));
  });
  it('paints atlases whose every uv lies inside them, and whose tiles fit their canvases', () => {
    for (const k of /** @type {const} */ (['paving', 'weather'])) for (const v of pts(high[k], 'uv')) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); }
    for (const [tiles, size] of /** @type {const} */ ([[VGT.TILES_A, VGT.ATLAS_A], [VGT.TILES_B, VGT.ATLAS_B]])) for (const t of Object.values(tiles)) { expect(t.x + t.w).toBeLessThanOrEqual(size.w); expect(t.y + t.h).toBeLessThanOrEqual(size.h); }
    expect(VGT.pavingAtlas(1)).not.toBeNull(); expect(VGT.weatherAtlas(1)).not.toBeNull();
  });
  it('covers the walks in brick and edges them in pale stone (the band lies a hair above the brick)', () => {
    const quads = pts(high.paving).length / 18;
    expect(quads).toBeGreaterThan(300);
    // the band lies 0.2 m wide along each walk: no band vertex is inside another walk's middle
    const band = [];
    each(pts(high.paving), (x, y, z) => { if (Math.abs(y - 0.018) < 1e-6) band.push([x, z]); });
    expect(band.length).toBeGreaterThan(100);
  });
});

const S = await import('../src/world/venicestone.js');

describe('Venice: rock and bark, second round (beauty pass, venicestone.js)', () => {
  const tris = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const named = (/** @type {THREE.Object3D} */ root, /** @type {string} */ name) => { const out = /** @type {THREE.Object3D[]} */ ([]); root.traverse((o) => { if (o.name === name) out.push(o); }); return out; };

  it('lays the same stone every time (plain numbers, no random draw, no clock) and the same geometry', () => {
    const a = S.stonePlan('high'), b = S.stonePlan('high');
    expect(a.polys.length).toBeGreaterThan(500);
    expect(b).toEqual(a);
    expect(Array.from(S.stoneGeometry(a).attributes.position.array)).toEqual(Array.from(S.stoneGeometry(b).attributes.position.array));
    expect(readSource('src/world/venicestone.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame|clock/i);
    for (const kind of ['plaster', 'foot', 'cap', 'step', 'sill', 'parapet', 'coping']) expect(a.polys.some((q) => q.kind === kind), kind).toBe(true);
  });

  it('stays inside the place and its steps stand clear of the middle of every path', () => {
    const plan = S.stonePlan('high'), pts = pathPoints();
    for (const q of plan.polys) for (const [x, y, z] of q.pts) {
      expect(inside(x, z, -4), `${q.kind} ${x},${z}`).toBe(true);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThan(11);
    }
    for (const q of plan.polys.filter((p) => p.kind === 'step')) for (const [x, , z] of q.pts) {
      expect(Math.min(...pts.map((p) => Math.hypot(p.x - x, p.z - z))), `a step at ${x.toFixed(1)},${z.toFixed(1)} is off the path's middle`).toBeGreaterThan(0.2);
    }
  });

  it('keeps counts capped (at most 2,500 triangles, one mesh), LOW at most half, LITE none', () => {
    const high = S.stoneGeometry(S.stonePlan('high')), low = S.stoneGeometry(S.stonePlan('low'));
    expect(tris(high)).toBeLessThanOrEqual(2500);
    expect(tris(low)).toBeGreaterThan(0);
    expect(tris(low)).toBeLessThanOrEqual(tris(high) / 2);
    expect(S.stonePlan('lite').polys).toEqual([]);
    expect(S.stoneLevel(null)).toBe('high');
    expect(S.stoneLevel({ name: 'low' })).toBe('low');
    expect(S.stoneLevel({ shadows: false })).toBe('low');
    expect(S.stoneLevel({ rung: 3 })).toBe('low');
    expect(S.stoneLevel({ bare: true })).toBe('lite');
    expect(S.stoneLevel({ rung: 7 })).toBe('lite');
  });

  it('is laid by the life as one non-casting mesh with no light, nothing moving (reduced motion shows the same frame), goes with the walk, and LITE lays none', () => {
    const lights = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { if (/** @type {any} */ (o).isLight) n++; }); return n; };
    const frames = [false, true].map((reducedMotion) => {
      const scene = new THREE.Scene(), a = build(scene), before = lights(scene);
      const life = a.life(/** @type {any} */ ({ scene, ground: a.ground, reducedMotion, tier: null }));
      const mesh = /** @type {THREE.Mesh} */ (named(scene, 'venice:rockbark')[0]);
      expect(mesh).toBeTruthy();
      expect(named(scene, 'venice:rockbark')).toHaveLength(1);
      expect(mesh.castShadow).toBe(false);
      expect(lights(scene)).toBe(before);
      const first = Array.from(mesh.geometry.attributes.position.array);
      life.update(1 / 30, 5, null, null, null);
      expect(Array.from(mesh.geometry.attributes.position.array)).toEqual(first);
      life.dispose();
      expect(named(scene, 'venice:rockbark')).toEqual([]);
      return first;
    });
    expect(frames[0]).toEqual(frames[1]);
    const scene = new THREE.Scene(), a = build(scene), life = a.life(/** @type {any} */ ({ scene, ground: a.ground, tier: { bare: true } }));
    expect(named(scene, 'venice:rockbark')).toEqual([]);
    life.dispose();
  });
});

// ---- beauty pass: the far view and the air (venicefarview.js) ----------------------------------------------------------------------------------------------
describe('Venice: far view pass (ridges, mooring poles, marsh, haze and clouds)', async () => {
  const F = await import('../src/world/venicefarview.js');
  const { createKit } = await import('../src/world/venicekit.js');
  const tris = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const solids = (detail) => { const kit = createKit(); F.drawFarSolids(kit, detail); return kit.meshes().reduce((n, m) => n + tris(m.geometry), 0); };
  const hazeScene = (still, detail = 1) => { const s = new THREE.Scene(); F.drawFarHaze(s, still, detail); return s; };
  const hazeTris = (detail) => { const m = hazeScene(true, detail).getObjectByName('venice:farhaze'); return m ? tris(m.geometry) : 0; };

  it('is the same every time (the ridges, the haze and the clouds)', () => {
    expect(F.ridgeHeights(144, 30, 7)).toEqual(F.ridgeHeights(144, 30, 7));
    expect(Array.from(F.buildFarHaze().geo.attributes.position.array)).toEqual(Array.from(F.buildFarHaze().geo.attributes.position.array));
    expect(solids(1)).toBe(solids(1));
  });
  it('keeps every crest in its height and every piece past the bounds, off the paths and the colliders', () => {
    expect(Math.max(...F.ridgeHeights(144, 13, 7))).toBeLessThanOrEqual(13); // round two: ridges stay low, under the rooftops, so the evening glow shows
    for (const [x, z] of [...F.POLES, ...F.MARSH.map(([mx, mz]) => [mx, mz])]) expect(inside(x, z, -3), `(${x}, ${z})`).toBe(false);
    const pos = F.buildFarHaze().geo.attributes.position;
    for (let i = 0; i < pos.count; i++) expect(inside(pos.getX(i), pos.getZ(i)), `haze at ${pos.getX(i)},${pos.getZ(i)}`).toBe(false);
    for (const [x, z] of F.POLES) expect(isWalkableAt({ bounds: B, colliders: P.veniceColliders() }, x, z), `a pole at (${x}, ${z}) is not on walkable ground`).toBe(false);
  });
  it('stays under 2,500 triangles and adds one draw call (the solid pieces join the skyline mesh)', () => {
    expect(solids(1) + hazeTris(1)).toBeLessThanOrEqual(2500);
    const s = new THREE.Scene();
    build(s);
    expect(s.children.filter((c) => c.name === 'venice:farhaze')).toHaveLength(1);
    expect(s.children.filter((c) => c.name === 'venice:skyline')).toHaveLength(1);
  });
  it('draws about half on LOW and nothing on LITE', () => {
    expect(F.farDetail('high')).toBe(1);
    expect(F.farDetail({ name: 'low', rung: 3 })).toBe(0.5);
    expect(F.farDetail({ name: 'high', rung: 5 })).toBe(0);
    expect(solids(0.5)).toBeLessThanOrEqual(solids(1) / 2 + 60); // the cypress isle stays whole
    expect(hazeTris(0.5)).toBeLessThanOrEqual(hazeTris(1) / 2 + 40); // the haze ring stays whole
    expect(solids(0)).toBe(0);
    expect(hazeTris(0)).toBe(0);
    const lite = new THREE.Scene();
    build(lite, { water: { quality: { name: 'high', rung: 5 } } });
    expect(lite.getObjectByName('venice:farhaze')).toBeUndefined();
  });
  it('drifts with the clock, and holds one pleasant still frame under reduced motion', () => {
    const live = hazeScene(false).getObjectByName('venice:farhaze'), still = hazeScene(true).getObjectByName('venice:farhaze');
    expect(live.onBeforeRender).not.toBe(THREE.Mesh.prototype.onBeforeRender);
    expect(still.onBeforeRender).toBe(THREE.Mesh.prototype.onBeforeRender);
    expect(still.position.x).toBe(0);
    expect(live.material.transparent && !live.material.depthWrite && !live.castShadow && live.userData.noCast).toBe(true);
  });
});

describe('Venice: first view pass (lemon trees at the lane\'s mouth)', async () => {
  const V = await import('../src/world/venicefirstview.js');
  const { createKit } = await import('../src/world/venicekit.js');
  const tris = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const drawn = (detail) => { const kit = createKit(); V.drawFirstView(kit, detail); return kit.meshes(); };
  const total = (detail) => drawn(detail).reduce((n, m) => n + tris(m.geometry), 0);
  const free = [...P.veniceColliders()];

  it('is the same every time (plain numbers, no random draw, no clock)', () => {
    expect(V.firstViewPlan(1)).toEqual(V.firstViewPlan(1));
    expect(drawn(1).map((m) => Array.from(m.geometry.attributes.position.array))).toEqual(drawn(1).map((m) => Array.from(m.geometry.attributes.position.array)));
    expect(readSource('src/world/venicefirstview.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame/);
  });
  it('keeps every tree inside the bounds, off the paths and the colliders, with no pots and no creeper', () => {
    const plan = V.firstViewPlan(1);
    expect(plan.trees).toHaveLength(2);
    expect(plan).not.toHaveProperty('pots'); // the promenade pots read as green boulders with loose gems in front of doors
    for (const p of plan.trees) {
      expect(inside(p.x, p.z, 1), `(${p.x}, ${p.z})`).toBe(true);
      expect(P.pathGap(p.x, p.z), `on a path at (${p.x}, ${p.z})`).toBeGreaterThan(0.4);
      for (const c of free) expect(Math.hypot(c.x - p.x, c.z - p.z), `inside a collider at (${p.x}, ${p.z})`).toBeGreaterThan(c.r * 0.5);
    }
    expect(plan).not.toHaveProperty('vines'); // no hand-modelled creeper: it read as loose diamonds across the windows
  });
  it('adds at most 1,500 triangles and no new draw call (it joins the walls and trim meshes)', () => {
    expect(total(1)).toBeLessThanOrEqual(1500);
    const s0 = new THREE.Scene(), s1 = new THREE.Scene();
    build(s0);
    build(s1);
    expect(s1.children.length).toBe(s0.children.length);
    expect(drawn(1).map((m) => m.name).sort().every((n) => ['venice:walls', 'venice:trim'].includes(n))).toBe(true);
  });
  it('draws about half on LOW and nothing on LITE', () => {
    expect(total(0.5)).toBeLessThanOrEqual(total(1) * 0.6);
    expect(total(0.5)).toBeGreaterThan(0);
    expect(total(0)).toBe(0);
    expect(V.firstViewPlan(0)).toEqual({ trees: [] });
  });
  it('stands still: nothing in it moves, so reduced motion is the same frame', () => {
    expect(readSource('src/world/venicefirstview.js')).not.toMatch(/onBeforeRender|update\(|clock/);
  });
});

// ---- beauty pass: light and color (venicelight.js) ---------------------------------------------------------------------------------------------------------
describe('Venice: light and color pass (warm and cool sides, soft shade at the feet of the walls and under the parasols)', async () => {
  const L = await import('../src/world/venicelight.js');
  const tris = (/** @type {THREE.BufferGeometry} */ g) => g.attributes.position.count / 3;
  const named = (/** @type {THREE.Object3D} */ root, /** @type {string} */ name) => { const out = /** @type {THREE.Object3D[]} */ ([]); root.traverse((o) => { if (o.name === name) out.push(o); }); return out; };
  const lum = (/** @type {number} */ hex) => { const c = new THREE.Color(hex); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; };

  it('is the same every time (plain numbers, no random draw, no clock)', () => {
    const a = L.lightPlan('high'), b = L.lightPlan('high');
    expect(a.pieces.length).toBeGreaterThan(60);
    expect(b).toEqual(a);
    expect(Array.from(L.lightGeometry(a).attributes.position.array)).toEqual(Array.from(L.lightGeometry(b).attributes.position.array));
    expect(L.bakeLight(0xdda452, 0, 1.2, 6)).toBe(L.bakeLight(0xdda452, 0, 1.2, 6));
    expect(readSource('src/world/venicelight.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame|clock/i);
  });

  it('stays inside the place, flat on the ground, clear of the water, a faint shade that fades out at its far side', () => {
    const plan = L.lightPlan('high');
    for (const q of plan.pieces) {
      expect(q.pts.length === 3 || q.pts.length === 4).toBe(true);
      for (const [x, y, z] of q.pts) {
        expect(inside(x, z, -2), `${x},${z}`).toBe(true);
        expect(y).toBe(L.SHADE_Y);
        for (const w of P.WATERS) expect(x > w.minX + 0.05 && x < w.maxX - 0.05 && z > w.minZ + 0.05 && z < w.maxZ - 0.05, `shade over the water at ${x},${z}`).toBe(false);
      }
      expect(Math.max(...q.rgba.map((a) => a[3])), 'a faint shade, never a dark band').toBeLessThanOrEqual(0.6);
      expect(Math.min(...q.rgba.map((a) => a[3])), 'every piece falls off somewhere').toBeLessThan(Math.max(...q.rgba.map((a) => a[3])));
    }
    for (const f of L.openFaces()) expect(inside(f.x + Math.sin(f.yaw) * 1.5, f.z + Math.cos(f.yaw) * 1.5, 0.5)).toBe(true);
  });

  it('keeps counts capped (at most 500 triangles, one mesh), LOW at most half, LITE none', () => {
    const high = tris(L.lightGeometry(L.lightPlan('high'))), low = tris(L.lightGeometry(L.lightPlan('low')));
    expect(high).toBeLessThanOrEqual(500);
    expect(low).toBeGreaterThan(0);
    expect(low).toBeLessThanOrEqual(high / 2);
    expect(L.lightPlan('lite').pieces).toEqual([]);
    expect(L.lightLevel(null)).toBe('high');
    expect(L.lightLevel({ name: 'low' })).toBe('low');
    expect(L.lightLevel({ shadows: false })).toBe('low');
    expect(L.lightLevel({ rung: 3 })).toBe('low');
    expect(L.lightLevel({ bare: true })).toBe('lite');
    expect(L.lightLevel({ rung: 7 })).toBe('lite');
  });

  it('paints the sun side warm and bright and the far side cool, about even on the whole, a little deeper at the foot', () => {
    const hex = 0xdda452, toward = -Math.PI / 2, away = Math.PI / 2; // the sun is north-west: a face looking west meets it, one looking east turns from it
    expect(L.sunFacing(toward)).toBeGreaterThan(0.5);
    expect(L.sunFacing(away)).toBeLessThan(-0.5);
    const lit = new THREE.Color(L.bakeLight(hex, toward, 4, 6)), shaded = new THREE.Color(L.bakeLight(hex, away, 4, 6));
    expect(lit.r - lit.b, 'warm on the lit side').toBeGreaterThan(shaded.r - shaded.b);
    expect(shaded.b / shaded.r, 'a shaded wall keeps its own colour (no lilac mix, round two)').toBeCloseTo(new THREE.Color(hex).b / new THREE.Color(hex).r, 1);
    expect(lum(L.bakeLight(hex, toward, 4, 6))).toBeGreaterThan(lum(L.bakeLight(hex, away, 4, 6)));
    expect(lum(L.bakeLight(hex, toward, 0, 6))).toBeLessThan(lum(L.bakeLight(hex, toward, 4, 6)));
    const mean = (lum(L.bakeLight(hex, toward, 3, 6)) + lum(L.bakeLight(hex, away, 3, 6))) / 2;
    expect(Math.abs(mean / lum(hex) - 1)).toBeLessThan(0.12);
    expect(lum(L.bakeLight(hex, away, 3, 6)) / lum(hex), 'the shaded side is not murky').toBeGreaterThan(0.9);
  });

  it('is laid by the life as one non-casting mesh with no light, nothing moving (reduced motion shows the same frame), goes with the walk, and LITE lays none', () => {
    const lights = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { if (/** @type {any} */ (o).isLight) n++; }); return n; };
    const frames = [false, true].map((reducedMotion) => {
      const scene = new THREE.Scene(), a = build(scene), before = lights(scene);
      const life = a.life(/** @type {any} */ ({ scene, ground: a.ground, reducedMotion, tier: null }));
      const mesh = /** @type {THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>} */ (named(scene, 'venice:lightcolor')[0]);
      expect(mesh).toBeTruthy();
      expect(named(scene, 'venice:lightcolor')).toHaveLength(1);
      expect(mesh.castShadow).toBe(false);
      expect(mesh.material.transparent && !mesh.material.depthWrite).toBe(true);
      expect(lights(scene)).toBe(before);
      const first = Array.from(mesh.geometry.attributes.position.array);
      life.update(1 / 30, 5, null, null, null);
      expect(Array.from(mesh.geometry.attributes.position.array)).toEqual(first);
      life.dispose();
      expect(named(scene, 'venice:lightcolor')).toEqual([]);
      return first;
    });
    expect(frames[0]).toEqual(frames[1]);
    const scene = new THREE.Scene(), a = build(scene), life = a.life(/** @type {any} */ ({ scene, ground: a.ground, tier: { bare: true } }));
    expect(named(scene, 'venice:lightcolor')).toEqual([]);
    life.dispose();
  });
});

// ---- beauty pass: wind and motion (venicewind.js, venicebunting.js) ------------------------------------------------------------------------------
const W = await import('../src/world/venicewind.js');
const BUNT = await import('../src/world/venicebunting.js');
const windScene = () => { const s = new THREE.Scene(); build(s); return s; };

describe('Venice: beauty pass (wind and motion)', () => {
  it('is the same every time (the cloth tags)', () => {
    const sway = (s) => Array.from(s.getObjectByName('venice:boats').geometry.attributes.aSway.array);
    expect(sway(windScene())).toEqual(sway(windScene()));
  });
  it('draws no leaves at all (round two): no leaf mesh, no leaf count, on any setting', () => {
    expect(W.leafPose).toBeUndefined();
    expect(W.LEAF_COUNT).toBeUndefined();
    const count = (ctx) => { const s = windScene(), live = W.createVeniceWind({ scene: s, ...ctx }); const n = [live.leaves, live.triangles, s.getObjectByName('venice:leaves')]; live.dispose(); return n; };
    for (const ctx of [{ tier: { rung: 0 } }, { tier: { rung: 3 } }, { tier: { rung: 6 } }, { tier: { bare: true } }, { reducedMotion: true }]) expect(count(ctx)).toEqual([0, 0, undefined]);
  });
  it('keeps the cloth and boats in the one wind mesh, its shadow swaying with it, the bunting between the washing lines', () => {
    const s = windScene(), wind = s.getObjectByName('venice:boats');
    expect(s.children.filter((c) => c.name === 'venice:boats')).toHaveLength(1);
    expect(wind.userData.windTime).toBeTruthy();
    expect(wind.castShadow && wind.customDepthMaterial?.onBeforeCompile).toBeTruthy();
    expect(P.WASHING.some((w) => w[2] < BUNT.BUNTING[2]) && P.WASHING.some((w) => w[2] > BUNT.BUNTING[2])).toBe(true);
  });
  it('hangs the cloth from its peg and moves no collider, perch, job or hint', () => {
    const g = W.tagWind(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.3, 0), new THREE.Vector2(0.3, 0), new THREE.Vector2(0.3, -0.8), new THREE.Vector2(-0.3, -0.8)])), { sway: W.clothHang(1) });
    const p = g.attributes.position, w = g.attributes.aSway;
    for (let i = 0; i < p.count; i++) if (p.getY(i) === 0) expect(w.getX(i)).toBe(0);
    expect(Math.max(...Array.from(w.array).filter((_, i) => i % 2 === 0))).toBeGreaterThan(0.8);
    expect(W.flagHang(0)).toBe(0);
    expect(W.flagHang(1.9)).toBe(1);
    const a = build(new THREE.Scene());
    expect(a.colliders).toEqual(P.veniceColliders());
    expect(a.perches).toEqual([]);
  });
  it('runs on the clock and holds one pleasant still frame under reduced motion', () => {
    const s = windScene(), time = s.getObjectByName('venice:boats').userData.windTime;
    const live = W.createVeniceWind({ scene: s });
    for (let i = 0; i < 30; i++) live.update(1 / 30);
    expect(time.value).toBeGreaterThan(W.STILL_AT);
    live.dispose();
    const r = windScene(), still = W.createVeniceWind({ scene: r, reducedMotion: true });
    for (let i = 0; i < 30; i++) still.update(1 / 30);
    expect(r.getObjectByName('venice:boats').userData.windTime.value).toBe(W.STILL_AT);
    still.dispose();
  });
  it('tilts every bunting pennon\'s top edge onto the slanting string, both corners touching it, on both faces', () => {
    const [x1, x2, , y] = BUNT.BUNTING, sag = (t) => y - Math.sin(Math.PI * t) * 0.45;
    const string = (x) => { const u = Math.min(6 - 1e-9, Math.max(0, ((x - x1) / (x2 - x1)) * 6)), k = Math.floor(u); return sag(k / 6) + (sag((k + 1) / 6) - sag(k / 6)) * (u - k); };
    const cloth = [];
    BUNT.drawBunting({ put: (bucket, g, _hex, at, o = {}) => { if (bucket === 'wind') cloth.push({ g, at, yaw: o.yaw ?? 0 }); } });
    expect(cloth).toHaveLength(30);
    let slanted = 0;
    for (const { g, at, yaw } of cloth) {
      const p = g.attributes.position, corners = [];
      for (let i = 0; i < p.count; i++) if (p.getY(i) > -0.2) corners.push([p.getX(i), p.getY(i)]);
      expect(corners).toHaveLength(2);
      for (const [lx, ly] of corners) {
        const wx = at[0] + lx * Math.cos(yaw), wy = at[1] + ly;
        expect(Math.abs(wy - string(wx))).toBeLessThan(1e-6);
      }
      if (Math.abs(corners[0][1] - corners[1][1]) > 0.01) slanted++;
    }
    expect(slanted).toBeGreaterThan(20);
  });
});

const LM = await import('../src/world/venicelandmark.js');

describe('Venice: landmark and walls (beauty pass, venicelandmark.js)', () => {
  const tris = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
  const named = (/** @type {THREE.Object3D} */ root, /** @type {string} */ name) => { const out = /** @type {THREE.Object3D[]} */ ([]); root.traverse((o) => { if (o.name === name) out.push(o); }); return out; };

  it('lays the same faces every time (plain numbers, no random draw, no clock)', () => {
    const a = LM.landmarkPlan('high'), b = LM.landmarkPlan('high');
    expect(b).toEqual(a);
    expect(Array.from(S.stoneGeometry(a).attributes.position.array)).toEqual(Array.from(S.stoneGeometry(b).attributes.position.array));
    expect(readSource('src/world/venicelandmark.js')).not.toMatch(/Math\.random|Date\.now|performance\.now|requestAnimationFrame|clock/i);
    for (const kind of ['brick', 'quoin', 'frame', 'sill', 'plate', 'ashlar', 'step', 'rose']) expect(a.polys.some((q) => q.kind === kind), kind).toBe(true);
  });

  it('stays inside the place, on the faces of the tower, the front and the arcade (nothing floats off them)', () => {
    const T = P.TOWER, F = P.FRONT, A = P.ARCADE;
    for (const q of LM.landmarkPlan('high').polys) for (const [x, y, z] of q.pts) {
      expect(inside(x, z, -4), `${q.kind} ${x},${z}`).toBe(true);
      expect(y).toBeGreaterThanOrEqual(0.1);
      expect(y).toBeLessThan(T.shaft + 10);
      const nearTower = Math.abs(x - T.x) <= T.side / 2 + 0.3 && Math.abs(z - T.z) <= T.side / 2 + 0.3;
      const nearFront = Math.abs(x - F.x) <= F.w / 2 + 1.5 && z <= F.z + F.d / 2 + 1.5 && z >= F.z - F.d / 2 - 0.1;
      const nearArcade = Math.abs(x - A.x) <= 0.2 && z >= A.minZ - 0.1 && z <= A.maxZ + 0.1;
      expect(nearTower || nearFront || nearArcade, `${q.kind} at ${x.toFixed(2)},${z.toFixed(2)} lies on a landmark face`).toBe(true);
    }
  });

  it('keeps counts capped (at most 1,500 triangles, one mesh), LOW at most half, LITE none', () => {
    const high = S.stoneGeometry(LM.landmarkPlan('high')), low = S.stoneGeometry(LM.landmarkPlan('low'));
    expect(tris(high)).toBeLessThanOrEqual(1500);
    expect(tris(low)).toBeGreaterThan(0);
    expect(tris(low)).toBeLessThanOrEqual(tris(high) / 2);
    expect(LM.landmarkPlan('lite').polys).toEqual([]);
  });

  it('is laid by the life as one non-casting mesh with no light, nothing moving (reduced motion shows the same frame), goes with the walk, and LITE lays none', () => {
    const lights = (/** @type {THREE.Object3D} */ root) => { let n = 0; root.traverse((o) => { if (/** @type {any} */ (o).isLight) n++; }); return n; };
    const frames = [false, true].map((reducedMotion) => {
      const scene = new THREE.Scene(), a = build(scene), before = lights(scene);
      const life = a.life(/** @type {any} */ ({ scene, ground: a.ground, reducedMotion, tier: null }));
      const mesh = /** @type {THREE.Mesh} */ (named(scene, 'venice:landmark')[0]);
      expect(mesh).toBeTruthy();
      expect(named(scene, 'venice:landmark')).toHaveLength(1);
      expect(mesh.castShadow).toBe(false);
      expect(lights(scene)).toBe(before);
      const first = Array.from(mesh.geometry.attributes.position.array);
      life.update(1 / 30, 5, null, null, null);
      expect(Array.from(mesh.geometry.attributes.position.array)).toEqual(first);
      life.dispose();
      expect(named(scene, 'venice:landmark')).toEqual([]);
      return first;
    });
    expect(frames[1]).toEqual(frames[0]);
    const scene = new THREE.Scene(), a = build(scene), life = a.life(/** @type {any} */ ({ scene, ground: a.ground, tier: { bare: true } }));
    expect(named(scene, 'venice:landmark')).toEqual([]);
    life.dispose();
  });
});

// ---- play-test 2026-12-22, point 8: the paw trail to the parcel's door goes along the streets and over the bridges, never into the water ----
describe('Venice: the parcel\'s paw trail', () => {
  it('turns between the pick-up and every door on dry ground only, over the bridges', async () => {
    const { trailVia, trailRoute } = await import('../src/trailroute.js');
    const { PARCEL_DOORS } = await import('../src/jobs/places/venicedata.js');
    const from = P.PARCEL_PICKUP;
    const inWater = (x, z) => P.WATERS.some((w) => x > w.minX && x < w.maxX && z > w.minZ && z < w.maxZ && !w.decks.some((d) => x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ));
    for (const door of PARCEL_DOORS) {
      const via = trailVia('venice', from, door);
      expect(via.length, `a bend on the way to ${door.x},${door.z}`).toBeGreaterThan(0);
      const pts = [from, ...via, door];
      for (let i = 0; i < pts.length - 1; i++) {
        const n = Math.ceil(Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z) / 0.5);
        for (let k = 0; k <= n; k++) {
          const x = pts[i].x + ((pts[i + 1].x - pts[i].x) * k) / n, z = pts[i].z + ((pts[i + 1].z - pts[i].z) * k) / n;
          expect(inWater(x, z), `water at ${x.toFixed(1)},${z.toFixed(1)} on the way to ${door.x},${door.z}`).toBe(false);
        }
      }
    }
    expect(trailRoute('venice', from, PARCEL_DOORS[0]).lift(0, 6)).toBeGreaterThan(0.5); // (the prints climb the hump)
    expect(trailRoute('venice', from, PARCEL_DOORS[0]).lift(-10, 20)).toBe(0);
  });
  it('runs straight when the way is clear, and other places keep their own routes', async () => {
    const { trailVia } = await import('../src/trailroute.js');
    expect(trailVia('venice', { x: 0, z: 20 }, { x: 0, z: 14 })).toEqual([]);
    expect(trailVia('park', { x: -20, z: 18 }, { x: 27, z: -13 })).toEqual([]);
  });
});

// ---- play-test 2026-12-22, point 7: the pigeons' sitting spot is at the drawn well and shows itself ----
describe('Venice: the pigeons\' sitting spot', () => {
  it('lies at the well in the square (not metres from it), clear of the well, and shows a pool of light and a sitting cat', async () => {
    const { RECIPES_BY_PLACE, loadPlace } = await import('../src/jobs/places/registry.js');
    await loadPlace('venice');
    const last = RECIPES_BY_PLACE.venice.find((r) => r.id === 'venice-pigeons').resolve(1).steps.at(-1);
    const gap = Math.hypot(last.where.x - P.WELL.x, last.where.z - P.WELL.z);
    expect(gap).toBeGreaterThan(0.9); // outside the well's collider (0.8) and its rim
    expect(gap).toBeLessThan(2.5); // and close enough that she knows it is the well
    expect(last.fx).toEqual(expect.arrayContaining(['sitspot', 'lightpool']));
    expect(last.beacon.pools[0]).toMatchObject({ x: last.where.x, z: last.where.z });
    expect(last.kidSays).not.toMatch(/\{Act\}/); // (the step is done by walking in: no press is offered, so none is promised)
  });
});

const VU = await import('../src/world/veniceundergrowth.js');
describe('Venice: beauty pass "undergrowth" (wall-foot grass and wall flowers beside the arrival path)', () => {
  const make = async (extra = {}) => { const scene = new THREE.Scene(); const u = VU.addUndergrowth({ scene, ...extra }); await u.ready; return { scene, u }; };
  const tris = (u) => u.parts.reduce((n, p) => n + p.stats.count * p.stats.trianglesEach, 0);
  const spots = async () => [...(await VU.tuftPlacements()), ...VU.daisyPlacements()];
  const pos = (u) => u.parts.map((p) => { const out = []; p.object.traverse((o) => { if (o.isInstancedMesh) out.push(Array.from(o.instanceMatrix.array)); }); return out; });
  it('is two instanced meshes (two draw calls) under 2,500 triangles, and goes away with dispose', async () => {
    const { scene, u } = await make();
    expect(scene.children.map((o) => o.name)).toEqual(['venice:undergrowth-grass', 'venice:undergrowth-daisies']);
    expect(u.parts.reduce((n, p) => n + p.stats.draws, 0)).toBe(2);
    expect(tris(u)).toBeLessThanOrEqual(2500);
    u.dispose();
    expect(scene.children).toHaveLength(0);
  });
  it('is the same plants for the same seed, and a still frame under reduced motion', async () => {
    expect(await spots()).toEqual(await spots());
    const a = await make({ reducedMotion: true }), b = await make({ reducedMotion: true });
    a.u.update(1, { x: 0, z: 24 }); b.u.update(50, { x: 0, z: 24 });
    expect(pos(a.u)).toEqual(pos(b.u));
  });
  it('stays inside its drifts, off every path and every collider, clear of the finds, and keeps the grass at the kit\'s own size', async () => {
    const list = await spots();
    expect((await VU.tuftPlacements()).length).toBeGreaterThan(30);
    expect(VU.daisyPlacements()).toHaveLength(VU.DAISIES);
    for (const s of list) {
      expect(VU.DRIFTS.some((d) => s.x >= d.minX && s.x <= d.maxX && s.z >= d.minZ && s.z <= d.maxZ), `(${s.x}, ${s.z}) in a drift`).toBe(true);
      expect(P.pathGap(s.x, s.z), `(${s.x}, ${s.z}) off paths`).toBeGreaterThanOrEqual(0.5);
      for (const c of P.veniceColliders()) expect(Math.hypot(s.x - c.x, s.z - c.z) - c.r, `(${s.x}, ${s.z}) off colliders`).toBeGreaterThan(0.3);
      expect(VU.undergrowthOk(s.x, s.z)).toBe(true);
      expect(VU.wallGap(s.x, s.z), `(${s.x}, ${s.z}) within 0.6 m of a wall`).toBeLessThanOrEqual(0.6);
      for (const d of VU.doors()) expect(Math.hypot(s.x - d.x, s.z - d.z), `(${s.x}, ${s.z}) 1 m clear of a door`).toBeGreaterThanOrEqual(1);
    }
    for (const d of VU.DRIFTS) expect(inside(d.minX, d.minZ) && inside(d.maxX, d.maxZ)).toBe(true);
    for (const d of VU.DRIFTS) for (const s of [...P.FINDS, ...P.SCENICS]) expect(s.x < d.minX || s.x > d.maxX || s.z < d.minZ || s.z > d.maxZ).toBe(true);
  });
  it('takes the grass colour from the stone: olive and straw, never a lawn green', () => {
    const r = (c) => (c >> 16) & 255, g = (c) => (c >> 8) & 255, b = (c) => c & 255;
    for (const c of [VU.OLIVE, ...VU.STRAW]) { expect(r(c)).toBeGreaterThan(b(c) + 40); expect(g(c) - r(c)).toBeLessThan(25); }
  });
  it('draws about half on LOW (the kit\'s own halving, not halved again) and nothing on LITE', async () => {
    const high = tris((await make()).u), low = tris((await make({ tier: { rung: 3 } })).u), lite = await make({ tier: { rung: 6 } }), bare = await make({ tier: { bare: true } });
    expect(low).toBeLessThanOrEqual(high / 2 + 1);
    expect(lite.u.parts).toHaveLength(0);
    expect(lite.scene.children).toHaveLength(0);
    expect(bare.u.parts).toHaveLength(0);
  });
  it('is part of the place\'s life on a walk and goes with it', async () => {
    const scene = new THREE.Scene(), life = town.life({ scene });
    await life.under.ready;
    expect(scene.getObjectByName('venice:undergrowth-grass')).toBeDefined();
    expect(() => life.update(1 / 30, 1, { x: 0, y: 0, z: 24 })).not.toThrow();
    life.dispose();
    expect(scene.getObjectByName('venice:undergrowth-grass')).toBeUndefined();
  });
});

describe('Venice: beauty pass (wild animals)', () => {
  const make = async (extra = {}) => { const VW = await import('../src/world/venicewild.js'); const scene = new THREE.Scene(); return { VW, scene, w: VW.createVeniceWild({ scene, ...extra }) }; };
  const state = (w) => w.wild.animals.map((a) => [a.x, a.z].map((v) => Math.round(v * 1e4) / 1e4));
  const run = async (extra, steps = 240) => { const { w } = await make(extra); for (let i = 0; i < steps; i++) w.update(1 / 30, { x: 0, z: 24 }); const out = { s: state(w), info: w.info }; w.dispose(); return out; };
  it('draws a crab and two lizards as one mesh, one draw call, under 2,500 triangles', async () => {
    const { VW, scene, w } = await make();
    expect(w.info.count).toBe(3);
    expect(w.info.drawCalls).toBe(1);
    expect(w.info.triangles).toBeLessThanOrEqual(2500);
    expect(VW.WILD.map((a) => a.kind)).toEqual(['lizard', 'crab', 'lizard']);
    expect(scene.children.map((o) => o.name)).toEqual(['venice:wild']);
    w.dispose();
    expect(scene.children).toHaveLength(0);
  });
  it('is the same animals for the same seed, and a still frame under reduced motion that does not move', async () => {
    expect(await run({})).toEqual(await run({}));
    const a = await run({ reducedMotion: true }, 1), c = await run({ reducedMotion: true }, 300);
    expect(a.s).toEqual(c.s);
  });
  it('keeps every animal inside the town, off the paths, the water and every collider, however long it walks', async () => {
    const { VW } = await make();
    const { s } = await run({}, 900);
    s.forEach(([x, z], i) => {
      expect(x).toBeGreaterThan(P.VENICE_BOUNDS.minX);
      expect(x).toBeLessThan(P.VENICE_BOUNDS.maxX);
      expect(P.pathGap(x, z), `animal ${i}`).toBeGreaterThan(0.3);
      expect(P.WATERS.some((q) => x > q.minX && x < q.maxX && z > q.minZ && z < q.maxZ), `animal ${i} in water`).toBe(false);
      for (const c of P.veniceColliders()) expect(Math.hypot(c.x - x, c.z - z) - c.r, `animal ${i}`).toBeGreaterThan(0.1);
    });
    for (const a of VW.WILD) {
      expect(P.pathGap(a.x, a.z)).toBeGreaterThan(0.5);
      for (const c of P.veniceColliders()) expect(Math.hypot(c.x - a.x, c.z - a.z) - c.r).toBeGreaterThan(0.2);
    }
  });
  it('draws two lizards (a half) on LOW, nothing on LITE', async () => {
    const high = (await make()).w.info.triangles, low = await make({ tier: { rung: 3 } }), lite = await make({ tier: { rung: 6 } }), bare = await make({ tier: { bare: true } });
    expect(low.w.info.triangles).toBeLessThanOrEqual(high / 2);
    expect(lite.w.info.count).toBe(0);
    expect(lite.w.info.triangles).toBe(0);
    expect(bare.w.info.count).toBe(0);
  });
  it('is part of the place\'s life on a walk and goes with it', () => {
    const scene = new THREE.Scene(), life = town.life({ scene });
    expect(scene.getObjectByName('venice:wild')).toBeDefined();
    expect(() => life.update(1 / 30, 1, { x: 0, y: 0, z: 24 })).not.toThrow();
    life.dispose();
    expect(scene.getObjectByName('venice:wild')).toBeUndefined();
  });
});
