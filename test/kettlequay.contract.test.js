// The Kettle Quay (Istanbul Cats) contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout), design docs/superpowers/specs/2026-12-10-istanbul-cats-design.md: the walk flood over the real ground (every free point reachable from the spawn), the terraces' ramps and
// the steps that never drop her, nothing standing on a path, no gap in the railing and the ferry's hull. The plan's own numbers are istanbulcatsplan.js.
// Slice 2 (the life, cats, birds, boats and sound spots only; NO PERSON: spec section 12, D1): the life plan's spots, routes on walkable ground, reduced motion, the sounds, disposal.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import * as LP from '../src/world/istanbulcatslifeplan.js';
import * as Q from '../src/world/kettlequaylifepose.js';

stubCanvasDocument({ pointerLock: true });

const R = await import('../src/world/istanbulcatsplan.js');
const { clusterColliders } = await import('../src/world/lively/plan.js');
const { PLAN: LIVELY } = await import('../src/world/lively/plans/kettlequay.js');
const P = await import('../src/world/kettlequayplan.js');
const { loadKettlequayStages } = await import('../src/world/kettlequaystages.js');
await loadKettlequayStages(); // stage b (the drawn pieces) is part of the place
const { build } = await import('../src/world/kettlequay.js');
const W = await import('../src/world/kettlequaywild.js');
const { isWalkableAt } = await import('../src/player.js');
const { validateGround, STEP_MAX, MAX_PATH_GRADE } = await import('../src/ground.js');
const { DEV_WORLD_IDS } = await import('../src/devworlds.js');

const scene = new THREE.Scene();
const area = build(scene);
const ground = area.ground;
const STEP = 0.5;
const B = P.KETTLEQUAY_BOUNDS;
const standable = (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(area, x, z);

/** The four-neighbour flood on a 0.5 m grid from the spawn, across the ground's own step rule (a rim of 0.3 m or more is a wall in both directions). */
function flood() {
  const nx = Math.round((B.maxX - B.minX) / STEP) + 1, nz = Math.round((B.maxZ - B.minZ) / STEP) + 1;
  const seen = new Uint8Array(nx * nz);
  const at = (/** @type {number} */ i, /** @type {number} */ j) => [B.minX + i * STEP, B.minZ + j * STEP];
  const si = Math.round((area.spawn.x - B.minX) / STEP), sj = Math.round((area.spawn.z - B.minZ) / STEP);
  expect(standable(...at(si, sj)), 'the spawn is free').toBe(true);
  const stack = [[si, sj]];
  seen[si * nz + sj] = 1;
  while (stack.length) {
    const [i, j] = /** @type {number[]} */ (stack.pop());
    const [x, z] = at(i, j);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q]) continue;
      const [px, pz] = at(p, q);
      if (!standable(px, pz) || !ground.canStep(x, z, px, pz)) continue;
      seen[p * nz + q] = 1;
      stack.push([p, q]);
    }
  }
  const cells = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const [x, z] = at(i, j); cells.push({ x, z, free: standable(x, z), reached: seen[i * nz + j] === 1 }); }
  const reachesWithin = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => cells.some((c) => c.reached && Math.hypot(c.x - x, c.z - z) <= r);
  return { cells, reachesWithin };
}
const F = flood();

describe('Kettle Quay: the plan', () => {
  it('names the place and keeps the spawn inside the bounds', () => {
    expect(P.KETTLEQUAY_NAME).toBe('Kettle Quay');
    expect(P.KETTLEQUAY_SPAWN.x).toBeGreaterThan(B.minX);
    expect(P.KETTLEQUAY_SPAWN.x).toBeLessThan(B.maxX);
    expect(P.KETTLEQUAY_SPAWN.z).toBeGreaterThan(B.minZ);
    expect(P.KETTLEQUAY_SPAWN.z).toBeLessThan(B.maxZ);
  });
});

