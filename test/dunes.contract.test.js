// The Dune Oasis contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout): the plan's numbers, the sand (never steeper than 30 degrees, rounded tops, flat places), the walk (never stuck: a flood and a walk simulation), the built place and
// its budget, the seams (the switch, the lazy download, no save change).
// Slice 2 (the slide): the board's plan (three runs and a fork off the crest, their mounds, the free hop-off spots), the pure ride, the live on a walk (boarding, the ride, hop-off, spray,
// co-walk, the dig), the arbiter and the words in both sets. Rows are added at the end of this file; the slice-1 rows above only changed where the place now has a life.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/dunesplan.js';
import * as BP from '../src/world/dunesboardplan.js';
import { SPECS, createPathRide, stepPath } from '../src/world/pathride.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';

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
    expect(area.colliders).toEqual([...P.dunesColliders(), ...BP.boardColliders()]); // the landing's solids plus the slide's three mounds and the fork sign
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
  it('has a life of its own (the board and the dig, slice 2; no animals or story yet) that draws three small meshes and disposes cleanly', () => {
    const s2 = new THREE.Scene();
    const life = area.life({ scene: s2, reducedMotion: false, tier: null });
    expect(s2.children.map((c) => c.name).sort()).toEqual(['dunes:board', 'dunes:digpieces', 'dunes:grains']);
    expect(() => { life.update(0.03, 1, new THREE.Vector3(0, 0, 30), new THREE.PerspectiveCamera(), null); life.dispose(); }).not.toThrow();
    expect(s2.children.length).toBe(0);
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
    for (const f of ['dunesplan', 'dunes', 'dunesground', 'dunesparts', 'dunesstageb', 'dunesstages', 'dunesboardplan', 'dunesboardparts', 'dunesboardlive', 'dunesboardwords']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(banned);
  });
});

describe('Dune Oasis: today\'s errands', () => {
  it('offers only errands that can be finished here (no scenics, yarn ball, finds, boxes or villagers yet)', () => {
    const a = build(new THREE.Scene());
    expect(GOAL_POOL.filter((g) => goalFits(g, a)).map((g) => g.type).sort()).toEqual(['critter', 'friend', 'photo', 'treasure']);
    for (const r of [0, 0.3, 0.6, 0.99]) expect(createGoals(() => r, a).goals).toHaveLength(3);
  });
});

// =============================================================================================================================
// SLICE 2: THE SLIDE (the board, the three runs and the fork, the dig mounds, the arbiter, the words)
// =============================================================================================================================
const { createBoardLive, createDunesPrompts } = await import('../src/world/dunesboardlive.js');
const { spraySpot } = await import('../src/world/dunesboardparts.js');
const { phrase } = await import('../src/clanphrases.js');
const { BOARD_LINES } = await import('../src/world/dunesboardwords.js');

const solidsNear = (x, z) => area.colliders.reduce((m, c) => Math.min(m, Math.hypot(x - c.x, z - c.z) - c.r), Infinity);

