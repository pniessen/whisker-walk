// LAKE AND FEN AT DUSK: NATURE CORNERS, THE SMALL PARTS (beauty pass). The pieces the corners (lakefencorners.js) are composed of, each painted per face into a soup (lakefenbark.js's):
// a bracket fungus (a half-disc shelf with a pale rim, a dark red-brown top and a cream underside, the red-belted conk of a spruce log), a toadstool, a spruce cone, a snail, a mussel shell,
// an egg, a nest's cup, a sedge mound and a tapering limb. Round things stay round: every one is a rounded blob or a ringed tube, never a stack of cones. No random draw (hash01 only).
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

/** @typedef {import('./lakefenbark.js').Soup} Soup */
/** @typedef {[number, number, number]} V3 */

const _c = new THREE.Color();
export const rgb = (/** @type {number} */ hex) => { _c.setHex(hex); return /** @type {V3} */ ([_c.r, _c.g, _c.b]); };
const mix = (/** @type {V3} */ a, /** @type {V3} */ b, /** @type {number} */ t) => /** @type {V3} */ ([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
const tone = (/** @type {V3} */ c, /** @type {number} */ k) => /** @type {V3} */ ([c[0] * k, c[1] * k, c[2] * k]);

/** One flat (or smooth, with `nrm`) triangle, wound to face away from `from` (a point inside its solid). */
export function flat(/** @type {Soup} */ s, /** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ from, /** @type {V3} */ col, /** @type {V3[] | undefined} */ nrm = undefined) {
  let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
  let ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
  let nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const mx = (a[0] + b[0] + c[0]) / 3, my = (a[1] + b[1] + c[1]) / 3, mz = (a[2] + b[2] + c[2]) / 3;
  if (nx * (mx - from[0]) + ny * (my - from[1]) + nz * (mz - from[2]) < 0) { const t = b; b = c; c = t; nx = -nx; ny = -ny; nz = -nz; if (nrm) nrm = [nrm[0], nrm[2], nrm[1]]; }
  const len = Math.hypot(nx, ny, nz) || 1;
  s.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  for (let i = 0; i < 3; i++) { s.col.push(col[0], col[1], col[2]); if (nrm) s.nor.push(nrm[i][0], nrm[i][1], nrm[i][2]); else s.nor.push(nx / len, ny / len, nz / len); }
}
const quadF = (/** @type {Soup} */ s, /** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ d, /** @type {V3} */ from, /** @type {V3} */ col, /** @type {V3[] | undefined} */ nrm = undefined) => {
  flat(s, a, b, c, from, col, nrm && [nrm[0], nrm[1], nrm[2]]); flat(s, a, c, d, from, col, nrm && [nrm[0], nrm[2], nrm[3]]);
};

/** A rounded lump: an icosphere pushed about, squashed to rx, ry, rz, turned by yaw, never below `floor`, each face painted by `paint(faceIndex, upness, height01)`. */
export function blob(/** @type {Soup} */ s, /** @type {{ x: number, y: number, z: number, rx: number, ry: number, rz: number, yaw?: number, seed?: number, detail?: number, jit?: number, floor?: number, paint: (i: number, up: number, h: number) => V3 }} */ o) {
  const { x, y, z, rx, ry, rz, yaw = 0, seed = 0, detail = 0, jit = 0.1, floor = -Infinity } = o;
  const g = new THREE.IcosahedronGeometry(1, detail), pa = g.attributes.position, cy = Math.cos(yaw), sy = Math.sin(yaw);
  const pts = /** @type {V3[]} */ ([]);
  for (let i = 0; i < pa.count; i++) {
    let px = pa.getX(i), py = pa.getY(i), pz = pa.getZ(i);
    const k = 1 - jit + 2 * jit * hash01(Math.round(px * 40) + seed, Math.round(py * 40), Math.round(pz * 40));
    px *= k * rx; py *= k * ry; pz *= k * rz;
    pts.push([x + px * cy + pz * sy, Math.max(y + py, floor), z - px * sy + pz * cy]);
  }
  g.dispose();
  const from = /** @type {V3} */ ([x, y, z]);
  for (let f = 0; f < pts.length; f += 3) {
    const a = pts[f], b = pts[f + 1], c = pts[f + 2];
    const up = ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])) / (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) || 1);
    flat(s, a, b, c, from, o.paint(f / 3, Math.abs(up), Math.max(0, Math.min(1, ((a[1] + b[1] + c[1]) / 3 - (y - ry)) / (2 * ry || 1)))));
  }
}

