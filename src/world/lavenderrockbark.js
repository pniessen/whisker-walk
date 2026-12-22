// Lavender Valley beauty pass: rock and bark. The TEXTURE of what stands there, in two merged meshes (stone, grain), no collider, no light, no motion (so reduced motion is the same still frame).
//   What fills the picture from the cat's path, biggest first: the dry-stone risers between the terraces (now three courses of fitted stones, each course set back a little, long and short stones with staggered joints, a damp mossy foot
//   on the shaded south face, and a capstone row), the trench's banks and the bridge's parapets in the same stone, the farmhouse (stone walls under worn lime wash with a damp foot, long-and-short quoins at the corners, lintels and sills,
//   a plinth, and a clay tile roof of ribbed tiles; its roof is now a true hip), the barn (a ribbed tile roof, weathered grained posts) and the trunks (the plane tree's mottled cream-and-olive bark, the old olive's deep fissures,
//   and the olive terraces' twisted bark). Lavender country is limestone terraces, lime-washed farmhouses and clay tiles; olives and plane trees are what really stand there.
// Part of the lazy stage (lavenderstageb.js): it calls draw, and the life hook calls thin() with the tier (LOW keeps the plain half, LITE none). No random number, no clock; every number is hash01 of the piece's own place.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import * as P from './lavenderplan.js';
import { stoneTexture, grainTexture } from './lavenderrbtex.js';

export const RB = Object.freeze({ stone: 'lavender-rb:stone', grain: 'lavender-rb:grain', trianglesMax: 2500, drawsMax: 2 });

/** @typedef {number[]} Vert */
/** @typedef {Vert[]} Acc */
/** @typedef {{ stone: Acc, grain: Acc, trunks: THREE.BufferGeometry[] }} Parts */

const C = (/** @type {number} */ hex) => new THREE.Color(hex);
const LIME = C(0xe6dcc4), WASH_OFF = C(0xb4a88f), DAMP = C(0x7d7a62), MOSS = C(0x6b8545), TILE = C(0xb5694a), TILE_OLD = C(0x8f5640), WOOD = C(0x7a6248), WOOD_GREY = C(0x9a8e7c), RISER = C(0xd4ccbb), CAP = C(0xcbc3b2);
const sm = (/** @type {number} */ t) => t * t * (3 - 2 * t);
/** Smooth value noise: hash01 on a lattice, blended. */
function vnoise(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ salt) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = sm(x - ix), fy = sm(y - iy), h = (/** @type {number} */ a, /** @type {number} */ b) => hash01(ix + a, iy + b, salt);
  return (h(0, 0) * (1 - fx) + h(1, 0) * fx) * (1 - fy) + (h(0, 1) * (1 - fx) + h(1, 1) * fx) * fy;
}
const mix = (/** @type {THREE.Color} */ a, /** @type {THREE.Color} */ b, /** @type {number} */ t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));
const vert = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Color} */ c, /** @type {number} */ u, /** @type {number} */ v) => [x, y, z, c.r, c.g, c.b, u, v];

/** A wall face as a grid of cells: along `d` = (nz, -nx) from (ox, oz) by s0..s1 and up from y0 to y1, standing off the wall by off0 (foot) to off1 (top). Outward normal (nx, nz).
 * @param {Acc} A @param {{ ox: number, oz: number, nx: number, nz: number, s0: number, s1: number, y0: number, y1: number, off0: number, off1: number, nu: number, nv: number, u0: number, u1: number, v0: number, v1: number, col: (s: number, y: number) => THREE.Color }} f */
export function face(A, f) {
  const dx = f.nz, dz = -f.nx, rows = [];
  for (let j = 0; j <= f.nv; j++) {
    const row = [], y = f.y0 + ((f.y1 - f.y0) * j) / f.nv, off = f.off0 + ((f.off1 - f.off0) * j) / f.nv;
    for (let i = 0; i <= f.nu; i++) {
      const s = f.s0 + ((f.s1 - f.s0) * i) / f.nu;
      row.push(vert(f.ox + dx * s + f.nx * off, y, f.oz + dz * s + f.nz * off, f.col(s, y), f.u0 + ((f.u1 - f.u0) * i) / f.nu, f.v0 + ((f.v1 - f.v0) * j) / f.nv));
    }
    rows.push(row);
  }
  for (let j = 0; j < f.nv; j++) for (let i = 0; i < f.nu; i++) A.push(rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j][i], rows[j + 1][i + 1], rows[j + 1][i]);
}

/** A horizontal quad facing up. @param {Acc} A @param {number} x0 @param {number} x1 @param {number} z0 @param {number} z1 @param {number} y @param {THREE.Color} c @param {number[]} uv [u0, v0, u1, v1] */
function topQuad(A, x0, x1, z0, z1, y, c, uv) {
  const a = vert(x0, y, z0, c, uv[0], uv[1]), b = vert(x1, y, z0, c, uv[2], uv[1]), d = vert(x1, y, z1, c, uv[2], uv[3]), e = vert(x0, y, z1, c, uv[0], uv[3]);
  A.push(a, e, d, a, d, b);
}

