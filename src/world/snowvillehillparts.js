// =============================================================================
// SNOWVILLE'S SKI HILL: THE DRAWING (cat ski area, slice 1; ?skihill=1). The ground (today's snow, the flat base, the 11 m rise and the summit flat as one vertex-coloured heightfield with a fine
// grain over all of it), the groomed paths, the lodge with its porch, the trail board, the summit hut, the firs heavy with snow, soft drifts, the ridge built further north. Pieces go into the
// kit's existing merged buckets (paint, glow, treeBack, ridge): the only new mesh is the ground's (it replaces the village's). No canvas, no Math.random, no clock: every number is
// catskiareaplan.js's, snowvillehillplan.js's or a seeded stream's.
// =============================================================================

import * as THREE from 'three';
import * as C from './catskiareaplan.js';
import * as H from './snowvillehillplan.js';
import * as P from './snowvilleplan.js';
import { COL, lines, snowColour, paint, box, cyl, ball, gable, firParts, hot } from './snowvilleparts.js';
import { peakGeometry } from './snowvillebeauty.js';
import { mulberry32 } from '../rng.js';
import { drawLift } from './snowvilleliftparts.js';
import { nearTrail, onTrail } from './snowvilletrailsplan.js';
import { drawTrails } from './snowvilletrailsparts.js';

/** @typedef {ReturnType<typeof import('./snowvilleparts.js').createKit>} Kit */
/** @typedef {ReturnType<typeof import('./snowvilleparts.js').snowvilleMaterials>} Mats */
/** @typedef {import('three').BufferGeometry} Geo */

const _c = new THREE.Color();
const _d = new THREE.Color();
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const fall = (/** @type {number} */ d, /** @type {number} */ r) => clamp01(1 - d / r);

/** Stand a built piece on the hill's snow: turn it about the vertical, then put it at (x, z), dy over the snow there. */
const at = (/** @type {Geo} */ geo, /** @type {number} */ x, /** @type {number} */ z, dy = 0, ry = 0) => {
  if (ry) geo.rotateY(ry);
  return geo.translate(x, H.hillY(x, z) + dy, z);
};

// ---- the ground -----------------------------------------------------------------------------------------------------------------
const GRAIN_TILE = 6; // metres of snow one grain texture covers

