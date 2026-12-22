// TULIP POLDER, NATURE CORNERS (beauty pass). Three small natural scenes at the cat's height, close beside the entry track, each one composed group (a big thing, middle things, a few tiny ones):
//   1. a fallen poplar limb on the east verge: bark painted with moss on its top and shady side, oyster-mushroom shelves up its path side, a snail's empty shell on top, three little honey caps at its foot, and a grass clump at each end;
//   2. a run of three molehills on the west lawn, with crumbs of soil round each and grass at the edge;
//   3. a lapwing's scrape (the meadow bird of a polder): a dish of dry grass stems lined with straws, four pear-shaped speckled eggs, tufts of grass round it.
// Nature is true here: poplar and willow stand in the rows, oyster mushrooms grow on dead poplar and willow wood, moles work the damp lawn and lapwings nest on open ground in spring.
// One merged vertex-coloured mesh (smooth round things, the moss painted into the bark by vertex colour, nothing stuck on) plus the kit's own grass clumps (natureplantflora.js): two draws in all, in the life's group.
// Seeded only (hash01), no collider (the limb is under 0.35 m tall: she walks over it as over any fallen branch), no light, no random number. HIGH draws everything; LOW draws about half (a plainer limb, two molehills,
// two eggs...); LITE none. Nothing moves except the kit grass, which holds its still frame under reduced motion.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { makeGrassClump } from './natureplantflora.js';
import { tierName } from './natureplantbase.js';
import { hash01 } from './hashmath.js';
import * as P from './polderplan.js';

const TAU = Math.PI * 2;
/** The zone the corners stand in: the entry track's verges (x 44 to 56, z 15 to 42). */
export const CORNER_ZONE = Object.freeze({ minX: 44, maxX: 56, minZ: 15, maxZ: 42 });
/** Triangles the whole pass adds at most on HIGH (the pass's budget: 2,500). */
export const CORNER_TRIANGLE_CAP = 2500;

const col = (/** @type {number} */ hex) => new THREE.Color(hex);
const mixc = (/** @type {THREE.Color} */ a, /** @type {THREE.Color} */ b, /** @type {number} */ t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));
const clamp01 = (/** @type {number} */ v) => Math.min(1, Math.max(0, v));
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Smooth value noise in 3D, 0 to 1, from hash01 on the lattice. */
function vnoise(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ salt) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz;
  const h = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => hash01(a * 31 + c * 17, b * 13 + c, salt);
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy), sz = fz * fz * (3 - 2 * fz);
  let v = 0;
  for (let dz = 0; dz < 2; dz++) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) v += h(ix + dx, iy + dy, iz + dz) * (dx ? sx : 1 - sx) * (dy ? sy : 1 - sy) * (dz ? sz : 1 - sz);
  return v;
}

/** @typedef {[number, number, number]} V3 */
/** The pieces of one merged mesh: every piece an indexed, vertex-coloured geometry with smooth normals. */
class Bag {
  constructor() {
    /** @type {THREE.BufferGeometry[]} */ this.geos = [];
    this.tris = 0;
  }
  /** @param {number[]} pos @param {THREE.Color[]} cols @param {number[]} idx */
  add(pos, cols, idx) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols.flatMap((c) => [c.r, c.g, c.b]), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    this.geos.push(g);
    this.tris += idx.length / 3;
  }
  build() {
    if (!this.geos.length) return null;
    const g = mergeGeometries(this.geos, false);
    for (const x of this.geos) x.dispose();
    return g;
  }
}

/** Right-handed frame (u, v) round the axis a (u x v = a). @param {THREE.Vector3} a @param {THREE.Vector3} [hint] */
function frame(a, hint = new THREE.Vector3(0, 1, 0)) {
  const u = Math.abs(a.dot(hint)) > 0.95 ? new THREE.Vector3(1, 0, 0) : hint.clone().sub(a.clone().multiplyScalar(a.dot(hint))).normalize();
  return { u, v: a.clone().cross(u).normalize() };
}

