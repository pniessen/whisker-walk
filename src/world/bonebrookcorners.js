// =============================================================================
// BONEBROOK VALLEY, beauty pass: NATURE CORNERS. Three small scenes close beside the paths, each one big thing a child can name, with middle things and a few tiny ones (what really lies together in a warm,
// dry river valley of pale stone and ferns): (1) a fallen conifer log by the lakeside trail, grey bark with moss painted into its top, a broken end, bracket fungi on the path side, ferns at both ends and a few
// cones in the moss; (2) a pale boulder with moss on its shoulders and, in front of it, a flat slab with an ammonite lying in it (the valley's own fossils, the long-necks' neighbours in the rock); (3) a mossy
// stump with brackets and ferns on the west path. All built from a seeded recipe (no random number, no clock), in ONE merged painted mesh (vertex colours: the moss is colour, not lumps) and the shared kit's
// ferns (one instanced draw): two draw calls, no collider, no light. Under reduced motion nothing here moves (the ferns hold the kit's still frame); LOW draws about half (the log and the fossil corner, coarser,
// no tiny finds; the kit halves its ferns); LITE draws none. Part of the lazy stage (bonebrooklife.js creates it); nothing here runs at start-up. Positions are pure data (kept off the paths and every collider:
// test/bonebrook.contract.test.js). Local frame of a corner: +x toward the path, +z along the thing, y up.
// =============================================================================

import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { makeFern } from './natureplant.js';
import { tierName } from './natureplantbase.js';

/** Where each corner stands (x, z), which way its "toward the path" side faces (yaw: local +x is world (cos yaw, -sin yaw)), and its own size. */
export const CORNERS = Object.freeze([
  Object.freeze({ id: 'log', x: -3.1, z: 17.6, yaw: -0.2, len: 3.6, r: 0.34 }),
  Object.freeze({ id: 'fossil', x: 4.4, z: 17.4, yaw: Math.PI, len: 1, r: 0.7 }),
  Object.freeze({ id: 'stump', x: -11.4, z: 2.3, yaw: Math.PI / 2, len: 0.85, r: 0.38 }),
]);
/** The widest a corner reaches from its middle (metres): the tests keep this much clear of paths and colliders. */
export const CORNER_REACH = 2.3;

const FERN_GREENS = [0x5aa84e, 0x69b552, 0x76bd58, 0x5fae55];
const SEED = 53;

// ---- the recipe ------------------------------------------------------------------------------------------------------------------------
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A smooth, repeatable noise of a point (0 to 1). */
const wob = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => 0.5 + 0.5 * (Math.sin(x * 3.1 + y * 2.3 + 1) * 0.5 + Math.sin(z * 4.7 - x * 1.7 + 2) * 0.3 + Math.sin(y * 5.3 + z * 2.9 + 4) * 0.2);
const _a = new THREE.Color(), _b = new THREE.Color();
const mix = (/** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ k) => _a.setHex(from).lerp(_b.setHex(to), k);

/** Welds a swept shape (rings of `radial` points, a centre for each end) into one smooth indexed geometry. `at(i, j)` is ring i's point j (j = -1: the end's centre). */
function sweep(/** @type {number} */ rings, /** @type {number} */ radial, /** @type {(i: number, j: number) => number[]} */ at) {
  const pos = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  for (let i = 0; i < rings; i++) for (let j = 0; j < radial; j++) pos.push(...at(i, j));
  const c0 = pos.length / 3;
  pos.push(...at(0, -1), ...at(rings - 1, -1));
  const c1 = c0 + 1, last = (rings - 1) * radial;
  for (let i = 0; i < rings - 1; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * radial + j, b = i * radial + ((j + 1) % radial), c = (i + 1) * radial + j, d = (i + 1) * radial + ((j + 1) % radial);
      idx.push(a, b, c, b, d, c);
    }
  }
  for (let j = 0; j < radial; j++) idx.push(c1, last + j, last + ((j + 1) % radial), c0, (j + 1) % radial, j);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Paints each vertex from its place and normal, then turns the geometry into the kit's flat list (position, normal, uv, colour), shaded smooth. */
function colour(/** @type {THREE.BufferGeometry} */ g, /** @type {(p: THREE.Vector3, n: THREE.Vector3) => THREE.Color} */ fn) {
  const p = g.attributes.position, n = g.attributes.normal, col = new Float32Array(p.count * 3), v = new THREE.Vector3(), w = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const c = fn(v.fromBufferAttribute(p, i), w.fromBufferAttribute(n, i));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const out = g.toNonIndexed();
  g.dispose();
  out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2));
  return out;
}