/** A tapering limb from a to b: a ringed tube with smooth normals, each face its own tone of `hex` (bark, silvered wood), the far end capped in `capHex`. */
export function limb(/** @type {Soup} */ s, /** @type {{ a: V3, b: V3, r0: number, r1: number, hex: number, seg?: number, rings?: number, seed?: number, capHex?: number, capA?: number, k?: number, moss?: number }} */ o) {
  const { a, b, r0, r1, seg = 6, rings = 1, seed = 0, moss = 0 } = o, base = rgb(o.hex), MOSS = rgb(0x4f7a2c);
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], dl = Math.hypot(dx, dy, dz) || 1, d = [dx / dl, dy / dl, dz / dl];
  const h = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let ux = d[1] * h[2] - d[2] * h[1], uy = d[2] * h[0] - d[0] * h[2], uz = d[0] * h[1] - d[1] * h[0];
  const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
  const vx = d[1] * uz - d[2] * uy, vy = d[2] * ux - d[0] * uz, vz = d[0] * uy - d[1] * ux;
  const dir = (/** @type {number} */ i) => { const t = ((i % seg) / seg) * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t); return /** @type {V3} */ ([ux * c + vx * sn, uy * c + vy * sn, uz * c + vz * sn]); };
  const pt = (/** @type {number} */ j, /** @type {number} */ i) => {
    const t = j / rings, r = (r0 + (r1 - r0) * t) * (1 + 0.1 * (hash01(seed + (i % seg), j, 51) - 0.5)), n = dir(i);
    return /** @type {V3} */ ([a[0] + dx * t + n[0] * r, a[1] + dy * t + n[1] * r, a[2] + dz * t + n[2] * r]);
  };
  const mid = (/** @type {number} */ j) => /** @type {V3} */ ([a[0] + dx * (j + 0.5) / rings, a[1] + dy * (j + 0.5) / rings, a[2] + dz * (j + 0.5) / rings]);
  for (let j = 0; j < rings; j++) {
    for (let i = 0; i < seg; i++) {
      const k = (o.k ?? 1) * (0.82 + 0.3 * hash01(seed + i, j, 52));
      let col = tone(base, k);
      if (moss > 0) { const n0 = dir(i), n1 = dir(i + 1), ny = (n0[1] + n1[1]) / 2, nx = (n0[0] + n1[0]) / 2, nz = (n0[2] + n1[2]) / 2, am = moss * Math.max(0, Math.min(1, 0.2 + 0.75 * ny + 0.55 * (nx * 0.55 + nz * 0.83) + 0.35 * (hash01(seed + i, j, 70) - 0.5))); col = mix(col, MOSS, am * (0.55 + 0.45 * hash01(seed + i, j, 72))); } // moss painted into the bark: mostly on top and on the shaded side
      quadF(s, pt(j, i), pt(j, i + 1), pt(j + 1, i + 1), pt(j + 1, i), mid(j), col, [dir(i), dir(i + 1), dir(i + 1), dir(i)]);
    }
  }
  if (o.capA !== undefined) {
    const cap = rgb(o.capA), c = /** @type {V3} */ ([a[0] - d[0] * r0 * 0.12, a[1] - d[1] * r0 * 0.12, a[2] - d[2] * r0 * 0.12]);
    for (let i = 0; i < seg; i++) flat(s, pt(0, i), pt(0, i + 1), c, mid(0), tone(cap, 0.85 + 0.3 * hash01(seed, i, 71)));
  }
  if (o.capHex !== undefined) {
    const cap = rgb(o.capHex), c = /** @type {V3} */ ([b[0] + d[0] * r1 * 0.2, b[1] + d[1] * r1 * 0.2, b[2] + d[2] * r1 * 0.2]);
    for (let i = 0; i < seg; i++) flat(s, pt(rings, i), pt(rings, i + 1), c, mid(rings - 1), tone(cap, 0.9 + 0.2 * hash01(seed, i, 53)));
  }
}