/** A box with its five outer faces (no underside), mapped by where it stands in the world (so stones of neighbouring boxes carry on). @param {Acc} A */
function boxTo(A, /** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ cz, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {THREE.Color} */ c, su = 2.4, sv = 1.3) {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = cz - d / 2, z1 = cz + d / 2, one = () => c;
  const side = (/** @type {number} */ ox, /** @type {number} */ oz, /** @type {number} */ nx, /** @type {number} */ nz, /** @type {number} */ s0, /** @type {number} */ s1) =>
    face(A, { ox, oz, nx, nz, s0, s1, y0, y1, off0: 0, off1: 0, nu: 1, nv: 1, u0: s0 / su, u1: s1 / su, v0: y0 / sv, v1: y1 / sv, col: one });
  side(0, z1, 0, 1, x0, x1); side(0, z0, 0, -1, -x1, -x0); side(x1, 0, 1, 0, -z1, -z0); side(x0, 0, -1, 0, z0, z1);
  topQuad(A, x0, x1, z0, z1, y1, mix(c, C(0xffffff), 0.08), [x0 / su, z0 / sv, x1 / su, z1 / sv]);
}

// ---- the risers, the trench's banks and the bridge's parapets ------------------------------------------------------------------------------------------------------------------------------------------

/** The riser walls' pieces, as lavenderland.js cuts them (3 m each, none where a ramp or the stream passes): { x0, x1, z, lo, hi }. */
export function riserPieces() {
  const B = P.LAVENDER_BOUNDS, out = /** @type {{ x0: number, x1: number, z: number, lo: number, hi: number }[]} */ ([]);
  for (const [i, w] of P.RISERS.entries()) {
    const hi = P.TERRACES[i + 1].y, lo = P.TERRACES[i].y;
    const gaps = [[-P.BED_HW - 0.45, P.BED_HW + 0.45], ...P.CROSSINGS.filter((c) => c.z === w.z).map((c) => [c.x - P.RAMP_W / 2 - 0.25, c.x + P.RAMP_W / 2 + 0.25])].sort((p, q) => p[0] - q[0]);
    const spans = /** @type {number[][]} */ ([]);
    /** @type {number} */ let from = B.minX;
    for (const [g0, g1] of gaps) { if (g0 > from) spans.push([from, g0]); from = Math.max(from, g1); }
    spans.push([from, B.maxX]);
    for (const [s0, s1] of spans) {
      const n = Math.max(1, Math.round((s1 - s0) / 3));
      for (let k = 0; k < n; k++) out.push({ x0: s0 + ((s1 - s0) * k) / n, x1: s0 + ((s1 - s0) * (k + 1)) / n, z: w.z, lo, hi });
    }
  }
  return out;
}

/** The colour of a stone face at height fraction f (0 foot, 1 top): the stone's own tone, a damp mossy foot where the face is in shade, and a paler dry top. */
function stoneColour(/** @type {THREE.Color} */ base, /** @type {number} */ f, /** @type {number} */ moss, /** @type {number} */ salt) {
  const foot = Math.max(0, 1 - f / 0.45);
  return mix(mix(base, DAMP, 0.28 * foot), MOSS, moss * foot * foot).multiplyScalar(0.96 + 0.1 * f + 0.05 * (hash01(salt, 1, 731) - 0.5));
}

/** @param {Acc} A @param {{ x0: number, x1: number, z: number, lo: number, hi: number }} pc @param {number} level */
function drawRiser(A, pc, level) {
  const { x0, x1, z, lo, hi } = pc, H = hi - lo, key = Math.round(x0 * 7 + z), moss = 0.35 + 0.5 * hash01(key, 1, 732), uo = hash01(key, 2, 733) * 3;
  const col = (/** @type {number} */ k) => (/** @type {number} */ _s, /** @type {number} */ y) => stoneColour(mix(RISER, WASH_OFF, 0.25 * hash01(key, k, 734)), (y - lo) / H, moss, key + k);
  const cap = mix(CAP, WASH_OFF, 0.2 * hash01(key, 5, 736)), u0 = x0 / 2.4 + uo, u1 = x1 / 2.4 + uo;
  if (level < 1) { // the plain half: one face leaning out a little to its coping, and the coping's top
    face(A, { ox: 0, oz: z, nx: 0, nz: 1, s0: x0, s1: x1, y0: lo - 0.06, y1: hi + 0.106, off0: 0.04, off1: 0.1, nu: 1, nv: 1, u0, u1, v0: -0.06 / H, v1: 1.08, col: col(0) });
    topQuad(A, x0, x1, z - 0.7, z + 0.1, hi + 0.106, cap, [u0, 0.38, u1, 0.62]);
    return;
  }
  // three courses, one surface from the foot to the coping (the courses share their edges, so the wall is one piece and nothing can show between them): each course leans a little differently, so the face is faceted and layered
  const p = [0.05, 0.036, 0.052, 0.034].map((v, k) => v + (hash01(key, k, 735) - 0.5) * 0.024);
  for (let k = 0; k < 3; k++) face(A, { ox: 0, oz: z, nx: 0, nz: 1, s0: x0, s1: x1, y0: k === 0 ? lo - 0.06 : lo + (k * H) / 3, y1: lo + ((k + 1) * H) / 3, off0: p[k], off1: p[k + 1], nu: 1, nv: 1, u0, u1, v0: k === 0 ? -0.06 / H : k / 3, v1: (k + 1) / 3, col: col(k) });
  face(A, { ox: 0, oz: z, nx: 0, nz: 1, s0: x0, s1: x1, y0: hi, y1: hi + 0.106, off0: p[3], off1: 0.1, nu: 1, nv: 1, u0, u1, v0: 0.7, v1: 0.9, col: () => cap }); // the coping's lip, standing out over the top course
  topQuad(A, x0, x1, z - 0.7, z + 0.1, hi + 0.106, cap, [u0, 0.38, u1, 0.62]);
}

