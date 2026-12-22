// =============================================================================
// THE NATURE KIT, ANIMALS (homes): makeBurrow(options) -> { object, update(), dispose(), info }. A burrow for the kinds that keep one (a marmot, a rabbit, a
// fox, a badger): a low heap of dug earth with a dark mouth in its face, a fan of loose soil spilling out in front and a few stones, draped on the ground.
//
//   makeBurrow({ homes: [{ x: 10, z: -38.6, yaw: 0, scale: 1 }], seed: 3, quality: 'high', ground: (x, z) => 0 })
//
// ONE merged, vertex-coloured mesh for every burrow in the list: one draw call, still (update does nothing), no collider, no light. LOW is leaner, LITE none.
// The mouth faces `yaw` (0: +z). Seeded: the same seed gives the same heaps and stones.
// =============================================================================
import { BufferGeometry, BufferAttribute, Mesh, Group, Color } from 'three';
import { litMaterial } from '../render/materials.js';
import { withLocalUuids } from './localuuids.js';
import { skin, join, loft, egg, mixHex, normalsOf, trianglesOf } from './natureanimalskin.js';
import { hash01 } from './hashmath.js';

/** @typedef {{ x: number, z: number, yaw?: number, scale?: number }} HomePlace */
/** @typedef {{ homes: HomePlace[], seed?: number, quality?: 'high' | 'low' | 'lite', ground?: ((x: number, z: number) => number) | null, colours?: number[], name?: string }} BurrowOptions */

/** One burrow in its own frame (mouth toward +z, the ground at y 0): earth, mouth, spill and stones. */
function burrowSkin(/** @type {number} */ seed, /** @type {boolean} */ low, /** @type {number[]} */ hues) {
  const [earth, dark, soil, stone] = hues, m = skin(), n = low ? 5 : 8, sides = low ? 10 : 16;
  // the heap: a low dome a metre and a half across, its face (toward the mouth) steeper, the earth lumpy and its colour mottled
  const rings = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = (u - 0.5) * Math.PI, c = Math.cos(a);
    rings.push({ p: [0, -0.04, -0.22 + Math.sin(a) * 0.58], w: Math.max(0.004, 0.78 * Math.pow(c, 0.6)), h: Math.max(0.004, 0.3 * Math.pow(c, 1.1)), lo: 0.05, u, a: 0, b: 0, k: 0, n: [0, 0, 1] });
  }
  const heap = loft(rings, sides, (u, around, side, x, y, z, ring, i) => mixHex(earth, hash01(ring, i, seed) > 0.5 ? soil : dark, 0.12 + 0.18 * hash01(i, ring, seed + 1) + (around > 0.48 ? 0.2 : 0)), { ref: [1, 0, 0] });
  for (let v = 0; v < heap.pos.length / 3; v++) { const k = 1 + (hash01(v, seed, 3) - 0.5) * 0.3; heap.pos[v * 3] *= k; heap.pos[v * 3 + 1] *= 1 + (hash01(v, seed, 4) - 0.5) * 0.45; heap.pos[v * 3 + 2] += (hash01(v, seed, 5) - 0.5) * 0.06; }
  join(m, heap);
  // the mouth: a dark hole in the heap's face, a lip of fresh earth round it
  join(m, egg([0, 0.1, 0.25], [0.17, 0.12, 0.06], 0x120c08, 0, low ? 7 : 10, [0, 0.35, 1]));
  join(m, egg([0, 0.09, 0.22], [0.25, 0.18, 0.07], mixHex(soil, earth, 0.4), 0, low ? 7 : 10, [0, 0.35, 1]));
  // the spill: a flat fan of loose soil in front
  const fan = loft([0, 0.5, 1].map((u) => ({ p: [0, 0.012, 0.42 + u * 0.55], w: 0.32 + 0.22 * Math.sin(Math.PI * Math.min(1, u * 1.3)), h: 0.03 * (1 - u) + 0.006, lo: 0.2, u, a: 0, b: 0, k: 0, n: [0, 0, 1] })), low ? 6 : 10, (u, _a, _s, _x, _y, _z, r, i) => mixHex(soil, earth, 0.2 * hash01(r, i, seed + 7) + u * 0.25), { ref: [1, 0, 0] });
  join(m, fan);
  // the stones it threw out
  for (let k = 0; k < (low ? 3 : 6); k++) {
    const a = (hash01(k, seed, 11) - 0.5) * 2.6, d = 0.45 + hash01(k, seed, 12) * 0.55, r = 0.05 + hash01(k, seed, 13) * 0.07;
    join(m, egg([Math.sin(a) * d, r * 0.45, 0.2 + Math.cos(a) * d], [r * 1.2, r * 0.7, r], mixHex(stone, 0xffffff, hash01(k, seed, 14) * 0.18), 0, low ? 5 : 6, [Math.sin(a), 0, Math.cos(a)]));
  }
  return m;
}

/**
 * @param {BurrowOptions} options
 */
export function makeBurrow(options) {
  const { seed = 1, quality = 'high', ground = null, colours = [0x76644c, 0x4a3c2c, 0x93806a, 0x8f8a80], name = 'natureBurrow' } = options;
  const homes = quality === 'lite' ? [] : options.homes ?? [];
  const object = new Group();
  object.name = name;
  if (!homes.length) return { object, update() {}, dispose() {}, info: Object.freeze({ count: 0, triangles: 0, drawCalls: 0 }) };
  return withLocalUuids(`nature-burrow-${name}-${seed}`, () => {
    const all = skin();
    homes.forEach((h, i) => {
      const b = burrowSkin(seed + i * 17, quality === 'low', colours), s = h.scale ?? 1, yaw = h.yaw ?? 0, c = Math.cos(yaw), sn = Math.sin(yaw);
      for (let v = 0; v < b.pos.length / 3; v++) { // turn, scale and drape it on the ground
        const lx = b.pos[v * 3] * s, ly = b.pos[v * 3 + 1] * s, lz = b.pos[v * 3 + 2] * s, x = h.x + lx * c + lz * sn, z = h.z - lx * sn + lz * c;
        b.pos[v * 3] = x; b.pos[v * 3 + 1] = (ground ? ground(x, z) : 0) + ly; b.pos[v * 3 + 2] = z;
      }
      join(all, b);
    });
    const geo = new BufferGeometry(), col = new Float32Array(all.hex.length * 3), co = new Color();
    all.hex.forEach((hx, v) => { co.setHex(hx); col[v * 3] = co.r; col[v * 3 + 1] = co.g; col[v * 3 + 2] = co.b; });
    geo.setAttribute('position', new BufferAttribute(new Float32Array(all.pos), 3));
    geo.setAttribute('normal', new BufferAttribute(normalsOf(all.pos, all.index), 3));
    geo.setAttribute('color', new BufferAttribute(col, 3));
    geo.setIndex(all.index);
    geo.computeBoundingSphere();
    const mesh = new Mesh(geo, litMaterial(0xffffff, { vertexColors: true, roughness: 0.97 }));
    mesh.name = `${name}:mesh`;
    mesh.castShadow = false; mesh.receiveShadow = true;
    Object.assign(mesh.userData, { noCast: true, noMerge: true });
    object.add(mesh);
    let disposed = false;
    return {
      object, info: Object.freeze({ count: homes.length, triangles: trianglesOf(all), drawCalls: 1 }),
      update() {},
      dispose() {
        if (disposed) return;
        disposed = true;
        object.removeFromParent(); object.remove(mesh);
        geo.dispose(); mesh.material.dispose();
      },
    };
  });
}