describe('Dune Oasis slide: the plan', () => {
  it('SPECS.board is the wide, fast open run the design asks for (3 to 9 m/s, 2.6 m either side, a longer swing than the sled)', () => {
    expect(SPECS.board).toMatchObject({ id: 'board', vMin: 3, vMax: 9, laneHalf: 2.6, latSpeed: 4.5 });
    expect(SPECS.board.laneHalf).toBeGreaterThan(SPECS.sled.laneHalf);
    expect(SPECS.board.vMax).toBeGreaterThan(SPECS.sled.vMax);
    expect(BP.BOARD_SPEC).toMatchObject({ vMin: 3, vMax: 9, laneHalf: 2.6, loop: false, bumpers: false });
  });
  it('three runs (west bank, middle, east bank) leave the top of the big dune together and fan out to three different mounds on the flat sand', () => {
    expect(BP.RUN_IDS).toEqual(['west', 'mid', 'east']);
    for (const r of BP.RUNS) {
      expect(Math.hypot(r.path[0].x - P.CREST.x, r.path[0].z - P.CREST.z), r.id).toBeLessThan(2);
      expect(P.duneY(r.path[0].x, r.path[0].z), r.id).toBeGreaterThan(5); // the top of the 6 m crest
      expect(Math.abs(P.duneY(r.end.x, r.end.z)), r.id).toBeLessThan(0.4); // the foot
      expect(r.len, r.id).toBeGreaterThan(26);
      expect(r.len / SPECS.board.vMin, `${r.id}: the slowest speed still finishes in under 14 s`).toBeLessThan(14);
      for (const p of r.path) expect(inside(p.x, p.z, 2), `${r.id} ${p.x},${p.z}`).toBe(true);
    }
    const ends = BP.RUNS.map((r) => r.end);
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) expect(Math.hypot(ends[i].x - ends[j].x, ends[i].z - ends[j].z)).toBeGreaterThan(5);
    // the fork: the three runs really part (well over a lane's width between them by half way)
    const at = (id, s) => BP.runPos(id, s);
    for (const [a, b] of [['west', 'mid'], ['mid', 'east']]) expect(Math.hypot(at(a, 20).x - at(b, 20).x, at(a, 20).z - at(b, 20).z)).toBeGreaterThan(2 * SPECS.board.laneHalf);
  });
  it('every line and its whole lane is clear of every solid thing, and the sand under it never exceeds 30 degrees', () => {
    for (const r of BP.RUNS) {
      for (let s = 0; s <= r.len; s += 0.5) {
        const p = BP.runPos(r.id, s);
        if (s >= 3 && s < r.len - 4) expect(solidsNear(p.x, p.z), `${r.id} s ${s}`).toBeGreaterThan(SPECS.board.laneHalf); // (the first metres are the sign's, the last end at the mound itself)
        expect(slopeAt(p.x, p.z), `${r.id} s ${s}`).toBeLessThan(P.MAX_SLOPE);
      }
    }
  });
  it('each run ends at its mound (within 0.05 m); a mound is a small solid heap and the sign is solid, both in the area\'s colliders', () => {
    for (const r of BP.RUNS) {
      const m = BP.MOUNDS.find((q) => q.id === r.id);
      let ride = createPathRide(r.path, BP.BOARD_SPEC, 0);
      for (let i = 0; i < 900 && ride.s < r.len - BP.FINISH; i++) ride = stepPath(ride, null, 1 / 30, BP.BOARD_SPEC, r.path);
      expect(Math.hypot(ride.x - m.x, ride.z - m.z), r.id).toBeLessThan(0.05 + BP.FINISH + 0.01);
      expect(area.colliders.some((c) => c.x === m.x && c.z === m.z && c.r === BP.DIG.moundR), r.id).toBe(true);
    }
    expect(area.colliders.some((c) => c.x === BP.SIGN.x && c.z === BP.SIGN.z)).toBe(true);
    expect(BP.MOUNDS).toHaveLength(3);
  });
  it('the side of the sign she boards from picks the run: west of the board the west bank, east the east bank, in the middle the middle', () => {
    const { x, z } = BP.START;
    expect(BP.pickRun(x - 2.2, z)).toBe('west');
    expect(BP.pickRun(x + 2.2, z)).toBe('east');
    expect(BP.pickRun(x, z + 1.5)).toBe('mid');
    expect(BP.pickRun(x + 0.6, z + 1)).toBe('mid');
    // she can reach all three sides: each side's spot is within reach of the board and on walkable sand
    for (const dx of [-2.4, 0, 2.4]) { expect(Math.hypot(dx, 1.2)).toBeLessThan(BP.REACH); expect(isWalkableAt(area, x + dx, z + 1.2), `dx ${dx}`).toBe(true); }
  });
  it('every hop-off spot is free, in bounds and reachable on foot from the arrival; spots lie along every run, round the top and round every mound', () => {
    expect(BP.HOP_SPOTS.length).toBeGreaterThanOrEqual(30);
    for (const h of BP.HOP_SPOTS) {
      expect(inside(h.x, h.z, 2), JSON.stringify(h)).toBe(true);
      expect(solidsNear(h.x, h.z), JSON.stringify(h)).toBeGreaterThan(1.0);
      const [i, j] = cell(h.x, h.z);
      expect(fromSpawn[i * nz + j], `${JSON.stringify(h)} reachable`).toBeGreaterThanOrEqual(0);
    }
    for (const r of BP.RUNS) for (let s = 0; s <= r.len; s += 1) { const p = BP.runPos(r.id, s); expect(Math.min(...BP.HOP_SPOTS.map((h) => Math.hypot(h.x - p.x, h.z - p.z))), `${r.id} s ${s}`).toBeLessThan(6); }
    for (const m of BP.MOUNDS) expect(BP.HOP_SPOTS.filter((h) => Math.hypot(h.x - m.x, h.z - m.z) < BP.DIG.reach).length, m.id).toBeGreaterThanOrEqual(3); // set down within reach of the dig
    expect(BP.HOP_SPOTS.filter((h) => Math.hypot(h.x - BP.START.x, h.z - BP.START.z) < 4).length).toBeGreaterThanOrEqual(3);
  });
});

