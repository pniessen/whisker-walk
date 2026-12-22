// =============================================================================
// THE TREEHOUSE VILLAGE: THE FOREST RIM'S TREES, round two of the big-plants pass (2026-12-22). The rim keeps its tall trunks (about 5 m of bare wood a metre of scale, then the crown); what changed is how
// they are drawn, for EVERY rim tree alike (four seeded shapes, built once, stamped by treehousenature.js into the village's own merged buckets, so a tree has its crown on every setting):
//   * the trunk is eight-sided with furrowed bark (ridges and troughs alternate round it, dark in the troughs, paler on the ridge), a flare into the ground, moss on its low shady side, and the colour
//     warming and thinning toward the top; three buttress roots creep out and dive into the soil;
//   * two or three limbs fork off high up, each carrying a CLUSTER of leaf lumps (a big one, a smaller one hanging lower on the outer side) instead of one boulder, with the trunk's leader running up into
//     the crown's top lump, so branches show through the gaps between the clusters;
//   * every leaf lump is faceted (each face its own shade, lighter toward the sky, darker underneath), and a few drooping leaf tips hang from the edges; a tree in two has autumn tints.
// Every shape is closed or ends inside something (the trunk's foot below the ground, its leader inside the top lump). Seeded (mulberry32), no clock, no Math.random, no text, no collider, no new mesh.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../rng.js';
import * as P from './treehouseplan.js';

/** @typedef {() => number} Rng */
const L = P.TREE_LOOK;
const GREENS = Object.freeze([L.leaf, L.leafLight, L.leafDark]);
const AUTUMN = Object.freeze([0xd9a040, 0xc8683a, 0xe8c85a, 0xb8512e]);
const MOSS = 0x5f7a3a;
const SEEDS = Object.freeze([0x74726531, 0x74726532, 0x74726533, 0x74726534]);

/** Finish a non-indexed geometry: normals, an empty uv (the village's merged buckets all carry one) and a colour per vertex. */
function finish(/** @type {number[]} */ pos, /** @type {number[]} */ col) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
}

/**
 * A round limb of rings { x, y, z, r }: `sides` sides, wound outward. With `bark` the sides alternate ridge and trough (the ridge pushed out and pale, the trough pushed in and dark),
 * and `mossBelow` greens the low rings on the side facing +x/+z. Colour runs from `a` (the foot) to `b` (the tip).
 */
function limb(/** @type {{ x: number, y: number, z: number, r: number }[]} */ pts, /** @type {number} */ sides, /** @type {number} */ a, /** @type {number} */ b, /** @type {Rng | null} */ bark, mossBelow = 0) {
  const pos = /** @type {number[]} */ ([]); const col = /** @type {number[]} */ ([]);
  const ca = new THREE.Color(a); const cb = new THREE.Color(b); const cm = new THREE.Color(MOSS);
  const rings = pts.map((p, i) => {
    const q = pts[Math.max(0, i - 1)]; const n = pts[Math.min(pts.length - 1, i + 1)];
    const d = new THREE.Vector3(n.x - q.x, n.y - q.y, n.z - q.z).normalize();
    const ref = Math.abs(d.z) < 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
    const u = new THREE.Vector3().crossVectors(d, ref).normalize();
    const v = new THREE.Vector3().crossVectors(d, u).normalize();
    const base = new THREE.Color().copy(ca).lerp(cb, i / Math.max(1, pts.length - 1));
    const ring = [];
    for (let j = 0; j < sides; j++) {
      const t = (j / sides) * Math.PI * 2;
      const ridge = j % 2 === 0;
      const k = bark ? (ridge ? 1.07 : 0.9) * (0.96 + bark() * 0.08) : 1;
      const c = base.clone().multiplyScalar(bark ? (ridge ? 1.12 : 0.8) : 1);
      if (mossBelow && p.y < mossBelow && Math.cos(t) + Math.sin(t) > 0.5) c.lerp(cm, 0.55 * (1 - Math.max(0, p.y) / mossBelow));
      ring.push({ at: new THREE.Vector3(p.x, p.y, p.z).addScaledVector(u, Math.cos(t) * p.r * k).addScaledVector(v, Math.sin(t) * p.r * k), c });
    }
    return ring;
  });
  const put = (/** @type {{ at: import('three').Vector3, c: import('three').Color }} */ e) => { pos.push(e.at.x, e.at.y, e.at.z); col.push(Math.min(1, e.c.r), Math.min(1, e.c.g), Math.min(1, e.c.b)); };
  for (let i = 0; i + 1 < rings.length; i++) {
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides;
      const A = rings[i]; const B = rings[i + 1];
      put(A[j]); put(A[k]); put(B[j]);
      put(A[k]); put(B[k]); put(B[j]);
    }
  }
  return finish(pos, col);
}

/** A faceted leaf lump (20 faces): corners pushed in and out the same for the same corner (so it stays closed), each face its own shade, lighter on top, darker underneath. */
function leafLump(/** @type {Rng} */ rng, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, /** @type {number} */ hex, /** @type {number} */ yaw) {
  const g = new THREE.IcosahedronGeometry(1, 0);
  const p = g.attributes.position;
  const push = new Map();
  const base = new THREE.Color(hex);
  const mat = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), new THREE.Vector3(rx, ry, rz));
  const pos = /** @type {number[]} */ ([]); const col = /** @type {number[]} */ ([]);
  const v = new THREE.Vector3();
  for (let f = 0; f < p.count; f += 3) {
    const shade = 0.93 + rng() * 0.14;
    for (let c = 0; c < 3; c++) {
      const i = f + c;
      const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
      if (!push.has(key)) push.set(key, 0.74 + rng() * 0.46);
      const s = push.get(key);
      v.set(p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s);
      const up = 0.82 + 0.34 * ((v.y + 1) / 2);
      v.applyMatrix4(mat);
      pos.push(v.x, v.y, v.z);
      col.push(Math.min(1, base.r * up * shade), Math.min(1, base.g * up * shade), Math.min(1, base.b * up * shade));
    }
  }
  return finish(pos, col);
}

