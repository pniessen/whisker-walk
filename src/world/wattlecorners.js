// =============================================================================
// WATTLE CREEK, BEAUTY PASS: NATURE CORNERS. Four small scenes at the cat's height, one to three metres from the track, each ONE big thing a child can name with a few small things round it:
//   1. a fallen ghost-gum limb (silver bark, lichen painted INTO the wood, its broken end a dark hollow, two snapped stubs) with gumnuts at its mouth and dry grass at both ends;
//   2. ironstone boulders (rust and dark, pale and orange lichen painted into the top faces) with seed-headed grass leaning over them, and three white quartz pebbles;
//   3. a forked dead snag from the same kind of tree, a nut or two, grass at the fork's foot;
//   4. a limb under the blue gums (they shed limbs) with its nuts.
// True of dry Australian bush: eucalypts drop whole limbs and the bark silvers and weathers, lichen crusts orange and grey-green on wood and ironstone, gumnuts lie where they fall, and tussock
// grass roots at the foot of anything that shades it. Everything is low (under 30 cm, so the cat steps over it: no collider), half sunk, round (a lathe with a lumpy radius, never a stack of
// rings), and ONE merged, still, non-casting mesh (one draw call). Placement is seeded (hash01), off every path, pool, the creek bed, every collider and every place of interest.
// No light, no clock, no random number; nothing moves, so reduced motion shows the same frame. LOW draws about half of what is ADDED (plainer limbs and rocks, fewer blades), LITE none.
// Part of the lazy stage (wattlestageb.js, via wattlegums.js's tierLevel).
// =============================================================================
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { place, createKit, hollowMaterials } from './hollowkit.js';
import { tierLevel } from './wattlegums.js';
import * as P from './wattleplan.js';

export const CORNERS_NAME = 'wattlecorners:flat';
const SEED = 0x7c0e;
const MAX_TOP = 0.29; // metres: lower than the solid-props test's 0.3, so the cat steps over it (no collider)
const round2 = (/** @type {number} */ v) => Math.round(v * 100) / 100;
const _c = new THREE.Color();
const hex3 = (/** @type {number} */ h) => { _c.setHex(h); return [_c.r, _c.g, _c.b]; };
const mix = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const smooth = (/** @type {number} */ t) => t * t * (3 - 2 * t);
/** Smooth value noise, 0 to 1. */
function n2(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ salt) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = smooth(x - ix), fy = smooth(y - iy);
  const a = hash01(ix, iy, salt), b = hash01(ix + 1, iy, salt), c = hash01(ix, iy + 1, salt), d = hash01(ix + 1, iy + 1, salt);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

/** Indexed positions and colours into a non-indexed, smooth-shaded painted geometry (position, normal, uv, colour: any two merge). */
function finish(/** @type {number[]} */ pos, /** @type {number[]} */ col, /** @type {number[]} */ idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const f = g.index ? g.toNonIndexed() : g;
  if (f !== g) g.dispose();
  f.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(f.attributes.position.count * 2), 2));
  return f;
}

const GUM = hex3(0xa89d86), GUM_PALE = hex3(0xd2c8ac), GUM_PINK = hex3(0xb98f72), WEATHERED = hex3(0x5f4f40), LICHEN_O = hex3(0xc98f34), LICHEN_G = hex3(0x8fa079), WOOD = hex3(0xdcc08e), HOLLOW = hex3(0x2a1c14), HOLLOW_D = hex3(0x120b07);
const IRON = hex3(0x6f4a38), IRON_D = hex3(0x553429), RUST = hex3(0x9a5232), LICHEN_P = hex3(0xc2bc98);

/**
 * A fallen limb as a lathe along local +x (root at 0, tip at `len`): the radius is lumpy and tapers, the lower half is sunk into the earth, the colour is silver bark with orange and grey-green lichen
 * and dark weathered patches PAINTED into the surface (the lower side the same colour, uniformly darker). The tip end is a hollow (a dark funnel in a pale rim) or a snapped pale butt.
 * Returns the geometry and where the surface is at t (for the stubs).
 */
