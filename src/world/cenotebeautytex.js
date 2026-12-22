// =============================================================================
// CENOTE PUEBLO, BEAUTY PASS "ROCK AND BARK": the weathering atlas. One 1024 x 1024 canvas painted once, from a seeded stream (no clock, no Math.random), holding the *multipliers* the weathering layer lays over
// the village's flat-painted surfaces: plaster that has taken rain streaks, rising damp, chips down to the sandy adobe, hairline cracks and mould; limestone with its bedding planes, honey-coloured iron bands,
// solution pits, a green waterline and lichen; barrel-tile roofs with their courses and moss; fig and tamarind bark; the well's stones; the apron's flagstones; weathered door boards.
// A texel is a colour the surface underneath is multiplied by (1 = unchanged, lower = darker or tinted), so one tile serves a white wall and an ochre one alike. Only ever darkens and tints; no writing, no sign, no figure.
// Lives in the lazy stage (cenotestageb.js); nothing here is in the start-up chunk.
// =============================================================================
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';

export const ATLAS = 1024;
/** @typedef {{ x: number, y: number, w: number, h: number }} Tile */
/** Where each tile sits on the canvas, in pixels (y down). The walls are 512 x 256 (a 6 x 3 m face), the rim's faces 128 x 512 (0.9 m by 4 m), the bark 128 x 256. */
export const TILES = /** @type {Record<string, Tile>} */ (Object.freeze({
  wall0: { x: 0, y: 0, w: 512, h: 256 }, wall1: { x: 512, y: 0, w: 512, h: 256 }, wall2: { x: 0, y: 256, w: 512, h: 256 }, wall3: { x: 512, y: 256, w: 512, h: 256 },
  rim0: { x: 0, y: 512, w: 128, h: 512 }, rim1: { x: 128, y: 512, w: 128, h: 512 }, rim2: { x: 256, y: 512, w: 128, h: 512 }, rim3: { x: 384, y: 512, w: 128, h: 512 },
  top0: { x: 512, y: 512, w: 192, h: 128 }, top1: { x: 704, y: 512, w: 192, h: 128 },
  roof: { x: 512, y: 640, w: 256, h: 256 }, bark0: { x: 768, y: 640, w: 128, h: 256 }, bark1: { x: 896, y: 640, w: 128, h: 256 },
  well: { x: 512, y: 896, w: 256, h: 64 }, apron: { x: 512, y: 960, w: 256, h: 64 }, door0: { x: 768, y: 896, w: 128, h: 128 }, door1: { x: 896, y: 896, w: 128, h: 128 }, paving: { x: 896, y: 512, w: 128, h: 128 },
}));

/** The tile's corners in uv (v up): { u0, u1, v0 (its bottom), v1 (its top) }.
 * @param {string} name */
export function uvRect(name) {
  const t = TILES[name];
  return { u0: t.x / ATLAS, u1: (t.x + t.w) / ATLAS, v0: 1 - (t.y + t.h) / ATLAS, v1: 1 - t.y / ATLAS };
}

/** @param {number} r @param {number} g @param {number} b @param {number} [a] */
const C = (r, g, b, a = 1) => `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`;

/** An irregular blob path (a chip, a stain, a clump of moss).
 * @param {CanvasRenderingContext2D} ctx @param {() => number} rnd @param {number} cx @param {number} cy @param {number} rx @param {number} ry @param {number} [n] @param {number} [jag] */
function blob(ctx, rnd, cx, cy, rx, ry, n = 10, jag = 0.3) {
  ctx.beginPath();
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2, r = 1 + (rnd() - 0.5) * 2 * jag;
    const x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r;
    if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.closePath();
}
/** A jagged crack that wanders down from (x, y).
 * @param {CanvasRenderingContext2D} ctx @param {() => number} rnd @param {number} x @param {number} y @param {number} len @param {number} drift @param {number} wd @param {string} col */