/** A drooping leaf tip: a small four-sided cone hanging point down. */
function tip(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ len, /** @type {number} */ hex) {
  const g = new THREE.ConeGeometry(r, len, 4, 1, false).toNonIndexed();
  g.rotateX(Math.PI);
  g.translate(x, y - len / 2, z);
  const c = new THREE.Color(hex); const n = g.attributes.position.count; const col = [];
  for (let i = 0; i < n; i++) col.push(c.r, c.g, c.b);
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

const cache = new Map();
/** Tree shape `i` (0 to 3): { wood, crown } at the origin, the foot in the ground, the crown about 7 m up (the stamp scales it by the tree's own size). Built once, shared. */
export function buildTree(/** @type {number} */ i) {
  if (cache.has(i)) return cache.get(i);
  const rng = mulberry32(SEEDS[i]);
  const lean = (rng() - 0.5) * 0.7; const leanZ = (rng() - 0.5) * 0.5;
  const at = (/** @type {number} */ y) => { const k = (y / 5.1) ** 1.5; return { x: lean * k, z: leanZ * k }; };
  const ring = (/** @type {number} */ y, /** @type {number} */ r) => ({ ...at(Math.max(0, y)), y, r }); // (x, z) first: the spread is overridden by the plain y and r
  const wood = [limb([ring(-0.14, 0.86), ring(0.25, 0.6), ring(1.3, 0.44), ring(2.6, 0.35), ring(3.9, 0.27), ring(5.1, 0.17)], 8, L.trunkDark, 0x8a6a48, mulberry32(SEEDS[i] ^ 0x5bd1), 1.2)];
  for (let r = 0; r < 3; r++) { // three buttress roots, wide and low, diving into the soil
    const a = r * 2.09 + rng() * 0.6;
    wood.push(limb([{ x: Math.cos(a) * 0.3, y: 0.55, z: Math.sin(a) * 0.3, r: 0.2 }, { x: Math.cos(a) * 0.75, y: 0.14, z: Math.sin(a) * 0.75, r: 0.14 }, { x: Math.cos(a) * 1.25, y: -0.08, z: Math.sin(a) * 1.25, r: 0.08 }], 3, L.trunk, L.trunkDark, null));
  }
  const forks = 2 + (i % 2);
  const crown = [];
  const autumn = i === 1 || i === 3;
  const green = () => GREENS[Math.floor(rng() * 3)];
  for (let f = 0; f < forks; f++) { // each limb forks off high up and carries a cluster of two lumps
    const a = (f / forks) * 6.28 + rng() * 1.2; const y0 = 3.0 + rng() * 0.9; const out = 1.2 + rng() * 0.7;
    const o = at(y0);
    const t = { x: o.x + Math.cos(a) * out, y: y0 + 1.5 + rng() * 0.5, z: o.z + Math.sin(a) * out };
    wood.push(limb([{ x: o.x, y: y0, z: o.z, r: 0.17 }, { x: o.x + Math.cos(a) * out * 0.5, y: y0 + 0.7, z: o.z + Math.sin(a) * out * 0.5, r: 0.12 }, { ...t, r: 0.06 }], 4, L.trunk, L.trunkDark, null));
    const tint = autumn && f % 2 === 1;
    const hex = tint ? AUTUMN[Math.floor(rng() * AUTUMN.length)] : green();
    const rx = 0.95 + rng() * 0.4;
    crown.push(leafLump(rng, t.x, t.y + 0.7, t.z, rx, rx * (0.6 + rng() * 0.2), rx * (0.85 + rng() * 0.25), hex, rng() * 6.28));
    const r2 = rx * 0.62; const b = a + 0.7 + rng() * 0.8;
    crown.push(leafLump(rng, t.x + Math.cos(b) * rx * 0.85, t.y + 0.05, t.z + Math.sin(b) * rx * 0.85, r2, r2 * 0.7, r2, tint ? hex : L.leafDark, rng() * 6.28));
    const r3 = rx * 0.45; const c3 = b + 2.4 + rng();
    crown.push(leafLump(rng, t.x + Math.cos(c3) * rx * 0.7, t.y + rx * 0.5, t.z + Math.sin(c3) * rx * 0.7, r3, r3 * 0.75, r3, L.leafLight, rng() * 6.28)); // a small sunny lump on the upper side
    if (f % 2 === 0) crown.push(tip(t.x + Math.cos(a + 2) * rx * 0.8, t.y + 0.3, t.z + Math.sin(a + 2) * rx * 0.8, 0.24, 0.65 + rng() * 0.35, tint ? hex : L.leafDark));
  }
  const top = at(5.1);
  crown.push(leafLump(rng, top.x, 6.1, top.z, 1.05, 0.7, 1.05, L.leafLight, 0)); // the sunny top, the trunk's leader ends inside it
  crown.push(leafLump(rng, top.x - 0.5, 5.5, top.z + 0.45, 0.8, 0.5, 0.8, autumn ? AUTUMN[i % 4] : L.leaf, 1));
  const v = { wood: mergeGeometries(wood), crown: mergeGeometries(crown) };
  cache.set(i, v);
  return v;
}
