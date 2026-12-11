// =============================================================================
// LIGHTHOUSE POINT: THE KIT. The palette, the painted pieces, the buckets that merge them and the
// materials. Shared by lighthouseparts.js (which re-exports it) and lighthousetower.js.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import * as P from './lighthouseplan.js';

// A golden-hour palette. The colours are authored for the evening look (a warm low sun), so
// they run a little cooler and greyer than they should read.
export const COL = Object.freeze({
  sand: 0xdbc59a, wet: 0xb9a37e, shelf: 0x8a8880, shelfWet: 0x6f7570,
  rock: Object.freeze([0xad9e86, 0x94836e, 0xb9a88e, 0x8a7a6b, 0x9c7458]),
  grass: Object.freeze([0x7d9a52, 0x88a35a, 0x6f8c4a, 0x93a85f]),
  earth: 0xc0a57a, post: 0x6e5236, rope: 0xd8c9a0, white: 0xf2eee4, red: 0xc2402f, slate: 0x4d5762,
  plaster: 0xd9ceb4, stone: 0xb7ad99, dark: 0x2a211b, warm: 0xffc878, glass: 0x35465a, brass: 0xc9a043,
  water: 0x5fb6c4, deep: 0x3e8fa6, hull: 0x2f5f8a, hullTop: 0xc6523c,
});

// -----------------------------------------------------------------------------
// Pieces: a painted, non-indexed geometry (position, normal, uv, color) so any two merge.
// -----------------------------------------------------------------------------

const _c = new THREE.Color();
export function paint(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  if (!g.attributes.normal) g.computeVertexNormals();
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  _c.setHex(hex);
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// Colour a geometry vertex by vertex: fn(x, y, z, nx, ny, nz) -> hex.
export function paintBy(/** @type {THREE.BufferGeometry} */ geo, /** @type {(x: number, y: number, z: number, nx: number, ny: number, nz: number) => number} */ fn) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  if (!g.attributes.normal) g.computeVertexNormals();
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    _c.setHex(fn(pos.getX(i), pos.getY(i), pos.getZ(i), nor.getX(i), nor.getY(i), nor.getZ(i)));
    col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// A box or a cylinder standing on the sand (y0 at 0) or on the plateau's grass has its underside on the ground: never seen, so not drawn (pass 4).
const onGround = (/** @type {number} */ y0) => Math.abs(y0) < 1e-4 || Math.abs(y0 - P.PLATEAU_Y) < 1e-4;
function dropBase(/** @type {THREE.BufferGeometry} */ g) {
  const src = g.index ? g.toNonIndexed() : g;
  if (src !== g) g.dispose();
  const pos = src.attributes.position; const keep = [];
  for (let i = 0; i < pos.count; i += 3) {
    const uy = pos.getY(i + 1) - pos.getY(i); const vy = pos.getY(i + 2) - pos.getY(i);
    const ux = pos.getX(i + 1) - pos.getX(i); const vx = pos.getX(i + 2) - pos.getX(i); const uz = pos.getZ(i + 1) - pos.getZ(i); const vz = pos.getZ(i + 2) - pos.getZ(i);
    const nx = uy * vz - uz * vy; const ny = uz * vx - ux * vz; const nz = ux * vy - uy * vx;
    if (ny / (Math.hypot(nx, ny, nz) || 1) > -0.95) keep.push(i, i + 1, i + 2);
  }
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const a = src.attributes[name]; if (!a) continue;
    const arr = new Float32Array(keep.length * a.itemSize);
    keep.forEach((k, j) => { for (let c = 0; c < a.itemSize; c++) arr[j * a.itemSize + c] = a.array[k * a.itemSize + c]; });
    out.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize));
  }
  src.dispose();
  return out;
}
export const bx = (/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ hex) => {
  let g = /** @type {THREE.BufferGeometry} */ (new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0));
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  if (onGround(y0)) g = dropBase(g);
  return paint(g, hex);
};
export const cy = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ hex, seg = 12) => {
  let g = /** @type {THREE.BufferGeometry} */ (new THREE.CylinderGeometry(r1, r0, y1 - y0, seg));
  g.translate(x, (y0 + y1) / 2, z);
  if (onGround(y0)) g = dropBase(g);
  return paint(g, hex);
};
export const sp = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ hex, /** @type {{ sx?: number, sy?: number, sz?: number, seg?: number, rings?: number }} */ { sx = 1, sy = 1, sz = 1, seg = 8, rings = 6 } = {}) => {
  const g = new THREE.SphereGeometry(r, seg, rings);
  g.scale(sx, sy, sz);
  g.translate(x, y, z);
  return paint(g, hex);
};
// A box from a to b, `w` wide and `h` high, its length along the line.
// (made on first use, inside the build's own uuid stream: an Object3D draws its uuid at creation)
let _o = /** @type {THREE.Object3D | null} */ (null);
export const bm = (/** @type {number} */ ax, /** @type {number} */ ay, /** @type {number} */ az, /** @type {number} */ bx2, /** @type {number} */ by, /** @type {number} */ bz, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ hex) => {
  _o ??= new THREE.Object3D();
  const len = Math.hypot(bx2 - ax, by - ay, bz - az);
  const g = new THREE.BoxGeometry(w, h, len);
  _o.position.set((ax + bx2) / 2, (ay + by) / 2, (az + bz) / 2);
  _o.up.set(0, 1, 0);
  _o.lookAt(bx2, by, bz);
  _o.updateMatrix();
  g.applyMatrix4(_o.matrix);
  return paint(g, hex);
};
// A flat quad facing up.
export const flat = (/** @type {number} */ x0, /** @type {number} */ x1, /** @type {number} */ z0, /** @type {number} */ z1, /** @type {number} */ y, /** @type {number} */ hex) => {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
  g.rotateX(-Math.PI / 2);
  g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  return paint(g, hex);
};