/** The trench's two banks, as lavenderland.js draws them: for each terrace rectangle that touches the stream, a face from the bed up to the grass. */
export function bankPieces() {
  const out = /** @type {{ side: number, z0: number, z1: number, y: number }[]} */ ([]);
  for (const r of P.terraceRects()) if (Math.abs(r.x0) === P.BED_HW || Math.abs(r.x1) === P.BED_HW) out.push({ side: r.side, z0: r.z0, z1: r.z1, y: r.y });
  return out;
}

/** @param {Acc} A @param {number} level */
function drawBanks(A, level) {
  for (const b of bankPieces()) {
    const n = Math.max(1, Math.round((b.z1 - b.z0) / 3)), x = b.side * P.BED_HW, H = 0.8;
    for (let k = 0; k < n; k++) {
      const z0 = b.z0 + ((b.z1 - b.z0) * k) / n, z1 = b.z0 + ((b.z1 - b.z0) * (k + 1)) / n, key = Math.round(z0 * 5 + b.y * 3 + b.side), nx = -b.side, uo = hash01(key, 1, 737) * 3;
      const [s0, s1] = b.side > 0 ? [z0, z1] : [-z1, -z0]; // along d = (nz, -nx): +z for the east bank, -z for the west
      const col = (/** @type {number} */ j) => (/** @type {number} */ _s, /** @type {number} */ y) => stoneColour(mix(RISER, WASH_OFF, 0.3 * hash01(key, j, 738)), (y - (b.y - H)) / H, 0.3, key + j);
      const courses = level < 1 ? 1 : 2;
      for (let j = 0; j < courses; j++) {
        const ya = b.y - H + (j * H) / courses - (j ? 0.03 : 0.04), yb = b.y - H + ((j + 1) * H) / courses + (j === courses - 1 ? -0.02 : 0);
        face(A, { ox: x, oz: 0, nx, nz: 0, s0, s1, y0: ya, y1: yb, off0: 0.03 - 0.012 * j, off1: 0.025 - 0.012 * j, nu: 1, nv: 1, u0: s0 / 2.4 + uo, u1: s1 / 2.4 + uo, v0: j / 3, v1: (j + 1) / 3 - (j === courses - 1 ? 0.03 : 0), col: col(j) });
      }
    }
  }
}

/** The bridge's parapets: both faces of each wall in courses, and the coping's top. @param {Acc} A @param {number} level */
function drawBridgeStone(A, level) {
  const D = P.BRIDGE_DECK, y = D.y, hw = P.BED_HW + 0.25;
  for (const z of [D.minZ + 0.12, D.maxZ - 0.12]) for (const side of [-1, 1]) {
    const nz = side, oz = z + side * 0.14, key = Math.round(z * 3 + side), courses = level < 1 ? 1 : 2;
    for (let j = 0; j < courses; j++) {
      const ya = y + (j * 0.545) / courses - 0.02, yb = y + ((j + 1) * 0.545) / courses;
      face(A, { ox: 0, oz, nx: 0, nz, s0: nz > 0 ? -hw : -hw, s1: hw, y0: ya, y1: yb, off0: 0.012, off1: 0.012, nu: 1, nv: 1, u0: 0, u1: (2 * hw) / 1.6, v0: j / 3, v1: (j + 1) / 3 - (j === courses - 1 ? 0.03 : 0), col: (_s, yy) => stoneColour(mix(RISER, WASH_OFF, 0.3 * hash01(key, j, 739)), (yy - y) / 0.55, 0.15, key + j) });
    }
  }
  if (level >= 1) for (const z of [D.minZ + 0.12, D.maxZ - 0.12]) topQuad(A, -hw - 0.1, hw + 0.1, z - 0.2, z + 0.2, y + 0.635, CAP, [0, 0.38, (2 * hw) / 2.4, 0.62]);
}

