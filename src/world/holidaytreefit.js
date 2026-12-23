// Puts a tree's Winter Lights ON the crown as built. spiralBulbs (holidaytrees.js) climbs a smooth oval (or cone) round the crown's
// table size, but the crowns are lumpy, so bulbs there hang in clear air. Here each bulb keeps its angle and height and moves in or out
// to the outermost leaf triangle that way. One pass over the built scene as the place is dressed: no mesh, no draw, no per-frame work,
// no random number, and the same scene gives the same places. No three.js import (see holidaydecor.js).

/** @typedef {import('three').Mesh} Mesh */
/** @typedef {number[]} Tri nine numbers: three corners, world coordinates */
/** @typedef {{ x: number, z: number, base: number, height: number, crownR: number }} Tree */

const SINK = 0.35; // the bulb's centre stands this share of its radius out of the leaves, so it is half in them

// A leaf mesh (a merged one, or the kit's instanced crowns, read one instance at a time): lit, vertex-coloured (every crown is; plain trunks, limbs and the unlit glows are not), and not our own decor.
const leafy = (/** @type {Mesh & { material: { isMeshBasicMaterial?: boolean }, isInstancedMesh?: boolean }} */ o) => o.isMesh && !!o.geometry?.attributes?.color && !o.material?.isMeshBasicMaterial && !o.userData.holidayDecor;

/** The scene's leaf triangles round each tree: one list a tree, in the trees' order. */
export function crownTriangles(/** @type {import('three').Object3D} */ scene, /** @type {readonly Tree[]} */ trees) {
  const out = trees.map(() => /** @type {Tri[]} */ ([]));
  if (!trees.length) return out;
  scene.updateMatrixWorld(true);
  scene.traverse((node) => {
    const o = /** @type {Parameters<typeof leafy>[0]} */ (node);
    if (!leafy(o)) return;
    const g = o.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const inst = /** @type {import('three').InstancedMesh} */ (/** @type {unknown} */ (o)), many = o.isInstancedMesh ? inst.count : 1;
    const W = o.matrixWorld.elements, put = new Array(16).fill(0);
    for (let q = 0; q < many; q++) {
    if (o.isInstancedMesh) { const I = inst.instanceMatrix.array; for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let v = 0; for (let k = 0; k < 4; k++) v += W[k * 4 + r] * I[q * 16 + c * 4 + k]; put[c * 4 + r] = v; } } else for (let k = 0; k < 16; k++) put[k] = W[k];
    const m = put, s = /** @type {import('three').Sphere} */ (g.boundingSphere);
    const wx = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => m[0] * x + m[4] * y + m[8] * z + m[12];
    const wy = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => m[1] * x + m[5] * y + m[9] * z + m[13];
    const wz = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => m[2] * x + m[6] * y + m[10] * z + m[14];
    const cx = wx(s.center.x, s.center.y, s.center.z), cz = wz(s.center.x, s.center.y, s.center.z);
    const wide = s.radius * Math.max(Math.hypot(m[0], m[1], m[2]), Math.hypot(m[4], m[5], m[6]), Math.hypot(m[8], m[9], m[10]));
    const near = trees.map((t, i) => (Math.hypot(cx - t.x, cz - t.z) < wide + t.crownR + 1 ? i : -1)).filter((i) => i >= 0);
    if (!near.length) continue;
    const p = g.attributes.position, ix = g.index, n = (ix ? ix.count : p.count) / 3;
    for (let f = 0; f < n; f++) {
      /** @type {number[]} */ const tri = [];
      for (let k = 0; k < 3; k++) {
        const v = ix ? ix.getX(f * 3 + k) : f * 3 + k;
        const x = p.getX(v), y = p.getY(v), z = p.getZ(v);
        tri.push(wx(x, y, z), wy(x, y, z), wz(x, y, z));
      }
      const lo = Math.min(tri[1], tri[4], tri[7]), hi = Math.max(tri[1], tri[4], tri[7]);
      for (const i of near) {
        const t = trees[i], reach = t.crownR * 1.5 + 0.5;
        if (hi < t.base - 0.4 || lo > t.base + t.height + 0.6) continue;
        if ([0, 3, 6].every((k) => Math.hypot(tri[k] - t.x, tri[k + 2] - t.z) < reach)) out[i].push(tri);
      }
    }
    }
  });
  return out;
}

