// The Zinc Quays beauty pass, round two: rock and wood. ONE merged mesh (dress), no collider, no light, no motion (so reduced motion is the same still frame). The plane trees are NOT touched (real forked trees come with the big-plants pass):
//   1. the planks of the eight booksellers' boxes: raised boards with a bevel and a dark gap between them, in worn green paint that has flaked to silver wood, on the front, the back, both ends and the lid.
//   2. the garden wall (the river's north wall): full courses of dressed limestone with dark mortar, laid on both faces and the two ends, damp and green at the foot and greener on the shaded north face.
// Nothing else (houses, roofs, the bakery, the quay walls, the parapet, trees) is touched. Part of the lazy stage: parisstageb.js calls draw; the life hook calls thin() with the tier (LOW keeps about half, LITE none).
// Seeded only (hash01), no random number, no clock.
import * as THREE from 'three';
import * as P from './parisplan.js';
import { parisMaterials } from './pariskit.js';
import { hash01 } from './hashmath.js';

export const RB = Object.freeze({ boxes: 8, dress: 'paris-rb:dress', wallSeg: 4 });

const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Value noise that repeats every `px` x `py` lattice cells. */
function pnoise(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ px, /** @type {number} */ py, /** @type {number} */ salt) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const h = (/** @type {number} */ i, /** @type {number} */ j) => hash01((((i % px) + px) % px), (((j % py) + py) % py), salt);
  const a = h(x0, y0), b = h(x0 + 1, y0), c = h(x0, y0 + 1), d = h(x0 + 1, y0 + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

/** @param {number} hex @returns {number[]} sRGB 0..255 */
const rgb = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
const mix = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** @param {Uint8Array} d @param {number} W @param {number} x @param {number} y @param {number[]} c */
function put(d, W, x, y, c) {
  const i = (y * W + x) * 4;
  d[i] = Math.max(0, Math.min(255, Math.round(c[0]))); d[i + 1] = Math.max(0, Math.min(255, Math.round(c[1]))); d[i + 2] = Math.max(0, Math.min(255, Math.round(c[2]))); d[i + 3] = 255;
}

function dataTexture(/** @type {Uint8Array} */ d, /** @type {number} */ W, /** @type {number} */ H) {
  const tex = new THREE.DataTexture(d, W, H, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

let dressMap = /** @type {THREE.DataTexture | null} */ (null);
const STONE_ROWS = [4, 124], WOOD_ROWS = [132, 252]; // content rows of each half (the 4 rows beside each edge repeat the edge, so a mip does not mix the halves)
/**
 * The dressing map (256 x 256, tiles along u): the lower half is one metre of garden-wall limestone, two metres long: four courses of dressed blocks with dark mortar, each block its own tone, shaded at the lower edge,
 * pitted, stained, with a little green and orange lichen. The upper half is one worn green plank: grain along it, paint flaked to silver wood in irregular chips, a dark seam each side.
 */
function dressTexture() {
  if (dressMap) return dressMap;
  const W = 256, d = new Uint8Array(W * W * 4);
  // ---- the wall: 120 rows = 1 m. Courses 32, 28, 30, 30 px; blocks' lengths sum to 256 in each.
  const COURSES = [{ h: 32, cuts: [0, 88, 152, 256] }, { h: 28, cuts: [0, 52, 164, 214, 256] }, { h: 30, cuts: [0, 96, 168, 256] }, { h: 30, cuts: [0, 60, 124, 192, 256] }];
  const LIME = [rgb(0xc6b99d), rgb(0xb9ab8c), rgb(0xcfc4a8), rgb(0xb1a384), rgb(0xbdb191)];
  const MORTAR = rgb(0x6f6553), MOSS = rgb(0x6f8248), LICHEN = rgb(0xc9a24a), STAIN = rgb(0x7d6a4f);
  let y0 = 0;
  for (let ci = 0; ci < COURSES.length; ci++) {
    const C = COURSES[ci];
    for (let r = 0; r < C.h; r++) {
      const y = STONE_ROWS[0] + y0 + r;
      for (let x = 0; x < W; x++) {
        let bi = 0; while (x >= C.cuts[bi + 1]) bi++;
        const bx0 = C.cuts[bi], bx1 = C.cuts[bi + 1], dx = Math.min(x - bx0, bx1 - 1 - x), dy = Math.min(r, C.h - 1 - r);
        const rc = 3.2, cdx = Math.max(0, rc - dx), cdy = Math.max(0, rc - dy), corner = Math.hypot(cdx, cdy) > rc + 0.2 && cdx > 0 && cdy > 0; // rounded, chipped corners
        const mortar = dx < 1.6 || dy < 1.4 || corner;
        const id = ci * 7 + bi;
        let c = mix(LIME[Math.floor(hash01(id, 1, 520) * LIME.length)], LIME[Math.floor(hash01(id, 2, 521) * LIME.length)], 0.4);
        const n = pnoise(x / 6, (y0 + r) / 6, 43, 20, 522 + ci), pit = pnoise(x / 1.6, (y0 + r) / 1.6, 160, 80, 523);
        c = c.map((q) => q * (0.9 + 0.2 * n) * (0.94 + 0.1 * pit));
        const shade = 1 + 0.16 * smooth(5, 0, C.h - 1 - r) - 0.2 * smooth(6, 0, r) - 0.1 * smooth(5, 0, dx) * (x > (bx0 + bx1) / 2 ? 1 : 0); // a lit top edge, a shaded lower edge: blocks stand proud of the mortar
        c = c.map((q) => q * shade);
        const streak = smooth(0.62, 0.8, pnoise(x / 9, (y0 + r) / 70, 29, 2, 524 + ci)) * (1 - (y0 + r) / 120 * 0.4); // rain stains running down from the top of a block
        c = mix(c, STAIN, 0.35 * streak);
        const low = 1 - (y0 + r) / 120, moss = smooth(0.55, 0.8, pnoise(x / 7, (y0 + r) / 7, 37, 17, 530)) * (0.25 + 0.75 * low * low);
        c = mix(c, MOSS, 0.7 * moss);
        if (pnoise(x / 4, (y0 + r) / 4, 64, 30, 531) > 0.8 && hash01(id, 3, 532) > 0.5) c = mix(c, LICHEN, 0.6); // a lichen rosette on some blocks
        put(d, W, x, y, mortar ? mix(MORTAR, c, 0.18 * hash01(x, y, 533)) : c);
      }
    }
    y0 += C.h;
  }
  for (let g = 0; g < STONE_ROWS[0]; g++) for (let x = 0; x < W; x++) { // gutters
    const lo = (STONE_ROWS[0] * W + x) * 4, hi = (STONE_ROWS[1] - 1) * W * 4 + x * 4;
    for (let k = 0; k < 4; k++) { d[(g * W + x) * 4 + k] = d[lo + k]; d[((STONE_ROWS[1] + g) * W + x) * 4 + k] = d[hi + k]; }
  }
  // ---- the plank: 120 rows
  const PAINT = rgb(0x2f6b4a), WOOD = rgb(0x9d9784), DARK = rgb(0x17301f);
  const rows = WOOD_ROWS[1] - WOOD_ROWS[0];
  for (let r = 0; r < rows; r++) {
    const y = WOOD_ROWS[0] + r, edge = Math.min(r, rows - 1 - r);
    for (let x = 0; x < W; x++) {
      const grain = pnoise(x / 40, r / 2.2, 6, 55, 540), fine = pnoise(x / 9, r / 1.1, 28, 110, 541);
      let c = PAINT.map((q) => q * (0.84 + 0.3 * grain + 0.08 * fine));
      const wear = pnoise(x / 20, r / 9, 12, 13, 542) * 0.7 + pnoise(x / 6, r / 3, 43, 40, 543) * 0.3 + 0.35 * smooth(14, 0, edge) * 0.4; // paint goes first along the edges and in patches
      const bare = smooth(0.7, 0.76, wear);
      const rim = smooth(0.65, 0.7, wear) * (1 - bare);
      c = mix(c, DARK, 0.5 * rim);
      c = mix(c, WOOD.map((q) => q * (0.78 + 0.35 * grain + 0.1 * fine)), bare);
            c = mix(c, DARK, 0.85 * smooth(3.5, 0.5, edge)); // the seam each side
      put(d, W, x, y, c);
    }
  }
  for (let g = 0; g < 4; g++) for (let x = 0; x < W; x++) {
    const lo = (WOOD_ROWS[0] * W + x) * 4, hi = (WOOD_ROWS[1] - 1) * W * 4 + x * 4;
    for (let k = 0; k < 4; k++) { d[((WOOD_ROWS[0] - 1 - g) * W + x) * 4 + k] = d[lo + k]; d[((WOOD_ROWS[1] + g) * W + x) * 4 + k] = d[hi + k]; }
  }
  return (dressMap = dataTexture(d, W, W));
}

/** A growing triangle soup (non-indexed, with normal, uv and colour, so the two meshes merge from pieces). */
function soup() {
  const pos = /** @type {number[]} */ ([]), uv = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  return {
    pos, uv, col,
    tri(/** @type {number[][]} */ p, /** @type {number[][]} */ t, /** @type {number[][]} */ c) { for (let k = 0; k < 3; k++) { pos.push(...p[k]); uv.push(...t[k]); col.push(...c[k]); } },
    quad(/** @type {number[][]} */ p, /** @type {number[][]} */ t, /** @type {number[][]} */ c) { this.tri([p[0], p[1], p[2]], [t[0], t[1], t[2]], [c[0], c[1], c[2]]); this.tri([p[0], p[2], p[3]], [t[0], t[2], t[3]], [c[0], c[2], c[3]]); },
    build() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.computeVertexNormals();
      return g;
    },
    get triangles() { return pos.length / 9; },
  };
}

const keep = (/** @type {number} */ i, /** @type {number} */ level) => level >= 1 || (i % 2 === 0 && level > 0);

/** A frame on a face: origin O, up U (the stacking direction), outward N, T = U x N along the face. */
function frame(/** @type {number[]} */ O, /** @type {number[]} */ U, /** @type {number[]} */ N) {
  const T = [U[1] * N[2] - U[2] * N[1], U[2] * N[0] - U[0] * N[2], U[0] * N[1] - U[1] * N[0]];
  const at = (/** @type {number} */ s, /** @type {number} */ w, /** @type {number} */ dd) => [O[0] + T[0] * s + U[0] * w + N[0] * dd, O[1] + T[1] * s + U[1] * w + N[1] * dd, O[2] + T[2] * s + U[2] * w + N[2] * dd];
  return { at };
}

/**
 * Raised boards stacked up a face: `n` planks each `bevel` deep at the edges, a gap between, worn green. `len` along, `high` up. A different slide of the map and a flip for each board.
 * @param {ReturnType<typeof soup>} sp @param {number[]} O @param {number[]} U @param {number[]} N @param {number} len @param {number} high @param {number} n @param {number} salt @param {number[]} tint
 */
function planks(sp, O, U, N, len, high, n, salt, tint) {
  const F = frame(O, U, N), t = 0.016, bv = 0.014, gap = 0.008, ph = high / n;
  const vLo = (WOOD_ROWS[0] + 1) / 256, vHi = (WOOD_ROWS[1] - 1) / 256;
  for (let j = 0; j < n; j++) {
    const ya = j * ph + gap / 2, yb = (j + 1) * ph - gap / 2, k = hash01(j, salt, 550), u0 = hash01(j, salt, 551), ur = len / 1.9, flip = hash01(j, salt, 552) < 0.5;
    const va = flip ? vHi : vLo, vb = flip ? vLo : vHi, tone = 0.88 + 0.22 * k, c = tint.map((q) => q * tone);
    const dark = c.map((q) => q * 0.5), light = c.map((q) => q * 1.1);
    const Q = (/** @type {number} */ w0, /** @type {number} */ d0, /** @type {number} */ w1, /** @type {number} */ d1, /** @type {number} */ v0, /** @type {number} */ v1, /** @type {number[]} */ c0, /** @type {number[]} */ c1) =>
      sp.quad([F.at(0, w0, d0), F.at(len, w0, d0), F.at(len, w1, d1), F.at(0, w1, d1)], [[u0, v0], [u0 + ur, v0], [u0 + ur, v1], [u0, v1]], [c0, c0, c1, c1]);
    Q(ya, 0, ya + bv, t, va, va, dark, c); // the underside's bevel
    Q(ya + bv, t, yb - bv, t, va, vb, c, c); // the face
    Q(yb - bv, t, yb, 0, vb, vb, c, light); // the top's bevel
  }
}

/** The eight boxes: planks on the front, back, both ends and the lid, worn paint. */
function drawBoxes(/** @type {ReturnType<typeof soup>} */ sp, /** @type {number} */ level) {
  const top = P.SHELF.h, body = 0.78, green = [0.86, 0.92, 0.88], lid = [0.62, 0.72, 0.7];
  P.BOXES.forEach((o, i) => {
    if (!keep(i, level)) return;
    const y0 = top + 0.07, hh = body - 0.07, sa = o.x * 3 + o.z, hw = 0.95;
    planks(sp, [o.x - hw, y0, o.z + 0.43], [0, 1, 0], [0, 0, 1], 2 * hw, hh, 4, sa, green); // front (the side seen from the towpath and the quay)
    planks(sp, [o.x + hw, top, o.z - 0.43], [0, 1, 0], [0, 0, -1], 2 * hw, body, 2, sa + 1, green); // back (two boards: the side seen least)
    planks(sp, [o.x + hw, top, o.z + 0.43], [0, 1, 0], [1, 0, 0], 0.86, body, 2, sa + 2, green); // ends: two boards each, top and bottom
    planks(sp, [o.x - hw, top, o.z - 0.43], [0, 1, 0], [-1, 0, 0], 0.86, body, 2, sa + 3, green);
    const rise = 0.22, run = 0.5, sl = Math.hypot(rise, run); // the lid's two slopes, three boards each, running along the box
    for (const side of [-1, 1]) {
      const U = [0, rise / sl, -side * run / sl], N = [0, run / sl, side * rise / sl];
      planks(sp, [o.x + (side > 0 ? -0.99 : 0.99), top + body, o.z + side * run], U, N, 1.98, sl, 3, sa + 4 + side, lid);
    }
  });
}

/**
 * Courses of dressed limestone over the garden wall's two faces and both ends at the gap (the river's north wall, z -12): the whole length, ground to coping, no half-done stretch. Damp and green at the foot, greener on the north face.
 */
function drawWall(/** @type {ReturnType<typeof soup>} */ sp, /** @type {number} */ level) {
  const W = P.NORTH_WALL, z = W.z, half = 0.4, t = 0.013, seg = RB.wallSeg * (level >= 1 ? 1 : 2), vLo = (STONE_ROWS[0]) / 256, vHi = STONE_ROWS[1] / 256, tile = 2;
  const spans = [[-44, W.gap[0] - 0.6], [W.gap[1] + 0.6, 44]];
  const ground = 0.0, topY = 1.0;
  const colAt = (/** @type {number} */ x, /** @type {number} */ w, /** @type {number} */ north) => {
    const low = Math.max(0, 1 - w / 0.34), damp = low * (0.6 + 0.5 * pnoise(x / 2.6, 0.5, 400, 4, 560)), g = (0.25 + 0.75 * north) * damp, stain = 0.1 * pnoise(x / 5, w * 3, 200, 8, 561);
    const k = 0.96 + 0.08 * hash01(Math.floor(x / 1.5), north, 562) - stain - 0.12 * north * (w / topY < 0.9 ? 1 : 0);
    return [k * (1 - 0.32 * g), k * (1 - 0.04 * g), k * (1 - 0.42 * g)];
  };
  for (const [a, b] of spans) {
    for (const north of [0, 1]) {
      const n = Math.max(1, Math.round((b - a) / seg)), step = (b - a) / n;
      const N = [0, 0, north ? -1 : 1], O = north ? [b, ground, z - half] : [a, ground, z + half], F = frame(O, [0, 1, 0], N), u0 = north ? 0.37 : 0;
      for (let i = 0; i < n; i++) {
        const s0 = i * step, s1 = (i + 1) * step, wx = (/** @type {number} */ s) => (north ? b - s : a + s), midW = 0.3;
        const rowsW = [0, midW, topY - ground];
        for (let r = 0; r < 2; r++) {
          const w0 = rowsW[r], w1 = rowsW[r + 1], v0 = vLo + (vHi - vLo) * (w0 / (topY - ground)), v1 = vLo + (vHi - vLo) * (w1 / (topY - ground));
          const c = (/** @type {number} */ s, /** @type {number} */ w) => colAt(wx(s), w, north);
          sp.quad([F.at(s0, w0, t), F.at(s1, w0, t), F.at(s1, w1, t), F.at(s0, w1, t)], [[u0 + s0 / tile, v0], [u0 + s1 / tile, v0], [u0 + s1 / tile, v1], [u0 + s0 / tile, v1]], [c(s0, w0), c(s1, w0), c(s1, w1), c(s0, w1)]);
        }
      }
    }
    // the ends at the gap: the face that looks into it (the wall's cut end)
    const endX = a < 0 ? b : a, sign = a < 0 ? 1 : -1, F = frame([endX, ground, z + half * sign], [0, 1, 0], [sign, 0, 0]);
    sp.quad([F.at(0, 0, t), F.at(0.8, 0, t), F.at(0.8, topY, t), F.at(0, topY, t)], [[0, vLo], [0.4, vLo], [0.4, vHi], [0, vHi]], [colAt(endX, 0, 0), colAt(endX, 0, 0), colAt(endX, topY, 0), colAt(endX, topY, 0)]);
  }
}

/** @param {number} level */
function make(level) {
  if (level <= 0) return [];
  const M = parisMaterials(), dress = soup();
  drawBoxes(dress, level);
  drawWall(dress, level);
  const dm = /** @type {THREE.MeshStandardMaterial} */ (M.paint).clone();
  dm.map = dressTexture();
  const out = /** @type {THREE.Mesh[]} */ ([]);
  for (const [name, g, mat] of /** @type {[string, THREE.BufferGeometry, THREE.Material][]} */ ([[RB.dress, dress.build(), dm]])) {
    if (!g.attributes.position.count) { g.dispose(); continue; }
    const m = new THREE.Mesh(g, mat);
    m.name = name; m.castShadow = false; m.receiveShadow = true;
    Object.assign(m.userData, { noContactShadow: true, noMerge: true, noCast: true });
    out.push(m);
  }
  return out;
}

/** Adds the rock-and-bark meshes to the scene (full detail). */
export function draw(/** @type {import('three').Scene} */ scene) { for (const m of make(1)) scene.add(m); }

/** The tier's share: LITE (bare) none, LOW about half, else all. */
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
    if (o.name === RB.dress) { scene.remove(o); const m = /** @type {THREE.Mesh} */ (o); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); }
  }
  for (const m of make(level)) scene.add(m);
}
