// =============================================================================
// VENICE, BEAUTY PASS "GROUND TEXTURE": the two painted atlases. Painted once, from a seeded stream (no clock, no Math.random), in the lazy stage; nothing here is in the start-up chunk.
//   ATLAS A (opaque, 2048 x 1152): the paving itself. TILE `slabs` is trachyte-grey paving slabs of Venice's squares (big, uneven, every one its own tone, chipped at the corners, joints
//   filled with sand and a little moss); TILE `bricks` is the clay brick paving of the lanes (a basket weave of pairs, every brick fired a different shade); TILE `band` is the Istrian
//   stone that edges a walk (pale blocks, joined). Real Venetian paving: grey trachyte slabs banded with white Istrian stone, and brick in the narrow lanes.
//   ATLAS B (thin cut-outs, 1024 x 512): what weather does to such stone: the dark damp and green algae along a canal's kerb, the salt-stained damp at a wall's foot, soft stains,
//   small stones, tufts of wall-plants (pellitory-of-the-wall and ivy-leaved toadflax, which really grow in Venetian joints) and drifts of grit.
// No writing, no sign, no figure. Where there is no canvas (a headless test) the atlases are null and the layer is drawn plain.
// =============================================================================
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { hash01 } from './hashmath.js';

/** @typedef {{ x: number, y: number, w: number, h: number }} Tile */
export const ATLAS_A = Object.freeze({ w: 2048, h: 1152 });
export const ATLAS_B = Object.freeze({ w: 1024, h: 512 });
/** How many metres a `slabs` or `bricks` tile covers on the ground (its 1024 pixels). */
export const TILE_M = 3.6;
/** A `bricks` tile covers 2.4 m: its bricks are then 20 by 10 cm, as a real brick is. */
export const BRICK_M = 2.4;
/** @type {Record<string, Tile>} */
export const TILES_A = Object.freeze({ slabs: { x: 0, y: 0, w: 1024, h: 1024 }, bricks: { x: 1024, y: 0, w: 1024, h: 1024 }, band: { x: 0, y: 1024, w: 1024, h: 128 } });
/** @type {Record<string, Tile>} */
export const TILES_B = Object.freeze({
  fringe: { x: 0, y: 0, w: 512, h: 128 }, foot: { x: 512, y: 0, w: 512, h: 128 }, stain0: { x: 0, y: 128, w: 256, h: 256 }, stain1: { x: 256, y: 128, w: 256, h: 256 },
  pebbles: { x: 512, y: 128, w: 256, h: 256 }, sprigs: { x: 768, y: 128, w: 256, h: 256 }, grit: { x: 0, y: 384, w: 512, h: 128 },
});

/** The tile's corners in uv, pulled in half a pixel so no neighbour bleeds in (v up).
 * @param {Record<string, Tile>} tiles @param {{ w: number, h: number }} size @param {string} name */
export function uvRect(tiles, size, name) {
  const t = tiles[name];
  return { u0: (t.x + 0.5) / size.w, u1: (t.x + t.w - 0.5) / size.w, v0: 1 - (t.y + t.h - 0.5) / size.h, v1: 1 - (t.y + 0.5) / size.h };
}

/** @param {number} r @param {number} g @param {number} b @param {number} [a] */
const C = (r, g, b, a = 1) => `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${a})`;

/** An irregular blob path.
 * @param {CanvasRenderingContext2D} ctx @param {() => number} rnd @param {number} cx @param {number} cy @param {number} rx @param {number} ry @param {number} [n] @param {number} [jag] */
function blob(ctx, rnd, cx, cy, rx, ry, n = 9, jag = 0.3) {
  ctx.beginPath();
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2, r = 1 + (rnd() - 0.5) * 2 * jag;
    const x = cx + Math.cos(a) * rx * r, y = cy + Math.sin(a) * ry * r;
    if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.closePath();
}
/** A soft round patch of one colour fading to nothing.
 * @param {CanvasRenderingContext2D} ctx @param {number} cx @param {number} cy @param {number} r @param {number[]} rgb @param {number} a */
