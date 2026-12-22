import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { Tris, lin } from './dressing.js';

// =============================================================================
// The Moor beauty pass: rock and bark (the TEXTURE of what stands there).
// The High Tor (round two: the four tors keep their old boulder stacks) was smooth grey lumps (three dodecahedra, and
// a seven-sided cylinder). Real moorland granite tors are stacks of thick,
// level-bedded slabs, split by vertical joints, with a worn, rounded top edge
// to every slab, a damp dark foot, grey-green moss on the shaded side, and the
// pale and yellow-green crusts of map lichen on the open faces. This builds
// that skin: ONE merged mesh ('moor-rb:rock', one draw call, at most 2,500
// triangles, no collider, no light, no motion: reduced motion is the same still
// frame) of slabs that stand just outside each old rock, so the old rock is
// wholly inside and the colliders and the perch heights (the tops) are not
// touched. The slabs read the old rock's real outline with rays, so each one
// covers it with no gap and no sliver of the old grey showing through.
// Seeded only (hash01): the same rock every walk, both co-walkers. LOW keeps
// the slabs with half the sides and no lichen; LITE (bare) draws none.
// =============================================================================

export const ROCK = Object.freeze({ mesh: 'moor-rb:rock', triangles: 2500 });

/** @param {unknown} quality what the world's build was given: a tier name or a tier record */
export function tierLevel(quality) {
  const q = /** @type {{ name?: string, bare?: boolean, rung?: number, shadows?: boolean } | string | null | undefined} */ (quality);
  const name = typeof q === 'string' ? q : q?.name;
  if (name === 'lite' || (typeof q === 'object' && q && (q.bare === true || (q.rung ?? 0) >= 7))) return 0;
  return name === 'low' || (typeof q === 'object' && q && (q.shadows === false || (q.rung ?? 0) >= 3)) ? 0.5 : 1;
}

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sm = (/** @type {number} */ t) => t * t * (3 - 2 * t);
/** Smooth value noise in 0..1. */
function noise(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = sm(x - ix), fy = sm(y - iy), fz = sm(z - iz);
  const h = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => hash01(ix + a, iz + c, (iy + b) * 7 + 3);
  const l = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;
  return l(l(l(h(0, 0, 0), h(1, 0, 0), fx), l(h(0, 0, 1), h(1, 0, 1), fx), fz), l(l(h(0, 1, 0), h(1, 1, 0), fx), l(h(0, 1, 1), h(1, 1, 1), fx), fz), fy);
}

const GRANITE = lin(0x96969a), GRANITE_PALE = lin(0xaeaeb0), GRANITE_WARM = lin(0x9e9890), DARK = lin(0x2a2926);
const MOSS = lin(0x4d6330), MOSS_GREY = lin(0x6f7c55);
const LICHEN = [lin(0x8c9042), lin(0x9ea68c), lin(0xaeb49f), lin(0xa87a30)];
/** @type {(a: number[], b: number[], t: number) => number[]} */
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** @typedef {(y: number, th: number) => number} Envelope */
/** How far the old rock's surface stands from its axis at height y, looking out along th (0 when the ray misses): read by a ray from outside. */
function envelope(/** @type {THREE.Mesh} */ mesh, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ reach) {
  const rc = new THREE.Raycaster(), o = new THREE.Vector3(), d = new THREE.Vector3();
  rc.near = 0; rc.far = reach;
  return (/** @type {number} */ y, /** @type {number} */ th) => {
    o.set(cx + Math.cos(th) * reach, y, cz + Math.sin(th) * reach);
    d.set(-Math.cos(th), 0, -Math.sin(th));
    rc.set(o, d);
    const hit = rc.intersectObject(mesh, false)[0];
    return hit ? reach - hit.distance : 0;
  };
}

/**
 * One rock's slabs.
 * @param {Tris} T
 * @param {Tris} L the lichen and moss patches
 * @param {{ id: number, cx: number, cz: number, h: number, env: Envelope, sides: number, patches: boolean, capOver: number, layers: number }} o
 */