/** The grain: a small tiled noise (no canvas), a fine speckle and soft wind streaks along the slope, a few per cent either way, so the snow has a surface all over and not loose patches. */
export function grainTexture() {
  const n = 128;
  const rnd = mulberry32(0x67726e);
  const data = new Uint8Array(n * n * 4);
  const cell = new Float32Array(n * n);
  for (let i = 0; i < cell.length; i++) cell[i] = rnd();
  const at2 = (/** @type {number} */ x, /** @type {number} */ y) => cell[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const fine = at2(x, y) - 0.5; // speckle
      const soft = (at2(x >> 2, y >> 2) + at2((x >> 2) + 1, y >> 2) + at2(x >> 2, (y >> 2) + 1)) / 3 - 0.5; // coarse softness
      const streak = (at2(x >> 1, (y >> 4) * 3) - 0.5) * (0.5 + 0.5 * Math.sin(y * 0.19 + at2(x >> 3, y >> 3) * 6)); // long soft streaks down the slope (y of the texture is z of the ground)
      const v = clamp01(0.945 + 0.05 * fine + 0.06 * soft + 0.04 * streak);
      const k = (y * n + x) * 4;
      data[k] = Math.round(255 * Math.min(1, v + 0.005)); data[k + 1] = Math.round(255 * v); data[k + 2] = Math.round(255 * Math.min(1, v + 0.02)); data[k + 3] = 255; // (a breath of blue in the dark)
    }
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/** Colour for the hill's own snow, over the village's tones: blue where the slope turns from the low sun, packed and pale on the paths, blue shade at the foot of each fir and the lodge, a warm pool at the lodge door. */
function hillColour(/** @type {number} */ x, /** @type {number} */ z, /** @type {number[]} */ out, /** @type {{ x: number, z: number }[]} */ firs) {
  snowColour(x, z, out);
  _c.setRGB(out[0], out[1], out[2]);
  const north = clamp01((H.HILL_STRIP.maxZ - z) / 6);
  if (north > 0) {
    const e = 0.5;
    const slope = Math.min(1, Math.hypot((H.hillY(x + e, z) - H.hillY(x - e, z)) / (2 * e), (H.hillY(x, z + e) - H.hillY(x, z - e)) / (2 * e)) / 0.34);
    _c.lerp(_d.setHex(0x93abd8), 0.62 * Math.min(1, slope * 1.5) * north); // the slope faces away from the low sun: blue, deepest where it is steepest
    _c.lerp(_d.setHex(0xf6f9ff), 0.18 * clamp01((H.hillY(x, z) - 7) / 5) * north); // a little brighter on the summit flat
    _c.lerp(_d.setHex(0xf2e8ee), 0.14 * north * fall(Math.abs(x - 14), 24)); // a rosy light on the east side
    const g = -C.pathGap(x, z); // inside a path (metres in from its edge): groomed, paler, a little blue
    if (g > -0.6) _c.lerp(_d.setHex(0xe4eef9), 0.7 * clamp01((g + 0.6) / 1.2));
    const tr = nearTrail(x, z); // a ski trail's lane: packed, pale, with a breath of its colour (the lane's edge is soft, at this ground's 2 m)
    if (tr.d < 1.4) { const k = clamp01((1.4 - tr.d) / 1.6); _c.lerp(_d.setHex(0xffffff), 0.95 * k); _c.lerp(_d.setHex(tr.t.hex), 0.2 * k * clamp01(1 - Math.abs(tr.d + 1.2) / 2.2)); }
    if (tr.d > 0.9 && tr.d < 3.4) _c.lerp(_d.setHex(0x86a0cc), 0.5 * Math.sin(Math.PI * (tr.d - 0.9) / 2.5) * north); // a soft blue shoulder just outside the lane, so its edge reads
    for (const f of firs) {
      const dd = Math.hypot(x - f.x, z - f.z);
      if (dd < 3.4) { _c.lerp(_d.setHex(0xa9bbd0), 0.4 * fall(dd, 3.4)); _c.lerp(_d.setHex(0x8f9fa0), 0.3 * fall(dd, 1.1)); }
    }
    const lodge = Math.hypot((x - C.LODGE.x) / (C.LODGE.w / 2 + 2), (z - C.LODGE.z - 0.8) / (C.LODGE.h / 2 + 3));
    if (lodge < 1) { _c.lerp(_d.setHex(0xaebfd6), 0.38 * (1 - lodge)); }
    _c.lerp(_d.setHex(0xffbe66), 0.55 * Math.exp(-((x - C.LODGE.x) ** 2 + (z - C.LODGE.z - 3.6) ** 2) / 5)); // the lodge's windows spill warm light on the snow in front
  }
  out[0] = _c.r; out[1] = _c.g; out[2] = _c.b;
}

/** The whole ground with the hill on: the village's lines down to its old edge, then every 2 m up the strip, then out level to the haze. One heightfield (the village's ground is replaced by it, not joined to it). */
export function hillGroundGeometry() {
  const half = P.GROUND_SIZE / 2;
  const xs = lines(H.HILL_BOUNDS.minX, H.HILL_BOUNDS.maxX, half, 3);
  const zs = /** @type {number[]} */ ([H.HILL_GROUND_MINZ, -124, -106]);
  for (let v = H.HILL_STRIP.minZ; v < H.HILL_BOUNDS.maxZ - 1e-6; v += 2) zs.push(v);
  for (let i = 0; i <= 4; i++) zs.push(H.HILL_BOUNDS.maxZ + ((half - H.HILL_BOUNDS.maxZ) * i) / 4);
  const nx = xs.length; const nz = zs.length;
  const pos = new Float32Array(nx * nz * 3); const col = new Float32Array(nx * nz * 3); const uv = new Float32Array(nx * nz * 2);
  const index = /** @type {number[]} */ ([]);
  const rgb = [0, 0, 0];
  const firs = C.hillTrees();
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      pos[k * 3] = xs[i]; pos[k * 3 + 1] = H.hillY(xs[i], zs[j]); pos[k * 3 + 2] = zs[j];
      hillColour(xs[i], zs[j], rgb, firs);
      col[k * 3] = rgb[0]; col[k * 3 + 1] = rgb[1]; col[k * 3 + 2] = rgb[2];
      uv[k * 2] = xs[i] / GRAIN_TILE; uv[k * 2 + 1] = zs[j] / GRAIN_TILE;
    }
  }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; const b = a + 1; const c = a + nx; const d = c + 1; index.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export function drawHillGround() {
  const m = new THREE.Mesh(hillGroundGeometry(), new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, map: grainTexture(), roughness: 0.95, metalness: 0 }));
  m.name = 'snowville:ground';
  m.receiveShadow = true;
  Object.assign(m.userData, { ground: true, noCast: true, noContactShadow: true, noMerge: true });
  return m;
}

