// ALPINE VILLAGE, beauty pass "rock and bark": the TEXTURE of what stands there. Real flat shapes laid a finger's width over the existing walls, roofs and rocks, painted by vertex colour into ONE mesh (one draw call):
// the rock wall's courses (one skin of coloured vertices: layers that run its whole length, uneven edges and joints, a broken top line, soft shade under each course, moss strongest at the foot; boulders are coloured per vertex by boulder(), no triangles added), the chalets' and the dairy's weathering (damp grime at the base, mottled plaster, hairline cracks, plank seams and silvered boards,
// shingle courses with moss and pale patches, mortared plinth blocks), and nothing laid on the boulders. Nothing here is a collider, a light or a clock: it is still, so reduced motion is already a pleasant still frame.
// Seeded only (hash01 of the piece's place). LOW keeps every other piece (about half the triangles); LITE (no shadows) draws none. The world's own files do not change.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './alpineplan.js';
import { gy } from './alpinekit.js';

/** @typedef {number[]} V3 */
/** @typedef {{ o: V3, u: V3, v: V3, n: V3, w: number }} Face a plane: point = o + u*a + v*b (+ n*off); `w` is its width along u */

const ROCK = [0x7d7466, 0x8c8272, 0x6f665a]; // alpinestageb.js's wall colours (not exported there)
const MOSS = 0x6c7a40, MOSS_DARK = 0x4d5a34, LICHEN = [0xb3a64e, 0xc2893a, 0xa9b59a];
const PLASTER = 0xeadcc0, TIMBER = 0x8a6242, ROOFS = [0x7a4a34, 0x5e4636, 0x6d4b38];

/** Low tier: every other piece is dropped. */
export const stoneRung = (/** @type {{ shadows?: boolean, name?: string, rung?: number } | null | undefined} */ tier) => (tier && tier.shadows === false ? 'lite' : tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3) ? 'low' : 'high');

/** The accumulator: flat-shaded triangles into plain arrays, oriented by an outward hint. */
export function makeAcc(/** @type {boolean} */ low) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const nor = [];
  /** @type {number[]} */ const col = [];
  const c = new THREE.Color();
  let unit = 0;
  const api = {
    /** True when the next piece is drawn (LOW drops every other one). */
    low,
    keep() { return !(low && unit++ % 2); },
    tri(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ d, /** @type {number} */ hex, /** @type {V3} */ hint, tone = 0) {
      let nx = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), ny = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), nz = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
      const len = Math.hypot(nx, ny, nz);
      if (len < 1e-9) return;
      nx /= len; ny /= len; nz /= len;
      if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { const t = b; b = d; d = t; nx = -nx; ny = -ny; nz = -nz; }
      c.setHex(hex);
      if (tone) c.offsetHSL(0, 0, tone);
      for (const p of [a, b, d]) { pos.push(p[0], p[1], p[2]); nor.push(nx, ny, nz); col.push(c.r, c.g, c.b); }
    },
    /** A triangle with a colour in each corner (r, g, b), so the stone's tone, shade and moss blend softly across it. */
    triv(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ d, /** @type {V3} */ ca, /** @type {V3} */ cb, /** @type {V3} */ cd, /** @type {V3} */ hint) {
      let nx = (b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), ny = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), nz = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
      const len = Math.hypot(nx, ny, nz);
      if (len < 1e-9) return;
      nx /= len; ny /= len; nz /= len;
      if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { const t = b; b = d; d = t; const u = cb; cb = cd; cd = u; nx = -nx; ny = -ny; nz = -nz; }
      [[a, ca], [b, cb], [d, cd]].forEach(([p, q]) => { pos.push(p[0], p[1], p[2]); nor.push(nx, ny, nz); col.push(q[0], q[1], q[2]); });
    },
    quad(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ d, /** @type {V3} */ e, /** @type {number} */ hex, /** @type {V3} */ hint, tone = 0) { api.tri(a, b, d, hex, hint, tone); api.tri(a, d, e, hex, hint, tone); },
    triangles: () => pos.length / 9,
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      return g;
    },
  };
  return api;
}

/** @typedef {ReturnType<typeof makeAcc>} Acc */

