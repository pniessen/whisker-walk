// SNOWVILLE, BEAUTY PASS "ROCK AND BARK": the texture of what stands there, so nothing looks new or plastic. Granite and gneiss boulders really lie loose in a high valley like this one, so the boulders get their layers
// (strata that dip a little, a dark crack at each ledge, vertical joints that break, orange and grey-green crust lichen, moss on the shaded north side) and a draped cap of snow; the cottages are log houses on a
// fieldstone footing (a course of fitted stones, sunk in the snow, ragged along its top, open at the door), with weathered log walls (round logs, dark seams, grain, knots, checks, a damp foot, a shaded eave) and
// a sooty stone chimney; the firs' trunks are skinned in furrowed bark (one round tube with a flared foot, damp and mossy on the north side) where they leave the snow. Pieces are merged into the world's own paint bucket
// (no new mesh, no new draw call): ONE small painted atlas (a white texel at (0,0), which every old piece samples, so they look exactly as before) is put on that material's map. No collider, no light, nothing moves (so
// reduced motion is the same still frame). Seeded only (hash01 of the piece's own place). LOW does about half (every other rock and trunk, no footing stones), LITE nothing (the old rocks stay).
// Part of the lazy stage c (snowvillestagec.js calls it). Nothing here runs at start-up.
import * as THREE from 'three';
import * as P from './snowvilleplan.js';
import { hash01 } from './hashmath.js';
import { stand } from './snowvilleparts.js';

let off = false;
/** The picture page's BEFORE: this pass's pieces taken out (the old rocks are drawn). */
export const setRockBarkOff = (/** @type {boolean} */ v) => { off = v; };

/** Which pieces the tier gets: 0 none (LITE), 1 about half (LOW), 2 all. */
export function rockLevel(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (off) return 0;
  if (!tier) return 2;
  const rung = tier.rung ?? 0;
  if (tier.bare === true || tier.name === 'lite' || rung >= 7) return 0;
  return tier.name === 'low' || tier.shadows === false || rung >= 3 ? 1 : 2;
}
/** The old rocks (by number) that this pass redraws, so drawRocks (snowvilleparts.js) skips them; null when it redraws none. */
export function rockSkip(/** @type {Parameters<typeof rockLevel>[0]} */ tier) {
  const level = rockLevel(tier);
  return level === 0 ? null : level === 2 ? () => true : (/** @type {number} */ i) => i % 2 === 0;
}

// ---- the atlas: three painted tiles in one 512 x 256 picture; texel (0,0) is white, so a piece with no map (its uv is 0, 0) is not changed -----------------------------------------------------------------------
const AW = 512, AH = 256;
export const REG = Object.freeze({ wall: Object.freeze({ x: 16, y: 16, w: 128, h: 160 }), rock: Object.freeze({ x: 160, y: 16, w: 128, h: 128 }), bark: Object.freeze({ x: 304, y: 16, w: 64, h: 128 }), roof: Object.freeze({ x: 384, y: 16, w: 128, h: 128 }) });
/** @typedef {{ x: number, y: number, w: number, h: number }} Reg */
/** The atlas coordinates of (u, v), each 0..1 across the tile (v 0 at the bottom of what it is drawn on). */
export const uvOf = (/** @type {Reg} */ r, /** @type {number} */ u, /** @type {number} */ v) => [(r.x + 0.5 + Math.min(1, Math.max(0, u)) * (r.w - 1)) / AW, (r.y + 0.5 + Math.min(1, Math.max(0, v)) * (r.h - 1)) / AH];

/** Smooth value noise, periodic in x with `px` cells. */
function vnoise(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ px, /** @type {number} */ salt) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const h = (/** @type {number} */ a, /** @type {number} */ b) => hash01(((a % px) + px) % px, b, salt);
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return (h(xi, yi) * (1 - sx) + h(xi + 1, yi) * sx) * (1 - sy) + (h(xi, yi + 1) * (1 - sx) + h(xi + 1, yi + 1) * sx) * sy;
}
const BIG = 100000;

/** @param {Uint8Array} d @param {Reg} R @param {number} x @param {number} y @param {number} r @param {number} g @param {number} b */
function setPx(d, R, x, y, r, g, b) { const i = ((R.y + y) * AW + R.x + x) * 4; d[i] = Math.round(255 * Math.min(1, r)); d[i + 1] = Math.round(255 * Math.min(1, g)); d[i + 2] = Math.round(255 * Math.min(1, b)); d[i + 3] = 255; }

