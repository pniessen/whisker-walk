// =============================================================================
// CENOTE PUEBLO, BEAUTY PASS "ROCK AND BARK" (2026-12-22): the texture of what stands there. The village's walls, rim and trunks were flat-painted boxes and tubes; this layer gives them the wear they would really have.
//   WHAT (all seeded, none random): whitewashed walls with rain streaks, rising damp, chips down to the adobe, hairline cracks, green mould on the shaded faces, and a footing of rough grey stones; weathered doors and shutters;
//   barrel-tile roofs with their courses, hips and eaves; the limestone rim with bedding planes, honey and grey bands, solution pits, a green waterline, lichen and moss on its ledges and tops, and rubble at its foot;
//   fig and tamarind trunks with bark, lichen, moss on the shaded flank and buttress roots; the well's stones; the apron's flagstones; the weathered bell post.
//   WHY THESE: a village on karst in the warm lowlands (the design's made-up composite, no real place) really has limestone (bedded, pitted, stained by iron and algae, lichen on the sun side, moss where it is damp), lime-washed adobe walls whose plaster chips away to show the sandy
//   earth underneath, barrel-tile roofs, and fig and tamarind (ficus and Tamarindus) trees: all of it truly occurs together. No sacred site, no sign, no writing, no figure (the design's care rules).
// HOW: ONE mesh of thin, alpha-cut decals (an atlas painted once: cenotebeautytex.js) laid 1 to 2 cm proud of the surfaces, and ONE small mesh of real relief (plinth stones, roof hips and eaves, roots, rubble): two draw calls,
// no collider, no light, no motion (so reduced motion is the same still frame). LOW keeps the decals of the nearer things only (about a third of high); LITE draws none. Nothing here moves, reads a clock or draws a random number.
// Lives in the lazy stage (cenotestageb.js calls addWeathering inside its draw); nothing here is in the start-up chunk.
// =============================================================================
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './cenoteplan.js';
import * as Q from './cenotepuebloplan.js';
import { TILES, uvRect, weatheringAtlas } from './cenotebeautytex.js';

export const WEAR = Object.freeze({ maxTriangles: 2500, drawCalls: 2 });
const hy = P.hillY;
const WALL_HEX = /** @type {Record<string, number>} */ ({ whitewash: Q.LOOK.whitewash, ochre: Q.LOOK.ochre, palepink: 0xe6c4c0, paleblue: 0xc4d4e0 }); // the same four as the stage's walls
const LIMESTONE = 0xe9dfc2, STONE = 0xe4dcc4, BARK = 0x7a5a42, WOOD = 0x6b4a2e, DOOR = 0x4f7ab8, SHUTTER = 0xe0b83c;
const PLINTH = [0xb9ae98, 0xa89e8a, 0xc4b9a2, 0x9c9384];
const RUBBLE = [0xdcd0b0, 0xcfc4a6, 0xc4b99c, 0xb3ae8a];

/** The rung a tier asks for: 'high', 'low' (a low tier) or 'lite' (no shadows at all).
 * @param {unknown} tier */
export function wearRung(tier) {
  if (typeof tier === 'string') return tier === 'lite' || tier === 'low' ? tier : 'high';
  const t = /** @type {{ name?: string, shadows?: boolean, rung?: number } | null | undefined} */ (tier);
  if (!t) return 'high';
  if (t.shadows === false || t.name === 'lite') return 'lite';
  return t.name === 'low' || (t.rung ?? 0) >= 3 ? 'low' : 'high';
}

const _c = new THREE.Color();
/** @type {Map<number, number[]>} */ const rgbs = new Map();
/** @param {number} hex */
const rgb = (hex) => { let v = rgbs.get(hex); if (!v) { _c.setHex(hex); rgbs.set(hex, (v = [_c.r, _c.g, _c.b])); } return v; };