/** A bracket fungus: a half-disc shelf grown out of bark at (x, y, z), facing (ox, oz) (a unit vector), `r` deep. Dark red-brown top with a pale growing rim, a cream underside; 24 triangles. */
export function shelf(/** @type {Soup} */ s, /** @type {{ x: number, y: number, z: number, ox: number, oz: number, r: number, top?: number, rim?: number, seed?: number }} */ o) {
  const { x, y, z, ox, oz, r, seed = 0 } = o, tx = -oz, tz = ox, N = 6;
  const top = rgb(o.top ?? 0x5c3326), rimC = rgb(o.rim ?? 0xe6d6a8), under = rgb(0xdccfa6);
  const rimAt = (/** @type {number} */ i, /** @type {number} */ dy) => {
    const phi = -Math.PI / 2 + (i / N) * Math.PI, rr = r * (0.88 + 0.12 * hash01(seed, i, 54));
    return /** @type {V3} */ ([x + ox * Math.cos(phi) * rr + tx * Math.sin(phi) * rr, y - r * 0.05 + dy, z + oz * Math.cos(phi) * rr + tz * Math.sin(phi) * rr]);
  };
  const t0 = /** @type {V3} */ ([x, y + r * 0.16, z]), u0 = /** @type {V3} */ ([x, y - r * 0.2, z]), inside = /** @type {V3} */ ([x + ox * r * 0.4, y - r * 0.02, z + oz * r * 0.4]);
  for (let i = 0; i < N; i++) {
    const a = rimAt(i, 0), b = rimAt(i + 1, 0), a2 = rimAt(i, -r * 0.34), b2 = rimAt(i + 1, -r * 0.34);
    flat(s, t0, a, b, inside, tone(top, 0.8 + 0.4 * hash01(seed, i, 55)));
    quadF(s, a, b, b2, a2, inside, rimC);
    flat(s, u0, a2, b2, inside, tone(under, 0.9 + 0.15 * hash01(seed, i, 56)));
  }
}

/** A toadstool: a six-sided stem, a rounded cap (apex, shoulder, rim) and pale gills. `spots`: a fly agaric's white flecks on the red cap. 36 triangles. */
export function toadstool(/** @type {Soup} */ s, /** @type {{ x: number, z: number, y?: number, h: number, r: number, cap: number, stem?: number, spots?: boolean, seed?: number }} */ o) {
  const { x, z, h, r, seed = 0 } = o, y = o.y ?? 0, N = 6, cap = rgb(o.cap), gill = rgb(0xd8cdb0);
  limb(s, { a: [x, y - 0.01, z], b: [x, y + h * 0.78, z], r0: r * 0.3, r1: r * 0.2, hex: o.stem ?? 0xe8e0cc, seg: N, rings: 1, seed });
  const ring = (/** @type {number} */ i, /** @type {number} */ rad, /** @type {number} */ yy) => { const t = (i / N) * Math.PI * 2 + 0.3; return /** @type {V3} */ ([x + Math.cos(t) * rad, y + yy, z + Math.sin(t) * rad]); };
  const apex = /** @type {V3} */ ([x, y + h, z]), inside = /** @type {V3} */ ([x, y + h * 0.7, z]), under = /** @type {V3} */ ([x, y + h * 0.74, z]);
  for (let i = 0; i < N; i++) {
    const p = ring(i, r * 0.62, h * 0.93), q = ring(i + 1, r * 0.62, h * 0.93), e = ring(i, r, h * 0.76), f = ring(i + 1, r, h * 0.76);
    const spot = o.spots && (i + seed) % 2 === 0;
    flat(s, apex, p, q, inside, spot ? tone(cap, 0.9) : cap);
    quadF(s, p, q, f, e, inside, o.spots && (i + seed) % 3 === 0 ? [1, 0.95, 0.85] : tone(cap, 0.92));
    flat(s, under, e, f, apex, tone(gill, 0.95));
  }
}

