// The rules a landscape signpost must keep (docs/superpowers/plans/2026-12-22-landscape-roads.md), shared by the table test
// (test/landscape.gates.test.js) and the search that wrote src/landscapegates.js. Needs the canvas stub (test/helpers/canvas.js) first.
import * as THREE from 'three';
import { floodFrom } from './flood.js';
import { GATE_HALF, GATE_REACH, inwardOf } from '../../src/gateways.js';
import { waterGap } from '../../src/world/builder.js';
import { isWalkableAt } from '../../src/player.js';
import { GOLD_MICE } from '../../src/goldmice.js';
import { propsFor } from '../../src/propsets.js';
import { FIND_SPOTS } from '../../src/foundwear/spots/index.js';
import { placeAt } from '../../src/mapregions.js';
import { setGrow } from '../../src/grow.js';

/** The side of a world a neighbour lies on, by the map: the larger of the two differences wins (north is up). */
export function sideToward(/** @type {string} */ from, /** @type {string} */ to) {
  const a = /** @type {number[]} */ (placeAt(from)), b = /** @type {number[]} */ (placeAt(to));
  const dx = b[0] - a[0], dy = b[1] - a[1];
  return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : (dy > 0 ? 'south' : 'north');
}

/** Builds a world as a bare walk does, and keeps what the rules read. */
export async function loadWorld(/** @type {string} */ id) {
  setGrow(false);
  const mod = await import(`../../src/world/${id}.js`);
  const scene = new THREE.Scene();
  const area = mod.build(scene, { gateEnds: [] });
  const spawn = area.spawn ?? mod.SPAWN;
  /** @type {number[][]} */
  const paths = [];
  scene.traverse((o) => {
    if (o.name !== 'path') return;
    const g = /** @type {any} */ (o).geometry.parameters, len = g.height, w = g.width;
    const th = o.rotation.z, dx = -Math.sin(th) * len / 2, dz = -Math.cos(th) * len / 2;
    paths.push([o.position.x - dx, o.position.z - dz, o.position.x + dx, o.position.z + dz, w]);
  });
  const flood = floodFrom(area, spawn, (x, z) => isWalkableAt(area, x, z));
  let carry = [];
  try { carry = propsFor(id).carryables; } catch { /* a world with no prop set */ }
  const things = [
    ...(area.pois ?? []), ...(area.collectibles ?? []), ...(area.scenics ?? []), ...(area.perches ?? []),
    .../** @type {any} */ (GOLD_MICE)[id] ?? [], .../** @type {any} */ (FIND_SPOTS)[id] ?? [], ...carry,
  ];
  return { id, area, spawn, paths, flood, things };
}

export const segDist = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number[]} */ [x1, z1, x2, z2]) => {
  const dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz;
  const t = l2 ? Math.max(0, Math.min(1, ((x - x1) * dx + (z - z1) * dz) / l2)) : 0;
  return Math.hypot(x - (x1 + t * dx), z - (z1 + t * dz));
};
const posts = (/** @type {{ x: number, z: number, faces: string }} */ e) => (e.faces === 'north' || e.faces === 'south'
  ? [{ x: e.x - GATE_HALF, z: e.z }, { x: e.x + GATE_HALF, z: e.z }]
  : [{ x: e.x, z: e.z - GATE_HALF }, { x: e.x, z: e.z + GATE_HALF }]);
export const edgeGap = (/** @type {any} */ b, /** @type {{ x: number, z: number }} */ p) => Math.min(p.x - b.minX, b.maxX - p.x, p.z - b.minZ, b.maxZ - p.z);
const GAP_FROM_PATH = 9; // from the path's edge: close enough to be by it

