// THE TREEHOUSE VILLAGE, beauty pass (water and weather): the forest floor after rain. This village has no pond (its `waters` is empty and stays empty), so the damp is rainwater
// standing in the low places of the lawn: a handful of PUDDLES (a glossy dusk-sky pool, each seated in a dark wet bank of mud with a few pebbles sunk in it; no foam, no rings, nothing
// stands higher than the water except the pebbles) and, off the great oak and its friends, REAL LEAVES from the shared nature kit (makeDrift: veined, folded, tumbling down on the wind,
// settling, lying and blowing away). The kit cannot make a puddle (its shoreline paints only the game's own `waters` records, and a record would make her wade), so the puddles are this file's
// own shape: one merged mesh, one draw call; the leaves are the second. Seeded (mulberry32 and the kit's streams), no clock and no unseeded draw; clock-driven motion is the kit's; reduced
// motion holds the leaves lying and the puddles are still anyway; LOW keeps half the puddles and half the leaves; LITE draws nothing. No light, no collider. Lazy stage code (story stage).
import * as THREE from 'three';
import { makeDrift, tierOf } from './naturewater.js';
import { streamOf } from './naturewatercore.js';
import * as P from './treehouseplan.js';

const SEED = 0x7e11;
/** Where the canopy lets go (the great oak and the near friends): { x, z, r (spread), height }. */
export const LEAF_SOURCES = Object.freeze([
  Object.freeze({ x: 0, z: -6, r: 5, height: 10 }), Object.freeze({ x: -12, z: 24, r: 3.4, height: 8.5 }), Object.freeze({ x: 14, z: 26, r: 3.4, height: 8.5 }), Object.freeze({ x: 22, z: 16, r: 3, height: 8.5 }),
]);
const LEAVES = Object.freeze([0xc9a23c, 0xb8693a, 0x8f9a45, 0xd9b04a, 0xa8512e]); // an oak in the first cold: gold, copper, olive, straw and rust
const PUDDLES = 14; // at most (HIGH); LOW keeps half
const SEGS = 30; // round the edge: a smooth outline, not a polygon
const BANK = Object.freeze({ near: 0x2c2418, far: 0x40371f }); // wet earth: darkest at the water, drying out toward the lawn
const WATER = Object.freeze({ mid: 0x9ab0c6, rim: 0x566c84 }); // the dusk sky in the pool, deeper at the edge

/** One puddle's place: { x, z, rx, rz, yaw }. */
/** @typedef {{ x: number, z: number, rx: number, rz: number, yaw: number }} Puddle */

/**
 * Seeded places for the puddles: on open ground the plan gives (flat, no deck, stair or bridge under any part of one), clear of every collider and wanderer spot, of the spawn,
 * and of each other. The same seed gives the same places.
 * @param {number} [seed]
 * @returns {Puddle[]}
 */
export function puddleSpots(seed = SEED) {
  const rnd = streamOf(seed, 3), cols = P.treehouseColliders(), out = /** @type {Puddle[]} */ ([]);
  /** @type {readonly { x: number, z: number }[]} */ const keep = [...P.TREEHOUSE_POIS, P.TREEHOUSE_SPAWN, ...P.TREEHOUSE_SCENICS];
  for (let tries = 0; tries < 900 && out.length < PUDDLES; tries++) {
    const x = -15 + rnd() * 30, z = 1 + rnd() * 27, big = out.length % 3 === 0, rx = (big ? 1.5 : 0.95) + rnd() * 0.5, rz = rx * (0.6 + rnd() * 0.3), yaw = rnd() * Math.PI, R = rx + 0.45;
    if (cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + R + 0.5)) continue;
    if (keep.some((k) => Math.hypot(x - k.x, z - k.z) < R + (k === P.TREEHOUSE_SPAWN ? 1.2 : 0.9))) continue;
    if (out.some((o) => Math.hypot(x - o.x, z - o.z) < R + Math.max(o.rx, o.rz) + 2.4)) continue;
    let flat = true; for (let a = 0; a < 8 && flat; a++) flat = Math.abs(P.TREEHOUSE_GROUND.y(x + Math.cos(a * 0.785) * R, z + Math.sin(a * 0.785) * R)) < 0.001;
    if (!flat || Math.abs(P.TREEHOUSE_GROUND.y(x, z)) > 0.001) continue;
    out.push({ x, z, rx, rz, yaw });
  }
  return out;
}

const _c = new THREE.Color();
/** The wavy outline: radius factor at angle a (two seeded sine waves, so the edge is soft and uneven, never a ring). */
const wob = (/** @type {number} */ a, /** @type {number} */ s) => 1 + 0.1 * Math.sin(a * 3 + s * 6.1) + 0.06 * Math.sin(a * 5 + s * 11.7) + 0.04 * Math.sin(a * 2 - s * 3.3);

/**
 * The puddles' geometry: for each, a wet bank (a ring from the water's edge out to a wavy, wider edge, lower than the water), the water (a fan, a hair higher, lighter in the middle),
 * and three pebbles sunk in the bank (the water stands a hair above the bank, no lip). Vertex colours only; one mesh.
 * @param {Puddle[]} spots
 * @param {number} seed
 */