function limb(/** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ yaw, /** @type {number} */ len, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ salt, /** @type {number} */ bend, /** @type {boolean} */ hollow, /** @type {number} */ rings, /** @type {number} */ segs, /** @type {number[]} */ knots = []) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  /** @type {number[]} */ const idx = [];
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const put = (/** @type {number} */ lx, /** @type {number} */ y, /** @type {number} */ lz, /** @type {number[]} */ c) => { pos.push(x0 + cs * lx - sn * lz, y, z0 + sn * lx + cs * lz); col.push(c[0], c[1], c[2]); };
  const spine = (/** @type {number} */ t) => ({ lx: len * t, lz: Math.sin(t * Math.PI) * bend });
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, s = spine(t);
    const rad = (r0 + (r1 - r0) * t) * (0.86 + 0.3 * n2(t * 4.5, salt, SEED + salt)) * (i === 0 ? 0.94 : 1) * (1 + knots.reduce((m, k) => m + 0.3 * Math.exp(-(((t - k) / 0.05) ** 2)), 0));
    const scar = knots.reduce((m, k) => Math.max(m, Math.exp(-(((t - k) / 0.035) ** 2))), 0); // where a branch came off: a dark ring
    for (let j = 0; j < segs; j++) {
      const a = (j / segs) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      const lump = 0.92 + 0.1 * n2(t * 9 + 3, a * 1.4 + salt, SEED + 9) + 0.05 * n2(t * 3, a * 5, SEED + 10 + salt);
      const rr = rad * lump;
      const y = Math.min(MAX_TOP - 0.004, rad * 0.6 + sa * rr * 0.85); // the lower side is sunk 30% of a radius
      const bark = n2(t * 5 + 1, a * 1.1, SEED + 3 + salt);
      let c = mix(mix(GUM, GUM_PALE, n2(t * 3, a * 0.8, SEED + 33 + salt)), GUM_PINK, Math.max(0, Math.min(1, (bark - 0.3) * 2.5)));
      const fibre = n2(t * 1.6 + salt, a * 8, SEED + 37); // streaks along the grain: dark cracks, pale peeled strips
      if (fibre < 0.45) c = mix(c, WEATHERED, Math.min(0.85, (0.45 - fibre) * 4.5)); else if (fibre > 0.7) c = mix(c, GUM_PALE, (fibre - 0.7) * 3);
      const patch = n2(t * 11 + 7, a * 2.2 + 3, SEED + 17 + salt); // lichen: round crusts, orange and grey-green
      if (patch > 0.5 && sa > -0.35) c = mix(c, patch > 0.68 ? LICHEN_O : LICHEN_G, Math.min(0.85, (patch - 0.5) * 6));
      const dark = n2(t * 7 + 20, a * 1.6 + 9, SEED + 29 + salt);
      if (dark > 0.62) c = mix(c, WEATHERED, Math.min(0.7, (dark - 0.62) * 4));
      if (sa < -0.2) c = c.map((v) => v * 0.78); // the underside: the same colour, uniformly darker
      if (scar > 0.25) c = mix(c, WEATHERED, scar * 0.8);
      if (hollow && t > 0.93) c = mix(c, WEATHERED, 0.55); // the broken end is weathered dark
      put(s.lx, y, s.lz + ca * rr * 1.2, c);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
    const a = i * segs + j, b = i * segs + ((j + 1) % segs), c = (i + 1) * segs + j, d = (i + 1) * segs + ((j + 1) % segs);
    idx.push(a, c, b, b, c, d);
  }
  // the root end: a pale snapped butt (a fan to its centre)
  const rootC = pos.length / 3;
  put(spine(0).lx - 0.02, r0 * 0.7, spine(0).lz, WOOD);
  for (let j = 0; j < segs; j++) idx.push(rootC, j, (j + 1) % segs);
  // the tip: a hollow (pale rim, a dark funnel going in) or a snapped butt
  const tipRing = rings * segs, s1 = spine(1);
  const inner = pos.length / 3;
  const rad1 = r1 * 0.98;
  for (let j = 0; j < segs; j++) {
    const a = (j / segs) * Math.PI * 2;
    put(s1.lx - (hollow ? 0.07 : 0.02), rad1 * 0.7 + Math.sin(a) * rad1 * (hollow ? 0.58 : 0.8) * 0.92, s1.lz + Math.cos(a) * rad1 * (hollow ? 0.58 : 0.8), hollow ? HOLLOW : WOOD);
  }
  const tipC = pos.length / 3;
  put(s1.lx - (hollow ? 0.34 : 0.04), rad1 * 0.7, s1.lz, hollow ? HOLLOW_D : WOOD);
  for (let j = 0; j < segs; j++) {
    const j2 = (j + 1) % segs;
    idx.push(tipRing + j, inner + j, tipRing + j2, tipRing + j2, inner + j, inner + j2); // (the pale rim ring)
    idx.push(inner + j, tipC, inner + j2);
  }
  const g = finish(pos, col, idx);
  return g;
}