/** The rock tile: layered strata that wave a little, a dark crack under every ledge, a pale lit lip, vertical joints that stop and start, pits, and crust lichen. Periodic across (one turn round a boulder). */
function paintRock(/** @type {Uint8Array} */ d) {
  const R = REG.rock, W = R.w, H = R.h, TAU = Math.PI * 2;
  const edges = [0]; let e = 0;
  for (let k = 0; e < H + 40; k++) { e += 9 + Math.floor(hash01(k, 1, 501) ** 1.6 * 27); edges.push(e); }
  const nb = edges.length - 1;
  const joints = Array.from({ length: nb }, (_, i) => Array.from({ length: 1 + Math.floor(hash01(i, 2, 504) * 3) }, (_, j) => ({ x: hash01(i, j, 505) * W, a: hash01(i, j, 506) })));
  const cracks = Array.from({ length: 4 }, (_, i) => { const len = 26 + 30 * hash01(i, 1, 517), ang = (hash01(i, 2, 518) - 0.5) * 1.1 + Math.PI / 2; return { x: hash01(i, 3, 519) * W, y: H * (0.1 + 0.5 * hash01(i, 4, 520)), len, dx: Math.cos(ang) * len, dy: Math.sin(ang) * len }; });
  const spots = Array.from({ length: 11 }, (_, i) => ({ x: hash01(i, 1, 510) * W, y: H * (0.22 + 0.7 * hash01(i, 2, 511)), r: 3 + 5 * hash01(i, 3, 512), orange: hash01(i, 4, 513) < 0.45 }));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const wob = 2.4 * Math.sin((x / W) * TAU * 3 + 1.3) + 1.5 * Math.sin((x / W) * TAU * 7 + 0.4) + 1.0 * Math.sin((x / W) * TAU * 12 + 2.2);
    const yy = y + wob;
    let b = 0; while (b < nb - 1 && edges[b + 1] <= yy) b++;
    const local = yy - edges[b], thick = edges[b + 1] - edges[b];
    const tone = 0.84 + 0.24 * hash01(b, 3, 502) - 0.24 * (vnoise(x / 18, b * 3.1 + y / 40, W / 18, 516) - 0.5);
    let v = tone * (0.9 + 0.2 * vnoise(x * 0.33, y * 0.4, W * 0.33, 507)) * (0.92 + 0.1 * (local / thick));
    if (local < 1.5) v *= hash01(Math.floor(x / 14), b, 515) > 0.32 ? 0.6 + 0.15 * (local / 1.5) : 0.92; // the crack under the ledge (broken: it stops and starts)
    else if (thick - local < 1.4) v *= 1.14; // the lit lip
    for (const j of joints[b]) {
      const dx = Math.min(Math.abs(x - j.x), W - Math.abs(x - j.x));
      if (dx < 0.9 && local > 1.7 && hash01(Math.floor(local / 5), b, 508 + j.a * 3) > 0.22) v *= 0.5;
    }
    for (const cr of cracks) { const t = Math.min(1, Math.max(0, ((x - cr.x) * cr.dx + (y - cr.y) * cr.dy) / (cr.len * cr.len))); const px = cr.x + cr.dx * t, py = cr.y + cr.dy * t; if (Math.hypot(Math.min(Math.abs(x - px), W - Math.abs(x - px)), y - py) < 0.75 + 0.5 * (1 - t)) v *= 0.55; } // a few long cracks that cut across the layers
    if (hash01(x, y, 509) > 0.986) v *= 0.62; // pits
    const warm = hash01(b, 4, 503) - 0.5;
    let r = v * (1 + 0.07 * warm), g = v * (1 + 0.01 * warm), bl = v * (1 - 0.07 * warm);
    for (const s of spots) {
      const dx = Math.min(Math.abs(x - s.x), W - Math.abs(x - s.x)), dy = y - s.y, rr = s.r * (0.65 + 0.7 * vnoise(x * 0.5, y * 0.5, W * 0.5, 514));
      const t = rr - Math.hypot(dx, dy);
      if (t > 0 && local > 1.7) { const a = Math.min(1, t / 1.6) * 0.62; const c = s.orange ? [0.97, 0.74, 0.3] : [0.84, 0.9, 0.68]; r += (c[0] * 0.95 - r) * a; g += (c[1] * 0.95 - g) * a; bl += (c[2] * 0.95 - bl) * a; }
    }
    setPx(d, R, x, y, r, g, bl);
  }
}

