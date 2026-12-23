// STAR OBSERVATORY: THE DRAWING KIT. Pieces are painted one colour each (vertex colours), gathered into named buckets and merged: one mesh per bucket. No canvas, no Math.random.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';

const _c = new THREE.Color();

/** A geometry painted one colour (non-indexed, with position, normal and colour so any two merge). */
export function paint(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  g.deleteAttribute('uv');
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  _c.setHex(hex);
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** Moves a geometry: scale, then roll, pitch, yaw, then to (x, y, z). Returns it. */
export function place(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, { sx = 1, sy = 1, sz = 1, yaw = 0, pitch = 0, roll = 0 } = {}) {
  geo.scale(sx, sy, sz);
  if (roll) geo.rotateZ(roll);
  if (pitch) geo.rotateX(pitch);
  if (yaw) geo.rotateY(yaw);
  geo.translate(x, y, z);
  return geo;
}

/** `add(key, geometry, hex)` gathers; `meshes()` makes one mesh per key, lit, or glowing (`glow`: its own colour whatever the light). */
export function createKit(/** @type {string} */ prefix) {
  const buckets = new Map();
  return {
    add(/** @type {string} */ key, /** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex, { noCast = false, glow = false } = {}) {
      let b = buckets.get(key);
      if (!b) buckets.set(key, (b = { key, noCast, glow, geos: [] }));
      b.geos.push(paint(geo, hex));
    },
    meshes() {
      return [...buckets.values()].map((b) => {
        const mat = b.glow ? new THREE.MeshBasicMaterial({ vertexColors: true }) : litMaterial(0xffffff, { vertexColors: true, roughness: 0.85 });
        const m = new THREE.Mesh(mergeGeometries(b.geos), mat);
        m.name = `${prefix}:${b.key}`;
        m.castShadow = !b.noCast && !b.glow;
        m.receiveShadow = !b.glow;
        Object.assign(m.userData, { noContactShadow: true, noMerge: true, noCast: !m.castShadow }); // noCast: the shadow pass and the caster budget read it
        return m;
      });
    },
  };
}