export function puddleGeometry(spots, seed = SEED) {
  const rnd = streamOf(seed, 9), pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), nor = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  const vert = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {number} */ k = 1, ny = 1, nx = 0, nz = 0) => { _c.setHex(hex); pos.push(x, y, z); col.push(_c.r * k, _c.g * k, _c.b * k); nor.push(nx, ny, nz); return pos.length / 3 - 1; };
  spots.forEach((s, n) => {
    const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), at = (/** @type {number} */ a, /** @type {number} */ k) => { const u = Math.cos(a) * s.rx * k, v = Math.sin(a) * s.rz * k; return [s.x + u * cy - v * sy, s.z + u * sy + v * cy]; };
    const wide = 1.17 + 0.08 * (n % 3); // how far the wet reaches past the water
    const inner = /** @type {number[]} */ ([]), outer = /** @type {number[]} */ ([]), top = /** @type {number[]} */ ([]);
    for (let i = 0; i < SEGS; i++) {
      const a = (i / SEGS) * Math.PI * 2, w = wob(a, n + seed), wo = wob(a * 1.0 + 1.7, n * 3 + seed);
      const [ix, iz] = at(a, 0.96 * w), [ox, oz] = at(a, wide * wo);
      inner.push(vert(ix, 0.007, iz, BANK.near)); outer.push(vert(ox, 0.005, oz, BANK.far, 0.9 + 0.2 * Math.sin(a * 4 + n)));
      const [wx, wz] = at(a, w);
      top.push(vert(wx, 0.013, wz, WATER.rim, 0.9 + 0.15 * Math.sin(a * 3 + n * 2)));
    }
    const mid = vert(...(/** @type {[number, number, number]} */ ([s.x, 0.014, s.z])), WATER.mid);
    for (let i = 0; i < SEGS; i++) {
      const j = (i + 1) % SEGS;
      idx.push(inner[i], outer[j], outer[i], inner[i], inner[j], outer[j]); // the wet bank (seen from above, counter-clockwise)
      idx.push(mid, top[j], top[i]); // the water (counter-clockwise seen from above)
    }
    // sunk pebbles in the damp band: a low, squashed lump, a third of it above the earth
    for (let k = 0; k < 3; k++) {
      const a = (0.6 + k * 2.1 + rnd() * 0.8 + n) % (Math.PI * 2), [px, pz] = at(a, (1.06 + 0.1 * rnd()) * wob(a, n + seed)), r = 0.06 + rnd() * 0.06, tone = 0.7 + rnd() * 0.5, b = pos.length / 3;
      const ring = 6;
      for (let q = 0; q < ring; q++) { const t = (q / ring) * Math.PI * 2, jr = r * (0.85 + 0.3 * rnd()); vert(px + Math.cos(t) * jr, 0.004, pz + Math.sin(t) * jr, 0x6f6a60, tone, 0.6, Math.cos(t) * 0.8, Math.sin(t) * 0.8); }
      const apex = vert(px, 0.012 + r * 0.7, pz, 0x8d877a, tone * 1.1);
      for (let q = 0; q < ring; q++) idx.push(b + ((q + 1) % ring), b + q, apex);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

/**
 * The village's damp: puddles and drifting oak leaves. `ctx` is the walk's life context (scene, reducedMotion, tier).
 * @param {{ scene: THREE.Object3D, reducedMotion?: boolean, tier?: { name?: string, bare?: boolean, rung?: number } | null }} ctx
 */
export function createTreehouseDamp(ctx) {
  const tier = tierOf({ tier: ctx.tier }), still = !!ctx.reducedMotion;
  const all = puddleSpots(), spots = tier === 'lite' ? [] : tier === 'low' ? all.filter((_, i) => i % 2 === 0) : all;
  const drift = makeDrift({ seed: SEED, tier: ctx.tier, reducedMotion: still, kind: 'leaf', sources: [...LEAF_SOURCES], count: 28, size: 0.5, colors: [...LEAVES], wind: { x: 0.42, z: -0.22 }, ground: 0.02 });
  /** @type {THREE.Mesh | null} */ let pools = null;
  if (spots.length) {
    pools = new THREE.Mesh(puddleGeometry(spots), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0, envMapIntensity: 1.6, emissive: 0x2c4058, emissiveIntensity: 0.55 }));
    pools.name = 'treehouse:puddles'; pools.receiveShadow = false; pools.castShadow = false; Object.assign(pools.userData, { noMerge: true, noCast: true, noContactShadow: true });
    ctx.scene.add(pools);
  }
  if (/** @type {THREE.Mesh} */ (drift.object).isMesh) ctx.scene.add(drift.object);
  return {
    puddles: spots,
    object: pools,
    drift,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { drift.update(t, cat); },
    dispose() { drift.dispose(); if (pools) { ctx.scene.remove(pools); pools.geometry.dispose(); /** @type {THREE.Material} */ (pools.material).dispose(); } },
  };
}