/** Puts a local-frame geometry in the world: turn, then move. */
function stand(/** @type {THREE.BufferGeometry} */ g, /** @type {{ x: number, z: number, yaw: number }} */ c) {
  g.rotateY(c.yaw);
  g.translate(c.x, 0, c.z);
  return g;
}

const BARK = 0xa5937b, BARK_DARK = 0x726250, WOOD_END = 0xcdb083, WOOD_HEART = 0x7d5f3e, MOSS = 0x547a35, MOSS_LIGHT = 0x6c923f, STONE = 0xd2bc94, STONE_DARK = 0xb59d74, SLAB = 0xc8b284;

/** How mossy a surface point is: up-facing and damp, in soft patches (0 to 1). */
const mossy = (/** @type {THREE.Vector3} */ p, /** @type {THREE.Vector3} */ n, /** @type {number} */ bias = 0) => smooth(0.3, 0.62, n.y + bias + 0.55 * (wob(p.x * 1.3, p.y * 1.3, p.z * 1.3) - 0.5));
const foot = (/** @type {THREE.Color} */ c, /** @type {number} */ y) => c.multiplyScalar(0.82 + 0.18 * smooth(0, 0.25, y)); // a little shade right at the ground, the same in every channel

// ---- (1) the log -------------------------------------------------------------------------------------------------------------------------
/** The fallen conifer: grey ridged bark, a taper, one cut end (pale rings) and one broken end (splinters), moss painted on its top and in the dips. */
function logGeometry(/** @type {typeof CORNERS[number]} */ c, /** @type {boolean} */ hi) {
  const ts = hi ? [0, 0.02, 0.18, 0.36, 0.54, 0.72, 0.88, 0.98, 1] : [0, 0.03, 0.35, 0.7, 0.97, 1], radial = hi ? 14 : 8, h0 = c.r * 0.74;
  const g = sweep(ts.length, radial, (i, j) => {
    const t = ts[i], th = (Math.PI * 2 * j) / radial, r = c.r * (1.08 - 0.22 * t) * (1 + 0.085 * Math.sin(7 * th + t * 5) + 0.05 * Math.sin(11 * th - t * 9 + 2));
    const ends = i === 0 || i === ts.length - 1 ? 0.88 : 1, z = (t - 0.5) * c.len + (i === ts.length - 1 ? hash01(j, 7, SEED) * 0.2 * (j % 2 ? 1 : 0.4) : 0);
    if (j < 0) return [0, h0 + 0.02, (t - 0.5) * c.len + (i === ts.length - 1 ? 0.06 : 0)];
    return [r * ends * Math.cos(th), h0 + r * ends * 0.92 * Math.sin(th), z];
  });
  return colour(g, (p, n) => {
    const t = p.z / c.len + 0.5, endK = smooth(0.97, 0.995, Math.abs(t - 0.5) * 2 + 0.0), tip = t > 0.5 ? 1 : 0;
    const ridge = smooth(0.3, 0.7, 0.5 + 0.5 * Math.sin(Math.atan2(p.y - h0, p.x) * 7 + t * 5)); // (the bark's ridges run along the log; the moss settles in the furrows)
    const m = mossy(p, n, 0.06) * (1 - endK) * (0.4 + 0.6 * (1 - ridge)) * smooth(0.3, 0.46, wob(p.x * 3.1 + 2, p.y * 3.1, p.z * 2.3));
    mix(BARK_DARK, BARK, 0.1 + 0.75 * ridge + 0.15 * wob(p.x, p.y, p.z)).lerp(_b.setHex(n.y > 0.6 ? MOSS_LIGHT : MOSS), m);
    const r = Math.hypot(p.x, p.y - h0), heart = smooth(0.5, 0.0, r / (c.r * 1.0));
    if (endK > 0) _a.lerp(_b.setHex(WOOD_END).lerp(_a.setHex(WOOD_HEART), heart * 0.8), endK * (tip ? 0.7 : 1));
    return foot(_a, p.y);
  });
}

