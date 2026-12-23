// Tidepool Cove: the beach's small things (drawn by tidepoolcovestageb.js inside the world's withLocalUuids). Driftwood, a feather and a crab with the weed,
// the tide line of weed strands, kelp and broken shell at the high-water mark and a fresher one just above today's edge, and the stones in families: a low boulder with smaller ones huddled on
// its lee side, the loose pebbles kept only near a family. Nothing here is solid (the boulders are knee-low, like the tall stones). No random number: hash01 of each place.
import * as THREE from 'three';
import * as P from './tidepoolcoveplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { seaEdge } from './tidepoolcovetide.js';

const HIGH_WATER = -4.3; // the sea's edge at tide 1 (tidepoolcovetide.js: 16 - 20 x level), where the wrack is left
const WRACK = [0x4d5636, 0x5f5a36, 0x6b5a3a, 0x3f4a30];
const SHELL_BIT = [0xf1e6d6, 0xe8cdb8, 0xdedad0];
const BOULDER = [0x77746f, 0x8c8a85, 0x6c6964, 0x9d9a91];

/** The boulder families: { x, z, r, lee } each, on the shelf and the shingle's foot, clear of paths, pools and stones. Seeded by place: the same every walk. */
export function stoneFamilies() {
  /** @type {{ x: number, z: number, r: number, lee: number }[]} */ const out = [];
  for (let k = 0; k < 90 && out.length < 15; k++) {
    const x = -24 + hash01(k, 1, 901) * 48, z = -20 + hash01(k, 2, 901) * 34, r = 0.42 + hash01(k, 3, 901) * 0.22;
    if (P.scatterGap(x, z) < r + 1.2 || out.some((f) => Math.hypot(f.x - x, f.z - z) < 6)) continue;
    out.push({ x, z, r, lee: hash01(k, 4, 901) * 6.28 });
  }
  return out;
}

/** Whether a loose pebble at (x, z) is drawn: only near a family, so the stones gather rather than dot the beach evenly. */
export function keepPebble(/** @type {{ x: number, z: number }[]} */ fams, /** @type {number} */ x, /** @type {number} */ z) {
  return fams.some((f) => Math.hypot(f.x - x, f.z - z) < 3);
}

/**
 * A strand lying on the sand: a strip from (x, z) heading `yaw`, `len` long and `w` wide, curling by `curl` a metre, tapered to a tip, a little lifted along its middle so it shades
 * like a thing and not a painted line. `ruffle` lifts its two edges in turn (a kelp ribbon's frilled blade). Wound to face up.
 */