function slabs(T, L, { id, cx, cz, h, env, sides, patches, capOver, layers }) {
  // thicknesses: uneven, each between 0.7 and 1.3 of the mean, summing to h
  const weights = Array.from({ length: layers }, (_, i) => 0.7 + 0.6 * hash01(id, i, 11));
  const total = weights.reduce((a, b) => a + b, 0);
  const cum = [0];
  for (const w of weights) cum.push(cum[cum.length - 1] + w);
  let y0 = -0.07;
  for (let i = 0; i < layers; i++) {
    const last = i === layers - 1;
    const y1 = last ? h : -0.07 + ((h + 0.07) * cum[i + 1]) / total;
    const top = y1;
    const ys = [y0 + 0.03, (y0 + top) / 2, top - 0.02];
    // a ring of radii at the bottom and at the top of this slab, each wide enough to cover the old rock over the whole span
    const half = Math.PI / sides, needs = /** @type {number[]} */ ([]), ring = /** @type {number[]} */ ([]), jag = /** @type {number[]} */ ([]);
    const lean = (hash01(id, i, 12) - 0.5) * 0.1, leanA = hash01(id, i, 13) * Math.PI * 2;
    const rot = hash01(id, i, 14) * Math.PI * 2;
    const thk = (/** @type {number} */ k) => rot + ((k + (hash01(id * 13 + k, i, 20) - 0.5) * 0.7) / sides) * Math.PI * 2; // the corners are not evenly spaced
    for (let k = 0; k < sides; k++) {
      const th = thk(k);
      let r = 0;
      for (const y of ys) for (const dth of [-1.6, -0.8, 0, 0.8, 1.6]) r = Math.max(r, env(y, th + dth * half * 0.5));
      const need = (r > 0 ? r : 0.3) / Math.cos(half * 1.4) + 0.012 + Math.abs(lean); // the least that still covers the old rock
      r = need + 0.04 + 0.1 * hash01(id * 31 + k, i, 15) + (last ? capOver : 0);
      needs.push(need);
      const notch = hash01(id * 17 + k, i, 16) < 0.3;
      jag.push(notch ? 1 : 0);
      ring.push(notch ? Math.max(need, r - 0.09) : r);
    }
    const th0 = thk;
    const px = (/** @type {number} */ k, /** @type {number} */ s) => cx + Math.cos(leanA) * lean + Math.cos(th0(k)) * ring[k] * s;
    const pz = (/** @type {number} */ k, /** @type {number} */ s) => cz + Math.sin(leanA) * lean + Math.sin(th0(k)) * ring[k] * s;
    const tone = hash01(id, i, 17);
    const mossy = hash01(id, i, 18);
    const baseCol = mix(mix(GRANITE, GRANITE_PALE, tone), GRANITE_WARM, hash01(id, i, 19) < 0.3 ? 0.5 : 0);
    const chamfer = 0.06, yTop = top, yEdge = top - chamfer;
    /** colour of a slab-side point: darker low down, a damp mossy foot, moss on the shaded side, crumbs of lichen */
    const side = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ nx, /** @type {number} */ nz, /** @type {number} */ k, /** @type {number} */ f) => {
      const shade = clamp01(0.5 + 0.5 * (nx + nz) / 1.414);
      let c = mix(baseCol, DARK, 0.38 * (1 - f) * (1 - f)); // the joint's own shadow under every slab
      c = mix(c, DARK, Math.min(0.9, (jag[k] ? 0.75 : 0) + (hash01(id * 91 + k, i, 44) > 0.6 ? 0.3 : 0))); // vertical joints and rain streaks
      c = c.map((v) => v * (0.76 + 0.46 * ftone) * (0.9 + 0.2 * noise(x * 3.1, y * 2.6, z * 3.1)));
      const foot = clamp01(1 - (y + 0.07) / 0.4);
      const n = noise(x * 1.5 + 5, y * 1.3, z * 1.5);
      const ledge = clamp01((f - 0.9) / 0.1) * clamp01(n * 1.6 + shade * 0.4 + mossy * 0.3 - 0.6); // faces stay grey: green only at the foot and in a thin band under each ledge top
      const m = Math.max(clamp01((foot * 1.3 + n * 0.3 - 0.4) * 1.6) * (foot > 0 ? 1 : 0), ledge * 0.7);
      return mix(c, mix(MOSS, MOSS_GREY, n), clamp01(m) * 0.85);
    };
    let ftone = 0.5;
    for (let k = 0; k < sides; k++) {
      const k2 = (k + 1) % sides;
      ftone = hash01(id * 57 + k, i, 41);
      const ax = px(k, 1), az = pz(k, 1), bx = px(k2, 1), bz = pz(k2, 1);
      // an inset bottom: the slab sits a little under the one below, so no gap shows
      // (weathering undercuts the joints: the foot of a slab is drawn in by 3 to 12 per cent, so each ledge throws its own shadow)
      const sA = Math.min(1, Math.max(0.88 + 0.09 * hash01(id * 3 + k, i, 43), needs[k] / ring[k])), sB = Math.min(1, Math.max(0.88 + 0.09 * hash01(id * 3 + k2, i, 43), needs[k2] / ring[k2]));
      const ibxA = (/** @type {number} */ x, /** @type {number} */ c) => c + (x - c) * sA, ibxB = (/** @type {number} */ x, /** @type {number} */ c) => c + (x - c) * sB;
      const yb = y0 - 0.03, ye = yEdge;
      // outward normal of the face (away from the axis)
      const mx = (ax + bx) / 2 - cx, mz = (az + bz) / 2 - cz, ml = Math.hypot(mx, mz) || 1;
      const out = [mx / ml, 0, mz / ml];
      const A0 = [ibxA(ax, cx), yb, ibxA(az, cz)], B0 = [ibxB(bx, cx), yb, ibxB(bz, cz)], A1 = [ax, ye, az], B1 = [bx, ye, bz];
      const cA0 = side(A0[0], A0[1], A0[2], out[0], out[2], k, 0), cB0 = side(B0[0], B0[1], B0[2], out[0], out[2], k2, 0);
      const cA1 = side(A1[0], A1[1], A1[2], out[0], out[2], k, 1), cB1 = side(B1[0], B1[1], B1[2], out[0], out[2], k2, 1);
      tri(T, A0, B0, B1, cA0, cB0, cB1, out);
      tri(T, A0, B1, A1, cA0, cB1, cA1, out);
      // the worn top edge: a chamfer in toward the top
      const ci = (/** @type {number} */ x, /** @type {number} */ c, /** @type {number} */ o) => { const d = Math.hypot(x - c, o) || 1; return c + (x - c) * Math.max(0.3, (d - chamfer) / d); };
      const A2 = [ci(ax, cx, az - cz), yTop, ci(az, cz, ax - cx)], B2 = [ci(bx, cx, bz - cz), yTop, ci(bz, cz, bx - cx)];
      const up = [out[0] * 0.55, 0.83, out[2] * 0.55];
      const pale = (/** @type {number[]} */ c) => c.map((v) => v * 1.12);
      tri(T, A1, B1, B2, pale(cA1), pale(cB1), pale(cB1), up);
      tri(T, A1, B2, A2, pale(cA1), pale(cB1), pale(cA1), up);
      // the top face: a fan to the middle
      const topC = mix(baseCol, GRANITE_PALE, 0.5).map((v) => v * 1.05);
      const mid = [cx + Math.cos(leanA) * lean, yTop, cz + Math.sin(leanA) * lean];
      tri(T, A2, B2, mid, topC, topC, topC, [0, 1, 0]);
    }
    // patches of lichen and moss: round crusts on the top face of a ledge, and a few on the open faces
    if (patches) {
      const caps = last ? 3 : 1;
      for (let q = 0; q < caps; q++) {
        const k = Math.floor(hash01(id * 5 + q, i, 21) * sides), k2 = (k + 1) % sides;
        const f = 0.35 + 0.4 * hash01(id, i * 7 + q, 22);
        // a ledge shows only near its rim (the slab above stands back from it): a crust there is small; the top of the rock is open, so its cushions are bigger
        const rim = last ? 0.15 + 0.5 * hash01(id, i * 3 + q, 35) : 0.86;
        const rr = last ? 0.22 + 0.2 * hash01(id, i * 3 + q, 23) : 0.07 + 0.07 * hash01(id, i * 3 + q, 23);
        const dx = cx + Math.cos(leanA) * lean + (px(k, 1) * (1 - f) + px(k2, 1) * f - cx - Math.cos(leanA) * lean) * rim;
        const dz = cz + Math.sin(leanA) * lean + (pz(k, 1) * (1 - f) + pz(k2, 1) * f - cz - Math.sin(leanA) * lean) * rim;
        const kind = hash01(id * 3 + q, i, 24);
        patch(L, [dx, yTop + 0.012, dz], [0, 1, 0], rr, 1, kind < 0.55 ? (kind < 0.3 ? MOSS : MOSS_GREY) : LICHEN[kind < 0.75 ? 1 : kind < 0.9 ? 0 : 2], id * 100 + i * 10 + q);
      }
      const faces = 0; // round two: the faces stay grey, no crusts on them
      for (let q = 0; q < faces; q++) {
        const k = Math.floor(hash01(id * 7 + q, i, 25) * sides), k2 = (k + 1) % sides;
        const ax = px(k, 1), az = pz(k, 1), bx = px(k2, 1), bz = pz(k2, 1);
        const mx = (ax + bx) / 2 - cx, mz = (az + bz) / 2 - cz, ml = Math.hypot(mx, mz) || 1;
        const out = [mx / ml, 0, mz / ml];
        const faceH = yEdge - (y0 - 0.03), faceW = Math.hypot(bx - ax, bz - az);
        // a crust must lie wholly inside its face: at most half the face's height, and clear of both corners (its flecks reach 1.95 times its width)
        const rr = Math.min(0.12 + 0.1 * hash01(id, i * 11 + q, 29), 0.5 * faceH, 0.22 * faceW);
        const lim = Math.max(0, 0.5 - (2 * rr) / faceW);
        const f = 0.5 + (hash01(id, i * 5 + q, 26) - 0.5) * 2 * lim;
        const yy = y0 - 0.03 + faceH * (0.5 + 0.1 * (hash01(id, i * 9 + q, 27) - 0.5));
        const kind = hash01(id * 5 + q, i, 28);
        // the face leans (its foot is drawn in, see sA above): the crust lies on the leaning plane, not on a vertical one
        const sM = (Math.min(1, Math.max(0.88 + 0.09 * hash01(id * 3 + k, i, 43), needs[k] / ring[k])) + Math.min(1, Math.max(0.88 + 0.09 * hash01(id * 3 + k2, i, 43), needs[k2] / ring[k2]))) / 2, t = (yy - (y0 - 0.03)) / faceH, sAt = sM + (1 - sM) * t;
        const rm = Math.hypot((ax + bx) / 2 - cx, (az + bz) / 2 - cz), lean2 = -(1 - sM) * rm / faceH, ln = Math.hypot(1, lean2);
        const nT = [out[0] / ln, lean2 / ln, out[2] / ln];
        const pxy = [cx + (ax * (1 - f) + bx * f - cx) * sAt, cz + (az * (1 - f) + bz * f - cz) * sAt];
        patch(L, [pxy[0] + nT[0] * 0.014, yy + nT[1] * 0.014, pxy[1] + nT[2] * 0.014], nT, rr, 0.4, LICHEN[kind < 0.5 ? 0 : kind < 0.85 ? 1 : 2], id * 100 + i * 10 + 5 + q);
      }
    }
    y0 = y1 - 0.03;
  }
}

