import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial, surfaceProps } from '../render/materials.js';
import { withLocalUuids } from './localuuids.js';
import { noise3 } from './rockrelief.js';
import { mulberry32, seedFromCode } from '../rng.js';
import { HIGHLANDS, WEST_TOP } from './gorgeshape.js';
import { LOG, logY, RAIL_X0 } from './gorgehighlands.js';

// =============================================================================
// The fallen pine and the Pine Highlands' floor (the shapes are gorgehighlands.js).
//
// THE LOG. A giant pine, torn up by its roots on the Highlands' rim and fallen
// east across the gorge, its crown end resting on the clifftop. One merged,
// vertex-coloured mesh (one draw): the trunk, an ellipse wider than it is tall
// (so its top is a flat-ish deck: at the deck's edge, 0.6 m off the middle, the
// bark is at most 0.2 m under the deck's height), the bark ridge (a lip) down
// each side, a dozen broken branch stubs with pale splintered ends, the root
// plate standing on edge at the butt with its roots, and the pit it was torn
// from. The trunk is a drawing: she walks on the ground strips (gorgehighlands.js).
//
// THE FLOOR. The Highlands are rock; they are dressed as a pine forest floor: 1.5 m
// cells of needle brown and moss, drifts of needles, and the hollow (a bowl of
// needles ringed by mossy stones, a quiet spot to sit). One flat mesh, lifted
// 6 mm, as the clifftop's meadow is.
//
// Everything is built under local uuids, so the Gorge build's Math.random draws
// stay where waterlooks.test.js pins them.
// =============================================================================

const BARK = new THREE.Color(0x6b5238);
const BARK_DARK = new THREE.Color(0x3f2f20);
const WOOD = new THREE.Color(0x9a8a6c); // the weathered top, where feet have worn the bark
const SPLINT = new THREE.Color(0xd6c29a); // a snapped end
const SOIL = new THREE.Color(0x4d3a28);
const STONE = new THREE.Color(0x8d8576);
const NEEDLE_A = new THREE.Color(0x8a6a3e);
const NEEDLE_B = new THREE.Color(0x6e5a34);
const MOSS = new THREE.Color(0x6f7f45);
const SEED = seedFromCode('gorge-fallen-pine');
const LIFT = 0.006;

// The trunk's half-width and half-height at x: wide at the butt, slimmer at the crown.
const T_X0 = -24.6;
const T_X1 = 2.7;
/** @param {number} x */
const rxAt = (x) => 1.25 - 0.35 * ((x - T_X0) / (T_X1 - T_X0));
/** @param {number} x */
const ryAt = (x) => 0.9 - 0.25 * ((x - T_X0) / (T_X1 - T_X0));
// The trunk's axis: its top is the deck's height on the deck's own run (the first metre of the butt lies lower, under the rock).
/** @param {number} x */
const topAt = (x) => logY(Math.max(x, LOG.x0 - 1.5));
/** @param {number} x */
const axisY = (x) => topAt(x) - ryAt(x);

const SIDES = 10;
/** @param {THREE.BufferGeometry} g */
const smooth = (g) => { g.deleteAttribute('uv'); g.computeVertexNormals(); return g; };
/** @param {THREE.BufferGeometry} g */
const toFlat = (g) => (g.index ? g.toNonIndexed() : g);