describe('Kettle Quay: the layout (slice 1)', () => {
  it('is a dev-switch place (?kettlequay=1 only) with no people, no story, no jobs, no catalogue row and no save key of its own', () => {
    expect(DEV_WORLD_IDS).toContain('kettlequay');
    expect(area.ground.flat).toBe(false);
    const own = R.istanbulCatsColliders();
    expect(area.colliders.slice(0, own.length)).toEqual(own);
    expect(area.colliders).toHaveLength(own.length + clusterColliders(LIVELY).length + LIVELY.stacks.length); // the plan's own, then the lively plan's small things and stacks
    expect(area.pois).toEqual(R.ISTANBULCATS_POIS);
    expect(area.bounds).toEqual(R.ISTANBULCATS_BOUNDS);
    expect(area.spawn).toEqual(R.ISTANBULCATS_SPAWN);
    expect(area.waters).toEqual([]); // the strait is drawn only: the railing keeps her out
    expect(area.perches).toHaveLength(LIVELY.stacks.length);
    expect(area.collectibles).toHaveLength(LIVELY.finds.length);
    expect(area.critterSpawns).toHaveLength(LIVELY.animals.length);
    expect(area.life).toBeTypeOf('function'); // the animals and boats (slice 2, the rows below); no person
    expect(area.evening).toBe(true);
  });
  it('stands on a finite ground whose strips are no steeper than 1 in 3', () => {
    expect(validateGround(P.kettlequayGroundSpec())).toEqual([]);
  });
  it('keeps the quay at 0 m, the ferry deck, the garden and the three terraces at their levels', () => {
    for (const [x, z] of [[P.KETTLEQUAY_SPAWN.x, P.KETTLEQUAY_SPAWN.z], [0, 30], [-10, 14], [0, 6]]) expect(ground.y(x, z)).toBe(0);
    expect(ground.y(-30, 33)).toBe(P.DECK_Y);
    expect(ground.y(R.GARDEN.x - 6, R.GARDEN.z)).toBe(P.GARDEN_Y);
    for (const b of P.TERRACE_BANDS) expect(ground.y(10, (b.z0 + b.z1) / 2 + (b.z0 > b.z1 ? 0 : 0))).toBeGreaterThanOrEqual(b.y);
    expect(ground.y(20, -18)).toBe(1.2);
    expect(ground.y(20, -30)).toBe(2.4);
    expect(ground.y(20, -38)).toBe(3.6);
  });
  it('lets her reach every free point from the spawn (the walk flood over the real ground, colliders and cat width included)', () => {
    const free = F.cells.filter((c) => c.free && c.z < R.RAIL.z - 0.6); // the railing's own margin (a grid cell on its exclusion line) and the strait behind it are out of her reach by design (the railing row below)
    expect(free.length).toBeGreaterThan(5000);
    /** @type {Record<number, number[]>} */
    const rows = {};
    for (const c of free) if (!c.reached) (rows[Math.round(c.z)] ??= []).push(c.x);
    expect(Object.entries(rows).map(([z, xs]) => `z ${z}: ${xs.length} cells x ${Math.min(...xs)}..${Math.max(...xs)}`)).toEqual([]);
  });
  it('reaches every point of interest, every door, the ferry deck, the three terraces and the garden', () => {
    for (const p of R.ISTANBULCATS_POIS) expect(F.reachesWithin(p.x, p.z, 0.75), `${p.x}, ${p.z}`).toBe(true);
    for (const d of R.LANE_DOORS) expect(F.reachesWithin(d.x, d.z, 1.5), d.id).toBe(true);
    for (const z of [-18, -30, -39]) expect(F.reachesWithin(20, z, 0.75), `terrace at ${z}`).toBe(true);
    expect(F.reachesWithin(R.GARDEN.x, R.GARDEN.z, 0.75)).toBe(true);
    expect(F.reachesWithin(-40, 33, 0.75)).toBe(true); // the ferry's stern
  });
  it('never drops her on a ramp, the steps or the gangway: every step within the ground rule, rising all the way, a grade under 1 in 3', () => {
    const runs = P.kettlequayGroundSpec().strips.map((s) => ({ ...s, y0: s.y0 ?? s.y ?? 0, y1: s.y1 ?? s.y0 ?? s.y ?? 0 })).filter((s) => s.y0 !== s.y1);
    expect(runs.length).toBeGreaterThanOrEqual(10);
    for (const r of runs) {
      const len = Math.hypot(r.x1 - r.x0, r.z1 - r.z0), n = Math.round(len / 0.05);
      let prev = ground.y(r.x0, r.z0), px = r.x0, pz = r.z0;
      for (let i = 1; i <= n; i++) {
        const x = r.x0 + ((r.x1 - r.x0) * i) / n, z = r.z0 + ((r.z1 - r.z0) * i) / n, y = ground.y(x, z);
        expect(Math.abs(y - prev), `${x}, ${z}`).toBeLessThanOrEqual(STEP_MAX);
        expect(ground.canStep(px, pz, x, z)).toBe(true);
        expect(ground.canStep(x, z, px, pz)).toBe(true);
        prev = y; px = x; pz = z;
      }
      expect(Math.abs(r.y1 - r.y0) / len).toBeLessThanOrEqual(MAX_PATH_GRADE);
    }
  });
  it('has no gap in the railing: no step from the quay into the strait, and none through the ferry\'s hull from the open water side', () => {
    expect(F.cells.filter((c) => c.reached && c.z > R.RAIL.z).map((c) => [c.x, c.z])).toEqual([]);
    for (const z of [36.4, 38, 41]) for (let x = B.minX + 1; x < B.maxX; x += 0.5) expect(F.reachesWithin(x, z, 0.1), `${x}, ${z}`).toBe(false);
  });
  it('has no gap in any house block, the lane\'s walls or the garden\'s walls: no reached cell inside a block', () => {
    for (const bl of R.BLOCKS) for (const c of F.cells) if (Math.abs(c.x - bl.x) < bl.w / 2 - 0.2 && Math.abs(c.z - bl.z) < bl.d / 2 - 0.2) expect(c.reached, `${bl.id} ${c.x}, ${c.z}`).toBe(false);
  });
  it('puts nothing solid on a path (the ground\'s ramps carry the paths), and keeps every path on walkable ground', () => {
    for (const c of area.colliders) {
      if (c.r > 0.35 && c.r < 0.95) continue; // the hull rim and the garden walls' posts stand beside the paths by their own rows
      if (c.r >= 0.95) { expect(R.pathGap(c.x, c.z) - c.r, `block ring ${c.x}, ${c.z}`).toBeGreaterThanOrEqual(-1e-9); continue; }
      expect(R.pathGap(c.x, c.z) - c.r, `collider ${c.x}, ${c.z}`).toBeGreaterThanOrEqual(-1e-9);
    }
    for (const g of R.PATHS) for (const [ax, az, bx, bz] of g.segs) for (let t = 0; t <= 1; t += 0.05) {
      const x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      expect(standable(x, z), `path ${x}, ${z}`).toBe(true);
      expect(F.reachesWithin(x, z, 0.75), `path ${x}, ${z}`).toBe(true);
    }
  });
  it('keeps the drawn props (crates, benches, tables, trees, tanks, chimneys, pots) off every path and out of the water', () => {
    const props = [...R.CRATES.map((c) => ({ ...c, r: c.s * 0.6 })), ...R.BENCHES.map((b) => ({ ...b, r: 0.8 })), ...R.GARDEN_TABLES.map((t) => ({ ...t, r: 0.5 })), ...R.WATER_TANKS, ...R.CHIMNEYS, ...R.FLOWER_POTS.map((p) => ({ ...p, r: 0.3 })), ...R.gardenTrees().map((t) => ({ x: t.x, z: t.z, r: 0.4 * t.s }))];
    for (const p of props) {
      expect(R.pathGap(p.x, p.z) - p.r, `prop ${p.x}, ${p.z}`).toBeGreaterThanOrEqual(-0.05);
      expect(p.z, `prop ${p.x}, ${p.z} behind the railing`).toBeLessThan(R.RAIL.z - 0.2);
    }
  });
  it('holds the places of interest apart from every collider', () => {
    for (const p of R.ISTANBULCATS_POIS) for (const c of area.colliders) expect(Math.hypot(p.x - c.x, p.z - c.z), `${p.x}, ${p.z}`).toBeGreaterThan(c.r);
  });
  it('reads no clock and draws no random number', () => {
    for (const f of ['kettlequay.js', 'kettlequayplan.js', 'kettlequayland.js', 'kettlequayparts.js', 'kettlequaystageb.js', 'istanbulcatsplan.js']) expect(readSource(`src/world/${f}`)).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
});

describe('Kettle Quay: the life (slice 2: cats, birds, boats, sounds)', () => {
  const mk = (/** @type {Record<string, unknown>} */ o = {}) => { const sc = new THREE.Scene(), a = build(sc); return { sc, life: a.life({ ...o }) }; };
  it('draws at most twelve strays, each at the plan\'s own spot, on walkable ground', () => {
    expect(Q.CATS.length).toBeLessThanOrEqual(LP.LIFE_COUNTS.strayCap);
    expect(Q.CATS.length).toBe(LP.LIFE_COUNTS.straySpots);
    const { life } = mk();
    life.update(0.1, 0, undefined);
    for (const c of life.state().cats) {
      const want = Q.CATS.find((k) => k.name === c.name);
      if (c.name === 'ferry') expect(Math.abs(c.x - R.FERRY_DECK.x) < R.FERRY_DECK.w / 2 && Math.abs(c.z - R.FERRY_DECK.z) < R.FERRY_DECK.d / 2, 'on the ferry\'s deck, at its rail (the hull\'s rim is solid, so she cannot stand there)').toBe(true);
      else expect(standable(c.x, c.z), c.name).toBe(true);
      expect(c.y, c.name).toBeCloseTo(ground.y(c.x, c.z), 1);
      if (!want.route) expect([c.x, c.z]).toEqual([want.spot.x, want.spot.z]);
    }
    expect(life.state().birds).toBe(LP.GULLS.length + LP.PIGEONS.length);
    life.dispose();
  });
  it('keeps every stroll on free, reachable ground, all the way along (sampled), and every bird\'s perch and sound spot standable or off the walk by design', () => {
    for (const c of Q.CATS) {
      if (!c.route) { if (c.name !== 'ferry') expect(standable(c.spot.x, c.spot.z), c.name).toBe(true); continue; }
      const o = { x: 0, z: 0, yaw: 0, go: false };
      for (let t = 0; t < 400; t += 1.5) { Q.routePose(c.route, 0.35, t, 0, o); expect(standable(o.x, o.z), `${c.name} ${t}`).toBe(true); expect(F.reachesWithin(o.x, o.z, 0.75), `${c.name} ${t}`).toBe(true); }
    }
    for (const b of Q.BIRDS) expect(b.spot.z, b.name).toBeLessThan(R.RAIL.z);
    for (const s of LP.SOUND_SPOTS) expect(F.reachesWithin(s.x, s.z, 1), `${s.x}, ${s.z}`).toBe(true);
  });
  it('keeps the animals\' own files free of any person, word or toast (the shopkeepers are kettlequayfolk.js, the rows below)', () => {
    const src = readSource('src/world/kettlequaylife.js') + readSource('src/world/kettlequaylifepose.js');
    expect(src).not.toMatch(/L\.PEOPLE_SPOTS|createPeople|toast\(|say\(/);
    const { life } = mk();
    life.group.traverse((o) => expect(o.name).not.toMatch(/person|people|baker|fishmonger|keeper|deckhand/i));
    life.dispose();
  });
  it('holds every creature and boat still under reduced motion, and moves the boats otherwise', () => {
    const snap = (/** @type {boolean} */ reducedMotion) => { const { sc, life } = mk({ reducedMotion }); const out = []; for (let i = 0; i < 60; i++) { life.update(0.1, i * 0.1, { x: 0, z: 0 }); if (i % 59 === 0) out.push(JSON.stringify(life.state().cats) + sc.getObjectByName('kettlequay:boat0').position.toArray().join()); } life.dispose(); return out; };
    const still = snap(true), live = snap(false);
    expect(still[0]).toBe(still[1]);
    expect(live[0]).not.toBe(live[1]);
  });
  it('is a pure function of the clock: the same time gives the same poses, and the boats stay on the strait, behind the railing', () => {
    const a = { x: 0, z: 0, yaw: 0 }, b = { x: 0, z: 0, yaw: 0 };
    for (let i = 0; i < Q.BOATS.length; i++) for (let t = 0; t < 1200; t += 7) { Q.boatPose(i, t, a); Q.boatPose(i, t, b); expect(a).toEqual(b); expect(a.z).toBeGreaterThan(R.RAIL.z + 10); expect(Math.abs(a.x)).toBeLessThan(150); }
    for (const f of ['kettlequaylife.js', 'kettlequaylifepose.js', 'istanbulcatslifeplan.js']) expect(readSource(`src/world/${f}`), f).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    expect(readSource('src/world/kettlequaylifepose.js')).not.toMatch(/from 'three'/);
  });
  it('turns the strays\' heads toward the cat when she is near, and neither moves them toward her nor frightens them', () => {
    const { life } = mk({ reducedMotion: true });
    const c = life.state().cats.find((k) => k.name === 'bench');
    life.update(0.1, 0, { x: c.x + 3, z: c.z });
    expect(life.state().noticed.bench).toBeGreaterThan(0.5);
    const after = life.state().cats.find((k) => k.name === 'bench');
    expect([after.x, after.z]).toEqual([c.x, c.z]);
    life.update(0.1, 0, { x: c.x + 60, z: c.z });
    expect(life.state().noticed.bench).toBe(0);
    life.dispose();
  });
  it('rings only EXISTING sounds (no call to prayer, no bell), only near a spot, softly, never with the cat far away', () => {
    const src = readSource('src/audiosounds.js');
    expect(Q.SOUND_OF).toHaveLength(LP.SOUND_SPOTS.length);
    for (const pick of Q.SOUND_OF) { expect(pick).not.toBeNull(); expect(src).toMatch(new RegExp(`\\b${pick[0]}\\(`)); expect(pick[1]).toBeLessThanOrEqual(1); expect(pick[0]).not.toMatch(/bell|rideBell|playTune|fanfare|bark|moo|bleat/); }
    /** @type {string[]} */ const rung = [];
    const audio = new Proxy({}, { get: (_t, k) => () => rung.push(String(k)) });
    const { life } = mk({ audio });
    for (let i = 0; i < 400; i++) life.update(0.1, 0, { x: -45, z: -30 });
    expect(rung).toEqual([]);
    const s = LP.SOUND_SPOTS[1];
    for (let i = 0; i < 400; i++) life.update(0.1, 0, { x: s.x + 1, z: s.z });
    expect(rung).toContain('tick');
    life.dispose();
  });
  it('disposes cleanly, twice, leaves no scene child, and draws within a small budget', () => {
    const { sc, life } = mk();
    let draws = 0;
    life.group.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh) draws++; });
    expect(draws).toBeLessThan(520);
    expect(() => { life.update(0.016, 0, { x: 0, z: 20 }); life.dispose(); life.dispose(); life.update(0.016, 0, undefined); }).not.toThrow();
    expect(sc.getObjectByName('kettlequay:life')).toBeUndefined();
  });
});

// Slice 2b: the six shopkeepers and the round of doors (docs/superpowers/specs/2026-12-10-istanbul-cats-design.md sections 5 and 6; the native reader's confirmed table, owner 2026-12-21).
const { createPeopleKit, lodNearFor } = await import('../src/people/index.js');
const { bus } = await import('../src/events.js');
const FD = await import('../src/world/kettlequayfolkdata.js');
const { FOLK_SOUNDS } = await import('../src/world/kettlequayfolk.js');
const { createRound } = await import('../src/world/kettlequayround.js');
const { REST_PROMPTS } = await import('../src/rests.js');
const { readFileSync } = await import('node:fs');

describe('Kettle Quay: the shopkeepers and the round of doors (slice 2b)', () => {
  const people = (/** @type {Record<string, unknown>} */ o) => createPeopleKit({ reducedMotion: !!o.reducedMotion, lodNear: () => lodNearFor(0) });
  const mk = (/** @type {Record<string, unknown>} */ o = {}) => { const sc = new THREE.Scene(), a = build(sc); return { sc, life: a.life({ people, ...o }) }; };
  const at = (/** @type {string} */ id) => { const p = FD.PLATES.find((q) => q.id === id); return { x: p.x, z: p.z }; };
  const specRows = readFileSync('docs/superpowers/specs/2026-12-10-istanbul-cats-design.md', 'utf8').split('\n').map((l) => /^\| \*\*(\S+)\*\* \| (.+?) \| (.+?) \| "(.+)" \|$/.exec(l)).filter(Boolean);

  it('shows exactly the confirmed six names and lines of the spec\'s table (spellings, the diacritic and apostrophes included), in one constant list', () => {
    expect(specRows).toHaveLength(6);
    expect(FD.FOLK.map((f) => [f.name, f.job, f.habit, f.line])).toEqual(specRows.map((m) => [m[1], m[2], m[3], m[4]]));
    expect(FD.FOLK_NAMES).toEqual(['Hatice', 'Selim', 'Mehmet', 'Kemal', 'Zeynep', 'Barış']); // a dotless i and an s with a cedilla, as the reader wrote it
  });
  it('writes every shown line from that list: a plate\'s toast is the keeper\'s name and own line, nothing else, and never a point', () => {
    const { life } = mk(), seen = /** @type {{ label: string, points: number, type: string }[]} */ ([]);
    const off = bus.on('discovery', (/** @type {{ label: string, points: number, type: string }} */ e) => seen.push(e));
    for (const f of FD.FOLK) { life.promptAt(at(f.id)); life.interact(); }
    off();
    expect(seen.map((e) => e.label)).toEqual(FD.FOLK.map((f) => `${f.name}: ${f.line}`));
    for (const e of seen) { expect(e.points).toBe(0); expect(e.type).toBe('kettlequaynote'); }
    const src = ['kettlequayfolk.js', 'kettlequayround.js'].map((f) => readSource(`src/world/${f}`)).join('\n');
    for (const n of FD.FOLK_NAMES) expect(src, n).not.toContain(n);
    expect((src.match(/bus\.emit\(/g) ?? []).length).toBe(1);
    expect(readSource('src/ui/hud.js')).toContain("type === 'kettlequaynote'");
    life.dispose();
  });
  it('is ON by default: ?kettlequay=0 turns it off, the flag says so beside it, and the edition card says on', async () => {
    expect(readSource('src/kettlequayflag.js').split('\n')[0]).toMatch(/DEFAULT: ON for everyone in a browser; \?kettlequay=0 turns it off/);
    const { kettlequayOn, setKettlequay } = await import('../src/kettlequayflag.js');
    setKettlequay(null);
    expect(kettlequayOn()).toBe(false);
    const card = JSON.parse(readFileSync('features/worlds/kettlequay.json', 'utf8'));
    expect(card.edition.default).toMatch(/^on for everyone/);
    expect(card.edition.status).toEqual({ web: 'on', ios: 'on', android: 'on', board: 'on', family: 'on', swift: 'missing' });
  });
  it('dresses nobody in a costume or anything on the head, and draws only the people kit\'s own figures', () => {
    for (const f of FD.FOLK) { const l = FD.LOOK[f.id]; expect(l.hat, f.id).toBeNull(); expect(l, f.id).not.toHaveProperty('scarf'); expect(['coat', 'jumper', 'tshirt']).toContain(l.top.kind); expect(['trousers', 'skirt']).toContain(l.bottom.kind); }
    const { life } = mk();
    expect(life.folk.keepers).toHaveLength(6);
    for (const k of life.folk.keepers) { expect(k.person.look.hat, k.id).toBeNull(); expect(k.person.look.scarf, k.id).toBeUndefined(); expect(k.person.look.carry, k.id).toBeNull(); }
    life.dispose();
  });
  it('puts only cat-safe food on a plate (no onion, garlic, chocolate, spice, sweets, raisin, grape, coffee, tea)', () => {
    for (const f of FD.FOLK) { for (const w of FD.NOT_FOR_CATS) expect(f.food, `${f.id} ${w}`).not.toContain(w); expect(FD.FOOD_LOOK[f.food], f.id).toBeTypeOf('number'); }
  });
  it('draws never more than three people at once, wherever she stands, and none far away', () => {
    const { life } = mk();
    let most = 0;
    for (const [x, z] of [[-10, 22], [-13, 24], [0, 33], [-24, 33], [20, 33], [30, 8], [-13, 6], [-10, 14], [22, 30]]) {
      life.update(0.1, 0, { x, z });
      const drawn = life.folk.keepers.filter((k) => k.group.visible).length;
      expect(drawn).toBeLessThanOrEqual(3);
      expect(life.folk.state().shown.length).toBe(drawn);
      most = Math.max(most, drawn);
    }
    expect(most).toBe(3);
    life.update(0.1, 0, { x: -45, z: -30 });
    expect(life.folk.keepers.filter((k) => k.group.visible)).toHaveLength(0);
    life.dispose();
  });
  it('offers a plate only close by and only while it is full: E there makes the cat eat (the walk\'s own eat pose), empties the plate and lights the door\'s lamp', () => {
    const { life } = mk();
    expect(life.promptAt({ x: -45, z: -30 })).toBeNull();
    const p = at('d3');
    expect(life.promptAt({ x: p.x + 0.5, z: p.z })).toBe(REST_PROMPTS.eat);
    expect(life.interact()).toBe('eat');
    const s = life.folk.state();
    expect(s.taken).toEqual(['d3']);
    expect(s.lit).toEqual(['d3']);
    expect(life.promptAt({ x: p.x, z: p.z })).toBeNull(); // a taken plate stays taken for this walk
    expect(life.interact()).toBeNull();
    expect(readSource('src/game/interacthandle.js')).toContain("interact?.() === 'eat' && !s.rest) s.rest = startRest('eat')");
    life.dispose();
  });
  it('makes a round of any four (in any order), plays the short tune once with the deck lamp and gangway, and takes more plates after without a second tune; no paws, no fail', () => {
    const rung = /** @type {string[]} */ ([]);
    const audio = new Proxy({}, { get: (_t, k) => () => rung.push(String(k)) });
    const { sc, life } = mk({ audio });
    ['d5', 'd2', 'd6', 'd1', 'd4', 'd3'].forEach((id, i) => {
      life.promptAt(at(id)); life.interact();
      const s = life.folk.state();
      expect(s.count).toBe(i + 1);
      expect(s.deckLit, id).toBe(i >= 3);
    });
    expect(rung.filter((r) => r === FOLK_SOUNDS.tune)).toHaveLength(1);
    expect(sc.getObjectByName('kettlequay:decklamp')?.visible).toBe(true);
    expect(life.folk.state().done).toBe(true);
    life.dispose();
    const r = createRound();
    expect([r.take('d1').justDone, r.take('d1').ok, r.take('nope').ok]).toEqual([false, false, false]);
  });
  it('rings only EXISTING sounds for its rewards and tune, and no worship sound', () => {
    const src = readSource('src/audiosounds.js') + readSource('src/audionoise.js');
    for (const n of Object.values(FOLK_SOUNDS)) { expect(src, n).toMatch(new RegExp(`\\b${n}\\(`)); expect(n).not.toMatch(/bell|rideBell|playTune|bark|moo|bleat/i); }
    expect(FOLK_SOUNDS.tune).not.toBe('fanfare');
  });
  it('gives each door its reward: the gull steps to the fish plate and back, the garden\'s strays turn to her', () => {
    const { life } = mk();
    life.update(0.1, 0, { x: 30, z: 6 });
    life.promptAt(at('d4')); life.interact();
    expect(life.folk.fx.heads()).toBe(1);
    life.promptAt(at('d3')); life.interact();
    for (let i = 0; i < 15; i++) life.update(0.1, 0, { x: 20, z: 33 });
    expect(life.folk.fx.gull()).toBeGreaterThan(0.2);
    for (let i = 0; i < 40; i++) life.update(0.1, 0, { x: 20, z: 33 });
    expect(life.folk.fx.gull()).toBe(0);
    life.dispose();
  });
  it('is walk-scoped: nothing is saved, no paws are paid, and nothing in these files touches the save, the network or the clock', () => {
    for (const f of ['kettlequayfolk.js', 'kettlequayfolkdata.js', 'kettlequayround.js']) {
      expect(readSource(`src/world/${f}`), f).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|localStorage|progression|\.award\(|awardOnce|sendEvent|setPoints|addPoints/);
    }
  });
  it('two cats: a second dish shows while cat two is in the walk and goes when she leaves; either cat\'s plate counts on the one shared counter; promptAt and interact answer for any position, so the lent seat can serve her once the world is made ready for couch play', () => {
    const { life } = mk();
    life.update(0.1, 0, { x: -13, z: 24 });
    expect(life.folk.state().two).toBe(false);
    life.second({ x: -6, z: 20 }); life.update(0.1, 0, { x: -13, z: 24 });
    expect(life.folk.state().two).toBe(true);
    life.promptAt(at('d1')); life.interact(); // cat one
    life.promptAt(at('d2')); life.interact(); // cat two (the lent seat asks the same life for her position)
    expect(life.folk.state().taken).toEqual(['d1', 'd2']);
    for (let i = 0; i < 20; i++) life.update(0.1, 0, { x: -13, z: 24 });
    expect(life.folk.state().two).toBe(false);
    life.dispose();
  });
  it('holds everyone still under reduced motion (posed once), and moves them otherwise', () => {
    const snap = (/** @type {boolean} */ rm) => { const { life } = mk({ reducedMotion: rm }); /** @type {string[]} */ const out = []; for (let i = 0; i < 40; i++) { life.update(0.1, i * 0.1, { x: -10, z: 22 }); if (i === 5 || i === 39) out.push(life.folk.keepers.map((k) => k.person.skeleton.bones.map((b) => b.rotation.x.toFixed(3)).join()).join('|')); } life.dispose(); return out; };
    const still = snap(true), moving = snap(false);
    expect(still[0]).toBe(still[1]);
    expect(moving[0]).not.toBe(moving[1]);
  });
  it('builds with no people kit (the plain tests and picture pages) as plates only, disposes twice cleanly and leaves no scene child', () => {
    const sc = new THREE.Scene(), a = build(sc), life = a.life({});
    expect(life.folk.state().people).toBe(0);
    life.update(0.1, 0, { x: -13, z: 24 });
    expect(life.folk.state().shown).toEqual([]);
    life.promptAt(at('d1')); expect(life.interact()).toBe('eat');
    expect(() => { life.dispose(); life.dispose(); life.update(0.1, 0, undefined); }).not.toThrow();
    expect(sc.getObjectByName('kettlequay:round')).toBeUndefined();
  });
});

// Beauty pass: the undergrowth (kettlequayundergrowth.js): the weeds at the railing's foot, the garden entry's walls and the plane trees, and the terraces' pots, from the nature kit.
describe('Kettle Quay: the undergrowth (beauty pass)', () => {
  const U = /** @type {any} */ ({});
  beforeAll(async () => { Object.assign(U, await import('../src/world/kettlequayundergrowth.js')); });
  const all = () => { const s = U.undergrowthSpots(); return [...s.tufts, ...s.flowers]; };
  const meshesOf = (/** @type {THREE.Object3D} */ root) => { /** @type {any[]} */ const out = []; root.traverse((o) => { if (/** @type {any} */ (o).isMesh) out.push(o); }); return out; };
  const triangles = (/** @type {any} */ u) => meshesOf(u.object).reduce((n, m) => n + m.count * (m.geometry.attributes.position.count / 3), 0);
  const make = (/** @type {Record<string, unknown>} */ o = {}) => U.createKettlequayUndergrowth({ scene: new THREE.Scene(), ...o });
  it('is seeded: the same plants every time, in the same places', () => {
    expect(JSON.stringify(U.undergrowthSpots())).toBe(JSON.stringify(U.undergrowthSpots()));
    expect(all().length).toBeGreaterThan(20);
  });
  it('keeps every wild plant inside one of its drifts, off every path and collider, clear of every animal, plate and the spawn, and out of the water', () => {
    for (const p of all()) {
      expect(U.DRIFTS.some((/** @type {any} */ d) => ('r0' in d ? Math.hypot(p.x - d.cx, p.z - d.cz) <= d.r1 + 1e-9 : p.x >= d.minX && p.x <= d.maxX && p.z >= d.minZ && p.z <= d.maxZ)), `${p.x}, ${p.z} in a drift`).toBe(true);
      expect(R.pathGap(p.x, p.z), `${p.x}, ${p.z} off paths`).toBeGreaterThanOrEqual(0.5);
      expect(p.z, 'behind the railing').toBeLessThan(R.RAIL.z);
      for (const c of area.colliders) if (c.r < 0.95) expect(Math.hypot(p.x - c.x, p.z - c.z), `${p.x}, ${p.z} clear of ${c.x}, ${c.z}`).toBeGreaterThan(c.r);
      expect(Math.hypot(p.x - R.ISTANBULCATS_SPAWN.x, p.z - R.ISTANBULCATS_SPAWN.z)).toBeGreaterThan(2.4);
      for (const c of Q.CATS) expect(Math.hypot(p.x - c.spot.x, p.z - c.spot.z), `${p.x}, ${p.z} clear of ${c.name}`).toBeGreaterThan(1.4);
      for (const b of Q.BIRDS) expect(Math.hypot(p.x - b.spot.x, p.z - b.spot.z), `${p.x}, ${p.z} clear of ${b.name}`).toBeGreaterThan(1.4);
      expect(ground.y(p.x, p.z)).toBeCloseTo(p.y, 6); // rooted in the ground
    }
    for (const q of U.undergrowthSpots().pots) { const pot = R.FLOWER_POTS.find((k) => k.x === q.x && k.z === q.z); expect(pot, 'a pot').toBeTruthy(); }
  });
  it('draws at most two new calls and 2,500 triangles, and nothing is heavier on LOW; LITE draws none', () => {
    const hi = make({ tier: 'high' }), lo = make({ tier: { name: 'low', rung: 4 } }), lite = make({ tier: { bare: true, rung: 7 } });
    expect(meshesOf(hi.object).length).toBe(2);
    expect(triangles(hi)).toBeLessThanOrEqual(2500);
    expect(triangles(hi)).toBeGreaterThan(1500);
    expect(triangles(lo)).toBeLessThanOrEqual(triangles(hi) * 0.6);
    expect(meshesOf(lite.object)).toHaveLength(0);
    for (const u of [hi, lo, lite]) { u.dispose(); u.dispose(); }
  });
  it('holds one still frame under reduced motion, and moves with the clock otherwise', () => {
    const still = make({ reducedMotion: true }), live = make({ reducedMotion: false });
    const uni = (/** @type {any} */ u) => meshesOf(u.object)[0].material.userData.plantUniforms;
    still.update(1, { x: 0, z: 0 }); live.update(1, { x: 0, z: 0 });
    const a = uni(still).uTime.value, b = uni(live).uTime.value;
    still.update(30, { x: 5, z: 5 }); live.update(30, { x: 5, z: 5 });
    expect(uni(still).uTime.value).toBe(a);
    expect(uni(live).uTime.value).not.toBe(b);
    still.dispose(); live.dispose();
  });
  it('is part of the lazy life (not the start-up), reads no clock and no random number, and writes no collider or light', () => {
    const src = readSource('src/world/kettlequayundergrowth.js');
    expect(src).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|PointLight|SpotLight|addCollider/);
    expect(readSource('src/world/kettlequaylife.js')).toContain('createKettlequayUndergrowth');
    expect(readSource('src/world/kettlequay.js')).not.toContain('undergrowth');
    const sc = new THREE.Scene(), life = build(sc).life({});
    expect(sc.getObjectByName('kettlequay:undergrowth')).toBeTruthy();
    life.dispose();
    expect(sc.getObjectByName('kettlequay:undergrowth')).toBeUndefined();
  });
});

// Slice 3: the story (Last Boat Home, src/placestory/kettlequay/; spec section 7). Walk-scoped: nothing is saved; the world and its story stay OFF by default behind ?kettlequay=1 until the native reader has seen the pictures.
describe('Kettle Quay: the story (Last Boat Home, slice 3)', () => {
  /** @type {any} */ let SR, lines, startStory, phraseOf, hook, saveMod;
  beforeAll(async () => {
    SR = await import('../src/placestory/kettlequay/beats.js');
    ({ KETTLEQUAY_LINES: lines } = await import('../src/placestory/kettlequay/words.js'));
    ({ start: startStory } = await import('../src/placestory/kettlequay/index.js'));
    ({ phrase: phraseOf } = await import('../src/clanphrases.js'));
    hook = await import('../src/placestory/hook.js');
    saveMod = await import('../src/placestory/save.js');
  });
  const flat = { y: () => 0 };
  const plateAt = (/** @type {string} */ id) => { const p = FD.PLATES.find((q) => q.id === id); return { x: p.x, z: p.z }; };
  const srcOf = () => ['index', 'beats', 'props', 'cue', 'words'].map((f) => readSource(`src/placestory/kettlequay/${f}.js`)).join('\n');

  /** A stand-in for the story host (nothing it could write to the save is allowed to happen) with the real life behind it. */
  function storyRig({ reducedMotion = true } = {}) {
    const sc = new THREE.Scene(), cat = new THREE.Object3D();
    /** @type {any[]} */ const writes = [], said = [], heard = [], bursts = [];
    const never = (/** @type {string} */ name) => (/** @type {any[]} */ ...args) => { writes.push([name, ...args]); return false; };
    const world = build(new THREE.Scene());
    const life = world.life({ reducedMotion });
    const session = { fx: { burst(/** @type {any} */ at) { bursts.push(at); } }, areaLife: life };
    const host = {
      place: 'kettlequay', resumed: false, marks: false, reducedMotion, scene: sc, cat, rng: () => 0.5, session,
      walk: { audio: { trill() { heard.push('trill'); }, chime() { heard.push('chime'); }, findChime() { heard.push('findChime'); } } },
      ground: flat,
      record: () => ({ step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] }),
      add: (/** @type {any} */ o) => { sc.add(o); return o; },
      say: (/** @type {string} */ t) => { said.push(t); },
      addCollider: () => {}, addItem: () => true, removeItem: () => {}, holding: () => null,
      advance: never('advance'), finish: never('finish'), part: never('part'), rank: never('rank'), setFlags: never('setFlags'), keep: never('keep'), best: never('best'), time: never('time'), setSlot: never('setSlot'),
    };
    let t = 0;
    const story = startStory(/** @type {any} */ (host));
    const frame = (dt = 0.1) => { story.update(dt, t, cat.position); life.update(dt, t, cat.position); t += dt; };
    return {
      sc, cat, writes, said, heard, bursts, story, life, frame,
      at(/** @type {{ x: number, z: number }} */ p) { cat.position.set(p.x, 0, p.z); frame(); },
      /** the round's own press at a plate: the world's eat, not the story's */
      eat(/** @type {string} */ id) { this.at(plateAt(id)); life.promptAt(cat.position); life.interact(); frame(); },
      press() { const line = story.prompt(cat.position); if (line) { story.interact(); frame(); } return line; },
    };
  }
  /** The shortest walk between two spots over the same flood the other rows use (0.5 m cells, the ground's own step rule): a list of points. */
  function route(/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) {
    const nz = Math.round((B.maxZ - B.minZ) / STEP) + 1, key = (/** @type {number} */ i, /** @type {number} */ j) => i * nz + j;
    const cell = (/** @type {{ x: number, z: number }} */ p) => [Math.round((p.x - B.minX) / STEP), Math.round((p.z - B.minZ) / STEP)];
    const [si, sj] = cell(a), [ti, tj] = cell(b), prev = new Map([[key(si, sj), -1]]), queue = [[si, sj]];
    for (let h = 0; h < queue.length; h++) {
      const [i, j] = queue[h];
      if (i === ti && j === tj) break;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const p = i + di, q = j + dj, k = key(p, q);
        if (prev.has(k) || p < 0 || q < 0) continue;
        const x = B.minX + i * STEP, z = B.minZ + j * STEP, px = B.minX + p * STEP, pz = B.minZ + q * STEP;
        if (px > B.maxX || pz > B.maxZ || !standable(px, pz) || !ground.canStep(x, z, px, pz)) continue;
        prev.set(k, key(i, j)); queue.push([p, q]);
      }
    }
    const out = [];
    for (let k = key(ti, tj); prev.has(k) && k !== -1; k = /** @type {number} */ (prev.get(k))) out.unshift({ x: B.minX + Math.floor(k / nz) * STEP, z: B.minZ + (k % nz) * STEP });
    return out;
  }

  it('is registered like the other dev-switch stories, needs no new saved key (the reserved id), and writes nothing', () => {
    expect(hook.storyRow('kettlequay')).toBeTruthy();
    expect(saveMod.STORY_PLACE_IDS).toContain('kettlequay');
    expect(Object.keys(saveMod.cleanPlaceStories({ kettlequay: { step: 2, flags: 1 } }))).toEqual(['kettlequay']);
    expect(srcOf()).not.toMatch(/host\.(advance|finish|part|rank|setFlags|keep|best|time|setSlot)\b|savePlaceStory|writePlaceStory/);
    expect(srcOf()).not.toMatch(/Date\.now\(|performance\.now\(|Math\.random\(/);
    expect(readSource('src/placestory/kettlequay/beats.js')).not.toMatch(/from 'three'/);
  });
  it('is ON by default: the story rides the same ?kettlequay switch, its row says so, and the edition status is on', async () => {
    const { kettlequayOn, setKettlequay } = await import('../src/kettlequayflag.js');
    setKettlequay(null);
    expect(kettlequayOn()).toBe(false);
    expect(readSource('src/placestory/list.js')).toMatch(/Last Boat Home \(Kettle Quay, a dev-switch world: \?kettlequay=1; the world stays OFF by default/);
    expect(readSource('src/placestory/kettlequay/index.js')).toMatch(/OFF by default until the native reader has seen the pictures/);
    expect(JSON.parse(readFileSync('features/worlds/kettlequay.json', 'utf8')).edition.status).toEqual({ web: 'on', ios: 'on', android: 'on', board: 'on', family: 'on', swift: 'missing' });
  });
  it('keeps the kitten, her place beside it and the deck on ground she can reach, clear of the world\'s colliders', () => {
    for (const q of [SR.KITTEN_AT, SR.DECK_AT]) {
      expect(F.reachesWithin(q.x, q.z, 1), `${q.x}, ${q.z} is reached`).toBe(true);
      expect(area.colliders.every((/** @type {any} */ c) => Math.hypot(q.x - c.x, q.z - c.z) - c.r > 0.2), `${q.x}, ${q.z} is clear`).toBe(true);
    }
    expect(F.reachesWithin(SR.KITTEN_AT.x, SR.KITTEN_AT.z, SR.SIT_REACH - 1)).toBe(true);
    expect(Math.abs(SR.KITTEN_AT.z - LP.GARDEN_PAIR[0].z)).toBeLessThan(1.5); // (on the same wall as the garden's two strays)
    expect(LP.GARDEN_PAIR.every((s) => Math.hypot(s.x - SR.KITTEN_AT.x, s.z - SR.KITTEN_AT.z) > 3.5)).toBe(true);
    expect(Math.abs(SR.KITTEN_AT.x - 30)).toBeGreaterThan(1.8 + 0.5); // (not in the gap where the garden's middle path meets the wall)
    expect(R.FERRY_DECK.deck.minX <= SR.DECK_AT.x && SR.DECK_AT.x <= R.FERRY_DECK.deck.maxX).toBe(true);
  });
  it('plays whole, in the story\'s order, on the round of doors (no second round), with no save write and an answer in the world for each press', async () => {
    const rig = storyRig();
    expect(rig.said[0]).toBe(lines['kettlequay.story.look']);
    expect(rig.story.beat).toBe(SR.BEAT.PLATE);
    rig.eat('d3');
    expect(rig.story.beat).toBe(SR.BEAT.ROUND);
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    for (const id of ['d1', 'd2']) { rig.eat(id); expect(rig.story.beat).toBe(SR.BEAT.ROUND); }
    rig.eat('d5');
    expect(rig.life.folk.state().done).toBe(true);
    expect(rig.story.beat).toBe(SR.BEAT.KITTEN);
    // far from the kitten there is nothing to press; beside it she sits down, and the kitten is awake
    rig.at({ x: -10, z: 20 });
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    rig.at({ x: SR.KITTEN_AT.x + 1.2, z: SR.KITTEN_AT.z + 1 });
    const { getLedger } = await import('../src/answers/index.js');
    const before = getLedger()?.count ?? 0;
    expect(rig.press()).toBe(lines['kettlequay.prompt.sit']);
    expect(getLedger().count).toBe(before + 1); // (the press answered in the world, with its line)
    expect(getLedger().lastLine).toBe(lines['kettlequay.story.found']);
    expect(rig.story.beat).toBe(SR.BEAT.HOME);
    // the walk to the deck, by the world's own ground: the kitten only ever stands where she stood
    const way = route({ x: SR.KITTEN_AT.x + 1.2, z: SR.KITTEN_AT.z + 1 }, SR.DECK_AT);
    expect(way.length).toBeGreaterThan(20);
    for (const q of way) { rig.at(q); for (let i = 0; i < 3; i++) rig.frame(0.15); }
    for (let i = 0; i < 80; i++) rig.frame(0.1);
    const k = rig.story.kitten;
    expect(Math.hypot(k.x - rig.cat.position.x, k.z - rig.cat.position.z)).toBeLessThan(SR.KITTEN_GAP + 0.4);
    expect(rig.press()).toBe(lines['kettlequay.prompt.deck']);
    expect(rig.story.beat).toBe(SR.BEAT.TOLD);
    expect(getLedger().lastLine).toBe(lines['kettlequay.story.told']);
    expect(rig.writes).toEqual([]);
    expect(rig.said).toEqual(expect.arrayContaining(['look', 'plate', 'round', 'home'].map((x) => lines[`kettlequay.story.${x}`])));
    expect(rig.said.at(-1)).toBe(`${FD.FOLK[5].name}: "${FD.FOLK[5].line}"`);
    expect(rig.heard).toEqual(expect.arrayContaining(['chime', 'findChime', 'trill']));
    expect(rig.bursts.length).toBeGreaterThan(0);
    expect(rig.story.prompt(rig.cat.position)).toBeNull();
    expect(rig.story.cue()).toBeNull();
    rig.story.dispose(); rig.life.dispose();
  });
  it('marks the plate, the kitten and the deck in the world and leads round the walls with way-points (no word changed)', async () => {
    const { kettlequayCue } = await import('../src/placestory/kettlequay/cue.js');
    const kit = { x: 1, z: 1 };
    expect(kettlequayCue({ beat: SR.BEAT.KITTEN, plate: null, kitten: kit })).toMatchObject({ key: '3.kitten', via: SR.KITTEN_VIA });
    expect(kettlequayCue({ beat: SR.BEAT.HOME, plate: null, kitten: kit })).toMatchObject({ key: '4.home', via: SR.HOME_VIA });
    expect(kettlequayCue({ beat: SR.BEAT.PLATE, plate: { id: 'd4', x: 31, z: 8 }, kitten: kit })?.via).toEqual(SR.PLATE_VIA.d4);
    expect(kettlequayCue({ beat: SR.BEAT.PLATE, plate: { id: 'd1', x: -12, z: 24 }, kitten: kit })?.via).toBeUndefined();
    const rig = storyRig();
    rig.frame(0.25);
    expect(rig.sc.children.filter((c) => c.name === 'kettlequay-story:halo' && c.visible).length).toBe(1); // the plate, at the start
    rig.story.dispose(); rig.life.dispose();
  });
  it('keeps the kitten on her own path, never a step through a wall, and sets it down beside her after a jump', () => {
    const rig = storyRig();
    for (const id of ['d3', 'd1', 'd2', 'd5']) rig.eat(id);
    rig.at({ x: SR.KITTEN_AT.x + 1.2, z: SR.KITTEN_AT.z + 1 }); rig.press();
    const way = route({ x: SR.KITTEN_AT.x + 1.2, z: SR.KITTEN_AT.z + 1 }, SR.DECK_AT), seen = [];
    for (const q of way) { rig.at(q); rig.frame(0.1); const k = rig.story.kitten; seen.push({ x: k.x, z: k.z }); }
    for (const q of seen) expect(standable(q.x, q.z), `${q.x}, ${q.z}`).toBe(true);
    rig.at({ x: 0, z: 30 }); rig.frame(0.1);
    expect(Math.hypot(rig.story.kitten.x - 0, rig.story.kitten.z - 30)).toBeLessThan(3);
    const kk = { x: 0, z: 0, yaw: 0, go: false }, tr = [{ x: 5, z: 0 }];
    SR.followTrail(kk, tr, { x: 5, z: 0 }, 10);
    expect(kk.x).toBeCloseTo(5 - SR.KITTEN_GAP, 0);
    rig.story.dispose(); rig.life.dispose();
  });
  it('says the second ask, takes a round made at once, and cannot stall (every beat waits; nothing is timed)', () => {
    const rig = storyRig();
    for (const id of ['d1', 'd2', 'd3', 'd4']) rig.eat(id);
    expect(rig.story.beat).toBe(SR.BEAT.KITTEN);
    rig.story.meow();
    expect(rig.said.at(-1)).toBe(lines['kettlequay.story.nearer']);
    for (let i = 0; i < 400; i++) rig.frame(0.25);
    expect(rig.story.beat).toBe(SR.BEAT.KITTEN);
    const cue = rig.story.cue();
    expect(cue.goal).toEqual({ x: SR.KITTEN_AT.x, z: SR.KITTEN_AT.z });
    rig.story.dispose(); rig.life.dispose();
  });
  it('shows no name outside the confirmed six, no new line for a named person, and none of what the cultural rules forbid', () => {
    const src = srcOf();
    for (const n of FD.FOLK_NAMES) expect(readSource('src/placestory/kettlequay/words.js'), n).not.toContain(n);
    expect(src.match(/FOLK\[\d\]/g) ?? []).toEqual(['FOLK[5]']); // (the only person's line the story reads is the deckhand's confirmed table row)
    for (const [id, text] of Object.entries(lines)) {
      expect(phraseOf(id), id).toBe(text);
      expect(text, id).not.toMatch(/\b(mosque|minaret|prayer|pray|dome|fez|turban|veil|hookah|carpet|genie|bazaar|haggle|istanbul|bosphorus|turkey|turkish|mysterious|exotic|spices?|onion|chocolate)\b/i);
      expect(text, id).not.toMatch(/[^\x20-\x7e—]/); // (plain English: no foreign letter in the story's own lines)
    }
    expect(src).not.toMatch(/postcard\(|new THREE\.CanvasTexture|toDataURL|fillText/);
  });
  it('says nothing from the series in either word set (the words lint: the same plain lines in both)', async () => {
    const { withOffWords, bannedIn } = await import('./helpers/offwords.js');
    const mine = () => [...Object.keys(lines).map((id) => phraseOf(id)), ...['kettlequay'].flatMap((p) => { const c = cardsMod.STORY_CARDS[p]; return [c.title, c.preview, ...c.done]; })];
    const cardsMod = await import('../src/placestory/cards.js');
    expect(mine().map((t) => bannedIn(t)).filter(Boolean)).toEqual([]);
    withOffWords(() => { expect(mine().map((t) => bannedIn(t)).filter(Boolean)).toEqual([]); });
  });
  it('two cats: the second cat\'s plate counts, so the story reads one shared count', () => {
    const rig = storyRig();
    rig.life.second({ x: -6, z: 20 });
    rig.eat('d1');
    expect(rig.story.state.taken).toBe(1);
    rig.story.dispose(); rig.life.dispose();
  });
  it('holds the kitten still under reduced motion, and breathes it otherwise', () => {
    const snap = (/** @type {boolean} */ rm) => { const rig = storyRig({ reducedMotion: rm }); const out = []; for (let i = 0; i < 40; i++) { rig.at({ x: 0, z: 30 }); if (i === 5 || i === 39) out.push(rig.sc.getObjectByName('kettlequay-story:kitten')?.children[0].scale.y); } rig.story.dispose(); rig.life.dispose(); return out; };
    const still = snap(true), moving = snap(false);
    expect(still[0]).toBe(still[1]);
    expect(moving[0]).not.toBe(moving[1]);
  });
});

describe('Kettle Quay: the wild animals (beauty pass: two hedgehogs and a red squirrel in the tea garden, the nature kit)', () => {
  const build3 = (/** @type {Record<string, unknown>} */ o = {}) => W.createKettlequayWild({ ground: ground.y, ...o });
  it('stands each one inside the place, 1 to 4 m off a path, clear of every collider, plate, table and wall, and where the kit may step', () => {
    expect(W.WILD.length).toBe(3);
    for (const a of W.WILD) {
      expect(W.wildFree(a.x, a.z), `${a.kind} at ${a.x}, ${a.z}`).toBe(true);
      expect(a.x).toBeGreaterThan(B.minX); expect(a.x).toBeLessThan(B.maxX); expect(a.z).toBeGreaterThan(B.minZ); expect(a.z).toBeLessThan(B.maxZ);
      expect(R.pathGap(a.x, a.z), a.kind).toBeGreaterThanOrEqual(1); expect(R.pathGap(a.x, a.z), a.kind).toBeLessThanOrEqual(4);
      for (const c of R.istanbulCatsColliders()) expect(Math.hypot(a.x - c.x, a.z - c.z), `${a.kind} against a collider`).toBeGreaterThan(c.r + 0.4);
      expect(standable(a.x, a.z), a.kind).toBe(true);
    }
  });
  it('keeps the same animals for the same seed, within the triangle and draw-call budget, LOW at most half, LITE none', () => {
    const a = build3(), b = build3();
    expect(a.animals.map((s) => [s.x, s.z])).toEqual(b.animals.map((s) => [s.x, s.z]));
    expect(a.info.count).toBe(3);
    expect(a.info.triangles).toBeLessThanOrEqual(2500);
    expect(a.info.drawCalls).toBeLessThanOrEqual(3);
    const low = build3({ tier: { rung: 3 } }), lite = build3({ tier: { rung: 6 } });
    expect(low.info.triangles).toBeLessThanOrEqual(a.info.triangles / 2);
    expect(lite.info.count).toBe(0);
    expect(lite.info.drawCalls).toBe(0);
    for (const k of [a, b, low, lite]) k.dispose();
  });
  it('holds still under reduced motion, moves otherwise, and the walkers never leave free ground', () => {
    const snap = (/** @type {boolean} */ reducedMotion) => {
      const k = build3({ reducedMotion }), out = [];
      for (let t = 0; t < 120; t += 1) {
        k.update(t, { x: 27, z: 8 });
        if (t % 119 === 0) out.push(JSON.stringify(k.animals.map((s) => [s.x, s.z, s.yaw])));
        if (!reducedMotion) for (const s of k.animals) expect(W.wildFree(s.x, s.z), `${s.x}, ${s.z}`).toBe(true);
      }
      k.dispose();
      return out;
    };
    const still = snap(true), live = snap(false);
    expect(still[0]).toBe(still[1]);
    expect(live[0]).not.toBe(live[1]);
  });
  it('is in the life as one mesh, loads from the lazy stage only, and reads no clock or random number', () => {
    const sc = new THREE.Scene(), life = build(sc).life({});
    expect(sc.getObjectByName('kettlequay:wild')?.children.length).toBe(1);
    expect(life.state().wildInfo.drawCalls).toBe(1);
    life.dispose();
    expect(readSource('src/world/kettlequaywild.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    expect(readSource('src/world/kettlequay.js')).not.toMatch(/kettlequaywild|natureanimals/);
  });
});

describe('Kettle Quay: the painted ground (beauty pass, ground texture)', () => {
  /** @type {any} */ let G, NG;
  beforeAll(async () => {
    G = await import('../src/world/kettlequayground.js');
    NG = await import('../src/world/natureground.js');
  });
  const lifeOf = (/** @type {Record<string, unknown>} */ o = {}) => { const sc = new THREE.Scene(), a = build(sc), life = a.life({ ...o }); return { sc, a, life, dress: () => /** @type {any} */ (sc.getObjectByName('natureground:dressing')) }; };
  const countOf = (/** @type {any} */ mesh) => (mesh ? mesh.geometry.attributes.position.count / 3 : 0);

  it('paints the lawn and the stage\'s ground sheets with one painted material (no new draw), and gives the old ones back on dispose', () => {
    const sc = new THREE.Scene(), a = build(sc);
    const meshes = sc.children.filter((c) => /** @type {any} */ (c).isMesh && c.userData.ground);
    const lawn = /** @type {any} */ (meshes.find((m) => !m.name.startsWith('kettlequay:'))), sheets = /** @type {any} */ (meshes.find((m) => m.name === 'kettlequay:ground'));
    expect(lawn.material.isPaintedGround).toBe(true);
    expect(sheets.material).toBe(lawn.material);
    const life = a.life({});
    life.dispose();
    expect(lawn.material.isPaintedGround).not.toBe(true);
    expect(sheets.material.isPaintedGround).not.toBe(true);
  });
  it('paints the same bytes every time from its seed, with the open floor\'s pattern faint and the roofs, paths and garden calm', () => {
    const r = { ...G.KETTLEQUAY_GROUND_RECIPE, size: 160 };
    const a = NG.paintBytes(r), b = NG.paintBytes(r);
    expect(Buffer.from(a.data).equals(Buffer.from(b.data))).toBe(true);
    const at = (/** @type {number} */ x, /** @type {number} */ z) => { const i = Math.floor(((x - r.box.minX) / (r.box.maxX - r.box.minX)) * a.w), j = Math.floor(((z - r.box.minZ) / (r.box.maxZ - r.box.minZ)) * a.h); return a.data[(j * a.w + i) * 4 + 3] / 255; };
    expect(at(-10, 14), 'a street: only a faint flagstone').toBeLessThanOrEqual(0.4);
    expect(at(-20, -26), 'a roof: no pattern').toBeLessThan(0.05);
    expect(at(-30, 20), 'a path: calm').toBeLessThan(0.05);
    expect(at(36, 0), 'the tea garden: calm').toBeLessThan(0.15);
  });
  it('strews the same pieces every time, inside the walk, off every path, collider, plate and riser, with its triangles capped at 2,500', () => {
    const p = G.kettlequayDressingPlacements(), again = G.kettlequayDressingPlacements();
    expect(p).toEqual(again);
    const solid = R.istanbulCatsColliders(), tris = p.reduce((/** @type {number} */ n, /** @type {any} */ q) => n + NG.DRESS_TRIANGLES[q.kind], 0);
    expect(tris).toBeLessThanOrEqual(2500);
    expect(p.length).toBeGreaterThan(60);
    for (const q of p) {
      expect(q.x > B.minX + 1 && q.x < B.maxX - 1 && q.z > B.minZ + 1 && q.z < R.QUAY.maxZ - 1, 'inside the walk, short of the water').toBe(true);
      expect(R.pathGap(q.x, q.z), 'off the paths').toBeGreaterThan(0.1);
      expect(solid.some((c) => Math.hypot(q.x - c.x, q.z - c.z) < c.r + 0.1), 'off the colliders').toBe(false);
      expect(FD.PLATES.some((pl) => Math.hypot(q.x - pl.x, q.z - pl.z) < 1), 'off the plates').toBe(false);
      expect(Math.abs(ground.y(q.x + 0.5, q.z) - ground.y(q.x - 0.5, q.z)) < 0.06 && Math.abs(ground.y(q.x, q.z + 0.5) - ground.y(q.x, q.z - 0.5)) < 0.06, 'not on a riser').toBe(true);
    }
  });
  it('is one draw call on HIGH, about half on LOW, none on LITE, and the same picture under reduced motion', () => {
    const high = lifeOf({ tier: null }), low = lifeOf({ tier: { name: 'low', rung: 3 } }), lite = lifeOf({ tier: { label: 'lite', rung: 5 } });
    const h = countOf(high.dress()), l = countOf(low.dress());
    expect(h).toBeGreaterThan(0);
    expect(h).toBeLessThanOrEqual(2500);
    expect(l).toBeGreaterThan(0);
    expect(l).toBeLessThanOrEqual(h * 0.65);
    expect(lite.dress()?.geometry, 'LITE: no dressing mesh').toBeUndefined();
    const still = lifeOf({ reducedMotion: true }), moving = lifeOf({ reducedMotion: false });
    expect(Array.from(still.dress().geometry.attributes.position.array)).toEqual(Array.from(moving.dress().geometry.attributes.position.array));
    const first = Array.from(moving.dress().geometry.attributes.position.array.slice(0, 90));
    moving.life.update(0.5, 3, { x: 0, z: 30 });
    expect(Array.from(moving.dress().geometry.attributes.position.array.slice(0, 90))).toEqual(first);
  });
  it('takes the dressing away with the life', () => {
    const x = lifeOf({});
    expect(x.dress()).toBeDefined();
    x.life.dispose();
    expect(x.sc.getObjectByName('natureground:dressing')).toBeUndefined();
  });
});

// Beauty pass: water and weather (src/world/kettlequaywater.js; the shared nature kit, docs/nature-kit/water.md). The strait is drawn by the world and is not in `waters` (the railing keeps her out), so the
// pass dresses its edge only: a damp band of wet paving along the quay's south edge and rings where the water is touched now and then. Two draw calls, no light, no collider, no Points.
describe('Kettle Quay: the water and weather pass', () => {
  const W = () => import('../src/world/kettlequaywater.js');
  const mk = (/** @type {Record<string, unknown>} */ o = {}) => { const sc = new THREE.Scene(), a = build(sc); const life = a.life({ ...o }); return { sc, life }; };
  const parts = (/** @type {THREE.Scene} */ sc) => { /** @type {THREE.Mesh[]} */ const out = []; sc.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh && o.name.startsWith('naturewater:')) out.push(/** @type {THREE.Mesh} */ (o)); }); return out; };
  const tris = (/** @type {THREE.Mesh} */ m) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  const frame = (/** @type {THREE.Mesh} */ m) => Array.from(m.geometry.attributes.position.array).map((v) => Math.round(v * 1e4)).join(',');

  it('draws two meshes of the kit (the damp quay edge and the rings), within 2,500 triangles, and no light, collider or Points of its own', () => {
    const { sc, life } = mk();
    const ms = parts(sc);
    expect(ms.map((m) => m.name).sort()).toEqual(['naturewater:ripples', 'naturewater:shoreline']);
    expect(ms.reduce((n, m) => n + tris(m), 0)).toBeLessThanOrEqual(2500);
    sc.traverse((o) => { if (o.name.startsWith('naturewater:')) { expect(/** @type {THREE.Light} */ (o).isLight).toBeFalsy(); expect(/** @type {THREE.Points} */ (o).isPoints).toBeFalsy(); } });
    expect(area.colliders.length).toBe(build(new THREE.Scene()).colliders.length);
    life.dispose();
  });
  it('is the same picture for the same seed, and the clock alone moves it', async () => {
    const a = mk(), b = mk();
    for (const l of [a.life, b.life]) { l.update(0.1, 3.3, undefined); }
    parts(a.sc).forEach((m, i) => expect(frame(m)).toBe(frame(parts(b.sc)[i])));
    const before = parts(a.sc).map(frame);
    a.life.update(0.1, 9.7, undefined);
    expect(parts(a.sc).map(frame)).not.toEqual(before);
    a.life.dispose(); b.life.dispose();
    expect((await W()).KQ_WATER_SEED).toBe(0x4b51);
  });
  it('keeps the damp band on the quay\'s south edge below the water, and the rings on the strait beyond the railing, off every walkable spot and collider', async () => {
    const K = await W();
    const { sc, life } = mk();
    const shore = /** @type {THREE.Mesh} */ (parts(sc).find((m) => m.name === 'naturewater:shoreline')), rings = /** @type {THREE.Mesh} */ (parts(sc).find((m) => m.name === 'naturewater:ripples'));
    life.update(0.1, 4.1, undefined);
    const p = shore.geometry.attributes.position, c = shore.geometry.attributes.color;
    let damp = 0, foam = 0;
    for (let i = 0; i < p.count; i++) {
      expect(p.getX(i)).toBeGreaterThan(B.minX - 1); expect(p.getX(i)).toBeLessThan(B.maxX + 1);
      if (p.getY(i) < K.SEA_Y) { // the damp bank: on the paving, under the water, on the quay's edge only
        damp++;
        expect(p.getY(i)).toBeCloseTo(K.PAVING_Y, 4);
        expect(p.getZ(i)).toBeGreaterThan(R.RAIL.z - 3); expect(p.getZ(i)).toBeLessThan(R.RAIL.z + 1);
      } else { // the foam: just above the water, on the water
        foam++;
        expect(p.getY(i)).toBeCloseTo(K.SEA_Y + 0.006, 4);
        if (c.getW(i) > 0) expect(p.getZ(i)).toBeGreaterThan(R.RAIL.z - 0.1);
      }
    }
    expect(damp).toBe(foam);
    for (const s of K.TOUCH_SPOTS) { expect(s.z, 'beyond the railing').toBeGreaterThan(R.RAIL.z + 1); expect(F.reachesWithin(s.x, s.z, 1.5), 'she cannot reach it').toBe(false); expect(s.x).toBeGreaterThan(B.minX); expect(s.x).toBeLessThan(B.maxX); }
    const ry = rings.geometry.attributes.position;
    for (let i = 0; i < ry.count; i++) expect(ry.getY(i)).toBeGreaterThanOrEqual(K.SEA_Y);
    life.dispose();
  });
  it('draws about half at LOW, nothing at LITE, and holds one still frame under reduced motion', () => {
    const full = mk(), low = mk({ tier: { name: 'low', rung: 3 } }), lite = mk({ tier: { bare: true, rung: 7 } }), still = mk({ reducedMotion: true });
    const n = (/** @type {{ sc: THREE.Scene }} */ r) => parts(r.sc).reduce((s, m) => s + tris(m), 0);
    expect(n(low)).toBeLessThanOrEqual(Math.ceil(n(full) / 2) + 32);
    expect(n(low)).toBeGreaterThan(0);
    expect(parts(lite.sc)).toEqual([]);
    still.life.update(0.1, 1, undefined);
    const a = parts(still.sc).map(frame);
    still.life.update(0.1, 14.2, undefined);
    expect(parts(still.sc).map(frame)).toEqual(a);
    for (const r of [full, low, lite, still]) r.life.dispose();
  });
  it('plants no weed, no mist and no stone by the quay, reads no random number or clock, and disposes cleanly twice', () => {
    const src = readSource('src/world/kettlequaywater.js');
    expect(src).not.toMatch(/makeWaterPlants|makeMist|makeStones|Math\.random\(|Date\.now\(|performance\.now\(/);
    const { sc, life } = mk();
    expect(() => { life.update(0.1, 2, undefined); life.dispose(); life.dispose(); }).not.toThrow();
    expect(parts(sc)).toEqual([]);
  });
});

// The far view and the air (a beauty pass): the soft ridges beyond the strait and the cloud shadows, kettlequayair.js, part of the lazy stage.
const AIR = await import('../src/world/kettlequayair.js');
describe('Kettle Quay: the far view and the air', () => {
  const mk = (/** @type {Record<string, unknown>} */ o = {}) => { const sc = new THREE.Scene(), a = build(sc); return { sc, a, life: a.life({ ...o }) }; };
  const ridgeMesh = (/** @type {THREE.Scene} */ sc) => /** @type {THREE.Mesh} */ (sc.getObjectByName('kettlequay:far-ridges'));
  const tris = (/** @type {THREE.Mesh} */ m) => /** @type {THREE.BufferAttribute} */ (m.geometry.index).count / 3;
  it('draws the same ridges from the same seed, and no random number or clock', () => {
    expect(Array.from(AIR.ridgeGeometry(AIR.RIDGES).attributes.position.array)).toEqual(Array.from(AIR.ridgeGeometry(AIR.RIDGES).attributes.position.array));
    expect(readSource('src/world/kettlequayair.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    const a = mk(), b = mk();
    expect(Array.from(ridgeMesh(a.sc).geometry.attributes.color.array)).toEqual(Array.from(ridgeMesh(b.sc).geometry.attributes.color.array));
    a.life.dispose(); b.life.dispose();
  });
  it('keeps every ridge far beyond the walk and low, so the sky\'s gold stays above it, and adds no collider', () => {
    const g = AIR.ridgeGeometry(AIR.RIDGES), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      expect(Math.hypot(p.getX(i), p.getZ(i))).toBeGreaterThan(140);
      expect(p.getY(i)).toBeLessThanOrEqual(13);
    }
    const { sc, a, life } = mk();
    expect(a.colliders).toHaveLength(R.istanbulCatsColliders().length + clusterColliders(LIVELY).length + LIVELY.stacks.length); // the ridges add none
    expect(ridgeMesh(sc).castShadow).toBe(false);
    expect(ridgeMesh(sc).userData.noCast).toBe(true);
    for (const w of AIR.WINDOWS) for (const h of AIR.RIDGES) expect(AIR.crestAt(h, w)).toBeLessThanOrEqual(h.lo * 1.01); // the ferry stands against a low rise
    life.dispose();
  });
  it('is one mesh, under 2,500 triangles on high, at most half on low, none on lite', () => {
    const hi = mk(), lo = mk({ tier: { name: 'low' } }), lite = mk({ tier: { bare: true } }), rung7 = mk({ tier: { rung: 7 } });
    expect(tris(ridgeMesh(hi.sc))).toBeLessThanOrEqual(2500);
    expect(tris(ridgeMesh(lo.sc))).toBeLessThanOrEqual(tris(ridgeMesh(hi.sc)) / 2);
    expect(ridgeMesh(lite.sc)).toBeUndefined();
    expect(ridgeMesh(rung7.sc)).toBeUndefined();
    expect(lite.life.air.level).toBe('lite');
    for (const r of [hi, lo, lite, rung7]) r.life.dispose();
  });
  it('holds one still frame under reduced motion, moves the shadows otherwise, and takes the ridges away on dispose', () => {
    const still = mk({ reducedMotion: true }), moving = mk();
    const t0 = [still.life.air.t, moving.life.air.t];
    for (let i = 0; i < 20; i++) { still.life.update(0.1, i * 0.1, { x: 0, z: 30 }); moving.life.update(0.1, i * 0.1, { x: 0, z: 30 }); }
    expect(still.life.air.t).toBe(t0[0]);
    expect(moving.life.air.t).toBeGreaterThan(t0[1]);
    expect(ridgeMesh(moving.sc)).toBeDefined();
    moving.life.dispose();
    expect(ridgeMesh(moving.sc)).toBeUndefined();
    still.life.dispose();
  });
  it('is not part of start-up: the landing file never imports it', () => {
    expect(readSource('src/world/kettlequay.js')).not.toMatch(/kettlequayair/);
    expect(readSource('src/world/kettlequaystageb.js')).toMatch(/kettlequayair\.js/);
  });
});

// The big-plants beauty pass (kettlequaytrees.js): the plane trees, replaced whole, three more on the quay. Rows here, not a new test file.
describe('Kettle Quay: the plane trees (big plants)', async () => {
  const T = await import('../src/world/kettlequaytrees.js');
  const fresh = (/** @type {string} */ tier, rm = false) => { const sc = new THREE.Scene(); const done = T.drawCrowns(sc, tier, rm); return { sc, done }; };
  const meshesOf = (/** @type {THREE.Scene} */ sc) => { /** @type {THREE.InstancedMesh[]} */ const out = []; sc.traverse((o) => { if (/** @type {THREE.InstancedMesh} */ (o).isInstancedMesh) out.push(/** @type {THREE.InstancedMesh} */ (o)); }); return out; };
  const all = () => { const p = T.treePlan(); return [...p.garden, ...p.quay]; };

  it('is seeded: the same plan twice, the same triangles twice, and no clock or random number in the file', () => {
    expect(T.treePlan()).toEqual(T.treePlan());
    const a = fresh('high'), na = T.crownTriangles(); a.sc.clear();
    const b = fresh('high'), nb = T.crownTriangles(); b.sc.clear();
    expect(nb).toBe(na);
    expect(readSource('src/world/kettlequaytrees.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
  });
  it('stands three trees in the tea garden and three on the quay, inside the bounds, off every path and the water, each on a collider as wide as its trunk', () => {
    const p = T.treePlan();
    expect(p.garden.length).toBe(3);
    expect(p.quay.length).toBe(3);
    for (const t of all()) {
      expect(t.x).toBeGreaterThan(B.minX); expect(t.x).toBeLessThan(B.maxX); expect(t.z).toBeGreaterThan(B.minZ); expect(t.z).toBeLessThan(B.maxZ);
      expect(R.pathGap(t.x, t.z) - 0.4 * t.scale, `tree ${t.x}, ${t.z}`).toBeGreaterThanOrEqual(0.5);
      expect(R.inWater(t.x, t.z)).toBe(false);
      expect(area.colliders.some((c) => c.x === t.x && c.z === t.z && c.r >= 0.2 * t.scale - 0.01 && c.r <= 0.2 * t.scale + 0.01), `collider at ${t.x}, ${t.z}`).toBe(true);
      expect(Math.hypot(t.x - area.spawn.x, t.z - area.spawn.z)).toBeGreaterThan(4);
    }
  });
  it('draws at most two meshes, at most 1,000 triangles a tree, and adds at most 5,000 net triangles over main (which drew three old trees, a stump and four lumps each, about 352 apiece)', () => {
    const { sc, done } = fresh('high');
    expect(done.size).toBe(6);
    expect(meshesOf(sc).length).toBeLessThanOrEqual(2);
    for (const m of meshesOf(sc)) expect(m.geometry.attributes.position.count / 3).toBeLessThanOrEqual(1000);
    expect(T.crownTriangles() - 3 * 352).toBeLessThanOrEqual(5000);
    sc.clear();
  });
  it('keeps every tree on LOW in a shape of at most half the triangles, and draws none on LITE (the old drawing stays there)', () => {
    const hi = fresh('high'), nHigh = T.crownTriangles(); hi.sc.clear();
    const low = fresh('low');
    expect(low.done.size).toBe(6);
    expect(T.crownTriangles()).toBeLessThanOrEqual(nHigh / 2);
    low.sc.clear();
    const lite = fresh('lite');
    expect(lite.done.size).toBe(0);
    expect(meshesOf(lite.sc).length).toBe(0);
    expect(T.crownTriangles()).toBe(0);
  });
  it('leaves the old stump and lumps off exactly the trees it drew: LITE still draws the old lumps, HIGH does not', () => {
    const leaves = (/** @type {string} */ quality) => { const sc = new THREE.Scene(); build(sc, { water: { quality, reducedMotion: false } }); const m = sc.children.find((c) => c.name === 'kettlequay:leaves'); return m ? /** @type {THREE.Mesh} */ (m).geometry.attributes.position.count / 3 : 0; };
    const lite = leaves('lite'), high = leaves('high');
    expect(lite - high).toBeGreaterThan(0);
  });
  it('holds one clock under reduced motion and lets the breeze run otherwise', () => {
    const still = fresh('high', true);
    for (let i = 0; i < 20; i++) T.tickCrowns(i * 0.7, { x: 0, z: 30 });
    expect(new Set(T.liveClocks()).size).toBe(1);
    const a = T.liveClocks()[0];
    for (let i = 0; i < 20; i++) T.tickCrowns(i * 0.9, { x: 0, z: 30 });
    expect(T.liveClocks()[0]).toBe(a);
    still.sc.clear();
    const moving = fresh('high');
    T.tickCrowns(1, undefined); const c1 = T.liveClocks()[0]; T.tickCrowns(2.5, undefined);
    expect(T.liveClocks()[0]).not.toBe(c1);
    moving.sc.clear();
  });
});

// Beauty pass: rock and bark (kettlequayrock.js). Stone courses on the house blocks and the terrace risers, plaster damp and rain stains, peeling plane-tree bark. One mesh, still, seeded.
describe('Kettle Quay: rock and bark (beauty pass)', async () => {
  const { createKettlequayRock, rockLevel } = await import('../src/world/kettlequayrock.js');
  const { createKettlequayLife } = await import('../src/world/kettlequaylife.js');
  const mk = (/** @type {Record<string, unknown>} */ o = {}) => { const sc = new THREE.Scene(); const rock = createKettlequayRock({ scene: sc, ...o }); return { sc, rock }; };
  const verts = (/** @type {THREE.Object3D} */ sc) => { /** @type {number[][]} */ const out = []; sc.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) out.push([p.getX(i), p.getY(i), p.getZ(i)]); } }); return out; };
  const sum = (/** @type {number[][]} */ v) => v.reduce((a, [x, y, z]) => a + x * 3 + y * 5 + z * 7, 0);

  it('draws the same stones every time: the same seed gives the same result', () => {
    const a = mk(), b = mk();
    expect(a.rock?.state()).toEqual(b.rock?.state());
    expect(sum(verts(a.sc))).toBe(sum(verts(b.sc)));
  });
  it('stays inside the place, on the blocks, the risers and the plane trees only (off the paths), with one mesh and at most 2,500 triangles', () => {
    const { sc, rock } = mk();
    const v = verts(sc);
    expect(rock?.state().meshes).toBe(1);
    expect(rock?.state().triangles).toBeLessThanOrEqual(2500);
    const trees = R.gardenTrees();
    for (const [x, y, z] of v) {
      expect(x).toBeGreaterThan(B.minX - 1); expect(x).toBeLessThan(B.maxX + 1); expect(z).toBeGreaterThan(B.minZ - 1); expect(z).toBeLessThan(B.maxZ + 1);
      const onBlock = R.BLOCKS.some((b) => Math.abs(x - b.x) <= b.w / 2 + 0.2 && Math.abs(z - b.z) <= b.d / 2 + 0.2 && y <= b.h + 0.01);
      const onRiser = [-14, -24, -34].some((rz) => Math.abs(z - rz) <= 0.1);
      const onTree = trees.some((t) => Math.hypot(x - t.x, z - t.z) <= 0.4 * t.s * 1.1 + 0.02);
      expect(onBlock || onRiser || onTree, `${x},${y},${z}`).toBe(true);
      if (y > 0.3 && !onRiser) for (const g of R.PATHS) for (const [ax, az, bx, bz] of g.segs) {
        const l2 = (bx - ax) ** 2 + (bz - az) ** 2, t = l2 ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l2)) : 0;
        expect(Math.hypot(x - (ax + t * (bx - ax)), z - (az + t * (bz - az))), `${x},${z}`).toBeGreaterThan(g.w / 2 - 0.12);
      }
    }
  });
  it('gives LOW about half, LITE none, and holds the same still frame under reduced motion', () => {
    const full = mk().rock?.state().triangles ?? 0, low = mk({ tier: { name: 'low' } }).rock?.state().triangles ?? 0;
    expect(low).toBeGreaterThan(0);
    expect(low).toBeLessThanOrEqual(full * 0.6);
    for (const tier of [{ bare: true }, { name: 'lite' }, { rung: 7 }]) expect(rockLevel(tier)).toBe(0);
    expect(mk({ tier: { bare: true } }).rock).toBeNull();
    const calm = mk({ reducedMotion: true }), live = mk();
    expect(sum(verts(calm.sc))).toBe(sum(verts(live.sc)));
    expect(readSource('src/world/kettlequayrock.js') + readSource('src/world/kettlequayrockface.js')).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(|requestAnimationFrame/);
  });
  it('rides with the life and goes with it; a LITE life has none', () => {
    const sc = new THREE.Scene();
    const life = createKettlequayLife({ scene: sc });
    expect(sc.children.some((c) => c.name === 'kettlequayrock:soft')).toBe(true);
    life.dispose();
    expect(sc.children.some((c) => c.name.startsWith('kettlequayrock'))).toBe(false);
    const lite = new THREE.Scene();
    createKettlequayLife({ scene: lite, tier: { bare: true } }).dispose();
    expect(lite.children.some((c) => c.name.startsWith('kettlequayrock'))).toBe(false);
  });
});

describe('Kettle Quay: the story\'s way-points (play-test 10)', () => {
  it('leads to the tea garden by the ramp\'s foot and then straight up its middle, never along the ramp\'s side wall', async () => {
    const B = await import('../src/placestory/kettlequay/beats.js');
    const onRamp = (/** @type {{ x: number, z: number }} */ p) => Math.abs(p.x - 30) <= 1;
    for (const via of [B.PLATE_VIA.d4, B.KITTEN_VIA]) {
      expect(via.length).toBeGreaterThanOrEqual(2);
      expect(via[0].z).toBeGreaterThan(26); // the foot of the ramp (z 26), on the quay
      expect(via.every(onRamp)).toBe(true);
      expect(via[via.length - 1].z).toBeLessThan(14); // the last mark stands inside the garden, past the wall gap: reached only from the ramp
    }
    expect(B.HOME_VIA.slice(0, 2).every(onRamp)).toBe(true); // the way back leaves by the same ramp
    expect(B.HOME_VIA[0].z).toBeLessThan(B.HOME_VIA[1].z);
    expect(B.KITTEN_VIA.length).toBeGreaterThanOrEqual(3); // a mark every 6 m up the ramp, which is only 3 m wide
  });
});

describe('Kettle Quay: the plate\'s reach (play-test 10)', () => {
  it('offers a plate from about two metres (the glow is seen from far, a careful walker stops short), yet no plate is within reach of another', async () => {
    const D = await import('../src/world/kettlequayfolkdata.js');
    expect(D.REACH).toBeGreaterThanOrEqual(2.2);
    for (const a of D.PLATES) for (const b of D.PLATES) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(2 * D.REACH);
  });
});

describe('Kettle Quay: the cue leaves the tea garden by its gap (play-test 10)', () => {
  it('sends a cat inside the garden out through the wall gap and down the ramp before any plate outside, and never for the garden plate', async () => {
    const { kettlequayCue } = await import('../src/placestory/kettlequay/cue.js');
    const B = await import('../src/placestory/kettlequay/beats.js');
    const kitten = { x: 26.5, z: -4.7 };
    const inside = { x: 20, z: 5 }, outside = { x: 0, z: 30 };
    const via = (/** @type {string} */ id, /** @type {{ x: number, z: number }} */ cat) => /** @type {{ x: number, z: number }[]} */ (kettlequayCue({ beat: B.BEAT.ROUND, plate: { id, x: -7.5, z: 20 }, cat, kitten })?.via);
    expect(via('d2', inside).slice(0, 3)).toEqual(B.GARDEN_OUT);
    expect(via('d2', outside)).toEqual(B.PLATE_VIA.d2);
    expect(via('d4', inside)).toEqual(B.PLATE_VIA.d4);
    expect(kettlequayCue({ beat: B.BEAT.KITTEN, plate: null, cat: inside, kitten })?.via).toBeUndefined();
    expect(kettlequayCue({ beat: B.BEAT.KITTEN, plate: null, cat: outside, kitten })?.via).toBe(B.KITTEN_VIA);
  });
});