// ---- the paths: groomed, with fine corduroy lines down them ----------------------------------------------------------------------------
/** A ribbon over the snow along a segment: `w` wide, `off` from the middle line, lifted `dy`; sampled every 1.5 m so it follows the slope. */
function ribbon(/** @type {number[]} */ seg, /** @type {number} */ w, /** @type {number} */ off, /** @type {number} */ dy) {
  const [ax, az, bx, bz] = seg;
  const len = Math.hypot(bx - ax, bz - az); const n = Math.max(1, Math.ceil(len / 1.5));
  const ux = (bx - ax) / len; const uz = (bz - az) / len; const px = -uz; const pz = ux; // along, and across (to the right of north: east)
  const pos = /** @type {number[]} */ ([]); const idx = /** @type {number[]} */ ([]);
  for (let i = 0; i <= n; i++) {
    const cx = ax + (bx - ax) * (i / n) + px * off; const cz = az + (bz - az) * (i / n) + pz * off;
    for (const s of [-1, 1]) { const x = cx + px * s * w / 2; const z = cz + pz * s * w / 2; pos.push(x, H.hillY(x, z) + dy, z); }
  }
  for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) { g.setIndex(idx.map((v, k) => idx[k - (k % 3) + [0, 2, 1][k % 3]])); g.computeVertexNormals(); } // (face up)
  return g;
}
function drawPaths(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const grp of C.PATHS) {
    for (const seg of grp.segs) {
      kit.put('paint', M.paint, paint(ribbon(/** @type {number[]} */ (seg), grp.w, 0, 0.05), 0xe6eff9), { noCast: true });
      const lanes = Math.floor(grp.w / 0.62); // corduroy: the groomer's fine lines, a darker stripe every 0.6 m
      for (let k = 0; k < lanes; k++) kit.put('paint', M.paint, paint(ribbon(/** @type {number[]} */ (seg), 0.2, (k - (lanes - 1) / 2) * 0.62, 0.07), 0xd9e4f1), { noCast: true });
    }
  }
}

// ---- the firs, heavy with snow ----------------------------------------------------------------------------------------------------------
const jig = (/** @type {number} */ i, /** @type {number} */ n) => { const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
function putFir(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {{ x: number, z: number, s: number }} */ k, /** @type {number} */ i, /** @type {number} */ seg) {
  const wf = 0.78 + 0.5 * jig(i, 1); const hf = 0.9 + 0.35 * jig(i, 2);
  for (const [geo, hex] of firParts(k.s, k.s > 1.1 ? 4 : 3, seg, 0.3)) kit.put('treeBack', M.paint, at(( hex === null ? geo : paint(geo, hex)).scale(wf, hf, wf), k.x, k.z, -0.1, k.x * 7), { noCast: true });
  kit.put('treeBack', M.paint, paint(at(ball(0.9 * k.s * wf, 6, 3).scale(1.3, 0.34, 1.3), k.x, k.z, -0.12), COL.snowBright), { noCast: true }); // the drift at its foot
}
function drawFirs(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {boolean} */ low) {
  C.hillTrees().forEach((k, i) => { if (!low || i % 2 === 0) putFir(kit, M, { ...k, s: 1.05 + 0.5 * jig(i, 3) }, i, 7); });
  H.hillRim().forEach((k, i) => putFir(kit, M, k, i + 100, 6)); // the far firs: six sides, no drift under them
}

// ---- soft drifts -------------------------------------------------------------------------------------------------------------------------
function drawDrifts(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const rng = mulberry32(0x68647266);
  const solid = C.catskiareacolliders();
  let n = 0; let tries = 0;
  while (n < 15 && tries++ < 600) {
    const x = -37 + rng() * 74; const z = -40 - rng() * 52; const s = 0.7 + rng() * 1.1; const yaw = rng() * 3.14;
    if (C.pathGap(x, z) < s * 1.6 + 0.8 || onTrail(x, z, s * 1.7 + 0.4) || solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + s * 1.8)) continue;
    kit.put('paint', M.paint, paint(at(ball(s, 7, 4).scale(1.7, 0.36, 1), x, z, -0.06, yaw), n % 3 ? COL.snowBright : COL.snow, Math.sin(n * 2.3)), { noCast: true });
    n++;
  }
}