/**
 * A surface of revolution: rows of [s, r] along the axis `a` from `o`, `sides` round it; `wob(i, j)` is a radius factor; `paint(info)` gives each vertex's colour. `flip` turns the faces round (a dish seen from above).
 * @param {Bag} bag @param {{ o: THREE.Vector3, a: THREE.Vector3, hint?: THREE.Vector3, prof: number[][], sides: number, wob?: (i: number, j: number) => number, paint: (q: { i: number, j: number, s: number, r: number, dir: THREE.Vector3, p: THREE.Vector3 }) => THREE.Color, flip?: boolean }} o
 */
function revolve(bag, o) {
  const { u, v } = frame(o.a, o.hint), pos = /** @type {number[]} */ ([]), cols = /** @type {THREE.Color[]} */ ([]), idx = /** @type {number[]} */ ([]), n = o.sides;
  o.prof.forEach(([s, r], i) => {
    for (let j = 0; j < n; j++) {
      const ang = (j / n) * TAU, dir = u.clone().multiplyScalar(Math.cos(ang)).addScaledVector(v, Math.sin(ang)), rad = r * (o.wob ? o.wob(i, j) : 1);
      const p = o.o.clone().addScaledVector(o.a, s).addScaledVector(dir, rad);
      pos.push(p.x, p.y, p.z);
      cols.push(o.paint({ i, j, s, r, dir, p }));
    }
  });
  for (let i = 0; i + 1 < o.prof.length; i++) {
    for (let j = 0; j < n; j++) {
      const j2 = (j + 1) % n, a = i * n + j, b = i * n + j2, c = (i + 1) * n + j, d = (i + 1) * n + j2;
      if (o.flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
  }
  bag.add(pos, cols, idx);
}

/** A flat disc cap (fan from the centre, one ring between) facing `out`: the sawn end of wood, with its rings. @param {Bag} bag @param {THREE.Vector3} c @param {THREE.Vector3} out @param {number} r @param {number} sides @param {(t: number, j: number) => THREE.Color} paint */
function disc(bag, c, out, r, sides, paint) {
  const { u, v } = frame(out), pos = /** @type {number[]} */ ([c.x, c.y, c.z]), cols = [paint(0, 0)], idx = /** @type {number[]} */ ([]);
  for (const t of [0.5, 1]) {
    for (let j = 0; j < sides; j++) {
      const ang = (j / sides) * TAU, p = c.clone().addScaledVector(u, Math.cos(ang) * r * t).addScaledVector(v, Math.sin(ang) * r * t);
      pos.push(p.x, p.y, p.z); cols.push(paint(t, j));
    }
  }
  for (let j = 0; j < sides; j++) {
    const j2 = (j + 1) % sides, a = 1 + j, b = 1 + j2, c2 = 1 + sides + j, d = 1 + sides + j2;
    idx.push(0, a, b, a, c2, b, b, c2, d);
  }
  bag.add(pos, cols, idx);
}

// ---- the colours -----------------------------------------------------------------------------------------------------------------------
const BARK = [col(0x74685a), col(0x62564a), col(0x84766a)], BARK_DARK = col(0x42372e), MOSS_A = col(0x5c8a34), MOSS_B = col(0x86ad4c), LICHEN = col(0xb7b48a);
const WOOD_PALE = col(0xc9b48e), WOOD_RING = col(0xb08d5e);
const SOIL = [col(0x5b4731), col(0x735a3d), col(0x8a7048)], LAWN = col(0x93b36c);
const STRAW = [col(0xd2bb7c), col(0xb69a5a), col(0xe0cf94)];

// ---- 1. the fallen limb ------------------------------------------------------------------------------------------------------------------
/** The corners' places: one record each, fixed and seeded (the same every time). Each spot is 1.5 m or more off the track's edge and clear of the trees' colliders. */
export const CORNERS = Object.freeze({
  limb: Object.freeze({ x: 53.7, z: 38.9, yaw: 0.9, length: 2.4, radius: 0.135 }),
  moles: Object.freeze([{ x: 47.3, z: 41.0, r: 0.4, h: 0.2 }, { x: 46.4, z: 39.5, r: 0.3, h: 0.16 }, { x: 47.0, z: 38.0, r: 0.35, h: 0.18 }].map((m) => Object.freeze(m))),
  nest: Object.freeze({ x: 47.3, z: 31.0, r: 0.22 }),
});

/** Where the kit's grass clumps stand: at the limb's ends, by the molehills, round the scrape; all at scale 1 (0.35 m). @returns {{ x: number, z: number, y: number, yaw: number, scale: number }[]} */
export function tuftSpots() {
  const L = CORNERS.limb, ax = Math.sin(L.yaw), az = -Math.cos(L.yaw), h = L.length / 2;
  const at = (/** @type {number} */ x, /** @type {number} */ z) => ({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, y: 0, yaw: hash01(x, z, 4811) * TAU, scale: 1 });
  return [
    at(L.x + ax * (h + 0.2) + 0.55, L.z + az * (h + 0.2) + 0.45), // the far end, at the tree's foot side
    at(L.x - ax * (h + 0.3) - 0.1, L.z - az * (h + 0.3) - 0.9), // the near end, behind it
    at(CORNERS.moles[1].x - 0.55, CORNERS.moles[1].z + 0.15),
    at(CORNERS.nest.x - 0.5, CORNERS.nest.z + 0.1),
  ];
}

/** The limb's bark and moss at a vertex: moss on the top and on the shaded (north) side, bare grey-brown bark with lichen on the sunny side, damp dark underneath. */
function limbPaint(/** @type {number} */ seed) {
  return (/** @type {{ i: number, j: number, s: number, dir: THREE.Vector3, p: THREE.Vector3 }} */ q) => {
    const n1 = vnoise(q.p.x * 4.2, q.p.y * 4.2, q.p.z * 4.2, seed), n2 = vnoise(q.p.x * 11, q.p.y * 11, q.p.z * 11, seed + 3);
    const ridge = BARK[q.j % 3].clone().multiplyScalar(0.9 + 0.2 * hash01(q.j, 7, seed + 9));
    const bark = mixc(ridge, BARK_DARK, smooth(0.55, 0.8, n2) * 0.7);
    const shade = q.dir.y * 0.5 - q.dir.z * 0.3 + n1 * 0.9 - 0.42; // top and north (-z) take the moss
    const moss = smooth(0.0, 0.5, shade);
    const wet = smooth(-0.3, -0.9, q.dir.y) * 0.8; // the underside is dark and damp
    let c = mixc(bark, mixc(MOSS_A, MOSS_B, n2), moss * 0.95);
    c = mixc(c, mixc(BARK_DARK, MOSS_A, 0.3), wet);
    return mixc(c, LICHEN, smooth(0.78, 0.92, n2) * (1 - moss) * 0.5);
  };
}

/** One oyster-mushroom shelf growing out of the limb at `p`, facing `out` (horizontal), `rho` the reach. A thick half-disc: its top droops a little, its underside is pale gills. @param {Bag} bag @param {THREE.Vector3} p @param {THREE.Vector3} out @param {number} rho */
function shelf(bag, p, out, rho) {
  const side = new THREE.Vector3(0, 1, 0).cross(out).normalize(), segs = 6, thick = 0.016 + rho * 0.12;
  const pos = /** @type {number[]} */ ([]), cols = /** @type {THREE.Color[]} */ ([]), idx = /** @type {number[]} */ ([]);
  const cTop = mixc(col(0xa27f58), col(0xd9c49c), 0.3), rim = col(0xe9dcbc), gill = col(0xeadfc6), back = col(0x6e5a46);
  const root = p.clone().addScaledVector(out, -0.015);
  const push = (/** @type {THREE.Vector3} */ v, /** @type {THREE.Color} */ c) => { pos.push(v.x, v.y, v.z); cols.push(c); return cols.length - 1; };
  const top0 = push(root.clone().add(new THREE.Vector3(0, thick * 0.5, 0)), back), bot0 = push(root.clone().add(new THREE.Vector3(0, -thick * 0.2, 0)), gill);
  const tops = [], bots = [], lips = [];
  for (let k = 0; k <= segs; k++) {
    const phi = (-0.5 + k / segs) * Math.PI * 0.92, rr = rho * (0.82 + 0.18 * Math.cos(phi * 2.2)), f = p.clone().addScaledVector(out, Math.cos(phi) * rr).addScaledVector(side, Math.sin(phi) * rr);
    tops.push(push(f.clone().add(new THREE.Vector3(0, thick * 0.1, 0)), mixc(cTop, rim, 0.7)));
    lips.push(push(f.clone().add(new THREE.Vector3(0, -thick * 0.25, 0)), rim));
    bots.push(push(f.clone().add(new THREE.Vector3(0, -thick * 0.55, 0)), gill));
  }
  const mids = [];
  for (let k = 0; k <= segs; k++) { const t = tops[k] * 3, m = new THREE.Vector3(pos[t], pos[t + 1], pos[t + 2]).lerp(new THREE.Vector3(pos[top0 * 3], pos[top0 * 3 + 1], pos[top0 * 3 + 2]), 0.5); mids.push(push(m.add(new THREE.Vector3(0, thick * 0.35, 0)), mixc(cTop, back, 0.5))); }
  const V = (/** @type {number} */ i) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  /** One triangle wound to face the way `want` says (0 up, 1 out from the root, 2 down). */
  const tri = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c, /** @type {number} */ want) => {
    const A = V(a), B = V(b), C = V(c), n = B.clone().sub(A).cross(C.clone().sub(A)), cen = A.add(B).add(C).divideScalar(3).sub(root).setY(0);
    const d = want === 0 ? n.y : want === 2 ? -n.y : n.dot(cen);
    if (d >= 0) idx.push(a, b, c); else idx.push(a, c, b);
  };
  for (let k = 0; k < segs; k++) {
    tri(top0, mids[k], mids[k + 1], 0); tri(mids[k], tops[k], tops[k + 1], 0); tri(mids[k], tops[k + 1], mids[k + 1], 0); // the top: dark near the wood, paler to the lip
    tri(tops[k], lips[k], lips[k + 1], 1); tri(tops[k], lips[k + 1], tops[k + 1], 1); // the lip
    tri(lips[k], bots[k], bots[k + 1], 1); tri(lips[k], bots[k + 1], lips[k + 1], 1); // the rim's edge
    tri(bot0, bots[k + 1], bots[k], 2); // the gills, facing down
  }
  bag.add(pos, cols, idx);
}

/** A little honey-brown toadstool: a tapering stalk and a domed cap with a darker crown. @param {Bag} bag @param {THREE.Vector3} base @param {number} size @param {number} salt */
function toadstool(bag, base, size, salt) {
  const up = new THREE.Vector3(0, 1, 0), lean = new THREE.Vector3(hash01(base.x, base.z, salt) - 0.5, 0, hash01(base.z, base.x, salt) - 0.5).multiplyScalar(0.25);
  const axis = up.clone().add(lean).normalize(), hh = size, top = base.clone().addScaledVector(axis, hh);
  revolve(bag, { o: base.clone().addScaledVector(up, -0.01), a: axis, prof: [[0, size * 0.2], [hh * 0.5, size * 0.13], [hh, size * 0.11]], sides: 6, paint: ({ s }) => mixc(col(0xd8cba8), col(0xf0e6c8), s / hh) });
  revolve(bag, { o: top.clone().addScaledVector(axis, -size * 0.18), a: axis, prof: [[0, size * 0.42], [size * 0.16, size * 0.46], [size * 0.34, size * 0.32], [size * 0.46, size * 0.12], [size * 0.5, 0]], sides: 8, paint: ({ i, j }) => (i === 0 ? col(0xe4d6b0) : mixc(col(0xc8964c), col(0x8f5f2e), (i / 4) * 0.9 + 0.1 * hash01(j, salt, 3))) });
}

/** The fallen limb with everything on it. @param {Bag} bag @param {boolean} hi */
function drawLimb(bag, hi) {
  const L = CORNERS.limb, a = new THREE.Vector3(Math.sin(L.yaw), 0, -Math.cos(L.yaw)), side = new THREE.Vector3(0, 1, 0).cross(a).normalize(); // a: toward the far (east) end; side: the long side that faces the arrival
  if (side.dot(new THREE.Vector3(P.POLDER_SPAWN.x - L.x, 0, P.POLDER_SPAWN.z - L.z)) < 0) side.negate();
  const sink = 0.1 * L.radius, centre = new THREE.Vector3(L.x, L.radius - sink, L.z), start = centre.clone().addScaledVector(a, -L.length / 2), sides = hi ? 12 : 8, rows = hi ? 9 : 5;
  const taper = (/** @type {number} */ t) => L.radius * (1.08 - 0.28 * t) * (1 + 0.05 * Math.sin(t * 9 + 1.3) + 0.04 * (hash01(Math.round(t * 20), 5, 4821) - 0.5));
  const prof = Array.from({ length: rows }, (_, i) => { const t = i / (rows - 1); return [t * L.length, taper(t)]; });
  const wob = (/** @type {number} */ i, /** @type {number} */ j) => 1 + 0.07 * (hash01(i, j, 4823) - 0.5) + (j % 2 ? -0.025 : 0.02); // bark ridges: alternate columns stand a little proud
  revolve(bag, { o: start, a, hint: new THREE.Vector3(0, 1, 0), prof, sides, wob, paint: limbPaint(4830) });
  const endPaint = (/** @type {number} */ t) => (/** @type {number} */ _j) => mixc(WOOD_PALE, WOOD_RING, (Math.floor(t * 4.5) % 2) * 0.55 + t * 0.2);
  const e0 = start.clone(), e1 = start.clone().addScaledVector(a, L.length);
  disc(bag, e0.clone().addScaledVector(a, -0.004), a.clone().negate(), prof[0][1] * 0.995, sides, (t) => endPaint(t)(0)); // the sawn end, near
  disc(bag, e1.clone().addScaledVector(a, 0.004), a, prof[rows - 1][1] * 0.995, sides, (t) => mixc(endPaint(t)(0), BARK_DARK, 0.25)); // the weathered far end
  if (hi) {
    // a snapped side branch stub on the east (far) side, wood showing at its tip
    const sb = centre.clone().addScaledVector(a, 0.35).addScaledVector(side, -L.radius * 0.5).add(new THREE.Vector3(0, L.radius * 0.35, 0)), sd = side.clone().multiplyScalar(-1).add(new THREE.Vector3(0, 0.6, 0)).normalize();
    revolve(bag, { o: sb, a: sd, prof: [[0, 0.055], [0.1, 0.042], [0.18, 0.036]], sides: 6, paint: ({ s }) => mixc(mixc(BARK[0], MOSS_A, 0.35), WOOD_PALE, smooth(0.15, 0.18, s)) });
    // honey caps at the foot, on the path side
    for (let k = 0; k < 2; k++) toadstool(bag, centre.clone().addScaledVector(a, -0.25 + k * 0.17).addScaledVector(side, L.radius + 0.12 + 0.05 * k).setY(0), 0.055 - k * 0.008, 4840 + k);
    // the snail's empty shell on the moss on top, banded
    const sp = centre.clone().addScaledVector(a, 0.15).add(new THREE.Vector3(0, taper(0.56) * 0.98, 0));
    revolve(bag, { o: sp, a: new THREE.Vector3(0, 1, 0), prof: [[-0.004, 0.022], [0.012, 0.027], [0.03, 0.02], [0.04, 0.008], [0.043, 0]], sides: 8, paint: ({ i, j }) => mixc(col(0xb98e56), col(0xeadcb6), (i + j) % 2 ? 0.8 : 0.1) });
  }
  // oyster shelves up the path side, in two stacks of three and one of two; each leans a little out of the bark's slope
  const stacks = hi ? [[0.2, 3], [0.46, 3], [0.74, 2]] : [[0.32, 2], [0.66, 1]];
  for (const [t, n] of stacks) {
    for (let k = 0; k < n; k++) {
      const tt = t + (hash01(k, t * 10, 4850) - 0.5) * 0.08, r = taper(tt), ang = 0.12 + k * 0.5 + hash01(k, t, 4851) * 0.2; // angle above the horizontal on the west side
      const out = side.clone().multiplyScalar(Math.cos(ang)).add(new THREE.Vector3(0, Math.sin(ang), 0)).normalize(), level = out.clone().setY(0).normalize();
      shelf(bag, centre.clone().addScaledVector(a, -L.length / 2 + tt * L.length).addScaledVector(out, r * 0.97), level, (0.15 - k * 0.025) * (1 + 0.2 * hash01(k, t, 4852)));
    }
  }
}

// ---- 2. the molehills ---------------------------------------------------------------------------------------------------------------------
/** @param {Bag} bag @param {boolean} hi @param {number} count */
function drawMoles(bag, hi, count) {
  CORNERS.moles.slice(0, count).forEach((m, n) => {
    const base = new THREE.Vector3(m.x, -0.025, m.z), stretch = 1 + 0.25 * hash01(m.x, m.z, 4861), yaw = hash01(m.z, m.x, 4862) * TAU, sides = hi ? 10 : 7;
    const prof = [[0, m.r], [0.04, m.r * 0.92], [m.h * 0.45, m.r * 0.66], [m.h * 0.85, m.r * 0.32], [m.h + 0.025, 0]];
    revolve(bag, {
      o: base, a: new THREE.Vector3(0, 1, 0), prof, sides,
      wob: (i, j) => (1 + 0.16 * (vnoise(Math.cos(j / sides * TAU) * 2 + m.x, i * 1.3, Math.sin(j / sides * TAU) * 2 + m.z, 4863) - 0.5)) * (i ? 1 + (stretch - 1) * Math.cos(j / sides * TAU + yaw) * 0.6 : 1),
      paint: ({ i, j, p }) => mixc(mixc(SOIL[0], SOIL[1], i / 3), SOIL[2], smooth(2.2, 4, i) * (0.5 + 0.5 * vnoise(p.x * 14, p.y * 14, p.z * 14, 4864))).lerp(i === 0 ? mixc(LAWN, SOIL[0], 0.55) : SOIL[0], i === 0 ? 0.9 : 0),
    });
    // crumbs of soil thrown out round the foot: little lumps, sunk in the lawn
    for (let k = 0; k < (hi ? 2 : 1); k++) {
      const ang = yaw + k * 2.1 + hash01(n, k, 4865), d = m.r * (1.18 + 0.2 * hash01(k, n, 4866)), cs = 0.035 + 0.02 * hash01(n, k, 4867);
      revolve(bag, { o: new THREE.Vector3(m.x + Math.cos(ang) * d, -0.012, m.z + Math.sin(ang) * d), a: new THREE.Vector3(0, 1, 0), prof: [[0, cs], [cs * 0.5, cs * 0.8], [cs * 1.05, 0]], sides: 5, paint: ({ i }) => mixc(SOIL[0], SOIL[2], i * 0.4) });
    }
  });
}

// ---- 3. the lapwing's scrape ----------------------------------------------------------------------------------------------------------------
/** @param {Bag} bag @param {boolean} hi */
function drawNest(bag, hi) {
  const N = CORNERS.nest, up = new THREE.Vector3(0, 1, 0), sides = hi ? 12 : 8, c0 = new THREE.Vector3(N.x, 0, N.z);
  // the dish: bare scraped earth in the middle, a rim of dry stems, the lawn's edge round it
  revolve(bag, {
    o: c0, a: up, flip: true, sides,
    prof: [[0.0, 0], [0.002, N.r * 0.45], [0.012, N.r * 0.8], [0.026, N.r * 1.05], [0.03, N.r * 1.3], [0.012, N.r * 1.55], [-0.006, N.r * 1.75]],
    wob: (i, j) => 1 + 0.05 * (hash01(i, j, 4871) - 0.5),
    paint: ({ i, j }) => (i < 2 ? mixc(SOIL[1], STRAW[1], 0.4) : i < 6 ? mixc(STRAW[j % 3], STRAW[(j + 1) % 3], 0.5).multiplyScalar(0.9 + 0.2 * hash01(i, j, 4872)) : mixc(STRAW[1], LAWN, 0.8)),
  });
  // the straws lining the rim
  const straws = hi ? 8 : 4;
  for (let k = 0; k < straws; k++) {
    const ang = (k / straws) * TAU + hash01(k, 3, 4873) * 0.3, r0 = N.r * (0.95 + 0.25 * hash01(k, 4, 4874)), tan = new THREE.Vector3(-Math.sin(ang), 0, Math.cos(ang)).multiplyScalar(0.8).add(new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang)).multiplyScalar(0.3 * (hash01(k, 5, 4875) - 0.5))).add(new THREE.Vector3(0, 0.02, 0)).normalize();
    revolve(bag, { o: new THREE.Vector3(N.x + Math.cos(ang) * r0, 0.029, N.z + Math.sin(ang) * r0).addScaledVector(tan, -0.07), a: tan, prof: [[0, 0.003], [0.07, 0.0045], [0.14, 0.0015]], sides: 3, paint: ({ s }) => mixc(STRAW[k % 3], col(0xf0e2a8), s * 6) });
  }
  // four pear-shaped eggs, points to the middle, resting on the dish
  const eggs = hi ? 4 : 2;
  for (let k = 0; k < eggs; k++) {
    const ang = (k / 4) * TAU + 0.5 + (hi ? 0 : k * 1.1), ax = new THREE.Vector3(-Math.cos(ang), 0.02, -Math.sin(ang)).normalize(), at = new THREE.Vector3(N.x + Math.cos(ang) * N.r * 0.34, 0.021, N.z + Math.sin(ang) * N.r * 0.34).addScaledVector(ax, -0.026);
    const L = 0.054, W = 0.019, pr = [0, 0.18, 0.4, 0.62, 0.82, 1].map((t) => [t * L, W * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.7) * (1.1 - 0.35 * t) + 0.0004]);
    revolve(bag, { o: at, a: ax, hint: up, prof: pr, sides: hi ? 6 : 5, paint: ({ i, j, p }) => mixc(col(0xa59c5e), col(0x3d3622), smooth(0.58, 0.72, vnoise(p.x * 160, p.y * 160, p.z * 160, 4880 + k)) * 0.8 + 0.05 * (i % 2)) });
  }
}