/** Flat-shaded triangles gathered into one geometry. */
class Buf {
  constructor() { /** @type {number[]} */ this.p = []; /** @type {number[]} */ this.n = []; /** @type {number[]} */ this.c = []; /** @type {number[]} */ this.u = []; this.tris = 0; }
  /** One triangle; `n` (or, null, "the way that faces up") says which side is the front.
   * @param {number[]} a @param {number[]} b @param {number[]} c @param {number[] | null} n @param {number} hex @param {number[][]} [uv] */
  tri(a, b, c, n, hex, uv) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let g = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const len = Math.hypot(g[0], g[1], g[2]) || 1; g = g.map((v) => v / len);
    const flip = n ? g[0] * n[0] + g[1] * n[1] + g[2] * n[2] < 0 : g[1] < 0;
    const [q, r] = flip ? [c, b] : [b, c], [uq, ur] = uv ? (flip ? [uv[2], uv[1]] : [uv[1], uv[2]]) : [[0, 0], [0, 0]];
    const nn = flip ? g.map((v) => -v) : g, col = rgb(hex);
    for (const [pt, u] of /** @type {[number[], number[]][]} */ ([[a, uv ? uv[0] : [0, 0]], [q, uq], [r, ur]])) { this.p.push(pt[0], pt[1], pt[2]); this.n.push(nn[0], nn[1], nn[2]); this.c.push(col[0], col[1], col[2]); this.u.push(u[0], u[1]); }
    this.tris++;
  }
  /** A quad a(bottom left) b(bottom right) c(top right) d(top left).
   * @param {number[]} a @param {number[]} b @param {number[]} c @param {number[]} d @param {number[] | null} n @param {number} hex @param {number[][]} [uv] */
  quad(a, b, c, d, n, hex, uv) { this.tri(a, b, c, n, hex, uv && [uv[0], uv[1], uv[2]]); this.tri(a, c, d, n, hex, uv && [uv[0], uv[2], uv[3]]); }
  /** A whole (already placed) geometry, with its own normals and uvs.
   * @param {THREE.BufferGeometry} g @param {number} hex */
  geo(g, hex) {
    const f = g.index ? g.toNonIndexed() : g, p = f.attributes.position, nr = f.attributes.normal, uv = f.attributes.uv, col = rgb(hex);
    for (let i = 0; i < p.count; i++) { this.p.push(p.getX(i), p.getY(i), p.getZ(i)); this.n.push(nr.getX(i), nr.getY(i), nr.getZ(i)); this.c.push(col[0], col[1], col[2]); this.u.push(uv.getX(i), uv.getY(i)); }
    this.tris += p.count / 3; g.dispose();
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}

/** A geometry's uvs moved into a tile of the atlas.
 * @param {THREE.BufferGeometry} g @param {string} tile */
function remapUV(g, tile) {
  const { u0, u1, v0, v1 } = uvRect(tile), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
}

/** @typedef {{ cx: number, cz: number, n: number[], len: number, top: number, tile: string, hex: number, uSpan?: number, vMax?: number, salt?: number, off?: number, y0?: number }} Face */
/** A decal on a vertical face: centred on (cx, cz) on the surface, facing n = [nx, nz], `len` wide, from the ground (or y0) up to `top`.
 * @param {Buf} B @param {Face} o */
function wallFace(B, o) {
  const [nx, nz] = o.n, rx = nz, rz = -nx, h = o.len / 2, off = o.off ?? 0.02, salt = o.salt ?? 1;
  const lx = o.cx - rx * h + nx * off, lz = o.cz - rz * h + nz * off, qx = o.cx + rx * h + nx * off, qz = o.cz + rz * h + nz * off;
  const yl = o.y0 ?? hy(lz) - 0.04, yr = o.y0 ?? hy(qz) - 0.04;
  const t = uvRect(o.tile), span = o.uSpan ?? 1, w = t.u1 - t.u0;
  const u0 = t.u0 + w * hash01(o.cx, o.cz, salt) * (1 - span), u1 = u0 + w * span, flip = hash01(o.cz, o.cx, salt + 3) < 0.5;
  const ul = flip ? u1 : u0, ur = flip ? u0 : u1, v1 = t.v0 + (t.v1 - t.v0) * (o.vMax ?? 1);
  B.quad([lx, yl, lz], [qx, yr, qz], [qx, o.top, qz], [lx, o.top, lz], [nx, 0, nz], o.hex, [[ul, t.v0], [ur, t.v0], [ur, v1], [ul, v1]]);
}

/** A thin beam from a to b (three faces: the top and both sides).
 * @param {Buf} B @param {number[]} a @param {number[]} b @param {number} w @param {number} h @param {number} hex */
function beam(B, a, b, w, h, hex) {
  const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, sx = (-dz / l) * (w / 2), sz = (dx / l) * (w / 2);
  const p = (/** @type {number[]} */ q, /** @type {number} */ k, /** @type {number} */ up) => [q[0] + sx * k, q[1] + up, q[2] + sz * k];
  B.quad(p(a, -1, h), p(b, -1, h), p(b, 1, h), p(a, 1, h), [0, 1, 0], hex);
  B.quad(p(a, -1, 0), p(b, -1, 0), p(b, -1, h), p(a, -1, h), [-sx, 0, -sz], hex);
  B.quad(p(b, 1, 0), p(a, 1, 0), p(a, 1, h), p(b, 1, h), [sx, 0, sz], hex);
}

