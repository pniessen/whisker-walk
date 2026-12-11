import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { tileMetres } from '../render/materials.js';
import { hash01 } from './warehouselook.js';
import { swayAttribute } from './roofsair.js';

// The Rooftops' building kit: the pieces' geometry, the buckets they are merged
// into and a window with its sill. Shared by roofs.js and roofsstreet.js, and
// below both.

// one tile of each surface, in metres
export const TILE = Object.fromEntries(['brick', 'shingle', 'gravel', 'cobble', 'flagstone', 'grass', 'wood'].map((s) => [s, tileMetres(s) || 1]));

// ---------------------------------------------------------------------------
// Geometry: every piece is a fresh, non-indexed BufferGeometry in world
// space with position, normal and uv (and a colour for the painted kit).
// ---------------------------------------------------------------------------

const KEEP = new Set(['position', 'normal', 'uv']);

// UVs in tiles of `tile` metres, projected along the face's main axis, so a
// merged wall of any length shows bricks (or slates, or cobbles) at one size.
function worldUV(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ tile) {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i));
    const ay = Math.abs(n.getY(i));
    const az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); }
    else if (ax >= az) { u = p.getZ(i); v = p.getY(i); }
    else { u = p.getX(i); v = p.getY(i); }
    uv.setXY(i, u / tile, v / tile);
  }
  uv.needsUpdate = true;
}

export function prep(/** @type {THREE.BufferGeometry} */ geo, { color = null, tile = 0 } = /** @type {{ color?: number | THREE.Color | ((x: number, y: number, z: number) => THREE.Color) | null, tile?: number }} */ ({})) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(g.attributes)) if (!KEEP.has(k)) g.deleteAttribute(k);
  g.morphAttributes = {};
  g.clearGroups();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  if (tile) worldUV(g, tile);
  if (color !== null) {
    // a colour (hex or THREE.Color), or a function (x, y, z) -> THREE.Color of each vertex
    const fixed = typeof color === 'function' ? null : new THREE.Color(color);
    const p = g.attributes.position;
    const n = p.count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const c = fixed ?? /** @type {(x: number, y: number, z: number) => THREE.Color} */ (color)(p.getX(i), p.getY(i), p.getZ(i));
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  return g;
}

// A copy of a (possibly shared) geometry, moved by `matrix`.
export const bake = (/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Matrix4} */ matrix) => (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(matrix);

export function box(/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ z0, /** @type {number} */ z1) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}

// A box turned `yaw` about its own centre (x, z), from y0 up by h.
export function turnedBox(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ y0, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ yaw) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(0, h / 2, 0);
  g.rotateY(yaw);
  g.translate(x, y0, z);
  return g;
}

// A vertical cylinder at (x, z) from y0 up by h.
export function post(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ y0, /** @type {number} */ h, /** @type {number} */ rTop, /** @type {number} */ rBot = rTop, seg = 8) {
  const g = new THREE.CylinderGeometry(rTop, rBot, h, seg);
  g.translate(x, y0 + h / 2, z);
  return g;
}

// Made at first use: an Object3D draws a UUID from Math.random, and importing the Rooftops must draw nothing.
let _o = /** @type {THREE.Object3D | null} */ (null);
// The matrix that lays a thing made along +x from a to b ({ x, y, z }).
export function along(/** @type {{ x: number, y: number, z: number }} */ a, /** @type {{ x: number, y: number, z: number }} */ c) {
  const dx = c.x - a.x;
  const dy = c.y - a.y;
  const dz = c.z - a.z;
  const h = Math.hypot(dx, dz);
  const o = (_o ??= new THREE.Object3D());
  o.position.set((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2);
  o.rotation.set(0, -Math.atan2(dz, dx), Math.atan2(dy, h));
  o.scale.set(1, 1, 1);
  o.updateMatrix();
  return { matrix: o.matrix.clone(), len: Math.hypot(h, dy) };
}
// A board from a to b, its top on the line between them.
export function beam(/** @type {{ x: number, y: number, z: number }} */ a, /** @type {{ x: number, y: number, z: number }} */ c, /** @type {number} */ width, /** @type {number} */ thick) {
  const { matrix, len } = along(a, c);
  const g = new THREE.BoxGeometry(len, thick, width);
  g.translate(0, -thick / 2, 0);
  return g.applyMatrix4(matrix);
}
// A round bar from a to b, centred on the line.
export function rod(/** @type {{ x: number, y: number, z: number }} */ a, /** @type {{ x: number, y: number, z: number }} */ c, /** @type {number} */ r, seg = 6) {
  const { matrix, len } = along(a, c);
  const g = new THREE.CylinderGeometry(r, r, len, seg);
  g.rotateZ(-Math.PI / 2);
  return g.applyMatrix4(matrix);
}

// A thin open wire from a to b (an aerial's rods): three sides, no caps.
export function wire(/** @type {{ x: number; y: number; z: number; }} */ a, /** @type {{ x: number; y: number; z: number; }} */ c, /** @type {number} */ r) {
  const { matrix, len } = along(a, c);
  const g = new THREE.CylinderGeometry(r, r, len, 3, 1, true);
  g.rotateZ(-Math.PI / 2);
  return g.applyMatrix4(matrix);
}
// One face of a wall: x0..x1 by y0..y1 at z, facing +z (nz 1) or -z (nz -1).
export function faceZ(/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ z, /** @type {number} */ nz) {
  const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0);
  if (nz < 0) g.rotateY(Math.PI);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, z);
  return g;
}
// z0..z1 by y0..y1 at x, facing +x (nx 1) or -x (nx -1).
export function faceX(/** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ x, /** @type {number} */ nx) {
  const g = new THREE.PlaneGeometry(z1 - z0, y1 - y0);
  g.rotateY((nx * Math.PI) / 2);
  g.translate(x, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}
// x0..x1 by z0..z1 at y, facing down (a soffit).
export function faceDown(/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ y) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
  g.rotateX(Math.PI / 2);
  g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  return g;
}