// A coloured, non-indexed tube along `pts` ([x, y, z]), radius `rad(t)`, from fn(t, a) colour.
/** @param {number[][]} pts @param {(t: number) => number} rad @param {number} sides @param {(t: number, a: number) => THREE.Color} colour */
function tube(pts, rad, sides, colour, { capEnd = /** @type {THREE.Color | null} */ (null) } = {}) {
  const rings = pts.length;
  const pos = [];
  const col = [];
  const idx = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1);
    const p = new THREE.Vector3(...pts[i]);
    const q = new THREE.Vector3(...pts[Math.min(i + 1, rings - 1)]).sub(new THREE.Vector3(...pts[Math.max(i - 1, 0)])).normalize();
    const u = new THREE.Vector3().crossVectors(q, Math.abs(q.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : up).normalize();
    const v = new THREE.Vector3().crossVectors(q, u).normalize();
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      const r = rad(t);
      pos.push(p.x + (u.x * Math.cos(a) + v.x * Math.sin(a)) * r, p.y + (u.y * Math.cos(a) + v.y * Math.sin(a)) * r, p.z + (u.z * Math.cos(a) + v.z * Math.sin(a)) * r);
      const c = colour(t, a);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i + 1 < rings; i++) {
    for (let k = 0; k < sides; k++) {
      const a = i * sides + k;
      const b = i * sides + ((k + 1) % sides);
      idx.push(a, a + sides, b, b, a + sides, b + sides);
    }
  }
  if (capEnd) {
    // a flat cap on the last ring, in `capEnd`'s colour
    const last = (rings - 1) * sides;
    const c = pos.length / 3;
    const p = pts[rings - 1];
    pos.push(p[0], p[1], p[2]);
    col.push(capEnd.r, capEnd.g, capEnd.b);
    for (let k = 0; k < sides; k++) idx.push(last + k, last + ((k + 1) % sides), c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return smooth(toFlat(g));
}

function trunkGeometry() {
  // rings every 0.9 m, plus the two ends; each ring an ellipse (rx, ry) round the axis, its radius pushed by bark ridges and noise
  const xs = [];
  for (let x = T_X0; x < T_X1 - 1e-6; x += 1.8) xs.push(x);
  xs.push(T_X1);
  const pos = [];
  const col = [];
  const idx = [];
  const c = new THREE.Color();
  for (const x of xs) {
    for (let k = 0; k < SIDES; k++) {
      const a = (k / SIDES) * Math.PI * 2; // 0 = the top, towards +z at a = pi / 2
      const n = noise3(x * 0.9, Math.cos(a) * 2, Math.sin(a) * 2, SEED);
      const ridge = 1 + 0.045 * Math.sin(a * 7 + x * 0.35) + 0.07 * (n - 0.5);
      const px = x;
      const py = axisY(x) + Math.cos(a) * ryAt(x) * ridge;
      const pz = LOG.z + Math.sin(a) * rxAt(x) * ridge;
      pos.push(px, py, pz);
      const groove = 0.5 + 0.5 * Math.sin(a * 7 + x * 0.35);
      c.copy(BARK_DARK).lerp(BARK, 0.35 + 0.65 * groove).multiplyScalar(0.85 + 0.3 * n);
      const topness = Math.max(0, Math.cos(a)); // the deck wears pale
      c.lerp(WOOD, 0.75 * Math.pow(topness, 3) * (x > T_X0 + 1 ? 1 : 0.4));
      col.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i + 1 < xs.length; i++) {
    for (let k = 0; k < SIDES; k++) {
      const a = i * SIDES + k;
      const b = i * SIDES + ((k + 1) % SIDES);
      idx.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
    }
  }
  // the crown end: a fan to its centre, splintered wood (the top snapped off)
  const centre = pos.length / 3;
  pos.push(T_X1 + 0.15, axisY(T_X1), LOG.z);
  col.push(SPLINT.r, SPLINT.g, SPLINT.b);
  const last = (xs.length - 1) * SIDES;
  for (let k = 0; k < SIDES; k++) idx.push(last + k, last + ((k + 1) % SIDES), centre);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return smooth(toFlat(g));
}

// The bark ridge down each side: a rounded rib 0.3 m across, its top 0.35 over the deck (the lip).
/** @param {number} side */
function ridgeGeometry(side) {
  const z = LOG.z + side * ((LOG.width + LOG.rail) / 2);
  const pts = [];
  for (let x = RAIL_X0; x <= LOG.x1 + 0.3; x += 3.4) pts.push([Math.min(x, LOG.x1 + 0.3), logY(Math.min(x, LOG.x1)) + 0.04, z]);
  return tube(pts, () => 0.3, 6, (t, a) => BARK.clone().lerp(BARK_DARK, 0.4 + 0.3 * Math.sin(a * 3 + t * 20)), { capEnd: BARK });
}

// A broken branch: from the trunk's skin at (x, angle a), out and up.
/** @param {number} x @param {number} a @param {number} len @param {number} rad @param {number} rise */
function stubGeometry(x, a, len, rad, rise) {
  const rx = rxAt(x);
  const ry = ryAt(x);
  const bx = x;
  const by = axisY(x) + Math.cos(a) * ry * 0.92;
  const bz = LOG.z + Math.sin(a) * rx * 0.92;
  const dir = new THREE.Vector3(0.18 * (a > Math.PI ? -1 : 1), Math.cos(a) * 0.7 + rise, Math.sin(a)).normalize();
  const pts = [[bx, by, bz], [bx + dir.x * len * 0.5, by + dir.y * len * 0.5, bz + dir.z * len * 0.5], [bx + dir.x * len, by + dir.y * len, bz + dir.z * len]];
  return tube(pts, (t) => rad * (1 - 0.35 * t), 5, (t) => (t > 0.95 ? SPLINT : BARK.clone().lerp(BARK_DARK, 0.3)), { capEnd: SPLINT });
}

// The root plate: the butt's root ball stood on edge (a flattened lump of soil and stone), its torn roots reaching out west and up.
function rootGeometry() {
  const parts = [];
  const ball = new THREE.IcosahedronGeometry(1, 1);
  const bp = ball.attributes.position;
  const bcol = [];
  const c = new THREE.Color();
  for (let v = 0; v < bp.count; v++) {
    const ux = bp.getX(v);
    const uy = bp.getY(v);
    const uz = bp.getZ(v);
    const k = 1 + 0.22 * (noise3(ux * 1.9 + 3, uy * 1.9, uz * 1.9, SEED + 3) - 0.5);
    bp.setXYZ(v, -25.35 + ux * 0.75 * k, axisY(T_X0) + 0.35 + uy * 2.05 * k, LOG.z + uz * 2.3 * k);
    const n = noise3(ux * 3.1, uy * 3.1, uz * 3.1, SEED + 4);
    c.copy(SOIL).lerp(STONE, n > 0.62 ? 0.8 : 0).multiplyScalar(0.8 + 0.4 * n);
    bcol.push(c.r, c.g, c.b);
  }
  ball.setAttribute('color', new THREE.Float32BufferAttribute(bcol, 3));
  parts.push(smooth(toFlat(ball)));
  const rng = mulberry32(SEED + 11);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + rng() * 0.4;
    const reach = 2.0 + rng() * 1.7;
    const sx = -25.5;
    const sy = axisY(T_X0) + 0.35 + Math.cos(a) * 1.5;
    const sz = LOG.z + Math.sin(a) * 1.8;
    const ex = sx - 0.8 - rng() * 1.2;
    const ey = sy + Math.cos(a) * reach * 0.6 + 0.4 + rng() * 0.5;
    const ez = sz + Math.sin(a) * reach * 0.8;
    const mid = [(sx + ex) / 2 - 0.3, (sy + ey) / 2 + 0.3, (sz + ez) / 2];
    parts.push(tube([[sx, sy, sz], mid, [ex, ey, ez]], (t) => 0.32 * (1 - 0.8 * t) + 0.04, 5,
      (t) => SOIL.clone().lerp(BARK, 0.4 + 0.5 * t), { capEnd: SPLINT }));
  }
  return parts;
}

// The fallen pine, one mesh.
export function fallenPineMesh() {
  const parts = [trunkGeometry(), ridgeGeometry(-1), ridgeGeometry(1), ...rootGeometry()];
  const rng = mulberry32(SEED + 21);
  // broken branch stubs along both flanks (never on the deck's top: a = 55..125 degrees off the top, either side)
  for (let i = 0; i < 8; i++) {
    const x = -20 + i * 2.8 + rng() * 1.2;
    const side = i % 2 === 0 ? 1 : -1;
    const a = side > 0 ? (0.95 + rng() * 1.2) : (Math.PI * 2 - 0.95 - rng() * 1.2);
    if (x > LOG.x1 - 0.8) continue;
    parts.push(stubGeometry(x, a, 0.55 + rng() * 0.7, 0.07 + rng() * 0.06, 0.25 + rng() * 0.5));
  }
  // two stout broken limbs out over the gorge
  parts.push(stubGeometry(-10.5, 1.5, 1.7, 0.2, 0.5), stubGeometry(-5.2, Math.PI * 2 - 1.45, 1.5, 0.18, 0.55));
  const geo = mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  const mesh = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, ...surfaceProps('bark') }));
  mesh.name = 'fallenPine';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// The Highlands' floor, the hollow and the pit: one flat, unshadowed mesh.