function crack(ctx, rnd, x, y, len, drift, wd, col) {
  ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(x, y);
  const br = [];
  for (let d = 0; d < len; d += 7 + rnd() * 12) {
    x += (rnd() - 0.5) * 14 + drift; y += 7 + rnd() * 12; ctx.lineTo(x, y);
    if (rnd() < 0.2) br.push([x, y]);
  }
  ctx.stroke();
  for (const [bx, by] of br) { ctx.lineWidth = wd * 0.6; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + (rnd() - 0.5) * 30, by + 6 + rnd() * 14); ctx.lineTo(bx + (rnd() - 0.5) * 34, by + 16 + rnd() * 16); ctx.stroke(); }
}
/** A speck of lichen: a pale crusty disc with a darker heart.
 * @param {CanvasRenderingContext2D} ctx @param {() => number} rnd @param {number} cx @param {number} cy @param {number} r @param {number} kind */
function lichen(ctx, rnd, cx, cy, r, kind) {
  for (let k = 0; k < 7; k++) {
    const a = rnd() * 6.28, d = rnd() * r * 1.6, rr = r * (0.35 + rnd() * 0.5);
    ctx.fillStyle = kind ? C(0.97, 0.86, 0.42, 0.85) : C(0.8, 0.86, 0.62, 0.85);
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rr, 0, 6.28); ctx.fill();
    ctx.fillStyle = kind ? C(0.8, 0.62, 0.25, 0.7) : C(0.55, 0.62, 0.42, 0.6);
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rr * 0.35, 0, 6.28); ctx.fill();
  }
}
/** Moss: a clump of overlapping green blobs with a dark underside.
 * @param {CanvasRenderingContext2D} ctx @param {() => number} rnd @param {number} cx @param {number} cy @param {number} r @param {number} a */
function moss(ctx, rnd, cx, cy, r, a) {
  for (let k = 0; k < 6; k++) {
    const g = 0.5 + rnd() * 0.12;
    blob(ctx, rnd, cx + (rnd() - 0.5) * r, cy + (rnd() - 0.5) * r * 0.6, r * (0.4 + rnd() * 0.4), r * (0.3 + rnd() * 0.3), 8, 0.45);
    ctx.fillStyle = C(0.42 + rnd() * 0.1, g, 0.27, a * 0.8); ctx.fill();
  }
}

