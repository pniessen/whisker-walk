// Tidepool Cove: the rock pools (drawn by tidepoolcovestageb.js inside the world's withLocalUuids). Each pool is its own shape: an uneven outline from hash01 of its place, clear water
// that darkens toward a deep middle set off-centre and pales toward its far edge (a soft sky in it), a shelf of wet rock round it, a rim of rocks of every size with gaps, weed and pink
// crust along the edge, red beadlet anemones, small shells and a starfish one can see from the path; under the surface the nature kit's pebbles and a clump of ribbon weed.
// No random number: hash01 of each pool's own place, and the kit's seeded streams.
import * as THREE from 'three';
import * as P from './tidepoolcoveplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { makeStones, makeWaterPlants } from './naturewaterbed.js';

const N = 30; // points round a pool's outline
const WATER_Y = 0.04; // the pools' surface (the life's starfish and anemones sit at 0.045, just above it)
const RINGS = [0, 0.28, 0.52, 0.74, 0.9, 1]; // the water's rings, from the deep middle out to the edge
const DEPTH = [0x24474f, 0x30595f, 0x4d7f80, 0x7ea69c, 0xa9bea6, 0xbdc2a6]; // deep middle .. sand seen through the shallow edge
const COVERED = [0x3c5f66, 0x45686c, 0x55787a, 0x6a8a88, 0x7a9590, 0x82988f]; // under the sea: duller (only the sea's edge shows them)
const SKY = new THREE.Color(0xd6e8ee);
const ROCK = [0x5d5a54, 0x6f6b63, 0x847f74, 0x4f4d49];
const WEED = [0x4f6b3e, 0x6d7a3a, 0x7a5a3a, 0x5c6a2e];
const PINK = 0xc48a92; // the pink crust (coralline) on the rocks under the edge
const STAR = [0xe0743a, 0x9a5aa0, 0xd8503c, 0xe89a48, 0xb04a6a, 0xe07a52, 0x8e5c9c];

/** A pool's outline: its radius at angle `a` (x = cos a, z = sin a), uneven and its own. @param {{ x: number, z: number, r: number }} p */
export function poolEdge(p) {
  const h = (/** @type {number} */ s) => hash01(p.x, p.z, s);
  const f = [h(1) * 6.28, h(2) * 6.28, h(3) * 6.28], e = 0.08 + h(4) * 0.08, tilt = h(5) * 3.14;
  return (/** @type {number} */ a) => p.r * (1 + e * Math.cos(2 * (a - tilt)) + 0.07 * Math.sin(3 * a + f[0]) + 0.045 * Math.sin(5 * a + f[1]) + 0.025 * Math.sin(8 * a + f[2]));
}

/** The pool's water as one fan of rings, coloured per point: deep in an off-centre middle, the sand showing through at the edge, the sky paling the far (south) side. */
function waterGeo(/** @type {{ x: number, z: number, r: number }} */ p, /** @type {(a: number) => number} */ edge, /** @type {boolean} */ open) {
  const ox = (hash01(p.x, p.z, 6) - 0.5) * p.r * 0.45, oz = (hash01(p.x, p.z, 7) - 0.5) * p.r * 0.45; // where the deep middle lies
  const ramp = (open ? DEPTH : COVERED).map((c) => new THREE.Color(c)), c = new THREE.Color();
  /** @type {number[]} */ const pos = [], col = [], idx = [];
  for (let ri = 0; ri < RINGS.length; ri++) {
    const f = RINGS[ri], n = ri ? N : 1;
    for (let k = 0; k < n; k++) {
      const a = (k / N) * Math.PI * 2, d = edge(a) * f;
      pos.push(p.x + ox * (1 - f) + Math.cos(a) * d, WATER_Y, p.z + oz * (1 - f) + Math.sin(a) * d);
      c.copy(ramp[ri]);
      if (open) c.lerp(SKY, 0.5 * Math.max(0, Math.sin(a)) ** 2 * f * f); // the sky on the far side, strongest near the edge
      col.push(c.r, c.g, c.b);
    }
  }
  for (let k = 0; k < N; k++) idx.push(0, 1 + ((k + 1) % N), 1 + k); // the middle
  for (let ri = 1; ri < RINGS.length - 1; ri++) {
    const a0 = 1 + (ri - 1) * N, b0 = a0 + N;
    for (let k = 0; k < N; k++) { const k1 = (k + 1) % N; idx.push(a0 + k, a0 + k1, b0 + k, a0 + k1, b0 + k1, b0 + k); }
  }
  return colored(pos, col, idx);
}

