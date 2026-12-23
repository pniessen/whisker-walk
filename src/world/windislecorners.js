// =============================================================================
// GULL CRATER ISLE: NATURE CORNERS (a beauty pass). Four small scenes beside the path at the cat's height, each one big thing with its middle things and a few tiny finds, what really lies on a
// windy volcanic seabird island:
//   1. DRIFTWOOD at the cove's edge (arrival, left of the jetty): a silver, grained, cracked log with its root-plate, a branch beside it, two scallop shells, a whelk, a strap of kelp, a grass tuft at one end;
//   2. A BASALT BOULDER at the cove (arrival, right): half-sunk dark rock, lichen on its crown, a pale band of barnacles and green algae at its foot (barnacle cones on the band), two cobbles, a stranded starfish;
//   3. A GULL'S NEST (the small surprise, beside the loop on the way west): a ring of dry grass stems with three speckled eggs in its dished floor, stems sticking out, a white feather;
//   4. A WINDBLOWN DEAD SCRUB TRUNK by the hill's south foot: bark ridges, moss PAINTED into its shaded top, orange lichen, a broken end and a snag, and five bracket fungi (cream rims over rust bands) on the path side.
// The log and the rock are painted, round and sunk into the ground (never stacked cones, never loose lumps); everything lies low (under about 35 cm: a cat steps over, so there is no collider, as the lookout's lip). One merged
// vertex-coloured mesh (one draw) plus the shared kit's grass tufts at the corners' feet (one draw: makeGrassClump at kit size, straw-olive like the ground it stands on). No light, no random number (hash01 of the place),
// nothing moves except the kit's grass in the wind, and reduced motion holds one still frame. LOW draws two corners (the arrival pair) and half the tufts, LITE (bare, rung 7+) none.
// Part of the lazy stage (windislestageb.js wraps the life slot with addCorners); nothing here runs at start-up.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { makeGrassClump } from './natureplantflora.js';
import { hash01 } from './hashmath.js';
import * as P from './windisleplan.js';
import { rockBarkLevel, soup, rgb } from './windislerock.js';
/** @typedef {[number, number, number]} V3 */
/** @typedef {number[]} Col */
/** @typedef {(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number) => Col} Paint */

const TAU = Math.PI * 2;
/** The four corners: where each one stands (its centre on the ground) and the way its long side runs. */
export const CORNERS = Object.freeze([
  Object.freeze({ id: 'driftwood', x: -1.9, z: 25, yaw: 0.2 }),
  Object.freeze({ id: 'boulder', x: 5.1, z: 24.4, yaw: 0.6 }),
  Object.freeze({ id: 'nest', x: -3, z: 20.8, yaw: 0.4 }),
  Object.freeze({ id: 'brackets', x: 9, z: 15, yaw: -0.15 }),
]);
/** The kit's grass tufts, at the foot of a log, a rock, a nest. */
export const CORNER_TUFTS = Object.freeze([{ x: -3.5, z: 24.5 }, { x: 4.9, z: 25.6 }, { x: -2.7, z: 20.3 }, { x: 7.5, z: 15.6 }].map((t) => Object.freeze(t)));
/** The corners the lower setting keeps (the arrival pair). */
const LOW_IDS = ['driftwood', 'boulder'];
export const cornersLevel = (/** @type {Parameters<typeof rockBarkLevel>[0]} */ tier) => rockBarkLevel(tier);