/** The house's plan, as the stage draws it.
 * @param {{ x: number, z: number, w: number, roof: string, colour: string }} h */
function houseShape(h) { return { gy: hy(h.z), H: 3 + hash01(h.x, h.z, 5) * 0.5, d: h.w * 0.9, hex: WALL_HEX[h.colour] ?? Q.LOOK.whitewash }; }

/** @param {Buf} B @param {Buf | null} R @param {boolean} all */
function houses(B, R, all) {
  Q.HOUSES.forEach((h, i) => {
    const { gy, H, d, hex } = houseShape(h), top = gy + H - 0.02, faceX = h.x < 0 ? 1 : -1; // faceX: the side that looks to the lane
    const faces = [{ n: [1, 0], cx: h.x + h.w / 2, cz: h.z, len: d }, { n: [-1, 0], cx: h.x - h.w / 2, cz: h.z, len: d }, { n: [0, 1], cx: h.x, cz: h.z + d / 2, len: h.w }, { n: [0, -1], cx: h.x, cz: h.z - d / 2, len: h.w }];
    for (const f of faces) {
      if (!all && f.n[0] === -faceX) continue; // low rungs: the back of the house, away from the lane, is left plain
      const shaded = f.n[0] > 0 || f.n[1] > 0;
      wallFace(B, { ...f, top, hex, tile: `wall${(shaded ? 2 : 0) + (hash01(f.cx, f.cz, 8) < 0.5 ? 0 : 1)}`, salt: i * 7 + 1 });
      if (R && f.n[0] !== -faceX) { // the footing of rough stones along the lane side and the two flanks
        const n = Math.max(2, Math.round(f.len / 1.5)), rx = f.n[1], rz = -f.n[0];
        for (let k = 0; k < n; k++) {
          const s = ((k + 0.5) / n - 0.5) * f.len, w = (f.len / n) * 0.9, ht = 0.22 + 0.2 * hash01(f.cx + k, f.cz, 3 + i), sx = f.cx + rx * s, sz = f.cz + rz * s, hex2 = PLINTH[Math.floor(hash01(sx, sz, 9) * 4)];
          const ox = f.n[0] * 0.07, oz = f.n[1] * 0.07, y0 = hy(sz) - 0.05, a = [sx - rx * w / 2 + ox, y0, sz - rz * w / 2 + oz], b = [sx + rx * w / 2 + ox, y0, sz + rz * w / 2 + oz];
          R.quad(a, b, [b[0], y0 + ht, b[2]], [a[0], y0 + ht, a[2]], [f.n[0], 0, f.n[1]], hex2);
          const wx = f.n[0] * -0.07, wz = f.n[1] * -0.07; // the top of the stone, sloping back into the wall
          R.quad([a[0], y0 + ht, a[2]], [b[0], y0 + ht, b[2]], [b[0] + wx, y0 + ht + 0.03, b[2] + wz], [a[0] + wx, y0 + ht + 0.03, a[2] + wz], [0, 1, 0], hex2 + 0x0a0a0a);
        }
      }
    }
    const door = { cx: h.x + faceX * (h.w / 2 + 0.08), cz: h.z, n: [faceX, 0], len: 1.0, top: gy + 1.88, y0: gy + 0.02, hex: i === 4 ? DOOR : 0x7a5638, tile: `door${i % 2}`, salt: i };
    wallFace(B, door);
    wallFace(B, { cx: door.cx, cz: h.z + 1.6, n: [faceX, 0], len: 0.7, top: gy + 2.48, y0: gy + 1.62, hex: i === 2 ? SHUTTER : 0x8a6a4a, tile: `door${(i + 1) % 2}`, salt: i + 20 });
    if (h.roof === 'terracotta') roof(B, R, h, gy + H, i);
  });
}

/** The barrel-tile roof of a house: the decal on its four slopes, and (relief) its hips and eaves.
 * @param {Buf} B @param {Buf | null} R @param {{ x: number, z: number, w: number }} h @param {number} yb @param {number} i */