export function strandGeo(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ len, /** @type {number} */ w, /** @type {number} */ curl, segs = 3, ruffle = 0) {
  /** @type {number[][]} */ const L = [], R = [];
  for (let s = 0, a = yaw, px = x, pz = z; s <= segs; s++) {
    const t = s / segs, half = w * (s === segs ? 0.15 : 1 - t * 0.55) * 0.5, y = 0.018 + Math.sin(Math.PI * t) * 0.025, f = ruffle * (s % 2 ? 1 : -1);
    const dx = Math.cos(a), dz = Math.sin(a);
    L.push([px - dz * half, y + Math.max(0, f), pz + dx * half]); R.push([px + dz * half, y + Math.max(0, -f), pz - dx * half]);
    a += curl * len / segs; px += Math.cos(a) * len / segs; pz += Math.sin(a) * len / segs;
  }
  /** @type {number[]} */ const pos = [];
  for (let s = 0; s < segs; s++) pos.push(...L[s], ...L[s + 1], ...R[s], ...L[s + 1], ...R[s + 1], ...R[s]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** A tide line along z = `z0`: clumps of dark wrack (a fan of curling strands, a couple of bladder beads, now and then a kelp ribbon or bright sea lettuce) with gaps, and broken shell; off paths and pools. */
function drawWrack(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ z0, /** @type {number} */ salt) {
  const B = P.TIDEPOOLCOVE_BOUNDS;
  for (let x = B.minX + 1.5; x < B.maxX - 1.5; x += 1.1 + hash01(x, salt, 927) * 0.9) {
    if (Math.sin(x * 0.45 + salt) + hash01(x, salt, 920) < 0.2) continue; // the gaps between clumps
    const z = z0 + Math.sin(x * 0.21 + salt) * 0.5 + (hash01(x, salt, 921) - 0.5) * 0.4;
    if (P.scatterGap(x, z) < 0.6) continue;
    const n = 3 + Math.floor(hash01(x, salt, 922) * 3), lie = (hash01(x, salt, 923) - 0.5) * 0.8; // most lie along the shore, as the water left them
    for (let k = 0; k < n; k++) {
      const yaw = lie + (hash01(k, x, 924) - 0.5) * 1.6 + (k % 2 ? Math.PI : 0), len = 0.35 + hash01(k, x, 925) * 0.6;
      kit.put('weed', M.paint, K.paint(strandGeo(x + (hash01(k, x, 928) - 0.5) * 0.3, z + (hash01(k, x, 929) - 0.5) * 0.2, yaw, len, 0.05 + hash01(k, x, 926) * 0.05, (hash01(k, x, 930) - 0.5) * 3), WRACK[(k + Math.floor(x)) & 3], hash01(k, x, 931) * 2 - 1));
    }
    for (let k = 0; k < 1; k++) kit.put('weed', M.paint, K.paint(K.place(new THREE.OctahedronGeometry(0.05, 0), x + (k - 0.5) * 0.22, 0.03, z + (hash01(k, x, 932) - 0.5) * 0.15, { sy: 0.7 }), 0x6b6232, 0)); // bladders
    const kind = hash01(x, salt, 933);
    if (kind < 0.3) kit.put('weed', M.paint, K.paint(strandGeo(x - 0.4, z + 0.12, lie + 0.2, 1.1 + kind * 2, 0.16, (kind - 0.15) * 2, 6, 0.02), 0x7a6430, hash01(x, salt, 934) * 2 - 1)); // a kelp ribbon, frilled
    else if (kind > 0.85) kit.put('weed', M.paint, K.paint(strandGeo(x + 0.2, z - 0.15, lie + 2, 0.3, 0.22, 2.5, 3), 0x79a843, 0)); // a scrap of sea lettuce
    if (hash01(x, salt, 935) < 0.5) kit.put('pebbles', M.paint, K.paint(K.place(new THREE.IcosahedronGeometry(0.06, 0), x + 0.35, 0.01, z - 0.1, { sy: 0.35, yaw: x }), SHELL_BIT[Math.floor(hash01(x, salt, 936) * 3)], 0)); // broken shell
  }
}

/** The things the tide leaves with the weed: a bleached forked branch of driftwood and a gull's feather on the old line, and a little shore crab by the fresh one (or the old one at high water). */
function drawFinds(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ shore) {
  const branch = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ len, /** @type {number} */ r) => kit.put('pebbles', M.paint, K.paint(K.place(new THREE.CylinderGeometry(r * 0.7, r, len, 6, 1, true), x, r * 0.8, z, { roll: Math.PI / 2, yaw }), 0xc9bba2, hash01(x, z, 940) - 0.5));
  branch(-8.6, HIGH_WATER - 0.6, 0.25, 2.4, 0.07); branch(-9.2, HIGH_WATER - 0.35, -0.45, 0.9, 0.04); branch(-7.7, HIGH_WATER - 0.85, 0.9, 0.6, 0.03);
  kit.put('pebbles', M.paint, K.paint(strandGeo(6.2, HIGH_WATER - 0.9, 0.6, 0.24, 0.06, 0.6, 3), 0xf2f0ea, 0)); // the feather's vane...
  kit.put('pebbles', M.paint, K.paint(strandGeo(6.2 - Math.cos(0.6) * 0.07, HIGH_WATER - 0.9 - Math.sin(0.6) * 0.07, 0.6, 0.34, 0.012, 0.6, 3), 0x8c8a85, 0)); // ...and its grey quill
  const cz = (shore > HIGH_WATER + 2.5 ? shore - 0.7 : HIGH_WATER - 0.4) - 0.5, cx = -3.4, CRAB = 0xc8603e;
  kit.put('poolbits', M.paint, K.paint(K.place(new THREE.SphereGeometry(0.1, 8, 5), cx, 0.045, cz, { sx: 1.4, sy: 0.5 }), CRAB, 0));
  for (const s of [-1, 1]) {
    kit.put('poolbits', M.paint, K.paint(K.place(new THREE.SphereGeometry(0.04, 5, 3), cx + s * 0.13, 0.05, cz + 0.12, { sz: 1.4 }), 0xd8704a, 0)); // a claw
    for (let k = 0; k < 3; k++) kit.put('poolbits', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.12, 0.015, 0.015), cx + s * 0.17, 0.02, cz - 0.03 + k * 0.045, { yaw: s * (0.3 - k * 0.2) }), CRAB, 0)); // legs
  }
}