/** A band round the pool from `f0` to `f1` of its outline at height `y`, coloured `c0` inside to `c1` outside (the wet rock shelf, the damp sand). */
function bandGeo(/** @type {{ x: number, z: number }} */ p, /** @type {(a: number) => number} */ edge, /** @type {number} */ f0, /** @type {number} */ f1, /** @type {number} */ y, /** @type {number} */ c0, /** @type {number} */ c1) {
  const ca = new THREE.Color(c0), cb = new THREE.Color(c1);
  /** @type {number[]} */ const pos = [], col = [], idx = [];
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2, r = edge(a), w = 0.25 + 0.35 * hash01(k, p.x, p.z); // the outer reach wanders
    pos.push(p.x + Math.cos(a) * r * f0, y, p.z + Math.sin(a) * r * f0, p.x + Math.cos(a) * (r * f1 + w), y, p.z + Math.sin(a) * (r * f1 + w));
    col.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b);
  }
  for (let k = 0; k < N; k++) { const i = k * 2, j = ((k + 1) % N) * 2; idx.push(i, j, i + 1, j, j + 1, i + 1); }
  return colored(pos, col, idx);
}

function colored(/** @type {number[]} */ pos, /** @type {number[]} */ col, /** @type {number[]} */ idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const flat = g.toNonIndexed(); g.dispose();
  flat.computeVertexNormals();
  flat.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(flat.attributes.position.count * 2), 2));
  return flat;
}

/** A starfish lying flat at (x, z): five fat arms round a middle. */
function starGeo(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ yaw, /** @type {number} */ hex) {
  const parts = [K.paint(K.place(new THREE.CylinderGeometry(0.07 * s, 0.08 * s, 0.03, 5), x, WATER_Y + 0.008, z, { yaw }), hex, 0)];
  for (let k = 0; k < 5; k++) {
    const a = yaw + (k / 5) * Math.PI * 2, g = new THREE.ConeGeometry(0.055 * s, 0.22 * s, 4);
    g.translate(0, 0.11 * s, 0);
    parts.push(K.paint(K.place(g, x, WATER_Y + 0.008, z, { sz: 0.5, pitch: Math.PI / 2, yaw: Math.PI / 2 - a }), hex, 0.3));
  }
  return parts;
}

/**
 * Draws every pool into the kit (water, shelf, rim, weed, anemones, shells, starfish) and adds the nature kit's pebbles and ribbon weed to `scene`. A pool the sea covers keeps its
 * water and its rocks (seen as dark shapes near the sea's edge) and none of the small things.
 * @param {K.Kit} kit @param {K.Mats & { water: THREE.Material }} M @param {{ openPools: readonly { id: string }[] }} cove @param {THREE.Object3D} scene @param {{ quality?: unknown }} [opts]
 */