/** @param {CanvasRenderingContext2D} ctx @param {() => number} rnd @param {boolean} shaded */
function paintWall(ctx, rnd, shaded) {
  const W = 512, H = 256;
  for (let k = 0; k < 18; k++) { // the long strokes of a brush of lime wash
    const x = rnd() * W, y = rnd() * H * 0.85, len = 110 + rnd() * 260;
    ctx.strokeStyle = C(0.78, 0.74, 0.68, 0.05 + rnd() * 0.06); ctx.lineWidth = 5 + rnd() * 11; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + len / 2, y + (rnd() - 0.5) * 14, x + len, y + (rnd() - 0.5) * 9); ctx.stroke();
  }
  for (let k = 0; k < 5; k++) { blob(ctx, rnd, rnd() * W, rnd() * H * 0.8, 60 + rnd() * 90, 26 + rnd() * 40, 11, 0.4); ctx.fillStyle = C(0.86, 0.8, 0.72, 0.13); ctx.fill(); }
  for (let k = 0; k < (shaded ? 10 : 7); k++) { // rain streaks that run down from the roof's edge
    const x = rnd() * W, w = 3 + rnd() * 8, len = 50 + rnd() * 140;
    ctx.save(); ctx.translate(x, 0);
    const g = ctx.createLinearGradient(0, 0, 0, len); g.addColorStop(0, C(0.6, 0.56, 0.5, 0.55)); g.addColorStop(1, C(0.6, 0.56, 0.5, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.lineTo(w * 0.15, len); ctx.lineTo(-w * 0.15, len); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  const edge = []; // rising damp: a ragged dark skirt along the foot of the wall
  for (let x = 0; x <= W; x += 16) edge.push(H * (1 - (shaded ? 0.2 : 0.14) - (shaded ? 0.14 : 0.1) * rnd()));
  const g = ctx.createLinearGradient(0, H * 0.6, 0, H); g.addColorStop(0, C(0.62, 0.58, 0.52, 0.08)); g.addColorStop(1, C(0.58, 0.54, 0.48, 0.85));
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, H); edge.forEach((y, i) => ctx.lineTo(i * 16, y)); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = C(0.55, 0.5, 0.44, 0.4); ctx.lineWidth = 2; ctx.beginPath(); edge.forEach((y, i) => (i ? ctx.lineTo(i * 16, y) : ctx.moveTo(0, y))); ctx.stroke();
  for (let k = 0; k < 150; k++) { const x = rnd() * W, e = edge[Math.min(edge.length - 1, Math.floor(x / 16))]; ctx.fillStyle = C(0.6, 0.56, 0.5, 0.35 + rnd() * 0.3); ctx.beginPath(); ctx.arc(x, e - rnd() * rnd() * 55, 0.8 + rnd() * 2, 0, 6.28); ctx.fill(); }
  if (shaded) for (let k = 0; k < 14; k++) { moss(ctx, rnd, rnd() * W, H * (0.76 + rnd() * 0.22), 8 + rnd() * 16, 0.4 + rnd() * 0.4); } // the green that lives where the sun never comes
  for (let k = 0; k < (shaded ? 4 : 6); k++) { // chips: the whitewash has come away and the pale sandy adobe shows (small, angular, mostly near the foot and the corners)
    const cx = rnd() < 0.5 ? (rnd() < 0.5 ? rnd() * 50 : W - rnd() * 50) : rnd() * W, cy = rnd() < 0.7 ? H * (0.5 + rnd() * 0.45) : rnd() * H * 0.8, rx = 7 + rnd() * 17, ry = 5 + rnd() * 11;
    blob(ctx, rnd, cx, cy, rx + 4, ry + 3, 13, 0.5); ctx.fillStyle = C(0.92, 0.89, 0.82, 0.7); ctx.fill();
    blob(ctx, rnd, cx, cy, rx, ry, 13, 0.5); ctx.fillStyle = C(0.86, 0.75, 0.62, 0.96); ctx.fill();
    blob(ctx, rnd, cx - rx * 0.15, cy + ry * 0.25, rx * 0.6, ry * 0.5, 9, 0.35); ctx.fillStyle = C(0.76, 0.64, 0.5, 0.85); ctx.fill();
    ctx.strokeStyle = C(0.5, 0.42, 0.34, 0.7); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    for (let f = 0; f < 4; f++) { ctx.fillStyle = C(0.86, 0.75, 0.62, 0.8); ctx.beginPath(); ctx.arc(cx + (rnd() - 0.5) * rx * 2, cy + ry + 6 + rnd() * 26, 1 + rnd() * 2.4, 0, 6.28); ctx.fill(); }
    if (rnd() < 0.6) crack(ctx, rnd, cx + (rnd() - 0.5) * rx, cy - ry, 30 + rnd() * 50, (rnd() - 0.5) * 3, 1.2, C(0.42, 0.37, 0.33, 0.8));
  }
  for (let k = 0; k < 3; k++) crack(ctx, rnd, rnd() * W, rnd() * H * 0.25, 60 + rnd() * 90, (rnd() - 0.5) * 4, 1.4 + rnd(), C(0.42, 0.37, 0.33, 0.85));
}

/** A limestone block's face: 0.9 m wide, 4 m of height at 128 px a metre, the ground at the bottom.
 * @param {CanvasRenderingContext2D} ctx @param {() => number} rnd @param {boolean} shaded */
function paintRim(ctx, rnd, shaded) {
  const W = 128, H = 512;
  const ys = /** @type {number[]} */ ([]); let yy = H - 70 - rnd() * 30;
  while (yy > 30) { ys.push(yy); yy -= 36 + rnd() * 64; }
  ys.forEach((y, i) => { // bedding planes, and between them bands of honey and grey stone
    const up = ys[i + 1] ?? 0;
    ctx.fillStyle = i % 2 ? C(0.93, 0.84, 0.64, 0.3) : C(0.84, 0.82, 0.78, 0.22); ctx.fillRect(0, up, W, y - up);
    ctx.strokeStyle = C(0.5, 0.45, 0.38, 0.75); ctx.lineWidth = 2 + rnd() * 3; ctx.beginPath(); let py = y; ctx.moveTo(0, py);
    for (let x = 16; x <= W; x += 16) { py += (rnd() - 0.5) * 6; ctx.lineTo(x, py); }
    ctx.stroke();
    ctx.strokeStyle = C(0.72, 0.66, 0.58, 0.4); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, y + 4); ctx.lineTo(W, y + 4 + (rnd() - 0.5) * 6); ctx.stroke(); // the shadow under each ledge
    if (rnd() < (shaded ? 0.9 : 0.4)) for (let m = 0; m < 3; m++) moss(ctx, rnd, 14 + rnd() * 100, y - 2, 5 + rnd() * 9, 0.7); // moss gathers on a ledge
    if (rnd() < 0.5) { const x = 10 + rnd() * 108, len = 40 + rnd() * 90; ctx.save(); ctx.translate(x, y); const g = ctx.createLinearGradient(0, 0, 0, len); g.addColorStop(0, C(0.78, 0.6, 0.38, 0.55)); g.addColorStop(1, C(0.78, 0.6, 0.38, 0)); ctx.fillStyle = g; ctx.fillRect(-3, 0, 6 + rnd() * 4, len); ctx.restore(); } // an iron stain
  });
  ctx.fillStyle = C(0.4, 0.36, 0.3, 0.55); ctx.fillRect(0, 0, 3, H); ctx.fillRect(W - 3, 0, 3, H); // the joints between blocks
  const edge = []; for (let x = 0; x <= W; x += 8) edge.push(H - 40 - rnd() * 44); // the green-brown of the waterline
  const g = ctx.createLinearGradient(0, H - 90, 0, H); g.addColorStop(0, C(0.5, 0.56, 0.4, 0.05)); g.addColorStop(1, C(0.38, 0.46, 0.3, 0.92));
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, H); edge.forEach((y, i) => ctx.lineTo(i * 8, y)); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  for (let k = 0; k < 5; k++) { const x = rnd() * W, y = H - 30 - rnd() * 110; ctx.fillStyle = C(0.3, 0.26, 0.2, 0.85); ctx.beginPath(); ctx.ellipse(x, y, 4 + rnd() * 9, 2.5 + rnd() * 5, 0, 0, 6.28); ctx.fill(); ctx.strokeStyle = C(0.72, 0.68, 0.6, 0.6); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(x, y + 1, 4 + rnd() * 9, 3 + rnd() * 5, 0, 0.2, 2.9); ctx.stroke(); } // solution pits
  for (let k = 0; k < 2; k++) crack(ctx, rnd, 20 + rnd() * 90, 30 + rnd() * 160, 120 + rnd() * 160, (rnd() - 0.5) * 2, 1.1 + rnd() * 0.6, C(0.38, 0.34, 0.29, 0.6));
  for (let k = 0; k < (shaded ? 3 : 5); k++) lichen(ctx, rnd, 14 + rnd() * 100, 60 + rnd() * 300, 3 + rnd() * 4, k % 2);
  if (shaded) for (let k = 0; k < 4; k++) moss(ctx, rnd, 10 + rnd() * 108, H - 70 - rnd() * 130, 10 + rnd() * 14, 0.6);
}