export const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => {
  const A = new THREE.Color(a);
  return A.lerp(new THREE.Color(b), t).getHex();
};
export const shade = (/** @type {number} */ hex, /** @type {number} */ k) => new THREE.Color(hex).multiplyScalar(k).getHex();

// -----------------------------------------------------------------------------
// The kit: pieces gathered by (key, noCast), one merged mesh per bucket.
// -----------------------------------------------------------------------------

export function createKit(/** @type {string} */ prefix) {
  const buckets = new Map();
  const /** @type {THREE.Object3D[]} */ extras = [];
  return {
    // a finished mesh of its own (a glow, a contact shadow): added to the place as it stands
    addExtra(/** @type {THREE.Object3D} */ mesh) { extras.push(mesh); },
    put(/** @type {string} */ key, /** @type {THREE.Material} */ mat, /** @type {THREE.BufferGeometry | THREE.BufferGeometry[]} */ geo, /** @type {{ noCast?: boolean }} */ { noCast = false } = {}) {
      const k = `${key}${noCast ? ':nc' : ''}`;
      let b = buckets.get(k);
      if (!b) buckets.set(k, (b = { key, mat, noCast, geos: [] }));
      (Array.isArray(geo) ? geo : [geo]).forEach((g) => b.geos.push(g));
    },
    meshes() {
      return [...extras, ...[...buckets.values()].map((b) => {
        const g = b.geos.length === 1 ? b.geos[0] : mergeGeometries(b.geos);
        if (!g) throw new Error(`lighthouse: could not merge ${b.key}`);
        const m = new THREE.Mesh(g, b.mat);
        m.name = `${prefix}:${b.key}`;
        m.castShadow = !b.noCast;
        m.receiveShadow = true;
        if (b.noCast) m.userData.noCast = true;
        return m;
      })];
    },
  };
}

export function lighthouseMaterials() {
  return {
    stone: litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 }),
    // the cliff faces and the lawn carry the game's own gravel and grass textures under their vertex colours (their uvs are metres / the tile)
    rock: litMaterial(0xffffff, { vertexColors: true, surface: 'gravel', repeat: [1, 1] }),
    lawn: litMaterial(0xffffff, { vertexColors: true, surface: 'grass', repeat: [1, 1] }),
    paint: litMaterial(0xffffff, { vertexColors: true, roughness: 0.62 }),
    wood: litMaterial(0xffffff, { vertexColors: true, roughness: 0.85 }),
    // lit from inside (no real lights): the cottage window, the cave's lantern, the tower's slits
    glow: new THREE.MeshStandardMaterial({ color: 0xffd9a0, roughness: 0.5, metalness: 0, emissive: 0xffb050, emissiveIntensity: 1.1 }),
    water: new THREE.MeshStandardMaterial({ color: COL.water, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.88 }),
    glass: new THREE.MeshStandardMaterial({ color: COL.glass, roughness: 0.25, metalness: 0.1 }),
    // the lamp room's glass (see-through, both sides), its roof (opaque until she is inside, then the life fades it) and the
    // lens, dull until the lamp is lit (the life adds its glow over it)
    glassWall: new THREE.MeshStandardMaterial({ color: 0xbcd9e8, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }),
    roof: new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.62, transparent: true, opacity: 1 }),
    lens: new THREE.MeshStandardMaterial({ color: 0xe6d79a, roughness: 0.35, metalness: 0.25, emissive: 0x3a2e10, emissiveIntensity: 0.3 }),
    // a soft dark contact shadow under a prop (multiplies the ground; white at its rim changes nothing), and the low sun's glow (additive, unfogged)
    contact: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.MultiplyBlending, premultipliedAlpha: true, depthWrite: false, fog: false }),
    sunglow: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
    // a painted pool of lantern light on the floor: additive, no real light
    patch: new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true }),
  };
}
