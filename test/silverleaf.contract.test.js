// The Greece contract: every pass's guarantees in one file (docs/test-diet.md). A NEW PASS ADDS ROWS HERE, not a new test file.
// Slice 1 (the layout), design docs/superpowers/specs/2026-12-10-greece-design.md: the world is built from src/world/greeceplan.js (its numbers are pinned in test/greece.contract.test.js) and
// src/world/silverleafheight.js (the hill); here are the walk flood over the real ground (every free point reachable from the spawn), the stairs and the ledge she can climb and never be dropped from,
// nothing standing on a path, and the drawn place under its budget.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ pointerLock: true });

const P = await import('../src/world/silverleafplan.js');
const H = await import('../src/world/silverleafheight.js');
const { loadSilverleafStages } = await import('../src/world/silverleafstages.js');
await loadSilverleafStages(); // stage b (the quay, hamlet, grove, garden, yard, court and temple) is part of the place
const { build } = await import('../src/world/silverleaf.js');
const { isWalkableAt } = await import('../src/player.js');
const { DEV_WORLD_IDS } = await import('../src/devworlds.js');
const LP = await import('../src/world/greecelifeplan.js');
const LM = await import('../src/world/silverleaflifemove.js');

const scene = new THREE.Scene();
const area = build(scene);
const ground = area.ground;
const STEP = 0.5;
const B = P.SILVERLEAF_BOUNDS;
const standable = (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(area, x, z);

/** The four-neighbour flood on a 0.5 m grid from the spawn, across the ground's own step rule (a cell and its neighbour must be a legal step both ways). */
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
      if (!standable(px, pz) || !ground.canStep(x, z, px, pz) || !ground.canStep(px, pz, x, z)) continue;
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
/** The steepest legal-step test along a line: every 0.1 m, the next step is a legal one in both directions. */
function walkable(/** @type {number[]} */ a, /** @type {number[]} */ b) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(len / 0.1);
  for (let i = 0; i < n; i++) {
    const x0 = a[0] + ((b[0] - a[0]) * i) / n, z0 = a[1] + ((b[1] - a[1]) * i) / n, x1 = a[0] + ((b[0] - a[0]) * (i + 1)) / n, z1 = a[1] + ((b[1] - a[1]) * (i + 1)) / n;
    if (!ground.canStep(x0, z0, x1, z1) || !ground.canStep(x1, z1, x0, z0)) return false;
  }
  return true;
}

describe('Greece: the plan', () => {
  it('names the place and keeps the spawn inside the bounds', () => {
    expect(P.SILVERLEAF_NAME).toBe('Silverleaf');
    expect(P.SILVERLEAF_SPAWN.x).toBeGreaterThan(B.minX);
    expect(P.SILVERLEAF_SPAWN.x).toBeLessThan(B.maxX);
    expect(P.SILVERLEAF_SPAWN.z).toBeGreaterThan(B.minZ);
    expect(P.SILVERLEAF_SPAWN.z).toBeLessThan(B.maxZ);
  });
});

