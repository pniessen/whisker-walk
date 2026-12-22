// HARVEST HOLLOW: THE DRAWING KIT. Pieces are painted one colour each (vertex colours), gathered into buckets by material and merged: a handful of meshes for the whole place.
// No canvas, no Math.random: every number is hollowplan.js's, and the little shape jitter is hash01 of the piece's own position (so a tree is the same tree every walk).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';

const _c = new THREE.Color();

export function hollowMaterials() {
  return { paint: litMaterial(0xffffff, { vertexColors: true, roughness: 0.88 }) };
}

/** A geometry painted one colour (non-indexed, with position, normal, uv and colour so any two merge); `jitter` gives each its own tone. */
export function paint(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex, jitter = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  _c.setHex(hex);
  if (jitter) _c.offsetHSL(jitter * 0.012, 0, jitter * 0.05);
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** Moves a geometry: scale, then yaw, then to (x, y, z). Returns it. */
export function place(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, { sx = 1, sy = 1, sz = 1, yaw = 0, pitch = 0, roll = 0 } = {}) {
  geo.scale(sx, sy, sz);
  if (roll) geo.rotateZ(roll);
  if (pitch) geo.rotateX(pitch);
  if (yaw) geo.rotateY(yaw);
  geo.translate(x, y, z);
  return geo;
}

/** @typedef {ReturnType<typeof createKit>} Kit */
/** @typedef {ReturnType<typeof hollowMaterials>} Mats */
/** The pieces gathered by bucket key; `meshes()` makes one merged mesh per bucket. */
export function createKit(/** @type {string} */ prefix) {
  const buckets = new Map();
  return {
    put(/** @type {string} */ key, /** @type {THREE.Material} */ mat, /** @type {THREE.BufferGeometry} */ geo, { noCast = false } = {}) {
      let b = buckets.get(key);
      if (!b) buckets.set(key, (b = { key, mat, noCast, geos: [] }));
      b.geos.push(geo);
    },
    meshes(/** @type {((mesh: THREE.Mesh, pieces: THREE.BufferGeometry[]) => void) | undefined} */ mark = undefined) {
      return [...buckets.values()].map((b) => {
        const m = new THREE.Mesh(b.geos.length === 1 ? b.geos[0] : mergeGeometries(b.geos), b.mat);
        m.name = `${prefix}:${b.key}`;
        m.castShadow = !b.noCast;
        m.receiveShadow = true;
        Object.assign(m.userData, { noContactShadow: true, noMerge: true });
        mark?.(m, b.geos); // a place's view fade (viewfade.js) learns which pieces it merged
        return m;
      });
    },
  };
}

/** A lumpy blob (a low-poly leaf mass): an icosahedron whose points are pushed in and out by hash01 of the blob's place. */
export function blob(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ salt, { detail = 1, squash = 0.85 } = {}) {
  const g = new THREE.IcosahedronGeometry(r, detail);
  const p = g.attributes.position;
  const seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let k = seen.get(key);
    if (k === undefined) seen.set(key, (k = 0.86 + 0.28 * hash01(x + p.getX(i) * 7, z + p.getZ(i) * 7, salt + Math.round(p.getY(i) * 9))));
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * squash, p.getZ(i) * k);
  }
  g.translate(x, y, z);
  g.computeVertexNormals();
  return g;
}

/** An autumn tree into the kit: a trunk and a few leaf masses in `hex` (and a lighter and a deeper tone of it); `s` is the size (1 is about 3.6 m tall). Returns the trunk's radius. */
export function autumnTree(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ hex, hue = 0, { leafy = 3 } = {}) {
  const lean = (hash01(x, z, 7) - 0.5) * 0.12;
  kit.put('bark', M.paint, paint(place(new THREE.CylinderGeometry(0.2 * s, 0.32 * s, 2.4 * s, 7, 1), x, 1.2 * s, z, { roll: lean }), 0x6b4a2e, hue));
  const spots = [[0, 3.1, 0, 1.55], [0.85, 2.55, 0.35, 1.05], [-0.8, 2.7, -0.5, 1.15], [0.2, 2.35, -0.95, 0.95], [-0.45, 2.4, 0.85, 1.0]].slice(0, leafy + 1);
  spots.forEach(([dx, dy, dz, r], i) => {
    const tone = [0, 0.7, -0.6, 0.3, -0.3][i];
    kit.put('leaves', M.paint, paint(blob(x + dx * s, dy * s, z + dz * s, r * s, 31 + i), hex, hue * 2 - 1 + tone));
  });
  return 0.32 * s;
}