/** The stone families: a low boulder (a squashed, half-sunk rock under 0.3 m, so she steps over it), and three to five smaller stones huddled on its lee side, smallest farthest. */
function drawFamilies(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {ReturnType<typeof stoneFamilies>} */ fams) {
  fams.forEach((f, i) => {
    kit.put('rock', M.paint, K.paint(K.blob(f.x, -f.r * 0.05, f.z, f.r, 930 + i, { detail: 1, squash: 0.46 }), BOULDER[i % 4], hash01(f.x, f.z, 931) * 2 - 1));
    const n = 3 + Math.floor(hash01(f.x, f.z, 932) * 3);
    for (let k = 0; k < n; k++) {
      const a = f.lee + (hash01(k, f.x, 933) - 0.5) * 1.6, d = f.r * (1.1 + k * 0.45), s = f.r * (0.55 - k * 0.08);
      kit.put('rock', M.paint, K.paint(K.place(new THREE.IcosahedronGeometry(s, 0), f.x + Math.cos(a) * d, s * 0.2, f.z + Math.sin(a) * d, { sy: 0.5, yaw: k + i }), BOULDER[(i + k + 1) % 4], hash01(k, f.z, 934) * 2 - 1));
    }
  });
}

/** The sand's own small things: worm casts (a coil and its hole) in the wet sand above today's edge, drifts of tiny shells along the high-water mark, and paw-size bits (a periwinkle, a cockle, a grit of pebble) at the path's edges where she walks. */
function drawSand(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ shore) {
  const B = P.TIDEPOOLCOVE_BOUNDS, top = Math.min(shore - 0.7, B.maxZ - 1);
  for (let i = 0; i < 26; i++) { // worm casts, in little gatherings
    const x = B.minX + 3 + hash01(i, 1, 960) * (B.maxX - B.minX - 6) + (i % 3) * 0.4, z = top - hash01(i, 2, 960) * 4.5;
    if (z < B.minZ + 2 || z > seaEdge(x, shore) - 0.5 || P.scatterGap(x, z) < 0.3) continue;
    kit.put('pebbles', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.06, 0.05, 5, 1, true), x, 0.012, z, { sx: 1.3 }), 0x8e7a5a, hash01(i, 3, 960) - 0.5)); // the coil
    kit.put('pebbles', M.paint, K.paint(K.place(new THREE.CircleGeometry(0.03, 5), x + 0.12, 0.02, z + 0.05, { pitch: -Math.PI / 2 }), 0x4f4230, 0)); // its hole
  }
  for (let d = 0; d < 7; d++) { // shell drifts: a curved spill of tiny shells lying along the old line
    const cx = B.minX + 4 + d * 7.4 + hash01(d, 1, 970) * 3, cz = HIGH_WATER - 1 - hash01(d, 2, 970) * 0.8;
    for (let k = 0; k < 9; k++) {
      const x = cx + (k - 4) * 0.16 + (hash01(k, d, 971) - 0.5) * 0.15, z = cz + Math.sin(k * 0.6) * 0.18 + (hash01(k, d, 972) - 0.5) * 0.12;
      if (P.scatterGap(x, z) < 0.2) continue;
      kit.put('pebbles', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.035 + hash01(k, d, 973) * 0.025, 0.05, 4, 1, true), x, 0.012, z, { pitch: Math.PI / 2 - 0.25, yaw: hash01(k, d, 974) * 6 }), SHELL_BIT[(k + d) % 3], hash01(k, d, 975) - 0.5));
    }
  }
  for (const g of P.PATHS) for (const [ax, az, bx, bz] of g.segs) { // paw-size bits at the path's edges
    const len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len;
    for (let t = 0.6; t < len; t += 1.4 + hash01(ax, t, 980) * 1.2) {
      const side = hash01(t, az, 981) < 0.5 ? -1 : 1, off = g.w / 2 + 0.3 + hash01(t, ax, 982) * 0.5;
      const x = ax + (bx - ax) * t / len + nx * side * off, z = az + (bz - az) * t / len + nz * side * off, kind = hash01(x, z, 983);
      if (P.pathGap(x, z) < 0.25 || P.scatterGap(x, z) < 0 || z > seaEdge(x, shore) - 0.3) continue;
      if (kind < 0.35) kit.put('pebbles', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.045, 0.07, 5), x, 0.03, z, { pitch: 0.9, yaw: x }), 0x4a4440, 0)); // a periwinkle
      else if (kind < 0.65) kit.put('pebbles', M.paint, K.paint(K.place(new THREE.SphereGeometry(0.07, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2), x, 0, z, { sy: 0.45 }), SHELL_BIT[Math.floor(kind * 9) % 3], 0)); // a cockle
      else kit.put('pebbles', M.paint, K.paint(K.place(new THREE.OctahedronGeometry(0.05 + kind * 0.04, 0), x, 0.015, z, { sy: 0.5, yaw: z }), BOULDER[Math.floor(kind * 11) % 4], 0)); // a grit of pebble
    }
  }
}

