import * as THREE from 'three';

// =============================================================================
// A SMALL, SYNCHRONOUS MESH DECIMATOR (quadric edge collapse, Garland and Heckbert): the lighter level of detail of cat/restcat.js. Takes a geometry with position and colour (indexed or not),
// welds it by position, then collapses the cheapest edge (the one that moves the surface least) again and again until at most `target` triangles are left, refusing a collapse that would fold
// a triangle over. Returns a new indexed geometry with position, colour and smooth normals. Typed arrays and no allocation in the loop: a cat takes tens of milliseconds. Pure: no random number, no clock.
// =============================================================================

/** One collapse candidate: the edge a-b, its cost, the spot the merged vertex would take and the versions of both ends when it was priced. */
/** @typedef {{ cost: number, a: number, b: number, va: number, vb: number, x: number, y: number, z: number }} Edge */

const WELD = 1e4; // positions are welded to 0.1 mm
const MIN_TURN = 0.2; // a collapse that turns a triangle's normal further than this (cosine) is a fold
const PAIR = 4194304; // a pair of vertex numbers as one number, below 2^22 vertices

/** The error of point (x, y, z) against the quadric q (ten numbers). */
const error = (/** @type {Float64Array} */ q, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) =>
  q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];

/** A binary min-heap of edges by cost. */
function heap() {
  /** @type {Edge[]} */ const a = [];
  return {
    get size() { return a.length; },
    push(/** @type {Edge} */ e) {
      let i = a.push(e) - 1;
      while (i > 0) { const p = (i - 1) >> 1; if (a[p].cost <= e.cost) break; a[i] = a[p]; i = p; }
      a[i] = e;
    },
    pop() {
      const top = a[0]; const last = /** @type {Edge} */ (a.pop());
      if (a.length) {
        let i = 0;
        for (;;) {
          let c = i * 2 + 1;
          if (c >= a.length) break;
          if (c + 1 < a.length && a[c + 1].cost < a[c].cost) c++;
          if (a[c].cost >= last.cost) break;
          a[i] = a[c]; i = c;
        }
        a[i] = last;
      }
      return top;
    },
  };
}

