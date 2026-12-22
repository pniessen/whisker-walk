// THE LONG HILL: NATURE CORNERS, the shapes (beauty pass). Small round-and-lumpy pieces painted with vertex colour and merged into ONE geometry by the corners file (hillpathcorners.js): a tube along any line (logs, stumps,
// branches, boulders, nests, eggs, acorns, snails), the bracket-fungus shelf and the little toadstool. Moss is PAINTED into the surface colour (never separate lumps); every piece starts inside the thing it rests on.
// Seeded by hash01 only; no clock, no random number. Nothing here is solid, lit or see-through.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

export const mixc = (/** @type {number | THREE.Color} */ a, /** @type {number | THREE.Color} */ b, /** @type {number} */ t) => new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t)));
/** A soft step from 0 at `a` to 1 at `b`. */
export const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** @typedef {{ ids: number[], c: THREE.Vector3, d: THREE.Vector3, off: THREE.Vector3[] }} Ring */
/** @typedef {{ t: number, i: number, k: number, th: number, ny: number, y: number, j: number }} Q */

/** The accumulator: vertices with colour, triangles turned to face a hint direction, one geometry at the end. */
export function soup() {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  const vert = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Color} */ c) => { pos.push(x, y, z); col.push(c.r, c.g, c.b); return pos.length / 3 - 1; };
  /** A triangle, turned so that it faces (hx, hy, hz). */
  const tri = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c, /** @type {number} */ hx, /** @type {number} */ hy, /** @type {number} */ hz) => {
    const ux = pos[b * 3] - pos[a * 3], uy = pos[b * 3 + 1] - pos[a * 3 + 1], uz = pos[b * 3 + 2] - pos[a * 3 + 2];
    const wx = pos[c * 3] - pos[a * 3], wy = pos[c * 3 + 1] - pos[a * 3 + 1], wz = pos[c * 3 + 2] - pos[a * 3 + 2];
    const dot = (uy * wz - uz * wy) * hx + (uz * wx - ux * wz) * hy + (ux * wy - uy * wx) * hz;
    if (dot < 0) idx.push(a, c, b); else idx.push(a, b, c);
  };
  const quad = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c, /** @type {number} */ d, /** @type {number} */ hx, /** @type {number} */ hy, /** @type {number} */ hz) => { tri(a, b, c, hx, hy, hz); tri(c, b, d, hx, hy, hz); };
  const geometry = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  return { vert, tri, quad, raw: (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => { idx.push(a, b, c); }, geometry, tris: () => idx.length / 3, pos };
}

/** @typedef {ReturnType<typeof soup>} Soup */

/** The ring's two cross axes for an axis direction `d`: s = d x up, v = s x d (a right turn from s to v looks along d, so outward faces come out the right way round). */
function frame(/** @type {THREE.Vector3} */ d) {
  const ref = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const s = new THREE.Vector3().crossVectors(d, ref).normalize();
  const v = new THREE.Vector3().crossVectors(s, d);
  return { s, v };
}

/**
 * A tube along `pts` (rings of `seg` corners, radius `radii[i]`), coloured by `paint(q)`. `o`: rough (0..1 wobble of every corner), seed, squash (the v axis shorter), bulge(q) (a radius factor, for moss that
 * swells), capA / capB (close the start or end with a face painted by `capPaint(fraction, k)`; fraction 1 is the rim, 0 the middle).
 * @param {Soup} S
 * @param {THREE.Vector3[]} pts
 * @param {number[]} radii
 * @param {number} seg
 * @param {(q: Q) => THREE.Color} paint
 * @param {{ rough?: number, seed?: number, squash?: number, bulge?: (q: Q) => number, capA?: (f: number, k: number) => THREE.Color, capB?: (f: number, k: number) => THREE.Color, twist?: number, axis?: THREE.Vector3, plain?: boolean }} [o]
 */