/** A spruce cone lying on the ground: a long scaled egg, its scales as per-face tones. 20 triangles. */
export function cone(/** @type {Soup} */ s, /** @type {{ x: number, z: number, yaw: number, len?: number, seed?: number }} */ o) {
  const len = o.len ?? 0.15, base = rgb(0x6a4a30);
  blob(s, { x: o.x, y: len * 0.2, z: o.z, rx: len / 2, ry: len * 0.2, rz: len * 0.2, yaw: o.yaw, seed: o.seed ?? 0, jit: 0.07, floor: -0.01, paint: (i) => tone(base, 0.75 + 0.5 * hash01(i, o.seed ?? 0, 57)) });
}

/** A garden snail: a banded shell on a long pale body with a raised head. About 60 triangles; about 8 cm long. */
export function snail(/** @type {Soup} */ s, /** @type {{ x: number, y: number, z: number, yaw: number, seed?: number }} */ o) {
  const { x, y, z, yaw } = o, seed = o.seed ?? 0, cs = Math.cos(yaw), sn = Math.sin(yaw);
  const at = (/** @type {number} */ u, /** @type {number} */ dy) => /** @type {[number, number]} */ ([x + u * cs, z - u * sn + 0 * dy]);
  const body = rgb(0xb8aa94), shell = rgb(0xc2a066), band = rgb(0x6a4628);
  const [bx, bz] = at(0.0, 0);
  blob(s, { x: bx, y: y + 0.008, z: bz, rx: 0.042, ry: 0.011, rz: 0.014, yaw, seed, jit: 0.05, paint: (i, up) => tone(body, 0.85 + 0.25 * up + 0.1 * hash01(i, seed, 58)) });
  const [hx, hz] = at(0.045, 0);
  blob(s, { x: hx, y: y + 0.017, z: hz, rx: 0.014, ry: 0.014, rz: 0.011, yaw, seed: seed + 1, jit: 0.05, paint: () => tone(body, 1) });
  const [sx, sz] = at(-0.008, 0);
  blob(s, { x: sx, y: y + 0.036, z: sz, rx: 0.03, ry: 0.03, rz: 0.026, yaw, seed: seed + 2, jit: 0.05, paint: (i) => (i % 2 ? band : tone(shell, 0.9 + 0.2 * hash01(i, seed, 59))) });
}

/** A swan mussel's shell lying open on the sand: a flat oval, olive-brown outside, a pale rim. 20 triangles. */
export function shell(/** @type {Soup} */ s, /** @type {{ x: number, z: number, yaw: number, r?: number, seed?: number }} */ o) {
  const r = o.r ?? 0.05, out = rgb(0x6b6246), pale = rgb(0xd6cfbc);
  blob(s, { x: o.x, y: r * 0.1, z: o.z, rx: r, ry: r * 0.28, rz: r * 0.55, yaw: o.yaw, seed: o.seed ?? 0, jit: 0.04, floor: 0, paint: (i, up) => (up > 0.55 ? tone(out, 0.8 + 0.3 * hash01(i, o.seed ?? 0, 60)) : pale) });
}

/** A pebble or a stone on the ground: a blob of grey, 20 triangles. */
export function pebble(/** @type {Soup} */ s, /** @type {{ x: number, z: number, r: number, hex?: number, seed?: number }} */ o) {
  const base = rgb(o.hex ?? 0x8c8a94);
  blob(s, { x: o.x, y: o.r * 0.25, z: o.z, rx: o.r, ry: o.r * 0.55, rz: o.r * 0.8, yaw: hash01(o.x, o.z, 61) * 6.28, seed: o.seed ?? 0, jit: 0.12, floor: 0, paint: (i, up) => tone(base, 0.72 + 0.3 * up + 0.2 * hash01(i, o.seed ?? 0, 62)) });
}

