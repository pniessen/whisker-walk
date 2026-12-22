// REAL TRUNKS for the shared trees (tree() in plants.js): a tapering, slightly leaning trunk that is lobed into root ridges at the foot, with a limb or two
// leaving it under the crown, and bark that differs by kind (furrowed oak, smooth round tree, dark mossy old oak, pale birch with dark marks).
// One BufferGeometry, in the trunk mesh's frame (the mesh sits at y 1, so the foot is local y -1 and the top local +1, as the old cylinder was).
//
// What stays, so nothing built on it moves: the radius at every height from 0.45 m up is exactly the old cylinder's (the cat's height included), the foot
// is no wider than the old 0.35 (inside the 0.5 collider), no vertex leaves the fight camera's trunk cylinder (r 0.35, y 0..2) except a limb, which is
// inside the crown's ellipsoid, and nothing goes under the ground. Pure in (x, z, kind): hash01 only, no Math.random.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

const TAU = Math.PI * 2;
const BIRCH_PALE = [0.56, 0.54, 0.48];
const norm3 = (/** @type {number[]} */ v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/** The trunk's radius (and so the trunk's taper) at world height y: the old cylinder's, linear. @param {string} kind @param {number} y */
export function trunkRadius(kind, y) {
  const rb = kind === 'birch' ? 0.24 : 0.35, rt = kind === 'birch' ? 0.16 : kind === 'old' ? 0.3 : 0.25;
  return rb + (rt - rb) * (y / 2);
}

/** @param {number} x @param {number} z @param {string} kind 'oak' | 'birch' | 'round' | 'old' @param {boolean} [low] */
export function barkTrunkGeometry(x, z, kind, low = false) {
  const birch = kind === 'birch', old = kind === 'old';
  const S = birch ? (low ? 5 : 7) : low ? 6 : 8;
  const ys = low ? [0, 0.3, 0.6, 1.3, 2.0] : [0, 0.2, 0.45, 1.0, 1.55, 2.0];
  const turn = hash01(x, z, 4202) * TAU, bendA = hash01(x, z, 4203) * TAU;
  const ridge = (/** @type {number} */ k) => k === 0 || hash01(x, z, 4210 + k) > 0.4;
  const pos = /** @type {number[]} */ ([]), nor = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  /** A vertex into the pool (the mesh sits at y 1, so the foot is local -1), its index. @param {number[]} p @param {number[]} n @param {number[]} c */
  const vert = (p, n, c) => { pos.push(p[0], p[1] - 1, p[2]); nor.push(n[0], n[1], n[2]); col.push(c[0], c[1], c[2]); return pos.length / 3 - 1; };
  /** One triangle of pool vertices, wound to face the way their normals point. @param {number} a @param {number} b @param {number} c */
  const tri = (a, b, c) => {
    const P = (/** @type {number} */ i, /** @type {number} */ k) => pos[i * 3 + k], N = (/** @type {number} */ k) => nor[a * 3 + k] + nor[b * 3 + k] + nor[c * 3 + k];
    const e1 = [P(b, 0) - P(a, 0), P(b, 1) - P(a, 1), P(b, 2) - P(a, 2)], e2 = [P(c, 0) - P(a, 0), P(c, 1) - P(a, 1), P(c, 2) - P(a, 2)];
    const g = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (g[0] * N(0) + g[1] * N(1) + g[2] * N(2) < 0) idx.push(a, c, b); else idx.push(a, b, c);
  };
  /** The trunk's axis at height y: a slight lean that starts above the cat's height. */
  const axis = (/** @type {number} */ y) => { const s = 0.03 * Math.min(1, Math.max(0, (y - 0.5) / 1.5)); return [Math.cos(bendA) * s, Math.sin(bendA) * s]; };
  const bark = (/** @type {number} */ row, /** @type {number} */ k) => {
    const j = 0.93 + 0.14 * hash01(x, z, 4230 + row * 9 + k), foot = [0.62, 0.8, 0.95, 1, 1, 1][low ? [0, 1, 2, 4, 5][row] : row] ?? 1;
    if (birch) {
      const c0 = Math.floor(hash01(x, z, 4232) * S), dark = (row === 2 && (k === c0 || (k === (c0 + 1) % S && hash01(x, z, 4233) < 0.6))) || (row === 4 && (k === (c0 + 3) % S || (k === (c0 + 4) % S && hash01(x, z, 4234) < 0.5)));
      const f = dark ? 0.09 : row === 0 ? 0.5 : 1, pale = dark ? [1, 1, 1] : BIRCH_PALE;
      return [f * pale[0], f * pale[1], f * pale[2]];
    }
    const furrow = k % 2 === 0 ? 1 : 0.78, m = old ? [0.78, 0.95, 0.66] : [1, 1, 1], mossy = old ? Math.max(0, 1 - row / 2) : 0; // an old oak greens at the foot
    return [furrow * j * foot * (m[0] * mossy + (1 - mossy)), furrow * j * foot * (m[1] * mossy + (1 - mossy)), furrow * j * foot * (m[2] * mossy + (1 - mossy))];
  };
  // the rings: the foot is lobed into root ridges (valleys pinched in), the lobing gone by 0.45 m
  const rings = ys.map((y, row) => {
    const lobe = Math.max(0, 1 - y / 0.45), a = axis(y);
    return Array.from({ length: S }, (_, k) => {
      const ang = turn + (k / S) * TAU, r = trunkRadius(kind, y) * (1 - (ridge(k) ? 0 : 0.34) * lobe) * (birch ? 1 : 1 - 0.04 * lobe);
      const p = [a[0] + Math.cos(ang) * r, y, a[1] + Math.sin(ang) * r];
      return vert(p, norm3([Math.cos(ang), 0.15 * (1 - row / ys.length), Math.sin(ang)]), bark(row, k));
    });
  });
  for (let i = 0; i < rings.length - 1; i++) {
    for (let k = 0; k < S; k++) {
      const a = rings[i][k], b = rings[i][(k + 1) % S], c = rings[i + 1][k], d = rings[i + 1][(k + 1) % S];
      tri(a, c, b);
      tri(b, c, d);
    }
  }
  // limbs: leave the trunk under the crown and reach out and up into it (inside the crown's occluder, so the fight camera needs no change)
  const nLimbs = birch ? 0 : low ? 1 : old ? 3 : 2, a0 = hash01(x, z, 4204) * TAU;
  for (let i = 0; i < nLimbs; i++) {
    const a = a0 + (i / nLimbs) * TAU + (hash01(x, z, 4240 + i) - 0.5) * 0.7, y0 = 0.95 + 0.2 * hash01(x, z, 4250 + i), reach = 0.5 + 0.25 * hash01(x, z, 4260 + i);
    const base = axis(y0), ca = Math.cos(a), sa = Math.sin(a);
    const path = [[base[0], y0, base[1]], [base[0] + ca * reach * 0.5, y0 + 0.4, base[1] + sa * reach * 0.5], [base[0] + ca * reach, y0 + 0.78, base[1] + sa * reach]];
    const sides = 4, r0 = old ? 0.15 : 0.13;
    const lr = path.map((p, j) => {
      const t = j / (path.length - 1), r = r0 * (1 - 0.65 * t), tdir = norm3([path[Math.min(2, j + 1)][0] - path[Math.max(0, j - 1)][0], path[Math.min(2, j + 1)][1] - path[Math.max(0, j - 1)][1], path[Math.min(2, j + 1)][2] - path[Math.max(0, j - 1)][2]]);
      const u = norm3([-tdir[2], 0, tdir[0]]), w = [tdir[1] * u[2] - tdir[2] * u[1], tdir[2] * u[0] - tdir[0] * u[2], tdir[0] * u[1] - tdir[1] * u[0]];
      return Array.from({ length: sides }, (_, k) => {
        const q = (k / sides) * TAU, cs = Math.cos(q), sn = Math.sin(q), nn = [u[0] * cs + w[0] * sn, u[1] * cs + w[1] * sn, u[2] * cs + w[2] * sn];
        const g = 0.72 + 0.1 * t;
        return vert([p[0] + nn[0] * r, p[1] + nn[1] * r, p[2] + nn[2] * r], nn, [g, g, g]);
      });
    });
    for (let j = 0; j < lr.length - 1; j++) {
      for (let k = 0; k < sides; k++) {
        const a1 = lr[j][k], b1 = lr[j][(k + 1) % sides], c1 = lr[j + 1][k], d1 = lr[j + 1][(k + 1) % sides];
        tri(a1, c1, b1);
        tri(b1, c1, d1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (birch) geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); // only the birch is vertex-coloured, as before: the bark of the others is the material's, so the limb a world adds beside a trunk (the Moor's hawthorn) merges with it as it did (mergeprops.js)
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  geo.computeBoundingBox();
  return geo;
}