// ---- the farmhouse -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

/** The farmhouse's roof as the true hip it was meant to be: the base corners and the apex (the stage draws the same shape). */
export function farmRoof(/** @type {number} */ y) {
  const F = P.FARMHOUSE, W = 5, D = 3.6, H = 3, hx = (W + 0.8) / 2, hz = (D + 0.8) / 2;
  return { hx, hz, y: y + H, apex: [F.x, y + H + 1.5, F.z], F };
}

/** A grid of tiles over a planar quad (or, when the top edge is one point, a triangle). `uv` maps a point to the grain map.
 * @param {Acc} A @param {number[]} p00 @param {number[]} p10 @param {number[]} p01 @param {number[]} p11 @param {number} nu @param {number} nv @param {number[]} hint
 * @param {(f: number[]) => THREE.Color} colour @param {number} rib @param {number} run @param {number} lift */
function roofGrid(A, p00, p10, p01, p11, nu, nv, hint, colour, rib, run, lift) {
  const V = (/** @type {number[]} */ a) => new THREE.Vector3(...a);
  let n = V(p10).sub(V(p00)).cross(V(p01).sub(V(p00)));
  if (n.lengthSq() < 1e-9) n = V(p10).sub(V(p00)).cross(V(p11).sub(V(p00)));
  if (n.dot(new THREE.Vector3(...hint)) < 0) { [p00, p10] = [p10, p00]; [p01, p11] = [p11, p01]; n.negate(); }
  n.normalize();
  const e = V(p10).sub(V(p00)).normalize(), top = V(p01).add(V(p11)).multiplyScalar(0.5), mid = V(p00).add(V(p10)).multiplyScalar(0.5), f = top.sub(mid).normalize();
  const at = (/** @type {number} */ i, /** @type {number} */ j) => {
    const a = V(p00).lerp(V(p10), i / nu), b = V(p01).lerp(V(p11), i / nu), p = a.lerp(b, j / nv).addScaledVector(n, lift), q = p.clone().sub(V(p00));
    return vert(p.x, p.y, p.z, colour([i / nu, j / nv]), q.dot(e) / rib, q.dot(f) / run);
  };
  const apex = V(p01).distanceTo(V(p11)) < 1e-6;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    if (apex && j === nv - 1) { A.push(at(i, j), at(i + 1, j), at(i, nv)); continue; }
    A.push(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i, j + 1));
  }
}

/** The roof's colour: clay tile in patches of older and newer, with a green tinge on the shaded (south) faces. */
function tileColour(/** @type {number} */ salt, /** @type {number} */ shade, /** @type {number[]} */ p, /** @type {number} */ ox, /** @type {number} */ oz) {
  return (/** @type {number[]} */ f) => {
    const n = vnoise((f[0] * 5 + ox) * 0.9, (f[1] * 4 + oz) * 0.9, salt), c = mix(TILE, TILE_OLD, n * 1.1 - 0.25);
    return mix(c, MOSS, shade * (0.18 + 0.55 * vnoise(f[0] * 6 + p[0], f[1] * 3, salt + 9)) * (0.4 + 0.6 * (1 - f[1]))).multiplyScalar(0.9 + 0.2 * hash01(Math.round(f[0] * 7), Math.round(f[1] * 5), salt));
  };
}