/** @param {{ y: (x: number, z: number) => number }} ground */
export function highlandsFloorMesh(ground) {
  const pos = /** @type {number[]} */ ([]);
  const col = /** @type {number[]} */ ([]);
  /** @param {number[]} a @param {number[]} b @param {number[]} c2 @param {THREE.Color} ca @param {THREE.Color} cb @param {THREE.Color} cc */
  const tri = (a, b, c2, ca, cb, cc) => {
    for (const [p, q] of /** @type {[number[], THREE.Color][]} */ ([[a, ca], [b, cb], [c2, cc]])) { pos.push(p[0], p[1], p[2]); col.push(q.r, q.g, q.b); }
  };
  /** @param {number} x0 @param {number} z0 @param {number} x1 @param {number} z1 @param {number} y @param {THREE.Color[]} cs */
  const quadUp = (x0, z0, x1, z1, y, cs) => {
    // wound to face up (+y)
    tri([x0, y, z0], [x0, y, z1], [x1, y, z1], cs[0], cs[3], cs[2]);
    tri([x0, y, z0], [x1, y, z1], [x1, y, z0], cs[0], cs[2], cs[1]);
  };
  /** @param {number} x @param {number} z @param {THREE.Color} out */
  const cellColour = (x, z, out) => {
    const n = noise3(x / 2.6, 0, z / 2.6, SEED + 31);
    const m = noise3(x / 1.3 + 9, 0, z / 1.3, SEED + 32);
    out.copy(NEEDLE_A).lerp(NEEDLE_B, n);
    out.lerp(MOSS, 0.65 * Math.max(0, m - 0.5) * 2);
    return out;
  };
  const Y = WEST_TOP + LIFT;
  const H = HIGHLANDS.hollow;
  /** @param {number} x @param {number} z */
  const rimDist = (x, z) => Math.hypot(x - H.x, z - H.z);
  /** @param {number} x @param {number} z */
  const logDist = (x, z) => Math.abs(z - LOG.z) < 1.9 && x > LOG.x0 - 4.4 && x < -17;
  // 2.2 m cells over every part of the Highlands (the whole cell on the rock top, off the log, off the hollow)
  const CELL = 2.2;
  for (let x = -40; x < -18.5; x += CELL) {
    for (let z = -50; z < -16.4; z += CELL) {
      const pts = [[x, z], [x + CELL, z], [x + CELL, z + CELL], [x, z + CELL], [x + CELL / 2, z + CELL / 2]];
      if (!pts.every(([px, pz]) => ground.y(px, pz) === WEST_TOP)) continue;
      if (pts.some(([px, pz]) => logDist(px, pz) || rimDist(px, pz) < H.r + 0.2)) continue;
      quadUp(x, z, x + CELL, z + CELL, Y, pts.slice(0, 4).map(([px, pz]) => cellColour(px, pz, new THREE.Color())));
    }
  }
  // the hollow: a bowl of needles (a ring fan, dark in the middle), mossy stones round its rim
  const segs = 20;
  const dark = new THREE.Color(0x5a4426);
  const edge = new THREE.Color();
  for (let k = 0; k < segs; k++) {
    const a0 = (k / segs) * Math.PI * 2;
    const a1 = ((k + 1) / segs) * Math.PI * 2;
    /** @param {number} a */
    const wob = (a) => H.r * (1 + 0.12 * (noise3(Math.cos(a) * 2, 0, Math.sin(a) * 2, SEED + 41) - 0.5));
    const p0 = [H.x + Math.cos(a0) * wob(a0), Y + 0.004, H.z + Math.sin(a0) * wob(a0)];
    const p1 = [H.x + Math.cos(a1) * wob(a1), Y + 0.004, H.z + Math.sin(a1) * wob(a1)];
    cellColour(p0[0], p0[2], edge);
    const e0 = edge.clone().lerp(dark, 0.35);
    tri([H.x, Y + 0.004, H.z], p1, p0, dark, e0, e0);
  }
  // loose needles: pale and dark strokes lying on the hollow and the Highlands near it
  const rng = mulberry32(SEED + 51);
  for (let i = 0; i < 90; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * (H.r + 1.2);
    const x = H.x + Math.cos(a) * d;
    const z = H.z + Math.sin(a) * d;
    const rot = rng() * Math.PI;
    const len = 0.22 + rng() * 0.14;
    const w = 0.02;
    const tone = rng() < 0.5 ? new THREE.Color(0xb59458) : new THREE.Color(0x3f3020);
    if (ground.y(x, z) !== WEST_TOP) continue;
    const dx = Math.cos(rot) * len / 2;
    const dz = Math.sin(rot) * len / 2;
    const nx = -Math.sin(rot) * w;
    const nz = Math.cos(rot) * w;
    const y = Y + 0.012;
    tri([x - dx - nx, y, z - dz - nz], [x + dx - nx, y, z + dz - nz], [x + dx + nx, y, z + dz + nz], tone, tone, tone);
    tri([x - dx - nx, y, z - dz - nz], [x + dx + nx, y, z + dz + nz], [x - dx + nx, y, z - dz + nz], tone, tone, tone);
  }
  // the pit the pine was torn from, west of its root plate: dark soil, a ring of tossed stones
  const pit = { x: -28.6, z: LOG.z, r: 2.1 };
  const soil = new THREE.Color(0x3d2e20);
  const soil2 = new THREE.Color(0x56422d);
  for (let k = 0; k < 16; k++) {
    const a0 = (k / 16) * Math.PI * 2;
    const a1 = ((k + 1) / 16) * Math.PI * 2;
    const w0 = pit.r * (1 + 0.2 * (noise3(Math.cos(a0) * 2, 4, Math.sin(a0) * 2, SEED + 61) - 0.5));
    const w1 = pit.r * (1 + 0.2 * (noise3(Math.cos(a1) * 2, 4, Math.sin(a1) * 2, SEED + 61) - 0.5));
    tri([pit.x, Y + 0.006, pit.z], [pit.x + Math.cos(a1) * w1, Y + 0.006, pit.z + Math.sin(a1) * w1], [pit.x + Math.cos(a0) * w0, Y + 0.006, pit.z + Math.sin(a0) * w0], soil, soil2, soil2);
  }
  // stones: round the hollow's rim, and over the pit's edge
  const stones = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    stones.push([H.x + Math.cos(a) * (H.r + 0.1), H.z + Math.sin(a) * (H.r + 0.1), 0.22 + 0.12 * ((i * 7) % 3) / 2]);
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    stones.push([pit.x + Math.cos(a) * (pit.r + 0.2), pit.z + Math.sin(a) * (pit.r + 0.2), 0.3 + 0.1 * (i % 2)]);
  }
  const geos = [];
  for (const [sx, sz, sr] of stones) {
    if (ground.y(sx, sz) !== WEST_TOP) continue;
    const g = new THREE.IcosahedronGeometry(1, 0);
    const p = g.attributes.position;
    const cs = [];
    const c = new THREE.Color();
    for (let v = 0; v < p.count; v++) {
      const k = 1 + 0.25 * (noise3(p.getX(v) * 2 + sx, p.getY(v) * 2, p.getZ(v) * 2 + sz, SEED + 71) - 0.5);
      p.setXYZ(v, sx + p.getX(v) * sr * 1.2 * k, Y + Math.max(p.getY(v), -0.2) * sr * 0.8 * k + sr * 0.2, sz + p.getZ(v) * sr * k);
      c.copy(STONE).lerp(MOSS, p.getY(v) > 0.2 ? 0.55 : 0.1).multiplyScalar(0.9 + 0.2 * noise3(sx + p.getX(v), p.getY(v), sz, SEED + 72));
      cs.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
    geos.push(smooth(toFlat(g)));
  }
  const flat = new THREE.BufferGeometry();
  flat.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  flat.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  flat.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  // the flat dressing and the stones are one mesh, so give both the same attributes
  for (const g of geos) { g.deleteAttribute('uv'); }
  const geo = mergeGeometries([flat, ...geos], false);
  flat.dispose();
  for (const g of geos) g.dispose();
  const mat = litMaterial(0xffffff, { vertexColors: true, ...surfaceProps('grass') });
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = -1;
  mat.polygonOffsetUnits = -1;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'highlandsFloor';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData.noCast = true;
  mesh.userData.ground = true;
  return mesh;
}

// What a cat cannot walk through: the root plate, standing on edge at the butt (the trunk's flanks are the bark ridges' walls).
export function highlandsColliders() {
  return [{ x: -25.4, z: LOG.z - 1.5, r: 0.85 }, { x: -25.4, z: LOG.z, r: 0.85 }, { x: -25.4, z: LOG.z + 1.5, r: 0.85 }];
}

// Added to the Gorge's scene: the fallen pine and the Highlands' floor.
/** @param {THREE.Object3D} scene @param {{ colliders: { x: number, z: number, r: number }[], ground: { y: (x: number, z: number) => number } }} opts */
export function addHighlands(scene, { colliders, ground }) {
  scene.add(withLocalUuids('gorge-uuids-fallen-pine', fallenPineMesh));
  scene.add(withLocalUuids('gorge-uuids-highlands-floor', () => highlandsFloorMesh(ground)));
  colliders.push(...highlandsColliders());
  return scene;
}