// ---- little helpers --------------------------------------------------------------------------------------------------------------------------------------------------------------------
const mix = (/** @type {Col} */ a, /** @type {Col} */ b, /** @type {number} */ t) => { const k = Math.max(0, Math.min(1, t)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
const dim = (/** @type {Col} */ a, /** @type {number} */ k) => [a[0] * k, a[1] * k, a[2] * k];
/** Smooth value noise in two dimensions, 0 to 1. */
function vn(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ s) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const h = (/** @type {number} */ i, /** @type {number} */ j) => hash01(i, j, s);
  return (h(ix, iy) * (1 - u) + h(ix + 1, iy) * u) * (1 - v) + (h(ix, iy + 1) * (1 - u) + h(ix + 1, iy + 1) * u) * v;
}

/** Paints a geometry vertex by vertex with `fn` and makes it flat-listed with position, normal, uv and colour (so any two merge). */
function solid(/** @type {THREE.BufferGeometry} */ g, /** @type {Paint} */ fn) {
  if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) col.set(fn(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0), i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (!uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
  const out = g.index ? g.toNonIndexed() : g;
  if (out !== g) g.dispose();
  return out;
}

/** Moves a geometry: scale, roll, pitch, yaw, then to (x, y, z). */
function at(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {{ sx?: number, sy?: number, sz?: number, yaw?: number, pitch?: number, roll?: number }} */ o = {}) {
  g.scale(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
  if (o.roll) g.rotateZ(o.roll);
  if (o.pitch) g.rotateX(o.pitch);
  if (o.yaw) g.rotateY(o.yaw);
  return g.translate(x, y, z);
}

/** A round log along local x: `segs` rings of `sides`, radius `rad(t, a)` (t along, a round), its axis `lift(t)` above the ground and `sway(t)` to the side; closed at both ends; uv is (along, round). */
function tube(/** @type {number} */ segs, /** @type {number} */ sides, /** @type {number} */ len, /** @type {(t: number, a: number) => number} */ rad, /** @type {(t: number) => number} */ lift, /** @type {(t: number) => number} */ sway) {
  /** @type {number[]} */ const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) for (let j = 0; j < sides; j++) {
    const t = i / segs, a = (j / sides) * TAU, r = rad(t, a);
    pos.push((t - 0.5) * len, lift(t) + Math.cos(a) * r, sway(t) + Math.sin(a) * r);
    uv.push(t, j / sides);
  }
  const c0 = pos.length / 3;
  pos.push(-len / 2, lift(0), sway(0), len / 2, lift(1), sway(1));
  uv.push(0, 0.5, 1, 0.5);
  for (let i = 0; i < segs; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + ((j + 1) % sides), c = (i + 1) * sides + j, d = (i + 1) * sides + ((j + 1) % sides);
    idx.push(a, b, c, b, d, c);
  }
  for (let j = 0; j < sides; j++) idx.push(c0, (j + 1) % sides, j, c0 + 1, segs * sides + j, segs * sides + ((j + 1) % sides));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A short tapering limb (a root, a snag, a branch) from `r0` at its base to `r1` at its tip, `h` long, its base at (x, y, z), leaning `roll` toward -x and turned `yaw`. */
function limb(/** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ roll, /** @type {number} */ yaw, /** @type {Paint} */ fn, sides = 5) {
  const g = new THREE.CylinderGeometry(r1, r0, h, sides, 1, false);
  g.translate(0, h / 2, 0);
  return solid(at(g, x, y, z, { roll, yaw }), fn);
}

/** A weathered-wood paint: silver driftwood (`bleach` 1) or dark bark (0) with grain, cracks and knots; the underside dimmer, the cut ends pale. */
const driftPaint = /** @type {Paint} */ ((x, y, z, nx, ny, nz, u, v) => {
  const grain = vn(u * 3, v * 14, 3), crack = Math.abs(vn(u * 9, v * 6, 5) - 0.5) < 0.04 || Math.abs(vn(u * 20, v * 3, 15) - 0.5) < 0.016;
  let c = mix(rgb(0xc2b79c), rgb(0x7e7361), Math.min(1, grain * 1.5 + Math.sin(v * TAU * 11 + u * 5 + grain * 4) * 0.22));
  c = mix(c, rgb(0xd6cbb0), (ny - 0.5) * 0.35); // the sunny top bleaches
  if (crack) c = rgb(0x544b3b);
  if (Math.hypot((u - 0.55) * 8, (v - 0.3) * 14) < 1) c = mix(c, rgb(0x6f5a40), 0.8 - Math.hypot((u - 0.55) * 8, (v - 0.3) * 14) * 0.6); // a knot
  if (u < 0.03 || u > 0.97) c = mix(c, rgb(0xe9ddc2), 0.7); // sawn or snapped ends
  return dim(c, ny < -0.15 ? 0.72 : 1);
});

// ---- 1. driftwood ----------------------------------------------------------------------------------------------------------------------------------------------------------------------
function drawDriftwood(/** @type {THREE.BufferGeometry[]} */ out) {
  const len = 2.7, r0 = (/** @type {number} */ t) => 0.12 + 0.05 * (1 - t) + 0.05 * Math.max(0, 1 - t / 0.12);
  const rad = (/** @type {number} */ t, /** @type {number} */ a) => r0(t) * (1 + 0.1 * (vn(t * 5 + Math.cos(a) * 1.3, Math.sin(a) * 1.3, 21) - 0.5));
  out.push(solid(at(tube(9, 10, len, rad, (t) => r0(t) * 0.72, (t) => 0.12 * Math.sin(t * Math.PI)), 0, 0, 0), driftPaint));
  for (let i = 0; i < 3; i++) out.push(limb(0.06, 0.022, 0.4 + i * 0.06, -len / 2 + 0.06, 0.1 + i * 0.02, 0.02 + (i - 1) * 0.05, 1.15 + i * 0.12, (i - 1) * 0.9 + 0.2, driftPaint)); // the root plate, three stubs reaching out and down
  out.push(solid(at(tube(3, 6, 1.1, (t) => 0.05 - t * 0.015, () => 0.034, () => 0.31), 0.4, 0, 0, { yaw: 0.3 }), driftPaint)); // a branch beside it, on the ground
  const s = soup(), up = /** @type {V3} */ ([0, 1, 0]);
  const shell = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ r) => { // a scallop: a ribbed fan of eight ribs, hinge raised, rim scalloped, pink and cream
    const p = (/** @type {number} */ k, /** @type {number} */ rr, /** @type {number} */ yy) => /** @type {V3} */ ([x + Math.cos(yaw + k) * rr, yy, z - Math.sin(yaw + k) * rr]);
    const hinge = /** @type {V3} */ ([x, 0.026, z]);
    for (let i = 0; i < 9; i++) {
      const k0 = -1.25 + (i / 9) * 2.5, k1 = -1.25 + ((i + 1) / 9) * 2.5, e = i % 2 ? 0.93 : 1;
      s.tri(hinge, p(k0, r * (i % 2 ? 1 : 0.93), 0.012), p(k1, r * e, 0.012), rgb(0xe8b2a2), i % 2 ? rgb(0xf4e8d0) : rgb(0xe3a094), i % 2 ? rgb(0xe3a094) : rgb(0xf4e8d0), up);
    }
  };
  shell(-0.9, 0.55, 0.4, 0.065); shell(0.35, 0.72, 2.6, 0.055);
  const w = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw) => { // a whelk, lying on its side with a brown band
    const g = new THREE.ConeGeometry(0.03, 0.1, 6, 1, true);
    out.push(solid(at(g, 0, 0, 0, { roll: Math.PI / 2, yaw }).translate(x, 0.026, z), (px, py, pz, nx, ny, nz, u, v) => (Math.abs(((u * 6) % 1) - 0.5) < 0.12 ? rgb(0x9a6e48) : rgb(0xeadfc6))));
  };
  w(0.9, 0.62, 0.7);
  const kelp = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw, /** @type {number} */ l) => { // a strap of kelp lying wavy on the damp ground, olive-brown, paler at the frayed tip
    /** @type {V3[][]} */ const rows = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, cx = x + Math.cos(yaw) * l * t - Math.sin(yaw) * Math.sin(t * 5) * 0.09, cz = z - Math.sin(yaw) * l * t - Math.cos(yaw) * Math.sin(t * 5) * 0.09, hw = 0.05 * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.1 + 0.1)));
      const sx = -Math.sin(yaw), sz = -Math.cos(yaw);
      rows.push([[cx - sx * hw, 0.014 + 0.008 * Math.sin(t * 16), cz - sz * hw], [cx + sx * hw, 0.014 + 0.008 * Math.cos(t * 16), cz + sz * hw]]);
    }
    for (let i = 0; i < 8; i++) {
      const c0 = mix(rgb(0x5f4f25), rgb(0x9a8440), i / 8), c1 = mix(rgb(0x5f4f25), rgb(0x9a8440), (i + 1) / 8);
      s.quad(rows[i][0], rows[i][1], rows[i + 1][1], rows[i + 1][0], c0, c0, c1, c1, up);
    }
  };
  kelp(-1.2, 0.95, 0.3, 0.95); kelp(0.55, 1.1, -0.5, 0.6);
  out.push(s.done());
}

