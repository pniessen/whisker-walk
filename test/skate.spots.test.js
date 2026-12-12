// The found boards' spots (src/skate/spots.js), against the real built Neighborhood: hard ground, clear of the spawn, colliders, finds, people and everything else a
// walk puts out, reachable on foot, with room to get off. The board mesh is inside its triangle ceiling and the area's row of the budgets.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { canvasStub } from './helpers/growriver.js';
import { floodFrom } from './helpers/flood.js';

vi.stubGlobal('document', canvasStub);
const { build } = await import('../src/world/neighborhood.js');
const { isWalkableAt } = await import('../src/player.js');
const { groundStrips } = await import('../src/render/pawprints.js');
const { createBoardWorld } = await import('../src/skate/boardworld.js');
const { SKATE_SPOTS } = await import('../src/skate/spots.js');
const { createBoardMesh } = await import('../src/skate/boardmesh.js');
const { yarnSpotsFor, propsFor } = await import('../src/propsets.js');
const { GOLD_MICE } = await import('../src/goldmice.js');

const scene = new THREE.Scene();
const area = build(scene);
const world = createBoardWorld({ area, strips: groundStrips(scene) });
const spots = SKATE_SPOTS.neighborhood;
const d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

describe('the found boards in the Neighborhood', () => {
  it('there are two', () => expect(spots).toHaveLength(2));
  it.each(spots.map((s) => [s.x, s.z, s]))('the one at %s, %s: hard ground, clear, reachable, with a way to roll', (_x, _z, s) => {
    expect(world.rideable(s.x, s.z)).toBe(true);
    expect(isWalkableAt(area, s.x, s.z)).toBe(true);
    expect(world.rideable(s.x + Math.sin(s.heading) * 3, s.z + Math.cos(s.heading) * 3)).toBe(true);
    expect(floodFrom(area, area.spawn, (x, z) => isWalkableAt(area, x, z)).reachesWithin(s.x, s.z, 0.8)).toBe(true);
    expect(d(s, area.spawn)).toBeGreaterThan(5);
    for (const c of area.colliders) expect(d(s, c) - c.r).toBeGreaterThan(1.2);
    const others = [...area.collectibles, ...area.pois, ...area.scenics, ...area.tippables, ...yarnSpotsFor('neighborhood'), ...(GOLD_MICE.neighborhood ?? []), ...area.critterSpawns.filter((c) => c.type === 'villager'), ...(area.perches ?? [])];
    for (const p of others) expect(d(s, p), JSON.stringify(p)).toBeGreaterThan(2);
    const walk = propsFor('neighborhood');
    for (const p of Object.values(walk ?? {}).flat()) if (Number.isFinite(p?.x) && Number.isFinite(p?.z)) expect(d(s, p), JSON.stringify(p)).toBeGreaterThan(1.5);
  });
  it('the two are well apart', () => expect(d(spots[0], spots[1])).toBeGreaterThan(5));
  it('the board is under 300 triangles and two of them fit the area\'s row', () => {
    const board = createBoardMesh();
    let tris = 0;
    let meshes = 0;
    board.group.traverse((o) => { if (o.isMesh) { meshes++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
    expect(tris).toBeLessThan(300);
    let built = 0;
    let builtTris = 0;
    scene.traverse((o) => { if (o.isMesh) { built++; builtTris += ((o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1); } });
    const row = JSON.parse(readFileSync('test/fixtures/area-budgets.json', 'utf8')).areas.find((a) => a.name === 'neighborhood');
    expect(built + meshes * 2).toBeLessThanOrEqual(row.meshes);
    expect(builtTris + tris * 2).toBeLessThanOrEqual(row.triangles);
    board.dispose();
  });
});