/** @param {CanvasRenderingContext2D} ctx @param {() => number} rnd @param {boolean} shaded */
function paintTop(ctx, rnd, shaded) {
  const W = 192, H = 128;
  for (let k = 0; k < 4; k++) { blob(ctx, rnd, rnd() * W, rnd() * H, 30 + rnd() * 40, 20 + rnd() * 25, 9, 0.4); ctx.fillStyle = C(0.82, 0.78, 0.7, 0.2); ctx.fill(); }
  for (let k = 0; k < (shaded ? 7 : 3); k++) moss(ctx, rnd, rnd() * W, rnd() < 0.5 ? rnd() * 18 : H - rnd() * 18, 10 + rnd() * 16, 0.7);
  for (let k = 0; k < 7; k++) lichen(ctx, rnd, rnd() * W, rnd() * H, 3 + rnd() * 5, k % 3 === 0 ? 1 : 0);
  for (let k = 0; k < 2; k++) crack(ctx, rnd, rnd() * W, 0, 70, (rnd() - 0.5) * 3, 1.6, C(0.35, 0.31, 0.26, 0.85));
  for (let k = 0; k < 3; k++) { ctx.fillStyle = C(0.35, 0.3, 0.25, 0.8); ctx.beginPath(); ctx.ellipse(rnd() * W, rnd() * H, 3 + rnd() * 6, 2 + rnd() * 4, 0, 0, 6.28); ctx.fill(); }
}