// ---- the lodge: a log-and-plank cabin with a deep snowy roof, a porch with a bench, a stove-lit window --------------------------------------
function drawLodge(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const { x, z, w, h: d } = C.LODGE;
  const wallH = 2.6; const rise = 1.5;
  const part = (/** @type {Geo} */ geo, /** @type {number} */ hex, jit = 0, noCast = false) => kit.put('paint', M.paint, at(paint(geo, hex, jit), x, z, -0.05), { noCast });
  part(box(w, wallH, d).translate(0, wallH / 2, 0), COL.wood, 0.6);
  for (let i = 1; i < 6; i++) part(box(w + 0.1, 0.07, d + 0.1).translate(0, i * 0.43, 0), COL.woodDark, 0, true); // the log lines
  part(gable(w + 0.6, d + 1.0, rise).translate(0, wallH, 0), 0x6a4a58);
  part(gable(w + 0.8, d + 1.2, rise + 0.12).translate(0, wallH + 0.12, 0), COL.roofSnow, 0, true); // a deep cap of snow
  part(ball(0.8, 6, 3).scale(2.4, 0.3, 1.1).translate(w * 0.2, wallH + rise + 0.18, 0), COL.snowBright, 0, true);
  part(box(0.7, rise + 1, 0.7).translate(-w * 0.28, wallH + (rise + 1) / 2 - 0.2, -d * 0.2), COL.rock);
  part(box(0.95, 0.22, 0.95).translate(-w * 0.28, wallH + rise + 0.72, -d * 0.2), COL.snowBright, 0, true);
  // the porch: a deck, two posts and a lean-to roof along the door side (+z)
  part(box(w, 0.16, 1.7).translate(0, 0.08, d / 2 + 0.85), COL.woodDark);
  for (const sx of [-1, 1]) part(box(0.16, 2.3, 0.16).translate(sx * (w / 2 - 0.15), 1.15, d / 2 + 1.55), COL.woodDark);
  part(box(w + 0.6, 0.12, 2.1).rotateX(0.1).translate(0, 2.55, d / 2 + 0.95), 0x6a4a58);
  part(box(w + 0.8, 0.2, 2.2).rotateX(0.1).translate(0, 2.7, d / 2 + 0.95), COL.roofSnow, 0, true);
  // the bench by the stove, a red door, and the windows: lit from inside
  part(box(1.9, 0.1, 0.5).translate(1.6, 0.55, d / 2 + 1.2), COL.wood); part(box(1.9, 0.4, 0.08).translate(1.6, 0.85, d / 2 + 0.98), COL.wood);
  for (const sx of [-0.8, 0.8]) part(box(0.1, 0.5, 0.4).translate(1.6 + sx, 0.3, d / 2 + 1.2), COL.woodDark);
  part(box(1.0, 1.9, 0.12).translate(-0.9, 0.95, d / 2 + 0.04), C.LOOK.accent);
  part(box(1.3, 0.14, 0.4).translate(-0.9, 1.97, d / 2 + 0.12), COL.snowBright, 0, true);
  for (const wx of [1.4, -2.15]) {
    kit.put('glow', M.glow, at(hot(paint(box(0.9, 0.7, 0.06).translate(wx, 1.4, d / 2 + 0.03), 0xffc878), 2.1), x, z, -0.05), { noCast: true });
    part(box(1.15, 0.12, 0.3).translate(wx, 0.98, d / 2 + 0.14), COL.snowBright, 0, true);
  }
  kit.put('glow', M.glow, at(hot(paint(box(0.06, 0.7, 0.9).translate(w / 2 + 0.03, 1.4, 0), 0xffc878), 2.1), x, z, -0.05), { noCast: true });
  kit.put('glow', M.glow, at(hot(paint(ball(0.17, 6, 4).translate(w / 2 - 0.3, 2.35, d / 2 + 1.6), 0xffe2a8), 1.9), x, z, -0.05), { noCast: true }); // a porch lantern
  // a rack of skis against the east wall (the Bunny Run's skis are in the village; these are for show) and a stack of logs against the west wall
  for (let i = 0; i < 4; i++) part(box(0.09, 1.9, 0.03).rotateZ(0.12).translate(w / 2 + 0.25, 1.0, -0.6 + i * 0.28), [0xc8483f, 0x3f7f9a, 0xd69a2e, 0x3f8a6a][i], 0, true);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) part(cyl(0.13, 0.13, 1.3, 6).rotateX(Math.PI / 2).translate(-w / 2 - 0.5 + (r % 2) * 0.1, 0.15 + r * 0.24, -0.7 + i * 0.3 + r * 0.15), COL.wood, Math.sin(i + r * 3));
}

