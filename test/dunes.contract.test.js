// The Dune Oasis contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout): the plan's numbers, the sand (never steeper than 30 degrees, rounded tops, flat places), the walk (never stuck: a flood and a walk simulation), the built place and
// its budget, the seams (the switch, the lazy download, no save change).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/dunesplan.js';

stubCanvasDocument();
const { loadDunesStages } = await import('../src/world/dunesstages.js');
await loadDunesStages();
const { build } = await import('../src/world/dunes.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');
const { createGoals, GOAL_POOL, goalFits } = await import('../src/goals.js');
const { isWalkableAt } = await import('../src/player.js');

const B = P.DUNES_BOUNDS;
const inside = (x, z, m = 0) => x >= B.minX + m && x <= B.maxX - m && z >= B.minZ + m && z <= B.maxZ - m;
const scene = new THREE.Scene();
const area = build(scene);
const G = area.ground;
const slopeAt = (x, z) => { const g = G.gradient(x, z, { x: 0, z: 0 }); return Math.hypot(g.x, g.z); };

// ---- the flood: a 0.5 m grid of the cells a cat may stand on, joined by the ground's own steps ------------------------------------
const STEP = 0.5;
const nx = Math.round((B.maxX - B.minX) / STEP) + 1;
const nz = Math.round((B.maxZ - B.minZ) / STEP) + 1;
const cx = (i) => B.minX + i * STEP;
const cz = (j) => B.minZ + j * STEP;
const free = new Uint8Array(nx * nz);
for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) free[i * nz + j] = isWalkableAt(area, cx(i), cz(j)) ? 1 : 0;
/** Distances (in cells) from (si, sj) over free cells joined by steps the ground allows (a four-way flood, breadth first). */
function flood(si, sj) {
  const dist = new Int32Array(nx * nz).fill(-1);
  const queue = [si * nz + sj];
  dist[si * nz + sj] = 0;
  for (let h = 0; h < queue.length; h++) {
    const k = queue[h]; const i = Math.floor(k / nz); const j = k % nz;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const p = i + di; const q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || dist[p * nz + q] >= 0 || !free[p * nz + q] || !G.canStep(cx(i), cz(j), cx(p), cz(q))) continue;
      dist[p * nz + q] = dist[k] + 1;
      queue.push(p * nz + q);
    }
  }
  return dist;
}
const cell = (x, z) => [Math.round((x - B.minX) / STEP), Math.round((z - B.minZ) / STEP)];
const fromSpawn = flood(...cell(P.DUNES_SPAWN.x, P.DUNES_SPAWN.z));