export function tube(S, pts, radii, seg, paint, o = {}) {
  const n = pts.length, rings = /** @type {Ring[]} */ ([]), sq = o.squash ?? 1, seed = o.seed ?? 0;
  for (let i = 0; i < n; i++) {
    const d = o.axis ? o.axis.clone() : new THREE.Vector3().subVectors(pts[Math.min(i + 1, n - 1)], pts[Math.max(i - 1, 0)]).normalize(); // a fixed axis (a cup that rises and falls) keeps every ring's corners in step
    const { s, v } = frame(d);
    const ids = [], off = [];
    for (let k = 0; k < seg; k++) {
      const th = (k / seg) * Math.PI * 2 + (o.twist ?? 0) * i, cs = Math.cos(th), sn = Math.sin(th);
      const ny = s.y * cs + v.y * sn, t = n > 1 ? i / (n - 1) : 0;
      let j = 1 + (o.rough ?? 0) * (hash01(i * 1.7 + seed, k * 2.3, 5) - 0.5) * 2;
      const q = { t, i, k, th, ny, y: pts[i].y, j };
      if (o.bulge) j *= o.bulge(q);
      const rr = radii[i] * j;
      const ox = (s.x * cs + v.x * sn * sq) * rr, oy = (s.y * cs + v.y * sn * sq) * rr, oz = (s.z * cs + v.z * sn * sq) * rr;
      off.push(new THREE.Vector3(ox, oy, oz));
      ids.push(S.vert(pts[i].x + ox, pts[i].y + oy, pts[i].z + oz, paint(q)));
    }
    rings.push({ ids, c: pts[i], d, off });
  }
  for (let i = 0; i < n - 1; i++) {
    for (let k = 0; k < seg; k++) {
      const k2 = (k + 1) % seg, o0 = rings[i].off[k];
      const a = rings[i].ids[k], b = rings[i + 1].ids[k], c = rings[i].ids[k2], e = rings[i + 1].ids[k2];
      if (o.axis) { S.raw(a, b, c); S.raw(c, b, e); } else S.quad(a, b, c, e, o0.x, o0.y, o0.z); // with a fixed axis the winding itself says which way each face looks
    }
  }
  for (const [ring, fn, sign] of /** @type {[Ring, ((f: number, k: number) => THREE.Color) | undefined, number][]} */ ([[rings[0], o.capA, -1], [rings[n - 1], o.capB, 1]])) {
    if (!fn) continue;
    const hx = ring.d.x * sign, hy = ring.d.y * sign, hz = ring.d.z * sign, FR = o.plain ? [1] : [1, 0.62]; // plain: a small end is one ring and a fan
    const rows = FR.map((f) => ring.off.map((p, k) => S.vert(ring.c.x + p.x * f, ring.c.y + p.y * f, ring.c.z + p.z * f, fn(f, k))));
    const mid = S.vert(ring.c.x, ring.c.y, ring.c.z, fn(0, 0));
    for (let k = 0; k < seg; k++) {
      const k2 = (k + 1) % seg;
      if (rows.length > 1) { S.quad(rows[0][k], rows[0][k2], rows[1][k], rows[1][k2], hx, hy, hz); S.tri(rows[1][k], rows[1][k2], mid, hx, hy, hz); } else S.tri(rows[0][k], rows[0][k2], mid, hx, hy, hz);
    }
  }
}

/**
 * A bracket fungus: a half-round shelf grown out of a trunk's side, banded cream, tan and dark brown like a turkey-tail, pale pores underneath.
 * `at` is the point on the trunk's surface, `out` the horizontal way it grows (unit), `reach` how far it sticks out.
 * @param {Soup} S
 * @param {THREE.Vector3} at
 * @param {THREE.Vector3} out
 * @param {number} reach
 * @param {number} seed
 */
export function shelf(S, at, out, reach, seed) {
  const side = new THREE.Vector3(-out.z, 0, out.x), thick = reach * 0.16, droop = reach * 0.18, w = reach * 1.3;
  const BANDS = [0x5a4030, 0xb08a5c, 0xd9c8a2], PORE = 0xece2cc, tone = 0.9 + hash01(seed, 3, 9) * 0.2;
  const col = (/** @type {number} */ b, /** @type {number} */ k) => new THREE.Color(BANDS[b]).multiplyScalar(tone * (0.94 + 0.12 * hash01(k, seed, b)));
  const P = (/** @type {number} */ x, /** @type {number} */ b, /** @type {number} */ dy) => new THREE.Vector3().copy(at).addScaledVector(side, x * w).addScaledVector(out, b * reach - 0.02).add(new THREE.Vector3(0, dy - droop * b * b, 0));
  const xs = [-1, -0.72, 0, 0.72, 1], bs = xs.map((x) => Math.sqrt(Math.max(0, 1 - x * x)));
  const rows = [0, 1].map((f, r) => xs.map((x, k) => { const p = P(x, bs[k] * f, thick * (r === 0 ? 0.4 : 1)); return S.vert(p.x, p.y, p.z, col(r ? 1 : 0, k)); }));
  const under = xs.map((x, k) => { const p = P(x, bs[k], 0); return S.vert(p.x, p.y, p.z, new THREE.Color(PORE)); });
  const base = xs.map((x) => { const p = P(x, 0, -thick * 0.2); return S.vert(p.x, p.y, p.z, new THREE.Color(PORE)); });
  for (let k = 0; k < 4; k++) {
    S.quad(rows[0][k], rows[0][k + 1], rows[1][k], rows[1][k + 1], 0, 1, 0);
    S.quad(rows[1][k], rows[1][k + 1], under[k], under[k + 1], out.x, 0, out.z); // the rim, down to the pores
    S.quad(under[k], under[k + 1], base[k], base[k + 1], 0, -1, 0);
  }
}

/**
 * A toadstool: a stalk and a low round cap, colours given. `base` is where the stalk enters the ground (it starts 1 cm under).
 * @param {Soup} S
 * @param {THREE.Vector3} base
 * @param {number} h stalk height
 * @param {number} r cap radius
 * @param {number} capHex
 * @param {number} seed
 */
export function toadstool(S, base, h, r, capHex, seed) {
  const lean = (hash01(seed, 1, 4) - 0.5) * 0.4, STALK = 0xe9dfc6;
  const p0 = new THREE.Vector3(base.x, base.y - 0.01, base.z), p2 = new THREE.Vector3(base.x + lean * h, base.y + h, base.z);
  tube(S, [p0, p2], [r * 0.2, r * 0.16], 4, (q) => mixc(0xcfc3a6, STALK, q.t));
  const top = p2, rim = new THREE.Color(capHex), deep = rim.clone().multiplyScalar(0.78);
  tube(S, [new THREE.Vector3(top.x, top.y - 0.004, top.z), new THREE.Vector3(top.x, top.y + r * 0.35, top.z), new THREE.Vector3(top.x, top.y + r * 0.5, top.z)], [r, r * 0.72, r * 0.2], 6,
    (q) => mixc(rim, deep, q.t), { plain: true, capA: (f) => mixc(0xe6d6b4, 0xb7a481, f), capB: () => deep });
}