// ---- the trail board: four trail chips, each a colour and a shape (so colour is never the only clue) --------------------------------------
function drawBoard(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const { x, z } = C.TRAIL_BOARD;
  const bp = (/** @type {Geo} */ geo, /** @type {number} */ hex, noCast = false) => kit.put('paint', M.paint, at(paint(geo, hex), x, z, -0.03), { noCast });
  for (const sx of [-1, 1]) bp(box(0.15, 2.5, 0.15).translate(sx * 1.25, 1.25, 0), COL.woodDark);
  bp(box(2.9, 1.6, 0.1).translate(0, 1.65, 0), COL.wood);
  bp(box(3.1, 0.16, 0.34).translate(0, 2.52, 0), COL.snowBright, true);
  const chips = [[-0.9, 0x3f8a6a, 'circle'], [-0.3, 0x3f8a6a, 'circle'], [0.3, 0x3f7fc0, 'square'], [0.9, C.LOOK.accent, 'diamond']]; // the plan's four trails: two green circles, a blue square, a red diamond
  for (const [cx, hex, shape] of chips) {
    const g = shape === 'circle' ? cyl(0.22, 0.22, 0.04, 10).rotateX(Math.PI / 2) : shape === 'square' ? box(0.4, 0.4, 0.04) : box(0.34, 0.34, 0.04).rotateZ(Math.PI / 4);
    bp(g.translate(/** @type {number} */ (cx), 2.0, 0.07), /** @type {number} */ (hex));
    bp(box(0.5, 0.07, 0.03).translate(/** @type {number} */ (cx), 1.7, 0.06), COL.cream); // the name's plank
  }
  bp(box(2.4, 0.5, 0.03).translate(0, 1.22, 0.06), COL.cream); // the map
  kit.put('glow', M.glow, at(hot(paint(ball(0.13, 6, 4).translate(1.25, 2.7, 0), 0xffe2a8), 1.9), x, z, -0.03), { noCast: true });
}

// ---- the summit hut: a snug cabin with a lit window and a pennant --------------------------------------------------------------------
function drawHut(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const { x, z } = C.SUMMIT_HUT;
  const part = (/** @type {Geo} */ geo, /** @type {number} */ hex, jit = 0, noCast = false) => kit.put('paint', M.paint, at(paint(geo, hex, jit), x, z, -0.05), { noCast });
  part(box(2.6, 2.1, 2.1).translate(0, 1.05, 0), COL.wood, 0.4);
  part(gable(3.3, 2.9, 1.1).translate(0, 2.1, 0), 0x8a4a3c);
  part(gable(3.6, 3.2, 1.2).translate(0, 2.2, 0), COL.roofSnow, 0, true);
  part(box(0.8, 1.6, 0.1).translate(-0.5, 0.8, 1.05), COL.woodDark);
  part(box(0.9, 0.12, 0.3).translate(-0.5, 1.68, 1.12), COL.snowBright, 0, true);
  kit.put('glow', M.glow, at(hot(paint(box(0.7, 0.55, 0.06).translate(0.7, 1.2, 1.06), 0xffc878), 2.1), x, z, -0.05), { noCast: true });
  part(box(0.9, 0.1, 0.3).translate(0.7, 0.9, 1.18), COL.snowBright, 0, true);
  part(cyl(0.04, 0.04, 3.2, 5).translate(1.55, 1.6, -0.6), COL.iron); // a pole with a red pennant
  part(new THREE.ConeGeometry(0.28, 0.9, 3, 1).rotateZ(-Math.PI / 2).translate(1.95, 3.0, -0.6), C.LOOK.accent, 0, true);
  part(ball(0.6, 6, 3).scale(1.6, 0.4, 1).translate(1.7, 0.1, 0.9), COL.snowBright, 0, true); // a drift against the wall
}

/** Everything the hill adds to the kit (the ground is a mesh of its own: drawHillGround). */
export function drawHill(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {{ low?: boolean }} */ { low = false } = {}) {
  drawPaths(kit, M);
  drawLodge(kit, M);
  drawBoard(kit, M);
  drawHut(kit, M);
  drawFirs(kit, M, low);
  drawDrifts(kit, M);
  drawTrails(kit, M, { low }); // the ski trails (slices 3 and 4): stakes, gates, Hop Hill's bumps, the three signs
  drawLift(kit, M); // the chairlift's cables, towers, wheels, cabins and the red mat (the chairs themselves are the lift's live)
  for (const k of H.hillRidge()) kit.put('ridge', M.paint, peakGeometry(k), { noCast: true }); // behind the summit, so the hut reads against the far peaks
}