/** A snapped branch stub standing out of a limb: a short tapering cone, grey bark with a pale broken top, its foot inside the limb. */
function stub(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ h, /** @type {number} */ r) {
  const g = new THREE.ConeGeometry(r * 0.7, h, 6, 1, false).translate(0, h / 2, 0);
  const n = g.attributes.position.count, c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const t = g.attributes.position.getY(i) / h; const v = mix(WEATHERED, t > 0.97 ? WOOD : GUM, t > 0.97 ? 1 : 0.5); c.set(v, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  place(g, x, 0.09, z, { roll: -1.1, yaw });
  const f = g.index ? g.toNonIndexed() : g;
  if (f !== g) g.dispose();
  f.computeVertexNormals();
  f.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(f.attributes.position.count * 2), 2));
  return f;
}

/** A stone half sunk in the earth: a lumpy icosahedron, flattened, ironstone-dark with rust bands, lichen crusts painted on the top and the sunlit sides. */
function stone(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ yaw, /** @type {number} */ salt, /** @type {number} */ detail) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const seen = new Map();
  const ht = 0.5 * r;
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let k = seen.get(key);
    if (k === undefined) seen.set(key, (k = 0.8 + 0.34 * n2(p.getX(i) * 2.1 + salt, p.getZ(i) * 2.1 + p.getY(i) * 1.7, SEED + 41)));
    const ux = p.getX(i), uy = p.getY(i), uz = p.getZ(i);
    const px = ux * r * k, pz = uz * r * k, py = Math.max(uy * ht * k, -0.25 * ht) + ht * 0.2;
    p.setXYZ(i, px, py, pz);
    let c = mix(IRON, IRON_D, n2(ux * 2 + salt, uz * 2, SEED + 43));
    c = mix(c, RUST, Math.max(0, n2(ux * 3 + 5, uy * 3 + uz * 2, SEED + 47) - 0.5) * 1.4);
    const lich = n2(ux * 3.2 + 1 + salt, uz * 3.2 + 2, SEED + 51);
    if (uy > -0.05 && lich > 0.58) c = mix(c, lich > 0.8 ? LICHEN_O : LICHEN_P, Math.min(0.7, (lich - 0.58) * 4));
    if (uy < -0.2) c = c.map((v) => v * 0.8);
    col.set(c, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  place(g, 0, 0, 0, { yaw });
  g.translate(x, 0, z);
  const f = g.index ? g.toNonIndexed() : g;
  if (f !== g) g.dispose();
  f.computeVertexNormals();
  f.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(f.attributes.position.count * 2), 2));
  return f;
}

