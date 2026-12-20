// No big solid-looking prop without a collider (owner, 2026-12-10: "in Harvest Hollow the cat can walk through pumpkin").
// Every world in AREA_LOADERS that is not on the OLDER list below is built, so a new world from scripts/newworld.mjs is checked the day it lands.
// The worlds merge their props into a few meshes, so each mesh is split back into its connected pieces; a piece that stands in the cat's height
// band and is wide enough to look solid must not have any ground under its middle that the cat can stand on.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { floodFrom } from './helpers/flood.js';

stubCanvasDocument();
const { AREA_LOADERS } = await import('../src/world/areas.js');
const { isWadeableAt, isWalkableAt } = await import('../src/player.js');

// The hand-built worlds from before the generator. Never add a new world here: give its big props colliders.
const OLDER = ['neighborhood', 'park', 'seaside', 'den', 'garden', 'upstairs', 'playroom', 'docks', 'woods', 'river', 'moor', 'pines', 'gorge', 'farm', 'fair', 'roofs',
  'market', 'house', 'family', 'lighthouse', 'greenhouse', 'moon', 'reef', 'crystal', 'treehouse', 'jungle', 'snowville', 'venice', 'bonebrook'];
const WORLDS = Object.keys(AREA_LOADERS).filter((id) => !OLDER.includes(id));

const LOW = 0.45; // a piece whose underside is higher than this passes over the cat
const TALL = 0.3; // lower than this is litter, a plank or a paw-high drift: walked over, not into
const WIDE = 0.4; // narrower than this both ways is a stem or a post
const MIDDLE = 0.65; // the part of the piece's footprint (about its centre) the cat must not stand in
// Drawn soft on purpose, so walking a little way into it is fine. By mesh name, with the reason; never for a thing that looks hard.
// Each world lists its own soft meshes in test/fixtures/solidsoft/<id>.json ({ names, reason }), so two world pull requests never edit the same line.
const SOFT_NAMES = new Set(readdirSync(new URL('./fixtures/solidsoft/', import.meta.url)).filter((n) => n.endsWith('.json'))
  .flatMap((n) => JSON.parse(readFileSync(new URL(`./fixtures/solidsoft/${n}`, import.meta.url), 'utf8')).names));
for (const n of readdirSync(new URL('./fixtures/solidsoft/', import.meta.url))) { // a soft mesh needs its written reason, and only exact mesh names
  const j = JSON.parse(readFileSync(new URL(`./fixtures/solidsoft/${n}`, import.meta.url), 'utf8'));
  if (!j.reason || !Array.isArray(j.names) || !j.names.every((/** @type {string} */ x) => /^[a-z]+:[a-z0-9]+$/.test(x))) throw new Error(`test/fixtures/solidsoft/${n}: needs "reason" and "names" (exact mesh names like world:part)`);
}
const SOFT = { test: (/** @type {string} */ name) => SOFT_NAMES.has(name) };
// The far horizon ring (builder.horizonBand, named 'horizonBand'): it starts past the world's bounds (lakefen: radius 46, bounds ±38), so the open lawn inside it is not a prop.
const BACKDROP = 'horizonBand';

/** The connected pieces of one mesh as boxes (vertices at the same spot join). */
function pieces(/** @type {THREE.Mesh} */ mesh) {
  const pos = mesh.geometry.attributes.position, index = mesh.geometry.index;
  /** @type {number[]} */ const parent = [];
  const find = (/** @type {number} */ i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; };
  const spots = new Map(), v = new THREE.Vector3();
  const points = [];
  const ids = Array.from({ length: pos.count }, (_, i) => {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    const key = `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`;
    let id = spots.get(key);
    if (id === undefined) { spots.set(key, (id = points.length)); points.push(v.clone()); parent.push(id); }
    return id;
  });
  const n = index ? index.count : pos.count;
  for (let t = 0; t + 2 < n; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => ids[index ? index.getX(t + k) : t + k]);
    parent[find(b)] = find(a);
    parent[find(c)] = find(a);
  }
  /** @type {Map<number, THREE.Box3>} */ const boxes = new Map();
  points.forEach((p, i) => {
    const root = find(i);
    if (!boxes.has(root)) boxes.set(root, new THREE.Box3());
    boxes.get(root)?.expandByPoint(p);
  });
  return [...boxes.values()];
}

/** The first spot under the middle of `box` the cat can walk to, or null (the inside of a ring of colliders is no place she can get to). */
function standsIn(area, flood, /** @type {THREE.Box3} */ box) {
  const mid = box.getCenter(new THREE.Vector3()), half = box.getSize(new THREE.Vector3()).multiplyScalar(MIDDLE / 2);
  const nx = Math.max(1, Math.ceil(half.x / 0.2)), nz = Math.max(1, Math.ceil(half.z / 0.2));
  for (let i = -nx; i <= nx; i++) {
    for (let j = -nz; j <= nz; j++) {
      const x = mid.x + (half.x * i) / nx, z = mid.z + (half.z * j) / nz;
      if (area.ground && !area.ground.flat && area.ground.y(x, z) > box.max.y) continue; // the walk's raised ground is over the piece there (a bridge over a boat): she is above it, not in it
      if (isWadeableAt(area, x, z) && flood.reachesWithin(x, z, 0.6)) return { x, z };
    }
  }
  return null;
}

async function built(/** @type {string} */ id) {
  const pack = await AREA_LOADERS[id]();
  const scene = new THREE.Scene();
  const area = pack.world.build(scene, {});
  scene.updateMatrixWorld(true);
  return { scene, area };
}

describe.each(WORLDS)('%s: solid-looking props', (id) => {
  it('has no big prop the cat can stand inside', async () => {
    const { scene, area } = await built(id);
    const flood = floodFrom(area, area.spawn, (x, z) => isWadeableAt(area, x, z));
    const found = [];
    scene.traverse((o) => {
      const mesh = /** @type {THREE.Mesh} */ (o);
      if (!mesh.isMesh || mesh.userData.ground || SOFT.test(mesh.name) || mesh.name === BACKDROP) return;
      for (const box of pieces(mesh)) {
        const size = box.getSize(new THREE.Vector3());
        if (box.min.y > LOW || box.max.y < TALL || Math.max(size.x, size.z) < WIDE) continue;
        if (area.ground && !area.ground.flat && area.ground.y(box.getCenter(new THREE.Vector3()).x, box.getCenter(new THREE.Vector3()).z) > TALL) continue; // a floor of the walk's raised ground (a ramp, a terrace, a ledge): she stands ON it, not in it
        const at = standsIn(area, flood, box);
        if (at) found.push(`${mesh.name || mesh.geometry.type} ${size.x.toFixed(2)} x ${size.z.toFixed(2)} x ${box.max.y.toFixed(2)} tall, cat at (${at.x.toFixed(2)}, ${at.z.toFixed(2)})`);
      }
    });
    expect(found).toEqual([]);
  }, 60000);

  it('keeps the arrival and every place of interest clear, with no pocket the cat cannot reach or leave', async () => {
    const { area } = await built(id);
    for (const p of [area.spawn, ...area.pois]) expect(isWalkableAt(area, p.x, p.z), `(${p.x}, ${p.z})`).toBe(true);
    const flood = floodFrom(area, area.spawn, (x, z) => isWadeableAt(area, x, z));
    for (const p of area.pois) expect(flood.reachesWithin(p.x, p.z, 0.75), `reaches (${p.x}, ${p.z})`).toBe(true);
  });
});