const at = (/** @type {Face} */ f, /** @type {number} */ a, /** @type {number} */ b, off = 0) => [f.o[0] + f.u[0] * a + f.v[0] * b + f.n[0] * off, f.o[1] + f.u[1] * a + f.v[1] * b + f.n[1] * off, f.o[2] + f.u[2] * a + f.v[2] * b + f.n[2] * off];
/** A rectangle on a face: a in [a0, a1] along u, b in [b0, b1] along v, `off` metres out. */
function rect(/** @type {Acc} */ acc, /** @type {Face} */ f, /** @type {number} */ hex, /** @type {number} */ a0, /** @type {number} */ b0, /** @type {number} */ a1, /** @type {number} */ b1, /** @type {number} */ off, tone = 0) {
  acc.quad(at(f, a0, b0, off), at(f, a1, b0, off), at(f, a1, b1, off), at(f, a0, b1, off), hex, f.n, tone);
}
/** A ragged round patch (moss, lichen, a stain): a fan of k triangles with a seeded rim. */
function patch(/** @type {Acc} */ acc, /** @type {Face} */ f, /** @type {number} */ hex, /** @type {number} */ ca, /** @type {number} */ cb, /** @type {number} */ ra, /** @type {number} */ rb, /** @type {number} */ off, /** @type {number} */ seed, k = 6, tone = 0) {
  if (!acc.keep()) return;
  const mid = at(f, ca, cb, off), ring = [];
  for (let i = 0; i < k; i++) {
    const ang = ((i + 0.5 * hash01(seed, i, 3)) / k) * Math.PI * 2, rr = 0.6 + 0.6 * hash01(seed, i, 7);
    ring.push(at(f, ca + Math.cos(ang) * ra * rr, cb + Math.sin(ang) * rb * rr, off));
  }
  for (let i = 0; i < k; i++) acc.tri(mid, ring[i], ring[(i + 1) % k], hex, f.n, tone);
}
/** A thin line on a face from (a0, b0) to (a1, b1), `t` wide. */
function line(/** @type {Acc} */ acc, /** @type {Face} */ f, /** @type {number} */ hex, /** @type {number} */ a0, /** @type {number} */ b0, /** @type {number} */ a1, /** @type {number} */ b1, /** @type {number} */ t, /** @type {number} */ off, tone = 0) {
  const da = a1 - a0, db = b1 - b0, l = Math.hypot(da, db) || 1, pa = (-db / l) * (t / 2), pb = (da / l) * (t / 2);
  acc.quad(at(f, a0 - pa, b0 - pb, off), at(f, a1 - pa, b1 - pb, off), at(f, a1 + pa, b1 + pb, off), at(f, a0 + pa, b0 + pb, off), hex, f.n, tone);
}
/** A hairline crack: a zigzag of `n` short lines from (a, b), wandering by `dir` (-1 left, 1 right) and always down or up by `step`. */
function crack(/** @type {Acc} */ acc, /** @type {Face} */ f, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ n, /** @type {number} */ step, /** @type {number} */ seed, /** @type {number} */ hex, t = 0.025, off = 0.03) {
  if (!acc.keep()) return;
  let ca = a, cb = b;
  for (let i = 0; i < n; i++) {
    const na = ca + (hash01(seed, i, 11) - 0.5) * step * 0.9, nb = cb + step * (0.7 + 0.5 * hash01(seed, i, 13));
    line(acc, f, hex, ca, cb, na, nb, t * (1 - i / (n + 1)), off);
    ca = na; cb = nb;
  }
}

const south = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ hw, /** @type {number} */ hd) => /** @type {Face} */ ({ o: [x - hw, 0, z + hd], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1], w: 2 * hw });
const east = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ hw, /** @type {number} */ hd) => /** @type {Face} */ ({ o: [x + hw, 0, z + hd], u: [0, 0, -1], v: [0, 1, 0], n: [1, 0, 0], w: 2 * hd });
const west = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ hw, /** @type {number} */ hd) => /** @type {Face} */ ({ o: [x - hw, 0, z - hd], u: [0, 0, 1], v: [0, 1, 0], n: [-1, 0, 0], w: 2 * hd });

// ---- the rock wall ---------------------------------------------------------------------------------------------------------------------------------------------------------------
const rgb = (/** @type {number} */ hex, tone = 0) => { const c = new THREE.Color(hex); if (tone) c.offsetHSL(0, 0, tone); return [c.r, c.g, c.b]; };
const mixc = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => a.map((v, i) => v + (b[i] - v) * t);
const clamp01 = (/** @type {number} */ t) => Math.max(0, Math.min(1, t));
/** Smooth 1D value noise in [0, 1]: the same everywhere along the wall, so a layer line runs on unbroken. */
const sn = (/** @type {number} */ x, /** @type {number} */ s) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash01(i, s, 5) * (1 - u) + hash01(i + 1, s, 5) * u; };
const COURSES = 5;

