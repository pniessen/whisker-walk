// SHARED NATURE KIT, water: makeFall. Falling water as a thin SHEET with bright STRANDS running down it (never dotted lines): the lip rolls over, the water curves out and drops, streaks of
// foam travel down the strands, and at the foot a breathing foam ring and a few short curved spray streaks that leap and fall back. One transparent mesh, rewritten in place; no Points,
// no additive glow. The fall faces the way the water leaves it (`yaw`: 0 flows toward +z). Reduced motion: the same fall held at one still moment. Docs: docs/nature-kit/water.md.
import { tierOf, nothing, bin, paintMaterial, liveMesh, streamOf, rgbOf, gridIndex, clamp01, noise1, smooth } from './naturewatercore.js';
/** @import { KitBase, Built, XZ } from './naturewatercore.js' */

const ROWS = 9; // vertices down the sheet and each strand
const COLS = 7; // vertices across the sheet
const RING_SEG = 18;
const SPRAY = 12;
const STILL_T = 3.1;
const G = 9.8;

/**
 * makeFall({ x, z, y, height, width, yaw, color, foam, seed, tier, reducedMotion })
 * (x, z) the middle of the lip, `y` the foot's height (the pool's surface), `height` the drop in metres (default 2.2), `width` the lip's width (default 1.4), `yaw` the way the water flows.
 * Unlit: `color` (the water) and `foam` are the colours seen, so the world tints them for its light. About 400 triangles at HIGH (11 strands), 250 at LOW (6 strands, 6 spray); one draw call. LITE nothing.
 * @param {KitBase & { x: number, z: number, y?: number, height?: number, width?: number, yaw?: number, color?: number, foam?: number }} o
 * @returns {Built}
 */