/** The merged geometry of all three corners for a tier ('high' | 'low'); null on LITE. @param {'high' | 'low' | 'lite'} tier */
export function cornersGeometry(tier) {
  if (tier === 'lite') return null;
  const hi = tier === 'high', bag = new Bag();
  drawLimb(bag, hi);
  drawMoles(bag, hi, hi ? 3 : 2);
  drawNest(bag, hi);
  return bag.build();
}

/** True where a thing may stand: in the zone, 1.2 m or more off any path edge, out of the water, clear of every collider and the spawn. */
export function cornerOk(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ clear = 0.4) {
  const Z = CORNER_ZONE;
  if (x < Z.minX || x > Z.maxX || z < Z.minZ || z > Z.maxZ) return false;
  if (P.pathGap(x, z) < 1.2) return false;
  if (P.inWater(x, z)) return false;
  for (const c of P.polderColliders()) if (Math.hypot(x - c.x, z - c.z) < c.r + clear) return false;
  return Math.hypot(x - P.POLDER_SPAWN.x, z - P.POLDER_SPAWN.z) >= 2.2;
}

/**
 * The corners' two draws and their group: { object, update(t, cat), dispose(), info: { drawCalls, triangles }, parts }.
 * @param {{ tier?: { bare?: boolean, rung?: number, name?: string } | string | null, reducedMotion?: boolean }} ctx
 */