describe('Dune Oasis slide: the pure ride', () => {
  const sticks = {
    none: () => null, back: () => ({ fwd: -1, side: 0 }), fwd: () => ({ fwd: 1, side: 0 }), left: () => ({ fwd: 0, side: -1 }), right: () => ({ fwd: 0, side: 1 }),
    wild: (t) => ({ fwd: Math.sin(t * 5.3), side: Math.cos(t * 3.1) }), broken: () => ({ fwd: NaN, side: Infinity }),
  };
  const run = (r, input, dt = 1 / 30) => {
    let ride = createPathRide(r.path, BP.BOARD_SPEC, 0);
    let t = 0; let vmax = 0; let vmin = 99; let latmax = 0;
    while (ride.s < r.len - BP.FINISH && t < 40) { ride = stepPath(ride, input(t), dt, BP.BOARD_SPEC, r.path); t += dt; vmax = Math.max(vmax, ride.v); if (ride.s < r.len - 0.5) vmin = Math.min(vmin, ride.v); latmax = Math.max(latmax, Math.abs(ride.lat)); }
    return { t, vmax, vmin, latmax, ride };
  };
  it('always ends on every run with every stick (the slowest, held back, in under 14 s), speed inside 3..9, never off its 2.6 m lane', () => {
    for (const r of BP.RUNS) for (const [name, f] of Object.entries(sticks)) {
      const o = run(r, f);
      expect(o.t, `${r.id} ${name}`).toBeLessThan(14);
      expect(o.vmax, `${r.id} ${name}`).toBeLessThanOrEqual(9 + 1e-6);
      expect(o.vmin, `${r.id} ${name}`).toBeGreaterThanOrEqual(3 - 1e-6);
      expect(o.latmax, `${r.id} ${name}`).toBeLessThanOrEqual(2.6 + 1e-6);
    }
    expect(run(BP.runById('east'), sticks.back).t).toBeGreaterThan(8); // (held back, the longest run is a long, slow swoop)
    expect(run(BP.runById('mid'), sticks.fwd).t).toBeLessThan(6); // (and held forward a quick one)
  });
  it('the same inputs always give the same ride, and a run is faster than the sled\'s', () => {
    const f = (t) => ({ fwd: Math.sin(t), side: Math.cos(t * 2) });
    for (const r of BP.RUNS) expect(run(r, f).ride).toEqual(run(r, f).ride);
    expect(SPECS.board.vMin + SPECS.board.vMax).toBeGreaterThan(SPECS.sled.vMin + SPECS.sled.vMax);
  });
  it('the spray fan is wider the harder she leans, and holds still at clock 0 whatever the speed (reduced motion)', () => {
    const spread = (lean) => Array.from({ length: 12 }, (_, i) => Math.abs(spraySpot(i, 12, 0.5, 6, lean).side)).reduce((a, b) => a + b, 0);
    expect(spread(1.5)).toBeGreaterThan(spread(0) * 1.3);
    for (const k of [0, 1, 2, 3]) expect(spraySpot(k, 12, 0, 9, 0.5)).toEqual(spraySpot(k, 12, 0, 3, 0.5));
    expect(spraySpot(0, 12, 1, 6, 0.5).back).not.toBe(spraySpot(0, 12, 0, 6, 0.5).back);
    for (let i = 0; i < 12; i++) expect(spraySpot(i, 12, 3.3, 9, 1.5).back).toBeGreaterThan(0); // always behind
  });
});