function soft(ctx, cx, cy, r, rgb, a) {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, C(rgb[0], rgb[1], rgb[2], a)); g.addColorStop(1, C(rgb[0], rgb[1], rgb[2], 0));
  ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
}
/** A little moss: overlapping green blobs, lighter on top.
 * @param {CanvasRenderingContext2D} ctx @param {() => number} rnd @param {number} cx @param {number} cy @param {number} r @param {number} a */
function moss(ctx, rnd, cx, cy, r, a) {
  for (let k = 0; k < 5; k++) {
    blob(ctx, rnd, cx + (rnd() - 0.5) * r * 1.4, cy + (rnd() - 0.5) * r * 0.7, r * (0.35 + rnd() * 0.4), r * (0.28 + rnd() * 0.3), 7, 0.4);
    ctx.fillStyle = C(0.3 + rnd() * 0.12, 0.44 + rnd() * 0.14, 0.2 + rnd() * 0.06, a); ctx.fill();
  }
  blob(ctx, rnd, cx - r * 0.1, cy - r * 0.15, r * 0.3, r * 0.2, 7, 0.4); ctx.fillStyle = C(0.55, 0.66, 0.3, a * 0.7); ctx.fill();
}
/** A pushed-in corner of a slab (the stone broke off here).
 * @param {CanvasRenderingContext2D} ctx @param {() => number} rnd @param {number} x @param {number} y @param {number} sx @param {number} sy @param {string} col */
function chip(ctx, rnd, x, y, sx, sy, col) {
  const a = 12 + rnd() * 22, b = 10 + rnd() * 20;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + sx * a, y); ctx.lineTo(x + sx * a * 0.45, y + sy * b * 0.5); ctx.lineTo(x, y + sy * b); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
}

const SLAB_TONES = [[0.8, 0.79, 0.77], [0.84, 0.81, 0.76], [0.85, 0.79, 0.75], [0.84, 0.82, 0.72], [0.78, 0.8, 0.77], [0.82, 0.8, 0.8], [0.88, 0.85, 0.79], [0.77, 0.75, 0.72]];
const JOINT = [0.4, 0.37, 0.33], SAND = [0.66, 0.6, 0.48];

/** The slabs tile: five uneven rows, two to four slabs a row, joints on the tile's own edge (so any tile may sit beside any other).
 * @param {CanvasRenderingContext2D} ctx @param {() => number} rnd */