/** @param {Parts} S @param {{ y: (x: number, z: number) => number }} ground @param {number} level */
function drawFarmhouse(S, ground, level) {
  const F = P.FARMHOUSE, W = 5, D = 3.6, H = 3, y = ground.y(F.x, F.z);
  const walls = [{ nx: 0, nz: 1, ox: 0, oz: F.z + D / 2, c: F.x, half: W / 2, shade: 1 }, { nx: 0, nz: -1, ox: 0, oz: F.z - D / 2, c: F.x, half: W / 2, shade: 0 }, { nx: 1, nz: 0, ox: F.x + W / 2, oz: 0, c: F.z, half: D / 2, shade: 1 }, { nx: -1, nz: 0, ox: F.x - W / 2, oz: 0, c: F.z, half: D / 2, shade: 0 }];
  for (const w of walls) { // the lime-washed stone walls: the wash worn off in patches (the stone shows), damp at the foot, and mossy on the shaded south and east faces
    const sc = w.nx === 0 ? (w.nz > 0 ? w.c : -w.c) : (w.nx > 0 ? -w.c : w.c), key = Math.round(w.nx * 3 + w.nz * 5 + F.x);
    face(S.stone, {
      ox: w.ox, oz: w.oz, nx: w.nx, nz: w.nz, s0: sc - w.half, s1: sc + w.half, y0: y - 0.06, y1: y + H, off0: 0.012, off1: 0.012, nu: level < 1 ? 1 : 4, nv: level < 1 ? 1 : 3,
      u0: (sc - w.half) / 2.4, u1: (sc + w.half) / 2.4, v0: -0.05, v1: H / 1.3,
      col: (s, yy) => {
        const worn = Math.max(0, vnoise(s * 0.8, yy * 0.9, 741 + key) - 0.5) * 2.4;
        let c = mix(LIME, WASH_OFF, worn * 0.8);
        const foot = Math.max(0, 1 - (yy - y) / 0.7);
        c = mix(mix(c, DAMP, 0.35 * foot), MOSS, w.shade * foot * foot * 0.6);
        return c.multiplyScalar(0.94 + 0.08 * ((yy - y) / H)); // a little darker under the eaves' shade is the roof's own shadow
      },
    });
  }
  const hint = (/** @type {number[]} */ ...v) => v;
  const R = farmRoof(y), a = R.apex, cs = [[F.x - R.hx, R.y, F.z + R.hz], [F.x + R.hx, R.y, F.z + R.hz], [F.x + R.hx, R.y, F.z - R.hz], [F.x - R.hx, R.y, F.z - R.hz]];
  for (let k = 0; k < 4; k++) { // the four hips of the tile roof
    const p = cs[k], q = cs[(k + 1) % 4], out = [(p[0] + q[0]) / 2 - F.x, 0.6, (p[2] + q[2]) / 2 - F.z], south = out[2] > 0.5 ? 1 : 0, east = out[0] > 0.5 ? 0.5 : 0;
    roofGrid(S.grain, p, q, a, a, level < 1 ? 2 : 4, level < 1 ? 1 : 3, hint(...out), tileColour(750 + k, Math.max(south, east), p, k * 3, k), 1.44, 1.6, 0.03);
  }
  if (level < 1) return;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { // quoins: long and short stones alternate up each corner, set a little proud of both faces
    const cx = F.x + sx * (W / 2), cz = F.z + sz * (D / 2);
    for (let k = 0; k < 5; k++) {
      const h = H / 5 - 0.02, yy = y + (k + 0.5) * (H / 5), longX = (k + (sx + sz > 0 ? 1 : 0)) % 2 === 0, lw = 0.62 + 0.1 * hash01(k, sx + 2, 742 + sz), sw = 0.3;
      const bw = longX ? lw : sw, bd = longX ? sw : lw, qx = cx + sx * (0.05 - bw / 2), qz = cz + sz * (0.05 - bd / 2);
      boxTo(S.stone, qx, yy, qz, bw, h, bd, mix(C(0xe2d9c3), WASH_OFF, 0.2 + 0.3 * hash01(k, sx * 3 + sz, 743)).multiplyScalar(k === 0 ? 0.85 : 1));
    }
  }
  const south = [-1.5, 0, 1.5].map((dx) => [F.x + dx, F.z + D / 2 + 0.03, 0]), north = [[F.x + 1.4, F.z - D / 2 - 0.03, 0]], ends = [[F.x + W / 2 + 0.03, F.z, 1], [F.x - W / 2 - 0.03, F.z, 1]];
  for (const [wx, wz, turn] of [...south, ...north, ...ends]) { // a stone lintel above and a sill below each window and its shutters
    const lw = turn ? 0.2 : 1.75, ld = turn ? 1.75 : 0.2, off = turn ? [Math.sign(wx - F.x) * 0.04, 0] : [0, Math.sign(wz - F.z) * 0.04];
    boxTo(S.stone, wx + off[0], y + 1.9 + 0.58, wz + off[1], lw, 0.16, ld, C(0xcfc7b4));
    boxTo(S.stone, wx + off[0] * 1.5, y + 1.9 - 0.52, wz + off[1] * 1.5, turn ? 0.26 : 1.5, 0.07, turn ? 1.5 : 0.26, C(0xbdb4a0));
  }
  boxTo(S.stone, F.x - 1.6, y + 2.0, F.z - D / 2 - 0.05, 1.3, 0.2, 0.2, C(0xcfc7b4)); // the door's lintel
  for (const s of [-1, 1]) boxTo(S.stone, F.x - 1.6 + s * 0.58, y + 0.95, F.z - D / 2 - 0.03, 0.18, 1.9, 0.14, C(0xd2cab8)); // and its jambs
}

// ---- the barn ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

