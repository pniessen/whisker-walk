import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// The Docks dressing's shared painting helpers, kept apart so docksskyline.js and docksdressing.js can both import them (no cycle).

// builder.js's private hash01, copied: a pure function of its arguments.
export function hash01(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ salt) {
  const h = Math.sin(x * 12.9898 + z * 78.233 + salt * 37.719) * 43758.5453;
  return h - Math.floor(h);
}

// A per-vertex `color` for geo (made non-indexed first, so every triangle owns
// its three vertices). `jitter` shades each triangle by up to ±jitter, from
// hash01, so a heap of one colour still reads as many pieces. The `uv` goes:
// no dressing material has a map, and every part dropping it keeps the
// attribute sets mergeGeometries needs in step.
export function paint(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex, jitter = 0) {
  let g = geo;
  if (g.index) {
    g = geo.toNonIndexed();
    geo.dispose();
  }
  g.deleteAttribute('uv');
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  const _c = new THREE.Color(hex);
  for (let v = 0; v < n; v += 3) {
    const f = jitter ? 1 + jitter * (2 * hash01(v, n, 3.7) - 1) : 1;
    for (let k = 0; k < 3 && v + k < n; k++) {
      col[(v + k) * 3] = _c.r * f;
      col[(v + k) * 3 + 1] = _c.g * f;
      col[(v + k) * 3 + 2] = _c.b * f;
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// One geometry out of many painted parts (all non-indexed, all with the same
// attributes). The parts are disposed.
export function mergeParts(/** @type {import('../types/docksdressing.js').Parts} */ parts) {
  const g = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

export function dressingMaterial({ roughness, metalness = 0, emissive } = /** @type {{ roughness?: number, metalness?: number, emissive?: number }} */ ({})) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: roughness ?? 0.85, metalness });
  if (emissive !== undefined) m.emissive.set(emissive);
  return m;
}

export const lerpHex = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();

// Triangles out of [x, y, z] points, each turned to face `out` (so a hull
// built by hand needs no winding bookkeeping), painted `hex`.
export function facing(/** @type {import('../types/docksdressing.js').Face[]} */ tris, /** @type {number} */ hex, jitter = 0) {
  const pos = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (const [p0, p1, p2, out] of tris) {
    a.fromArray(p0); b.fromArray(p1); c.fromArray(p2);
    n.subVectors(b, a).cross(c.clone().sub(a));
    if (n.x * out[0] + n.y * out[1] + n.z * out[2] < 0) pos.push(...p0, ...p2, ...p1);
    else pos.push(...p0, ...p1, ...p2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return paint(g, hex, jitter);
}

// A quad (corners in order round its edge) as two triangles facing `out`.
export const quad = (/** @type {import('../types/docksdressing.js').Face[]} */ list, /** @type {import('../types/docksdressing.js').Pt} */ p, /** @type {import('../types/docksdressing.js').Pt} */ q, /** @type {import('../types/docksdressing.js').Pt} */ r, /** @type {import('../types/docksdressing.js').Pt} */ s, /** @type {import('../types/docksdressing.js').Pt} */ out) => { list.push([p, q, r, out], [p, r, s, out]); };