/** The log wall tile: five round logs (a curve of light over each, a dark seam under it), grain along the logs, knots, long checks, a stained and sun-faded wander, a damp foot and a shaded eave. */
function paintWall(/** @type {Uint8Array} */ d) {
  const R = REG.wall, W = R.w, H = R.h, RH = 32;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = Math.floor(y / RH), py = y % RH, q = py / RH;
    let v = 0.72 + 0.28 * Math.sin(Math.PI * Math.min(1, q * 0.9 + 0.07));
    if (py < 2) v *= 0.5; else if (py === RH - 1) v *= 1.07;
    v *= (0.84 + 0.3 * vnoise(x * 0.07 + k * 3.1, y * 0.75 + k * 5, BIG, 531)) * (0.95 + 0.1 * hash01(x, y, 532)) * (0.88 + 0.22 * vnoise(x / 16, y / 21, BIG, 533));
    for (let j = 0; j < 2; j++) {
      const kx = hash01(k, j, 534) * W, ky = RH * (0.3 + 0.4 * hash01(k, j, 535)), on = hash01(k, j, 536) > 0.4;
      if (on) { const dd = Math.hypot((x - kx) / 6.5, (y - (k * RH + ky)) / 4.2); if (dd < 1) v *= 0.5 + 0.5 * dd; else if (dd < 1.35) v *= 1.1; }
      const cx = hash01(k, j, 537) * (W - 30), cy = k * RH + RH * (0.25 + 0.5 * hash01(k, j, 538)), len = 14 + 22 * hash01(k, j, 539);
      if (hash01(k, j, 540) > 0.35 && x >= cx && x < cx + len && Math.abs(y - cy - 1.5 * Math.sin(x * 0.3)) < 0.7) v *= 0.52; // a check
    }
    if (y >= H - 14) v *= 0.84 + 0.16 * ((H - 1 - y) / 14);
    if (y < 16) v *= 0.8 + 0.2 * (y / 16);
    setPx(d, R, x, y, v, v * 0.985, v * 0.955);
  }
}

/** The bark tile: ten ridges round, a fissure between each that wanders, breaks and starts again, pale plates, short cross-checks, a little grey and orange lichen. Periodic across (one turn round a trunk). */
function paintBark(/** @type {Uint8Array} */ d) {
  const R = REG.bark, W = R.w, H = R.h, N = 10, cw = W / N;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let best = 1e9, bi = 0;
    for (let i = 0; i < N; i++) {
      const bx = i * cw + 1.7 * Math.sin(y * 0.06 + i * 2.1) + 0.9 * Math.sin(y * 0.17 + i * 5.3);
      const dd = Math.min(Math.abs(x - bx), W - Math.abs(x - bx));
      if (dd < best) { best = dd; bi = i; }
    }
    const seg = Math.floor((y + hash01(bi, 1, 521) * 40) / 26), alive = hash01(bi, seg, 522) > 0.24;
    let v = 0.64 + 0.2 * Math.min(1, best / (cw * 0.5)) + 0.12 * (vnoise(x * 0.45, y * 0.05, W * 0.45, 523) - 0.5);
    if (alive && best < 0.8 + 0.7 * hash01(bi, seg, 524)) v = 0.3 + 0.08 * hash01(x, y, 525);
    else if (best < 1.9) v *= 0.78;
    if (best > cw * 0.25 && y % 9 === 0 && hash01(bi, Math.floor(y / 9), 526) > 0.88) v *= 0.55;
    let r = v, g = v * 0.93, b = v * 0.84;
    if (best > cw * 0.2 && hash01(Math.floor(x / 5), Math.floor(y / 6), 527) > 0.93 && y > 20) { const o = hash01(Math.floor(x / 5), Math.floor(y / 6), 528) < 0.5; r = o ? 0.72 : 0.66; g = o ? 0.52 : 0.68; b = o ? 0.2 : 0.5; }
    setPx(d, R, x, y, r, g, b);
  }
}

/** The roof tile (v 0 at the eave, 1 at the ridge): a crust of snow with wind ripples over the whole slope, thinning to tongues at the eave where the house is warm, and the slate shingles in rows that show through them. */
function paintRoof(/** @type {Uint8Array} */ d) {
  const R = REG.roof, W = R.w, H = R.h;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = y / (H - 1);
    const thr = 0.04 + 0.2 * vnoise(x / 16, 3.1, BIG, 591) + 0.05 * vnoise(x / 6, 7.7, BIG, 592); // where the snow starts: ragged tongues
    const snow = Math.min(1, Math.max(0, (v - thr) / 0.08));
    const rip = 0.955 + 0.045 * Math.sin(v * 70 + 3 * vnoise(x / 14, v * 6, BIG, 593)) + 0.03 * (vnoise(x / 6, y / 5, BIG, 594) - 0.5);
    const row = Math.floor(y / 9), py = y % 9, off = (row % 2) * 7;
    let sh = 0.38 + 0.18 * hash01(Math.floor((x + off) / 14), row, 595) + 0.05 * hash01(x, y, 596);
    if (py === 0) sh *= 0.55; else if (py === 8) sh *= 1.12;
    if ((x + off) % 14 === 0) sh *= 0.6;
    const t = rip * snow + sh * (1 - snow);
    setPx(d, R, x, y, t, t * 1.01, t * (snow > 0.5 ? 1.03 : 0.98));
  }
}