/** A triangle with a flat normal (the low-poly look) and a colour at each corner. */
function tri(/** @type {Tris} */ T, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[]} */ ca, /** @type {number[]} */ cb, /** @type {number[]} */ cc, /** @type {number[]} */ n) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const l = Math.hypot(nx, ny, nz) || 1;
  nx /= l; ny /= l; nz /= l;
  if (nx * n[0] + ny * n[1] + nz * n[2] < 0) { T.v(a[0], a[1], a[2], [-nx, -ny, -nz], ca); T.v(c[0], c[1], c[2], [-nx, -ny, -nz], cc); T.v(b[0], b[1], b[2], [-nx, -ny, -nz], cb); return; }
  T.v(a[0], a[1], a[2], [nx, ny, nz], ca); T.v(b[0], b[1], b[2], [nx, ny, nz], cb); T.v(c[0], c[1], c[2], [nx, ny, nz], cc);
}

/** A round, ragged crust (a seven-point fan) lying on a face with normal n: r wide, `squash` as tall as wide (0.5 on an upright face). */
function patch(/** @type {Tris} */ T, /** @type {number[]} */ at, /** @type {number[]} */ n, /** @type {number} */ r, /** @type {number} */ squash, /** @type {number[]} */ col, /** @type {number} */ salt, main = true) {
  // two axes lying in the face
  const u = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [-n[2], 0, n[0]];
  const ul = Math.hypot(u[0], u[1], u[2]) || 1;
  const e1 = [u[0] / ul, u[1] / ul, u[2] / ul];
  const e2 = [n[1] * e1[2] - n[2] * e1[1], n[2] * e1[0] - n[0] * e1[2], n[0] * e1[1] - n[1] * e1[0]];
  const pts = [];
  const N = 6;
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2, rr = r * (0.72 + 0.5 * hash01(salt, k, 31));
    const cu = Math.cos(a) * rr, cv = Math.sin(a) * rr * squash;
    const v = e2;
    pts.push([at[0] + e1[0] * cu + v[0] * cv, at[1] + e1[1] * cu + v[1] * cv, at[2] + e1[2] * cu + v[2] * cv]);
  }
  const rim = col.map((v) => v * 0.8);
  for (let k = 0; k < N; k++) tri(T, at, pts[k], pts[(k + 1) % N], col, rim, rim, n);
  if (main) { // a crust is never one round spot: smaller flecks round it
    const v = e2;
    for (let s = 0; s < 2; s++) {
      const a = hash01(salt, s, 32) * Math.PI * 2, d = r * (0.95 + 0.5 * hash01(salt, s, 33)), q = r * (0.28 + 0.2 * hash01(salt, s, 34));
      const cu = Math.cos(a) * d, cv = Math.sin(a) * d * squash;
      patch(T, [at[0] + e1[0] * cu + v[0] * cv, at[1] + e1[1] * cu + v[1] * cv, at[2] + e1[2] * cu + v[2] * cv], n, q, squash, col, salt + 7 * (s + 1), false);
    }
  }
}