// ---- the live on a walk (a stand-in session, cat, player and camera) --------------------------------------------------------------
function rig(reducedMotion = false, at = { dx: 0, dz: 1.5 }) {
  const sc = new THREE.Scene();
  const live = createBoardLive({ scene: sc, reducedMotion, tier: null });
  const cat = new THREE.Object3D();
  const camera = new THREE.PerspectiveCamera();
  camera.position.set(0, 9, 0);
  const player = { perchY: 0, inputActive: false, dir: { x: 0, z: 0 }, inputDirection() { return this.dir; }, halt() { this.halted = (this.halted ?? 0) + 1; } };
  const fairLog = [];
  const orig = { update: () => fairLog.push('orig'), late: () => undefined, jump: () => 'origjump', pawKind: () => 'origpaw', canBoard: () => true, groundSpot: () => ({ x: 1, z: 2 }), riding: null, marker: 'dot' };
  const session = { cat, ground: G, perched: null, perchHold: null, idleTime: 5, fair: orig };
  cat.position.set(BP.START.x + at.dx, G.y(BP.START.x + at.dx, BP.START.z + at.dz), BP.START.z + at.dz);
  let t = 0;
  const tick = (dt = 1 / 30) => { t += dt; live.frame(dt, t, cat.position, camera, session); session.fair.update(dt, t, { cat, player, session }); session.fair.late(dt, t, { cat, player, session }); };
  const prompts = createDunesPrompts(live);
  return { sc, live, cat, camera, player, session, orig, fairLog, tick, prompts };
}
const landed = (r) => { for (let i = 0; i < 40 && r.session.leaping; i++) r.tick(); expect(!!r.session.leaping).toBe(false); };
const pressIt = (r) => { const line = r.prompts.promptAt(r.cat.position); r.prompts.interact(); r.tick(); landed(r); return line; };
const isFree = (p) => BP.HOP_SPOTS.some((h) => Math.hypot(h.x - p.x, h.z - p.z) < 0.02);
const standAt = (r, x, z) => r.cat.position.set(x, G.y(x, z), z);