/** A bracket fungus: a flat half-dome on a stalkless base, banded from a brown middle to a cream rim, standing out from a surface (local: dome up the +y axis). */
function bracket(/** @type {number} */ r, /** @type {number} */ seed, /** @type {number} */ rows) {
  const g = new THREE.SphereGeometry(1, 8, rows, 0, Math.PI * 2, 0, Math.PI / 2);
  g.deleteAttribute('uv');
  g.scale(r, r * 0.5, r * 0.8);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 + 0.1 * Math.sin(p.getX(i) * 20 + seed))); // (a slightly wavy rim)
  const under = new THREE.CircleGeometry(1, 8);
  under.rotateX(Math.PI / 2);
  under.scale(r, 1, r * 0.8);
  under.deleteAttribute('uv');
  const n = under.attributes.position.count, cols = new Float32Array(n * 3);
  _a.setHex(0xe6d6a8);
  for (let i = 0; i < n; i++) { cols[i * 3] = _a.r; cols[i * 3 + 1] = _a.g; cols[i * 3 + 2] = _a.b; }
  const top = g.toNonIndexed();
  g.dispose();
  const tp = top.attributes.position, tc = new Float32Array(tp.count * 3);
  for (let i = 0; i < tp.count; i++) {
    const rim = Math.min(1, Math.hypot(tp.getX(i) / r, tp.getZ(i) / (r * 0.8))), band = 0.5 + 0.5 * Math.sin(rim * 9 + seed);
    mix(0x8a4f26, 0xe9d09a, smooth(0.1, 1, rim) * 0.85 + 0.12 * band);
    tc[i * 3] = _a.r; tc[i * 3 + 1] = _a.g; tc[i * 3 + 2] = _a.b;
  }
  top.setAttribute('color', new THREE.BufferAttribute(tc, 3));
  top.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(tp.count * 2), 2));
  under.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  under.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return [top, under.toNonIndexed()];
}

/** A shelf of brackets set into a round trunk at height y, facing the angle `a` (radians up from +x), radius `r` of the trunk there. Returns geometries in the corner's local frame (axis along z). */
function shelf(/** @type {number} */ z, /** @type {number} */ h0, /** @type {number} */ trunkR, /** @type {number} */ a, /** @type {number} */ size, /** @type {number} */ seed, /** @type {number} */ rows) {
  return bracket(size, seed, rows).map((g) => {
    g.translate(0, -0.012, 0);
    g.rotateZ(a - Math.PI / 2);
    g.translate(Math.cos(a) * trunkR, h0 + Math.sin(a) * trunkR * 0.92, z);
    return g;
  });
}

/** A tiny cone (an araucaria cone): a brown scaly egg. */
function cone(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ seed) {
  const g = new THREE.SphereGeometry(1, 7, 4);
  g.deleteAttribute('uv');
  g.scale(s * 0.7, s * 0.85, s * 0.7);
  g.rotateZ(Math.PI / 2 + (hash01(x, z, seed) - 0.5) * 1.4);
  g.rotateY(hash01(z, x, seed) * 6.28);
  g.translate(x, y, z);
  return colour(g, (p) => mix(0x5b3d22, 0x8c6638, 0.5 + 0.5 * Math.sin(p.y * 90 + p.x * 40)).clone());
}

/** A small pebble of the valley's pale stone. */
function pebble(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ seed) {
  const g = new THREE.IcosahedronGeometry(s, 0);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const w = mergeVertices(g);
  const p = w.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 0.85 + 0.3 * hash01(Math.round(p.getX(i) * 99), Math.round(p.getZ(i) * 99), seed); p.setXYZ(i, p.getX(i) * k * 1.2, p.getY(i) * k * 0.6, p.getZ(i) * k); }
  w.translate(x, s * 0.25, z);
  w.computeVertexNormals();
  return colour(w, () => mix(STONE_DARK, STONE, hash01(x, z, seed)).clone());
}