function paintSlabs(ctx, rnd) {
  const S = 1024;
  const rows = [0, ...[1, 2, 3, 4].map((k) => (k * S) / 5 + (rnd() - 0.5) * 56), S];
  /** @type {number[][]} */ const slabs = [];
  for (let r = 0; r < 5; r++) {
    const n = 2 + (rnd() < 0.55 ? 1 : 0) + (rnd() < 0.18 ? 1 : 0), cuts = [0, ...Array.from({ length: n - 1 }, (_, k) => ((k + 1) * S) / n + (rnd() - 0.5) * (S / n) * 0.55), S];
    for (let k = 0; k < n; k++) slabs.push([cuts[k], rows[r], cuts[k + 1], rows[r + 1]]);
  }
  const jit = (/** @type {number} */ x, /** @type {number} */ y) => (x <= 0 || y <= 0 || x >= S || y >= S ? [x, y] : [x + (hash01(x, y, 3) - 0.5) * 7, y + (hash01(x, y, 4) - 0.5) * 7]);
  /** The slab's outline: corners and the middle of each side, so the edge is not a ruled line.
   * @param {number[]} s */
  const outline = (s) => {
    const [x0, y0, x1, y1] = s;
    return [[x0, y0], [(x0 + x1) / 2, y0], [x1, y0], [x1, (y0 + y1) / 2], [x1, y1], [(x0 + x1) / 2, y1], [x0, y1], [x0, (y0 + y1) / 2]].map(([x, y]) => jit(Math.round(x), Math.round(y)));
  };
  const trace = (/** @type {number[][]} */ pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };
  ctx.fillStyle = C(JOINT[0], JOINT[1], JOINT[2]); ctx.fillRect(0, 0, S, S);
  for (const s of slabs) {
    const [x0, y0, x1, y1] = s, w = x1 - x0, h = y1 - y0, t = SLAB_TONES[Math.floor(rnd() * SLAB_TONES.length)], k = 0.96 + rnd() * 0.08;
    ctx.save(); trace(outline(s)); ctx.clip();
    ctx.fillStyle = C(t[0] * k, t[1] * k, t[2] * k); ctx.fillRect(x0 - 8, y0 - 8, w + 16, h + 16);
    const g = ctx.createLinearGradient(x0, y0, x0 + w * (rnd() < 0.5 ? 1 : 0.2), y1); g.addColorStop(0, C(1, 1, 1, 0.08)); g.addColorStop(1, C(0, 0, 0, 0.1));
    ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h);
    for (let b = 0; b < 5; b++) soft(ctx, x0 + rnd() * w, y0 + rnd() * h, 50 + rnd() * 80, rnd() < 0.3 ? [0.4, 0.5, 0.36] : [0.32, 0.3, 0.26], 0.1 + rnd() * 0.08); // damp and age
    for (let b = 0, n = (w * h) / 170; b < n; b++) { // the stone's grain: light and dark flecks
      const light = rnd() < 0.5, q = 0.8 + rnd() * 1.8;
      ctx.fillStyle = light ? C(1, 0.98, 0.94, 0.12 + rnd() * 0.1) : C(0, 0, 0, 0.06 + rnd() * 0.08); ctx.fillRect(x0 + rnd() * w, y0 + rnd() * h, q, q * (0.6 + rnd() * 0.8));
    }
    for (let b = 0; b < 3; b++) { ctx.fillStyle = C(0, 0, 0, 0.11); ctx.beginPath(); ctx.ellipse(x0 + rnd() * w, y0 + rnd() * h, 2 + rnd() * 4, 1.5 + rnd() * 3, rnd() * 3, 0, 6.3); ctx.fill(); } // pits
    ctx.lineJoin = 'round'; trace(outline([x0 + 7, y0 + 7, x1 - 7, y1 - 7])); ctx.strokeStyle = C(1, 0.97, 0.9, 0.11); ctx.lineWidth = 12; ctx.stroke(); // the rounded edge a foot has worn
    trace(outline(s)); ctx.strokeStyle = C(0, 0, 0, 0.13); ctx.lineWidth = 16; ctx.stroke(); // and the dark where it meets the joint
    ctx.restore();
    if (rnd() < 0.5) chip(ctx, rnd, x0 + 1, y0 + 1, 1, 1, C(JOINT[0], JOINT[1], JOINT[2]));
    if (rnd() < 0.4) chip(ctx, rnd, x1 - 1, y1 - 1, -1, -1, C(JOINT[0], JOINT[1], JOINT[2]));
  }
  ctx.lineJoin = 'round';
  for (const s of slabs) { // the joints: dark, with sand pressed into them
    trace(outline(s)); ctx.strokeStyle = C(JOINT[0], JOINT[1], JOINT[2], 0.9); ctx.lineWidth = 6; ctx.stroke();
    trace(outline(s)); ctx.strokeStyle = C(SAND[0], SAND[1], SAND[2], 0.5); ctx.lineWidth = 2.6; ctx.stroke();
  }
  for (let k = 0; k < 140; k++) { const s = slabs[Math.floor(rnd() * slabs.length)]; ctx.fillStyle = C(0.8, 0.74, 0.6, 0.5); ctx.fillRect(s[0] + rnd() * (s[2] - s[0]), s[3] - 4 + rnd() * 3, 2, 2); } // sand grains
  for (let k = 0; k < 9; k++) { const s = slabs[Math.floor(rnd() * slabs.length)], x = s[0] + 30 + rnd() * (s[2] - s[0] - 60); moss(ctx, rnd, x, s[3], 6 + rnd() * 8, 0.8); } // moss where the joint stays damp
}