/** The rules a signpost `e` of world `w` breaks (an empty list is a good one). `others` are the world's other signposts. */
export function breaks(/** @type {Awaited<ReturnType<typeof loadWorld>>} */ w, /** @type {any} */ e, /** @type {any[]} */ others = []) {
  /** @type {string[]} */
  const out = [];
  const { area } = w;
  const gap = edgeGap(area.bounds, e);
  if (gap < 2.5 || gap > 3.5) out.push(`${gap.toFixed(2)} m from the edge (want 2.5 to 3.5)`);
  const wall = { north: area.bounds.minZ, south: area.bounds.maxZ, west: area.bounds.minX, east: area.bounds.maxX }[/** @type {'north'} */ (e.faces)];
  if (Math.abs((e.faces === 'north' || e.faces === 'south' ? e.z : e.x) - wall) > 3.5) out.push('not on the edge it faces');
  for (const p of posts(e)) {
    for (const c of area.colliders) if (Math.hypot(p.x - c.x, p.z - c.z) - c.r < 1.2) out.push(`post (${p.x}, ${p.z}) by a collider (${c.x}, ${c.z})`);
  }
  for (const wt of area.waters ?? []) {
    for (const p of [e, ...posts(e)]) if (waterGap(wt, p.x, p.z) < 2) out.push(`water at ${p.x}, ${p.z}`);
  }
  for (const t of w.things) if (Math.hypot(e.x - t.x, e.z - t.z) < 3) out.push(`a story spot or prop at (${t.x}, ${t.z})`);
  if (Math.hypot(e.x - w.spawn.x, e.z - w.spawn.z) < GATE_REACH + 2) out.push('on the arrival view (the spawn)');
  if (!w.flood.reachesWithin(e.x, e.z, 1.2)) out.push('not reachable on foot');
  const land = inwardOf(e);
  if (!isWalkableAt(area, land.x, land.z) || !w.flood.reaches(land.x, land.z)) out.push('its arrival spot is not walkable or reachable');
  for (const c of area.colliders) if (Math.hypot(land.x - c.x, land.z - c.z) - c.r < 1.2) out.push('its arrival spot is by a collider');
  for (const o of others) {
    if (o === e || o.id === e.id) continue;
    if (Math.hypot(e.x - o.x, e.z - o.z) < 4) out.push(`too close to ${o.id}`);
    const ol = inwardOf(o);
    if (Math.hypot(e.x - ol.x, e.z - ol.z) < 3) out.push(`on the arrival view of ${o.id}`);
  }
  if (w.paths.length && !w.paths.some((p) => segDist(e.x, e.z, p) - p[4] / 2 <= GAP_FROM_PATH)) out.push('not beside a path');
  return out;
}

/** Candidate spots along the edge toward `side`, best first: nearest a path, then nearest the middle of the edge. */
export function candidates(/** @type {Awaited<ReturnType<typeof loadWorld>>} */ w, /** @type {string} */ side, /** @type {any[]} */ others) {
  const b = w.area.bounds, inset = 3;
  const ns = side === 'north' || side === 'south';
  const lo = ns ? b.minX + 3 : b.minZ + 3, hi = ns ? b.maxX - 3 : b.maxZ - 3, mid = (lo + hi) / 2;
  /** @type {{ x: number, z: number, faces: string, id: string, score: number }[]} */
  const found = [];
  for (let t = lo; t <= hi; t += 0.5) {
    const x = ns ? t : { east: b.maxX - inset, west: b.minX + inset }[/** @type {'east'} */ (side)];
    const z = ns ? { north: b.minZ + inset, south: b.maxZ - inset }[/** @type {'north'} */ (side)] : t;
    const row = { x, z, faces: side, id: 'probe' };
    if (breaks(w, row, others).length) continue;
    const near = w.paths.length === 0 ? 0 : Math.min(...w.paths.map((p) => segDist(x, z, p) - p[4] / 2));
    found.push({ ...row, score: Math.max(0, near) * 3 + Math.abs(t - mid) * 0.05 });
  }
  return found.sort((a, b2) => a.score - b2.score);
}