/** The soft colour of the wall's stone at a point: the course's own tone, darker under the ledge above and lighter on the lit lip, with moss that is strongest at the foot and thins out up the face. */
function stoneColour(/** @type {number} */ k, /** @type {number} */ x, /** @type {number} */ up, /** @type {number} */ rise, /** @type {number} */ seed) {
  const base = rgb(ROCK[(k * 2 + Math.floor(sn(x * 0.05, 3) * 3)) % 3], [0.03, -0.07, 0.06, -0.04, 0.07][k % 5] + (sn(x * 0.6, 17 + k) - 0.5) * 0.1);
  let c = mixc(base, rgb(0x2e2a22), 0.5 * up * up); // under the next course's overhang: soft shade, no black line
  c = mixc(c, rgb(0xb4aa96), 0.14 * (1 - up) * (1 - up)); // the lit lip of its own face
  const damp = clamp01(1 - rise / 1.5) ** 1.4 * (0.45 + 0.85 * sn(x * 0.7, 9)); // moss: strongest in the damp foot
  const patch = clamp01((sn(x * 0.45 + k * 7, 11) - 0.66) * 5) * clamp01(1 - rise / 2.6) * 0.7; // and a few mossy patches higher up
  const m = clamp01(Math.max(damp, patch) * (0.8 + 0.3 * hash01(seed, k, 19)));
  return mixc(c, mixc(rgb(MOSS_DARK), rgb(MOSS), clamp01(rise / 1.6 + 0.3 * sn(x, 13))), m * 0.85);
}

/** The north wall's south face: five courses of stone that run along its whole length (the same wavy layer lines for every block), each cell its own width and its own depth so the joints and edges are uneven; the top line is broken into teeth. All one skin of coloured vertices over the stage's blocks: no stickers. */
export function weatherWall(/** @type {Acc} */ acc) {
  const W = P.ROCK_WALL, cw = acc.low ? 2.6 : 1.5, z0 = W.z + 0.03, hint = [0, 0, 1];
  for (let k = 0; k < COURSES; k++) {
    if (!acc.keep()) continue; // LOW leaves every other course out: the stage's own blocks show between the layers
    let x = W.minX - (k % 2) * cw * 0.5, ci = 0;
    while (x < W.maxX) {
      const xa = Math.max(W.minX, x), nx = x + cw * (0.7 + 0.6 * hash01(k, ci++, 71)), xb = Math.min(W.maxX, nx);
      x = nx;
      if (xb - xa < 0.2) continue;
      const bx = W.minX + Math.floor(((xa + xb) / 2 - W.minX) / 4) * 4, top = W.h + 0.5 * hash01(bx, 1, 21), g0 = gy(bx, W.z);
      const line = (/** @type {number} */ kk, /** @type {number} */ xx) => (kk === 0 ? g0 - 0.3 : kk >= COURSES ? g0 + top : g0 + top * (kk / COURSES + 0.07 * (sn(xx * 0.35, kk) - 0.5) * 2)); // the layer lines: continuous in x
      const rough = hash01(xa, k, 73), ob = 0.1 + 0.14 * hash01(xa, k, 74), ot = ob * 0.3;
      const ytA = line(k + 1, xa) - (k + 1 === COURSES ? 0.05 + 0.3 * (rough > 0.55 ? rough : 0.1) : 0), ytB = line(k + 1, xb) - (k + 1 === COURSES ? 0.05 + 0.3 * (hash01(xb, k, 73) > 0.55 ? hash01(xb, k, 73) : 0.1) : 0);
      const ybA = line(k, xa), ybB = line(k, xb), j = (/** @type {number} */ s) => (hash01(xa + s, k, 75) - 0.5) * 0.06;
      const pA = [xa, ybA, z0 + ob + j(1)], pB = [xb, ybB, z0 + ob + j(2)], pC = [xb, ytB, z0 + ot + j(3)], pD = [xa, ytA, z0 + ot + j(4)];
      const cA = stoneColour(k, xa, 0, ybA - g0, bx).map((v) => v * 0.94), cB = stoneColour(k, xb, 0, ybB - g0, bx);
      const cC = stoneColour(k, xb, 1, ytB - g0, bx), cD = stoneColour(k, xa, 1, ytA - g0, bx).map((v) => v * 0.95); // the joint edge a shade darker
      if (hash01(xa, k, 76) > 0.5) { acc.triv(pA, pB, pC, cA, cB, cC, hint); acc.triv(pA, pC, pD, cA, cC, cD, hint); } else { acc.triv(pA, pB, pD, cA, cB, cD, hint); acc.triv(pB, pC, pD, cB, cC, cD, hint); }
      if (k + 1 === COURSES && hash01(xa, 2, 77) > 0.4) { // a broken top line: a chipped tooth standing up out of the face, leaning back
        const w = xb - xa, a0 = xa + w * (0.1 + 0.2 * hash01(xa, 3, 77)), a1 = xb - w * (0.1 + 0.3 * hash01(xa, 5, 77)), hh = 0.12 + 0.22 * hash01(xa, 4, 77), lit = mixc(cC, rgb(0xb4aa96), 0.2);
        const t0 = [a0, ytA + hh * 0.8, z0], t1 = [a1, ytB + hh, z0], b0 = [a0, ytA - 0.02, z0 + ot], b1 = [a1, ytB - 0.02, z0 + ot];
        acc.triv(b0, b1, t1, cD, cC, lit, hint); acc.triv(b0, t1, t0, cD, lit, lit, hint);
      }
    }
  }
}