/** @param {CanvasRenderingContext2D} ctx @param {() => number} rnd */
function paintRoof(ctx, rnd) {
  const W = 256, H = 256, rows = 16, rh = H / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rh, off = (r % 2) * 7;
    for (let x = -off; x < W; x += 14) { ctx.fillStyle = C(0.7, 0.6, 0.54, 0.4); ctx.fillRect(x, y, 6, rh); } // the hollow tile between the ridges of the cover tiles
    ctx.fillStyle = C(0.42, 0.32, 0.28, 0.72); ctx.fillRect(0, y + rh - 3, W, 3); // the shadow under each course
  }
  for (let k = 0; k < 9; k++) { ctx.fillStyle = C(0.74, 0.66, 0.6, 0.55); ctx.fillRect(Math.floor(rnd() * 18) * 14, Math.floor(rnd() * rows) * rh, 14, rh - 3); } // tiles baked paler or darker than their neighbours
  for (let k = 0; k < 9; k++) moss(ctx, rnd, rnd() * W, rnd() * H, 5 + rnd() * 12, 0.55);
  for (let k = 0; k < 8; k++) lichen(ctx, rnd, rnd() * W, rnd() * H, 2 + rnd() * 3, k % 2);
  for (let k = 0; k < 4; k++) { const x = rnd() * W; ctx.save(); ctx.translate(x, 0); const g = ctx.createLinearGradient(0, 0, 0, 90); g.addColorStop(0, C(0.5, 0.46, 0.42, 0.4)); g.addColorStop(1, C(0.5, 0.46, 0.42, 0)); ctx.fillStyle = g; ctx.fillRect(-3, 0, 6, 90 + rnd() * 100); ctx.restore(); }
}