// ---- (2) the boulder and the fossil slab -----------------------------------------------------------------------------------------------------
function boulderGeometry(/** @type {typeof CORNERS[number]} */ c, /** @type {boolean} */ hi) {
  const raw = new THREE.IcosahedronGeometry(c.r, hi ? 2 : 1);
  raw.deleteAttribute('uv'); raw.deleteAttribute('normal');
  const g = mergeVertices(raw);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.86 + 0.34 * wob(x * 2.2, y * 2.2, z * 2.2) + 0.07 * Math.sin(y * 17);
    p.setXYZ(i, x * k * 1.35, Math.max(-0.4, y * k * 0.82), z * k * 1.05);
  }
  g.translate(-0.15, c.r * 0.53, 0);
  g.computeVertexNormals();
  return colour(g, (q, n) => {
    const m = mossy(q, n, -0.05) * smooth(0.3, 0.7, q.y);
    mix(STONE_DARK, STONE, 0.5 + 0.5 * Math.sin(q.y * 21 + wob(q.x, q.y, q.z) * 3)).lerp(_b.setHex(n.y > 0.7 ? MOSS_LIGHT : MOSS), m * 0.95);
    return foot(_a, q.y);
  });
}

/** A low flat slab of stone, its top level with the ground's lumps, with an ammonite lying in it. */
function slabGeometry(/** @type {number} */ r, /** @type {boolean} */ hi) {
  const ts = [0, 0.7, 1], radial = hi ? 10 : 8, hgt = 0.2;
  const g = sweep(ts.length, radial, (i, j) => {
    const th = (Math.PI * 2 * j) / radial, rr = r * (1.05 - 0.12 * ts[i]) * (1 + 0.1 * Math.sin(3 * th + 1) + 0.05 * Math.sin(7 * th));
    return j < 0 ? [0, 0, ts[i] * hgt] : [rr * Math.cos(th), rr * Math.sin(th), ts[i] * hgt - 0.03];
  });
  g.rotateX(-Math.PI / 2); // the sweep's z is the slab's height: stand it up
  return colour(g, (p, n) => foot(mix(0x8f7b58, SLAB, 0.2 + 0.4 * wob(p.x * 2, p.y, p.z * 2) + 0.1 * n.y).lerp(_b.setHex(MOSS), mossy(p, n, -0.2) * 0.5 * smooth(0.15, 0.4, Math.abs(p.z))), p.y));
}

/** An ammonite: a flat coiled shell, whorls that widen out from the middle, ribbed, half sunk in the slab's top at (0, y, 0). */
function ammoniteGeometry(/** @type {number} */ big, /** @type {number} */ y, /** @type {boolean} */ hi) {
  const rings = hi ? 22 : 14, turns = 2.7, a0 = 0.05, grow = Math.log(big / a0) / (turns * Math.PI * 2);
  const g = sweep(rings, 5, (i, j) => {
    const t = i / (rings - 1), th = t * turns * Math.PI * 2, R = a0 * Math.exp(grow * th), rho = R * 0.38 * (0.4 + 0.6 * Math.min(1, t * 3));
    const cx = R * Math.cos(th), cz = -R * Math.sin(th), dx = grow * R * Math.cos(th) - R * Math.sin(th), dz = -grow * R * Math.sin(th) - R * Math.cos(th);
    const L = Math.hypot(dx, dz) || 1, tx = dx / L, tz = dz / L, nx = -tz, nz = tx, a = (Math.PI * 2 * Math.max(0, j)) / 5; // (ring plane: across the whorl, and up)
    if (j < 0) return [cx, y, cz];
    return [cx + nx * rho * Math.cos(a), y + rho * 0.7 * Math.sin(a), cz + nz * rho * Math.cos(a)];
  });
  const ix = g.index;
  if (ix) for (let i = 0; i < ix.count; i += 3) { const b = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, b); } // (this coil winds the other way round: turn the faces out)
  g.computeVertexNormals();
  const gg = g.toNonIndexed();
  g.dispose();
  const p = gg.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const t = Math.min(1, Math.hypot(p.getX(i), p.getZ(i)) / big), ang = Math.atan2(p.getZ(i), p.getX(i)), rib = 0.5 + 0.5 * Math.sin((ang + t * 14) * 11);
    mix(0x5a4429, 0xe4d8b0, 0.1 + 0.7 * rib * (0.4 + 0.6 * smooth(0, 0.35, p.getY(i) - y + 0.03)) + 0.15 * t);
    col[i * 3] = _a.r; col[i * 3 + 1] = _a.g; col[i * 3 + 2] = _a.b;
  }
  gg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  gg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
  gg.computeVertexNormals();
  return gg;
}