export function triangles(/** @type {number[][]} */ list) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3));
  g.computeVertexNormals();
  return g;
}
export const sub = (/** @type {number[]} */ p, /** @type {number[]} */ q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
export const cross = (/** @type {number[]} */ p, /** @type {number[]} */ q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
export const dot = (/** @type {number[]} */ p, /** @type {number[]} */ q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
// Two triangles a b c d, wound to face `want`.
export function quadTris(/** @type {number[]} */ a, /** @type {number[]} */ c, /** @type {number[]} */ d, /** @type {number[]} */ e, /** @type {number[]} */ want) {
  const n = cross(sub(c, a), sub(d, a));
  return dot(n, want) >= 0 ? [a, c, d, a, d, e] : [a, d, c, a, e, d];
}
// A convex polygon in the (z, y) plane, extruded along x from x0 to x1.
export function extrudeX(/** @type {number[][]} */ poly, /** @type {number} */ x0, /** @type {number} */ x1) {
  const tris = [];
  const cz = poly.reduce((/** @type {number} */ s, p) => s + p[0], 0) / poly.length;
  const cy = poly.reduce((/** @type {number} */ s, p) => s + p[1], 0) / poly.length;
  const at = (/** @type {number} */ x, /** @type {number[]} */ p) => [x, p[1], p[0]];
  for (let i = 1; i + 1 < poly.length; i++) {
    for (const [x, sx] of [[x0, -1], [x1, 1]]) {
      const a = at(x, poly[0]); const c = at(x, poly[i]); const d = at(x, poly[i + 1]);
      const n = cross(sub(c, a), sub(d, a));
      tris.push(...(n[0] * sx >= 0 ? [a, c, d] : [a, d, c]));
    }
  }
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const want = [0, (p[1] + q[1]) / 2 - cy, (p[0] + q[0]) / 2 - cz];
    tris.push(...quadTris(at(x0, p), at(x1, p), at(x1, q), at(x0, q), want));
  }
  return triangles(tris);
}

// A flat frame round the rectangle x0..x1 by z0..z1, `t` wide, from y0 up to y1:
// its top, its outer and its inner sides (24 triangles, the middle open).
export function frameRing(/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ t, /** @type {number} */ y0, /** @type {number} */ y1) {
  const inner = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const outer = [[x0 - t, z0 - t], [x1 + t, z0 - t], [x1 + t, z1 + t], [x0 - t, z1 + t]];
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const tris = [];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const [a, c, d, e] = [inner[i], inner[j], outer[j], outer[i]];
    tris.push(...quadTris([a[0], y1, a[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], [e[0], y1, e[1]], [0, 1, 0]));
    const out = [(outer[i][0] + outer[j][0]) / 2 - cx, 0, (outer[i][1] + outer[j][1]) / 2 - cz];
    tris.push(...quadTris([e[0], y0, e[1]], [d[0], y0, d[1]], [d[0], y1, d[1]], [e[0], y1, e[1]], out));
    tris.push(...quadTris([a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]], out.map((q) => -q)));
  }
  return triangles(tris);
}

// ---------------------------------------------------------------------------
// The kit: pieces gathered by bucket, one merged mesh per bucket.
// ---------------------------------------------------------------------------

export function finish(/** @type {THREE.Mesh} */ mesh, /** @type {boolean} */ noCast) {
  mesh.castShadow = !noCast;
  mesh.receiveShadow = true;
  if (noCast) mesh.userData.noCast = true;
  return mesh;
}

export function merged(/** @type {THREE.BufferGeometry[]} */ geos, /** @type {string} */ name) {
  const g = geos.length === 1 ? geos[0] : mergeGeometries(geos);
  if (!g) throw new Error(`roofs: could not merge ${name}`);
  return g;
}

const STILL = Object.freeze({ lineY: 0, nx: 0, nz: 0, phase: 0 }); // a piece on the washing's material that never sways
export const washPhase = (/** @type {number} */ x, /** @type {number} */ z) => hash01(x, z, 53) * Math.PI * 2;

export function makeKit(/** @type {string} */ prefix) {
  const buckets = new Map();
  return {
    // `mark`, if given ({ id, kind }), records the vertices this piece adds
    // `item`, if given ({ id, kind, ... }), likewise into userData.itemRanges
    // (the washing: each thing on a line, for the tests)
    // `sway`, if given ({ lineY, nx, nz, phase }), is a thing on a line's
    // (roofsair.js swayAttribute); every piece on the washing's material
    // carries aSway, still (zeros) where none is given
    put(/** @type {string} */ key, /** @type {THREE.MeshStandardMaterial} */ mat, /** @type {THREE.BufferGeometry} */ geo, { noCast = false, color = null, tile = 0, mark = null, item = null, sway = null } = /** @type {{ noCast?: boolean, color?: number | THREE.Color | ((x: number, y: number, z: number) => THREE.Color) | null, tile?: number, mark?: object | null, item?: object | null, sway?: { lineY: number, nx: number, nz: number, phase: number } | null }} */ ({})) {
      const full = noCast ? `${key}` : `${key}:cast`;
      let k = buckets.get(full);
      if (!k) buckets.set(full, (k = { key, mat, noCast, geos: [], count: 0, ranges: [], items: [] }));
      const g = prep(geo, { color: color ?? mat.userData.vcBase ?? null, tile });
      if (mat.userData.wash) swayAttribute(g, sway ?? STILL);
      const count = g.attributes.position.count;
      if (mark) k.ranges.push({ ...mark, start: k.count, count });
      if (item) k.items.push({ ...item, start: k.count, count });
      const start = k.count;
      k.count += count;
      k.geos.push(g);
      return { bucket: full, start, count };
    },
    meshes() {
      return [...buckets.values()].map((k) => {
        const m = finish(new THREE.Mesh(merged(k.geos, k.key), k.mat), k.noCast);
        m.name = `${prefix}:${k.key}`;
        if (k.ranges.length) m.userData.markRanges = k.ranges;
        if (k.items.length) m.userData.itemRanges = k.items;
        return m;
      });
    },
  };
}

// One mesh of its own, from pieces, tagged for the tests.
export function own(/** @type {string} */ name, /** @type {THREE.MeshStandardMaterial} */ mat, /** @type {((THREE.BufferGeometry & { geo?: undefined, color?: undefined }) | { geo: THREE.BufferGeometry, color?: number | THREE.Color | ((x: number, y: number) => THREE.Color) | null })[]} */ pieces, { noCast = false, color = null, tile = 0, tag = {} } = /** @type {{ noCast?: boolean, color?: number | THREE.Color | ((x: number, y: number, z: number) => THREE.Color) | null, tile?: number, tag?: object }} */ ({})) {
  const geos = pieces.map((p) => prep(p.geo ?? p, { color: p.color ?? color ?? mat.userData.vcBase ?? null, tile }));
  const m = finish(new THREE.Mesh(merged(geos, name), mat), noCast);
  m.name = name;
  Object.assign(m.userData, tag);
  return m;
}

// A window on a wall facing +-x or +-z (nx, nz), with a stone sill under it.
export function faceWindow(/** @type {(x: number, y: number, z: number, nx: number, nz: number, w: number, h: number, cell?: number) => unknown} */ win, /** @type {(geo: THREE.BufferGeometry) => unknown} */ stone, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ nx, /** @type {number} */ nz, /** @type {number} */ w, /** @type {number} */ h, /** @type {number | undefined} */ cell = undefined) {
  win(x, y, z, nx, nz, w, h, cell);
  const sy = y - h / 2;
  if (nx) {
    const x0 = nx > 0 ? x : x - 0.08;
    stone(box(x0, x0 + 0.08, sy - 0.07, sy, z - w / 2 - 0.06, z + w / 2 + 0.06));
  } else {
    const z0 = nz > 0 ? z : z - 0.08;
    stone(box(x - w / 2 - 0.06, x + w / 2 + 0.06, sy - 0.07, sy, z0, z0 + 0.08));
  }
}