/** @param {CanvasRenderingContext2D} ctx @param {() => number} rnd @param {number} kind 0 the tamarind (dark, deeply fissured), 1 the fig (smoother, paler, in plates) */
function paintBark(ctx, rnd, kind) {
  const W = 128, H = 256;
  if (kind) { ctx.fillStyle = C(0.86, 0.86, 0.9, 0.5); ctx.fillRect(0, 0, W, H); } // the fig's grey skin
  const furrows = kind ? 8 : 12;
  for (let f = 0; f < furrows; f++) {
    const x0 = (f + 0.5) * (W / furrows) + (rnd() - 0.5) * 6, wd = kind ? 1.6 + rnd() * 1.4 : 2.6 + rnd() * 3;
    for (const sh of [-W, 0, W]) { // drawn three times so the seam where the bark wraps shows no break
      ctx.strokeStyle = kind ? C(0.5, 0.46, 0.44, 0.7) : C(0.34, 0.27, 0.22, 0.88); ctx.lineWidth = wd; ctx.beginPath();
      let x = x0 + sh; ctx.moveTo(x, H); for (let y = H; y > 0; y -= 12) { x += (rnd() - 0.5) * 3.2; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    for (let p = 0; p < 5; p++) { const y = rnd() * H; ctx.fillStyle = C(0.62, 0.52, 0.44, 0.4); ctx.fillRect(x0 + 2, y, W / furrows - 5, 2 + rnd() * 3); } // cracks across the plates
  }
  for (let k = 0; k < 2; k++) { const x = 20 + rnd() * 90, y = 40 + rnd() * 160; ctx.fillStyle = C(0.3, 0.22, 0.17, 0.9); ctx.beginPath(); ctx.ellipse(x, y, 5 + rnd() * 3, 8 + rnd() * 4, 0, 0, 6.28); ctx.fill(); ctx.strokeStyle = C(0.5, 0.42, 0.34, 0.6); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(x, y, 8, 12, 0, 0, 6.28); ctx.stroke(); } // knots
  for (let k = 0; k < 6; k++) lichen(ctx, rnd, rnd() * W, 20 + rnd() * 200, 3 + rnd() * 5, k % 4 === 0 ? 1 : 0);
  const g = ctx.createLinearGradient(0, H * 0.35, 0, H); g.addColorStop(0, C(0.5, 0.64, 0.34, 0)); g.addColorStop(1, C(0.46, 0.6, 0.3, 0.8)); // the moss on the shaded side (u 0 to 0.3, the +z and +x flanks)
  ctx.fillStyle = g; ctx.fillRect(0, H * 0.35, 40, H * 0.65);
  for (let k = 0; k < 8; k++) moss(ctx, rnd, rnd() * 38, H * (0.45 + rnd() * 0.5), 6 + rnd() * 9, 0.7);
  const dk = ctx.createLinearGradient(0, H - 40, 0, H); dk.addColorStop(0, C(0.4, 0.34, 0.3, 0)); dk.addColorStop(1, C(0.4, 0.34, 0.3, 0.7)); ctx.fillStyle = dk; ctx.fillRect(0, H - 40, W, 40); // soil splash at the foot
}

/** The well's stones, drawn so they run once all the way round: two courses, mortar, moss in the joints, the top lip rubbed dark.
 * @param {CanvasRenderingContext2D} ctx @param {() => number} rnd */
function paintWell(ctx, rnd) {
  const W = 256, H = 64;
  for (let row = 0; row < 2; row++) {
    const y = row * 32; let x = row * 17; const ws = [];
    while (x < W + 40) { const w = 24 + rnd() * 26; ws.push([x, w]); x += w; }
    for (const [sx, w] of ws) {
      for (const sh of [0, -W]) { ctx.fillStyle = C(0.86 + rnd() * 0.14, 0.84 + rnd() * 0.14, 0.78 + rnd() * 0.12, 0.3); ctx.fillRect(sx + sh, y, w, 32); ctx.strokeStyle = C(0.42, 0.38, 0.32, 0.9); ctx.lineWidth = 3; ctx.strokeRect(sx + sh, y, w, 32); }
    }
  }
  const g = ctx.createLinearGradient(0, 0, 0, 14); g.addColorStop(0, C(0.6, 0.55, 0.48, 0.65)); g.addColorStop(1, C(0.6, 0.55, 0.48, 0)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 14);
  const d = ctx.createLinearGradient(0, 40, 0, H); d.addColorStop(0, C(0.5, 0.58, 0.38, 0)); d.addColorStop(1, C(0.42, 0.52, 0.3, 0.8)); ctx.fillStyle = d; ctx.fillRect(0, 40, W, 24);
  for (let k = 0; k < 14; k++) moss(ctx, rnd, rnd() * W, 34 + rnd() * 28, 4 + rnd() * 7, 0.65);
  for (let k = 0; k < 5; k++) lichen(ctx, rnd, rnd() * W, 6 + rnd() * 50, 2 + rnd() * 3, k % 2);
}

/** A run of the apron's flagstones, 4.5 m by 1.2 m, the water at the bottom: two rows of slabs, joints, cracks, a wet green edge. Its left and right ends are joints, so the runs meet.
 * @param {CanvasRenderingContext2D} ctx @param {() => number} rnd */
function paintApron(ctx, rnd) {
  const W = 256, H = 64;
  for (let row = 0; row < 2; row++) {
    const y = row * 32; let x = row * 31 - 20;
    while (x < W) { const w = 62 + rnd() * 50; ctx.fillStyle = C(0.84 + rnd() * 0.15, 0.82 + rnd() * 0.15, 0.76 + rnd() * 0.12, 0.28); ctx.fillRect(x, y, w, 32); ctx.fillStyle = C(0.46, 0.42, 0.36, 0.85); ctx.fillRect(x, y, 2.4, 32); x += w; }
    ctx.fillStyle = C(0.46, 0.42, 0.36, 0.85); ctx.fillRect(0, y + 30, W, 2.4);
  }
  ctx.fillStyle = C(0.46, 0.42, 0.36, 0.85); ctx.fillRect(0, 0, 2.4, H); ctx.fillRect(W - 2.4, 0, 2.4, H);
  const g = ctx.createLinearGradient(0, H, 0, H - 24); g.addColorStop(0, C(0.5, 0.6, 0.46, 0.8)); g.addColorStop(1, C(0.7, 0.72, 0.62, 0)); ctx.fillStyle = g; ctx.fillRect(0, H - 24, W, 24); // wet at the water's lip
  for (let k = 0; k < 3; k++) crack(ctx, rnd, 20 + rnd() * 210, rnd() * 20, 40, (rnd() - 0.5) * 3, 1.4, C(0.4, 0.36, 0.3, 0.85));
  for (let k = 0; k < 10; k++) moss(ctx, rnd, rnd() * W, rnd() < 0.5 ? 32 : 62, 3 + rnd() * 5, 0.6);
  for (let k = 0; k < 4; k++) lichen(ctx, rnd, rnd() * W, rnd() * 60, 2 + rnd() * 2, k % 2);
  for (let k = 0; k < 40; k++) { ctx.fillStyle = C(0.5, 0.46, 0.4, 0.35 + rnd() * 0.3); ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H, 0.7 + rnd() * 1.2, 0, 6.28); ctx.fill(); } // grit
}

/** The plaza's paving, 3.7 by 3.2 m: rows of flagstones of different tones, joints (the tile's own edges are joints, so the tiles meet), cracks, moss in the seams, worn and stained slabs.
 * @param {CanvasRenderingContext2D} ctx @param {() => number} rnd */
function paintPaving(ctx, rnd) {
  const W = 128, H = 128, ys = [9, 41, 73, 101, 137]; // the rows wrap round the tile (the last runs on into the first), as do the slabs in each row: the tiles meet with no straight seam of their own
  const joint = C(0.45, 0.41, 0.35, 0.8);
  for (let r = 0; r < 4; r++) {
    const y = ys[r], h = ys[r + 1] - y, n = 3 + (r % 2), ws = Array.from({ length: n }, () => 0.7 + rnd() * 0.6), sum = ws.reduce((a, b) => a + b, 0);
    let x = rnd() * W;
    for (const wr of ws) {
      const w = (wr / sum) * W, tone = 0.84 + rnd() * 0.16, stain = rnd() < 0.3, sx0 = rnd(), sy0 = rnd();
      for (const sx of [0, -W, W]) for (const sy of [0, -H]) {
        ctx.fillStyle = C(tone, tone * 0.98, tone * 0.93, 0.1 + rnd() * 0.04 + (1 - tone) * 2); ctx.fillRect(x + sx, y + sy, w, h); // each slab its own tone
        if (stain) { blob(ctx, rnd, x + sx + w * sx0, y + sy + h * sy0, 10, 7, 9, 0.4); ctx.fillStyle = C(0.62, 0.58, 0.5, 0.3); ctx.fill(); } // a stain (spilt water, a long-gone cart)
        ctx.fillStyle = joint; ctx.fillRect(x + sx, y + sy, 2, h); ctx.fillRect(x + sx, y + sy, w, 2);
      }
      x += w;
    }
  }
  for (let k = 0; k < 2; k++) crack(ctx, rnd, 10 + rnd() * 108, rnd() * 50, 50, (rnd() - 0.5) * 3, 1.2, C(0.4, 0.36, 0.3, 0.7));
  for (let k = 0; k < 4; k++) moss(ctx, rnd, rnd() * W, ys[Math.floor(rnd() * 4)] + 1, 3 + rnd() * 4, 0.5);
  for (let k = 0; k < 40; k++) { ctx.fillStyle = C(0.5, 0.46, 0.4, 0.3 + rnd() * 0.3); ctx.beginPath(); ctx.arc(rnd() * W, rnd() * H, 0.6 + rnd() * 1.1, 0, 6.28); ctx.fill(); }
}

/** A door of boards: seams, grain, iron straps with rivets, scuffs, a dirt splash at the foot.
 * @param {CanvasRenderingContext2D} ctx @param {() => number} rnd @param {number} kind */
function paintDoor(ctx, rnd, kind) {
  const W = 128, H = 128, n = 5 + kind;
  for (let i = 0; i < n; i++) { // boards, each its own tone
    const x = (i * W) / n; ctx.fillStyle = C(0.78 + rnd() * 0.22, 0.74 + rnd() * 0.22, 0.7 + rnd() * 0.2, 0.4); ctx.fillRect(x, 0, W / n, H);
    ctx.fillStyle = C(0.3, 0.24, 0.2, 0.9); ctx.fillRect(x, 0, 2.4, H);
    for (let g = 0; g < 7; g++) { ctx.strokeStyle = C(0.45, 0.37, 0.3, 0.45); ctx.lineWidth = 1; const gx = x + 4 + rnd() * (W / n - 8); ctx.beginPath(); ctx.moveTo(gx, rnd() * 30); ctx.lineTo(gx + (rnd() - 0.5) * 4, 60 + rnd() * 68); ctx.stroke(); }
  }
  for (const y of [18, 100]) { ctx.fillStyle = C(0.3, 0.28, 0.28, 0.92); ctx.fillRect(0, y, W, 9); for (let r = 6; r < W; r += 18) { ctx.fillStyle = C(0.15, 0.13, 0.13, 0.9); ctx.beginPath(); ctx.arc(r, y + 4.5, 2, 0, 6.28); ctx.fill(); } }
  const d = ctx.createLinearGradient(0, 80, 0, H); d.addColorStop(0, C(0.45, 0.4, 0.36, 0)); d.addColorStop(1, C(0.45, 0.4, 0.36, 0.85)); ctx.fillStyle = d; ctx.fillRect(0, 80, W, 48);
  for (let k = 0; k < 6; k++) { ctx.strokeStyle = C(0.5, 0.44, 0.38, 0.6); ctx.lineWidth = 1.2; const x = rnd() * W, y = 70 + rnd() * 50; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6 + rnd() * 16, y + (rnd() - 0.5) * 8); ctx.stroke(); }
  ctx.fillStyle = C(0.18, 0.16, 0.16, 0.95); ctx.beginPath(); ctx.arc(W * (kind ? 0.82 : 0.2), 62, 4, 0, 6.28); ctx.fill();
}