/** A nest in a sedge mound: the low mound (dark foot, olive flank, straw crown), a woven bowl of dry grass with a raised, rounded rim round a dark lined cup, and `eggs` pale olive eggs with brown flecks. About 130 triangles; the bowl is 36 cm across. */
export function nest(/** @type {Soup} */ s, /** @type {{ x: number, z: number, r: number, h: number, eggs?: number, seed?: number }} */ o) {
  const { x, z, r, h, seed = 0 } = o, N = 10;
  const foot = rgb(0x3d4a2c), flank = rgb(0x586238), crown = rgb(0x8c8048), straw = rgb(0xb8a86a), cup = rgb(0x4a4030), egg = rgb(0xb9c19a), fleck = rgb(0x6a5a3c);
  const ringAt = (/** @type {number} */ rad, /** @type {number} */ y, /** @type {number} */ i) => {
    const t = (i / N) * Math.PI * 2 + seed, k = 1 + 0.16 * (hash01(seed + (i % N), Math.round(rad * 100), 63) - 0.5);
    return /** @type {V3} */ ([x + Math.cos(t) * rad * k, y, z + Math.sin(t) * rad * k]);
  };
  const inside = /** @type {V3} */ ([x, h * 0.5, z]);
  const bowl = /** @type {[number, number][]} */ ([[0.2, h * 0.98], [0.225, h * 1.5], [0.2, h * 1.9], [0.135, h * 1.55], [0.1, h * 1.12]]); // [radius, height]: out, up, over the rim, down inside, the cup's floor
  for (let i = 0; i < N; i++) {
    const f0 = ringAt(r, -0.01, i), f1 = ringAt(r, -0.01, i + 1), m0 = ringAt(r * 0.66, h * 0.5, i), m1 = ringAt(r * 0.66, h * 0.5, i + 1), c0 = ringAt(bowl[0][0], bowl[0][1], i), c1 = ringAt(bowl[0][0], bowl[0][1], i + 1);
    quadF(s, f0, f1, m1, m0, inside, tone(foot, 0.9 + 0.3 * hash01(seed, i, 64)));
    quadF(s, m0, m1, c1, c0, inside, i % 3 === 0 ? tone(crown, 0.9 + 0.2 * hash01(seed, i, 65)) : tone(flank, 0.85 + 0.35 * hash01(seed, i, 65)));
    for (let j = 0; j < bowl.length - 1; j++) {
      const a = ringAt(bowl[j][0], bowl[j][1], i), b = ringAt(bowl[j][0], bowl[j][1], i + 1), c = ringAt(bowl[j + 1][0], bowl[j + 1][1], i + 1), d = ringAt(bowl[j + 1][0], bowl[j + 1][1], i);
      quadF(s, a, b, c, d, [x, h * 1.5, z], tone(j > 2 ? cup : straw, 0.7 + 0.5 * hash01(seed + j, i, 66))); // woven: each strip of the bowl its own straw tone; the lining dark
    }
    flat(s, [x, bowl[4][1], z], ringAt(bowl[4][0], bowl[4][1], i), ringAt(bowl[4][0], bowl[4][1], i + 1), [x, h * 3, z], tone(cup, 0.8 + 0.4 * hash01(seed, i, 68)));
  }
  const n = o.eggs ?? 4;
  for (let k = 0; k < n; k++) {
    const t = (k / n) * Math.PI * 2 + 0.5, d = k ? 0.05 : 0.005;
    blob(s, { x: x + Math.cos(t) * d, y: bowl[4][1] + 0.014, z: z + Math.sin(t) * d, rx: 0.03, ry: 0.024, rz: 0.022, yaw: t, seed: seed + k, jit: 0.04, paint: (i) => (i % 3 === 0 ? fleck : tone(egg, 0.9 + 0.2 * hash01(i, seed + k, 69))) });
  }
}