export function makeFall(o) {
  const tier = tierOf(o), still = !!o.reducedMotion;
  if (tier === 'lite') return nothing('naturewater:fall');
  const low = tier === 'low', strands = low ? 6 : 11, spray = low ? 6 : SPRAY;
  const rnd = streamOf(o.seed, 41), H = o.height ?? 2.2, Wd = o.width ?? 1.4, foot = o.y ?? 0.03;
  const water = rgbOf(o.color ?? 0x86c4e2), foam = rgbOf(o.foam ?? 0xf5fbfc);
  const sy = Math.sin(o.yaw ?? 0), cy = Math.cos(o.yaw ?? 0);
  const reach = Math.min(0.55, 0.12 + H * 0.12); // how far the water leaps out at the bottom
  const toWorld = (/** @type {number} */ u, /** @type {number} */ d, /** @type {number} */ at, /** @type {number} */ yy, /** @type {Float32Array} */ arr) => { arr[at] = o.x + u * cy + d * sy; arr[at + 1] = yy; arr[at + 2] = o.z - u * sy + d * cy; };

  // layout of one mesh: sheet (COLS x ROWS), strands (2 x ROWS each), foot ring (3 x (RING_SEG + 1)), spray (8 each: two crossed quads)
  const sheetV = COLS * ROWS, strandV = 2 * ROWS, ringV = 3 * (RING_SEG + 1), sprayV = 8;
  const sheet0 = 0, strand0 = sheetV, ring0 = strand0 + strands * strandV, spray0 = ring0 + ringV, V = spray0 + spray * sprayV;
  /** @type {number[]} */ const ind = [];
  for (const k of gridIndex(COLS, ROWS)) ind.push(sheet0 + k);
  for (let s = 0; s < strands; s++) for (const k of gridIndex(2, ROWS)) ind.push(strand0 + s * strandV + k);
  for (const k of gridIndex(RING_SEG + 1, 3)) ind.push(ring0 + k);
  for (let s = 0; s < spray; s++) { const b = spray0 + s * sprayV; ind.push(b, b + 1, b + 2, b + 2, b + 1, b + 3, b + 4, b + 5, b + 6, b + 6, b + 5, b + 7); }
  const bins = bin();
  const live = liveMesh(V, new Uint32Array(ind), bins.mat(paintMaterial({ transparent: true, unlit: true })), true, 'naturewater:fall');
  bins.geo(live.geometry);
  const P = live.positions, C = live.colors;
  // facing normals for the standing parts (the sheet faces the way the water flows), up for the foot
  for (let i = 0; i < ring0; i++) { live.normals[i * 3] = sy; live.normals[i * 3 + 1] = 0.2; live.normals[i * 3 + 2] = cy; }
  live.touchNormals();

  // per-strand constants: where across the lip, how far it leaps, how bright, its own beat
  const su = new Float32Array(strands), sreach = new Float32Array(strands), sw = new Float32Array(strands), sph = new Float32Array(strands), sbeat = new Float32Array(strands);
  for (let s = 0; s < strands; s++) {
    su[s] = ((s + 0.5) / strands - 0.5) * Wd * 0.92 + (rnd() - 0.5) * (Wd / strands) * 0.5;
    sreach[s] = reach * (0.8 + rnd() * 0.55);
    sw[s] = (Wd / strands) * (0.7 + rnd() * 0.6);
    sph[s] = rnd() * 6.2832; sbeat[s] = 3.2 + rnd() * 2.4;
  }
  const spDir = new Float32Array(spray), spSpd = new Float32Array(spray), spUp = new Float32Array(spray), spPh = new Float32Array(spray), spSide = new Float32Array(spray);
  for (let s = 0; s < spray; s++) { spDir[s] = (rnd() - 0.5) * 2.4; spSpd[s] = 0.5 + rnd() * 0.7; spUp[s] = 1.5 + rnd() * 1.3; spPh[s] = rnd(); spSide[s] = (rnd() - 0.5) * Wd * 0.8; }

  function frame(/** @type {number} */ t) {
    // the sheet: soft at its sides and at the lip, clearer toward the foot; slow ripples of brightness run down it
    for (let r = 0; r < ROWS; r++) {
      const s = r / (ROWS - 1), pd = reach * Math.sqrt(s) * (1 - 0.2 * s), py = foot + H * (1 - s); // water leaves the lip level, then drops: out ~ sqrt(drop)
      for (let c = 0; c < COLS; c++) {
        const u = (c / (COLS - 1) - 0.5) * Wd, vi = sheet0 + r * COLS + c, edge = 1 - Math.abs(c / (COLS - 1) - 0.5) * 2;
        toWorld(u * (1 + 0.05 * s), pd + noise1(u * 3 + t * 0.2, 5) * 0.015 * s, vi * 3, py, P);
        const run = 0.6 + 0.4 * Math.sin(s * 13 - t * 6.5 + c * 1.9);
        const a = 0.5 * Math.min(1, edge * 2.4) * Math.min(1, s * 9 + 0.35) * run;
        C[vi * 4] = water[0]; C[vi * 4 + 1] = water[1]; C[vi * 4 + 2] = water[2]; C[vi * 4 + 3] = a;
      }
    }
    // the strands: thin bright ribbons that leave the lip in their own curve; foam travels down each
    for (let k = 0; k < strands; k++) {
      for (let r = 0; r < ROWS; r++) {
        const s = r / (ROWS - 1), d = reach * Math.sqrt(s) * (1 - 0.2 * s) * (sreach[k] / reach), yy = foot + H * (1 - s);
        const taper = sw[k] * (0.5 + 0.5 * Math.min(1, s * 6)) * (1 - 0.25 * s);
        const beat = 0.5 + 0.5 * Math.sin(s * sbeat[k] * 3.4 - t * (6.2 + sbeat[k] * 0.6) + sph[k]);
        const gap = k % 3 === 1 ? smooth(0.12, 0.35, s) * (1 - smooth(0.82, 0.98, s * (0.9 + 0.1 * Math.sin(t * 1.3 + sph[k])))) : 1; // some strands start lower and some break off: the sheet is not a curtain
        const base = strand0 + k * strandV + r * 2;
        const wob = noise1(s * 3 + sph[k], k) * 0.02;
        for (let side = 0; side < 2; side++) {
          const vi = base + side;
          toWorld(su[k] + (side ? taper : -taper) * 0.5 + wob, d, vi * 3, yy, P);
          const m = beat * 0.8 + 0.2, a = gap * (0.22 + 0.7 * m) * Math.min(1, s * 7 + 0.25) * (1 - 0.35 * s);
          for (let q = 0; q < 3; q++) C[vi * 4 + q] = water[q] + (foam[q] - water[q]) * clamp01(m * m * 1.2);
          C[vi * 4 + 3] = a;
        }
      }
    }
    // the foot: a breathing foam ring (3 rows: clear inside, bright, clear outside) with a lumpy edge
    const breath = 0.5 + 0.5 * Math.sin(t * 2.6);
    for (let i = 0; i <= RING_SEG; i++) {
      const ang = (i % RING_SEG) / RING_SEG * 6.2832, lump = 0.8 + 0.25 * noise1(ang * 2.2 + t * 0.35, 9), ca = Math.cos(ang), sa = Math.sin(ang);
      for (let row = 0; row < 3; row++) {
        const vi = ring0 + row * (RING_SEG + 1) + i, rr = Wd * (row === 0 ? 0.06 : row === 1 ? 0.3 : 0.52) * (0.9 + 0.2 * breath) * (row ? lump : 1);
        const reachD = reach * 0.9;
        toWorld(ca * rr * 1.25, reachD + sa * rr * 0.9 + 0.1, vi * 3, foot + 0.012, P);
        C[vi * 4] = foam[0]; C[vi * 4 + 1] = foam[1]; C[vi * 4 + 2] = foam[2];
        C[vi * 4 + 3] = row === 0 ? 0.85 : row === 1 ? (0.6 + 0.3 * breath) * (0.6 + 0.4 * lump) : 0;
        live.normals[vi * 3] = 0; live.normals[vi * 3 + 1] = 1; live.normals[vi * 3 + 2] = 0;
      }
    }
    live.touchNormals();
    // spray: short curved streaks that leap off the foot and fall back, each a pair of crossed ribbons (so one is always face-on)
    for (let k = 0; k < spray; k++) {
      const period = 1.1 + spPh[k] * 0.6, u = ((t / period + spPh[k] * 3.7) % 1 + 1) % 1, tm = u * 0.62, tl = Math.max(0, tm - 0.07);
      const sp = Math.abs(spDir[k]) * spSpd[k] * 0.5, alpha = 0.75 * Math.sin(u * Math.PI) ** 0.7 * (u < 0.02 ? 0 : 1), w = 0.034 * (0.6 + 0.8 * Math.sin(u * Math.PI));
      const v0 = spray0 + k * sprayV;
      for (let q = 0; q < 4; q++) { // q 0, 1: the head (wide); q 2, 3: the tail (a point)
        const m = q < 2 ? tm : tl, d = reach * 0.95 + sp * m, lat = spSide[k] + spDir[k] * spSpd[k] * m, h = foot + 0.02 + Math.max(0, spUp[k] * m - 1.225 * m * m), sgn = q % 2 ? -1 : 1, ww = q < 2 ? w : w * 0.2;
        toWorld(lat + sgn * ww, d, (v0 + q) * 3, h, P); // the flat ribbon
        toWorld(lat, d, (v0 + 4 + q) * 3, h + sgn * ww, P); // the upright one
        for (let v = v0 + q; v <= v0 + 4 + q; v += 4) { C[v * 4] = foam[0]; C[v * 4 + 1] = foam[1]; C[v * 4 + 2] = foam[2]; C[v * 4 + 3] = q > 1 ? alpha * 0.1 : alpha; }
      }
    }
    live.touch();
  }
  frame(STILL_T);
  return {
    object: live.mesh,
    update(/** @type {number} */ t, /** @type {XZ | null | undefined} */ _cat) { if (!still) frame(t); },
    dispose() { live.mesh.removeFromParent(); bins.free(); },
  };
}
