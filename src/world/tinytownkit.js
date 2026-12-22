// TINY TOWN: THE DRAWING KIT. Flat toy pieces, each painted one colour (vertex colours), gathered by bucket and merged: a handful of meshes for the whole table.
// No canvas, no Math.random: every number is tinytownplan.js's. (The same small kit as Harvest Hollow's, kept apart so the two worlds never share a chunk.)
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';

const _c = new THREE.Color();

export function toyMaterial() {
  return litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 });
}

/** A geometry painted one colour (non-indexed, with position, normal, uv and colour so any two merge). */
export function paint(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  _c.setHex(hex);
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** Turns a geometry (yaw about its own origin, then to x, y, z). Returns it. */
export function place(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, yaw = 0) {
  if (yaw) geo.rotateY(yaw);
  geo.translate(x, y, z);
  return geo;
}

/** A box w x h x d standing on y0 (its foot), centred on (x, z), turned by yaw. */
export function slab(/** @type {number} */ x, /** @type {number} */ y0, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ hex, yaw = 0) {
  return paint(place(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), x, y0, z, yaw), hex);
}

/** The pieces gathered by bucket key; `meshes()` makes one merged mesh per bucket. */
export function createKit(/** @type {string} */ prefix) {
  const buckets = new Map();
  return {
    put(/** @type {string} */ key, /** @type {THREE.Material} */ mat, /** @type {THREE.BufferGeometry} */ geo, { noCast = false } = {}) {
      let b = buckets.get(key);
      if (!b) buckets.set(key, (b = { key, mat, noCast, geos: [] }));
      b.geos.push(geo);
    },
    meshes() {
      return [...buckets.values()].map((b) => {
        const m = new THREE.Mesh(b.geos.length === 1 ? b.geos[0] : mergeGeometries(b.geos), b.mat);
        m.name = `${prefix}:${b.key}`;
        m.castShadow = !b.noCast;
        m.receiveShadow = true;
        Object.assign(m.userData, { noContactShadow: true, noMerge: true });
        return m;
      });
    },
  };
}
/** @typedef {ReturnType<typeof createKit>} Kit */