/**
 * Dresses the Moor's rock: slabs round the four tors and the High Tor. Returns the one mesh (or null on LITE).
 * @param {THREE.Scene} scene the Moor, with its tors built (meshes 'tor-0'...'tor-3' and 'highTor')
 * @param {unknown} quality what the build was given
 */
export function addMoorRock(scene, quality) {
  const level = tierLevel(quality);
  if (level <= 0 || !scene.getObjectByName) return null; // a stand-in scene in a test has no tors to dress
  scene.updateMatrixWorld(true);
  const T = new Tris(), L = new Tris();
  const sides = level >= 1 ? 10 : 5;
  /** @type {THREE.Mesh[]} */
  const rocks = [];
  // round two: the four tors keep their old boulder stacks; only the High Tor is skinned
  const high = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName('highTor'));
  const box = new THREE.Box3();
  /** @type {{ mesh: THREE.Mesh, id: number, high: boolean }[]} */
  const list = rocks.map((mesh, i) => ({ mesh, id: i + 1, high: false }));
  if (high?.isMesh) list.push({ mesh: high, id: 9, high: true });
  for (const { mesh, id, high: tall } of list) {
    box.setFromObject(mesh);
    const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2, h = box.max.y;
    const reach = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) + 1;
    const layers = tall ? 7 : Math.max(4, Math.round(h / 0.27));
    slabs(T, L, { id, cx, cz, h, env: envelope(mesh, cx, cz, reach), sides: tall ? (level >= 1 ? 9 : 5) : sides, patches: level >= 1, capOver: tall ? 0.1 : 0, layers });
  }
  const geo = mergeTris(T, L);
  const mesh = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, roughness: 0.93 }));
  mesh.name = ROCK.mesh;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
  scene.add(mesh);
  return mesh;
}

function mergeTris(/** @type {Tris} */ a, /** @type {Tris} */ b) {
  const t = new Tris();
  t.p = a.p.concat(b.p); t.n = a.n.concat(b.n); t.c = a.c.concat(b.c);
  const g = t.geometry();
  g.computeBoundingSphere();
  return g;
}