/** @param {Parts} S @param {{ y: (x: number, z: number) => number }} ground @param {number} level */
function drawBarn(S, ground, level) {
  const b = P.BARN, y = ground.y(b.x, b.z), hw = b.w / 2 - 0.4, hd = b.d / 2 - 0.4, top = 3.6, ex = (b.w + 0.8) / 2, ez = (b.d + 1.0) / 2, ridge = y + top + 2.2;
  for (const s of [1, -1]) { // the two slopes of the gable roof (north: lit, south: in shade and greener)
    const eaves = y + top;
    roofGrid(S.grain, [b.x - ex, eaves, b.z + s * ez], [b.x + ex, eaves, b.z + s * ez], [b.x - ex, ridge, b.z], [b.x + ex, ridge, b.z], level < 1 ? 5 : 10, level < 1 ? 1 : 3, [0, 1, s], tileColour(760 + s, s > 0 ? 1 : 0, [s, 0, 0], 2, s), 1.44, 1.6, 0.035);
  }
  for (const e of [1, -1]) { // the two gable ends: weathered vertical boards, silvered, damp and dark at the foot
    const gx = b.x + e * (ex + 0.03), boards = (/** @type {number[]} */ f) => mix(mix(WOOD, WOOD_GREY, 0.75 + 0.3 * vnoise(f[0] * 4 + e, f[1] * 3, 768)), DAMP, Math.max(0, 0.5 - f[1]) * 0.5).multiplyScalar(0.88 + 0.2 * hash01(Math.round(f[0] * 9), e, 769));
    roofGrid(S.grain, [gx, y + top, b.z - ez], [gx, y + top, b.z + ez], [gx, ridge, b.z], [gx, ridge, b.z], level < 1 ? 2 : 4, level < 1 ? 1 : 3, [e, 0, 0], boards, 1.2, 2.4, 0.0);
  }
  if (level < 1) return;
  for (let k = 0; k < 8; k++) { // cross-beams under the roof's flat underside, as a farm barn shows them from below
    const g = new THREE.BoxGeometry(0.15, 0.18, 2 * ez - 0.3).toNonIndexed(), n = g.attributes.position.count, cc = mix(WOOD, WOOD_GREY, 0.25 + 0.3 * hash01(k, 2, 767));
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [cc.r, cc.g, cc.b]).flat(), 3));
    const uv = g.attributes.uv; for (let q = 0; q < n; q++) uv.setXY(q, uv.getX(q) * 0.3, uv.getY(q) * 1.2);
    g.translate(b.x - 7.0 + k * 2.0, y + top - 0.1, b.z);
    S.trunks.push(g);
  }
  boxTo(S.grain, b.x, ridge + 0.07, b.z, b.w + 0.9, 0.16, 0.36, C(0xa35a3e), 1.44, 1.6); // the ridge row of tiles
  for (const x of [-hw, -hw / 3, hw / 3, hw]) for (const z of [-hd, hd]) { // weathered, grained posts: silvered towards the top, damp and dark at the foot
    const px = b.x + x, pz = b.z + z, h = 0.146, key = Math.round(x * 3 + z);
    for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const sc = nz !== 0 ? (nz > 0 ? px : -px) : (nx > 0 ? -pz : pz);
      face(S.grain, { ox: nx ? px + nx * h : 0, oz: nz ? pz + nz * h : 0, nx, nz, s0: sc - h, s1: sc + h, y0: y - 0.05, y1: y + top, off0: 0.004, off1: 0.004, nu: 1, nv: 2, u0: 0, u1: 0.6, v0: 0, v1: 2.6, col: (_s, yy) => mix(mix(WOOD, WOOD_GREY, ((yy - y) / top) * 0.7 + 0.2 * hash01(key, nx + nz, 765)), DAMP, Math.max(0, 1 - (yy - y) / 0.5) * 0.5).multiplyScalar(0.9 + 0.15 * hash01(key, 2, 766)) });
    }
  }
}

/** The hive's low dry-stone wall: the plain blocks wear a shell of fitted stones, ragged along the top, mossy on the shaded east side. */
function drawLowWall(/** @type {Acc} */ A, /** @type {{ y: (x: number, z: number) => number }} */ ground, /** @type {number} */ level) {
  const w = P.lowWall();
  for (const c of P.hedgeRun()) {
    if (c.kind !== 'wall') continue;
    const y = ground.y(c.x, c.z), j = hash01(c.x, c.z, 790), h = w.h * (0.97 + 0.12 * j) + 0.03;
    boxTo(A, c.x, y - 0.03 + h / 2, c.z, 0.6, h, 1.05, mix(mix(RISER.clone().multiplyScalar(0.86), WASH_OFF, 0.35 * j), MOSS, level < 1 ? 0 : 0.18 * hash01(c.z, 1, 791)), 1.6, w.h);
  }
}

// ---- the trunks ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

/** A tree's own skin: one round tube, a hair outside the plain trunk, ribbed and fissured, flaring into the ground, in the bark's own colours. Smooth-shaded, the seam welded.
 * @param {{ x: number, y: number, z: number, h: number, around: number, rings: number, r0: number, r1: number, roll?: number, seed: number, flare?: number, ridge?: number, twist?: number, urep: number, vscale: number, colour: (th: number, hh: number, furrow: boolean) => THREE.Color, hug?: number }} o */