describe('Dune Oasis slide: on a walk', () => {
  it('the board waits parked at the top: beside it she is offered the run for her side, far away nothing', () => {
    const r = rig();
    r.tick();
    expect(r.live.mode).toBe('parked');
    expect(r.prompts.promptAt(r.cat.position)).toBe('Slide down the middle');
    standAt(r, BP.START.x - 2.4, BP.START.z + 1.2);
    expect(r.prompts.promptAt(r.cat.position)).toBe('Slide down the west bank');
    standAt(r, BP.START.x + 2.4, BP.START.z + 1.2);
    expect(r.prompts.promptAt(r.cat.position)).toBe('Slide down the east bank');
    r.cat.position.set(0, 0, 30);
    expect(r.prompts.promptAt(r.cat.position)).toBeNull();
    r.live.dispose();
  });
  it('she takes a run: seated on the board, the fair marked { id: dune-board }, the camera carried; it ends at that run\'s mound with her on a free spot and a cheer; the board slides home', () => {
    for (const [dx, id] of [[-2.4, 'west'], [0, 'mid'], [2.4, 'east']]) {
      const r = rig(false, { dx, dz: 1.2 });
      r.tick();
      expect(pressIt(r)).toMatch(/^Slide down/);
      expect(r.live.mode).toBe('riding');
      expect(r.live.state.run).toBe(id);
      expect(r.session.perched.pose).toBe('requestPet');
      expect(r.session.fair.riding).toEqual({ id: 'dune-board' });
      expect(r.player.perchY).toBeGreaterThan(0.3);
      expect(r.session.fair.jump()).toBe(false);
      expect(r.session.fair.pawKind()).toBe('none');
      expect(Math.hypot(r.cat.position.x - r.live.ride.x, r.cat.position.z - r.live.ride.z)).toBeLessThan(0.2);
      let n = 0; let last = r.live.state.s; let vmax = 0;
      while (r.live.mode === 'riding' && n++ < 600) { r.tick(); expect(r.live.state.s).toBeGreaterThanOrEqual(last - 1e-9); last = r.live.state.s; vmax = Math.max(vmax, r.live.state.v); }
      landed(r);
      expect(n, id).toBeLessThan(14 * 30);
      expect(r.live.mode).toBe('home');
      expect(r.session.perched).toBeNull();
      expect(r.session.fair.riding).toBeNull();
      expect(r.player.perchY).toBe(0);
      expect(isFree(r.cat.position), id).toBe(true);
      const m = BP.MOUNDS.find((q) => q.id === id);
      expect(Math.hypot(r.cat.position.x - m.x, r.cat.position.z - m.z), id).toBeLessThan(BP.DIG.reach); // set down within reach of the dig
      expect(vmax).toBeLessThanOrEqual(9 + 1e-6);
      let k = 0;
      while (r.live.mode === 'home' && k++ < 800) r.tick();
      expect(r.live.mode).toBe('parked');
      expect(r.live.ride.s).toBe(0);
      expect(r.live.rides).toBe(1);
      r.live.dispose();
    }
  });
  it('the action button anywhere on a run is "Hop off", onto the nearest free spot', () => {
    for (const stop of [1, 15, 40, 90]) {
      const r = rig(false, { dx: 2.4, dz: 1.2 });
      r.tick(); pressIt(r);
      for (let i = 0; i < stop && r.live.mode === 'riding'; i++) r.tick();
      if (r.live.mode !== 'riding') { r.live.dispose(); continue; }
      expect(r.prompts.promptAt(r.cat.position)).toBe('Hop off');
      const ride = { ...r.live.ride };
      expect(pressIt(r)).toBe('Hop off');
      expect(['home', 'parked']).toContain(r.live.mode);
      expect(isFree(r.cat.position)).toBe(true);
      const best = Math.min(...BP.HOP_SPOTS.map((h) => Math.hypot(h.x - ride.x, h.z - ride.z)));
      expect(Math.hypot(r.cat.position.x - ride.x, r.cat.position.z - ride.z)).toBeLessThanOrEqual(best + 0.5);
      expect(r.session.perched).toBeNull();
      r.live.dispose();
    }
  });
  it('a sweep of sticks on every run: steered inside the lane, never stalled, always set down on a free spot', () => {
    const sk = [() => ({ x: 0, z: 0 }), (t) => ({ x: Math.sin(t * 4), z: Math.cos(t * 3) }), () => ({ x: 1, z: 0 }), () => ({ x: -1, z: 0 }), () => ({ x: 0, z: 1 }), () => ({ x: 0, z: -1 }), () => ({ x: NaN, z: 0 })];
    for (const dx of [-2.4, 2.4]) for (const st of sk) {
      const r = rig(false, { dx, dz: 1.2 });
      r.tick(); pressIt(r);
      let n = 0;
      while (r.live.mode === 'riding' && n++ < 700) {
        r.player.inputActive = true; r.player.dir = st(n / 30);
        r.tick();
        expect(Math.abs(r.live.state.lat)).toBeLessThanOrEqual(2.6 + 1e-6);
      }
      landed(r);
      expect(r.live.mode, `${dx} ${JSON.stringify(st(1))}`).toBe('home');
      expect(isFree(r.cat.position)).toBe(true);
      r.live.dispose();
    }
  });
  it('a walk that ends while she rides sets her down on a free spot, puts the fair back and leaves no mesh', () => {
    const r = rig();
    r.tick(); pressIt(r);
    for (let i = 0; i < 30; i++) r.tick();
    expect(r.session.fair.marker).toBe('dot');
    expect(r.session.fair.update).not.toBe(r.orig.update);
    const gs = r.session.fair.groundSpot();
    expect(BP.HOP_SPOTS.some((h) => h.x === gs.x && h.z === gs.z)).toBe(true);
    r.live.dispose();
    expect(isFree(r.cat.position)).toBe(true);
    expect(r.session.perched).toBeNull();
    expect(r.session.fair).toBe(r.orig);
    expect(r.sc.children.length).toBe(0);
  });
  it('the fair it replaced still runs while she is off the board; only one rider at a time (nobody can board mid-ride)', () => {
    const r = rig();
    r.tick();
    expect(r.fairLog.length).toBeGreaterThan(0);
    expect(r.session.fair.jump()).toBe('origjump');
    expect(r.session.fair.pawKind()).toBe('origpaw');
    expect(r.session.fair.groundSpot()).toEqual({ x: 1, z: 2 });
    pressIt(r);
    expect(r.session.fair.canBoard()).toBe(false);
    expect(r.prompts.promptAt(r.cat.position)).toBe('Hop off'); // (never a second "Slide down" offer while one rides)
    r.live.dispose();
  });
  it('the spray: a fan of sand shows while she rides, only then; held still in reduced motion (the board still moves); fewer grains on the lower rungs', () => {
    const grains = (rm, extra) => {
      const r = rig(rm);
      r.tick();
      expect(r.live.grains.visible).toBe(false);
      pressIt(r);
      for (let i = 0; i < 20; i++) r.tick();
      expect(r.live.grains.visible).toBe(true);
      for (let i = 0; i < extra; i++) r.tick(0);
      const a = Array.from(r.live.grains.geometry.attributes.position.array.slice(0, 24));
      const out = { a, rot: r.live.board.rotation.z, moved: r.live.state.s };
      r.live.dispose();
      return out;
    };
    const rm = grains(true, 0);
    expect(rm.moved).toBeGreaterThan(1);
    expect(rm.rot).toBe(0);
    const hi = createBoardLive({ scene: new THREE.Scene(), tier: null });
    const lo = createBoardLive({ scene: new THREE.Scene(), tier: { name: 'low', rung: 3, shadows: true } });
    expect(lo.grains.geometry.attributes.position.count).toBeLessThan(hi.grains.geometry.attributes.position.count);
    hi.dispose(); lo.dispose();
  });
});