// ---- 2. the boulder ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The rock's lumpiness at a direction (the dome and the barnacles on it use the same number, so the barnacles sit on the surface). */
const bump = (/** @type {number} */ dx, /** @type {number} */ dz) => 1 + 0.3 * (vn(dx * 2.2 + 5, dz * 2.2 + 5, 7) - 0.5);
function dome(/** @type {number} */ R, /** @type {number} */ sy, /** @type {number} */ sides, /** @type {number} */ rings, /** @type {number} */ seed) {
  const g = new THREE.SphereGeometry(1, sides, rings, 0, TAU, 0, Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const dx = p.getX(i), dy = p.getY(i), dz = p.getZ(i), k = 1 + 0.3 * (vn(dx * 2.2 + seed, dz * 2.2 + seed, 7) - 0.5);
    p.setXYZ(i, dx * R * k, dy * R * sy * k, dz * R * 0.82 * k);
  }
  g.computeVertexNormals();
  return g;
}
function drawBoulder(/** @type {THREE.BufferGeometry[]} */ out) {
  const R = 0.62, sy = 0.5, sunk = 0.05;
  /** @type {Paint} */ const rock = (x, y, z, nx, ny, nz) => {
    const h = y - sunk, lich = vn(x * 9, z * 9, 4);
    let c = mix(rgb(0x464a50), rgb(0x7c7d7c), (ny - 0.45) * 1.4 + (vn(x * 5, z * 5, 6) - 0.5) * 0.6);
    if (ny > 0.35 && lich > 0.72) c = mix(c, rgb(0xc9a23a), Math.min(0.75, (lich - 0.72) * 6)); // orange lichen on the crown (a gull rock's own)
    if (ny > 0.5 && lich < 0.3) c = mix(c, rgb(0xa5b48c), (0.3 - lich) * 4); // grey-green crust
    const band = vn(x * 14, z * 14, 8);
    if (h < 0.1) c = mix(c, rgb(0xd0cab8), (0.1 - h) * 8 * (band > 0.42 ? 0.45 : 0.15)); // the barnacle band
    if (h < 0.035) c = mix(c, rgb(0x5d7a38), 0.65); // green algae at the foot
    return c;
  };
  out.push(solid(at(dome(R, sy, 14, 5, 5), 0, -sunk, 0), rock));
  for (let i = 0; i < 18; i++) { // barnacle discs on the pale band
    const a = hash01(i, 3, 41) * TAU, e = 0.12 + hash01(i, 5, 42) * 0.38, dx = Math.cos(e) * Math.cos(a), dz = Math.cos(e) * Math.sin(a), k = bump(dx, dz);
    const g = new THREE.ConeGeometry(0.03, 0.014, 6, 1, true);
    out.push(solid(at(g, dx * R * k * 0.98, Math.sin(e) * R * sy * k - sunk - 0.012, dz * R * 0.82 * k * 0.98, { yaw: i }), (x, y, z, nx, ny) => mix(rgb(0xb9b3a0), rgb(0xe6e1d0), ny * 0.7 + hash01(i, 9, 43) * 0.2)));
  }
  const cobble = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ s, /** @type {number} */ hex) => out.push(solid(at(dome(r, 0.55, 8, 3, s), x, -0.012, z), (px, py, pz, nx, ny) => mix(rgb(hex, 0.8), rgb(hex, 1.15), ny)));
  cobble(0.85, 0.35, 0.15, 2, 0x8a8478); cobble(-0.78, 0.5, 0.11, 4, 0x6c6a66);
  const s = soup(), cen = /** @type {V3} */ ([0.28, 0.02, 0.98]), st = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + 0.4, r = i % 2 ? 0.035 : 0.1; st.push(/** @type {V3} */ ([cen[0] + Math.cos(a) * r, i % 2 ? 0.014 : 0.01, cen[2] + Math.sin(a) * r])); } // a starfish, five arms
  for (let i = 0; i < 10; i++) s.tri(cen, st[i], st[(i + 1) % 10], rgb(0xf2b070), i % 2 ? rgb(0xe9753a) : rgb(0xd9532c), i % 2 ? rgb(0xd9532c) : rgb(0xe9753a), [0, 1, 0]);
  out.push(s.done());
}