/** The canvas, painted. Same seeds every time.
 * @param {CanvasRenderingContext2D} ctx */
export function paintAtlas(ctx) {
  /** @type {Record<string, (c: CanvasRenderingContext2D, r: () => number) => void>} */
  const paint = {
    wall0: (c, r) => paintWall(c, r, false), wall1: (c, r) => paintWall(c, r, false), wall2: (c, r) => paintWall(c, r, true), wall3: (c, r) => paintWall(c, r, true),
    rim0: (c, r) => paintRim(c, r, false), rim1: (c, r) => paintRim(c, r, false), rim2: (c, r) => paintRim(c, r, true), rim3: (c, r) => paintRim(c, r, true),
    top0: (c, r) => paintTop(c, r, false), top1: (c, r) => paintTop(c, r, true), roof: paintRoof, bark0: (c, r) => paintBark(c, r, 0), bark1: (c, r) => paintBark(c, r, 1),
    well: paintWell, apron: paintApron, door0: (c, r) => paintDoor(c, r, 0), door1: (c, r) => paintDoor(c, r, 1), paving: paintPaving,
  };
  let seed = 0x7a31;
  for (const [name, t] of Object.entries(TILES)) {
    ctx.save(); ctx.beginPath(); ctx.rect(t.x, t.y, t.w, t.h); ctx.clip(); ctx.translate(t.x, t.y);
    ctx.fillStyle = 'rgba(255,255,255,0.004)'; ctx.fillRect(0, 0, t.w, t.h); // transparent, but white, so the filtered edge of a stain blends toward "no change", not toward black
    paint[name](ctx, mulberry32((seed += 977)));
    ctx.restore();
  }
}

/** @type {THREE.CanvasTexture | null} */ let atlasTex = null;
/** The painted atlas as a texture (made once). */
export function weatheringAtlas() {
  if (atlasTex) return atlasTex;
  const c = document.createElement('canvas'); c.width = c.height = ATLAS;
  paintAtlas(/** @type {CanvasRenderingContext2D} */ (c.getContext('2d')));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return (atlasTex = t);
}
