// The found boards in Market Square, the Docks and the Fairground (src/skate/spots.js), against the real built places: hard ground, clear of the spawn, colliders, finds,
// people and everything else a walk puts out, reachable on foot, with a way to roll and a way off from every reachable cell of the rideable ground. And how the switch
// reaches each place's record.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { canvasStub } from './helpers/growriver.js';
import { floodFrom } from './helpers/flood.js';

vi.stubGlobal('document', canvasStub);
const { isWalkableAt } = await import('../src/player.js');
const { groundStrips } = await import('../src/render/pawprints.js');
const { createBoardWorld } = await import('../src/skate/boardworld.js');
const { stepOffSpot } = await import('../src/skate/boardsim.js');
const { createBoard, stepBoard } = await import('../src/skate/boardsim.js');
const { COBBLE_PUDDLES } = await import('../src/world/marketcobbles.js');
const { SKATE_SPOTS, SKATE_GROUND } = await import('../src/skate/spots.js');
const { createBoardMesh } = await import('../src/skate/boardmesh.js');
const { setSkate } = await import('../src/skateflag.js');
const { yarnSpotsFor, propsFor } = await import('../src/propsets.js');
const { GOLD_MICE } = await import('../src/goldmice.js');

const d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const built = {};
async function place(id) {
  if (built[id]) return built[id];
  const { build } = await import(`../src/world/${id}.js`);
  const scene = new THREE.Scene();
  const area = build(scene);
  const world = createBoardWorld({ area, strips: groundStrips(scene), kind: SKATE_GROUND[id] });
  const walkable = (x, z) => isWalkableAt(area, x, z);
  built[id] = { scene, area, world, walkable, flood: floodFrom(area, area.spawn, walkable) };
  return built[id];
}

describe.each(['market', 'docks', 'fair'])('the found boards: %s', (id) => {
  const spots = SKATE_SPOTS[id];
  it('there are two, well apart', () => {
    expect(spots).toHaveLength(2);
    expect(d(spots[0], spots[1])).toBeGreaterThan(5);
  });
  it.each(spots.map((s) => [s.x, s.z, s]))('the one at %s, %s: hard ground, clear, reachable, with a way to roll', async (_x, _z, s) => {
    const { area, world, walkable, flood } = await place(id);
    expect(world.rideable(s.x, s.z)).toBe(true);
    expect(walkable(s.x, s.z)).toBe(true);
    for (let t = 1; t <= 4; t++) expect(world.rideable(s.x + Math.sin(s.heading) * t, s.z + Math.cos(s.heading) * t), `${t} m`).toBe(true);
    expect(flood.reachesWithin(s.x, s.z, 0.8)).toBe(true);
    expect(d(s, area.spawn)).toBeGreaterThan(5);
    // the post it leans on is the one collider beside it
    const post = { x: s.x + Math.sin(s.lean) * 0.5, z: s.z + Math.cos(s.lean) * 0.5 };
    for (const c of area.colliders) if (d(c, post) > 0.25) expect(d(s, c) - c.r, JSON.stringify(c)).toBeGreaterThan(1.2);
    const others = [...area.collectibles, ...area.pois, ...area.scenics, ...(area.tippables ?? []), ...yarnSpotsFor(id), ...(GOLD_MICE[id] ?? []), ...area.critterSpawns.filter((c) => c.type === 'villager'), ...(area.perches ?? [])];
    for (const p of others) expect(d(s, p), JSON.stringify(p)).toBeGreaterThan(2);
    for (const p of Object.values(propsFor(id) ?? {}).flat()) if (Number.isFinite(p?.x) && Number.isFinite(p?.z)) expect(d(s, p), JSON.stringify(p)).toBeGreaterThan(1.5);
  });
  it('from every rideable cell she can reach, getting off leaves her on a free spot she can walk away from', async () => {
    const { area, world, walkable, flood } = await place(id);
    const b = area.bounds;
    let cells = 0;
    const stuck = [];
    for (let x = b.minX; x <= b.maxX; x += 1) {
      for (let z = b.minZ; z <= b.maxZ; z += 1) {
        if (!world.rideable(x, z) || !walkable(x, z) || !flood.reachesWithin(x, z, 0.8)) continue;
        cells++;
        const to = stepOffSpot({ x, z, heading: 0.7 }, walkable, world.rideable);
        if (!walkable(to.x, to.z) || !flood.reachesWithin(to.x, to.z, 0.8)) stuck.push([x, z]);
      }
    }
    expect(cells).toBeGreaterThan(100);
    expect(stuck).toEqual([]);
  });
});