describe('Dune Oasis slide: the dig', () => {
  const m0 = BP.MOUNDS[0];
  const atMound = (r, m = m0, off = 2.2) => standAt(r, m.x + off, m.z + 0.4);
  const dig = (r, secs) => { for (let i = 0; i < Math.round(secs * 30); i++) r.tick(); };
  it('at a buried mound the button is "Dig"; it is offered nowhere else (not at the top, not in the middle of the camp)', () => {
    const r = rig();
    r.tick();
    atMound(r);
    expect(r.prompts.promptAt(r.cat.position)).toBe('Dig');
    standAt(r, BP.START.x, BP.START.z + 4.5); // (the top of the dune: past the board's reach, far from every mound)
    expect(r.prompts.promptAt(r.cat.position)).toBeNull();
    standAt(r, P.CAMP.x, P.CAMP.z + 4);
    expect(r.prompts.promptAt(r.cat.position)).toBeNull();
    r.live.dispose();
  });
  it('digging takes about two seconds, then a piece of the jar comes up; a second press gives nothing more (one find only) and the mound never moves', () => {
    const r = rig();
    r.tick(); atMound(r);
    expect(pressIt(r)).toBe('Dig');
    expect(r.live.digging).toBeTruthy();
    expect(r.prompts.promptAt(r.cat.position)).toBeNull(); // (while she digs there is nothing to press)
    dig(r, 1.5);
    expect(r.live.found).toEqual([]);
    expect(r.live.grains.visible).toBe(true); // the puff of sand
    dig(r, 0.8);
    expect(r.live.found).toEqual([m0.id]);
    expect(r.live.digging).toBeNull();
    expect(r.live.mounds()[0]).toBe('dug');
    expect(r.prompts.promptAt(r.cat.position)).toBeNull();
    r.prompts.interact(); r.tick(); dig(r, 3);
    expect(r.live.found).toEqual([m0.id]);
    expect(r.live.grains.visible).toBe(false);
    expect(BP.MOUNDS[0]).toMatchObject({ x: m0.x, z: m0.z });
    r.live.dispose();
  });
  it('walking off in the middle of a dig simply stops it: nothing found, nothing lost, and she may dig again', () => {
    const r = rig();
    r.tick(); atMound(r);
    pressIt(r);
    dig(r, 1);
    standAt(r, m0.x + 12, m0.z);
    dig(r, 0.2);
    expect(r.live.digging).toBeNull();
    expect(r.live.found).toEqual([]);
    expect(r.live.mounds()[0]).toBe('buried');
    atMound(r);
    expect(r.prompts.promptAt(r.cat.position)).toBe('Dig');
    r.live.dispose();
  });
  it('all three mounds give their own piece; riding a run again covers its mound so it can be dug again (and is still counted once)', () => {
    const r = rig();
    r.tick();
    for (const m of BP.MOUNDS) { atMound(r, m); pressIt(r); dig(r, 2.3); }
    expect(r.live.found.sort()).toEqual(['east', 'mid', 'west']);
    expect(r.live.mounds()).toEqual(['dug', 'dug', 'dug']);
    standAt(r, BP.START.x + 2.4, BP.START.z + 1.2);
    pressIt(r); // the east run: its mound is buried again, the rest stay dug
    expect(r.live.mounds()).toEqual(['dug', 'dug', 'buried']);
    let n = 0; while (r.live.mode === 'riding' && n++ < 600) r.tick();
    landed(r);
    const east = BP.MOUNDS[2];
    standAt(r, east.x + 2.2, east.z + 0.4);
    expect(r.prompts.promptAt(r.cat.position)).toBe('Dig');
    r.prompts.interact(); r.tick(); dig(r, 2.3);
    expect(r.live.found.sort()).toEqual(['east', 'mid', 'west']);
    r.live.dispose();
  });
  it('the dig never traps her: it holds no hook on her position, the stick is never taken, and getting on the board ends it', () => {
    const r = rig();
    r.tick(); atMound(r); pressIt(r);
    dig(r, 0.5);
    expect(r.player.halted ?? 0).toBeLessThanOrEqual(0);
    expect(r.session.perched).toBeNull();
    standAt(r, BP.START.x, BP.START.z + 1.5);
    r.prompts.promptAt(r.cat.position); r.prompts.interact(); r.tick(); landed(r);
    expect(r.live.digging).toBeNull();
    r.live.dispose();
  });
});