const BRICKS = [[0.72, 0.52, 0.44], [0.68, 0.48, 0.4], [0.76, 0.58, 0.48], [0.62, 0.45, 0.38], [0.74, 0.62, 0.52], [0.66, 0.5, 0.43], [0.58, 0.42, 0.36]];
/** The bricks tile: twelve by twelve squares, each a pair of bricks lying one way or the other in turn (a basket weave), every brick its own shade.
 * @param {CanvasRenderingContext2D} ctx @param {() => number} rnd */
function paintBricks(ctx, rnd) {
  const S = 1024, L = S / 12;
  ctx.fillStyle = C(0.4, 0.38, 0.35); ctx.fillRect(0, 0, S, S);
  /** @param {number} x @param {number} y @param {number} w @param {number} h */
  const brick = (x, y, w, h) => {
    const t = BRICKS[Math.floor(rnd() * BRICKS.length)], k = 0.9 + rnd() * 0.2, e = 3;
    ctx.fillStyle = C(t[0] * k, t[1] * k, t[2] * k); ctx.fillRect(x + e, y + e, w - 2 * e, h - 2 * e);
    const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, C(1, 0.95, 0.85, 0.12)); g.addColorStop(1, C(0, 0, 0, 0.14)); ctx.fillStyle = g; ctx.fillRect(x + e, y + e, w - 2 * e, h - 2 * e);
    for (let b = 0, n = (w * h) / 260; b < n; b++) { ctx.fillStyle = rnd() < 0.5 ? C(1, 0.9, 0.78, 0.14) : C(0.1, 0.04, 0, 0.16); ctx.fillRect(x + e + rnd() * (w - 2 * e), y + e + rnd() * (h - 2 * e), 1 + rnd() * 1.6, 1 + rnd() * 1.6); }
    ctx.strokeStyle = C(1, 0.9, 0.78, 0.13); ctx.lineWidth = 3; ctx.strokeRect(x + e + 2, y + e + 2, w - 2 * e - 4, h - 2 * e - 4); // the worn arris
    if (rnd() < 0.3) soft(ctx, x + w * rnd(), y + h * rnd(), 22 + rnd() * 24, rnd() < 0.2 ? [0.12, 0.09, 0.08] : [0.25, 0.2, 0.16], 0.18 + rnd() * 0.2); // a burnt or damp one
    if (rnd() < 0.06) chip(ctx, rnd, x + e, y + e, 1, 1, C(0.5, 0.45, 0.4));
  };
  for (let i = 0; i < 12; i++) {
    for (let j = 0; j < 12; j++) {
      const x = i * L, y = j * L;
      if ((i + j) % 2) { brick(x, y, L, L / 2); brick(x, y + L / 2, L, L / 2); } else { brick(x, y, L / 2, L); brick(x + L / 2, y, L / 2, L); }
    }
  }
  for (let k = 0; k < 60; k++) { ctx.fillStyle = C(0.78, 0.7, 0.55, 0.5); ctx.fillRect(rnd() * S, rnd() * S, 2, 2); } // sand in the mortar
  for (let k = 0; k < 5; k++) moss(ctx, rnd, rnd() * S, rnd() * S, 7 + rnd() * 7, 0.7);
}

/** The band tile: pale stone blocks laid end to end, 1024 by 128 (a metre and a half of block is about 400 pixels).
 * @param {CanvasRenderingContext2D} ctx @param {() => number} rnd */
function paintBand(ctx, rnd) {
  const Y = 1024, W = 1024, H = 128;
  ctx.fillStyle = C(0.5, 0.47, 0.42); ctx.fillRect(0, Y, W, H);
  let x = 0;
  while (x < W) {
    const w = Math.min(W - x, 230 + rnd() * 160), k = 0.96 + rnd() * 0.06, t = [0.93 * k, 0.91 * k, 0.85 * k];
    ctx.fillStyle = C(t[0], t[1], t[2]); ctx.fillRect(x + 3, Y + 5, w - 6, H - 10);
    for (let b = 0, n = (w * H) / 160; b < n; b++) { ctx.fillStyle = rnd() < 0.5 ? C(1, 1, 0.96, 0.25) : C(0.2, 0.15, 0.1, 0.16); ctx.fillRect(x + 4 + rnd() * (w - 8), Y + 6 + rnd() * (H - 12), 1.5 + rnd() * 2, 1.5 + rnd() * 2); }
    soft(ctx, x + w * rnd(), Y + H * rnd(), 40 + rnd() * 40, [0.45, 0.42, 0.34], 0.14);
    ctx.strokeStyle = C(1, 1, 0.95, 0.2); ctx.lineWidth = 6; ctx.strokeRect(x + 8, Y + 11, w - 16, H - 22);
    x += w;
  }
}