describe('Greece: the layout (slice 1)', () => {
  it('is a dev-switch place (?silverleaf=1 only), built from the plan, with no life, no story, no jobs, no catalogue row and no save key of its own', () => {
    expect(DEV_WORLD_IDS).toContain('silverleaf');
    expect(area.name).toBe(P.GREECE_NAME);
    expect(area.bounds).toEqual(B);
    expect(area.spawn).toEqual(P.GREECE_SPAWN);
    expect(area.ground).toBe(H.GREECE_GROUND);
    expect(area.ground.flat).toBe(false);
    expect(area.colliders).toEqual(P.greeceColliders());
    expect(area.pois).toEqual(P.GREECE_POIS);
    expect(area.waters).toEqual([]); // the cove and the slip are shallows she wades
    expect(area.perches).toEqual([]);
    expect(area.collectibles).toEqual([]);
    expect(area.critterSpawns).toEqual([]);
    expect(area.life).toBeUndefined(); // nothing alive: no goats, owl or gulls (slice 2)
  });
  it('rises about 7 m from the quay to the court, with no slope on the open hill over 10 degrees', () => {
    expect(H.greeceY(0, 36)).toBeCloseTo(H.QUAY_Y, 1);
    expect(H.greeceY(0, -24) - H.greeceY(0, 36)).toBeGreaterThan(6.9);
    expect(H.greeceY(0, -24) - H.greeceY(0, 36)).toBeLessThan(7.1);
    let worst = 0;
    for (let z = -20; z <= 36; z += 0.5) worst = Math.max(worst, Math.abs(H.greeceY(0, z + 0.5) - H.greeceY(0, z)) / 0.5); // up the spine and the flight of steps
    expect(worst).toBeLessThan(Math.tan((10 * Math.PI) / 180));
  });
  it('lets her reach every free point from the spawn (the walk flood over the real ground, colliders and cat width included): no pocket, no closed court, no strip behind the rail', () => {
    const free = F.cells.filter((c) => c.free);
    expect(free.length).toBeGreaterThan(20000);
    expect(free.filter((c) => !c.reached).map((c) => [c.x, c.z])).toEqual([]);
  });
  it('reaches every point of interest, the gate, the bowl, the cats, the Overlook, the stage mark, the porch and the bench', () => {
    for (const p of [...P.GREECE_POIS, { x: P.MAZE.bowlAt.x, z: P.MAZE.bowlAt.z + 1.8 }, ...P.MAZE.statueAt.map(([x, z]) => ({ x, z: z + 1 })), P.COURT_BENCH]) expect(F.reachesWithin(p.x, p.z, 2.4), `${p.x}, ${p.z}`).toBe(true);
    for (const z of P.ZONES) expect(F.reachesWithin(z.x, z.z, z.id === 'court' || z.id === 'maze' ? 6 : 2.5), z.id).toBe(true);
  });
  it('lets the Thread Garden be walked: the gate, both west courts, the east dead end and the north door are all reached', () => {
    for (const [x, z] of [[-34, -1.5], [-41, -17], [-41, -10], [-27, -17], [-34, -20], [-34, -7.6]]) expect(F.reachesWithin(x, z, 0.5), `${x}, ${z}`).toBe(true);
  });
  it('climbs the flight of steps, the Overlook, the stage and every tier without a wall, and never drops her: every 0.1 m of each is a legal step both ways', () => {
    for (const g of P.PATHS) for (const [x0, z0, x1, z1] of g.segs) expect(walkable([x0, z0], [x1, z1]), `path ${x0},${z0} to ${x1},${z1}`).toBe(true);
    for (const a of [0, 0.4, 0.8, 1.2, 1.6, 2.0, 2.4, 2.8, 3.14]) { // the bowl from the stage's centre out to the top row, in a fan of directions
      const x1 = H.BOWL.x + 14 * Math.cos(a), z1 = H.BOWL.z - 14 * Math.sin(a);
      if (standable(x1, z1)) expect(walkable([H.BOWL.x, H.BOWL.z], [x1, z1]), `tiers at ${a}`).toBe(true);
    }
    expect(walkable([-34, -18], [-34, -33])).toBe(true); // up the Overlook's ramp into the Tumble Yard
    expect(H.greeceY(-34, -27) - H.greeceY(-34, -18)).toBeGreaterThan(1.5); // the Overlook stands about 2 m over the maze's north edge
  });
  it('builds the nine tiers: 0.35 m each, 3.15 m from the stage to the top row, and a stage that is flat', () => {
    expect(H.BOWL.n).toBe(9);
    const north = (/** @type {number} */ r) => H.greeceY(H.BOWL.x, H.BOWL.z - r);
    expect(north(H.BOWL_R1) - north(1)).toBeCloseTo(9 * 0.35, 1);
    expect(north(4) - north(0)).toBeCloseTo(0, 5);
    for (let k = 0; k < 9; k++) expect(north(4 + 0.9 * (k + 1)) - north(4 + 0.9 * k)).toBeCloseTo(0.35, 1);
  });
  it('stands nothing on a path: no collider, tree, bench or prop on any path, the court gap open, and the spawn on the quay', () => {
    const solid = area.colliders.filter((c) => !(c.r === 0.2 && c.z === 39.8) && P.pathGap(c.x, c.z) - c.r < 0);
    expect(solid.map((c) => [c.x, c.z, c.r])).toEqual([]);
    for (const [x, z] of [...P.BENCHES, [P.COURT_BENCH.x, P.COURT_BENCH.z], ...P.QUAY_PROPS.bollards, ...P.QUAY_PROPS.crates]) expect(P.pathGap(x, z), `${x}, ${z}`).toBeGreaterThan(0.4);
    expect(P.pathGap(P.GREECE_SPAWN.x, P.GREECE_SPAWN.z)).toBeLessThanOrEqual(-1);
    expect(standable(0, -20) && standable(0, -22) && standable(1.2, -20)).toBe(true); // the gap in the court's wall where the steps arrive
  });
  it('seals the quay: a rail on the whole sea side (posts under 0.9 m apart from corner to corner, one gap at the boat), the boat solid in its slip, and nothing she can stand in beyond it', () => {
    const rail = area.colliders.filter((c) => c.z === 39.8).map((c) => c.x).sort((a, b) => a - b);
    expect(rail[0]).toBeLessThanOrEqual(B.minX);
    expect(rail[rail.length - 1]).toBeGreaterThanOrEqual(B.maxX - 0.9);
    const gaps = rail.slice(1).map((x, i) => x - rail[i]).filter((d) => d > 0.91);
    expect(gaps.length).toBe(1);
    expect(standable(P.BOAT.x, P.BOAT.z)).toBe(false);
    for (let x = B.minX; x <= B.maxX; x += 0.25) if (Math.abs(x - P.BOAT.x) > 1.6) expect(standable(x, 40), `x ${x}`).toBe(false); // the strip behind the rail is shut, but at the boat's mooring (the steps)
  });
  it('keeps the temple a view: the columns, the cella and the court wall are solid, the porch is floor, and no standing column or roof carries a jump-onto surface (the stage adds no collider)', () => {
    const T = P.TEMPLE;
    expect(standable(T.x, T.z)).toBe(false);
    expect(standable(T.x + 2, T.z + 4)).toBe(true); // the porch is floor
    expect(standable(T.x, T.z + 4.4)).toBe(true);
    expect(P.templeColumns().length).toBe(16);
    expect(area.colliders.length).toBe(P.greeceColliders().length);
  });
  it('draws the quay, boat, water, hamlet, grove, garden, yard, court, temple, edges, hill, tiers and sea in a handful of meshes under a triangle ceiling', () => {
    const names = scene.children.map((c) => c.name);
    for (const k of ['silverleaf:ground', 'silverleaf:tiers', 'silverleaf:sea', 'silverleaf:island', 'silverleaf:rail', 'silverleaf:boat', 'silverleaf:water', 'silverleaf:white', 'silverleaf:blue', 'silverleaf:olive', 'silverleaf:cypress', 'silverleaf:wall', 'silverleaf:marble', 'silverleaf:drum', 'silverleaf:roof']) expect(names, k).toContain(k);
    let tris = 0;
    scene.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    expect(tris, `triangles ${tris}`).toBeLessThan(40000);
    expect(scene.children.length).toBeLessThan(40);
  });
});