describe('Dune Oasis: the plan', () => {
  it('names the place, pins the size (96 x 84 m, the Reef\'s) and keeps the spawn inside, on flat sand', () => {
    expect(P.DUNES_NAME).toBe('Dune Oasis');
    expect(B).toEqual({ minX: -48, maxX: 48, minZ: -42, maxZ: 42 });
    expect(inside(P.DUNES_SPAWN.x, P.DUNES_SPAWN.z, 3)).toBe(true);
    expect(P.duneY(P.DUNES_SPAWN.x, P.DUNES_SPAWN.z)).toBe(0);
  });
  it('lays the four places as the design says: crest north-west, pool south-east, gate north-east, camp south-west', () => {
    expect(P.CREST.x).toBeLessThan(0); expect(P.CREST.z).toBeLessThan(0);
    expect(P.POOL.x).toBeGreaterThan(0); expect(P.POOL.z).toBeGreaterThan(0);
    expect(P.GATE.x).toBeGreaterThan(0); expect(P.GATE.z).toBeLessThan(0);
    expect(P.CAMP.x).toBeLessThan(0); expect(P.CAMP.z).toBeGreaterThan(0);
    expect(P.TENTS).toHaveLength(4);
  });
  it('keeps every placed thing inside the walk (the buttes stand beyond it) and out of the pool', () => {
    for (const p of [...P.PALMS, ...P.TENTS, ...P.JARS, ...P.CRATES, ...P.ROCKS, ...P.CAIRNS, ...P.tufts(), ...P.reeds()]) expect(inside(p.x, p.z), `${p.x},${p.z}`).toBe(true);
    for (const p of [...P.PALMS, ...P.TENTS, ...P.JARS, ...P.CRATES, ...P.ROCKS, ...P.tufts()]) expect(P.inPool(p.x, p.z), `${p.x},${p.z} is in the water`).toBe(false);
    for (const b of P.BUTTES) expect(Math.hypot(Math.max(B.minX - b.x, 0, b.x - B.maxX), Math.max(B.minZ - b.z, 0, b.z - B.maxZ)), `butte ${b.x},${b.z}`).toBeGreaterThan(b.r + 4);
    for (const c of area.colliders) expect(inside(c.x, c.z), `collider ${c.x},${c.z}`).toBe(true);
  });
  it('is the same every time (seeded streams) and plain data: no THREE, no clock, no Math.random in the plan', () => {
    for (const f of [P.tufts, P.reeds, P.dunesColliders]) expect(JSON.stringify(f())).toBe(JSON.stringify(f()));
    expect(readSource('src/world/dunesplan.js')).not.toMatch(/from 'three'|Date\.now\(|performance\.now\(|Math\.random\(/);
  });
});

describe('Dune Oasis: the sand (design section 5, rule 1)', () => {
  it('is never steeper than 30 degrees anywhere in the walk, and the biggest dune tops out at 6 m', () => {
    let worst = 0; let top = 0;
    for (let x = B.minX; x <= B.maxX; x += 0.5) for (let z = B.minZ; z <= B.maxZ; z += 0.5) { worst = Math.max(worst, slopeAt(x, z)); top = Math.max(top, P.duneY(x, z)); }
    expect(worst).toBeLessThan(P.MAX_SLOPE);
    expect(P.MAX_SLOPE).toBeLessThan(Math.tan(Math.PI / 6));
    expect(top).toBeCloseTo(P.CREST.h, 1);
    expect(top).toBeLessThanOrEqual(P.CREST.h + 0.01);
  });
  it('has rounded tops: the ground is level at the crest and the slope falls to zero on every dune summit', () => {
    for (const d of P.DUNES) expect(slopeAt(d.x, d.z), `dune ${d.x},${d.z}`).toBeLessThan(0.12);
    expect(slopeAt(P.CREST.x, P.CREST.z)).toBeLessThan(0.02);
  });
  it('keeps the court, the camp, the pool and the gate level, and the dunes\' steepest face in the lee (east), the back long and gentle', () => {
    for (const f of P.FLATS) for (const a of [0, 1.3, 2.6, 3.9, 5.2]) expect(P.duneY(f.x + Math.cos(a) * f.r * 0.9, f.z + Math.sin(a) * f.r * 0.9), f.id).toBeCloseTo(0, 6);
    const crest = P.DUNES[0];
    expect(crest.back).toBeGreaterThan(crest.face);
  });
  it('lets the walk read the ground from the same function the mesh is drawn from (the heightfield is the walkable ground)', () => {
    const ground = scene.getObjectByName('dunes:ground');
    const pos = ground.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += 37) expect(pos.getY(i), `vertex ${i}`).toBeCloseTo(P.duneY(pos.getX(i), pos.getZ(i)), 4);
    expect(G.flat).toBe(false);
    expect(G.canStep(0, 35, 0.2, 35.2)).toBe(true);
  });
  it('has the same step rule both ways (a step up is a step down)', () => {
    for (let i = 0; i < 400; i++) { const x = B.minX + ((i * 37) % 960) / 10; const z = B.minZ + ((i * 53) % 840) / 10; expect(G.canStep(x, z, x + 0.4, z - 0.3), `${x},${z}`).toBe(G.canStep(x + 0.4, z - 0.3, x, z)); }
  });
});

describe('Dune Oasis: the walk (never stuck, design section 5, rule 2)', () => {
  it('starts on a free, level spot and reaches every free cell of the place: no pocket, no stranded corner (a half-metre grid, the ground\'s own steps)', () => {
    const [si, sj] = cell(P.DUNES_SPAWN.x, P.DUNES_SPAWN.z);
    expect(free[si * nz + sj]).toBe(1);
    let freeCells = 0; const stranded = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (!free[i * nz + j]) continue; freeCells++; if (fromSpawn[i * nz + j] < 0) stranded.push([cx(i), cz(j)]); }
    expect(stranded.slice(0, 8)).toEqual([]);
    expect(freeCells).toBeGreaterThan(30000);
  });
  it('has every point of sand within 12 m of a flat (under 9 degrees), reachable spot (a dune is never a cell she cannot leave)', () => {
    const flats = [];
    for (let i = 0; i < nx; i += 2) for (let j = 0; j < nz; j += 2) if (fromSpawn[i * nz + j] >= 0 && slopeAt(cx(i), cz(j)) < 0.15) flats.push([cx(i), cz(j)]);
    expect(flats.length).toBeGreaterThan(300);
    let worst = 0; let worstAt = null;
    for (let i = 0; i < nx; i += 4) for (let j = 0; j < nz; j += 4) {
      if (!free[i * nz + j]) continue;
      let best = 1e9;
      for (const [fx, fz] of flats) { const d = Math.hypot(fx - cx(i), fz - cz(j)); if (d < best) best = d; if (best < 12) break; }
      if (best > worst) { worst = best; worstAt = [cx(i), cz(j)]; }
    }
    expect(worst, `worst ${JSON.stringify(worstAt)}`).toBeLessThan(12);
  });
  it('reaches the camp\'s fire, the pool\'s beach, the gate\'s foot, the big crest, every place of interest and the return cairns', () => {
    const reached = (x, z) => { const [i, j] = cell(x, z); for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) if (fromSpawn[(i + di) * nz + (j + dj)] >= 0) return true; return false; };
    const beach = P.shore(4.4, 1.5);
    for (const [x, z] of [[P.FIRE.x + 1.5, P.FIRE.z + 1.5], beach, [P.GATE.x, P.GATE.z + 6], [P.CREST.x, P.CREST.z], ...P.DUNES_POIS.map((p) => [p.x, p.z]), [P.CAIRNS[0].x, P.CAIRNS[0].z + 2]]) expect(reached(x, z), `${x},${z}`).toBe(true);
    for (const p of P.DUNES_POIS) expect(isWalkableAt(area, p.x, p.z), `${p.x},${p.z}`).toBe(true);
    expect(isWalkableAt(area, P.DUNES_SPAWN.x, P.DUNES_SPAWN.z)).toBe(true);
  });
  it('walks home from the crest: the flood from the top of the big dune reaches the spawn and the camp (a way back from anywhere)', () => {
    const back = flood(...cell(P.CREST.x, P.CREST.z));
    for (const [x, z] of [[P.DUNES_SPAWN.x, P.DUNES_SPAWN.z], [P.FIRE.x + 1.5, P.FIRE.z + 1.5]]) { const [i, j] = cell(x, z); expect(back[i * nz + j], `${x},${z}`).toBeGreaterThanOrEqual(0); }
  });
  it('a fake walker with a stick finishes the tour (court, camp, pool, gate, crest) in bounded fake time at the slowest sand speed', () => {
    // walking at 3 m/s (the cat's walk) and a third slower in the soft sand, the shortest paths of the flood, the legs added up
    const legs = [[P.DUNES_SPAWN, { x: P.FIRE.x + 1.5, z: P.FIRE.z + 1.5 }], [{ x: P.FIRE.x + 1.5, z: P.FIRE.z + 1.5 }, P.shore(4.4, 1.5)], [P.shore(4.4, 1.5), { x: P.GATE.x, z: P.GATE.z + 6 }], [{ x: P.GATE.x, z: P.GATE.z + 6 }, P.CREST]]
      .map(([a, b]) => [Array.isArray(a) ? { x: a[0], z: a[1] } : a, Array.isArray(b) ? { x: b[0], z: b[1] } : b]);
    let metres = 0;
    for (const [a, b] of legs) {
      const d = flood(...cell(a.x, a.z));
      const [i, j] = cell(b.x, b.z);
      let best = -1;
      for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) { const v = d[(i + di) * nz + (j + dj)]; if (v >= 0 && (best < 0 || v < best)) best = v; }
      expect(best, `${a.x},${a.z} to ${b.x},${b.z}`).toBeGreaterThanOrEqual(0);
      metres += best * STEP;
    }
    expect(metres / (3 * 0.65)).toBeLessThan(200); // fake seconds
  });
});

