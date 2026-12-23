// The Dune Oasis contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout): the plan's numbers, the sand (never steeper than 30 degrees, rounded tops, flat places), the walk (never stuck: a flood and a walk simulation), the built place and
// its budget, the seams (the switch, the lazy download, no save change).
// Slice 2 (the slide): the board's plan (three runs and a fork off the crest, their mounds, the free hop-off spots), the pure ride, the live on a walk (boarding, the ride, hop-off, spray,
// co-walk, the dig), the arbiter and the words in both sets.
// Slice 3 (the life, without Sahar): the camels (their lines, one rig, the shade task, never at her), the wind in the plants, the glints and the blown sand, the lower rungs and reduced motion.
// Rows are added at the end of this file; the slice-1 rows above only changed where the place now has a life.
import { describe, it, expect, afterEach, beforeEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as P from '../src/world/dunesplan.js';
import * as BP from '../src/world/dunesboardplan.js';
import { SPECS, createPathRide, stepPath } from '../src/world/pathride.js';
import { applyPlan } from '../src/world/lively/plan.js'; import { PLAN as LIVELY } from '../src/world/lively/plans/dunes.js';
/** The solids the lively plan adds after the landing's own (stacks, then clusters). */
const WL = (/** @type {any[]} */ base) => /** @type {any[]} */ (applyPlan({ colliders: base }, LIVELY).colliders);
import { withOffWords, bannedIn } from './helpers/offwords.js';

stubCanvasDocument();
const { loadDunesStages } = await import('../src/world/dunesstages.js');
await loadDunesStages();
const { build } = await import('../src/world/dunes.js');
const { AREA_LOADERS, AREA_ENTRY_MODULES } = await import('../src/world/areas.js');
const { devWorldShortcut } = await import('../src/devworlds.js');
const { createGoals, GOAL_POOL, goalFits } = await import('../src/goals.js');
const { isWalkableAt } = await import('../src/player.js');
const { dunesOn, setDunes: setDunes_ } = await import('../src/dunesflag.js');
const { areaShown } = await import('../src/edition.js');
const { CATALOG } = await import('../src/progression.js');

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
    expect(area.colliders).toEqual(WL([...P.dunesColliders(), ...BP.boardColliders()])); // the landing's solids plus the slide's three mounds and the fork sign
    expect(area.waters).toEqual([]);
    expect(area.pois).toHaveLength(P.DUNES_POIS.length);
    expect(area.pois.length).toBeLessThan(5); // five or more would deal the daily race, which needs a course on the dunes
    expect(area.evening).toBe(true);
    expect(area.strayCap).toBe(LIVELY.strayCap); // the lively plan brings three friendly cats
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
    expect(tris).toBeLessThan(46000); // was 40000: the lively plan's small things measured 44724 (the camp, the finds and clusters)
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
  it('has a life of its own (the board and the dig, slice 2, and the camels, glints and blown sand in one group, slice 3; no Sahar or story yet) and disposes cleanly', () => {
    const s2 = new THREE.Scene();
    const life = area.life({ scene: s2, reducedMotion: false, tier: null });
    expect(s2.children.map((c) => c.name).sort()).toEqual(['dunes:board', 'dunes:digpieces', 'dunes:drift', 'dunes:fauna', 'dunes:grains', 'dunes:life', 'dunes:shrubs', 'dunes:tussock', 'natureground:dressing']); // (the nature kit's stones and tufts: the painted ground's rows, at the end of this file)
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
  it('has its catalog row (flag dunes, on for everyone) and no map place of its own; its story is walk-scoped (a row, saving nothing); its walk count is reserved (src/reservedplaces.js, save format 17); and the save is untouched', async () => {
    const { readFileSync } = await import('node:fs');
    const row = JSON.parse(readFileSync(new URL('../features/worlds/dunes.json', import.meta.url), 'utf8')).row;
    expect(row).toMatchObject({ budget: 'staged', gate: null, flag: 'dunes', storyPlace: true, storyRecord: 'dunes', walksKey: 'dunes', map: null });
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
  it('offers only errands that can be finished here (the lively plan adds finds, scenics, boxes and tips; no villagers)', () => {
    const a = build(new THREE.Scene());
    expect(GOAL_POOL.filter((g) => goalFits(g, a)).map((g) => g.type)).toEqual(expect.arrayContaining(['critter', 'friend', 'photo', 'treasure']));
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

// ---- slice 3 (life, without Sahar): the camels and their shade, the wind in the plants, the glints and blown sand --------------------------------
const CM = await import('../src/world/dunescamel.js');
const CP = await import('../src/world/dunescamelparts.js');
const LF = await import('../src/world/duneslife.js');
const SW = await import('../src/world/dunessway.js');
const solidsAll = () => [...P.dunesColliders(), ...BP.boardColliders()];
const lineSamples = (d, n = 40) => Array.from({ length: n + 1 }, (_, i) => CM.camelAt(d, i / n));
const lifeScene = () => { const sc = new THREE.Scene(); const a = build(sc); return { sc, a }; };
const runLife = (opts = {}) => { const { sc, a } = lifeScene(); const life = a.life({ scene: sc, reducedMotion: false, tier: null, ...opts }); return { sc, a, life, inner: life.life }; };
const awayFrom = (d, m) => ({ x: d.home.x + ((d.home.x - d.shade.x) / d.len) * m, z: d.home.z + ((d.home.z - d.shade.z) / d.len) * m });

describe('Dune Oasis life: the camels', () => {
  it('each camel lives on a line that is clear of every solid thing, every run and every hop-off spot, out of the water and in bounds', () => {
    expect(CM.CAMELS.length).toBe(CM.CAMEL_COUNTS.high);
    for (const d of CM.CAMELS) {
      expect(d.len, 'a real amble').toBeGreaterThan(4);
      for (const p of lineSamples(d)) {
        for (const c of solidsAll()) expect(Math.hypot(p.x - c.x, p.z - c.z) - c.r, `camel at ${p.x},${p.z} near a solid`).toBeGreaterThan(1.3); // (the camp's camel stands a body's length from its trough)
        expect(BP.runDist(p.x, p.z) - BP.BOARD_SPEC.laneHalf, 'a run').toBeGreaterThan(1.5);
        for (const h of BP.HOP_SPOTS) expect(Math.hypot(p.x - h.x, p.z - h.z), 'a hop-off spot').toBeGreaterThan(1.5);
        expect(P.inPool(p.x, p.z, 0.5)).toBe(false);
        expect(inside(p.x, p.z, 3)).toBe(true);
      }
    }
  });
  it('one rig: five meshes a camel, the same geometry objects in every camel, about 700 triangles each, only the blanket differs', () => {
    const { life, sc, inner } = runLife();
    const cs = inner.camels;
    expect(cs.length).toBe(3);
    const geoIds = (c) => c.rig.rig.children.map((m) => m.geometry.uuid).join();
    expect(cs.every((c) => c.rig.rig.children.length === 5)).toBe(true);
    expect(new Set(cs.map(geoIds)).size, 'one geometry set for all').toBe(1);
    const tris = CP.camelTriangles(CP.camelGeometries());
    expect(tris).toBeGreaterThan(300);
    expect(tris).toBeLessThanOrEqual(850);
    expect(new Set(cs.map((c) => c.rig.cloth.material.color.getHex())).size).toBe(3);
    life.dispose();
    expect(sc.getObjectByName('dunes:life')).toBeUndefined();
  });
  it('the shade task: she walks near and it goes to its shade and lies down; she goes far away and it gets up and goes home; no timeout, no press', () => {
    for (const d of CM.CAMELS) {
      const s = CM.camelState(d);
      const cat = awayFrom(d, 7); // 7 m from home on the side away from the shade
      for (let i = 0; i < 30 * 40; i++) CM.stepCamel(d, s, 1 / 30, cat);
      expect(s.u, 'at its shade').toBe(1);
      expect(s.lie, 'lying down').toBe(1);
      for (let i = 0; i < 30 * 600; i++) CM.stepCamel(d, s, 1 / 30, cat); // ten minutes: it stays
      expect(s.u).toBe(1);
      expect(s.lie).toBe(1);
      for (let i = 0; i < 30 * 40; i++) CM.stepCamel(d, s, 1 / 30, { x: 0, z: -40 });
      expect(s.u, 'home again').toBe(0);
      expect(s.lie).toBe(0);
      expect(Math.abs(Math.atan2(Math.sin(s.yaw - d.yaw), Math.cos(s.yaw - d.yaw)))).toBeLessThan(0.05);
    }
  });
  it('it never comes at her: a still cat anywhere on a grid round the camel never finds it closer than 2.5 m (or than she started); close up, it steps away', () => {
    for (const d of CM.CAMELS) {
      for (let gx = -12; gx <= 12; gx += 3) for (let gz = -12; gz <= 12; gz += 3) {
        const cat = { x: (d.home.x + d.shade.x) / 2 + gx, z: (d.home.z + d.shade.z) / 2 + gz };
        const s = CM.camelState(d);
        const d0 = Math.hypot(cat.x - d.home.x, cat.z - d.home.z);
        let least = d0;
        for (let i = 0; i < 30 * 45; i++) { CM.stepCamel(d, s, 1 / 30, cat); const p = CM.camelAt(d, s.u); least = Math.min(least, Math.hypot(cat.x - p.x, cat.z - p.z)); }
        expect(least, `cat ${gx},${gz}`).toBeGreaterThanOrEqual(Math.min(d0, CM.CAMEL.keep) - 1e-6);
      }
    }
    const d = CM.CAMELS[1]; const s = CM.camelState(d);
    const cat = { x: d.home.x + 1.6, z: d.home.z + 0.4 }; // beside the camel at home
    const before = Math.hypot(cat.x - d.home.x, cat.z - d.home.z);
    for (let i = 0; i < 30; i++) CM.stepCamel(d, s, 1 / 30, cat);
    const p = CM.camelAt(d, s.u);
    expect(Math.hypot(cat.x - p.x, cat.z - p.z)).toBeGreaterThanOrEqual(before - 1e-9);
  });
  it('the camp\'s camel drinks at the trough now and then (head down only while standing at home), the others do not; lying, the rig is lowered and the legs fold', () => {
    const d = CM.CAMELS[0]; const s = CM.camelState(d);
    let most = 0; let least = 1;
    for (let t = 0; t < 60; t += 0.25) { const p = CM.camelPose(d, s, t, 0); most = Math.max(most, p.neck); least = Math.min(least, p.neck); }
    expect(most).toBeGreaterThan(0.7);
    expect(least).toBeLessThan(0.2);
    for (let t = 0; t < 60; t += 0.25) expect(CM.camelPose(CM.CAMELS[1], CM.camelState(CM.CAMELS[1]), t, 1).neck).toBeLessThan(0.2);
    const { life, inner } = runLife();
    const c = inner.camels[0];
    Object.assign(c.state, { u: 1, want: 1, lie: 1, still: 9 });
    inner.update(1 / 30, 3, awayFrom(c.def, 7)); // (the cat is near, so it stays in its shade, lying)
    expect(c.rig.rig.position.y).toBeCloseTo(-CP.RIG.lieDrop, 1);
    expect(c.rig.legsL.scale.y).toBeCloseTo(CP.RIG.lieLegScale, 1);
    life.dispose();
  });
});

describe('Dune Oasis life: the wind, the glints and the blown sand', () => {
  it('the soft bucket carries a sway weight in 0..1: the palms\' fronds and the low plants move, the far buttes, the bare sand and the trunks do not', () => {
    const { sc } = lifeScene();
    const soft = sc.getObjectByName('dunes:soft');
    const w = soft.geometry.attributes.aSway;
    const pos = soft.geometry.attributes.position;
    expect(w.count).toBe(pos.count);
    let moving = 0; let outsideMoving = 0;
    for (let i = 0; i < w.count; i++) {
      const v = w.getX(i);
      expect(v >= 0 && v <= 1).toBe(true);
      if (v > 0) { moving++; if (!inside(pos.getX(i), pos.getZ(i))) outsideMoving++; }
    }
    expect(moving).toBeGreaterThan(500);
    expect(outsideMoving).toBe(0);
    expect(SW.swayWeight(60, 20, -50)).toBe(0); // a butte's top
    expect(SW.swayWeight(0, P.duneY(0, 35), 35)).toBe(0); // the bare court
    for (let i = 0; i < w.count; i++) { // nothing high moves unless it is a frond (near a palm's top) or a pennant
      if (w.getX(i) === 0 || pos.getY(i) - P.duneY(pos.getX(i), pos.getZ(i)) < 1.6) continue;
      const nearTop = P.PALMS.some((p) => Math.hypot(pos.getX(i) - p.x, pos.getZ(i) - p.z) < 6 + p.lean * p.h * P.LEAN_K);
      expect(nearTop || Math.abs(pos.getZ(i) - P.CAIRNS[0].z) < 0.4, `a high vertex at ${pos.getX(i)},${pos.getZ(i)} moves`).toBe(true);
    }
    expect(soft.material.customProgramCacheKey()).toBe('dunes-sway');
    expect(soft.userData.wind.uWindAmp.value).toBe(0); // still until the life runs
  });
  it('the life drives the wind (a gust that always stays in 0..1) and the glints twinkle; reduced motion holds all of it still', () => {
    for (let t = 0; t < 300; t += 0.7) { const g = SW.windAt(t); expect(g >= 0 && g <= 1).toBe(true); }
    const { sc, inner } = runLife();
    const wind = sc.getObjectByName('dunes:soft').userData.wind;
    inner.update(1 / 30, 4, { x: 0, z: 35 });
    expect(wind.uWindAmp.value).toBeGreaterThan(0.25);
    expect(wind.uWindT.value).toBe(4);
    const sizes = (t) => Array.from({ length: LF.GLINTS.high }, (_, i) => LF.glintAt(i, t).size);
    expect(sizes(0.3)).not.toEqual(sizes(2.9));
    for (let i = 0; i < LF.GLINTS.high; i++) { const g = LF.glintAt(i, 1.7); expect(P.inPool(g.x, g.z)).toBe(true); expect(g.size).toBeGreaterThan(0.05); }
    const still = runLife({ reducedMotion: true });
    still.inner.update(1 / 30, 4, { x: 0, z: 35 });
    expect(still.sc.getObjectByName('dunes:soft').userData.wind.uWindAmp.value).toBe(0);
    expect(still.inner.camels.every((c) => c.state.u === 0 && c.state.lie === 0)).toBe(true);
    const snap = () => Array.from(still.inner.motes.instanceMatrix.array);
    const a = snap();
    still.inner.update(1, 9, { x: -11, z: 17.8 });
    expect(snap()).toEqual(a);
    expect(Array.from({ length: LF.GLINTS.high }, (_, i) => LF.glintAt(i, 0, true).size)).toEqual(Array.from({ length: LF.GLINTS.high }, (_, i) => LF.glintAt(i, 77, true).size));
  });
  it('the blown sand stays low, inside the walk and over the sand, and fades at both ends of its drift', () => {
    for (let w = 0; w < LF.WISPS.high; w++) {
      for (let k = 0; k < LF.GRAINS_PER_WISP; k++) {
        for (let t = 0; t < 30; t += 0.37) {
          const g = LF.grainAt(w, k, t);
          expect(inside(g.x, g.z), `${g.x},${g.z}`).toBe(true);
          expect(g.y - P.duneY(g.x, g.z)).toBeGreaterThan(0);
          expect(g.y - P.duneY(g.x, g.z)).toBeLessThan(0.4);
          expect(g.size).toBeGreaterThanOrEqual(0);
          expect(g.size).toBeLessThan(0.25);
        }
      }
    }
  });
});

describe('Dune Oasis life: the lower rungs and the walk\'s hooks', () => {
  it('fewer camels, glints and sand on the lower rungs: three, two, one camels; the lite rung has no blown sand', () => {
    expect(LF.lifeRung(null)).toBe('high');
    expect(LF.lifeRung({ name: 'low' })).toBe('low');
    expect(LF.lifeRung({ shadows: false })).toBe('lite');
    const n = (tier) => { const r = runLife({ tier }); const o = { camels: r.inner.camels.length, motes: r.inner.motes.count }; r.inner.dispose(); return o; };
    expect(n(null)).toEqual({ camels: 3, motes: LF.GLINTS.high + LF.WISPS.high * LF.GRAINS_PER_WISP });
    expect(n({ name: 'low' })).toEqual({ camels: 2, motes: LF.GLINTS.low + LF.WISPS.low * LF.GRAINS_PER_WISP });
    expect(n({ name: 'lite', shadows: false })).toEqual({ camels: 1, motes: LF.GLINTS.lite });
  });
  it('the whole life stays small (under 2,900 triangles on the high rung), is never solid, and leaves the area\'s colliders as slice 2 had them', () => {
    const { a, inner } = runLife();
    let tris = 0;
    inner.group.traverse((o) => { if (o.isMesh) { const g = o.geometry; tris += ((g.index ? g.index.count : g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1); } });
    expect(tris).toBeLessThan(2900);
    expect(a.colliders.length).toBe(WL([...P.dunesColliders(), ...BP.boardColliders()]).length);
    inner.dispose();
  });
  it('three minutes with the cat wandering keep every number finite and the camels on their lines; dispose leaves nothing behind', () => {
    const { sc, life } = runLife();
    const cat = new THREE.Object3D();
    const cam = new THREE.PerspectiveCamera();
    let t = 0;
    for (let i = 0; i < 30 * 180; i++) {
      t += 1 / 30;
      cat.position.set(Math.sin(t * 0.13) * 30, 0, Math.cos(t * 0.11) * 30);
      life.update(1 / 30, t, cat.position, cam, null);
    }
    for (const c of life.life.camels) {
      for (const v of [c.rig.group.position.x, c.rig.group.position.y, c.rig.group.position.z, c.rig.group.rotation.y, c.rig.neck.rotation.x, c.rig.legsL.rotation.x]) expect(Number.isFinite(v)).toBe(true);
      const p = c.rig.group.position;
      expect(Math.min(...lineSamples(c.def, 80).map((q) => Math.hypot(q.x - p.x, q.z - p.z)))).toBeLessThan(0.1);
    }
    life.dispose();
    expect(sc.getObjectByName('dunes:life')).toBeUndefined();
  });
  it('the life reads no clock and no random number, has no words or presses, no save key, and puts no text into HTML', () => {
    for (const f of ['dunescamel', 'dunescamelparts', 'duneslife', 'dunessway']) {
      expect(readSource(`src/world/${f}.js`), f).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|localStorage|progression|saveState|walks\.|innerHTML|insertAdjacentHTML|phrase\(/);
    }
  });
});

// ---- slice 4 (the story): Sahar and the Cracked Jar ---------------------------------------------------------------------------------------------
const { setDunes } = await import('../src/dunesflag.js');
const { storyRow } = await import('../src/placestory/hook.js');
const { cardsNow, placeStoryCard } = await import('../src/placestory/cards.js');
const { DUNES_LINES } = await import('../src/placestory/dunes/words.js');
const { withPublicWords } = await import('./helpers/offwords.js');
const { start: startStory } = await import('../src/placestory/dunes/index.js');
const SP = await import('../src/placestory/dunes/spots.js');
const SR = await import('../src/placestory/dunes/rules.js');
const { dunesCue } = await import('../src/placestory/dunes/cue.js');
const { STORY_PLACE_IDS } = await import('../src/placestory/save.js');
const { getLedger, resetLedger } = await import('../src/answers/index.js');
const { mulberry32 } = await import('../src/rng.js');
const RUN_IDS = ['west', 'mid', 'east'];

/** A stand-in for the story host: records every way a story could write the save (there must be none), every line it says and the colliders it was given. */
function storyRig({ reduced = true, seed = 7, areaLife = null } = {}) {
  setDunes(true); // (the story starts only with ?dunes=1)
  const sc = new THREE.Scene();
  sc.fog = new THREE.Fog(0xf3dcae, 55, 190);
  const sun = new THREE.DirectionalLight(0xfff0d2, 0.72); const hemi = new THREE.HemisphereLight(0xd9e6f6, 0xdfb77a, 0.55);
  sc.add(sun, hemi);
  const cat = new THREE.Object3D();
  const writes = []; const said = []; const bursts = [];
  const colliders = [...P.dunesColliders(), ...BP.boardColliders()].map((c) => ({ ...c }));
  const never = (name) => (...args) => { writes.push([name, ...args]); return false; };
  const host = {
    place: 'dunes', resumed: false, marks: false, reducedMotion: reduced, scene: sc, cat, rng: mulberry32(seed),
    session: { fx: { burst: (p, c, n) => bursts.push([p, c, n]) }, areaLife },
    walk: { player: { halt() {} }, audio: { trill() {}, findChime() {}, chime() {}, peep() {}, tick() {}, landThump() {} } },
    ground: G, areaData: { colliders },
    add: (o) => { sc.add(o); return o; }, addCollider: (c) => { colliders.push(c); }, say: (t) => { said.push(t); },
    advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
  };
  return { host, sc, cat, writes, said, bursts, colliders, sun, hemi };
}
/** A board with the dig's three mounds, as the story reads it (found, riding, mounds). */
function fakeBoard() {
  const b = { found: [], riding: false, st: ['buried', 'buried', 'buried'], mounds: () => [...b.st], dig(i) { b.st[i] = 'dug'; b.found.push(RUN_IDS[i]); } };
  return b;
}
let clock = 0;
const sTick = (story, rig, secs = 0.1) => { for (let i = 0; i < Math.round(secs * 10); i++) story.update(0.1, (clock += 0.1), rig.cat.position); };
const goTo = (rig, p) => rig.cat.position.set(p.x, G.y(p.x, p.z), p.z);
const press = (story, rig) => { const line = story.prompt(rig.cat.position); story.interact(); sTick(story, rig, 0.1); return line; };
/** The metres of the shortest walk from a to b on the flood's grid (-1 when there is none). */
const metres = (a, b) => {
  const d = flood(...cell(a.x, a.z)); const [i, j] = cell(b.x, b.z); let best = -1;
  for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) { const v = d[(i + di) * nz + (j + dj)]; if (v >= 0 && (best < 0 || v < best)) best = v; }
  return best < 0 ? -1 : best * STEP;
};
const segmentsClear = (pts, margin) => {
  const bad = [];
  for (let k = 0; k + 1 < pts.length; k++) {
    const a = pts[k]; const b = pts[k + 1]; const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5);
    for (let i = 0; i <= n; i++) {
      const x = a.x + ((b.x - a.x) * i) / n; const z = a.z + ((b.z - a.z) * i) / n;
      for (const c of solidsAll()) if (Math.hypot(x - c.x, z - c.z) < c.r + margin) bad.push([x, z]);
    }
  }
  return bad;
};

describe('Dune Oasis story: the seams', () => {
  it('is behind ?dunes=1 and needs no new saved key: the id is already a reserved story record, and the story writes nothing', () => {
    const off = storyRig(); // (builds a rig with the switch on; it goes off for the next lines)
    setDunes(false);
    try {
      expect(Object.keys(cardsNow())).not.toContain('dunes'); // (no start card without the switch)
      expect(startStory(off.host)).toBeNull(); // (and no story: nothing drawn, nothing started)
      expect(off.sc.getObjectByName('dunes-story')).toBeUndefined();
    } finally { setDunes(null); }
    setDunes(true);
    try { expect(storyRow('dunes')).toBeTruthy(); expect(Object.keys(cardsNow())).toContain('dunes'); } finally { setDunes(null); }
    expect(STORY_PLACE_IDS).toContain('dunes');
    expect(readSource('src/reservedplaces.js')).toMatch(/'dunes'/);
    const src = ['index', 'scene', 'rules', 'cue', 'spots', 'shape', 'words'].map((f) => readSource(`src/placestory/dunes/${f}.js`)).join('\n');
    expect(src).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot|record)\b|savePlaceStory|writePlaceStory|localStorage|progression/);
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|new Date|innerHTML|insertAdjacentHTML/);
  });
  it('loads only as its own lazy chunk (the register\'s row), never in start-up', () => {
    expect(readSource('src/placestory/list.js')).toMatch(/dunes: \{\s*module: 'src\/placestory\/dunes\/index\.js',\s*load: \(\) => import\('\.\/dunes\/index\.js'\)/);
    expect(readSource('src/placestory/hook.js')).not.toMatch(/placestory\/dunes\/|from '\.\/dunes\//);
  });
  it('says its lines in plain words that are the same in both word sets, with nothing from the series, in the card too', () => {
    const ids = Object.keys(DUNES_LINES);
    expect(ids.length).toBeGreaterThanOrEqual(25);
    const family = ids.map((id) => phrase(id));
    expect(withOffWords(() => ids.map((id) => phrase(id)))).toEqual(family);
    expect(withPublicWords(() => ids.map((id) => phrase(id)))).toEqual(family);
    setDunes(true);
    let card;
    try { card = placeStoryCard('dunes', { placeStories: {} }, true); } finally { setDunes(null); }
    expect(card.title).toBe('Sahar and the Cracked Jar');
    expect(card.lines.length).toBeGreaterThanOrEqual(1); expect(card.lines.length).toBeLessThanOrEqual(4);
    for (const text of [...family, card.title, ...card.lines]) expect(bannedIn(text), text).toBeNull();
    for (const [id, text] of Object.entries(DUNES_LINES)) expect(text, id).toMatch(/^[A-Z]/);
    for (const text of family) expect(text.toLowerCase()).not.toMatch(/scary|afraid|scared|danger|hurt|monster|chase|dark|lost forever|trapped|stuck|collapse/);
    for (const id of ids.filter((k) => k.startsWith('dunes.prompt.'))) expect(DUNES_LINES[id], id).toMatch(/^E — /); // every usable thing says what to press
  });
  it('uses one name from another language, the spec\'s own (Sahar, "dawn"), and no real person, place or legend', () => {
    const lines = Object.values(DUNES_LINES).join(' ');
    expect(lines).toMatch(/Sahar/);
    const capitals = new Set([...lines.matchAll(/(?<=[a-z,;] )[A-Z][a-z]+/g)].map((m) => m[0])); // (a capital in the middle of a sentence is a name)
    for (const w of capitals) expect(['Sahar'], `an unexpected name: ${w}`).toContain(w);
    expect(readSource('src/placestory/dunes/index.js') + readSource('src/placestory/dunes/scene.js')).not.toMatch(/sahara|dubai|aladdin|arabian|lawrence|atreides|arrakis|genie|sultan/i);
  });
});

describe('Dune Oasis story: the places and the pure rules', () => {
  it('puts the springs on open, reachable sand, off the runs and the mounds and apart from each other; Sahar, her jar and the stone stand clear and reachable', () => {
    const fromCourt = flood(...cell(P.DUNES_SPAWN.x, P.DUNES_SPAWN.z));
    const reached = (p) => { const [i, j] = cell(p.x, p.z); for (let di = -2; di <= 2; di++) for (let dj = -2; dj <= 2; dj++) if (fromCourt[(i + di) * nz + (j + dj)] >= 0) return true; return false; };
    expect(SP.SPRINGS).toHaveLength(3);
    for (const s of SP.SPRINGS) {
      expect(inside(s.x, s.z, 2), `${s.x},${s.z}`).toBe(true);
      expect(isWalkableAt(area, s.x, s.z)).toBe(true);
      expect(reached(s), `${s.x},${s.z} reachable`).toBe(true);
      expect(slopeAt(s.x, s.z)).toBeLessThan(0.3);
      for (const c of solidsAll()) expect(Math.hypot(s.x - c.x, s.z - c.z), `${s.x},${s.z} vs a solid`).toBeGreaterThan(c.r + SP.SPRING_R + 0.5);
      for (const m of BP.MOUNDS) expect(Math.hypot(s.x - m.x, s.z - m.z)).toBeGreaterThan(8);
      expect(BP.runDist(s.x, s.z) - BP.BOARD_SPEC.laneHalf).toBeGreaterThan(2);
      expect(P.inPool(s.x, s.z, 2)).toBe(false);
    }
    for (const [i, a] of SP.SPRINGS.entries()) for (const b of SP.SPRINGS.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(30);
    const fire = SP.FIRE_AT;
    expect(Math.hypot(SP.SAHAR.x - fire.x, SP.SAHAR.z - fire.z)).toBeGreaterThan(2);
    for (const [p, r] of [[SP.SAHAR, SP.SAHAR_R], [SP.JAR, SP.JAR_R], [SP.STONE, SP.STONE_R]]) {
      expect(isWalkableAt(area, p.x, p.z)).toBe(true);
      expect(reached(p)).toBe(true);
      for (const c of solidsAll()) expect(Math.hypot(p.x - c.x, p.z - c.z), `${p.x},${p.z}`).toBeGreaterThan(c.r + r + 0.6);
    }
    expect(Math.hypot(SP.SAHAR.x - SP.JAR.x, SP.SAHAR.z - SP.JAR.z)).toBeGreaterThan(SP.SAHAR_R + SP.JAR_R + 0.4);
    expect(slopeAt(SP.STONE.x, SP.STONE.z)).toBeLessThan(0.1); // (on the top of its dune)
    expect(Math.hypot(SP.SAHAR.x - SP.SPRINGS[0].x, SP.SAHAR.z - SP.SPRINGS[0].z)).toBeGreaterThan(15); // (the first spring is a walk, not a step)
  });
  it('keeps the paw prints, Sahar\'s way and the camel\'s way off every solid thing, and the prints lead from the camp to the first spring', () => {
    expect(segmentsClear(SP.TRAIL, 0.6)).toEqual([]);
    expect(segmentsClear([SP.SAHAR, ...SP.EXIT], 0.6)).toEqual([]);
    expect(segmentsClear([CM.CAMELS[0].home, ...SP.CAMEL_JOIN, ...SP.EXIT.slice(2)], 0.6)).toEqual([]);
    expect(Math.hypot(SP.TRAIL[0].x - SP.SAHAR.x, SP.TRAIL[0].z - SP.SAHAR.z)).toBeLessThan(4);
    expect(SP.TRAIL[SP.TRAIL.length - 1]).toEqual(SP.SPRINGS[0]);
    expect(SP.EXIT[SP.EXIT.length - 1].x).toBeLessThan(B.minX - 8); // (over the far dunes)
  });
  it('steps the beats in order and no further: spring by spring, then the mended jar, then dawn; springs come in turn', () => {
    const f = (springs, mended = false) => ({ springs, mended });
    expect(SR.beatAfter(SR.BEAT.CRACK, f(0))).toBe(SR.BEAT.CRACK);
    expect(SR.beatAfter(SR.BEAT.CRACK, f(1))).toBe(SR.BEAT.SHADOW);
    expect(SR.beatAfter(SR.BEAT.SHADOW, f(1))).toBe(SR.BEAT.SHADOW);
    expect(SR.beatAfter(SR.BEAT.SHADOW, f(2))).toBe(SR.BEAT.STAR);
    expect(SR.beatAfter(SR.BEAT.STAR, f(3))).toBe(SR.BEAT.MEND);
    expect(SR.beatAfter(SR.BEAT.MEND, f(3))).toBe(SR.BEAT.MEND);
    expect(SR.beatAfter(SR.BEAT.MEND, f(3, true))).toBe(SR.BEAT.DAWN);
    expect(SR.beatAfter(SR.BEAT.DAWN, f(3, true))).toBe(SR.BEAT.DAWN);
    expect([0, 1, 2, 3].map(SR.openSpring)).toEqual([0, 1, 2, -1]);
    expect(SR.jarMended(3, 2)).toBe(false); expect(SR.jarMended(2, 3)).toBe(false); expect(SR.jarMended(3, 3)).toBe(true);
    expect(SR.nudgeDue(SR.NUDGE_S - 1)).toBe(false); expect(SR.nudgeDue(SR.NUDGE_S)).toBe(true);
  });
  it('has the sky\'s three looks (and dawn), eased by the beat: never dark (sun and sky light stay over half, the fog far over 100 m), the star only at dusk, instant under reduced motion', () => {
    expect([0, 1, 2, 3, 3].map((b, i) => SR.levelOf(i))).toEqual([0, 1, 2, 2, 3]); // (beats 0-4: the jar being mended is still dusk)
    const n = SR.LOOKS.length;
    expect(n).toBe(4);
    for (let l = 0; l <= 3; l += 0.25) {
      const L = SR.lookAt(l);
      expect(L.sunMul).toBeGreaterThanOrEqual(0.55); expect(L.hemiMul).toBeGreaterThanOrEqual(0.7); expect(L.fogMul * 190).toBeGreaterThan(100);
      expect(L.domeA).toBeLessThanOrEqual(0.85);
    }
    expect(SR.lookAt(0)).toMatchObject({ domeA: 0, star: 0, fogK: 0, sunMul: 1 });
    expect(SR.lookAt(2).star).toBe(1);
    expect(SR.lookAt(1).star).toBe(0);
    expect(SR.hexMix(0x000000, 0xffffff, 0.5)).toBe(0x808080);
    let l = 0; let secs = 0;
    while (l < 2 && secs < 100) { l = SR.easeLevel(l, 2, 0.1); secs += 0.1; }
    expect(secs).toBeCloseTo(2 * SR.LOOK_S, 0);
    expect(SR.easeLevel(0, 3, 0.1, true)).toBe(3);
    expect(SR.easeLevel(2, 0, 0.1)).toBeLessThan(2);
  });
  it('points the guide star at the third spring from wherever she stands, low, and lifts it overhead as she comes close', () => {
    for (const [x, z] of [[0, 35], [-30, -20], [20, 0], [40, 10]]) {
      const d = SR.starDir({ x, z }, SP.SPRINGS[2], SP.STAR);
      expect(Math.hypot(d.x, d.y, d.z)).toBeCloseTo(1, 5);
      expect(d.y).toBeCloseTo(Math.sin(SP.STAR.elev), 5);
      const az = Math.atan2(SP.SPRINGS[2].z - z, SP.SPRINGS[2].x - x);
      expect(Math.atan2(d.z, d.x)).toBeCloseTo(az, 5);
    }
    expect(SR.starDir({ x: SP.SPRINGS[2].x - 1, z: SP.SPRINGS[2].z }, SP.SPRINGS[2], SP.STAR).y).toBeGreaterThan(0.85);
  });
  it('chooses the scratch-here patches from a seeded stream: five on open sand, the same for the same seed, different for another', () => {
    const open = (x, z) => solidsAll().every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + SP.PATCHES.fromSolid) && slopeAt(x, z) <= SP.PATCHES.maxSlope;
    const pick = (seed) => SR.patchSpots(mulberry32(seed), B, open, SP.MOUND_AT, SP.PATCHES);
    const a = pick(11);
    expect(a).toHaveLength(SP.PATCHES.count);
    expect(pick(11)).toEqual(a);
    expect(pick(12)).not.toEqual(a);
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const ps = pick(seed);
      expect(ps).toHaveLength(SP.PATCHES.count);
      for (const p of ps) {
        expect(inside(p.x, p.z, SP.PATCHES.margin - 0.01)).toBe(true);
        expect(isWalkableAt(area, p.x, p.z)).toBe(true);
        expect(metres(P.DUNES_SPAWN, p), `${p.x},${p.z}`).toBeGreaterThanOrEqual(0);
        for (const m of SP.MOUND_AT) expect(Math.hypot(p.x - m.x, p.z - m.z)).toBeGreaterThanOrEqual(SP.PATCHES.fromMound);
        for (const o of ps) if (o !== p) expect(Math.hypot(p.x - o.x, p.z - o.z)).toBeGreaterThanOrEqual(SP.PATCHES.fromEachOther);
      }
    }
  });
  it('walks a path by distance: the start, the corners, the end (and the way it faces)', () => {
    const path = [{ x: 0, z: 0 }, { x: 0, z: 10 }, { x: 10, z: 10 }];
    expect(SR.pathLength(path)).toBe(20);
    expect(SR.along(path, 0)).toMatchObject({ x: 0, z: 0, end: false });
    expect(SR.along(path, 5)).toMatchObject({ x: 0, z: 5, yaw: 0 });
    expect(SR.along(path, 15)).toMatchObject({ x: 5, z: 10 });
    expect(SR.along(path, 15).yaw).toBeCloseTo(Math.PI / 2, 5);
    expect(SR.along(path, 99)).toMatchObject({ x: 10, z: 10, end: true });
  });
});

describe('Dune Oasis story: on a walk', () => {
  /** The whole story with a fake stick: the legs are the flood's shortest walks at 3 m/s and a third slower in soft sand. */
  function playThrough({ giveEarly = false, reduced = true } = {}) {
    const board = fakeBoard();
    const { inner } = runLife();
    const rig = storyRig({ reduced, areaLife: { board, life: inner } });
    const story = startStory(rig.host);
    resetLedger();
    let fake = 0; let at = P.DUNES_SPAWN;
    const beats = [story.beat];
    const note = () => { if (beats[beats.length - 1] !== story.beat) beats.push(story.beat); };
    const leg = (to0) => { const to = typeof to0 === 'number' ? { x: SP.MOUND_AT[to0].x + 2.2, z: SP.MOUND_AT[to0].z + 0.4 } : to0; const m = metres(at, to); expect(m, `${at.x},${at.z} to ${to.x},${to.z}`).toBeGreaterThanOrEqual(0); const s = m / (3 * 0.65); sTick(story, rig, Math.min(s, 30)); fake += s; goTo(rig, to); at = to; sTick(story, rig, 0.1); note(); };
    goTo(rig, at);
    expect(rig.said).toHaveLength(1); // the first line only: nothing about what is to come
    const sahar = { x: SP.SAHAR.x + 1.2, z: SP.SAHAR.z + 1.2 };
    leg(sahar);
    expect(press(story, rig)).toBe('E — Talk to Sahar');
    expect(getLedger().count).toBe(1);
    if (giveEarly) { for (let i = 0; i < 3; i++) { leg(i); board.dig(i); sTick(story, rig, 0.2); } leg(sahar); expect(press(story, rig)).toBe('E — Give Sahar the jar pieces'); expect(story.given).toBe(3); expect(story.mended).toBe(false); }
    for (let k = 0; k < 3; k++) {
      leg(SP.SPRINGS[k]);
      expect(story.springs).toBe(k + 1);
      expect(story.scene.springs.geometry.drawRange.count).toBe((k + 1) * 144);
    }
    expect(story.beat).toBe(SR.BEAT.MEND);
    if (!giveEarly) {
      for (let i = 0; i < 3; i++) { leg(i); board.dig(i); sTick(story, rig, 0.2); if (i === 0) { leg(sahar); expect(press(story, rig)).toBe('E — Give Sahar the jar piece'); expect(story.given).toBe(1); leg(1); } }
      leg(sahar);
      expect(press(story, rig)).toBe('E — Give Sahar the jar pieces');
    }
    expect(story.given).toBe(3);
    sTick(story, rig, 0.2); note();
    return { story, rig, board, inner, beats, fake, note };
  }
  it('can be played from the start to the dawn: every beat is reachable in order, within bounded fake time, with nothing saved; the group goes away on dispose', () => {
    const { story, rig, beats, fake } = playThrough();
    expect(beats).toEqual([SR.BEAT.CRACK, SR.BEAT.SHADOW, SR.BEAT.STAR, SR.BEAT.MEND, SR.BEAT.DAWN]);
    sTick(story, rig, 90);
    expect(story.gone).toBe(true);
    expect(fake).toBeLessThan(600);
    expect(rig.writes).toEqual([]);
    expect(rig.said.length).toBeGreaterThanOrEqual(8);
    expect(rig.sc.getObjectByName('dunes-story')).toBeTruthy();
    story.dispose();
    expect(rig.writes).toEqual([]);
  });
  it('can be played with the jar\'s pieces brought first: they are kept, and the jar is mended the moment the third spring is found', () => {
    const { story, beats } = playThrough({ giveEarly: true });
    expect(beats).toContain(SR.BEAT.DAWN);
    expect(story.mended).toBe(true);
    story.dispose();
  });
  it('lights each spring when its turn comes, and a wanderer onto a later one finds nothing yet', () => {
    const rig = storyRig({ areaLife: { board: fakeBoard() } });
    const story = startStory(rig.host);
    goTo(rig, SP.SPRINGS[2]); sTick(story, rig, 1);
    goTo(rig, SP.SPRINGS[1]); sTick(story, rig, 1);
    expect(story.springs).toBe(0);
    expect(story.beat).toBe(SR.BEAT.CRACK);
    goTo(rig, { x: SP.SPRINGS[0].x + SR.FIND_R - 0.3, z: SP.SPRINGS[0].z }); sTick(story, rig, 0.2);
    expect(story.springs).toBe(1);
    expect(story.scene.prints.visible).toBe(false); // (the prints have done their work)
    expect(story.scene.shadow.visible).toBe(true);
    story.dispose();
  });
  it('eases the sky with the beats (noon, afternoon, dusk, dawn) and puts the walk\'s own fog, sun and sky back on dispose', () => {
    const rig = storyRig({ reduced: false, areaLife: { board: fakeBoard() } });
    const was = { near: rig.sc.fog.near, far: rig.sc.fog.far, fog: rig.sc.fog.color.getHex(), sun: rig.sun.intensity, sunC: rig.sun.color.getHex(), hemi: rig.hemi.intensity, hemiC: rig.hemi.color.getHex() };
    const story = startStory(rig.host);
    const seen = [];
    for (let k = 0; k < 3; k++) {
      goTo(rig, SP.SPRINGS[k]); sTick(story, rig, 0.2);
      if (k < 2) expect(story.level, 'eases, not at once').toBeLessThan(k + 1);
      sTick(story, rig, SR.LOOK_S + 0.5);
      expect(story.level).toBeCloseTo([1, 2, 2][k], 6); // (the jar being mended is still dusk)
      seen.push([rig.sc.fog.far, rig.sun.intensity]);
    }
    expect(seen[0][0]).toBeLessThan(was.far); expect(seen[1][0]).toBeLessThan(seen[0][0]);
    expect(seen[2][1]).toBeLessThan(was.sun);
    expect(seen[2][1]).toBeGreaterThan(was.sun * 0.55 - 1e-9);
    expect(story.scene.star.visible).toBe(true);
    story.dispose();
    expect(rig.sc.fog.near).toBe(was.near); expect(rig.sc.fog.far).toBe(was.far); expect(rig.sc.fog.color.getHex()).toBe(was.fog);
    expect(rig.sun.intensity).toBe(was.sun); expect(rig.sun.color.getHex()).toBe(was.sunC); expect(rig.hemi.intensity).toBe(was.hemi); expect(rig.hemi.color.getHex()).toBe(was.hemiC);
  });
  it('helps after a quiet while at every beat: a line and a beam over what is wanted, and the beam goes when she makes progress', () => {
    const board = fakeBoard();
    const rig = storyRig({ areaLife: { board } });
    const story = startStory(rig.host);
    goTo(rig, P.DUNES_SPAWN);
    const before = rig.said.length;
    sTick(story, rig, SR.NUDGE_S - 2);
    expect(rig.said.length).toBe(before);
    sTick(story, rig, 3);
    expect(rig.said.length).toBe(before + 1);
    expect(rig.said[before]).toBe(phrase('dunes.nudge.0'));
    expect(story.scene.beam.visible).toBe(true);
    expect(story.scene.beam.position.x).toBeCloseTo(SP.SPRINGS[0].x, 3);
    goTo(rig, SP.SPRINGS[0]); sTick(story, rig, 0.2);
    expect(story.scene.beam.visible).toBe(false);
    sTick(story, rig, SR.NUDGE_S + 1);
    expect(rig.said.at(-1)).toBe(phrase('dunes.nudge.1'));
    goTo(rig, SP.SPRINGS[1]); sTick(story, rig, 0.2); sTick(story, rig, SR.NUDGE_S + 1);
    expect(rig.said.at(-1)).toBe(phrase('dunes.nudge.2'));
    goTo(rig, SP.SPRINGS[2]); sTick(story, rig, 0.2); sTick(story, rig, SR.NUDGE_S + 1);
    expect(rig.said.at(-1)).toBe(phrase('dunes.nudge.3')); // (no piece dug yet: the slide and the dig)
    expect(story.scene.beam.position.x).toBeCloseTo(SP.MOUND_AT[0].x, 3);
    board.dig(1);
    goTo(rig, P.DUNES_SPAWN); sTick(story, rig, SR.NUDGE_S + 1);
    expect(rig.said.at(-1)).toBe(phrase('dunes.nudge.3b')); // (a piece in hand: take it to Sahar)
    expect(story.scene.beam.position.x).toBeCloseTo(SP.SAHAR.x, 3);
    story.dispose();
  });
  it('answers every press: Sahar\'s talk, her thanks for a piece, a dig and its find each add one answer, and every offer says what to press', () => {
    const board = fakeBoard();
    const rig = storyRig({ areaLife: { board } });
    const story = startStory(rig.host);
    resetLedger();
    goTo(rig, { x: SP.SAHAR.x + 1.5, z: SP.SAHAR.z });
    const lines = [];
    lines.push(press(story, rig)); expect(getLedger().count).toBe(1); expect(getLedger().lastKind).toBe('look');
    expect(getLedger().lastLine).toBe(phrase('dunes.talk.0'));
    board.dig(0);
    lines.push(press(story, rig)); expect(getLedger().count).toBe(2); expect(getLedger().lastKind).toBe('give');
    expect(rig.said.at(-1)).toBe(phrase('dunes.story.give'));
    expect(story.given).toBe(1);
    for (const l of lines) expect(l).toMatch(/^E — /);
    // nothing offered away from Sahar and the patches; nothing offered while she rides
    goTo(rig, SP.SPRINGS[1]);
    expect(story.prompt(rig.cat.position)).toBeNull();
    goTo(rig, { x: SP.SAHAR.x + 1.5, z: SP.SAHAR.z });
    board.riding = true;
    expect(story.prompt(rig.cat.position)).toBeNull();
    board.riding = false;
    expect(story.prompt(rig.cat.position)).toBe('E — Talk to Sahar');
    story.dispose();
  });
  it('lets her scratch a patch: about two seconds of sand, then one gentle find; a second press gives nothing more; walking off stops it; the patches are the same for the same seed', () => {
    const rig = storyRig({ seed: 31, areaLife: { board: fakeBoard() } });
    const story = startStory(rig.host);
    const again = startStory(storyRig({ seed: 31, areaLife: { board: fakeBoard() } }).host);
    expect(again.patches).toEqual(story.patches);
    again.dispose();
    expect(story.patches).toHaveLength(SP.PATCHES.count);
    const p = story.patches[0];
    goTo(rig, { x: p.x + 1.5, z: p.z });
    expect(story.prompt(rig.cat.position)).toBe('E — Dig here');
    resetLedger();
    story.interact(); sTick(story, rig, 1);
    expect(story.digging).toBeTruthy();
    expect(story.prompt(rig.cat.position)).toBeNull(); // (while she digs there is nothing to press)
    expect(story.patches[0].dug).toBe(false);
    goTo(rig, { x: p.x + 20, z: p.z }); sTick(story, rig, 0.5);
    expect(story.digging).toBeNull();
    expect(story.patches[0].dug).toBe(false); // (she walked off: nothing found, nothing lost)
    goTo(rig, { x: p.x + 1.5, z: p.z });
    expect(press(story, rig)).toBe('E — Dig here');
    sTick(story, rig, SP.PATCHES.secs + 0.5);
    expect(story.patches[0].dug).toBe(true);
    expect(getLedger().lastKind).toBe('success');
    expect(Object.values(DUNES_LINES).filter((t) => t === getLedger().lastLine)).toHaveLength(1);
    expect(story.prompt(rig.cat.position)).toBeNull(); // (a dug patch is not offered again: one find only)
    expect(story.patches.filter((q) => q.dug)).toHaveLength(1);
    story.dispose();
  });
  it('ends at dawn: Sahar takes the jar and walks off by the camp\'s north gap, the camp\'s camel follows over the far dunes, nothing is left to walk into, and the camel is given back on dispose', () => {
    const { story, rig, inner } = playThrough({ reduced: false });
    expect(story.dawn).toBeTruthy();
    expect(story.gone).toBe(false);
    const camel = inner.camels[0];
    const start = { x: camel.pos.x, z: camel.pos.z };
    sTick(story, rig, SR.DAWN_WALK_S + 1);
    expect(story.scene.sahar.position.distanceTo(new THREE.Vector3(SP.SAHAR.x, story.scene.sahar.position.y, SP.SAHAR.z))).toBeGreaterThan(0.5); // (she has set off)
    expect(story.scene.sahar.children.includes(story.scene.jar)).toBe(true); // (the jar is in her arms)
    expect(rig.colliders.filter((c) => c.r === 0)).toHaveLength(0);
    let n = 0;
    while (!story.gone && n++ < 1200) sTick(story, rig, 0.5);
    expect(story.gone).toBe(true);
    sTick(story, rig, SR.LOOK_S + 1);
    expect(story.level).toBeCloseTo(3, 6);
    expect(story.scene.sahar.visible).toBe(false);
    expect(camel.rig.group.visible).toBe(false);
    expect(rig.colliders.filter((c) => c.r === 0)).toHaveLength(2); // (Sahar and her jar: the camp is open; the stone stays)
    expect(Math.hypot(start.x - camel.pos.x, start.z - camel.pos.z)).toBeGreaterThan(20);
    expect(rig.said.at(-1)).toBe(phrase('dunes.story.dawn'));
    expect(story.prompt({ x: SP.SAHAR.x + 1, z: SP.SAHAR.z })).toBeNull();
    story.dispose();
    expect(camel.led).toBeNull();
    expect(camel.rig.group.visible).toBe(true);
  });
  it('under reduced motion the dawn comes at once: the caravan is away, the sky is dawn, the camel is put away', () => {
    const { story, rig, inner } = playThrough();
    expect(story.gone).toBe(true);
    expect(story.level).toBe(3);
    expect(inner.camels[0].rig.group.visible).toBe(false);
    expect(rig.said.at(-1)).toBe(phrase('dunes.story.dawn'));
    story.dispose();
  });
  it('plays with the real dig: three digs at the slides\' feet bring up three pieces that Sahar takes (the board\'s own found list, riding and mounds)', () => {
    const r = rig();
    r.tick();
    for (const m of BP.MOUNDS) { standAt(r, m.x + 2.2, m.z + 0.4); expect(pressIt(r)).toBe('Dig'); for (let i = 0; i < 80; i++) r.tick(); }
    expect(r.live.found).toHaveLength(3);
    const srig = storyRig({ areaLife: { board: r.live, life: null } });
    const story = startStory(srig.host);
    goTo(srig, { x: SP.SAHAR.x + 1.5, z: SP.SAHAR.z });
    expect(press(story, srig)).toBe('E — Give Sahar the jar pieces');
    expect(story.given).toBe(3);
    story.dispose();
    r.live.dispose();
  });
  it('asks the cue marks for the right goal at each beat', () => {
    const f = (o) => ({ beat: 0, held: 0, given: 0, mounds: RUN_IDS, ...o });
    expect(dunesCue(f({ beat: SR.BEAT.CRACK }))).toMatchObject({ key: 'dunes-prints', goal: { x: SP.SPRINGS[0].x, z: SP.SPRINGS[0].z } });
    expect(dunesCue(f({ beat: SR.BEAT.SHADOW }))).toMatchObject({ key: 'dunes-shadow', goal: { x: SP.SPRINGS[1].x } });
    expect(dunesCue(f({ beat: SR.BEAT.STAR }))).toMatchObject({ key: 'dunes-star', goal: { x: SP.SPRINGS[2].x } });
    expect(dunesCue(f({ beat: SR.BEAT.MEND, held: 1 }))).toMatchObject({ goal: { x: SP.SAHAR.x } });
    expect(dunesCue(f({ beat: SR.BEAT.MEND, mounds: ['east'] }))).toMatchObject({ goal: { x: SP.MOUND_AT[2].x } });
    expect(dunesCue(f({ beat: SR.BEAT.MEND, given: 3 }))).toBeNull();
    expect(dunesCue(f({ beat: SR.BEAT.DAWN }))).toBeNull();
  });
  it('says what to do at every open step (play-test 2026-12-22): an action word first, and the thing and where in plain words', () => {
    const f = (o) => ({ beat: 0, held: 0, given: 0, mounds: RUN_IDS, ...o });
    for (const o of [{ beat: SR.BEAT.CRACK }, { beat: SR.BEAT.SHADOW }, { beat: SR.BEAT.STAR }, { beat: SR.BEAT.MEND, held: 1 }, { beat: SR.BEAT.MEND }]) {
      expect(dunesCue(f(o)).cueText, JSON.stringify(o)).toMatch(/^(Follow|Walk|Take|Slide|Dig)\b.{12,}/);
    }
  });
  it('leads the prints step along the trail and the shadow step by the tall stone, and says which way (play-test 15)', async () => {
    const f = (o) => ({ beat: 0, held: 0, given: 0, mounds: RUN_IDS, ...o });
    const prints = dunesCue(f({ beat: SR.BEAT.CRACK })), shadow = dunesCue(f({ beat: SR.BEAT.SHADOW }));
    expect(prints.via).toEqual(SP.TRAIL.slice(0, -1).map((p) => ({ x: p.x, z: p.z })));
    expect(prints.cueText).toMatch(/\bwest\b/);
    expect(shadow.via).toEqual({ x: SP.STONE.x, z: SP.STONE.z });
    expect(shadow.cueText).toMatch(/tall stone.*north-east of the tents.*north/);
    expect(SP.STONE.x).toBeGreaterThan(SP.SAHAR.x); // (east of the camp: the words say so; north is -z)
    expect(SP.STONE.z).toBeLessThan(SP.SAHAR.z);
    expect(SP.SPRINGS[1].z).toBeLessThan(SP.STONE.z);
    const { keySniff } = await import('../src/game/autosniff.js');
    const toasts = [];
    const session = { cat: { position: { x: 0, y: 0, z: 0 }, userData: {} }, scent: { sniff: () => null }, story: { cue: () => prints } };
    keySniff(session, (m) => toasts.push(m));
    expect(toasts).toEqual([`Nothing on the breeze. ${prints.cueText}.`]); // (a sniff that finds nothing says what the step wants, not a dead end)
    keySniff({ ...session, story: null }, (m) => toasts.push(m));
    expect(toasts[1]).toBe('Nothing on the breeze.');
  });
  it('shows that the story ends: state.told is false until the dawn line is said, then true', () => {
    const rig = storyRig({ areaLife: { board: fakeBoard() } });
    const story = startStory(rig.host);
    expect(story.state.told).toBe(false);
    story.dispose();
    const { story: played } = playThrough();
    expect(played.state.told).toBe(true);
    played.dispose();
  });
  it('stays small: a handful of flat things and two small shapes, nothing that casts a shadow, under 3,000 triangles', () => {
    const rig = storyRig({ areaLife: { board: fakeBoard() } });
    const story = startStory(rig.host);
    const root = rig.sc.getObjectByName('dunes-story');
    let meshes = 0; let tris = 0; let casters = 0;
    root.traverse((o) => {
      if (!(o.isMesh || o.isPoints)) return;
      meshes++;
      if (o.isMesh) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
      if (o.castShadow) casters++;
    });
    expect(meshes).toBeLessThanOrEqual(11);
    expect(tris).toBeLessThan(3000);
    expect(casters).toBe(0);
    story.dispose();
  });
});

describe('Dune Oasis story: the camel\'s lead (slice 3\'s life, one small hook)', () => {
  it('walks a led camel where it is told with its legs swinging, puts it away when told, and gives it back to its own ways on null', () => {
    const { inner } = runLife();
    const c = inner.camels[0];
    const cat = new THREE.Vector3(0, 0, 35);
    expect(inner.lead(0, { x: -20, z: 8, yaw: 1, walking: true })).toBe(true);
    for (let i = 0; i < 30; i++) inner.update(0.1, i * 0.1, cat);
    expect(c.rig.group.position.x).toBeCloseTo(-20, 5); expect(c.rig.group.position.z).toBeCloseTo(8, 5);
    expect(c.rig.group.rotation.y).toBeCloseTo(1, 5);
    expect(c.state.gait).toBeGreaterThan(1);
    expect(Math.abs(c.rig.legsL.rotation.x)).toBeGreaterThan(0.01);
    inner.lead(0, { x: -60, z: -5, yaw: 1, walking: false, hidden: true });
    expect(c.rig.group.visible).toBe(false);
    inner.lead(0, null);
    expect(c.rig.group.visible).toBe(true);
    for (let i = 0; i < 30; i++) inner.update(0.1, 3 + i * 0.1, cat);
    expect(Math.hypot(c.rig.group.position.x - CM.CAMELS[0].home.x, c.rig.group.position.z - CM.CAMELS[0].home.z)).toBeLessThan(0.1);
    expect(inner.lead(9, null)).toBe(false);
  });
});

describe('Dune Oasis: the switch (on for everyone; ?dunes=0 turns it off)', () => {
  const at = (/** @type {string} */ search) => { globalThis.location = /** @type {Location} */ (/** @type {unknown} */ ({ search })); };
  beforeEach(() => { delete (/** @type {any} */ (globalThis)).location; setDunes_(null); });
  afterEach(() => { delete (/** @type {any} */ (globalThis)).location; setDunes_(null); });
  it('on by default in a browser-like address; ?dunes=0 turns it off; no address bar (node) stays off', () => {
    at(''); expect(dunesOn()).toBe(true);
    at('?dunes=1'); expect(dunesOn()).toBe(true);
    at('?dunes=0'); expect(dunesOn()).toBe(false);
    delete (/** @type {any} */ (globalThis)).location; expect(dunesOn()).toBe(false);
  });
  it('a forced value (setDunes) wins over the address bar, both ways', () => {
    at(''); setDunes_(false); expect(dunesOn()).toBe(false);
    at('?dunes=0'); setDunes_(true); expect(dunesOn()).toBe(true);
  });
  it('the catalog row follows the switch', () => {
    setDunes_(true); expect(areaShown(CATALOG.areas.dunes)).toBe(true);
    setDunes_(false); expect(areaShown(CATALOG.areas.dunes)).toBe(false);
  });
});

describe('Dune Oasis beauty pass: rock and bark (src/world/dunesrock.js)', () => {
  const makeKit = () => { const geos = []; return { geos, kit: { put: (key, mat, g) => geos.push({ key, g }) } }; };
  const tris = (geos) => geos.reduce((a, { g }) => a + g.attributes.position.count / 3, 0);
  const drawAll = async () => {
    const R = await import('../src/world/dunesrock.js');
    const { geos, kit } = makeKit();
    R.drawButtes(kit, { paint: null }); R.drawBoulders(kit, { paint: null }); R.drawGate(kit, { paint: null });
    R.palmBark(kit, { paint: null }, { x: 1, z: 2 }, Array.from({ length: 9 }, (_, i) => [1 + i * 0.05, i * 0.7, 2]));
    return geos;
  };
  it('draws the same stone every time (same seed, same triangles, same colours)', async () => {
    const a = await drawAll(); const b = await drawAll();
    expect(a.length).toBe(b.length);
    for (let i = 0; i < a.length; i++) {
      expect(Array.from(a[i].g.attributes.position.array)).toEqual(Array.from(b[i].g.attributes.position.array));
      expect(Array.from(a[i].g.attributes.color.array)).toEqual(Array.from(b[i].g.attributes.color.array));
    }
  });
  it('stays small, adds no mesh of its own (kit buckets only), and every piece merges (position, normal, uv, colour)', async () => {
    const geos = await drawAll();
    expect(tris(geos)).toBeLessThan(5200); // gross: it replaces the old buttes (about 1,600), boulders (about 2,400) and gate boxes, so the scene grows by under 1,600
    for (const { key, g } of geos) {
      expect(['solid', 'soft']).toContain(key);
      for (const k of ['position', 'normal', 'uv', 'color']) expect(g.attributes[k], k).toBeTruthy();
      for (const v of g.attributes.position.array) expect(Number.isFinite(v)).toBe(true);
      for (const v of g.attributes.color.array) expect(v).toBeLessThanOrEqual(1.11);
    }
    expect(scene.children.map((c) => c.name).filter((n) => n.startsWith('dunes:')).sort()).toEqual(['dunes:ground', 'dunes:light', 'dunes:prints', 'dunes:soft', 'dunes:solid', 'dunes:track', 'dunes:water']); // the five as before this pass, main's camel prints
  });
  it('keeps each boulder inside its own old footprint, the buttes as tall as before and beyond the walk, and the gate on its platform', async () => {
    const R = await import('../src/world/dunesrock.js');
    P.ROCKS.forEach((r, i) => {
      const { geo } = R.strata(r.x, 0, r.z, r.s * 0.7, r.s * 0.95, [[0, 1.1, 0xffffff, 0.3], [0.5, 1, 0xffffff, 0.3], [1, 0.3, 0xffffff, 0.2]], 7, 500 + i, { rib: 0.3, ax: 1.12, az: 0.9 });
      geo.computeBoundingBox();
      expect(geo.boundingBox.min.x, `rock ${i}`).toBeGreaterThan(r.x - r.s * 1.0);
      expect(geo.boundingBox.max.x).toBeLessThan(r.x + r.s * 1.0);
      expect(inside(r.x, r.z)).toBe(true);
    });
    const k1 = makeKit(); R.drawButtes(k1.kit, { paint: null });
    expect(k1.geos.length).toBe(P.BUTTES.length);
    k1.geos.forEach(({ g }, i) => { g.computeBoundingBox(); const b = P.BUTTES[i]; expect(Math.hypot(b.x, b.z)).toBeGreaterThan(50); expect(g.boundingBox.max.y - g.boundingBox.min.y).toBeLessThanOrEqual(b.h * 1.02); });
    const k2 = makeKit(); R.drawGate(k2.kit, { paint: null });
    const bb = new THREE.Box3(); for (const { g } of k2.geos) { g.computeBoundingBox(); bb.union(g.boundingBox); }
    const [gx, gz] = P.gateToWorld(0, 0);
    expect(Math.hypot((bb.min.x + bb.max.x) / 2 - gx, (bb.min.z + bb.max.z) / 2 - gz)).toBeLessThan(6);
    expect(bb.max.y - bb.min.y).toBeLessThan(8);
  });
  it('is still: no clock, no random number, no light, no collider, nothing that moves', () => {
    const src = readSource('src/world/dunesrock.js');
    expect(src).not.toMatch(/Math\.random|performance\.now|Date\.now|requestAnimationFrame/);
    expect(src).not.toMatch(/Light\(|colliders|InstancedMesh|Points\(/);
  });
});

describe('Dune Oasis: the camels\' round prints (beauty pass)', async () => {
  const PR = await import('../src/world/dunesprints.js');
  const CMs = await import('../src/world/dunescamel.js');
  const meshOf = (sc) => /** @type {THREE.Mesh} */ (sc.getObjectByName('dunes:prints'));
  it('are placed the same every time, capped at 90, and the geometry of two builds is identical', () => {
    const a = PR.printSpots(); const b = PR.printSpots();
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThan(20);
    expect(a.length).toBeLessThanOrEqual(PR.PRINT.max);
    const s2 = new THREE.Scene(); build(s2);
    expect(Array.from(meshOf(s2).geometry.attributes.position.array)).toEqual(Array.from(meshOf(scene).geometry.attributes.position.array));
  });
  it('lie on each camel\'s own line (beside it, short of both ends), in sand, clear of every collider and the water', () => {
    for (const s of PR.printSpots()) {
      const near = CMs.CAMELS.some((c) => {
        const dx = (c.shade.x - c.home.x) / c.len; const dz = (c.shade.z - c.home.z) / c.len;
        const along = (s.x - c.home.x) * dx + (s.z - c.home.z) * dz; const lat = Math.abs(-(s.x - c.home.x) * dz + (s.z - c.home.z) * dx);
        return along >= 0.9 && along <= c.len - 0.9 && lat <= 0.45;
      });
      expect(near, `${s.x},${s.z}`).toBe(true);
      expect(P.inPool(s.x, s.z, 0.5)).toBe(false);
      expect(inside(s.x, s.z, 1)).toBe(true);
      expect(solidsNear(s.x, s.z) - PR.PRINT.rz, `${s.x},${s.z} touches a solid`).toBeGreaterThan(0.2);
    }
  });
  it('are one flat, non-casting piece of under 600 triangles in its own single draw, with no light and no collider added', () => {
    const m = meshOf(scene);
    expect(m.castShadow).toBe(false);
    const tris = m.geometry.attributes.position.count / 3;
    expect(tris).toBe(PR.printSpots().length * PR.PRINT_TRIS);
    expect(tris).toBeLessThan(600);
    expect(scene.children.filter((c) => c.name === 'dunes:prints')).toHaveLength(1);
    let lights = 0; scene.traverse((o) => { if (/** @type {any} */ (o).isLight) lights++; });
    expect(lights).toBe(0);
    expect(area.colliders).toEqual(WL([...P.dunesColliders(), ...BP.boardColliders()]));
    const pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += 7) { const g = G.meshY ? G.meshY(pos.getX(i), pos.getZ(i)) : pos.getY(i) - PR.PRINT.lift; expect(pos.getY(i) - g).toBeLessThan(0.5); }
  });
  it('LOW shows half (every other step), LITE none, HIGH and reduced motion all; nothing in them moves', () => {
    const total = PR.printSpots().length;
    const draws = (tier, reducedMotion = false) => { const sc = new THREE.Scene(); const a = build(sc); const l = a.life({ scene: sc, reducedMotion, tier }); const m = meshOf(sc); const o = { n: m.geometry.drawRange.count / (PR.PRINT_TRIS * 3), vis: m.visible, pos: Array.from(m.geometry.attributes.position.array.slice(0, 30)) }; l.update(0.03, 1, new THREE.Vector3(0, 0, 30), new THREE.PerspectiveCamera(), null); l.dispose(); return { ...o, after: Array.from(m.geometry.attributes.position.array.slice(0, 30)) }; };
    const hi = draws(null);
    expect(hi.vis).toBe(true); expect(hi.n).toBeGreaterThanOrEqual(total); // (no draw range set: all of them)
    const lo = draws({ name: 'low' });
    expect(lo.n).toBe(Math.ceil(total / 2));
    expect(lo.n).toBeLessThanOrEqual(PR.PRINT.max / 2);
    const lite = draws({ name: 'lite', shadows: false });
    expect(lite.vis).toBe(false);
    expect(PR.printsShown(total, 'lite')).toBe(0);
    const rm = draws(null, true);
    expect(rm.pos).toEqual(hi.pos); expect(rm.after).toEqual(rm.pos); expect(hi.after).toEqual(hi.pos);
  });
});

describe('Dune Oasis: the painted ground (the shared nature kit, src/world/natureground*.js; dunesgroundkit.js)', async () => {
  const K = await import('../src/world/natureground.js');
  const DG = await import('../src/world/dunesgroundkit.js');
  const { poolEdgeDist } = await import('../src/world/dunesground.js');
  const sand = /** @type {THREE.Mesh} */ (scene.getObjectByName('dunes:ground'));
  const bytes = K.paintBytes(DG.DUNES_GROUND_RECIPE);
  const R = DG.DUNES_GROUND_RECIPE.box;
  const at = (/** @type {number} */ x, /** @type {number} */ z) => { const i = Math.floor(((x - R.minX) / (R.maxX - R.minX)) * bytes.w), j = Math.floor(((z - R.minZ) / (R.maxZ - R.minZ)) * bytes.h), o = (j * bytes.w + i) * 4; return [...bytes.data.slice(o, o + 4)]; };
  it('paints the sand heightfield itself (its material is the kit\'s, read by world x and z, so it follows every dune), with no new mesh and the heights untouched', () => {
    expect(sand.material).toBeInstanceOf(K.PaintedGroundMaterial);
    expect(sand.material.name).toBe('natureground:sand');
    const pos = sand.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += 53) expect(pos.getY(i)).toBeCloseTo(P.duneY(pos.getX(i), pos.getZ(i)), 4);
    expect(scene.children.filter((c) => c.name.startsWith('natureground'))).toEqual([]);
    expect(Math.max(bytes.w, bytes.h)).toBeLessThanOrEqual(1024);
    expect(DG.DUNES_GROUND_RECIPE.box).toEqual({ minX: -P.GROUND_SIZE / 2, maxX: P.GROUND_SIZE / 2, minZ: -P.GROUND_SIZE / 2, maxZ: P.GROUND_SIZE / 2 }); // edge to edge
  });
  it('keeps the tracks, the camp floor and the slide runs calm (no ripples) and the open dunes rippled; damp sand at the pool', () => {
    const mode = (/** @type {number} */ x, /** @type {number} */ z) => at(x, z)[3] / 255;
    for (const line of DG.DUNES_TRACK_PATHS) for (const [ax, az, bx, bz] of line.segs) expect(mode((ax + bx) / 2, (az + bz) / 2), `track ${ax},${az}`).toBeLessThan(0.3);
    expect(mode(P.CAMP.x, P.CAMP.z)).toBeLessThan(0.25);
    expect(mode(-40, -36)).toBeGreaterThan(0.4); // the open sand in the south-west corner
    const lum = (/** @type {number[]} */ t) => t[0] + t[1] + t[2];
    const shore = [0, 1, 2, 3].map((k) => { const a = k * 1.6; return at(P.POOL.x + Math.cos(a) * (P.POOL.rx + 1), P.POOL.z + Math.sin(a) * (P.POOL.rz + 1)); });
    for (const t of shore) expect(lum(t)).toBeLessThan(lum(at(-40, -36)));
    expect(poolEdgeDist(P.POOL.x, P.POOL.z)).toBeLessThan(0);
  });
  it('strews stones, pebbles and dry tufts in the life: one mesh, about half on LOW, none on LITE, never on a track, in the pool or the camp, and gives the sand its old look back on dispose', () => {
    const counts = /** @type {Record<string, number>} */ ({});
    for (const [name, tier] of /** @type {[string, unknown][]} */ ([['high', null], ['low', { name: 'low', rung: 3 }], ['lite', { name: 'low', label: 'lite', rung: 5 }]])) {
      const local = new THREE.Scene(), a2 = build(local);
      const life = a2.life({ scene: local, reducedMotion: false, tier });
      const d = /** @type {THREE.Mesh} */ (local.getObjectByName('natureground:dressing'));
      counts[name] = d?.isMesh ? d.geometry.attributes.position.count / 3 : 0;
      const ground = /** @type {THREE.Mesh} */ (local.getObjectByName('dunes:ground'));
      expect(ground.material).toBeInstanceOf(K.PaintedGroundMaterial);
      life.dispose();
      expect(ground.material).not.toBeInstanceOf(K.PaintedGroundMaterial);
      expect(local.getObjectByName('natureground:dressing')).toBeUndefined();
    }
    expect(counts.high).toBeGreaterThan(400);
    expect(counts.high).toBeLessThan(5740); // bundle 23: the first view's kerb stones on top of the ground pass measure 5,682, plus 1% (HQ's rule); (the ground pass added about 2,000 triangles of stones, pebbles and tufts, inside its 2,500 budget)
    expect(counts.low / counts.high).toBeGreaterThan(0.3);
    expect(counts.low / counts.high).toBeLessThan(0.7);
    expect(counts.lite).toBe(0);
    for (const p of DG.dunesDressingPlacements()) {
      expect(K.pathGap(DG.DUNES_TRACK_PATHS, p.x, p.z), `${p.x},${p.z}`).toBeGreaterThan(0);
      expect(poolEdgeDist(p.x, p.z)).toBeGreaterThan(0.5);
      expect(Math.hypot(p.x - P.CAMP.x, p.z - P.CAMP.z)).toBeGreaterThan(P.CAMP.r);
    }
  });
});

// ---- beauty pass: birds and insects (the nature kit: a great egret at the pool, a laughing dove on the sand north of the court, two dragonflies over the reeds) -------------------------
const FA = await import('../src/world/dunesfauna.js');
const faunaRun = (tier = null, reducedMotion = false) => { const sc = new THREE.Scene(); const a = build(sc); const l = a.life({ scene: sc, reducedMotion, tier }); return { sc, a, l, f: l.life.fauna }; };
const faunaSpots = (f) => [...f.birds.birds.map((b) => [b.x, b.z]), ...f.insects.insects.map((b) => [b.x, b.z])];
describe('Dune Oasis beauty pass: birds and insects', () => {
  it('are placed the same every time, inside the walk, dry, and clear of every collider, the pool and the places of interest', () => {
    expect(JSON.stringify(FA.faunaPlaces())).toBe(JSON.stringify(FA.faunaPlaces()));
    const ok = FA.dryOpen();
    for (const b of FA.faunaPlaces().birds) {
      expect(inside(b.x, b.z, 4), `bird at ${b.x},${b.z}`).toBe(true);
      expect(ok(b.x, b.z), `bird at ${b.x},${b.z} on open dry sand`).toBe(true);
      for (const c of solidsAll()) expect(Math.hypot(b.x - c.x, b.z - c.z) - c.r, `bird near a solid at ${c.x},${c.z}`).toBeGreaterThan(0.9);
      for (const q of P.DUNES_POIS) expect(Math.hypot(b.x - q.x, b.z - q.z), 'a place of interest').toBeGreaterThan(3);
      for (const q of BP.HOP_SPOTS) expect(Math.hypot(b.x - q.x, b.z - q.z), 'a hop-off spot').toBeGreaterThan(3);
      expect(Math.hypot(b.x - P.DUNES_SPAWN.x, b.z - P.DUNES_SPAWN.z), 'the arrival').toBeGreaterThan(5);
    }
    for (const i of FA.faunaPlaces().insects) { expect(inside(i.x, i.z, 2)).toBe(true); expect(i.y).toBeGreaterThan(0.5); expect(i.y).toBeLessThan(2); }
  });
  it('stay under 2,500 triangles in two draw calls on the high rung, add no collider and no light, and keep the life group\'s own triangles as they were', () => {
    const { sc, a, l, f } = faunaRun();
    expect(f.triangles).toBeLessThanOrEqual(2500);
    expect(f.drawCalls).toBeLessThanOrEqual(2);
    expect(f.birds.birds.length).toBeLessThanOrEqual(16);
    expect(f.insects.insects.length).toBeLessThanOrEqual(12);
    let meshes = 0, lights = 0; sc.getObjectByName('dunes:fauna').traverse((o) => { if (o.isMesh) { meshes++; expect(o.castShadow).toBe(false); expect(o.userData.noCast).toBe(true); } if (o.isLight) lights++; });
    expect(meshes).toBeLessThanOrEqual(3); expect(lights).toBe(0); // (the birds, the insects and the wild animals: one draw each)
    expect(a.colliders).toEqual(WL([...P.dunesColliders(), ...BP.boardColliders()]));
    l.dispose();
    expect(sc.getObjectByName('dunes:fauna')).toBeUndefined();
  });
  it('three minutes with the cat wandering: every number stays finite, the birds stay on open dry sand, and the same seed gives the same walk', () => {
    const run = () => {
      const { l, f } = faunaRun(); const cam = new THREE.PerspectiveCamera(); const cat = new THREE.Vector3(); let t = 0;
      for (let i = 0; i < 30 * 180; i++) {
        t += 1 / 30; cat.set(Math.sin(t * 0.13) * 30, 0, Math.cos(t * 0.11) * 30);
        l.update(1 / 30, t, cat, cam, null);
        if (i % 90 === 0) for (const b of f.birds.birds) { expect(Number.isFinite(b.x + b.y + b.z)).toBe(true); if (b.y < 1.5) { expect(P.inPool(b.x, b.z, -2.5), `a bird wading deeper than the shallows at ${b.x},${b.z}`).toBe(false); expect(inside(b.x, b.z, 2)).toBe(true); } }
      }
      const out = JSON.stringify(faunaSpots(f)); l.dispose(); return out;
    };
    expect(run()).toBe(run());
  });
  it('LOW draws about half, LITE none, and reduced motion holds one steady frame', () => {
    const hi = faunaRun(); const total = hi.f.birds.birds.length + hi.f.insects.insects.length; const tris = hi.f.triangles; hi.l.dispose();
    const lo = faunaRun({ name: 'low' }); const nLow = lo.f.birds.birds.length + lo.f.insects.insects.length;
    expect(nLow).toBeLessThanOrEqual(Math.ceil(total / 2)); expect(nLow).toBeGreaterThan(0); expect(lo.f.triangles).toBeLessThan(tris); lo.l.dispose();
    const lite = faunaRun({ name: 'lite', shadows: false });
    expect(lite.f.birds.birds.length + lite.f.insects.insects.length).toBe(0); expect(lite.f.triangles).toBe(0); expect(lite.f.drawCalls).toBe(0); lite.l.dispose();
    const rm = faunaRun(null, true); const before = JSON.stringify(faunaSpots(rm.f));
    for (let i = 1; i <= 120; i++) rm.l.update(1 / 30, i / 30, new THREE.Vector3(20, 0, 14), new THREE.PerspectiveCamera(), null);
    expect(JSON.stringify(faunaSpots(rm.f))).toBe(before); rm.l.dispose();
  });
  it('is drawn in its own small file from the kit, with no random number, no clock and no sound', () => {
    const src = readSource('src/world/dunesfauna.js');
    expect(src).toMatch(/from '\.\/naturebirds\.js'/); expect(src).toMatch(/from '\.\/natureinsects\.js'/);
    expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|Audio|playSound/);
  });
});

// ---- beauty pass: wild animals (the animals kit: two rock agamas and a Cape hare on the sand beside the court's tracks) -------------------------------------------------------------------
const BE = await import('../src/world/dunesbeasts.js');
const DGround = await import('../src/world/dunesground.js');
const beastRun = (tier = null, reducedMotion = false) => { const sc = new THREE.Scene(); const a = build(sc); const l = a.life({ scene: sc, reducedMotion, tier }); return { sc, a, l, b: l.life.beasts }; };
const beastSpots = (b) => b.wild.animals.map((m) => [m.x, m.z]);
describe('Dune Oasis beauty pass: wild animals', () => {
  it('are placed the same every time, 1 to 4 m from a track, on open dry sand, clear of every collider, the pool, the places of interest and the arrival', () => {
    expect(JSON.stringify(BE.beastPlaces())).toBe(JSON.stringify(BE.beastPlaces()));
    const ok = FA.dryOpen();
    expect(BE.beastPlaces().length).toBeLessThanOrEqual(3);
    for (const b of BE.beastPlaces()) {
      expect(inside(b.x, b.z, 4)).toBe(true); expect(ok(b.x, b.z), `at ${b.x},${b.z}`).toBe(true);
      const g = DGround.trackDist(b.x, b.z); expect(g, 'from a track').toBeGreaterThan(1); expect(g).toBeLessThan(4);
      for (const c of solidsAll()) expect(Math.hypot(b.x - c.x, b.z - c.z) - c.r).toBeGreaterThan(0.9);
      for (const q of P.DUNES_POIS) expect(Math.hypot(b.x - q.x, b.z - q.z)).toBeGreaterThan(3);
      for (const q of BP.HOP_SPOTS) expect(Math.hypot(b.x - q.x, b.z - q.z)).toBeGreaterThan(3);
      expect(Math.hypot(b.x - P.DUNES_SPAWN.x, b.z - P.DUNES_SPAWN.z)).toBeGreaterThan(5);
    }
  });
  it('stay under 2,500 triangles in one draw call, add no collider and no light, and the same seed gives the same three-minute walk', () => {
    const { sc, a, l, b } = beastRun();
    expect(b.triangles).toBeLessThanOrEqual(2500); expect(b.drawCalls).toBeLessThanOrEqual(1);
    expect(a.colliders).toEqual(WL([...P.dunesColliders(), ...BP.boardColliders()]));
    let lights = 0; sc.getObjectByName('dunes:beasts').traverse((o) => { if (o.isMesh) expect(o.castShadow).toBe(false); if (o.isLight) lights++; }); expect(lights).toBe(0);
    l.dispose();
    const run = () => {
      const r = beastRun(); const cam = new THREE.PerspectiveCamera(); const cat = new THREE.Vector3(); let t = 0;
      for (let i = 0; i < 30 * 120; i++) { t += 1 / 30; cat.set(Math.sin(t * 0.13) * 20, 0, 28 + Math.cos(t * 0.11) * 6); r.l.update(1 / 30, t, cat, cam, null); if (i % 90 === 0) for (const m of r.b.wild.animals) { expect(Number.isFinite(m.x + m.z)).toBe(true); expect(inside(m.x, m.z, 2)).toBe(true); expect(P.inPool(m.x, m.z, 0.3)).toBe(false); } }
      const out = JSON.stringify(beastSpots(r.b)); r.l.dispose(); return out;
    };
    expect(run()).toBe(run());
  });
  it('LOW draws about half, LITE none, and reduced motion holds one steady frame', () => {
    const hi = beastRun(); const n = hi.b.wild.animals.length; const tris = hi.b.triangles; hi.l.dispose();
    const lo = beastRun({ name: 'low' }); expect(lo.b.wild.animals.length).toBeLessThanOrEqual(Math.ceil(n / 2)); expect(lo.b.wild.animals.length).toBeGreaterThan(0); expect(lo.b.triangles).toBeLessThan(tris); lo.l.dispose();
    const lite = beastRun({ name: 'lite', shadows: false }); expect(lite.b.wild.animals.length).toBe(0); expect(lite.b.triangles).toBe(0); expect(lite.b.drawCalls).toBe(0); lite.l.dispose();
    const rm = beastRun(null, true); const before = JSON.stringify(beastSpots(rm.b));
    for (let i = 1; i <= 120; i++) rm.l.update(1 / 30, i / 30, new THREE.Vector3(5, 0, 27), new THREE.PerspectiveCamera(), null);
    expect(JSON.stringify(beastSpots(rm.b))).toBe(before); rm.l.dispose();
  });
  it('is drawn in its own small file from the animals kit, bodies unchanged, with no random number, no clock and no sound', () => {
    const src = readSource('src/world/dunesbeasts.js');
    expect(src).toMatch(/dunesstages\.js/); expect(readSource('src/world/dunesstagec.js')).toMatch(/from '\.\/natureanimals\.js'/); expect(src).not.toMatch(/Math\.random|Date\.now|performance\.now|Audio|playSound|girth|len:/);
  });
});

describe('Dune Oasis: the landmark and the walls (beauty pass)', async () => {
  const DR = await import('../src/world/dunesdress.js');
  const CV = await import('../src/world/dunescanvas.js');
  const solidOf = (sc) => /** @type {THREE.Mesh} */ (sc.getObjectByName('dunes:solid'));
  const triOf = (g) => g.attributes.position.count / 3;
  it('the tent cloth is the same every time, about as tall and wide as the old tent, and sits on the sand', () => {
    for (const t of P.TENTS) {
      const y0 = P.duneY(t.x, t.z);
      const a = CV.tentCloth(t, y0); const b = CV.tentCloth(t, y0);
      expect(Array.from(a.geo.attributes.position.array)).toEqual(Array.from(b.geo.attributes.position.array));
      expect(Array.from(a.geo.attributes.color.array)).toEqual(Array.from(b.geo.attributes.color.array));
      a.geo.computeBoundingBox();
      const bb = a.geo.boundingBox;
      expect(bb.max.y - y0).toBeCloseTo(t.h, 1);
      expect(bb.min.y - y0).toBeGreaterThanOrEqual(-0.001);
      expect(bb.max.x - bb.min.x).toBeLessThan(t.r * 2.3);
      expect(bb.max.x - bb.min.x).toBeGreaterThan(t.r * 1.9);
      for (const k of ['position', 'normal', 'uv', 'color']) expect(a.geo.attributes[k], k).toBeTruthy();
      expect(a.tris).toBeLessThan(180);
    }
  });
  it('the dressing adds no mesh (it is the end of the solid bucket), is drawn the same every time, stays inside the place and the gate\'s platform, and is capped', () => {
    const sc2 = new THREE.Scene(); build(sc2);
    expect(Array.from(solidOf(sc2).geometry.attributes.position.array)).toEqual(Array.from(solidOf(scene).geometry.attributes.position.array));
    expect(scene.children.map((c) => c.name).filter((n) => n.startsWith('dunes:') && n !== 'dunes:solid').includes('dunes:dress')).toBe(false);
    expect(DR.DRESS.all).toBeGreaterThan(500);
    expect(DR.DRESS.all).toBeLessThan(1100);
    expect(DR.DRESS.low).toBeLessThanOrEqual(DR.DRESS.all / 2);
    const pos = solidOf(scene).geometry.attributes.position;
    const from = pos.count - DR.DRESS.all * 3; // the dressing is the last of the bucket
    const [gx, gz] = P.gateToWorld(0, 0);
    for (let i = from; i < pos.count; i += 3) {
      const x = pos.getX(i); const z = pos.getZ(i);
      expect(inside(x, z)).toBe(true);
      expect(P.inPool(x, z)).toBe(false);
      expect(Number.isFinite(pos.getY(i))).toBe(true);
    }
    expect(area.colliders.filter((c) => Math.hypot(c.x - gx, c.z - gz) < 5).length).toBeGreaterThan(5); // the wall stands in the platform's own circles
  });
  it('LOW shows the first group (at most half), LITE none, HIGH and reduced motion all; nothing moves', () => {
    const draws = (tier, reducedMotion = false) => { const sc = new THREE.Scene(); const a = build(sc); const l = a.life({ scene: sc, reducedMotion, tier }); const m = solidOf(sc); const o = { n: triOf(m.geometry) - (m.geometry.drawRange.count === Infinity ? 0 : triOf(m.geometry) - m.geometry.drawRange.count / 3), total: triOf(m.geometry), pos: Array.from(m.geometry.attributes.position.array.slice(0, 60)) }; l.update(0.03, 1, new THREE.Vector3(0, 0, 30), new THREE.PerspectiveCamera(), null); l.dispose(); return { ...o, after: Array.from(m.geometry.attributes.position.array.slice(0, 60)) }; };
    const all = DR.DRESS.all;
    const hi = draws(null);
    expect(hi.n).toBe(hi.total);
    const lo = draws({ name: 'low' });
    expect(hi.total - lo.n).toBe(all - DR.DRESS.low); // LOW hides the second group
    expect(all - (hi.total - lo.n)).toBeLessThanOrEqual(all / 2);
    const lite = draws({ name: 'lite', shadows: false });
    expect(hi.total - lite.n).toBe(all); // LITE hides all of it, and nothing else
    expect(DR.dressShown('lite')).toBe(0);
    const rm = draws(null, true);
    expect(rm.n).toBe(hi.n); expect(rm.pos).toEqual(hi.pos); expect(rm.after).toEqual(rm.pos); expect(hi.after).toEqual(hi.pos);
  });
  it('the whole pass reads no clock and no random number, adds no light, no collider, no instanced mesh, no points', () => {
    for (const f of ['dunescanvas', 'dunesdress']) {
      const src = readSource(`src/world/${f}.js`);
      expect(src, f).not.toMatch(/Math\.random|performance\.now|Date\.now|requestAnimationFrame/);
      expect(src, f).not.toMatch(/Light\(|colliders|InstancedMesh|Points\(/);
    }
    expect(area.colliders).toEqual(WL([...P.dunesColliders(), ...BP.boardColliders()]));
  });
});

describe('Dune Oasis beauty pass: big plants (src/world/dunespalms.js)', () => {
  const put = () => { const geos = []; return { geos, kit: { put: (key, mat, g) => geos.push({ key, g }) } }; };
  const drawPalms = async () => {
    const { drawPalmBig } = await import('../src/world/dunespalms.js');
    const { geos, kit } = put();
    for (const p of P.PALMS) drawPalmBig(kit, { paint: null }, p);
    return geos;
  };
  const tris = (geos) => geos.reduce((a, { g }) => a + g.attributes.position.count / 3, 0);
  it('draws the same palms every time (same place, same triangles, same colours)', async () => {
    const a = await drawPalms(); const b = await drawPalms();
    expect(a.length).toBe(b.length);
    for (let i = 0; i < a.length; i++) {
      expect(Array.from(a[i].g.attributes.position.array)).toEqual(Array.from(b[i].g.attributes.position.array));
      expect(Array.from(a[i].g.attributes.color.array)).toEqual(Array.from(b[i].g.attributes.color.array));
    }
  });
  it('stays small (under 900 triangles a palm), uses only the kit\'s two buckets, and every piece merges', async () => {
    const geos = await drawPalms();
    expect(tris(geos) / P.PALMS.length).toBeLessThan(900);
    for (const { key, g } of geos) {
      expect(['solid', 'soft']).toContain(key);
      for (const k of ['position', 'normal', 'uv', 'color']) expect(g.attributes[k], k).toBeTruthy();
      for (const v of g.attributes.position.array) expect(Number.isFinite(v)).toBe(true);
      for (const v of g.attributes.color.array) expect(v).toBeLessThanOrEqual(1.11);
    }
  });
  it('keeps every trunk inside its colliders (the old spine, a round tube) and a trunk and a shaft per palm in the solid bucket', async () => {
    const { palmTrunk } = await import('../src/world/dunespalms.js');
    for (const p of P.PALMS) {
      const spine = Array.from({ length: 9 }, (_, i) => { const t = i / 8; const off = p.lean * p.h * t * t * P.LEAN_K; return [p.x + Math.cos(p.dir) * off, P.duneY(p.x, p.z) - 0.1 + p.h * t, p.z + Math.sin(p.dir) * off]; });
      const pos = palmTrunk(p, spine).attributes.position;
      const circles = P.dunesColliders().filter((c) => Math.hypot(c.x - p.x, c.z - p.z) < p.h * Math.abs(p.lean) + 1);
      for (let i = 0; i < pos.count; i++) {
        if (pos.getY(i) > P.duneY(p.x, p.z) + p.h * 0.95) continue; // (the crown shaft's top is under the leaves)
        expect(circles.some((c) => Math.hypot(pos.getX(i) - c.x, pos.getZ(i) - c.z) <= c.r + 0.36), `${p.x},${p.z} trunk vertex ${i}`).toBe(true);
      }
    }
    const geos = await drawPalms();
    expect(geos.filter((x) => x.key === 'solid').length).toBe(P.PALMS.length * 2);
  });
  it('varies the palms: young ones (under 5.2 m) carry fewer fronds than old ones, and no two crowns share a shape', async () => {
    const { drawPalmBig } = await import('../src/world/dunespalms.js');
    const counts = P.PALMS.map((p) => { const { geos, kit } = put(); drawPalmBig(kit, { paint: null }, p); return { young: p.h < 5.2, soft: geos.filter((x) => x.key === 'soft').length }; });
    const young = counts.filter((c) => c.young); const old = counts.filter((c) => !c.young);
    expect(young.length).toBeGreaterThan(0); expect(old.length).toBeGreaterThan(0);
    expect(Math.max(...young.map((c) => c.soft))).toBeLessThan(Math.min(...old.map((c) => c.soft)));
    const geos = await drawPalms();
    expect(new Set(geos.filter((x) => x.key === 'soft').map((x) => x.g.attributes.position.array[0].toFixed(3))).size).toBeGreaterThan(P.PALMS.length);
  });
  it('plants the oasis shrubs the same every time, inside the walk, off the water, the beach, every collider, the flat places and the places of interest, in capped clumps', async () => {
    const S = await import('../src/world/dunesshrubs.js');
    const a = S.shrubPlan();
    expect(JSON.stringify(S.shrubPlan())).toBe(JSON.stringify(a));
    expect(a.length).toBeGreaterThanOrEqual(4); expect(a.length).toBeLessThanOrEqual(10);
    expect(new Set(a.map((s) => s.kind)).size).toBe(2);
    const solids = P.dunesColliders();
    for (const s of a) {
      expect(inside(s.x, s.z, 2), JSON.stringify(s)).toBe(true);
      expect(P.inPool(s.x, s.z, 0.5), JSON.stringify(s)).toBe(false);
      for (const c of solids) expect(Math.hypot(s.x - c.x, s.z - c.z), `${JSON.stringify(s)} / ${JSON.stringify(c)}`).toBeGreaterThan(c.r + 0.9);
      for (const f of P.FLATS.filter((q) => q.id !== 'pool')) expect(Math.hypot(s.x - f.x, s.z - f.z), JSON.stringify(s)).toBeGreaterThan(f.r);
      for (const q of P.DUNES_POIS) expect(Math.hypot(s.x - q.x, s.z - q.z), JSON.stringify(s)).toBeGreaterThan(2.5);
    }
  });
  it('draws the shrubs in two draws (one a kind), nothing solid, half on LOW, none on LITE, and a steady still frame in reduced motion', async () => {
    const S = await import('../src/world/dunesshrubs.js');
    const count = (tier, reducedMotion = false) => { const s = S.createShrubs({ tier, reducedMotion }); let n = 0; let meshes = 0; s.object.traverse((o) => { if (o.isInstancedMesh) { n += o.count; meshes++; } }); s.dispose(); return { n, meshes }; };
    const hi = count('high'); const lo = count('low'); const lite = count('lite');
    expect(hi.meshes).toBe(2); expect(hi.n).toBe(S.shrubPlan().length);
    expect(lo.n).toBeLessThanOrEqual(Math.ceil(hi.n / 2) + 1); expect(lo.n).toBeGreaterThan(0);
    expect(lite.n).toBe(0);
    const still = S.createShrubs({ tier: 'high', reducedMotion: true });
    const snap = () => { const arr = []; still.object.traverse((o) => { if (o.isInstancedMesh) arr.push(Array.from(o.instanceMatrix.array)); }); return JSON.stringify(arr); };
    const before = snap(); still.update(3, { x: 0, z: 0 }); still.update(9, { x: 22, z: 17 });
    expect(snap()).toBe(before);
    still.dispose();
  });
  it('first view: the tussock, the kerb stones and the pennant rope are the same every time, inside the walk, off every track, the pool, the colliders, the spawn and the places of interest, in capped numbers', async () => {
    const F = await import('../src/world/dunesfirst.js');
    const G = await import('../src/world/dunesground.js');
    const grass = F.grassPlan(); const kerb = F.kerbPlan();
    expect(JSON.stringify(F.grassPlan())).toBe(JSON.stringify(grass)); expect(JSON.stringify(F.kerbPlan())).toBe(JSON.stringify(kerb));
    expect(grass.length).toBeGreaterThanOrEqual(5); expect(grass.length).toBeLessThanOrEqual(8);
    expect(kerb.filter((k) => k.kind === 'stone').length).toBeLessThanOrEqual(12); expect(kerb.length).toBeLessThanOrEqual(24);
    const solids = P.dunesColliders();
    for (const s of [...grass, ...kerb]) {
      expect(inside(s.x, s.z, 3), JSON.stringify(s)).toBe(true);
      expect(P.inPool(s.x, s.z, 1), JSON.stringify(s)).toBe(false);
      expect(G.trackDist(s.x, s.z), JSON.stringify(s)).toBeGreaterThan(0.8);
      expect(Math.hypot(s.x - P.DUNES_SPAWN.x, s.z - P.DUNES_SPAWN.z), JSON.stringify(s)).toBeGreaterThan(2.6);
      for (const c of solids) expect(Math.hypot(s.x - c.x, s.z - c.z), `${JSON.stringify(s)} / ${JSON.stringify(c)}`).toBeGreaterThan(c.r + 0.3);
      for (const q of P.DUNES_POIS) expect(Math.hypot(s.x - q.x, s.z - q.z), JSON.stringify(s)).toBeGreaterThan(2);
    }
    for (const s of grass) expect(s.scale).toBeLessThan(4); // (about a metre, never a bush)
  });
  it('first view: adds at most 1,500 triangles and one draw, LOW at most half, LITE none, and reduced motion holds a steady frame', async () => {
    const F = await import('../src/world/dunesfirst.js');
    const { makeGroundDressing } = await import('../src/world/natureground.js');
    const total = (tier) => {
      const g = F.createFirstGrass({ tier }); let n = 0; let meshes = 0;
      g.object.traverse((o) => { if (o.isInstancedMesh) { n += o.count * g.stats.trianglesEach; meshes++; } });
      const d = makeGroundDressing({ placements: F.kerbPlan(), tier, seed: 31, heightAt: P.duneY });
      const rope = tier === 'lite' ? 0 : F.ROPE_TRIS;
      const out = { meshes, tris: n + d.stats.triangles + rope, grass: n, dress: d.stats.triangles }; g.dispose(); d.dispose(); return out;
    };
    const hi = total('high'); const lo = total('low'); const lite = total('lite');
    expect(hi.meshes).toBe(1); expect(hi.tris).toBeGreaterThan(900); expect(hi.tris).toBeLessThanOrEqual(1500);
    expect(lo.tris).toBeLessThanOrEqual(hi.tris / 2); expect(lo.tris).toBeGreaterThan(0);
    expect(lite.grass + lite.dress).toBe(0);
    const still = F.createFirstGrass({ tier: 'high', reducedMotion: true });
    const snap = () => { const arr = []; still.object.traverse((o) => { if (o.isInstancedMesh) arr.push(Array.from(o.instanceMatrix.array)); }); return JSON.stringify(arr); };
    const before = snap(); still.update(3, { x: 0, z: 0 }); still.update(9, { x: 22, z: 17 });
    expect(snap()).toBe(before);
    still.dispose();
  });
  it('first view: the pennants hang from a rope that ends at the cairns\' pole tops, and LITE draws no rope', async () => {
    const F = await import('../src/world/dunesfirst.js');
    const g = F.ropeGeometry(); const pos = g.attributes.position;
    expect(pos.count / 3).toBe(F.ROPE_TRIS);
    let minX = 1e9; let maxX = -1e9; let top = -1e9;
    for (let i = 0; i < pos.count; i++) { minX = Math.min(minX, pos.getX(i)); maxX = Math.max(maxX, pos.getX(i)); top = Math.max(top, pos.getY(i)); expect(pos.getZ(i)).toBeCloseTo(P.CAIRNS[0].z, 5); }
    expect(minX).toBeCloseTo(P.CAIRNS[0].x, 5); expect(maxX).toBeCloseTo(P.CAIRNS[1].x, 5);
    expect(top - P.duneY(P.CAIRNS[0].x, P.CAIRNS[0].z)).toBeCloseTo(2.1, 5); // (the top of the cairn's pole is 2.15 above the sand)
    const soft = scene.getObjectByName('dunes:soft'); const all = soft.geometry.attributes.position.count;
    expect(F.trimArrival(scene, 'lite')).toBe(0); expect(soft.geometry.drawRange.count).toBe(all - F.ROPE_TRIS * 3);
    expect(F.trimArrival(scene, 'high')).toBe(F.ROPE_TRIS); expect(soft.geometry.drawRange.count).toBe(all);
    expect(readSource('src/world/dunesfirst.js')).not.toMatch(/Math\.random|performance\.now|Date\.now/);
  });
  it('is part of the built place with no new mesh and no clock or random of its own', () => {
    expect(scene.children.map((c) => c.name).filter((n) => n.startsWith('dunes:')).sort()).toEqual(['dunes:ground', 'dunes:light', 'dunes:prints', 'dunes:soft', 'dunes:solid', 'dunes:track', 'dunes:water']);
    for (const f of ['dunespalms', 'dunesshrubs']) expect(readSource(`src/world/${f}.js`)).not.toMatch(/Math\.random|performance\.now|Date\.now/);
  });
});

describe('Dune Oasis beauty pass: nature corners', () => {
  it('draws the same two corners every time, inside the walk, clear of the water, every collider and the places of interest, 1.5 to 3 m off a track', async () => {
    const C = await import('../src/world/dunescorners.js');
    const a = C.buildCornerGeometry(); const b = C.buildCornerGeometry();
    expect(Array.from(a.geometry.attributes.position.array)).toEqual(Array.from(b.geometry.attributes.position.array));
    expect(a.groups.length).toBe(2);
    for (const f of C.cornerFootprints()) { expect(inside(f.x, f.z, 3), JSON.stringify(f)).toBe(true); expect(P.inPool(f.x, f.z, 2)).toBe(false); }
    expect(C.cornerClear()).toBe(true);
    for (const d of C.cornerTrackDist()) { expect(d).toBeGreaterThan(1.4); expect(d).toBeLessThan(3.1); }
  });
  it('stays under 2,500 triangles in two draw calls, with no light', async () => {
    const C = await import('../src/world/dunescorners.js');
    const c = C.createCorners({ tier: 'high' });
    expect(c.triangles).toBeLessThanOrEqual(2500);
    expect(c.drawCalls).toBeLessThanOrEqual(2);
    let meshes = 0; let lights = 0; c.object.traverse((o) => { if (o.isMesh) meshes++; if (o.isLight) lights++; });
    expect(meshes).toBeLessThanOrEqual(2); expect(lights).toBe(0);
    expect(area.colliders).toEqual(WL([...P.dunesColliders(), ...BP.boardColliders()]));
    for (const s of [C.CORNER_PLAN.slab, C.CORNER_PLAN.stump]) expect(BP.boardColliders().some((k) => k.x === s.x && k.z === s.z && k.r >= 0.4 && k.r <= 0.8), `small collider at ${s.x},${s.z}`).toBe(true); // round two: the slab and the stump are solid, the palm is gone
    c.dispose();
  });
  it('the corners\' small colliders follow what is drawn: LOW the slab alone, LITE neither, and the built area carries the same', async () => {
    const C = await import('../src/world/dunescorners.js');
    const at = (/** @type {any} */ list, /** @type {any} */ s) => list.some((/** @type {any} */ k) => k.x === s.x && k.z === s.z);
    const { slab, stump } = C.CORNER_PLAN;
    expect([at(BP.boardColliders('high'), slab), at(BP.boardColliders('high'), stump)]).toEqual([true, true]);
    expect([at(BP.boardColliders('low'), slab), at(BP.boardColliders('low'), stump)]).toEqual([true, false]);
    expect([at(BP.boardColliders('lite'), slab), at(BP.boardColliders('lite'), stump)]).toEqual([false, false]);
    const D = await import('../src/world/dunes.js');
    const { Scene } = await import('three');
    for (const [q, want] of [[{ name: 'low', rung: 3 }, [true, false]], [{ name: 'lite', bare: true, rung: 5 }, [false, false]]]) {
      const a = D.build(new Scene(), { water: { quality: q } });
      expect([at(a.colliders, slab), at(a.colliders, stump)]).toEqual(want);
    }
  });
  it('LOW draws at most half, LITE none, and reduced motion holds one steady frame', async () => {
    const C = await import('../src/world/dunescorners.js');
    const hi = C.createCorners({ tier: 'high' }); const lo = C.createCorners({ tier: 'low' }); const lite = C.createCorners({ tier: 'lite' });
    expect(lo.triangles).toBeGreaterThan(0);
    expect(lo.triangles).toBeLessThanOrEqual(Math.ceil(hi.triangles / 2));
    expect(lite.triangles).toBe(0); expect(lite.drawCalls).toBe(0);
    const still = C.createCorners({ tier: 'high', reducedMotion: true });
    const snap = () => { const arr = []; still.object.traverse((o) => { if (o.isInstancedMesh) arr.push(Array.from(o.instanceMatrix.array)); }); return JSON.stringify(arr); };
    const first = snap(); still.update(3, { x: 0, z: 30 }); still.update(9, { x: 1, z: 28 });
    expect(snap()).toBe(first);
    for (const c of [hi, lo, lite, still]) c.dispose();
  });
  it('arrives in the walk\'s life as its own lazy chunk (the stage keeps its size), reads no clock and no random number', async () => {
    expect(readSource('src/world/dunesstageb.js')).toMatch(/import\('\.\/dunescorners\.js'\)/);
    const sc = new THREE.Scene(); const l = area.life({ scene: sc, reducedMotion: false, tier: null });
    await new Promise((r) => setTimeout(r, 300));
    expect(sc.getObjectByName('dunes:corners')).toBeTruthy();
    l.dispose();
    expect(sc.children.length).toBe(0);
    for (const f of ['dunescorners', 'dunescornerparts']) expect(readSource(`src/world/${f}.js`)).not.toMatch(/Math\.random|performance\.now|Date\.now/);
  });
});

describe('Dune Oasis beauty pass: wind and motion (dunesdrift.js, the valances, the gust)', async () => {
  const DF = await import('../src/world/dunesdrift.js');
  const DR = await import('../src/world/dunesdress.js');
  const SWY = await import('../src/world/dunessway.js');
  const driftRun = (tier = null, reducedMotion = false) => { const sc = new THREE.Scene(); const a = build(sc); const l = a.life({ scene: sc, reducedMotion, tier }); return { sc, a, l, d: l.life.drift }; };
  it('a leaflet is the same every time, 12 to 15 cm, inside the walk, above the sand and afloat on the pool (never under it) and never inside a collider while it is on the ground', () => {
    for (let i = 0; i < DF.LEAFLETS.high; i++) {
      let big = 0;
      for (let t = 0; t < 120; t += 0.7) {
        const a = DF.driftAt(i, t); const b = DF.driftAt(i, t);
        expect(a).toEqual(b);
        expect(inside(a.x, a.z), `leaflet ${i} at ${t}`).toBe(true);
        expect(a.y).toBeGreaterThanOrEqual(P.duneY(a.x, a.z) + 0.04);
        expect(a.y).toBeLessThan(P.duneY(a.x, a.z) + 7);
        expect(a.size).toBeLessThanOrEqual(0.15 + 1e-9); big = Math.max(big, a.size);
        if (a.y < P.duneY(a.x, a.z) + 0.3 && a.size > 0.05) { // settling: never on a path run, in the water or on a solid
          if (P.inPool(a.x, a.z)) expect(a.y, 'floats on the pool').toBeGreaterThan(0.07);
          for (const c of solidsAll()) expect(Math.hypot(a.x - c.x, a.z - c.z) - c.r, 'on a solid').toBeGreaterThan(0);
        }
      }
      expect(big).toBeGreaterThanOrEqual(0.12);
    }
  });
  it('is one instanced mesh of 4-triangle leaflets, at most 100 triangles, no collider, no light, no shadow; LOW at most half, LITE and reduced motion none', () => {
    const hi = driftRun(); expect(hi.d.drawCalls).toBe(1); expect(hi.d.triangles).toBeLessThanOrEqual(100);
    const m = hi.sc.getObjectByName('dunes:drift'); expect(m.isInstancedMesh).toBe(true); expect(m.castShadow).toBe(false); expect(m.count * DF.LEAFLET_TRIS).toBe(hi.d.triangles);
    expect(hi.a.colliders).toEqual(WL([...P.dunesColliders(), ...BP.boardColliders()]));
    let lights = 0; hi.sc.traverse((o) => { if (o.isLight) lights++; }); expect(lights).toBe(0);
    const lo = driftRun({ name: 'low' }); expect(lo.d.count).toBeLessThanOrEqual(Math.ceil(hi.d.count / 2)); expect(lo.d.count).toBeGreaterThan(0);
    const lite = driftRun({ name: 'lite', shadows: false }); expect(lite.d.count).toBe(0); expect(lite.d.drawCalls).toBe(0); expect(lite.sc.getObjectByName('dunes:drift')).toBeUndefined();
    const rm = driftRun(null, true); expect(rm.d.count).toBe(0); expect(rm.sc.getObjectByName('dunes:drift')).toBeUndefined();
    for (const r of [hi, lo, lite, rm]) r.l.dispose();
    expect(hi.sc.getObjectByName('dunes:drift')).toBeUndefined();
  });
  it('the leaflets move with the clock and the same seed gives the same frame', () => {
    const snap = (t) => { const r = driftRun(); r.l.update(0.03, t, new THREE.Vector3(0, 0, 30), new THREE.PerspectiveCamera(), null); const o = Array.from(r.sc.getObjectByName('dunes:drift').instanceMatrix.array); r.l.dispose(); return o; };
    expect(snap(20)).toEqual(snap(20)); expect(snap(20)).not.toEqual(snap(23));
  });
  it('the valances hang in the wind: the solid bucket carries a sway weight only on the valances\' lower edges, the soft bucket and the solid share one driver, and reduced motion holds still', () => {
    const { sc, l } = driftRun();
    const solid = sc.getObjectByName('dunes:solid'); const w = solid.geometry.attributes.aSway; const n = w.count;
    expect(n).toBe(solid.geometry.attributes.position.count);
    let moving = 0; for (let i = 0; i < n; i++) { const v = w.getX(i); expect(v >= 0 && v <= 0.3 + 1e-6).toBe(true); if (v > 0) { moving++; expect(i).toBeGreaterThanOrEqual(n - DR.DRESS.all * 3); } }
    expect(moving).toBeGreaterThan(20); expect(moving).toBeLessThan(200);
    expect(solid.userData.wind).toBe(sc.getObjectByName('dunes:soft').userData.wind);
    expect(solid.material.customProgramCacheKey()).toBe('dunes-sway');
    l.update(0.03, 5, new THREE.Vector3(0, 0, 30), new THREE.PerspectiveCamera(), null);
    expect(solid.userData.wind.uWindAmp.value).toBeGreaterThan(0.25);
    const rm = driftRun(null, true); rm.l.update(0.03, 5, new THREE.Vector3(0, 0, 30), new THREE.PerspectiveCamera(), null);
    expect(rm.sc.getObjectByName('dunes:solid').userData.wind.uWindAmp.value).toBe(0); rm.l.dispose(); l.dispose();
  });
  it('the gust travels (the shader phase depends on where the point is) and the pass reads no clock and no random number', () => {
    const rig = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial()); rig.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
    SWY.addSway(rig); const sh = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>' }; rig.material.onBeforeCompile(sh);
    expect(sh.vertexShader).toMatch(/uWindT \* 0\.5 - transformed\.x/);
    for (const f of ['dunesdrift', 'dunessway', 'dunesdress']) { const src = readSource(`src/world/${f}.js`); expect(src, f).not.toMatch(/Math\.random|performance\.now|Date\.now|requestAnimationFrame/); expect(src, f).not.toMatch(/Light\(|colliders/); }
  });
});

describe('Dune Oasis beauty pass: light and color (src/world/duneslight.js)', () => {
  const Lt = () => import('../src/world/duneslight.js');
  const tris = (m) => (m ? m.geometry.index.count / 3 : 0);
  const solids = P.dunesColliders();
  it('is seeded, and every fan stands inside the bounds, off the pool\'s water and off every collider\'s middle', async () => {
    const { lightPlan } = await Lt();
    expect(JSON.stringify(lightPlan())).toBe(JSON.stringify(lightPlan()));
    for (const f of lightPlan()) {
      expect(inside(f.x, f.z), JSON.stringify(f)).toBe(true);
      expect(P.inPool(f.x, f.z, 0), JSON.stringify(f)).toBe(false);
      for (const c of solids) expect(Math.hypot(f.x - c.x, f.z - c.z), `${JSON.stringify(f)} / ${JSON.stringify(c)}`).toBeGreaterThan(Math.min(c.r * 0.5, 0.2));
    }
  });
  it('keeps to its budget: round fans of 12 sides, at most 500 triangles, LOW at most half, LITE none', async () => {
    const { fansFor, buildLight, MAX_TRIANGLES, SIDES } = await Lt();
    const full = buildLight(fansFor('high')), low = buildLight(fansFor('low')), lite = buildLight(fansFor('lite'));
    expect(full.isMesh).toBe(true);
    expect(SIDES).toBeGreaterThanOrEqual(12);
    expect(tris(full)).toBeLessThanOrEqual(MAX_TRIANGLES);
    expect(tris(full)).toBeGreaterThan(300);
    expect(tris(low)).toBeLessThanOrEqual(tris(full) / 2);
    expect(tris(low)).toBeGreaterThan(0);
    expect(lite).toBeNull();
  });
  it('is one soft, unlit, shadowless mesh in the built place (trimmed by the life: half on LOW, hidden on LITE), faint, with no light, collider, random number or clock', async () => {
    const { MAX_TRIANGLES } = await Lt();
    const m = scene.getObjectByName('dunes:light');
    expect(scene.children.filter((c) => c.name === 'dunes:light')).toHaveLength(1);
    expect(m.castShadow).toBe(false); expect(m.receiveShadow).toBe(false);
    expect(m.material.transparent).toBe(true); expect(m.material.depthWrite).toBe(false); expect(m.material.map).toBeTruthy();
    const a = m.geometry.getAttribute('color');
    expect(a.itemSize).toBe(4);
    for (let i = 0; i < a.count; i++) expect(a.getW(i)).toBeLessThanOrEqual(0.28); // a soft touch, never a solid patch
    const hold = (tier) => { const sc = new THREE.Scene(); build(sc); const life = area.life({ scene: sc, reducedMotion: true, tier }); const lm = sc.getObjectByName('dunes:light'); const out = { visible: lm.visible, drawn: lm.geometry.drawRange.count / 3 }; life.dispose(); return out; };
    const hi = hold({ name: 'high' }), lo = hold({ name: 'low' }), lite = hold({ name: 'lite' });
    expect(hi.drawn).toBeLessThanOrEqual(MAX_TRIANGLES); expect(lo.drawn).toBeLessThanOrEqual(hi.drawn / 2); expect(lo.drawn).toBeGreaterThan(0); expect(lite.visible).toBe(false);
    const src = readSource('src/world/duneslight.js');
    expect(src).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|new THREE\.\w*Light|Colliders|requestAnimationFrame/);
    expect(readSource('src/world/dunesstageb.js')).toMatch(/drawLight\(scene\)/);
  });
});

describe('Dune Oasis beauty pass: undergrowth (src/world/dunesundergrowth.js)', () => {
  it('plants the green banks the same every time, inside the walk, off the water, the walking lines, every collider, the flat places and the places of interest, in capped drifts', async () => {
    const U = await import('../src/world/dunesundergrowth.js');
    const a = U.undergrowthPlan();
    expect(JSON.stringify(U.undergrowthPlan())).toBe(JSON.stringify(a));
    expect(a.dry.length).toBeGreaterThan(10); expect(a.wet.length).toBeGreaterThan(8);
    expect(a.dry.length + a.wet.length).toBeLessThanOrEqual(64); // 38 triangles a tuft: at most about 2,430 of the pass's 2,500
    const solids = P.dunesColliders();
    for (const s of [...a.dry, ...a.wet]) {
      expect(inside(s.x, s.z, 2), JSON.stringify(s)).toBe(true);
      expect(P.inPool(s.x, s.z, 0.3), JSON.stringify(s)).toBe(false);
      for (const c of solids) expect(Math.hypot(s.x - c.x, s.z - c.z), `${JSON.stringify(s)} / ${JSON.stringify(c)}`).toBeGreaterThan(c.r + 0.85);
      for (const f of P.FLATS.filter((q) => q.id !== 'pool')) expect(Math.hypot(s.x - f.x, s.z - f.z), JSON.stringify(s)).toBeGreaterThan(f.r);
      for (const q of P.DUNES_POIS) expect(Math.hypot(s.x - q.x, s.z - q.z), JSON.stringify(s)).toBeGreaterThan(2.5);
      for (const [x0, z0, x1, z1] of U.LINES) { // nothing on the walking lines
        const t = Math.max(0, Math.min(1, ((s.x - x0) * (x1 - x0) + (s.z - z0) * (z1 - z0)) / ((x1 - x0) ** 2 + (z1 - z0) ** 2)));
        expect(Math.hypot(s.x - (x0 + (x1 - x0) * t), s.z - (z0 + (z1 - z0) * t)), JSON.stringify(s)).toBeGreaterThan(2.3);
      }
    }
    for (const s of a.wet) expect(Math.hypot(s.x - P.POOL.x, s.z - P.POOL.z)).toBeLessThan(14); // the wet fringe stays at the pool
  });
  it('draws two meadows (dry and wet), half on LOW, none on LITE, and a steady still frame in reduced motion', async () => {
    const U = await import('../src/world/dunesundergrowth.js');
    const count = (tier, reducedMotion = false) => { const s = U.createUndergrowth({ tier, reducedMotion }); let n = 0; let meshes = 0; s.object.traverse((o) => { if (o.isInstancedMesh) { n += o.count; meshes++; } }); s.dispose(); return { n, meshes }; };
    const hi = count('high'); const lo = count('low'); const lite = count('lite');
    const plan = U.undergrowthPlan();
    expect(hi.meshes).toBe(2); expect(hi.n).toBe(plan.dry.length + plan.wet.length);
    expect(lo.n).toBeLessThanOrEqual(Math.ceil(hi.n / 2) + 2); expect(lo.n).toBeGreaterThan(0);
    expect(lite.n).toBe(0); expect(lite.meshes).toBe(0);
    const still = U.createUndergrowth({ tier: 'high', reducedMotion: true });
    const snap = () => { const arr = []; still.object.traverse((o) => { if (o.isInstancedMesh) arr.push(Array.from(o.instanceMatrix.array)); }); return JSON.stringify(arr); };
    const before = snap(); still.update(3, { x: 0, z: 0 }); still.update(9, { x: 10, z: 31 });
    expect(snap()).toBe(before);
    still.dispose();
  });
  it('keeps the triangles within the pass budget and has no clock or random of its own', async () => {
    const U = await import('../src/world/dunesundergrowth.js');
    const s = U.createUndergrowth({ tier: 'high' }); let tris = 0;
    s.object.traverse((o) => { if (o.isInstancedMesh) tris += ((o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3) * o.count; });
    s.dispose();
    expect(tris).toBeLessThanOrEqual(2500);
    expect(readSource('src/world/dunesundergrowth.js')).not.toMatch(/Math\.random|performance\.now|Date\.now/);
  });
});