// ---- boulders --------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** A boulder for the stage: the same lumpy blob as before, its colour painted per vertex: stone with its own mottling, a darker underside, moss that creeps over the up-turned faces and strongest in the damp foot. No triangles laid on top. */
export function boulder(/** @type {{ kit: { put: (key: string, mat: THREE.Material, geo: THREE.BufferGeometry) => void }, M: { paint: THREE.Material } }} */ c, /** @type {number} */ hex, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ salt, /** @type {{ detail?: number, squash?: number }} */ o, jitter = 0) {
  const g = K.paint(K.blob(x, y, z, r, salt, o), hex, jitter), p = g.attributes.position, col = g.attributes.color, sq = o.squash ?? 0.85;
  const base = rgb(hex, jitter * 0.05);
  for (let i = 0; i < p.count; i++) {
    const dx = p.getX(i) - x, dy = (p.getY(i) - y) / sq, dz = p.getZ(i) - z, l = Math.hypot(dx, dy, dz) || 1, up = dy / l;
    const n1 = hash01(Math.round(p.getX(i) * 4), Math.round(p.getZ(i) * 4), salt + Math.round(p.getY(i) * 4)), n2 = hash01(Math.round(p.getX(i) * 1.5), Math.round(p.getZ(i) * 1.5), salt + 5);
    let c3 = mixc(base, rgb(0x2f2b24), clamp01(-up) * 0.4); // the underside in shade
    c3 = mixc(c3, rgb(0xa89e8a), clamp01(up) * 0.16 + (n1 - 0.5) * 0.14); // lit top, and the stone's own mottling
    const foot = clamp01(1 - (p.getY(i) - (y - 0.1 * r)) / (0.9 * r)) * 0.6; // damp at the foot
    const cap = clamp01((up - 0.2) / 0.5) * (0.3 + 0.9 * n2); // moss on the up-turned faces
    const m = clamp01(Math.max(foot * (0.5 + n2), cap)) * 0.85;
    c3 = mixc(c3, mixc(rgb(MOSS_DARK), rgb(MOSS), clamp01(up * 0.9 + n1 * 0.4)), m);
    col.setXYZ(i, c3[0], c3[1], c3[2]);
  }
  c.kit.put('rock', c.M.paint, g);
}

// ---- houses ----------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** @typedef {{ x: number, z: number, bw: number, bd: number, floor: number, low: number, plasterH: number, timberH: number, pl: number, roof: { w: number, d: number, h: number, y0: number, hex: number } }} House */

/** The plinth: mortared blocks, each a little its own tone, with moss on its top edge. */
function plinth(/** @type {Acc} */ acc, /** @type {House} */ s) {
  for (const f of [south(s.x, s.z, s.bw / 2 + s.pl, s.bd / 2 + s.pl), east(s.x, s.z, s.bw / 2 + s.pl, s.bd / 2 + s.pl), west(s.x, s.z, s.bw / 2 + s.pl, s.bd / 2 + s.pl)]) {
    const top = s.floor + 0.1, n = Math.max(3, Math.round(f.w / 1.7)), bh = 0.5;
    for (let r = 0; r < 1; r++) {
      const y0 = top - 0.04 - (r + 1) * bh, off = (r % 2) * 0.5 / n;
      for (let k = 0; k < n; k++) {
        if (!acc.keep()) continue;
        const a0 = ((k + off) / n) * f.w + 0.05, a1 = ((k + 1 + off) / n) * f.w - 0.05;
        if (a1 > f.w || y0 < s.low) continue;
        rect(acc, f, 0xc9bda6, a0, Math.max(y0, s.low + 0.02), a1, y0 + bh - 0.05, 0.02, (hash01(s.x + k, s.z + r, f.n[0] + 41) - 0.5) * 0.16);
      }
    }
    if (f.n[2]) patch(acc, f, MOSS_DARK, 0.8 + hash01(s.x, s.z, 42 + f.n[0]) * (f.w - 1.6), top - 0.35, 0.4, 0.12, 0.03, s.x + f.n[2], 4);
  }
}