describe('Dune Oasis: the built place', () => {
  it('is the plan\'s place: name, bounds, spawn, colliders, the ground, no swimming, no strays, no weather', () => {
    expect(area.name).toBe('Dune Oasis');
    expect(area.bounds).toEqual(B);
    expect(area.spawn).toEqual(P.DUNES_SPAWN);
    expect(area.colliders).toEqual(P.dunesColliders());
    expect(area.waters).toEqual([]);
    expect(area.pois).toHaveLength(P.DUNES_POIS.length);
    expect(area.pois.length).toBeLessThan(5); // five or more would deal the daily race, which needs a course on the dunes
    expect(area.evening).toBe(true);
    expect(area.strayCap).toBe(0);
  });
  it('tints the sky warm: a pale blue top into a cream-gold horizon, and the haze fades to it', () => {
    const fresh = new THREE.Scene();
    build(fresh);
    expect(fresh.userData.daySky).toEqual({ top: P.LOOK.top, horizon: P.LOOK.horizon });
    expect(fresh.fog.color.getHex()).toBe(P.LOOK.horizon);
    expect(fresh.fog.far).toBe(P.LOOK.fogFar);
    expect(area.skyDusk).toEqual({ top: P.LOOK.top, horizon: P.LOOK.horizon });
  });
  it('draws the sand, the pool, the palms, the camp, the gate and the far buttes in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    for (const k of ['dunes:ground', 'dunes:water', 'dunes:solid', 'dunes:soft']) expect(names, k).toContain(k);
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    expect(tris).toBeLessThan(40000);
    expect(scene.children.length).toBeLessThan(12);
  });
  it('has a palm ring round the pool, four tents, a fire, jars and the ruined gate: each solid thing has a collider', () => {
    const c = area.colliders;
    const near = (x, z, r) => c.some((k) => Math.hypot(k.x - x, k.z - z) <= r);
    for (const p of P.PALMS) expect(near(p.x, p.z, 0.1), `palm ${p.x},${p.z}`).toBe(true);
    for (const t of P.TENTS) expect(near(t.x, t.z, 0.1), `tent ${t.x},${t.z}`).toBe(true);
    expect(near(P.FIRE.x, P.FIRE.z, 0.1)).toBe(true);
    expect(P.PALMS.filter((p) => Math.hypot(p.x - P.POOL.x, p.z - P.POOL.z) < 14).length).toBeGreaterThanOrEqual(8);
    const [gx, gz] = P.gateToWorld(0, 0);
    expect(near(gx, gz, 0.9)).toBe(true);
  });
  it('life is quiet in slice 1 (no animals, no digging, no story) and disposes cleanly', () => {
    const life = area.life();
    expect(() => { life.update(); life.dispose(); }).not.toThrow();
  });
});