/** A gumnut: a small dark-brown cup with a paler lid, half sunk (a few centimetres). */
function nut(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ salt) {
  const g = new THREE.IcosahedronGeometry(0.02 * s, 0);
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    p.setY(i, p.getY(i) * 0.9);
    col.set(p.getY(i) > 0.004 * s ? mix(hex3(0x7a5a3c), hex3(0x9a8660), 0.4) : hex3(0x4e3626), i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  place(g, x, 0.012 * s, z, { yaw: salt });
  const f = g.index ? g.toNonIndexed() : g;
  if (f !== g) g.dispose();
  f.computeVertexNormals();
  f.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(f.attributes.position.count * 2), 2));
  return f;
}

/** A white quartz pebble, half sunk. */
function pebble(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ salt) {
  const g = new THREE.IcosahedronGeometry(r, 0);
  const col = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < g.attributes.position.count; i++) col.set(mix(hex3(0xd8ccb4), hex3(0xb7a98e), hash01(i, salt, SEED + 61) * 0.5), i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.deleteAttribute('uv');
  place(g, x, r * 0.25, z, { sy: 0.6, yaw: salt });
  const f = g.index ? g.toNonIndexed() : g;
  if (f !== g) g.dispose();
  f.computeVertexNormals();
  f.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(f.attributes.position.count * 2), 2));
  return f;
}

/** One tuft of dry grass: `n` thin blades ALL springing from one root a few centimetres wide, dark at the foot, straw or olive at the tip, the tallest carrying a seed head. Natural size (scale 1 is 0.35 m). */
function tuft(/** @type {THREE.BufferGeometry[]} */ out, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ n, /** @type {number} */ heads, /** @type {number} */ salt) {
  const Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0), v = new THREE.Vector3();
  const olive = hash01(x, z, SEED + 71) < 0.45;
  for (let i = 0; i < n; i++) {
    const k = i / Math.max(1, n - 1), a = i * 2.4 + hash01(x, z, SEED + 72 + salt) * 6.28;
    const h = (0.24 + 0.2 * hash01(i, x + z, SEED + 73)) * (1.1 - 0.4 * k), lean = 0.1 + 0.5 * k;
    const g = new THREE.ConeGeometry(0.013, h, 3, 1, true).translate(0, h / 2, 0);
    const cn = g.attributes.position.count, c = new Float32Array(cn * 3);
    const tip = olive || i % 3 === 0 ? hex3(0xa9b07c) : hex3(0xd2c48a), foot = hex3(0x6f6a3e);
    for (let q = 0; q < cn; q++) c.set(mix(foot, tip, Math.min(1, g.attributes.position.getY(q) / h * 1.15)), q * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const roll = -lean * Math.cos(a), pitch = lean * Math.sin(a);
    place(g, x, -0.01, z, { roll, pitch });
    const f = g.index ? g.toNonIndexed() : g;
    if (f !== g) g.dispose();
    f.computeVertexNormals();
    f.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(f.attributes.position.count * 2), 2));
    out.push(f);
    if (i < heads) { // a seed head: a small spindle on the blade's tip, leaning with it
      v.set(0, h, 0).applyAxisAngle(Z, roll).applyAxisAngle(X, pitch);
      const hd = new THREE.OctahedronGeometry(0.014, 0).scale(1, 3.2, 1);
      const hc = new Float32Array(hd.attributes.position.count * 3);
      for (let q = 0; q < hd.attributes.position.count; q++) hc.set(hex3(hash01(i, salt, SEED + 74) < 0.5 ? 0xc9a85c : 0xb98f4a), q * 3);
      hd.setAttribute('color', new THREE.BufferAttribute(hc, 3));
      hd.deleteAttribute('uv');
      place(hd, 0, 0, 0, { roll: roll * 1.5, pitch: pitch * 1.5 });
      hd.translate(x + v.x, -0.01 + v.y + 0.02, z + v.z);
      const hf = hd.index ? hd.toNonIndexed() : hd;
      if (hf !== hd) hd.dispose();
      hf.computeVertexNormals();
      hf.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(hf.attributes.position.count * 2), 2));
      out.push(hf);
    }
  }
}