/** The plaster: a damp, dirty band at the foot, mottled patches, and hairline cracks. */
function plaster(/** @type {Acc} */ acc, /** @type {House} */ s) {
  const hw = s.bw / 2, hd = s.bd / 2;
  for (const f of [south(s.x, s.z, hw, hd), east(s.x, s.z, hw, hd), west(s.x, s.z, hw, hd)]) {
    const seg = 4, y0 = s.floor;
    for (let k = 0; k < seg; k++) { // the splash band: ragged on top
      if (!acc.keep()) continue;
      const a0 = (k / seg) * f.w, a1 = ((k + 1) / seg) * f.w, h0 = 0.18 + 0.3 * hash01(s.x + k, s.z, f.n[0] + 50), h1 = 0.18 + 0.3 * hash01(s.x + k + 1, s.z, f.n[0] + 50);
      acc.quad(at(f, a0, y0, 0.02), at(f, a1, y0, 0.02), at(f, a1, y0 + h1, 0.02), at(f, a0, y0 + h0, 0.02), 0x9c9078, f.n);
    }
    for (let k = 0; k < 1; k++) patch(acc, f, PLASTER, (0.15 + 0.7 * hash01(s.x, s.z + k, f.n[0] + 52)) * f.w, y0 + 0.6 + hash01(s.x + k, s.z, f.n[0] + 53) * (s.plasterH - 1.2), 0.5 + 0.5 * hash01(s.x, k, f.n[0] + 54), 0.4, 0.015, s.x + k * 3, 5, hash01(s.x, k, f.n[0] + 55) > 0.5 ? 0.05 : -0.07);
  }
  const f = south(s.x, s.z, hw, hd);
  for (const sd of [-1, 1]) crack(acc, f, hw + sd * (2.0 + 0.45), s.floor + 1.5 + (sd > 0 ? 0 : 0.2), 3, 0.35, s.x + sd, 0x6b6050, 0.03, 0.022); // off the corner of a window
}

/** The upper floor's boards: seams, butt joints, boards a shade lighter, a silvered patch. */
function boards(/** @type {Acc} */ acc, /** @type {House} */ s) {
  if (!s.timberH) return;
  const hw = s.bw / 2 + 0.1, hd = s.bd / 2 + 0.1, y0 = s.floor + s.plasterH, rows = 6, bh = s.timberH / rows;
  for (const f of [south(s.x, s.z, hw, hd), east(s.x, s.z, hw, hd), west(s.x, s.z, hw, hd)]) {
    for (let r = 0; r < rows; r++) {
      if (r % 2 && acc.keep()) rect(acc, f, TIMBER, 0, y0 + r * bh, f.w, y0 + (r + 1) * bh, 0.015, 0.05 + 0.04 * hash01(s.x, r, f.n[0] + 60));
      if (r && acc.keep()) rect(acc, f, 0x33241a, 0, y0 + r * bh - 0.012, f.w, y0 + r * bh + 0.012, 0.025);
      const joint = (0.1 + 0.8 * hash01(s.x + r, s.z, f.n[0] + 61)) * f.w;
      if (r % 2 === 0 && acc.keep()) rect(acc, f, 0x33241a, joint - 0.012, y0 + r * bh, joint + 0.012, y0 + (r + 1) * bh, 0.026);
    }
    if (f.n[2]) patch(acc, f, 0xa59482, hash01(s.x, s.z, f.n[0] + 62) * f.w, y0 + s.timberH * 0.6, 0.7, 0.25, 0.03, s.x + 4, 5);
  }
}