// ---- slice 2: the life (five goats, the live owl, two gulls, a tortoise; animals only, no people) ----
describe('Greece: the life (slice 2)', () => {
  it('walks every goat along its plan route, always on free ground, and holds each at rest on its spot under reduced motion', () => {
    const pose = { x: 0, z: 0, yaw: 0 };
    for (let i = 0; i < LP.GOATS.length; i++) {
      for (let T = 0; T < 600; T += 3.1) { LM.goatPose(i, T, pose); expect([i, T, standable(pose.x, pose.z)]).toEqual([i, T, true]); }
    }
    for (const p of [LP.OWL, ...LP.GULLS, LP.TORTOISE, ...LP.SOUND_SPOTS]) expect(standable(p.x, p.z) || p === LP.OWL).toBe(true);
  });
  it('notices the cat gently within its radius: nothing out of reach, a head turn close by; the owl hops only when she is close and never leaves its perch', () => {
    expect(LM.notice(0, 0, undefined, 5)).toBe(0);
    expect(LM.notice(0, 0, { x: 20, z: 0 }, 5)).toBe(0);
    expect(LM.notice(0, 0, { x: 0.5, z: 0 }, 5)).toBe(1);
    expect(LM.owlLift(1, undefined)).toBe(0);
    expect(LM.owlLift(1, { x: LP.OWL.x + 40, z: LP.OWL.z })).toBe(0);
    let top = 0;
    for (let T = 0; T < 10; T += 0.1) top = Math.max(top, LM.owlLift(T, { x: LP.OWL.x + 0.5, z: LP.OWL.z }));
    expect(top).toBeGreaterThan(0.1);
    expect(top).toBeLessThanOrEqual(LM.HOP.height);
  });
  it('builds a life of animals only that moves, holds still under reduced motion, and disposes cleanly, twice', () => {
    const s = new THREE.Scene(), a = build(s), before = s.children.length;
    const snap = (/** @type {any} */ l) => l.group.children.map((/** @type {any} */ c) => c.position.toArray().join() + c.rotation.toArray().join()).join('|');
    const live = a.life({ reducedMotion: false }), held = a.life({ reducedMotion: true });
    expect(live.group.children.map((/** @type {any} */ c) => c.name)).toEqual(['silverleaf:goat:0', 'silverleaf:goat:1', 'silverleaf:goat:2', 'silverleaf:goat:3', 'silverleaf:goat:4', 'silverleaf:owl', 'silverleaf:gull:0', 'silverleaf:gull:1', 'silverleaf:tortoise']);
    const f0 = snap(live), h0 = snap(held), away = { x: -40, z: 30 };
    for (let i = 0; i < 100; i++) { live.update(0.1, i * 0.1, away); held.update(0.1, i * 0.1, away); }
    expect(snap(live)).not.toBe(f0);
    expect(snap(held)).toBe(h0);
    for (let i = 0; i < 5; i++) live.update(0.1, i * 0.1, { x: LP.GOATS[0].spot.x, z: LP.GOATS[0].spot.z });
    expect(live.state().noticed.goat).toBeGreaterThan(0);
    for (const l of [live, held]) expect(() => { l.update(0.016, 0, { x: 0, z: 20 }); l.dispose(); l.dispose(); l.update(0.016, 0, undefined); }).not.toThrow();
    expect(s.children.length).toBe(before);
    const bare = a.life({ tier: { bare: true } });
    expect(bare.group.children.length).toBe(8);
    bare.dispose();
  });
  it('plays only the existing soft trill at the cicadas\' spot, while she stands near it, and nothing when she is away', () => {
    const calls = /** @type {string[]} */ ([]);
    const audio = { trill: () => calls.push('trill'), creak: () => calls.push('creak'), peep: () => calls.push('peep'), meow: () => calls.push('meow') };
    const life = build(new THREE.Scene()).life({ audio });
    for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, { x: 30, z: 36 });
    expect(calls).toEqual([]);
    const spot = LP.SOUND_SPOTS[0];
    for (let i = 0; i < 400; i++) life.update(0.1, i * 0.1, { x: spot.x, z: spot.z });
    expect(LM.soundsNear({ x: spot.x, z: spot.z }).length).toBe(1);
    expect(LM.soundsNear({ x: 30, z: 36 })).toEqual([]);
    expect(new Set(calls)).toEqual(new Set(['trill']));
    life.dispose();
  });
  it('is plain and pure: no clock, no random number, no THREE in the movement file; no people; the life is lazy, in the stage', async () => {
    const { readSource } = await import('./helpers/readsrc.js');
    for (const f of ['silverleaflifemove.js', 'silverleaflife.js']) expect(readSource(`src/world/${f}`), f).not.toMatch(/Math\.random\(|Date\.now\(|performance\.now\(/);
    expect(readSource('src/world/silverleaflifemove.js')).not.toMatch(/from 'three'/);
    expect(readSource('src/world/silverleafstageb.js')).toMatch(/silverleaflife\.js/);
    expect(readSource('src/world/silverleaf.js')).not.toMatch(/silverleaflife\.js/);
    expect(Object.keys(LP).filter((k) => /PERSON|PEOPLE|FOLK|VILLAGER/i.test(k))).toEqual([]);
  });
});