export function tube(o) {
  const cols = o.around + 1, pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), uv = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]), lobes = 4 + Math.floor(hash01(o.seed, 1, 771) * 3), lobeAt = hash01(o.seed, 2, 772) * Math.PI * 2, H = /** @type {number[]} */ ([]);
  for (let j = 0; j <= o.rings; j++) H.push(-0.14 + (o.h + 0.14) * Math.pow(j / o.rings, 1.3));
  H.forEach((hh, j) => {
    const t = Math.max(0, hh) / o.h, shift = hash01(Math.floor(hh * 3), o.seed, 773) < 0.5 ? 0 : 1;
    for (let i = 0; i < cols; i++) {
      const ii = i % o.around, th = (ii / o.around) * Math.PI * 2 + (o.twist ?? 0) * t;
      const lobe = Math.pow(Math.max(0, Math.cos(lobes * 0.5 * (th - lobeAt))), 2), fl = 1 + (o.flare ?? 0.3) * lobe * Math.exp(-Math.max(hh, 0) / (0.1 * o.h + 0.12)) + 0.1 * Math.exp(-Math.max(hh, 0) / 0.12);
      const furrow = j > 0 && (ii + shift + (hash01(ii, j, o.seed) < 0.16 ? 1 : 0)) % 3 === 0;
      const hug = o.hug !== undefined && Math.cos(th - o.hug) > 0.8 ? 0.4 : 1; // flat where a thing sits on the trunk (the hollow's rim)
      const r = (o.r0 + (o.r1 - o.r0) * t) * fl * (furrow || j === 0 ? 1 : 1 + (o.ridge ?? 0.06) * hug) * (1 + 0.012 * (hash01(ii, j, o.seed + 5) - 0.5));
      pos.push(Math.sin(th) * r, hh, Math.cos(th) * r);
      const c = o.colour(th, hh, furrow);
      col.push(c.r, c.g, c.b);
      uv.push((i / o.around) * o.urep, hh * o.vscale);
    }
  });
  for (let j = 0; j < o.rings; j++) for (let i = 0; i < o.around; i++) { const a = j * cols + i; idx.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const nrm = g.attributes.normal, v = new THREE.Vector3();
  for (let j = 0; j <= o.rings; j++) { v.fromBufferAttribute(nrm, j * cols).add(new THREE.Vector3().fromBufferAttribute(nrm, j * cols + o.around)).normalize(); nrm.setXYZ(j * cols, v.x, v.y, v.z); nrm.setXYZ(j * cols + o.around, v.x, v.y, v.z); } // the seam is welded
  g.translate(0, -o.h / 2, 0);
  if (o.roll) g.rotateZ(o.roll);
  g.translate(o.x, o.y + o.h / 2, o.z);
  const out = g.toNonIndexed();
  g.dispose();
  return out;
}

/** The plane tree: cream, olive-green and tan bark in mottled patches that flake away, as plane bark does, with a damp mossy foot on the shaded (south-east) side. */
function drawPlane(/** @type {Parts} */ S, /** @type {{ y: (x: number, z: number) => number }} */ ground, /** @type {number} */ level) {
  const p = P.planeTree(), y = ground.y(p.x, p.z), CREAM = C(0xcfc6ac), OLIVE = C(0x8d9b70), TAN = C(0xa68c6c), DARK = C(0x5c503e);
  S.trunks.push(tube({
    x: p.x, y, z: p.z, h: 2.4 * p.s, around: level < 1 ? 10 : 14, rings: level < 1 ? 4 : 7, r0: 0.3 * p.s * 1.05, r1: 0.2 * p.s * 1.05, seed: 31, flare: 0.35, ridge: 0.035, urep: 2.5, vscale: 0.08,
    colour: (th, hh, furrow) => {
      const n = vnoise(th * 2.2, hh * 1.6, 780), m = vnoise(th * 3.1 + 4, hh * 2.4, 781);
      let c = mix(mix(CREAM, OLIVE, Math.max(0, n - 0.38) * 3), TAN, Math.max(0, m - 0.55) * 3);
      if (furrow) c = mix(c, DARK, 0.4);
      const shade = Math.max(0, (Math.sin(th) + Math.cos(th)) / Math.SQRT2), foot = Math.max(0, 1 - hh / 0.9);
      return mix(c, MOSS, shade * shade * foot * 0.8).multiplyScalar(0.92 + 0.1 * hash01(Math.round(th * 5), Math.round(hh * 4), 782));
    },
  }));
}

/** The old olive at the hive: deep fissures and twisted ridges, grey-green lichen, a damp mossy foot; the dark hollow keeps its rim (the skin lies flat there). */
function drawHiveOlive(/** @type {Parts} */ S, /** @type {{ y: (x: number, z: number) => number }} */ ground, /** @type {number} */ level) {
  const o = P.hiveOlive(), y = ground.y(o.x, o.z);
  S.trunks.push(tube({
    x: o.x, y, z: o.z, h: 2.0, around: level < 1 ? 10 : 14, rings: level < 1 ? 4 : 6, r0: 0.78 * 1.04, r1: 0.5 * 1.04, roll: 0.08, seed: 41, flare: 0.3, ridge: 0.09, twist: 1.1, urep: 2, vscale: 0.12, hug: Math.PI / 2,
    colour: (th, hh, furrow) => {
      let c = mix(C(0x7a6a56), C(0x9a8b74), vnoise(th * 2, hh * 2, 783));
      if (furrow) c = mix(c, C(0x2e261c), 0.6);
      else if (vnoise(th * 3 + 1, hh * 2.5, 784) > 0.74) c = mix(c, C(0xa7b28f), 0.6); // grey-green lichen on the ridges
      const shade = Math.max(0, (Math.sin(th) + Math.cos(th)) / Math.SQRT2), foot = Math.max(0, 1 - hh / 0.8);
      return mix(c, MOSS, shade * foot * 0.7);
    },
  }));
}