// ---- 3. the gull's nest ----------------------------------------------------------------------------------------------------------------------------------------------------------------
function drawNest(/** @type {THREE.BufferGeometry[]} */ out) {
  const ring = new THREE.TorusGeometry(0.17, 0.05, 5, 14);
  ring.rotateX(Math.PI / 2);
  out.push(solid(at(ring, 0, 0.045, 0, { sy: 0.8 }), (x, y, z, nx, ny) => mix(mix(rgb(0xb59a58), rgb(0xe0cf94), vn(x * 40, z * 40, 3)), rgb(0x7d6a3a), Math.max(0, -ny) * 0.6 + (y < 0.03 ? 0.3 : 0))));
  const s = soup(), up = /** @type {V3} */ ([0, 1, 0]);
  const floor = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; floor.push(/** @type {V3} */ ([Math.cos(a) * 0.15, 0.035, Math.sin(a) * 0.15])); }
  for (let i = 0; i < 10; i++) s.tri([0, 0.026, 0], floor[i], floor[(i + 1) % 10], rgb(0x6f5d33), rgb(0x8c7544), rgb(0x8c7544), up); // the dished floor, lined with darker grass
  for (let i = 0; i < 14; i++) { // dry grass stems sticking out of the rim and lying across it
    const a = (i / 14) * TAU + hash01(i, 1, 51) * 0.3, l = 0.1 + hash01(i, 2, 52) * 0.12, r0 = 0.18, hw = 0.007, y = 0.075 + hash01(i, 3, 53) * 0.03, lift = 0.02 + hash01(i, 4, 54) * 0.03;
    const ca = Math.cos(a), sa = Math.sin(a), c = mix(rgb(0xcfb878), rgb(0xe8d9a2), hash01(i, 5, 55));
    s.quad([ca * r0 - sa * hw, y, sa * r0 + ca * hw], [ca * r0 + sa * hw, y, sa * r0 - ca * hw], [ca * (r0 + l) + sa * hw, y + lift, sa * (r0 + l) - ca * hw], [ca * (r0 + l) - sa * hw, y + lift, sa * (r0 + l) + ca * hw], c, c, dim(c, 0.82), dim(c, 0.82), up);
  }
  const fea = [[0.34, 0.01, -0.24], [0.42, 0.012, -0.06], [0.52, 0.01, -0.22], [0.42, 0.012, -0.42]].map((p) => /** @type {V3} */ (p)); // a white feather lying beside it, grey at the tip
  s.tri(fea[0], fea[1], fea[3], rgb(0xf6f3ec), rgb(0xf6f3ec), rgb(0xf6f3ec), up); s.tri(fea[1], fea[2], fea[3], rgb(0xf6f3ec), rgb(0x8f959b), rgb(0xf6f3ec), up);
  out.push(s.done());
  for (let i = 0; i < 3; i++) { // three eggs, lying in the floor; olive-buff with brown blotches
    const a = (i / 3) * TAU + 0.5, e = new THREE.SphereGeometry(1, 8, 5);
    out.push(solid(at(e, Math.cos(a) * 0.055, 0.058, Math.sin(a) * 0.055, { sx: 0.047, sy: 0.034, sz: 0.034, yaw: a * 2 + i, roll: 0.12 }), (x, y, z, nx, ny, nz) => (hash01(Math.round(x * 400), Math.round(z * 400), 61 + i) > 0.74 ? rgb(0x4d3d2a) : mix(rgb(0xb9aa7c), rgb(0xcdbf94), ny))));
  }
}