/** @param {THREE.BufferGeometry} geo @param {number} target triangles to keep, at most @returns {THREE.BufferGeometry} */
export function decimate(geo, target) {
  const P = geo.attributes.position; const C = geo.attributes.color;
  // weld by position (colours averaged)
  /** @type {Map<string, number>} */ const welded = new Map();
  const remap = new Int32Array(P.count);
  const px = []; const py = []; const pz = []; const cr = []; const cg = []; const cb = []; const wt = [];
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i); const y = P.getY(i); const z = P.getZ(i);
    const k = `${Math.round(x * WELD)},${Math.round(y * WELD)},${Math.round(z * WELD)}`;
    let v = welded.get(k);
    if (v === undefined) { v = px.length; welded.set(k, v); px.push(x); py.push(y); pz.push(z); cr.push(0); cg.push(0); cb.push(0); wt.push(0); }
    cr[v] += C.getX(i); cg[v] += C.getY(i); cb[v] += C.getZ(i); wt[v]++;
    remap[i] = v;
  }
  const nv = px.length;
  const X = Float64Array.from(px); const Y = Float64Array.from(py); const Z = Float64Array.from(pz);
  const R = new Float64Array(nv); const G = new Float64Array(nv); const B = new Float64Array(nv); const W = Float64Array.from(wt);
  for (let v = 0; v < nv; v++) { R[v] = cr[v] / W[v]; G[v] = cg[v] / W[v]; B[v] = cb[v] / W[v]; }
  const index = geo.index;
  const n = index ? index.count : P.count;
  /** @type {number[]} */ const tv = [];
  for (let i = 0; i < n; i += 3) {
    const a = remap[index ? index.getX(i) : i]; const b = remap[index ? index.getX(i + 1) : i + 1]; const c = remap[index ? index.getX(i + 2) : i + 2];
    if (a !== b && b !== c && a !== c) tv.push(a, b, c);
  }
  const T = tv.length / 3;
  const alive = new Uint8Array(T).fill(1);
  let left = T;
  /** @type {number[][]} */ const around = Array.from({ length: nv }, () => []);
  for (let i = 0; i < T; i++) { around[tv[3 * i]].push(i); around[tv[3 * i + 1]].push(i); around[tv[3 * i + 2]].push(i); }
  // a quadric for every vertex: the sum of the planes of its triangles, each weighted by the root of its area (so a small part keeps its shape)
  const Q = new Float64Array(10 * nv);
  for (let i = 0; i < T; i++) {
    const a = tv[3 * i]; const b = tv[3 * i + 1]; const c = tv[3 * i + 2];
    const ux = X[b] - X[a]; const uy = Y[b] - Y[a]; const uz = Z[b] - Z[a]; const wx = X[c] - X[a]; const wy = Y[c] - Y[a]; const wz = Z[c] - Z[a];
    const x = uy * wz - uz * wy; const y = uz * wx - ux * wz; const z = ux * wy - uy * wx;
    const len = Math.hypot(x, y, z);
    if (len < 1e-12) continue;
    const nx = x / len; const ny = y / len; const nz = z / len; const d = -(nx * X[a] + ny * Y[a] + nz * Z[a]); const k = Math.sqrt(len / 2);
    const q = [nx * nx, nx * ny, nx * nz, nx * d, ny * ny, ny * nz, ny * d, nz * nz, nz * d, d * d];
    for (const v of [a, b, c]) for (let j = 0; j < 10; j++) Q[10 * v + j] += q[j] * k;
  }
  const version = new Int32Array(nv);
  const gone = new Uint8Array(nv);
  const queue = heap();
  const sum = new Float64Array(10);
  const price = (/** @type {number} */ a, /** @type {number} */ b) => {
    for (let j = 0; j < 10; j++) sum[j] = Q[10 * a + j] + Q[10 * b + j];
    let bx = (X[a] + X[b]) / 2; let by = (Y[a] + Y[b]) / 2; let bz = (Z[a] + Z[b]) / 2;
    let cost = error(sum, bx, by, bz);
    const ea = error(sum, X[a], Y[a], Z[a]);
    if (ea < cost) { cost = ea; bx = X[a]; by = Y[a]; bz = Z[a]; }
    const eb = error(sum, X[b], Y[b], Z[b]);
    if (eb < cost) { cost = eb; bx = X[b]; by = Y[b]; bz = Z[b]; }
    queue.push({ cost, a, b, va: version[a], vb: version[b], x: bx, y: by, z: bz });
  };
  const seen = new Set();
  for (let i = 0; i < T; i++) for (let j = 0; j < 3; j++) {
    const a = tv[3 * i + j]; const b = tv[3 * i + (j + 1) % 3]; const k = a < b ? a * PAIR + b : b * PAIR + a;
    if (!seen.has(k)) { seen.add(k); price(a, b); }
  }
  // would moving the ends of a-b to (x, y, z) fold a triangle that stays, or squash it flat?
  const folds = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => {
    for (let side = 0; side < 2; side++) for (const i of around[side ? b : a]) {
      const p = tv[3 * i]; const q = tv[3 * i + 1]; const r = tv[3 * i + 2];
      if ((p === a || q === a || r === a) && (p === b || q === b || r === b)) continue;
      const ax = X[p]; const ay = Y[p]; const az = Z[p];
      const ux = X[q] - ax; const uy = Y[q] - ay; const uz = Z[q] - az; const wx = X[r] - ax; const wy = Y[r] - ay; const wz = Z[r] - az;
      const n0x = uy * wz - uz * wy; const n0y = uz * wx - ux * wz; const n0z = ux * wy - uy * wx;
      const mv = (/** @type {number} */ v, /** @type {Float64Array} */ A, /** @type {number} */ moved) => (v === a || v === b ? moved : A[v]);
      const bx = mv(p, X, x); const by = mv(p, Y, y); const bz = mv(p, Z, z);
      const u1x = mv(q, X, x) - bx; const u1y = mv(q, Y, y) - by; const u1z = mv(q, Z, z) - bz; const w1x = mv(r, X, x) - bx; const w1y = mv(r, Y, y) - by; const w1z = mv(r, Z, z) - bz;
      const n1x = u1y * w1z - u1z * w1y; const n1y = u1z * w1x - u1x * w1z; const n1z = u1x * w1y - u1y * w1x;
      const l0 = Math.hypot(n0x, n0y, n0z); const l1 = Math.hypot(n1x, n1y, n1z);
      if (l0 > 1e-12 && (l1 < 1e-12 || (n0x * n1x + n0y * n1y + n0z * n1z) / (l0 * l1) < MIN_TURN)) return true;
    }
    return false;
  };
  while (left > target && queue.size > 0) {
    const e = queue.pop();
    const { a, b } = e;
    if (gone[a] || gone[b] || version[a] !== e.va || version[b] !== e.vb) continue;
    if (folds(a, b, e.x, e.y, e.z)) continue;
    // b joins a
    for (const i of around[b]) {
      const o = 3 * i;
      if (tv[o] === a || tv[o + 1] === a || tv[o + 2] === a) {
        alive[i] = 0; left--;
        for (let j = 0; j < 3; j++) { const v = tv[o + j]; if (v !== b) { const arr = around[v]; arr.splice(arr.indexOf(i), 1); } }
      } else {
        for (let j = 0; j < 3; j++) if (tv[o + j] === b) tv[o + j] = a;
        around[a].push(i);
      }
    }
    around[b] = [];
    gone[b] = 1;
    X[a] = e.x; Y[a] = e.y; Z[a] = e.z;
    for (let j = 0; j < 10; j++) Q[10 * a + j] += Q[10 * b + j];
    const wa = W[a]; const wb = W[b];
    R[a] = (R[a] * wa + R[b] * wb) / (wa + wb); G[a] = (G[a] * wa + G[b] * wb) / (wa + wb); B[a] = (B[a] * wa + B[b] * wb) / (wa + wb);
    W[a] = wa + wb;
    version[a]++;
    const near = new Set();
    for (const i of around[a]) for (let j = 0; j < 3; j++) { const v = tv[3 * i + j]; if (v !== a) near.add(v); }
    for (const v of near) price(a, v);
  }
  // the result: the vertices still used, renumbered
  const number = new Int32Array(nv).fill(-1);
  /** @type {number[]} */ const outPos = []; /** @type {number[]} */ const outCol = []; /** @type {number[]} */ const outIdx = [];
  for (let i = 0; i < T; i++) {
    if (!alive[i]) continue;
    for (let j = 0; j < 3; j++) {
      const v = tv[3 * i + j];
      if (number[v] < 0) { number[v] = outPos.length / 3; outPos.push(X[v], Y[v], Z[v]); outCol.push(R[v], G[v], B[v]); }
      outIdx.push(number[v]);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(outPos, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(outCol, 3));
  out.setIndex(outIdx);
  out.computeVertexNormals();
  out.computeBoundingBox();
  return out;
}