describe('Dune Oasis slide: the arbiter and the words', () => {
  it('lists the button\'s slots in the design\'s order: "Hop off" first, then boarding, then later slices\' slots, then the dig', () => {
    const r = rig();
    const calls = [];
    const later = { promptAt: () => { calls.push('later'); return null; }, interact: () => null };
    const prompts = createDunesPrompts(r.live, [later]);
    r.tick();
    standAt(r, m0Spot().x, m0Spot().z);
    expect(prompts.promptAt(r.cat.position)).toBe('Dig');
    expect(calls).toEqual(['later']); // (the later slot was asked before the dig)
    // a rider always gets "Hop off", even with a later slot that has something to say
    const talky = { promptAt: () => 'Talk', interact: () => 'talk' };
    standAt(r, BP.START.x, BP.START.z + 1.5);
    const p2 = createDunesPrompts(r.live, [talky]);
    expect(p2.promptAt(r.cat.position)).toBe('Slide down the middle'); // boarding comes before a later slot
    p2.interact(); r.tick(); landed(r);
    expect(p2.promptAt(r.cat.position)).toBe('Hop off');
    r.live.dispose();
    function m0Spot() { return { x: BP.MOUNDS[1].x + 2.2, z: BP.MOUNDS[1].z + 0.4 }; }
  });
  it('the lines are plain and the same in both word sets, with no banned word and no series word, and every id the code uses exists', () => {
    for (const id of Object.keys(BOARD_LINES)) {
      const on = phrase(id);
      expect(on, id).toBe(BOARD_LINES[id]);
      const off = withOffWords(() => phrase(id));
      expect(off, id).toBe(BOARD_LINES[id]);
      expect(withOffWords(() => bannedIn(off)), id).toBeNull();
      expect(/dark|lost forever|trapped|stuck|collapse|scary/i.test(BOARD_LINES[id]), id).toBe(false);
    }
    for (const r of BP.RUNS) expect(BOARD_LINES[r.line], r.id).toBeTruthy();
    for (const m of BP.MOUNDS) expect(BOARD_LINES[m.find], m.id).toBeTruthy();
    expect(Object.keys(BOARD_LINES).length).toBe(9);
  });
  it('the slide\'s sources read no clock and no random number, and put no player text into HTML', () => {
    for (const f of ['dunesboardplan', 'dunesboardparts', 'dunesboardlive', 'dunesboardwords']) {
      const src = readSource(`src/world/${f}.js`).replace(/^\s*\/\/.*$/gm, '');
      expect(src, f).not.toMatch(/Math\.random|Date\.now|performance\.now|innerHTML|insertAdjacentHTML|document\./);
    }
  });
  it('the slide adds no save key and no walk count (the board and the dig are the walk\'s own)', () => {
    for (const f of ['dunesboardplan', 'dunesboardparts', 'dunesboardlive', 'dunesboardwords']) expect(readSource(`src/world/${f}.js`), f).not.toMatch(/localStorage|progression|saveState|walks\./);
  });
});