// ---- 4. the dead trunk with bracket fungi -----------------------------------------------------------------------------------------------------------------------------------------------
const barkPaint = /** @type {Paint} */ ((x, y, z, nx, ny, nz, u, v) => {
  const ridge = 0.5 + 0.5 * Math.sin(v * TAU * 14 + vn(u * 4, v * 3, 9) * 3);
  let c = mix(rgb(0x4a3a2b), rgb(0x6d5842), ridge);
  const m = vn(u * 5, v * 6, 11) * 0.65 + ny * 0.55 - nz * 0.18; // moss, painted into the bark: the top and the shaded north face
  if (m > 0.6) c = mix(c, mix(rgb(0x4f7036), rgb(0x7da040), vn(u * 14, v * 12, 12)), (m - 0.6) * 6);
  const l = vn(u * 12, v * 10, 13);
  if (l > 0.78 && m < 0.7) c = mix(c, rgb(0xb89a38), Math.min(0.6, (l - 0.78) * 7)); // yellow-ochre lichen
  if (u > 0.955 || u < 0.02) c = mix(c, rgb(0xbfae8d), 0.75); // the broken end and the cut end
  return dim(c, ny < -0.2 ? 0.7 : 1);
});
function bracket(/** @type {import('./windislerock.js').Soup} */ s, /** @type {number} */ ax, /** @type {number} */ ay, /** @type {number} */ az, /** @type {number} */ R, /** @type {number} */ yaw) {
  const F = [0, 0.45, 0.8, 1], top = [0.045, 0.036, 0.022, 0.012], cols = [rgb(0x5d3d22), rgb(0xa0602a), rgb(0xcf9c58), rgb(0xeedfb8)], N = 6;
  const c = Math.cos(yaw), sn = Math.sin(yaw);
  const pt = (/** @type {number} */ f, /** @type {number} */ k, /** @type {number} */ yy) => { const b = (k / N) * Math.PI, lx = Math.cos(b) * R * f, lz = Math.sin(b) * R * f * 0.9; return /** @type {V3} */ ([ax + lx * c + lz * sn, ay + yy, az - lx * sn + lz * c]); };
  const out = /** @type {V3} */ ([sn, 0.2, c]), up = /** @type {V3} */ ([0, 1, 0]);
  for (let k = 0; k < N; k++) {
    s.tri(pt(0, 0, top[0]), pt(F[1], k, top[1]), pt(F[1], k + 1, top[1]), cols[0], cols[1], cols[1], up);
    for (let r = 1; r < 3; r++) s.quad(pt(F[r], k, top[r]), pt(F[r + 1], k, top[r + 1]), pt(F[r + 1], k + 1, top[r + 1]), pt(F[r], k + 1, top[r]), cols[r], cols[r + 1], cols[r + 1], cols[r], up);
    s.quad(pt(1, k, top[3]), pt(1, k, -0.012), pt(1, k + 1, -0.012), pt(1, k + 1, top[3]), cols[3], rgb(0xf0e6c8), rgb(0xf0e6c8), cols[3], out);
    s.tri(pt(0, 0, -0.035), pt(1, k, -0.012), pt(1, k + 1, -0.012), rgb(0xe2d2a4), rgb(0xf0e6c8), rgb(0xf0e6c8), [0, -1, 0]);
  }
}
function drawBrackets(/** @type {THREE.BufferGeometry[]} */ out) {
  const len = 3, r0 = (/** @type {number} */ t) => 0.2 - 0.03 * t + 0.04 * Math.max(0, 1 - t / 0.1);
  const rad = (/** @type {number} */ t, /** @type {number} */ a) => r0(t) * (1 + 0.08 * (vn(t * 6 + Math.cos(a) * 1.4, Math.sin(a) * 1.4, 22) - 0.5)) * (t > 0.93 ? 0.55 + 0.45 * vn(a * 2, 3, 23) : 1); // the far end snapped off, ragged
  out.push(solid(tube(10, 10, len, rad, (t) => r0(t) * 0.74, (t) => 0.1 * Math.sin(t * Math.PI)), barkPaint));
  for (let i = 0; i < 3; i++) out.push(limb(0.04, 0.012, 0.32, -len / 2 + 0.05, 0.1 + i * 0.02, (i - 1) * 0.07, 1.2 + i * 0.1, (i - 1) * 0.8 + 3.3, barkPaint)); // the root plate
  out.push(limb(0.05, 0.02, 0.16, 0.1, 0.26, -0.08, -0.35, 0.4, barkPaint, 6)); // a snag, a broken branch stub standing from the top
  const s = soup(), z = (/** @type {number} */ x) => 0.1 * Math.sin((x / len + 0.5) * Math.PI) + 0.196; // the log's path-side surface at x, at about 0.06 above its axis
  bracket(s, -0.35, 0.13, z(-0.35), 0.16, 0.2); bracket(s, -0.2, 0.21, z(-0.2) - 0.005, 0.13, -0.1); bracket(s, -0.5, 0.26, z(-0.5) - 0.012, 0.1, 0.3);
  bracket(s, 0.6, 0.12, z(0.6) - 0.002, 0.13, -0.25); bracket(s, 0.62, 0.2, z(0.62) - 0.008, 0.1, 0.2);
  out.push(s.done());
}