describe('what each place lets the board roll on', () => {
  it('the Market: the cobbles, all of them', async () => {
    const { world } = await place('market');
    expect(world.rideable(10, 10)).toBe(true);
    expect(world.rideable(-15, -15)).toBe(true);
  });
  // [x, z, rx, rz]: the five flat puddles of world/market.js drawGroundDecor, written out so that a record that loses one fails here
  const FLAT = [[-3.4, -4.2, 1.0, 0.7], [4.6, 7.4, 1.3, 0.8], [-13.5, 8.2, 1.1, 0.75], [10.2, -4.6, 0.9, 0.6], [2.4, -12.6, 1.2, 0.7]];
  const drawn = [...FLAT.map(([x, z, rx, rz]) => ({ x, z, rx, rz })), ...COBBLE_PUDDLES];
  it.each(drawn.map((p) => [p.x, p.z, p]))('the Market: the board cannot roll into the puddle at %s, %s', async (_x, _z, p) => {
    const { area, world } = await place('market');
    // on the puddle alone: no stall, lamp or person in the way
    const open = createBoardWorld({ area: { ...area, colliders: [] }, strips: [], kind: 'open' });
    expect(world.rideable(p.x, p.z)).toBe(false);
    for (let i = 0; i < 8; i++) {
      const heading = (i * Math.PI) / 4;
      const back = Math.max(p.rx, p.rz) + 0.4; // close enough that the run-up crosses no other puddle
      const from = { x: p.x - Math.sin(heading) * back, z: p.z - Math.cos(heading) * back };
      expect(open.rideable(from.x, from.z), `start ${i}`).toBe(true);
      let s = createBoard({ ...from, heading, run: 4 });
      for (let n = 0; n < 200 && s.mode === 'ride'; n++) {
        s = stepBoard(s, { fwd: 1, side: 0 }, 1 / 60, open);
        expect(open.rideable(s.x, s.z)).toBe(true);
      }
      expect([s.mode, s.why], `heading ${i}`).toEqual(['off', 'edge']);
      expect(d(s, p)).toBeLessThan(Math.max(p.rx, p.rz) + 0.05);
    }
  });
  it('the Market: dry paving beside a puddle still rolls, and the walk\'s own puddle list is untouched', async () => {
    const { area, world } = await place('market');
    expect(world.rideable(4.6, 8.4)).toBe(true); // 1 m from the middle, past its 0.8 m half-depth
    expect(world.rideable(6.1, 7.4)).toBe(true); // past its 1.3 m half-width
    expect(area.puddles).toEqual([]);
  });
  it('the Docks: the stone, never the canal, its bridges or a puddle', async () => {
    const { world } = await place('docks');
    expect(world.rideable(10, -12)).toBe(true);
    expect(world.rideable(10, 0)).toBe(false); // the canal
    expect(world.rideable(0, 0)).toBe(false); // a footbridge
    expect(world.rideable(3, 11)).toBe(false); // a puddle
  });
  it('the Fairground: the trodden paths and the round plaza, never the lawn or the duck pool', async () => {
    const { world } = await place('fair');
    expect(world.rideable(0, 30)).toBe(true); // the midway
    expect(world.rideable(7, 7)).toBe(true); // the plaza, off every strip's middle
    expect(world.rideable(10, 30)).toBe(false); // lawn
    expect(world.rideable(-12.5, 19.5)).toBe(false); // the pool
  });
});

describe('the boards are inside each place\'s row', () => {
  it.each(['market', 'docks', 'fair'])('%s', async (id) => {
    const { scene } = await place(id);
    const board = createBoardMesh();
    let meshes = 0;
    let tris = 0;
    board.group.traverse((o) => { if (o.isMesh) { meshes++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
    let now = 0;
    let nowTris = 0;
    scene.traverse((o) => { if (o.isMesh) { now++; nowTris += ((o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1); } });
    const row = JSON.parse(readFileSync('test/fixtures/area-budgets.json', 'utf8')).areas.find((a) => a.name === id);
    expect(now + meshes * 2).toBeLessThanOrEqual(row.meshes);
    expect(nowTris + tris * 2).toBeLessThanOrEqual(row.triangles);
    board.dispose();
  });
});

describe('the switch', () => {
  it.each(['docks', 'fair'])('%s: the skateboard\'s life by default, none with it off', async (id) => {
    const { build } = await import(`../src/world/${id}.js`);
    expect(typeof build(new THREE.Scene()).life).toBe('function');
    setSkate(false);
    try {
      expect(build(new THREE.Scene()).life).toBeUndefined();
    } finally { setSkate(null); }
  });
});