function roof(B, R, h, yb, i) {
  const w = h.w, k = [[0.5515, -0.5515], [0.4964, 0.4964], [-0.5515, 0.5515], [-0.4964, -0.4964]].map(([a, c]) => [h.x + a * w, yb, h.z + c * w]); // the cone's four corners (a yawed, squashed pyramid)
  const apex = [h.x, yb + 1.1, h.z], t = uvRect('roof');
  for (let j = 0; j < 4; j++) {
    const a = k[j], b = k[(j + 1) % 4], e1 = [a[0] - apex[0], a[1] - apex[1], a[2] - apex[2]], e2 = [b[0] - apex[0], b[1] - apex[1], b[2] - apex[2]];
    let g = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(g[0], g[1], g[2]); g = g.map((v) => (g[1] < 0 ? -v : v) / l);
    const lift = (/** @type {number[]} */ p) => [p[0] + g[0] * 0.02, p[1] + g[1] * 0.02, p[2] + g[2] * 0.02], mid = (t.u0 + t.u1) / 2;
    B.tri(lift(apex), lift(a), lift(b), g, Q.LOOK.terracotta,[[mid, t.v1], [t.u0, t.v0], [t.u1, t.v0]]);
    if (R) { beam(R, [a[0], yb - 0.03, a[2]], [b[0], yb - 0.03, b[2]], 0.2, 0.1, 0xa9573a); beam(R, [apex[0], apex[1] - 0.02, apex[2]], [a[0], yb + 0.02, a[2]], 0.13, 0.07, 0xb4603f); }
  }
}

/** The limestone rim: faces, tops, outer face of the last ring, and rubble at the foot.
 * @param {Buf} B @param {Buf | null} R @param {boolean} all */
function rim(B, R, all) {
  let rocks = 0;
  for (const b of P.rimBlocks()) {
    const ox = Math.cos(b.yaw), oz = -Math.sin(b.yaw), tx = -oz, tz = ox, top = b.h - 0.01;
    const ring2 = b.ring === 2;
    if (!all && b.i % 2) continue; // low rungs: every other block
    wallFace(B, { cx: b.x - ox * 0.65, cz: b.z - oz * 0.65, n: [-ox, -oz], len: 0.9, top, vMax: Math.min(1, (top + 0.04) / 4), tile: `rim${(b.i + b.ring) % 4}`, hex: LIMESTONE, salt: b.i + b.ring * 40 + 2 });
    if (ring2) wallFace(B, { cx: b.x + ox * 0.65, cz: b.z + oz * 0.65, n: [ox, oz], len: 0.9, top, vMax: Math.min(1, (top + 0.04) / 4), tile: `rim${(b.i + 1) % 4}`, hex: LIMESTONE, salt: b.i + 99 });
    for (const [s, at] of /** @type {[number, boolean][]} */ ([[-1, b.i === 0], [1, b.last]])) { // the arc's two ends show a block's side
      if (at) wallFace(B, { cx: b.x + tx * s * 0.45, cz: b.z + tz * s * 0.45, n: [tx * s, tz * s], len: 1.3, top, vMax: Math.min(1, (top + 0.04) / 4), tile: `rim${(b.ring + (s > 0 ? 2 : 0)) % 4}`, hex: LIMESTONE, salt: b.ring + 60 });
    }
    if (all) {
      const t = uvRect(`top${(b.i + b.ring) % 2}`), y = top + 0.022, p = (/** @type {number} */ a, /** @type {number} */ c) => [b.x + ox * a * 0.65 + tx * c * 0.45, y, b.z + oz * a * 0.65 + tz * c * 0.45];
      B.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), [0, 1, 0], LIMESTONE, [[t.u0, t.v0], [t.u1, t.v0], [t.u1, t.v1], [t.u0, t.v1]]);
    }
    if (R && rocks < 30 && hash01(b.x, b.z, 17) < (b.ring === 0 ? 0.55 : ring2 ? 0.22 : 0)) { // fallen blocks and chips at the foot (inside the rim's own colliders: nobody walks there)
      const sd = hash01(b.z, b.x, 5), r = 0.1 + 0.16 * hash01(b.x, 3, b.z), off = (ring2 ? 0.65 + 0.2 + r : -0.65 - 0.18 - r), cx = b.x + ox * off + tx * (sd - 0.5) * 0.6, cz = b.z + oz * off + tz * (sd - 0.5) * 0.6;
      rock(R, cx, cz, r, RUBBLE[Math.floor(hash01(cx, cz, 4) * 4)], rocks++);
    }
  }
}