/**
 * The four corners' plans: anchors with a seeded nudge. Pure and the same every call (the contract test reads it). `limbs` are { x, z, yaw, len, r0, r1, bend, hollow }; `stones` { x, z, r }; `tufts`, `nuts`, `pebbles` points.
 */
export function cornerPlan() {
  const j = (/** @type {number} */ i, /** @type {number} */ k) => (hash01(i, k, SEED + 5) - 0.5) * 0.4;
  /** @type {{ x: number, z: number, yaw: number, len: number, r0: number, r1: number, bend: number, hollow: boolean, stubs: number[] }[]} */
  const limbs = [
    { x: round2(-33.6 + j(1, 1)), z: round2(-1.5 + j(1, 2)), yaw: 1.25, len: 3.0, r0: 0.115, r1: 0.1, bend: 0.2, hollow: true, stubs: [0.35, 0.62] }, // 1: the hollow limb, mouth toward the Crossing
    { x: round2(-11.9 + j(3, 1) * 0.5), z: round2(0.9 + j(3, 2) * 0.5), yaw: 2.95, len: 2.1, r0: 0.105, r1: 0.07, bend: -0.2, hollow: false, stubs: [0.5] }, // 3: the snag beside the track further on
    { x: round2(34.1 + j(4, 1)), z: round2(-14.6 + j(4, 2)), yaw: 0.5, len: 2.6, r0: 0.12, r1: 0.09, bend: 0.15, hollow: true, stubs: [0.3, 0.7] }, // 4: under the blue gums
  ];
  /** @type {{ x: number, z: number, r: number, yaw: number }[]} */
  const stones = [
    { x: round2(-32.6 + j(2, 1)), z: round2(7.9 + j(2, 2)), r: 0.4, yaw: 0.4 }, // 2: the ironstone group, the big one first
    { x: round2(-31.85 + j(2, 3) * 0.3), z: round2(8.4 + j(2, 4) * 0.3), r: 0.3, yaw: 1.3 },
    { x: round2(-33.15 + j(2, 5) * 0.3), z: round2(8.55 + j(2, 6) * 0.3), r: 0.22, yaw: 2.2 },
    { x: round2(-30.9 + j(2, 7) * 0.3), z: round2(7.0 + j(2, 8) * 0.3), r: 0.17, yaw: 0.9 },
  ];
  const tufts = [
    [-33.3, -2.0], [-33.0, -1.2], [-34.2, 1.2], // 1: both ends of the limb
    [-32.2, 9.2], [-33.6, 7.6], [-30.6, 7.5], [-30.3, 7.9], // 2: leaning over the stones
    [-12.4, 1.9], [-14.0, 0.2], // 3: at the snag's foot
    [35.7, -15.5], [32.8, -15.4], // 4
  ].map(([x, z], i) => ({ x: round2(x + j(10 + i, 1) * 0.5), z: round2(z + j(10 + i, 2) * 0.5) }));
  const nuts = [[-33.9, 1.7], [-33.2, 1.9], [-34.4, 0.7], [-12.2, 0.0], [-10.6, 1.3], [32.5, -13.3], [32.9, -13.0], [32.2, -13.5]].map(([x, z], i) => ({ x: round2(x + j(30 + i, 1) * 0.3), z: round2(z + j(30 + i, 2) * 0.3) }));
  const pebbles = [[-33.2, 9.8], [-30.2, 8.8], [-33.8, 8.2]].map(([x, z], i) => ({ x: round2(x + j(50 + i, 1) * 0.3), z: round2(z + j(50 + i, 2) * 0.3) }));
  return { limbs, stones, tufts, nuts, pebbles };
}