// ---- (3) the stump -----------------------------------------------------------------------------------------------------------------------
function stumpGeometry(/** @type {typeof CORNERS[number]} */ c) {
  const ts = [0, 0.1, 0.3, 0.55, 0.8, 0.95, 1], radial = 12;
  const g = sweep(ts.length, radial, (i, j) => {
    const t = ts[i], th = (Math.PI * 2 * Math.max(0, j)) / radial, flare = 1 + 0.4 * Math.exp(-t * 7) * (0.6 + 0.4 * Math.sin(3 * th + 1)), r = c.r * flare * (1 - 0.12 * t) * (1 + 0.06 * Math.sin(5 * th + t * 7));
    const jag = i >= ts.length - 2 ? (hash01(j, 11, SEED) - 0.35) * 0.3 * (i === ts.length - 1 ? 1 : 0.6) : 0, hgt = t * c.len + jag;
    if (j < 0) return [0, i === 0 ? -0.05 : c.len * 0.93, 0];
    return [r * Math.cos(th), hgt, -r * Math.sin(th)];
  });
  return colour(g, (p, n) => {
    const top = smooth(c.len * 0.82, c.len * 0.96, p.y), r = Math.hypot(p.x, p.z) / c.r;
    const m = mossy(p, n, 0.38) * (1 - top * 0.8) * smooth(0.3, 0.5, wob(p.x * 3, p.y * 2, p.z * 3));
    mix(BARK_DARK, BARK, 0.4 + 0.4 * wob(p.x * 2, p.y, p.z * 2)).lerp(_b.setHex(MOSS), m);
    if (top > 0) _a.lerp(_b.setHex(WOOD_END).lerp(_a.setHex(WOOD_HEART), smooth(0.9, 0.0, r) * 0.8), top * 0.85 * (1 - m * 0.6));
    return foot(_a, p.y);
  });
}

// ---- the whole --------------------------------------------------------------------------------------------------------------------------

/** World point of a corner-local (x, z). */
export function cornerPoint(/** @type {typeof CORNERS[number]} */ c, /** @type {number} */ lx, /** @type {number} */ lz) {
  return { x: c.x + lx * Math.cos(c.yaw) + lz * Math.sin(c.yaw), z: c.z - lx * Math.sin(c.yaw) + lz * Math.cos(c.yaw) };
}

/** The ferns' places, in the world: [corner, local x, local z, scale]. The kit's own size or smaller, never enlarged. */
const FERNS = /** @type {const} */ ([
  ['log', -0.55, -1.85, 1], ['log', -0.35, 1.9, 0.9], ['fossil', -0.2, 0.95, 1], ['stump', -0.45, 0.6, 0.9], // (four ferns: the budget's 2,500 triangles)
]);
/** Every fern's place on this setting: [x, z, scale]. (The kit thins LOW itself.) */
export const fernSpots = () => FERNS.map(([id, lx, lz, s]) => { const c = /** @type {typeof CORNERS[number]} */ (CORNERS.find((k) => k.id === id)), p = cornerPoint(c, lx, lz); return { x: p.x, z: p.z, scale: s, yaw: hash01(p.x, p.z, SEED) * 6.283 }; });

/** The painted pieces of every corner for one setting ('high' or 'low'), merged into one flat list of geometries. */
export function cornerPieces(/** @type {'high' | 'low'} */ q) {
  const hi = q === 'high', out = /** @type {THREE.BufferGeometry[]} */ ([]);
  const [log, fossil, stump] = CORNERS;
  const add = (/** @type {THREE.BufferGeometry[]} */ gs, /** @type {typeof CORNERS[number]} */ c) => { for (const g of gs) out.push(stand(g, c)); };
  // the log, its brackets on the path side, its cones in the moss
  const h0 = log.r * 0.74, rAt = (/** @type {number} */ z) => log.r * (1.08 - 0.22 * (z / log.len + 0.5));
  add([logGeometry(log, hi)], log);
  const shelves = hi ? [[-0.6, 0.35, 0.2], [-0.45, 0.62, 0.15], [0.7, 0.2, 0.22], [0.78, 0.5, 0.14], [1.2, 0.3, 0.16]] : [[-0.6, 0.35, 0.2], [0.7, 0.2, 0.22]];
  shelves.forEach(([z, a, s], i) => add(shelf(z, h0, rAt(z) * 0.97, a, s, i * 1.7, hi ? 3 : 2), log));
  if (hi) {
    add([cone(0.2, 0.05, -0.2, 0.06, 1), cone(0.12, 0.28, 0.5, 0.055, 2), cone(0.55, 0.04, -0.6, 0.06, 3), pebble(0.65, 0.3, 0.07, 4), pebble(0.55, 0.65, 0.05, 5)].map((g) => g), log);
  }
  // the fossil corner
  add([boulderGeometry(fossil, hi)], fossil);
  const slab = stand(slabGeometry(0.62, hi), { x: 0, z: 0, yaw: 0 });
  slab.translate(1.2, 0, 0.1);
  add([slab], fossil);
  const am = ammoniteGeometry(0.33, 0.2, hi);
  am.translate(1.2, 0, 0.1);
  add([am], fossil);
  if (hi) add([pebble(1.9, -0.5, 0.07, 6), pebble(1.75, 0.95, 0.05, 7), pebble(0.6, 1.1, 0.06, 8)], fossil);
  // the stump
  if (hi) {
    add([stumpGeometry(stump)], stump);
    [[-0.15, 0.3, 0.17], [0.2, 0.5, 0.13], [0.05, 0.12, 0.1]].forEach(([z, y, s], i) => { // (on the path side, one above another)
      for (const g of bracket(s, 20 + i, 3)) { g.rotateZ(-Math.PI / 2); g.translate(Math.sqrt(stump.r ** 2 - z * z) * 0.98, y, z); out.push(stand(g, stump)); }
    });
    add([cone(0.1, 0.04, 0.55, 0.055, 9), cone(-0.35, 0.04, -0.5, 0.05, 10)], stump);
  }
  return out;
}