/** @param {CanvasRenderingContext2D} ctx @param {() => number} rnd */
export function paintAtlasA(ctx, rnd) {
  for (const [name, paint] of /** @type {const} */ ([['slabs', paintSlabs], ['bricks', paintBricks], ['band', paintBand]])) {
    const t = TILES_A[name];
    ctx.save(); ctx.beginPath(); ctx.rect(t.x, t.y, t.w, t.h); ctx.clip(); ctx.translate(t.x, name === 'band' ? 0 : t.y); paint(ctx, rnd); ctx.restore();
  }
}

/** A ragged top edge that comes back to where it began (so two strips side by side meet).
 * @param {() => number} rnd @param {number} w @param {number} base @param {number} amp */
function ragged(rnd, w, base, amp) {
  const n = 16, ys = Array.from({ length: n }, () => base + (rnd() - 0.5) * 2 * amp);
  ys.push(ys[0]);
  return ys.map((y, i) => [(i / n) * w, y]);
}

/** @param {CanvasRenderingContext2D} ctx @param {() => number} rnd */
function paintFringe(ctx, rnd, t = TILES_B.fringe) {
  ctx.save(); ctx.beginPath(); ctx.rect(t.x, t.y, t.w, t.h); ctx.clip(); ctx.translate(t.x, t.y);
  const edge = ragged(rnd, t.w, 44, 16);
  for (const dx of [-t.w, 0, t.w]) { // the dark wet band along the kerb, ragged on the land side
    ctx.beginPath(); ctx.moveTo(dx, t.h); edge.forEach(([x, y]) => ctx.lineTo(dx + x, y)); ctx.lineTo(dx + t.w, t.h); ctx.closePath();
    const g = ctx.createLinearGradient(0, 128, 0, 20); g.addColorStop(0, C(0.07, 0.11, 0.09, 0.82)); g.addColorStop(0.6, C(0.14, 0.18, 0.12, 0.5)); g.addColorStop(1, C(0.2, 0.22, 0.15, 0.12));
    ctx.fillStyle = g; ctx.fill();
  }
  for (let k = 0; k < 230; k++) { // algae: green flecks, thickest at the kerb
    const x = rnd() * t.w, y = 128 - Math.pow(rnd(), 1.7) * 76, r = 1.5 + rnd() * 3.5;
    for (const dx of [-t.w, 0, t.w]) { ctx.fillStyle = C(0.22 + rnd() * 0.12, 0.38 + rnd() * 0.16, 0.18, 0.5); ctx.beginPath(); ctx.ellipse(x + dx, y, r * 1.6, r, rnd() * 3, 0, 6.3); ctx.fill(); }
  }
  for (let k = 0; k < 16; k++) { const x = rnd() * t.w; for (const dx of [-t.w, 0, t.w]) moss(ctx, rnd, x + dx, 118 - rnd() * 22, 4 + rnd() * 5, 0.8); }
  ctx.restore();
}
/** @param {CanvasRenderingContext2D} ctx @param {() => number} rnd */
function paintFoot(ctx, rnd, t = TILES_B.foot) {
  ctx.save(); ctx.beginPath(); ctx.rect(t.x, t.y, t.w, t.h); ctx.clip(); ctx.translate(t.x, t.y);
  const edge = ragged(rnd, t.w, 52, 18);
  for (const dx of [-t.w, 0, t.w]) { // rising damp: a dark skirt at the wall, ragged where it stops, with a white salt crust on its edge
    ctx.beginPath(); ctx.moveTo(dx, t.h); edge.forEach(([x, y]) => ctx.lineTo(dx + x, y)); ctx.lineTo(dx + t.w, t.h); ctx.closePath();
    const g = ctx.createLinearGradient(0, 128, 0, 30); g.addColorStop(0, C(0.14, 0.11, 0.09, 0.85)); g.addColorStop(1, C(0.28, 0.24, 0.18, 0.22)); ctx.fillStyle = g; ctx.fill();
  }
  for (let k = 0; k < 90; k++) { // salt and fallen plaster
    const x = rnd() * t.w, y = 128 - Math.pow(rnd(), 1.4) * 90;
    for (const dx of [-t.w, 0, t.w]) { ctx.fillStyle = rnd() < 0.6 ? C(0.95, 0.93, 0.86, 0.4 + rnd() * 0.3) : C(0.82, 0.74, 0.62, 0.5); ctx.fillRect(x + dx, y, 1.5 + rnd() * 3.5, 1.5 + rnd() * 2.5); }
  }
  ctx.restore();
}
/** @param {CanvasRenderingContext2D} ctx @param {() => number} rnd @param {Tile} t @param {boolean} green */
function paintStain(ctx, rnd, t, green) {
  ctx.save(); ctx.beginPath(); ctx.rect(t.x, t.y, t.w, t.h); ctx.clip(); ctx.translate(t.x, t.y);
  for (let k = 0; k < 9; k++) soft(ctx, 128 + (rnd() - 0.5) * 100, 128 + (rnd() - 0.5) * 90, 40 + rnd() * 50, green ? [0.2, 0.3, 0.18] : [0.2, 0.17, 0.14], 0.14 + rnd() * 0.14);
  blob(ctx, rnd, 128, 128, 52 + rnd() * 20, 40 + rnd() * 20, 11, 0.4); ctx.fillStyle = green ? C(0.22, 0.32, 0.2, 0.2) : C(0.18, 0.15, 0.12, 0.22); ctx.fill();
  ctx.restore();
}
/** @param {CanvasRenderingContext2D} ctx @param {() => number} rnd */
function paintPebbles(ctx, rnd, t = TILES_B.pebbles) {
  ctx.save(); ctx.beginPath(); ctx.rect(t.x, t.y, t.w, t.h); ctx.clip(); ctx.translate(t.x, t.y);
  const tones = [[0.66, 0.62, 0.56], [0.58, 0.55, 0.5], [0.72, 0.66, 0.56], [0.5, 0.48, 0.46], [0.62, 0.52, 0.44], [0.55, 0.52, 0.45]];
  for (let k = 0; k < 11; k++) {
    const x = 20 + rnd() * 216, y = 20 + rnd() * 216, r = 9 + rnd() * 14, c = tones[Math.floor(rnd() * tones.length)], sq = 0.62 + rnd() * 0.3, rot = rnd() * 3.1;
    ctx.fillStyle = C(0, 0, 0, 0.3); ctx.beginPath(); ctx.ellipse(x + r * 0.25, y + r * 0.3, r * 1.1, r * sq * 1.1, rot, 0, 6.3); ctx.fill(); // its shadow
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3 * sq, 1, x, y, r * 1.1); g.addColorStop(0, C(c[0] * 1.12, c[1] * 1.12, c[2] * 1.12)); g.addColorStop(1, C(c[0] * 0.6, c[1] * 0.6, c[2] * 0.6));
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r, r * sq, rot, 0, 6.3); ctx.fill();
  }
  ctx.restore();
}
/** @param {CanvasRenderingContext2D} ctx @param {() => number} rnd */
function paintSprigs(ctx, rnd, t = TILES_B.sprigs) {
  ctx.save(); ctx.beginPath(); ctx.rect(t.x, t.y, t.w, t.h); ctx.clip(); ctx.translate(t.x, t.y);
  for (let k = 0; k < 7; k++) { // a rosette of small leaves from a crack in the stone, here and there a pale lilac flower
    const cx = 30 + rnd() * 196, cy = 30 + rnd() * 196, n = 6 + Math.floor(rnd() * 5), len = 8 + rnd() * 8;
    soft(ctx, cx, cy, len * 1.1, [0.05, 0.07, 0.04], 0.35);
    for (let l = 0; l < n; l++) {
      const a = (l / n) * 6.28 + rnd(), d = len * (0.55 + rnd() * 0.5);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
      ctx.fillStyle = C(0.2 + rnd() * 0.12, 0.42 + rnd() * 0.18, 0.16 + rnd() * 0.06); ctx.beginPath(); ctx.ellipse(d * 0.55, 0, d * 0.55, d * 0.22, 0, 0, 6.3); ctx.fill();
      ctx.fillStyle = C(0.1, 0.22, 0.08, 0.5); ctx.fillRect(1, -0.5, d * 0.9, 1);
      ctx.restore();
    }
    if (rnd() < 0.5) for (let f = 0; f < 3; f++) { ctx.fillStyle = C(0.82, 0.72, 0.9, 0.95); ctx.beginPath(); ctx.arc(cx + (rnd() - 0.5) * len * 1.6, cy + (rnd() - 0.5) * len * 1.6, 2 + rnd() * 1.6, 0, 6.3); ctx.fill(); }
  }
  ctx.restore();
}
/** @param {CanvasRenderingContext2D} ctx @param {() => number} rnd */
function paintGrit(ctx, rnd, t = TILES_B.grit) {
  ctx.save(); ctx.beginPath(); ctx.rect(t.x, t.y, t.w, t.h); ctx.clip(); ctx.translate(t.x, t.y);
  soft(ctx, 256, 64, 200, [0.82, 0.74, 0.58], 0.0);
  for (let k = 0; k < 520; k++) { // a drift of sand and crumbs, thick in the middle
    const a = rnd() * 6.28, d = Math.pow(rnd(), 0.8), x = 256 + Math.cos(a) * d * 230, y = 64 + Math.sin(a) * d * 52, big = rnd() < 0.08;
    const c = rnd() < 0.5 ? [0.7, 0.62, 0.48] : rnd() < 0.5 ? [0.58, 0.52, 0.42] : [0.78, 0.7, 0.56];
    ctx.fillStyle = C(c[0], c[1], c[2], (1 - d * 0.75) * 0.6); ctx.fillRect(x, y, big ? 4 + rnd() * 3 : 1.2 + rnd() * 1.6, big ? 3 + rnd() * 2 : 1.2 + rnd() * 1.2);
  }
  ctx.restore();
}