/** One roof slope: courses of shingles (shadow seams and paler courses), ragged tabs along the eave, moss and silvered patches. */
function slope(/** @type {Acc} */ acc, /** @type {House} */ s, /** @type {number} */ side) {
  const R = s.roof, a = R.w / 2, L = Math.hypot(a, R.h), ux = (-side * a) / L, uy = R.h / L; // up the slope
  const f = /** @type {Face} */ ({ o: [s.x + side * a, R.y0, s.z - R.d / 2], u: [0, 0, 1], v: [ux, uy, 0], n: [(side * R.h) / L, a / L, 0], w: R.d });
  const courses = Math.round(L / 0.34);
  for (let k = 1; k < courses; k++) {
    const b = (k / courses) * L;
    if (k % 2 === 0 && acc.keep()) rect(acc, f, R.hex, 0.02, b, R.d - 0.02, b + L / courses, 0.016, 0.075);
  }
  const tabs = Math.round(R.d / 1.0);
  for (let k = 0; k < tabs; k++) if (acc.keep()) acc.tri(at(f, (k / tabs) * R.d, 0.02, 0.03), at(f, ((k + 1) / tabs) * R.d, 0.02, 0.03), at(f, ((k + 0.5) / tabs) * R.d, -0.0 + 0.3, 0.03), 0x1e150f, f.n);
  for (let k = 0; k < 2; k++) patch(acc, f, MOSS, (0.1 + 0.8 * hash01(s.x, s.z + k, 70 + side)) * R.d, 0.5 + hash01(s.x + k, s.z, 71 + side) * 1.6, 0.5 + 0.4 * hash01(s.z, k, 72), 0.3, 0.032, s.x + k + side, 5);
  patch(acc, f, 0xb4a690, (0.15 + 0.7 * hash01(s.x, s.z, 73 + side)) * R.d, 2.2 + hash01(s.z, s.x, 74) * 1.5, 0.8, 0.35, 0.034, s.z + side, 4);
}

function house(/** @type {Acc} */ acc, /** @type {House} */ s) {
  plinth(acc, s);
  plaster(acc, s);
  boards(acc, s);
  slope(acc, s, 1);
  slope(acc, s, -1);
}

/** The chalets' and the dairy's numbers, read from the plan exactly as alpinebuildings.js reads them. */
export function houses() {
  /** @type {House[]} */ const list = P.CHALETS.map((h, i) => {
    const bd = 5.0, floor = gy(h.x, h.z) + 0.3;
    return { x: h.x, z: h.z, bw: 6.4, bd, floor, low: gy(h.x, h.z + bd / 2) - 0.1, plasterH: 2.4, timberH: 1.5, pl: 0.15, roof: { w: 8.0, d: 6.0, h: 2.3, y0: floor + 3.7, hex: ROOFS[i % ROOFS.length] } };
  });
  const D = P.DAIRY, floor = gy(D.x, D.z) + 0.2;
  list.push({ x: D.x, z: D.z, bw: 5.0, bd: 3.4, floor, low: gy(D.x, D.z + 1.7) - 0.1, plasterH: 2.2, timberH: 0, pl: 0.2, roof: { w: 6.0, d: 4.4, h: 1.7, y0: floor + 2.2, hex: 0x6a5a4c } });
  return list;
}

/** Everything, into one accumulator. */
export function weatherAll(/** @type {Acc} */ acc) {
  weatherWall(acc);
  for (const s of houses()) house(acc, s);
} // (the boulders are coloured in the stage itself by boulder(), at no extra triangles)

/** Adds the stone pass to the world's life object (same object back): its dispose also takes the weathering away. */
export function withStone(/** @type {{ dispose: () => void }} */ life, /** @type {{ scene: THREE.Scene, tier?: Parameters<typeof stoneRung>[0] }} */ ctx) {
  const stone = createAlpineStone(ctx), done = life.dispose;
  life.dispose = () => { stone.dispose(); done.call(life); };
  return life;
}

/** The pass for the world's life(): one mesh (or none on LITE). Still, so `update` does nothing and reduced motion is the same picture. */
export function createAlpineStone(/** @type {{ scene: THREE.Scene, tier?: Parameters<typeof stoneRung>[0] }} */ ctx) {
  const rung = stoneRung(ctx.tier);
  if (rung === 'lite') return { update() {}, dispose() {}, triangles: 0, mesh: null };
  const acc = makeAcc(rung === 'low');
  weatherAll(acc);
  const geo = acc.geometry(), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'alpine:weather';
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });
  ctx.scene.add(mesh);
  return { update() {}, dispose() { ctx.scene.remove(mesh); geo.dispose(); mat.dispose(); }, triangles: acc.triangles(), mesh };
}