let atlas = /** @type {THREE.DataTexture | null} */ (null);
/** The mean of each tile (0..1), measured when the atlas is made; the colours are divided by it. */
export const MEAN = { wall: 0.8, rock: 0.8, bark: 0.6, roof: 0.9 };
/** The one painted picture (made once a walk, from numbers: no canvas, no random). */
export function atlasTexture() {
  if (atlas) return atlas;
  const d = new Uint8Array(AW * AH * 4);
  for (let i = 0; i < AW * AH; i++) { d[i * 4] = 190; d[i * 4 + 1] = 190; d[i * 4 + 2] = 190; d[i * 4 + 3] = 255; }
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const i = (y * AW + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; }
  paintRock(d); paintWall(d); paintBark(d); paintRoof(d);
  for (const k of /** @type {(keyof typeof REG)[]} */ (['wall', 'rock', 'bark', 'roof'])) { const R = REG[k]; let sum = 0; for (let y = 0; y < R.h; y++) for (let x = 0; x < R.w; x++) { const i = ((R.y + y) * AW + R.x + x) * 4; sum += (d[i] + d[i + 1] + d[i + 2]) / 765; } MEAN[k] = sum / (R.w * R.h); }
  const tex = new THREE.DataTexture(d, AW, AH, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace; // the numbers are the multipliers (the vertex colours are divided by each tile's mean, so a wall keeps its colour and its light)
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return (atlas = tex);
}

// ---- geometry ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** @typedef {{ x: number, y: number, z: number, c: number[] }} Pt */
const _c = new THREE.Color();
const rgb = (/** @type {number} */ hex, k = 1) => { _c.setHex(hex); return [Math.min(1, _c.r * k), Math.min(1, _c.g * k), Math.min(1, _c.b * k)]; };
const mix = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Builds the closed or open tube of a grid of points (rows 0..R, columns round, the last column joins the first), smooth-shaded, winding turned outward from `centre`. uvf(row, columnOrWrap) gives the atlas coordinates. */
function lathe(/** @type {number} */ R, /** @type {number} */ S, /** @type {(r: number, c: number) => Pt} */ at, /** @type {(r: number, c: number, p: Pt) => number[]} */ uvf, /** @type {(r: number) => number[]} */ centre) {
  const g = /** @type {Pt[][]} */ ([]);
  for (let r = 0; r <= R; r++) { g.push([]); for (let c = 0; c < S; c++) g[r].push(at(r, c)); }
  const nrm = g.map((row) => row.map(() => [0, 0, 0]));
  /** @type {{ ids: number[][], flip: boolean }[]} */ const tris = [];
  const quad = (/** @type {number} */ r, /** @type {number} */ c) => {
    const c1 = (c + 1) % S;
    const A = [r, c], B = [r, c1], D = [r + 1, c], E = [r + 1, c1];
    const P0 = g[r][c], P1 = g[r][c1], P2 = g[r + 1][c], P3 = g[r + 1][c1];
    const same01 = Math.hypot(P0.x - P1.x, P0.y - P1.y, P0.z - P1.z) < 1e-6, same23 = Math.hypot(P2.x - P3.x, P2.y - P3.y, P2.z - P3.z) < 1e-6;
    if (!same01) tris.push({ ids: [A, B, D], flip: false });
    if (!same23) tris.push({ ids: [B, E, D], flip: false });
  };
  for (let r = 0; r < R; r++) for (let c = 0; c < S; c++) quad(r, c);
  for (const t of tris) {
    const [a, b, c] = t.ids.map(([r, k]) => g[r][k]);
    const nx = (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y), ny = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z), nz = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    const m = centre(t.ids[0][0]);
    t.flip = nx * ((a.x + b.x + c.x) / 3 - m[0]) + ny * ((a.y + b.y + c.y) / 3 - m[1]) + nz * ((a.z + b.z + c.z) / 3 - m[2]) < 0;
    const sgn = t.flip ? -1 : 1;
    for (const [r, k] of t.ids) { nrm[r][k][0] += nx * sgn; nrm[r][k][1] += ny * sgn; nrm[r][k][2] += nz * sgn; }
  }
  const pos = /** @type {number[]} */ ([]), nor = /** @type {number[]} */ ([]), uv = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  for (const t of tris) {
    const ids = t.flip ? [t.ids[0], t.ids[2], t.ids[1]] : t.ids;
    for (const [r, k] of ids) {
      const p = g[r][k], n = nrm[r][k], l = Math.hypot(n[0], n[1], n[2]) || 1;
      // the column number that carries the seam: the quad's far column is `S`, not 0
      const wrapped = k === 0 && ids.some(([, k2]) => k2 === S - 1);
      pos.push(p.x, p.y, p.z); nor.push(n[0] / l, n[1] / l, n[2] / l); col.push(...p.c);
      uv.push(...uvf(r, wrapped ? S : k, p));
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return geo;
}

/** A flat quad (a, b, c, d going round), its winding turned toward `want`; `cols` and `uvs` one per corner. */
function quadGeo(/** @type {number[][]} */ q, /** @type {number[]} */ want, /** @type {number[][]} */ cols, /** @type {number[][]} */ uvs) {
  const [a, b, c] = q;
  const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const flip = nx * want[0] + ny * want[1] + nz * want[2] < 0;
  const l = Math.hypot(nx, ny, nz) || 1, n = flip ? [-nx / l, -ny / l, -nz / l] : [nx / l, ny / l, nz / l];
  const order = flip ? [0, 3, 2, 0, 2, 1] : [0, 1, 2, 0, 2, 3];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(order.flatMap((i) => q[i]), 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(order.flatMap(() => n), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(order.flatMap((i) => uvs[i]), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(order.flatMap((i) => cols[i]), 3));
  return g;
}

// ---- the boulders --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const ROCK = 0x8a909c, MOSS = 0x56743a, SNOW = 0xeaf0f8, SNOW_SHADE = 0xbccfe6, DAMP = 0x2a2c30;
const lump = (/** @type {number} */ th, /** @type {number} */ ph, /** @type {number} */ a, /** @type {number} */ b) => 0.5 + 0.28 * Math.sin(2 * th + a) * Math.cos(1.5 * ph + b) + 0.22 * Math.sin(3 * th + b * 2 + ph) * Math.sin(2 * ph + a);

/** One boulder as a single closed lump (smooth-shaded, layered by its map), and its cap of snow draped over the top. The old dodecahedron's size; sunk below the snow. */
export function boulder(/** @type {{ x: number, z: number, s: number, yaw: number }} */ k, /** @type {number} */ i, /** @type {boolean} */ big) {
  const s = k.s, S = big ? 8 : 5, R = big ? 4 : 3, a = hash01(i, 1, 541) * 6.28, b = hash01(i, 2, 542) * 6.28, dip = 0.05 + 0.05 * hash01(i, 3, 543), dir = hash01(i, 4, 544) * 6.28;
  const tint = 0.92 + 0.16 * hash01(i, 5, 545);
  const baseCol = rgb(ROCK, 1.08 * tint / MEAN.rock);
  const surf = (/** @type {number} */ th, /** @type {number} */ ph, /** @type {number} */ grow) => { // the one surface the body and its snow both follow
    const pole = Math.sin(ph) < 1e-6, t2 = pole ? 0 : th, n = lump(t2, ph, a, b), rh = (s * (0.96 + 0.13 * n) + grow) * Math.sin(ph), y = 0.3 * s + 0.62 * s * (0.97 + 0.1 * lump(t2 + 1, ph, b, a)) * Math.cos(ph) + grow * Math.cos(ph); // (a pole is one point)
    return { x: Math.sin(th) * rh, y, z: Math.cos(th) * rh };
  };
  const body = lathe(R, S, (r, c) => {
    const ph = (Math.PI * r) / R, th = (Math.PI * 2 * c) / S, { x, y, z } = surf(th, ph, 0);
    const north = Math.max(0, -Math.cos(th)) * Math.sin(ph), low = Math.max(0, 1 - (y / s + 0.3) / 0.9); // (north is -z: the damp, mossy side)
    let col = mix(baseCol, rgb(DAMP, 1.5), 0.32 * low * low);
    col = mix(col, rgb(MOSS, 1.1 * tint), Math.min(0.78, north * (0.15 + 0.85 * low) * (0.7 + 0.5 * hash01(r, c, 546 + i))));
    return { x, y, z, c: col };
  }, (r, c, p) => uvOf(REG.rock, c / S, ((p.y / s + 0.34) / 1.4) + dip * Math.cos((Math.PI * 2 * c) / S - dir)), () => [0, 0.3 * s, 0]);
  stand(body, k.x, k.z, 0, k.yaw);
  // the snow: a cap on the same surface and the same sides, thick on top and thinning to nothing at its rim (so it neither hangs nor leaves teeth)
  const snow = lathe(2, S, (r, c) => {
    const th = (Math.PI * 2 * c) / S, ph = [0, 0.46, 0.92][r], t = [0.07, 0.06, -0.03][r] * s * (1 + (r === 0 ? 0 : 0.5 * Math.sin(2 * th + a) * (r === 2 ? 0.6 : 0.3))), { x, y, z } = surf(th, ph, t); // (the pole is one point)
    return { x, y, z, c: mix(rgb(SNOW), rgb(SNOW_SHADE), r === 2 ? 0.4 : r === 1 ? 0.12 : 0) };
  }, () => [0, 0], () => [0, 0.3 * s, 0]);
  stand(snow, k.x, k.z, 0, k.yaw);
  return [body, snow];
}

// ---- the fir trunks -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const BARK = 0x7a6a58;
const jig = (/** @type {number} */ i, /** @type {number} */ n) => { const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); }; // (snowvilleparts.js's, so a trunk keeps its tree's width and height)
/** One trunk's skin: a six-sided tube a hair outside the plain one, flared at the foot, in furrowed bark; damp at the foot and mossy on the north side. In the fir's own frame, scaled and turned like it. */
export function trunk(/** @type {{ x: number, z: number, s: number }} */ f, /** @type {number} */ i) {
  const s = f.s, fixed = i < 0, wf = fixed ? 1 : 0.78 + 0.5 * jig(i, 1), hf = fixed ? 1 : 0.88 + 0.3 * jig(i, 2), S = 6;
  const rows = [[-0.12, 0.33], [0.2, 0.225], [0.9, 0.17]];
  const lobe = hash01(f.x, f.z, 551) * 6.28;
  const g = lathe(2, S, (r, c) => {
    const th = (Math.PI * 2 * c) / S, [yy, rr] = rows[r];
    const flare = r === 0 ? 1 + 0.22 * Math.max(0, Math.cos(2 * (th - lobe))) : r === 1 ? 1 + 0.07 * Math.cos(2 * (th - lobe)) : 1;
    const x = Math.sin(th) * rr * s * flare, z = Math.cos(th) * rr * s * flare;
    const north = Math.max(0, -Math.cos(th)), low = r === 0 ? 1 : r === 1 ? 0.6 : 0;
    let col = mix(rgb(BARK, 1.02 / MEAN.bark), rgb(DAMP, 1.6), 0.3 * low);
    col = mix(col, rgb(MOSS, 1.0), Math.min(0.7, north * north * low * (0.6 + 0.6 * hash01(r, c, 552 + i))));
    return { x, y: yy * s, z, c: col };
  }, (r, c, p) => uvOf(REG.bark, c / S, (p.y / s + 0.12) / 1.05), () => [0, 0.5 * s, 0]);
  g.scale(wf, hf, wf);
  stand(g, f.x, f.z, fixed ? -0.05 : -0.1, fixed ? 0 : f.x * 7);
  return g;
}

// ---- the cottages: footing, log walls, chimney --------------------------------------------------------------------------------------------------------------------------------------------------------------------
const FOOT = 0x8c8478;
/** The footing: a course of fitted fieldstones round the foot of the walls, sunk in the snow, ragged along its top, with an open gap at the door. In the cottage's own frame (door on +z). */
export function cottageFooting(/** @type {(typeof P.COTTAGES)[number]} */ c, /** @type {number} */ level) {
  const out = /** @type {THREE.BufferGeometry[]} */ ([]);
  const hw = c.w / 2, hd = c.d / 2, gap = 0.62, seg = level >= 2 ? 3.4 : 5.6, salt = Math.round(c.x * 3 + c.z * 7);
  // boundary points in unit coordinates (x in -1..1 across, z in -1..1 deep): a ring of any outward offset e is [x * (hw + e), z * (hd + e)]. From the door's right side round the back to its left side.
  /** @type {number[][]} */ const chain = [];
  const run = (/** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ n, /** @type {boolean} */ first) => { for (let j = first ? 0 : 1; j <= n; j++) chain.push([x0 + (x1 - x0) * (j / n), z0 + (z1 - z0) * (j / n)]); };
  const nf = Math.max(1, Math.round((hw - gap) / seg)), ns = Math.max(2, Math.round((2 * hd) / seg)), nb = Math.max(2, Math.round((2 * hw) / seg));
  run(gap / hw, 1, 1, 1, nf, true); run(1, 1, 1, -1, ns, false); run(1, -1, -1, -1, nb, false); run(-1, -1, -1, 1, ns, false); run(-1, 1, -gap / hw, 1, nf, false);
  const at = (/** @type {number} */ j, /** @type {number} */ e, /** @type {number} */ y) => [chain[j][0] * (hw + e), y, chain[j][1] * (hd + e)];
  const top = chain.map((_, j) => 0.34 + 0.16 * (hash01(j, salt, 561) - 0.5));
  const outv = chain.map((_, j) => 0.075 + 0.06 * (hash01(j, salt, 562) - 0.5));
  const base = rgb(FOOT, 1.05 / MEAN.rock), light = rgb(0xffffff);
  for (let j = 0; j < chain.length - 1; j++) {
    const u0 = hash01(j, salt, 563) * 0.7, v0 = 0.2 + 0.2 * hash01(j, salt, 564);
    const tone = mix(base, rgb(0xa8a294, 1.1 / MEAN.rock), hash01(j, salt, 565) * 0.7), damp = mix(tone, rgb(DAMP, 1.5 / MEAN.rock), 0.4), len = Math.hypot(chain[j + 1][0] * hw - chain[j][0] * hw, chain[j + 1][1] * hd - chain[j][1] * hd);
    const A0 = at(j, 0.09, -0.16), A1 = at(j + 1, 0.09, -0.16), B0 = at(j, outv[j], top[j]), B1 = at(j + 1, outv[j + 1], top[j + 1]), C0 = at(j, 0, top[j] + 0.03), C1 = at(j + 1, 0, top[j + 1] + 0.03);
    const dx = A1[0] - A0[0], dz = A1[2] - A0[2], mx = (A0[0] + A1[0]) / 2, mz = (A0[2] + A1[2]) / 2;
    const side = dz * mx - dx * mz > 0 ? 1 : -1, outward = [dz * side, 0, -dx * side];
    const du = Math.min(0.3, len / 4.6), uvw = (/** @type {number} */ a, /** @type {number} */ v) => uvOf(REG.rock, u0 + a * du, v0 + v);
    out.push(quadGeo([A0, A1, B1, B0], outward, [damp, damp, tone, tone], [uvw(0, 0), uvw(1, 0), uvw(1, 0.32), uvw(0, 0.32)]));
    out.push(quadGeo([B0, B1, C1, C0], [0, 1, 0], [mix(tone, light, 0.18), mix(tone, light, 0.18), tone, tone], [uvw(0, 0.32), uvw(1, 0.32), uvw(1, 0.36), uvw(0, 0.36)]));
  }
  return out;
}

/** The log walls: one face a side, a hair proud of the plain wall (8 mm: the plank lines, frames and shutters stand further out), in the cottage's own wall colour; the logs' seams line up with the world's plank lines. */
export function cottageWalls(/** @type {(typeof P.COTTAGES)[number]} */ c) {
  const out = /** @type {THREE.BufferGeometry[]} */ ([]);
  const hw = c.w / 2, hd = c.d / 2, e = 0.008, y0 = 0.2, y1 = c.h - 0.01, salt = Math.round(c.x * 5 + c.z * 3);
  const wall = rgb(c.wall, 1 / MEAN.wall);
  const faces = [[[-hw, hd + e], [hw, hd + e], [0, 0, 1]], [[hw + e, hd], [hw + e, -hd], [1, 0, 0]], [[hw, -hd - e], [-hw, -hd - e], [0, 0, -1]], [[-hw - e, -hd], [-hw - e, hd], [-1, 0, 0]]];
  faces.forEach(([p, q, n], i) => {
    const x0 = i % 2 ? p[0] : p[0], u0 = hash01(i, salt, 571) * 0.5, span = 0.3 + 0.1 * hash01(i, salt, 572);
    const lo = mix(wall, rgb(DAMP, 1.6), 0.1), vOf = (/** @type {number} */ y) => (y + 0.04) / c.h;
    const corner = (/** @type {number[]} */ pt, /** @type {number} */ y) => [pt[0], y, pt[1]];
    void x0;
    out.push(quadGeo([corner(p, y0), corner(q, y0), corner(q, y1), corner(p, y1)], n, [lo, lo, wall, wall], [uvOf(REG.wall, u0, vOf(y0)), uvOf(REG.wall, u0 + span, vOf(y0)), uvOf(REG.wall, u0 + span, vOf(y1)), uvOf(REG.wall, u0, vOf(y1))]));
  });
  return out;
}

/** The roof's snow: each slope, 12 mm above the plain snow roof (the eave lips and the ridge cap stand further out), crusted over its whole face and thinning to shingles along the warm eave. */
export function cottageRoof(/** @type {(typeof P.COTTAGES)[number]} */ c) {
  const rise = Math.min(c.w, c.d) * 0.36 + 0.4, hw = c.w / 2 + 0.37, zE = c.d / 2 + 0.48, yE = c.h + 0.1, yR = c.h + rise + 0.2, out = /** @type {THREE.BufferGeometry[]} */ ([]);
  const nl = Math.hypot(zE, yR - yE), ny = zE / nl, nz = (yR - yE) / nl, o = 0.012, tone = rgb(0xd9e4f3, 1 / MEAN.roof), salt = Math.round(c.x * 3 + c.z * 11), u0 = hash01(salt, 1, 601) * 0.15;
  for (const sz of [-1, 1]) {
    const at = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => [x, y + ny * o, sz * (z + nz * o)];
    out.push(quadGeo([at(-hw, yE, zE), at(hw, yE, zE), at(hw, yR, 0), at(-hw, yR, 0)], [0, ny, sz * nz], [tone, tone, tone, tone], [uvOf(REG.roof, u0, 0), uvOf(REG.roof, u0 + 0.85, 0), uvOf(REG.roof, u0 + 0.85, 1), uvOf(REG.roof, u0, 1)]));
  }
  return out;
}

/** The chimney's stone: its four sides in coursed stone, sooty toward the top, from inside the roof up to its snow cap. */
export function cottageChimney(/** @type {(typeof P.COTTAGES)[number]} */ c) {
  const rise = Math.min(c.w, c.d) * 0.36 + 0.4, cx = c.w * 0.28, cz = -c.d * 0.2, h = 0.3 + 0.014;
  const roofY = c.h + rise * (1 - Math.abs(cz) / (c.d / 2 + 0.4)), y0 = roofY - 0.12, y1 = c.h + rise + 0.76;
  const out = /** @type {THREE.BufferGeometry[]} */ ([]);
  const foot = rgb(0x8a909c, 1 / MEAN.rock), soot = rgb(0x2e2c2e, 1.2), u0 = hash01(cx, cz, 581) * 0.6;
  const sides = [[[-h, h], [h, h], [0, 0, 1]], [[h, h], [h, -h], [1, 0, 0]], [[h, -h], [-h, -h], [0, 0, -1]], [[-h, -h], [-h, h], [-1, 0, 0]]];
  sides.forEach(([p, q, n], i) => {
    const a = u0 + 0.1 * i, mid = mix(foot, soot, 0.25);
    out.push(quadGeo([[cx + p[0], y0, cz + p[1]], [cx + q[0], y0, cz + q[1]], [cx + q[0], y1, cz + q[1]], [cx + p[0], y1, cz + p[1]]], n, [foot, foot, soot, soot], [uvOf(REG.rock, a, 0.1), uvOf(REG.rock, a + 0.2, 0.1), uvOf(REG.rock, a + 0.2, 0.62), uvOf(REG.rock, a, 0.62)]));
    void mid;
  });
  return out;
}

// ---- putting it in the world ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** Where the walk goes into the fir wood (the way from the square to the Fir Wood's middle): the firs nearest these points get a trunk skin, each with its own number in the old list (so it keeps its width and height). */
const WOOD_WAY = [[0, -16], [0, -21], [-3, -18]];
/** The four firs standing nearest that way; the village fir comes with them (squareFir). */
export const nearFirs = () => P.scatterFirs().map((k, i) => ({ k, i, d: Math.min(...WOOD_WAY.map(([x, z]) => Math.hypot(k.x - x, k.z - z))) })).filter(({ k }) => !k.rim).sort((a, b) => a.d - b.d).slice(0, 4);
/** The village fir (the square's, drawn on its own): its trunk gets the same skin, at its own size (number -1 means that). */
export const squareFir = () => ({ k: { x: P.SQUARE_FIR.x, z: P.SQUARE_FIR.z, s: P.SQUARE_FIR.h / 4.5 }, i: -1 });

/** Counts what the tier gets, for the tests: the number of rocks, trunks and cottages redrawn. */
export function plan(/** @type {Parameters<typeof rockLevel>[0]} */ tier) {
  const level = rockLevel(tier);
  if (level === 0) return { level, rocks: [], trunks: [], cottages: [] };
  const skip = rockSkip(tier);
  return { level, rocks: P.scatterRocks().map((k, i) => ({ k, i })).filter(({ i }) => skip?.(i)), trunks: [squareFir(), ...nearFirs()].filter((_, n) => level >= 2 || n % 2 === 0), cottages: [...P.COTTAGES] };
}

/** Adds this pass's pieces to the world's merged paint bucket (the kit of snowvilleparts.js) and puts the atlas on that material's map. */
export function drawRockBark(/** @type {{ put: (key: string, mat: THREE.Material, geo: THREE.BufferGeometry, opts?: { noCast?: boolean, keepUv?: boolean }) => unknown }} */ kit, /** @type {{ paint: THREE.Material }} */ M, /** @type {Parameters<typeof rockLevel>[0]} */ tier = null) {
  const pl = plan(tier);
  if (pl.level === 0) return;
  const mat = /** @type {THREE.MeshStandardMaterial} */ (M.paint);
  mat.map = atlasTexture(); mat.needsUpdate = true;
  const put = (/** @type {THREE.BufferGeometry} */ g, noCast = false) => kit.put('paint', mat, g, { noCast, keepUv: true });
  for (const { k, i } of pl.rocks) { const [body, snow] = boulder(k, i, k.s >= 0.8); put(body); put(snow, true); }
  for (const { k, i } of pl.trunks) put(trunk(k, i));
  for (const c of pl.cottages) {
    for (const g of [...(pl.level >= 2 ? cottageFooting(c, pl.level) : []), ...cottageWalls(c), ...cottageChimney(c), ...cottageRoof(c)]) put(stand(g, c.x, c.z, -0.08, c.yaw), true);
  }
}