/**
 * The corners: one painted mesh and one instanced fern draw. `tier`/`reducedMotion` as the nature kit takes them.
 * @param {{ scene: THREE.Object3D, tier?: import('./natureplantbase.js').TierLike, reducedMotion?: boolean }} ctx
 */
export function createBonebrookCorners(ctx) {
  const q = tierName(ctx.tier), group = new THREE.Group();
  group.name = 'bonebrook:corners';
  const empty = { object: group, info: () => ({ triangles: 0, drawCalls: 0 }), update() {}, dispose() { ctx.scene.remove(group); } };
  if (q === 'lite') return empty;
  const parts = cornerPieces(q === 'low' ? 'low' : 'high');
  const geo = mergeAll(parts);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'bonebrook:corners:mesh';
  mesh.castShadow = (/** @type {{ shadows?: boolean } | undefined} */ (/** @type {unknown} */ (ctx.tier)))?.shadows !== false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
  const ferns = makeFern({ placements: fernSpots(), colours: FERN_GREENS, seed: SEED, frond: 0x62ac4c, tier: ctx.tier, reducedMotion: ctx.reducedMotion });
  ferns.object.name = 'bonebrook:corners:ferns';
  group.add(mesh, ferns.object);
  ctx.scene.add(group);
  return {
    object: group,
    info: () => ({ triangles: geo.attributes.position.count / 3 + ferns.stats.count * ferns.stats.trianglesEach, drawCalls: 1 + ferns.stats.draws }),
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { ferns.update(t, cat ? { x: cat.x, z: cat.z } : undefined); },
    dispose() { ctx.scene.remove(group); ferns.dispose(); geo.dispose(); mat.dispose(); },
  };
}

function mergeAll(/** @type {THREE.BufferGeometry[]} */ parts) {
  let n = 0;
  for (const g of parts) n += g.attributes.position.count;
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color', 'uv']) {
    const size = parts[0].attributes[name].itemSize, arr = new Float32Array(n * size);
    let o = 0;
    for (const g of parts) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  for (const g of parts) g.dispose();
  return out;
}

/** Rides on the life (as the birds do): moves with its update, goes with its dispose. @template {{ update: (dt: number, t: number, cat: { x: number, z: number } | undefined, ...rest: unknown[]) => void, dispose: () => void, group?: THREE.Object3D }} L @param {L} life @param {{ scene: THREE.Object3D, reducedMotion?: boolean, tier?: import("./natureplantbase.js").TierLike }} ctx */
export function withCorners(life, ctx) {
  const corners = createBonebrookCorners({ ...ctx, scene: life.group ?? ctx.scene }), update = life.update, done = life.dispose;
  let clock = 0;
  life.update = (dt, t, cat, ...rest) => { update(dt, t, cat, ...rest); clock += Math.min(dt, 0.1); corners.update(clock, cat); };
  life.dispose = () => { corners.dispose(); done.call(life); };
  return Object.assign(life, { corners });
}