export function createPolderCorners(ctx) {
  const tier = tierName(ctx.tier ?? undefined), object = new THREE.Group();
  object.name = 'polder:corners';
  /** @type {THREE.Mesh | null} */ let mesh = null;
  const geo = cornersGeometry(tier);
  const triangles = geo ? (geo.index ? geo.index.count : geo.attributes.position.count) / 3 : 0;
  if (geo) {
    mesh = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 }));
    mesh.name = 'polder:corners-mesh';
    mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = true;
    object.add(mesh);
  }
  const tufts = makeGrassClump({ placements: tuftSpots().map((s) => ({ ...s, y: 0 })), blade: 0x73a24f, dry: 0.15, seed: 13, tier, reducedMotion: !!ctx.reducedMotion });
  object.add(tufts.object);
  object.traverse((o) => { o.userData.noCast = true; }); // low ground dressing: it never casts (rig.js's sweep would cast anything wider than 1 m)
  const draws = (mesh ? 1 : 0) + tufts.stats.draws;
  return {
    object,
    info: Object.freeze({ drawCalls: draws, triangles: triangles + tufts.stats.count * tufts.stats.trianglesEach }),
    parts: Object.freeze({ tufts, mesh }),
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) { tufts.update(t, cat); },
    dispose() {
      tufts.dispose();
      if (mesh) { mesh.geometry.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); }
      object.removeFromParent();
    },
  };
}