// The farthest of the triangles along the ray from (ox, oy, oz) towards the unit (dx, dy, dz), no farther than `max`; 0 for none (Möller-Trumbore, both faces).
function farthest(/** @type {Tri[]} */ tris, /** @type {number} */ ox, /** @type {number} */ oy, /** @type {number} */ oz, /** @type {number} */ dx, /** @type {number} */ dy, /** @type {number} */ dz, /** @type {number} */ max) {
  let best = 0;
  for (const t of tris) {
    const ax = t[3] - t[0], ay = t[4] - t[1], az = t[5] - t[2];
    const bx = t[6] - t[0], by = t[7] - t[1], bz = t[8] - t[2];
    const px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx;
    const det = ax * px + ay * py + az * pz;
    if (Math.abs(det) < 1e-9) continue;
    const sx = ox - t[0], sy = oy - t[1], sz = oz - t[2];
    const u = (sx * px + sy * py + sz * pz) / det;
    if (u < -1e-6 || u > 1 + 1e-6) continue;
    const qx = sy * az - sz * ay, qy = sz * ax - sx * az, qz = sx * ay - sy * ax;
    const v = (dx * qx + dy * qy + dz * qz) / det;
    if (v < -1e-6 || u + v > 1 + 1e-6) continue;
    const d = (bx * qx + by * qy + bz * qz) / det;
    if (d > best && d <= max) best = d;
  }
  return best;
}

/**
 * How far out a light of radius `r` sits at height `y`, angle `a` (x = sin a, z = cos a, as the cones are made) on a little tree of
 * stacked seven-sided cones: half in the widest flat face there. For the decorated trees (holidaydecor.js, holidaybling.js).
 * @param {readonly (readonly number[])[]} skirts each [bottom radius, height, centre height]
 * @param {number} y @param {number} a @param {number} r
 */
export function onSkirts(skirts, y, a, r) {
  const side = (Math.PI * 2) / 7;
  const wide = Math.max(0, ...skirts.map(([rad, h, cy]) => (Math.abs(y - cy) <= h / 2 ? (rad * (cy + h / 2 - y)) / h : 0)));
  return (wide * Math.cos(side / 2)) / Math.cos((((a % side) + side) % side) - side / 2) + SINK * r;
}

/**
 * The bulbs of one tree moved onto its crown's triangles, in the same order (so the lit thirds are as before). A bulb looks out level from
 * the trunk's line at its own height; where that finds no leaves (under or over them, or only the trunk) it looks from the crown's middle
 * towards where it was, and failing that takes the nearest leaf corner. With no triangles (nothing built there) the bulbs stay put.
 * @template {{ x: number, y: number, z: number }} B
 * @param {Tree} t @param {readonly B[]} bulbs @param {Tri[]} tris @param {number} r the bulb's radius
 * @returns {B[]}
 */
export function fitToCrown(t, bulbs, tris, r) {
  if (!tris.length) return [...bulbs];
  const mid = t.base + t.height / 2;
  return bulbs.map((b) => {
    const out = (/** @type {number} */ oy, /** @type {number} */ tx, /** @type {number} */ ty, /** @type {number} */ tz) => {
      const len = Math.hypot(tx, ty, tz) || 1, dx = tx / len, dy = ty / len, dz = tz / len;
      const d = farthest(tris, t.x, oy, t.z, dx, dy, dz, len + 0.8);
      return { d, len, at: { ...b, x: t.x + dx * (d + SINK * r), y: oy + dy * (d + SINK * r), z: t.z + dz * (d + SINK * r) } };
    };
    for (const hit of [() => out(b.y, b.x - t.x, 0, b.z - t.z), () => out(mid, b.x - t.x, b.y - mid, b.z - t.z)]) {
      const h = hit();
      if (h.d > 0.4 * h.len) return h.at;
    }
    let best = Infinity, at = b;
    for (const tri of tris) {
      for (const k of [0, 3, 6]) {
        const d = Math.hypot(tri[k] - b.x, tri[k + 1] - b.y, tri[k + 2] - b.z);
        if (d < best) { best = d; at = { ...b, x: tri[k], y: tri[k + 1], z: tri[k + 2] }; }
      }
    }
    return at;
  });
}