/** The near rocks around the spawn, so the first step is not onto an empty floor: low flat slabs of shingle rock (half-sunk, she steps over them), each cupping a little pool of clear water with a dab of weed or anemone, and two gulls standing about. */
function drawNear(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const NEAR = [[-3.2, -17.8, 0.9], [-8.2, -15.0, 0.7], [-6.6, -16.6, 1.1], [3.1, -16.1, 1.0], [5.2, -17.6, 0.8], [6.4, -14.2, 1.2], [-7.4, -12.6, 0.8]];
  NEAR.forEach(([x, z, r], i) => {
    if (P.pathGap(x, z) < r * 0.8 || Math.hypot(x, z + 12) < 2 + r + 0.6) return; // off the path and clear of Button's pool
    kit.put('rock', M.paint, K.paint(K.blob(x, -r * 0.12, z, r, 990 + i, { detail: 0, squash: 0.32 }), BOULDER[i % 4], hash01(x, z, 991) * 2 - 1));
    const px = x + (hash01(i, 1, 992) - 0.5) * r * 0.3, pz = z + (hash01(i, 2, 992) - 0.5) * r * 0.3, top = r * 0.215;
    kit.put('rock', M.paint, K.paint(K.place(new THREE.CircleGeometry(r * 0.5, 7), px, top, pz, { pitch: -Math.PI / 2, yaw: i }), i % 2 ? 0x4f9a98 : 0x5aa6a0, 0)); // its little pool
    kit.put('rock', M.paint, K.paint(K.place(new THREE.OctahedronGeometry(r * 0.12, 0), px + r * 0.15, top, pz - r * 0.1, { sy: 0.5 }), i % 3 ? 0x6e8a3c : 0xe07a8a, 0)); // weed, or an anemone
  });
  const g = 0.6; // gull-sized beside the cat, and under 0.4 m long, so it is not a solid prop she walks through (test/solidprops.test.js)
  for (const [x, z, yaw] of [[-7.2, -14.4, 0.6], [4.4, -12.9, 2.4]]) { // two gulls, standing about
    kit.put('pebbles', M.paint, K.paint(K.place(new THREE.OctahedronGeometry(0.2 * g, 0), x, 0.3 * g, z, { sx: 1.6, sy: 0.8, yaw }), 0xf4f3ee, 0)); // the body
    kit.put('pebbles', M.paint, K.paint(K.place(new THREE.OctahedronGeometry(0.18 * g, 0), x - Math.cos(yaw) * 0.05 * g, 0.37 * g, z + Math.sin(yaw) * 0.05 * g, { sx: 1.5, sy: 0.35, yaw }), 0x8a8e96, 0)); // the grey wings folded on its back
    kit.put('pebbles', M.paint, K.paint(K.place(new THREE.OctahedronGeometry(0.1 * g, 0), x + Math.cos(yaw) * 0.28 * g, 0.48 * g, z - Math.sin(yaw) * 0.28 * g), 0xf4f3ee, 0)); // the head
    kit.put('pebbles', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.025 * g, 0.12 * g, 3), x + Math.cos(yaw) * 0.4 * g, 0.47 * g, z - Math.sin(yaw) * 0.4 * g, { roll: -Math.PI / 2, yaw }), 0xe8b030, 0)); // the yellow bill
    for (const s of [-1, 1]) kit.put('pebbles', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.012, 0.012, 0.2 * g, 3, 1, true), x + Math.sin(yaw) * s * 0.06 * g, 0.1 * g, z + Math.cos(yaw) * s * 0.06 * g), 0xd8a050, 0)); // its legs
  }
}

/** Draws the beach's small things into the kit for today's sea edge `cove.shore`. @param {K.Kit} kit @param {K.Mats} M @param {{ shore: number }} cove @param {ReturnType<typeof stoneFamilies>} fams */
export function drawBeach(kit, M, cove, fams) {
  drawFinds(kit, M, cove.shore); // the ripples in the wet sand are the shore's (tidepoolcoveshore.js): soft, see-through bands
  drawWrack(kit, M, HIGH_WATER - 0.4, 1); // the high-water mark: the old line, at every tide
  if (cove.shore > HIGH_WATER + 2.5) drawWrack(kit, M, cove.shore - 0.7, 2); // today's fresh line, just above the edge
  drawFamilies(kit, M, fams);
  drawSand(kit, M, cove.shore);
  drawNear(kit, M);
}