/** A chunk of stone: a squashed, leaning octahedron half sunk in the ground.
 * @param {Buf} R @param {number} x @param {number} z @param {number} r @param {number} hex @param {number} k */
function rock(R, x, z, r, hex, k) {
  const y = hy(z), j = (/** @type {number} */ s) => 0.75 + 0.5 * hash01(x + s, z, k), sx = r * j(1), sy = r * 0.6 * j(2), sz = r * j(3), lean = (hash01(z, x, k) - 0.5) * 0.5;
  const v = [[sx, 0, 0], [-sx, 0, 0], [0, sy, 0], [0, -sy * 0.6, 0], [0, 0, sz], [0, 0, -sz]].map((q) => [x + q[0] + lean * q[1], y + sy * 0.35 + q[1], z + q[2]]);
  for (const [a, b] of [[0, 4], [4, 1], [1, 5], [5, 0]]) { R.tri(v[a], v[b], v[2], null, hex); R.tri(v[b], v[a], v[3], [0, -1, 0], hex - 0x181410); }
}

/** @param {Buf} B @param {Buf | null} R @param {boolean} all */
function trees(B, R, all) {
  const list = [...Q.figTamarindRows(), ...P.PLAZA_TREES.map((t) => ({ x: t.x, z: t.z, s: 1.5 }))];
  list.forEach((t, i) => {
    const y = hy(t.z), g = new THREE.CylinderGeometry(0.2 * t.s + 0.012, 0.34 * t.s + 0.012, 2.6 * t.s, 7, 1, true);
    g.translate(t.x, y + 1.3 * t.s, t.z); remapUV(g, hash01(t.x, t.z, 6) < 0.5 ? 'bark0' : 'bark1'); B.geo(g, BARK);
    if (!R || !all) return;
    for (let k = 0; k < 4; k++) { // buttress roots, fanned round the foot
      const a = hash01(t.x, t.z, 20 + k) * 1.2 + (k * Math.PI) / 2, dx = Math.cos(a), dz = Math.sin(a), px = -dz, pz = dx, rt = 0.34 * t.s, rr = (0.35 + 0.22 * hash01(k, t.x, t.z)) * t.s;
      const K = [t.x + dx * rt * 0.9, y + 0.42 * t.s, t.z + dz * rt * 0.9], L = [t.x + dx * rt + px * 0.11 * t.s, y - 0.02, t.z + dz * rt + pz * 0.11 * t.s], Rr = [t.x + dx * rt - px * 0.11 * t.s, y - 0.02, t.z + dz * rt - pz * 0.11 * t.s], T = [t.x + dx * (rt + rr), y - 0.03, t.z + dz * (rt + rr)];
      R.tri(K, L, T, null, 0x5f4636 + (i % 3) * 0x030201); R.tri(K, T, Rr, null, 0x6b503c + (i % 3) * 0x030201);
    }
  });
}

/** The apron's flagstones, the well's stones, the bell post, the two low walls, the garden wall.
 * @param {Buf} B @param {boolean} all */
