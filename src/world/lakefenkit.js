// LAKE AND FEN AT DUSK: THE DRAWING KIT. Pieces are painted one colour each (vertex colours), gathered into buckets by material and merged: a handful of meshes for the whole
// place. Two materials: lit paint, and a glow (self-lit, for lantern paper and flame). No canvas, no Math.random: every number is lakefenplan.js's.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { barkLevel, pineTrunk, willowTrunk, plankGeo, postGeo } from './lakefenbark.js';

const _c = new THREE.Color();
const BARK = 0x4e3d34, PINE = 0x2f5a4e, WILLOW = 0x6c8c58, PLANK = 0x8a6a4a, POST = 0x5c4433;

export function lakefenMaterials(/** @type {string | undefined} */ tier) {
  return {
    lvl: barkLevel(tier), // how much of the rock-and-bark pass this device draws (lakefenbark.js)
    paint: litMaterial(0xffffff, { vertexColors: true, roughness: 0.88 }),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }), // lit from inside: the same at any light
  };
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
  if (jitter) _c.offsetHSL(jitter * 0.012, 0, jitter * 0.04);
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** Moves a geometry: scale, roll, pitch, yaw, then to (x, y, z). Returns it. */
export function place(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, { sx = 1, sy = 1, sz = 1, yaw = 0, pitch = 0, roll = 0 } = {}) {
  geo.scale(sx, sy, sz);
  if (roll) geo.rotateZ(roll);
  if (pitch) geo.rotateX(pitch);
  if (yaw) geo.rotateY(yaw);
  geo.translate(x, y, z);
  return geo;
}

/** @typedef {ReturnType<typeof createKit>} Kit */
/** @typedef {ReturnType<typeof lakefenMaterials>} Mats */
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

/** A dark pine: a trunk and three stacked cones. */
export function pine(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, hue = 0) {
  kit.put('bark', M.paint, pineTrunk(x, z, s, M.lvl) ?? paint(place(new THREE.CylinderGeometry(0.16 * s, 0.26 * s, 1.6 * s, 6), x, 0.8 * s, z), BARK));
  [[1.45, 2.0, 2.0], [1.15, 1.8, 3.0], [0.8, 1.6, 3.95]].forEach(([r, h, y], i) => {
    kit.put('leaves', M.paint, paint(place(new THREE.ConeGeometry(r * s, h * s, 8), x, y * s, z, { yaw: hue * 6 + i }), PINE, hue * 2 - 1 + i * 0.4));
  });
}

/** A willow: a short trunk, a soft round crown and a skirt of hanging strands. */
export function willow(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, hue = 0) {
  kit.put('bark', M.paint, willowTrunk(x, z, s, hue, M.lvl) ?? paint(place(new THREE.CylinderGeometry(0.2 * s, 0.34 * s, 2.2 * s, 7), x, 1.1 * s, z, { roll: (hue - 0.5) * 0.16 }), BARK));
  kit.put('leaves', M.paint, paint(place(new THREE.IcosahedronGeometry(1.5 * s, 1), x, 2.9 * s, z, { sy: 0.72, yaw: hue * 6 }), WILLOW, hue * 2 - 1));
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + hue * 6, len = (1.3 + hash01(x, z, i) * 0.8) * s;
    kit.put('leaves', M.paint, paint(place(new THREE.ConeGeometry(0.22 * s, len, 5), x + Math.cos(a) * 1.3 * s, 2.7 * s - len / 2, z + Math.sin(a) * 1.3 * s, { pitch: Math.PI }), WILLOW, hash01(z, x, i) * 2 - 1));
  }
}

/** The jetty: plank by plank on posts, over the declared deck. */
export function jetty(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ J) {
  const w = J.maxX - J.minX, cx = (J.minX + J.maxX) / 2;
  for (let z = J.minZ + 0.2, i = 0; z < J.maxZ; z += 0.42, i++) {
    kit.put('planks', M.paint, plankGeo(M.lvl, cx, 0.015, z, w, 0.36, 0.09, 0, 0.92 + hash01(i, 3, 11) * 0.16, i) ?? paint(place(new THREE.BoxGeometry(w, 0.09, 0.36), cx, 0.06, z), PLANK, hash01(i, 3, 11) * 2 - 1), { noCast: true });
  }
  for (let z = J.minZ + 0.2; z < J.maxZ - 1; z += 2.4) {
    for (const x of [J.minX, J.maxX]) kit.put('posts', M.paint, postGeo(M.lvl, x, z) ?? paint(place(new THREE.CylinderGeometry(0.1, 0.1, 0.7, 6), x, 0.12, z), POST));
  }
}

/** The fen's boardwalk: weathered planks, a little crooked. */
export function boardwalk(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {{ x: number, minZ: number, maxZ: number, w: number }} */ W) {
  for (let z = W.minZ, i = 0; z <= W.maxZ; z += 0.45, i++) {
    kit.put('planks', M.paint, plankGeo(M.lvl, W.x + (hash01(i, 5, 21) - 0.5) * 0.14, 0.015, z, W.w, 0.38, 0.07, (hash01(i, 6, 22) - 0.5) * 0.1, 0.9 + hash01(i, 7, 23) * 0.2, i + 50) ?? paint(place(new THREE.BoxGeometry(W.w, 0.07, 0.38), W.x + (hash01(i, 5, 21) - 0.5) * 0.14, 0.05, z, { yaw: (hash01(i, 6, 22) - 0.5) * 0.1 }), PLANK, hash01(i, 7, 23) * 2 - 1), { noCast: true });
  }
}