const DRAW = /** @type {Record<string, (out: THREE.BufferGeometry[]) => void>} */ ({ driftwood: drawDriftwood, boulder: drawBoulder, nest: drawNest, brackets: drawBrackets });

/** The merged geometry of the corners a level keeps ('low': the arrival pair), each placed on the ground at its spot. */
export function cornersGeometry(/** @type {'high' | 'low'} */ level = 'high') {
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  for (const c of CORNERS) {
    if (level === 'low' && !LOW_IDS.includes(c.id)) continue;
    /** @type {THREE.BufferGeometry[]} */ const mine = [];
    DRAW[c.id](mine);
    for (const g of mine) parts.push(at(g, 0, 0, 0, { yaw: c.yaw }).translate(c.x, P.WINDISLE_GROUND.y(c.x, c.z), c.z));
  }
  const g = mergeGeometries(parts) ?? new THREE.BufferGeometry();
  for (const p of parts) p.dispose();
  return g;
}

/**
 * Adds the corners (one mesh) and the kit's grass tufts (one draw) to a life object. Nothing at LITE.
 * @param {{ group?: THREE.Object3D, update?: Function, dispose(): void }} life
 * @param {{ tier?: Parameters<typeof rockBarkLevel>[0], reducedMotion?: boolean } | undefined} ctx
 */
export function addCorners(life, ctx) {
  const level = cornersLevel(ctx?.tier), scene = life?.group?.parent;
  if (level === 'lite' || !scene) return life;
  const still = !!ctx?.reducedMotion;
  const geo = cornersGeometry(level), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.93 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'windisle:corners';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const grass = makeGrassClump({ placements: CORNER_TUFTS.map((t) => ({ x: t.x, z: t.z, y: P.WINDISLE_GROUND.y(t.x, t.z) })), blade: 0x8fb36a, dry: 0.3, seed: 17, tier: level, reducedMotion: still });
  grass.object.name = 'windisle:cornergrass';
  scene.add(mesh, grass.object);
  let clock = 0, done = false;
  return {
    ...life, corners: mesh, cornerGrass: grass,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {unknown[]} */ ...rest) {
      life.update?.(dt, t, cat, ...rest);
      if (!still) clock += Math.min(dt, 0.1);
      grass.update(clock, cat ?? undefined);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      scene.remove(mesh, grass.object);
      grass.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}