function stoneworks(B, all) {
  const C0 = Q.CENOTE, r0 = Q.APRON.rMin + 0.01, r1 = Q.APRON.rMax - 0.02, t = uvRect('apron'), n = 12, sub = 3;
  for (let s = 0; s < n; s++) for (let q = 0; q < sub; q++) {
    const a0 = ((s + q / sub) / n) * Math.PI * 2, a1 = ((s + (q + 1) / sub) / n) * Math.PI * 2, u0 = t.u0 + ((t.u1 - t.u0) * q) / sub, u1 = t.u0 + ((t.u1 - t.u0) * (q + 1)) / sub;
    const pt = (/** @type {number} */ a, /** @type {number} */ r) => [C0.x + Math.cos(a) * r, 0.067, C0.z + Math.sin(a) * r];
    B.quad(pt(a0, r0), pt(a1, r0), pt(a1, r1), pt(a0, r1), [0, 1, 0], STONE, [[u0, t.v0], [u1, t.v0], [u1, t.v1], [u0, t.v1]]);
  }
  const L = Q.PLAZA, y = hy(L.z), well = new THREE.CylinderGeometry(1.212, 1.312, 0.95, 14, 1, true);
  well.translate(L.x - 4, y + 0.45, L.z); remapUV(well, 'well'); B.geo(well, 0xe9dfc2);
  const pv = uvRect('paving'), px0 = L.x - L.w / 2, pz1 = L.z - 0.5 + (L.d - 1) / 2, pz0 = pz1 - (L.d - 1), cols = 6, rws = 4; // the paving's top (a box 22 m by 13 m, its top 2 cm over the hill's height)
  for (let i = 0; i < cols; i++) for (let j = 0; j < rws; j++) {
    const x0 = px0 + (L.w * i) / cols, x1 = px0 + (L.w * (i + 1)) / cols, z0 = pz0 + ((pz1 - pz0) * j) / rws, z1 = pz0 + ((pz1 - pz0) * (j + 1)) / rws, yy = y + 0.04;
    B.quad([x0, yy, z1], [x1, yy, z1], [x1, yy, z0], [x0, yy, z0], [0, 1, 0], STONE, [[pv.u0, pv.v0], [pv.u1, pv.v0], [pv.u1, pv.v1], [pv.u0, pv.v1]]);
  }
  const bx = L.x + 3, bz = L.z - 2;
  for (const n2 of [[1, 0], [-1, 0], [0, 1], [0, -1]]) wallFace(B, { cx: bx + n2[0] * 0.11, cz: bz + n2[1] * 0.11, n: n2, len: 0.22, top: y + 2.68, hex: WOOD, tile: 'bark1', uSpan: 0.4, salt: 2 });
  const W = P.DOORWAY_WALL, wy = hy(W.z), I = Q.IGUANA_WALL;
  for (const s of [1, -1]) {
    wallFace(B, { cx: W.x + s * 0.25, cz: W.z, n: [s, 0], len: W.len, top: wy + 2.88, hex: WALL_HEX.whitewash, tile: s > 0 ? 'wall1' : 'wall2', salt: 40 });
    wallFace(B, { cx: I.x, cz: I.z + s * 0.275, n: [0, s], len: I.len, top: hy(I.z) + I.h - 0.02, vMax: 0.36, hex: WALL_HEX.whitewash, tile: s > 0 ? 'wall3' : 'wall0', salt: 50 });
  }
  wallFace(B, { cx: W.x + 0.33, cz: W.z, n: [1, 0], len: 1.2, top: wy + 2.08, y0: wy + 0.02, hex: DOOR, tile: 'door1', salt: 45 });
  if (!all) return;
  const E = Q.CENOTEPUEBLO_BOUNDS; // the garden wall at the north edge, seen from the plaza
  for (let x = E.minX; x < E.maxX; x += 3) wallFace(B, { cx: x + 1.5, cz: E.minZ, n: [0, 1], len: 3, top: hy(E.minZ) + 2.88, uSpan: 0.5, hex: hash01(x, 1, 3) < 0.5 ? WALL_HEX.whitewash : WALL_HEX.ochre, tile: `wall${2 + (Math.abs(x) % 2)}`, salt: x });
}

/** The weathering, built for a rung: { decals, relief, tris }. 'lite' builds nothing. Pure and deterministic: the same call, the same geometry.
 * @param {string} rung */
export function buildWeathering(rung) {
  if (rung === 'lite') return { decals: null, relief: null, tris: 0, decalTris: 0 };
  const all = rung === 'high', B = new Buf(), R = all ? new Buf() : null;
  houses(B, R, all); rim(B, R, all); trees(B, R, all); stoneworks(B, all);
  return { decals: B.build(), relief: R ? R.build() : null, tris: B.tris + (R ? R.tris : 0), decalTris: B.tris };
}

/** Adds the two meshes to the scene (none on lite) and returns them. `tier` is the walk's tier or a rung name.
 * @param {THREE.Scene} scene @param {unknown} tier */
export function addWeathering(scene, tier) {
  const rung = wearRung(tier), { decals, relief } = buildWeathering(rung), out = /** @type {THREE.Mesh[]} */ ([]);
  if (!decals) return out;
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92, map: weatheringAtlas(), transparent: true, alphaTest: 0.02, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const flags = { noContactShadow: true, noMerge: true };
  const m = new THREE.Mesh(decals, mat); m.name = 'cenote:wear-decals'; m.castShadow = false; m.receiveShadow = true; m.renderOrder = 1; Object.assign(m.userData, flags); out.push(m);
  if (relief) {
    const r = new THREE.Mesh(relief, litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 })); r.name = 'cenote:wear-relief'; r.castShadow = false; r.receiveShadow = true; Object.assign(r.userData, flags); out.push(r);
  }
  for (const o of out) scene.add(o);
  return out;
}