describe('Dune Oasis: the seams', () => {
  it('is its own lazy download, with one stage, behind ?dunes=1 and nothing else', async () => {
    expect(typeof AREA_LOADERS.dunes).toBe('function');
    expect(AREA_ENTRY_MODULES.dunes).toEqual(['src/world/dunes.js']);
    const search = (q) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: q })); return devWorldShortcut(); };
    try {
      expect(search('?dunes=1')).toBe('dunes');
      expect(search('')).toBeNull();
      expect(search('?dunes=0')).toBeNull();
      expect(search('?hollow=1')).toBe('hollow');
    } finally { delete (/** @type {any} */ (globalThis)).location; }
  });
  it('has its own flag, default off, turned on by ?dunes=1 or forced', async () => {
    const { dunesOn, dunesShortcut, setDunes } = await import('../src/dunesflag.js');
    expect(dunesOn()).toBe(false);
    globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search: '?dunes=1' }));
    try { expect(dunesOn()).toBe(true); expect(dunesShortcut()).toBe(true); } finally { delete (/** @type {any} */ (globalThis)).location; }
    setDunes(true); expect(dunesOn()).toBe(true); setDunes(null); expect(dunesOn()).toBe(false);
  });
  it('has no catalog row, map place or story yet; its walk count is reserved (src/reservedplaces.js, save format 17); and the save is untouched', async () => {
    const { readFileSync } = await import('node:fs');
    const row = JSON.parse(readFileSync(new URL('../features/worlds.json', import.meta.url), 'utf8')).worlds.find((r) => r.id === 'dunes');
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: null, storyPlace: false, storyRecord: null, walksKey: 'dunes', map: null });
    const { defaultState } = await import('../src/progsanitize.js');
    expect(defaultState().walks.dunes).toBe(0); // already kept by format 17: this slice adds no key
    expect(readSource('src/reservedplaces.js')).toMatch(/dunes/);
  });
  it('uses only its own names: no real park, mark or show name in the place\'s files', () => {
    const banned = /sahara|dubai|aladdin|arabian|lawrence|atreides|arrakis|\bnps\b|merzouga/i;
    for (const f of ['dunesplan', 'dunes', 'dunesground', 'dunesparts', 'dunesstageb', 'dunesstages']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(banned);
  });
});

describe('Dune Oasis: today\'s errands', () => {
  it('offers only errands that can be finished here (no scenics, yarn ball, finds, boxes or villagers yet)', () => {
    const a = build(new THREE.Scene());
    expect(GOAL_POOL.filter((g) => goalFits(g, a)).map((g) => g.type).sort()).toEqual(['critter', 'friend', 'photo', 'treasure']);
    for (const r of [0, 0.3, 0.6, 0.99]) expect(createGoals(() => r, a).goals).toHaveLength(3);
  });
});