export function drawPools(kit, M, cove, scene, opts = {}) {
  const open = new Set(cove.openPools.map((p) => p.id));
  /** @type {import('./naturewaterbed.js').Spot[]} */ const pebbles = [];
  /** @type {import('./naturewaterbed.js').Spot[]} */ const weed = [];
  P.POOLS.forEach((p, pi) => {
    const edge = poolEdge(p), isOpen = open.has(p.id), h = (/** @type {number} */ k, /** @type {number} */ s) => hash01(p.x + k * 1.7, p.z - k * 0.9, s);
    kit.put('poolwater', M.water, waterGeo(p, edge, isOpen), { noCast: true });
    kit.put('poolshelf', M.paint, bandGeo(p, edge, 0.97, 1.12, 0.03, 0x4a4a44, 0x7d776a), { noCast: true }); // wet dark rock just under the edge
    kit.put('poolshelf', M.paint, bandGeo(p, edge, 1.1, 1.3, 0.014, 0x8f7f62, 0xa8977a), { noCast: true }); // and the damp sand round it
    // the rim: low, half-sunk rocks (under 0.3 m: she steps over them) of every size round the edge, some in a family, with gaps (and never on a path)
    for (let a = h(0, 40) * 6.28, end = a + Math.PI * 2, k = 0; a < end; k++) {
      const big = h(k, 41) < 0.22, s = big ? 0.32 + h(k, 42) * 0.22 : 0.1 + h(k, 42) ** 1.6 * 0.24;
      const d = edge(a) * (1.02 + h(k, 43) * 0.06) + s * 0.35, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
      a += (s * 1.6 + 0.08 + h(k, 44) * 0.25) / edge(a);
      if (P.pathGap(x, z) < 0.45 + s || h(k, 45) < 0.12) continue; // the path stays clear; now and then a gap
      const tone = ROCK[Math.floor(h(k, 46) * ROCK.length) % ROCK.length];
      kit.put('rim', M.paint, K.paint(K.blob(x, -s * 0.08, z, s, 300 + pi * 50 + k, { detail: big ? 1 : 0, squash: 0.4 + h(k, 47) * 0.14 }), tone, h(k, 48) * 2 - 1));
      if (isOpen && big && h(k, 49) < 0.7) kit.put('poolbits', M.paint, K.paint(K.place(new THREE.SphereGeometry(0.06, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), x - Math.cos(a) * s * 0.85, WATER_Y, z - Math.sin(a) * s * 0.85), 0xb02c36, 0), { noCast: true }); // a red beadlet at its foot
    }
    if (!isOpen) return;
    for (let k = 0; k < 9; k++) { // weed and pink crust along the inside of the edge
      const a = h(k, 50) * 6.28, d = edge(a) * (0.78 + h(k, 51) * 0.17), pink = k % 4 === 3;
      kit.put('weed', M.paint, K.paint(K.place(new THREE.SphereGeometry(0.22 + h(k, 52) * 0.16, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2), p.x + Math.cos(a) * d, WATER_Y - 0.01, p.z + Math.sin(a) * d, { sy: 0.12, sx: 1.6, yaw: a }), pink ? PINK : WEED[k % WEED.length], h(k, 53) * 2 - 1), { noCast: true });
    }
    for (let k = 0; k < 4; k++) { // small shells on the bottom near the edge
      const a = h(k, 54) * 6.28, d = edge(a) * (0.5 + h(k, 55) * 0.35);
      kit.put('poolbits', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.05, 0.08, 6), p.x + Math.cos(a) * d, WATER_Y + 0.01, p.z + Math.sin(a) * d, { pitch: Math.PI / 2, yaw: a, sy: 0.6 }), [0xf3dfcf, 0xe9c9b4, 0xf0e4d4, 0xd9b8a0][k], 0), { noCast: true });
    }
    const sa = -Math.PI / 2 + (h(1, 56) - 0.5) * 1.4, sd = edge(sa) * (0.45 + h(1, 57) * 0.25); // the starfish: on the near (north, path) side, so she sees it
    for (const g of starGeo(p.x + Math.cos(sa) * sd, p.z + Math.sin(sa) * sd, 1.25 + h(1, 58) * 0.4, h(1, 59) * 6.28, STAR[pi % STAR.length])) kit.put('poolbits', M.paint, g, { noCast: true });
    for (let k = 0; k < 6; k++) { const a = h(k, 60) * 6.28, d = edge(a) * (0.35 + h(k, 61) * 0.45); pebbles.push({ x: p.x + Math.cos(a) * d, z: p.z + Math.sin(a) * d, scale: 0.7 + h(k, 62) * 0.6, yaw: a }); }
    const wa = Math.PI / 2 + (h(2, 63) - 0.5) * 2, wd = edge(wa) * 0.8, wx = p.x + Math.cos(wa) * wd, wz = p.z + Math.sin(wa) * wd;
    weed.push({ x: wx, z: wz, scale: 1.1, ix: -Math.cos(wa), iz: -Math.sin(wa), run: p.r * 0.9, room: 0.35 }); // ribbon weed trailing in from the far edge
  });
  const q = typeof opts.quality === 'string' ? opts.quality : undefined; // the walk's quality word (the kit reads 'low' and 'lite')
  const stones = makeStones({ spots: pebbles, y: WATER_Y, top: 0.02, size: 0.14, seed: 0x7c1, quality: q, colors: [0x6a6660, 0x8a847a, 0x58564f, 0x9a9282] });
  const plants = makeWaterPlants({ weed, y: WATER_Y, bed: -0.05, seed: 0x7c2, quality: q, reducedMotion: true, weedColor: 0x5f7a3a });
  stones.object.name = 'tidepoolcove:poolstones';
  plants.object.name = 'tidepoolcove:poolweed';
  scene.add(stones.object, plants.object);
}