/** @param {CanvasRenderingContext2D} ctx @param {() => number} rnd */
export function paintAtlasB(ctx, rnd) {
  paintFringe(ctx, rnd); paintFoot(ctx, rnd); paintStain(ctx, rnd, TILES_B.stain0, false); paintStain(ctx, rnd, TILES_B.stain1, true);
  paintPebbles(ctx, rnd); paintSprigs(ctx, rnd); paintGrit(ctx, rnd);
}

/** A texture from a painter, or null where there is no canvas (a headless test).
 * @param {{ w: number, h: number }} size @param {number} scale @param {(ctx: CanvasRenderingContext2D, rnd: () => number) => void} painter @param {number} seed */
function makeTexture(size, scale, painter, seed) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = Math.round(size.w * scale); c.height = Math.round(size.h * scale);
  const ctx = /** @type {CanvasRenderingContext2D | null} */ (c.getContext('2d'));
  if (!ctx) return null;
  ctx.scale(scale, scale);
  painter(ctx, mulberry32(seed));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
/** @type {Map<number, THREE.CanvasTexture | null>} */ const cacheA = new Map();
/** @type {Map<number, THREE.CanvasTexture | null>} */ const cacheB = new Map();
/** The paving atlas, painted once for a scale (1 on the top rung, a half on LOW).
 * @param {number} scale */
export function pavingAtlas(scale) {
  if (!cacheA.has(scale)) cacheA.set(scale, makeTexture(ATLAS_A, scale, paintAtlasA, 20261221));
  return cacheA.get(scale) ?? null;
}
/** The weathering atlas, painted once for a scale.
 * @param {number} scale */
export function weatherAtlas(scale) {
  if (!cacheB.has(scale)) cacheB.set(scale, makeTexture(ATLAS_B, scale, paintAtlasB, 20261222));
  return cacheB.get(scale) ?? null;
}