/** The geometry of the corners at `level` (1 all, 0.5 about half, 0 nothing), as a list of painted pieces. Pure. */
export function cornerPieces(/** @type {number} */ level) {
  /** @type {THREE.BufferGeometry[]} */ const g = [];
  if (level <= 0) return g;
  const full = level >= 1, plan = cornerPlan();
  const rings = full ? 14 : 8, segs = full ? 10 : 6;
  plan.limbs.forEach((l, i) => {
    g.push(limb(l.x, l.z, l.yaw, l.len, l.r0, l.r1, i + 1, l.bend, l.hollow, rings, segs, l.stubs));
    if (full) for (const [k, t] of l.stubs.entries()) { // the snapped stubs, rooted on the limb's centre line, leaning out
      const lx = l.len * t, lz = Math.sin(t * Math.PI) * l.bend, cs = Math.cos(l.yaw), sn = Math.sin(l.yaw), side = k % 2 ? 1 : -1;
      g.push(stub(l.x + cs * lx - sn * lz, l.z + sn * lx + cs * lz, -l.yaw + (side > 0 ? 1 : -1) * Math.PI / 2, 0.3, 0.07));
    }
  });
  plan.stones.forEach((s, i) => { if (full || i < 3) g.push(stone(s.x, s.z, s.r, s.yaw, i + 1, full ? 1 : 0)); });
  plan.tufts.forEach((t, i) => { if (full || i % 2 === 0) tuft(g, t.x, t.z, full ? 8 : 5, full ? 3 : 1, i); });
  plan.nuts.forEach((n, i) => { if (full || i % 2 === 0) g.push(nut(n.x, n.z, 1 + hash01(i, 1, SEED + 81) * 0.5, i)); });
  plan.pebbles.forEach((p, i) => { if (full || i === 0) g.push(pebble(p.x, p.z, 0.04 + 0.02 * hash01(i, 2, SEED + 82), i)); });
  return g;
}

/** May a corner's piece stand at (x, z)? Used by the contract test: inside the place, off every path, pool, the creek bed, every collider and every place of interest. */
export function cornerFree(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ m = 0.3) {
  const B = P.WATTLE_BOUNDS;
  return x > B.minX + 2 && x < B.maxX - 2 && z > B.minZ + 2 && z < B.maxZ - 2 && P.pathGap(x, z) > m && !P.inWater(x, z)
    && !P.wattleColliders().some((c) => Math.hypot(x - c.x, z - c.z) < c.r + m) && ![...P.WATTLE_POIS, P.WATTLE_SPAWN].some((s) => Math.hypot(x - s.x, z - s.z) < 1.4);
}

/** The corners as ONE still, non-casting mesh at `level`, or null (LITE). Pure: the same every call. */
export function makeCorners(/** @type {number} */ level) {
  const pieces = cornerPieces(level);
  if (!pieces.length) return null;
  const kit = createKit('wattlecorners');
  const mat = hollowMaterials().paint;
  for (const geo of pieces) kit.put('flat', mat, geo, { noCast: true });
  const m = kit.meshes()[0];
  if (m) { m.userData.cornersLevel = level; m.userData.noCast = true; } // (not a caster: low, and a flat draw)
  return m ?? null;
}

/** Adds the corners at full detail. */
export function draw(/** @type {THREE.Scene} */ scene) { const m = makeCorners(1); if (m) scene.add(m); }

/** Re-draws them for the tier (the life hook calls it once, when the walk starts): LOW about half, LITE none. */
export function thin(/** @type {THREE.Scene} */ scene, /** @type {Parameters<typeof tierLevel>[0]} */ tier) {
  const level = tierLevel(tier);
  if (level >= 1) return;
  for (const o of [...scene.children]) if (o.name === CORNERS_NAME) { scene.remove(o); /** @type {THREE.Mesh} */ (o).geometry.dispose(); }
  const m = makeCorners(level);
  if (m) scene.add(m);
}
export { MAX_TOP };