/** The olive terraces' trunks: short and twisted, silvery grey-brown with lichen. */
function drawOlives(/** @type {Parts} */ S, /** @type {{ y: (x: number, z: number) => number }} */ ground, /** @type {number} */ level) {
  if (level < 1) return;
  P.oliveTerraces().forEach((o, i) => {
    const y = ground.y(o.x, o.z), j = hash01(o.x, o.z, 29);
    S.trunks.push(tube({
      x: o.x, y, z: o.z, h: 1.2 * o.s, around: 7, rings: 2, r0: 0.2 * o.s * 1.12, r1: 0.12 * o.s * 1.12, roll: (j - 0.5) * 0.3, seed: 50 + i, flare: 0.25, ridge: 0.12, twist: 1.6, urep: 1, vscale: 0.2,
      colour: (th, hh, furrow) => {
        let c = mix(C(0x6e6150), C(0x9a8e7a), vnoise(th * 2 + i, hh * 3, 785));
        if (furrow) c = mix(c, C(0x2e261c), 0.5);
        return mix(c, MOSS, Math.max(0, Math.sin(th)) * Math.max(0, 1 - hh / 0.4) * 0.5);
      },
    }));
  });
}

/** A flat-shaded geometry from a list of triangle vertices (position, colour, uv). */
function accGeo(/** @type {Acc} */ A) {
  const pos = new Float32Array(A.length * 3), col = new Float32Array(A.length * 3), uv = new Float32Array(A.length * 2);
  A.forEach((v, i) => { pos.set(v.slice(0, 3), i * 3); col.set(v.slice(3, 6), i * 3); uv.set(v.slice(6, 8), i * 2); });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** The pieces of the pass at `level` (1 full, 0.5 the plain half; 0 nothing): two merged meshes. */
export function make(/** @type {number} */ level, /** @type {{ y: (x: number, z: number) => number }} */ ground = P.createLavenderGround()) {
  if (level <= 0) return [];
  /** @type {Parts} */ const S = { stone: [], grain: [], trunks: [] };
  for (const pc of riserPieces()) drawRiser(S.stone, pc, level);
  drawBanks(S.stone, level);
  drawBridgeStone(S.stone, level);
  drawLowWall(S.stone, ground, level);
  drawFarmhouse(S, ground, level);
  drawBarn(S, ground, level);
  drawPlane(S, ground, level);
  drawHiveOlive(S, ground, level);
  drawOlives(S, ground, level);
  const out = /** @type {THREE.Mesh[]} */ ([]);
  const build = (/** @type {THREE.BufferGeometry[]} */ geos, /** @type {THREE.Texture} */ map, /** @type {string} */ name) => {
    const g = mergeGeometries(geos);
    for (const x of geos) x.dispose();
    const mat = /** @type {THREE.MeshStandardMaterial} */ (litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 }));
    mat.map = map;
    mat.polygonOffset = true; mat.polygonOffsetFactor = -1; mat.polygonOffsetUnits = -1;
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.castShadow = false; m.receiveShadow = true;
    Object.assign(m.userData, { noContactShadow: true, noMerge: true, noCast: true });
    out.push(m);
  };
  build([accGeo(S.stone)], stoneTexture(), RB.stone);
  build([accGeo(S.grain), ...S.trunks], grainTexture(), RB.grain);
  return out;
}

/** Adds the rock-and-bark meshes to the scene (full detail). */
export function draw(/** @type {import('three').Scene} */ scene, /** @type {{ y: (x: number, z: number) => number } | undefined} */ ground = undefined) { for (const m of make(1, ground)) scene.add(m); }

/** The tier's share: LITE (bare) none, LOW the plain half, else all. */
export function tierLevel(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier) return 1;
  const rung = tier.rung ?? 0;
  if (tier.bare === true || tier.name === 'lite' || rung >= 7) return 0;
  return tier.name === 'low' || tier.shadows === false || rung >= 3 ? 0.5 : 1;
}

/** Re-draws the meshes for the tier (the life hook calls it once, when the walk starts). */
export function thin(/** @type {import('three').Scene} */ scene, /** @type {Parameters<typeof tierLevel>[0]} */ tier) {
  const level = tierLevel(tier);
  if (level >= 1) return;
  for (const o of [...scene.children]) {
    if (o.name === RB.stone || o.name === RB.grain) { scene.remove(o); const m = /** @type {THREE.Mesh} */ (o); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); }
  }
  for (const m of make(level)) scene.add(m);
}
