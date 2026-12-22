// CLOCKBEND: the big pieces of its stage: the clock tower and its court, the raven keep, the iron market hall, the terrace of house fronts closing the north edge, the hedges, and the
// stone arch bridge in the haze. Every place is clockbendplan.js's; nothing real is named or drawn (our own plain square tower, our own plain hall). No random number: the little changes
// from house to house are hash01 of the house's own number.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import * as P from './clockbendplan.js';
import { hash01 } from './hashmath.js'; import { terracePot } from './clockbendsmoke.js'; import { terraceRoof } from './clockbendroof.js';
import { bx, flat, cyl, face, dial, STONE, WALL, IRON, CREAM, SLATE, GLASS } from './clockbenddraw.js';

/** @typedef {import('./clockbenddraw.js').Ink} Ink */

const HEDGE = 0x4f7a47; export const BRICK = [0xcbbfa6, 0xb9a98c, 0xd3c9b2, 0xa89a82, 0xc4b69a, 0xbfb6a6];

/** The clock tower: a plain square cream shaft, a belfry with a round dial on each face, a pyramid roof and a spike; Clock Court's paving at its foot. */
export function drawTower(/** @type {Ink} */ ink) {
  const { x, z, side } = P.TOWER, h = side / 2, C = P.CLOCK_COURT;
  flat(ink, 'court', C.minX, C.maxX, C.minZ, C.maxZ, 0.02, STONE, 0.2);
  for (let i = 0; i < 4; i++) flat(ink, 'court', C.minX + 1 + i * 2.5, C.minX + 2.2 + i * 2.5, C.minZ + 0.3, C.maxZ - 0.3, 0.025, WALL, 0.4); // paving seams
  bx(ink, 'tower', x - h - 0.3, x + h + 0.3, 0, 0.9, z - h - 0.3, z + h + 0.3, WALL, 0); // the plinth
  bx(ink, 'tower', x - h, x + h, 0.9, 12.2, z - h, z + h, CREAM, 0);
  for (const y of [4, 8]) bx(ink, 'tower', x - h - 0.08, x + h + 0.08, y, y + 0.22, z - h - 0.08, z + h + 0.08, WALL, 0); // two bands
  bx(ink, 'tower', x - h - 0.3, x + h + 0.3, 12.2, 15, z - h - 0.3, z + h + 0.3, CREAM, 0.3); // the belfry, a little wider
  bx(ink, 'tower', x - h - 0.45, x + h + 0.45, 11.9, 12.2, z - h - 0.45, z + h + 0.45, WALL, 0);
  for (let k = 0; k < 4; k++) {
    const yaw = (k * Math.PI) / 2, sx = Math.sin(yaw), sz = Math.cos(yaw), off = h + 0.32;
    dial(ink, 'dial', x + sx * (off + 0.08), 13.45, z + sz * (off + 0.08), 1.1, 0xefece0, yaw);
    dial(ink, 'dark', x + sx * (off + 0.10), 13.45, z + sz * (off + 0.10), 0.1, IRON, yaw);
    const hand = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ lx, /** @type {number} */ ly) => ink.kit.put('dark', ink.M.paint, K.paint(K.place(new THREE.BoxGeometry(w, h, 0.02).translate(lx, ly, 0), x + sx * (off + 0.14), 13.45, z + sz * (off + 0.14), { yaw }), IRON, 0), { noCast: true });
    hand(0.6, 0.12, 0.3, 0); // the hour hand, at three, the hour the clock stopped at (a later slice moves them)
    hand(0.08, 1.0, 0, 0.5); // the minute hand, straight up
  }
  const roof = K.paint(K.place(new THREE.ConeGeometry((side + 0.6) * 0.72, 3.4, 4, 1), x, 15 + 1.7, z, { yaw: Math.PI / 4 }), SLATE, 0);
  ink.kit.put('roof', ink.M.paint, roof);
  cyl(ink, 'iron', x, z, 0.05, 0.02, 18.2, 1.4, IRON, 5);
}

/** The raven keep: a round stone drum with a notched top and a dark doorway; a low ring of stones on the lawn round its foot. */
export function drawKeep(/** @type {Ink} */ ink) {
  const { x, z, r } = P.KEEP;
  cyl(ink, 'keep', x, z, r, r * 0.96, 0, 4.6, 0xaaa597, 14, 0.2);
  cyl(ink, 'keep', x, z, r + 0.12, r + 0.12, 4.6, 0.3, WALL, 14);
  for (let i = 0; i < 9; i++) { // the notches of the top
    const a = (i / 9) * Math.PI * 2;
    bx(ink, 'keep', x + Math.cos(a) * (r + 0.02) - 0.28, x + Math.cos(a) * (r + 0.02) + 0.28, 4.9, 5.5, z + Math.sin(a) * (r + 0.02) - 0.28, z + Math.sin(a) * (r + 0.02) + 0.28, 0xaaa597, i % 3 * 0.2);
  }
  face(ink, 'dark', x, 1.2, z + r + 0.04, 1.1, 2.2, IRON, 0); // the doorway, facing the lawn path
  for (let i = 0; i < 3; i++) face(ink, 'dark', x + (i - 1) * 1.45, 3.1, z + Math.sqrt(r * r - ((i - 1) * 1.45) ** 2) + 0.04, 0.22, 0.7, IRON, 0);
}

/** The iron market hall: a floor, iron posts, arched ribs of boxes across the span and a glass-green gabled roof; open on all sides. Six stalls are a later slice. */
export function drawHall(/** @type {Ink} */ ink) {
  const H = P.MARKET_HALL, cx = (H.minX + H.maxX) / 2, w = H.maxX - H.minX;
  flat(ink, 'court', H.minX, H.maxX, H.minZ, H.maxZ, 0.02, 0xaaa597, 0.3);
  for (const p of P.HALL_POSTS) bx(ink, 'iron', p.x - 0.17, p.x + 0.17, 0, 4.2, p.z - 0.17, p.z + 0.17, IRON, 0);
  for (const zz of [H.minZ + 0.25, H.maxZ - 0.25]) bx(ink, 'iron', H.minX, H.maxX, 4.2, 4.5, zz - 0.15, zz + 0.15, IRON, 0); // the eaves beam
  const zm = (H.minZ + H.maxZ) / 2, run = (H.maxZ - H.minZ) / 2 + 0.4, rise = 2.4;
  for (const side of [-1, 1]) { // two roof planes of glass, pitched to a ridge along x
    const g = new THREE.BoxGeometry(w + 0.6, 0.05, Math.hypot(run, rise));
    ink.kit.put('glass', ink.M.glass, K.paint(K.place(g, cx, 4.5 + rise / 2, zm + side * run / 2, { pitch: side * Math.atan2(rise, run) }), GLASS, 0), { noCast: true });
  }
  for (let i = 0; i <= 8; i++) { // an iron rib over each bay: two struts meeting at the ridge
    const rx = H.minX + 0.4 + (i * (w - 0.8)) / 8;
    for (const side of [-1, 1]) {
      const len = Math.hypot(run, rise), a = Math.atan2(rise, run);
      ink.kit.put('iron', ink.M.paint, K.paint(K.place(new THREE.BoxGeometry(0.1, 0.1, len), rx, 4.5 + rise / 2, zm + side * run / 2, { pitch: side * a }), IRON, 0), { noCast: true });
    }
  }
  bx(ink, 'iron', H.minX, H.maxX, 4.5 + rise - 0.05, 4.5 + rise + 0.1, zm - 0.1, zm + 0.1, IRON, 0);
}

/** The terrace: twelve narrow house fronts along the north edge, each with its own height and tone, a slate roof, windows, a door and a crowd of chimney pots. Never entered. */
export function drawTerrace(/** @type {Ink} */ ink) {
  const T = P.TERRACE, w = (T.maxX - T.minX) / T.houses, zf = T.maxZ;
  for (let i = 0; i < T.houses; i++) {
    const x0 = T.minX + i * w, x1 = x0 + w - 0.12, cx = (x0 + x1) / 2, ht = 6.4 + hash01(i, 1, 910) * 2.2;
    bx(ink, 'front', x0, x1, 0, ht, T.minZ, zf, BRICK[i % BRICK.length], hash01(i, 2, 911) - 0.5);
    terraceRoof(ink, i, x0 - 0.1, x1 + 0.1, SLATE, hash01(i, 3, 912) - 0.5); // a pitched slate roof (clockbendlandmark.js)
    for (const [wy, ww] of [[2.6, 0.8], [4.4, 0.8], [6.0, 0.7]]) {
      if (wy + 0.6 > ht) continue;
      for (const dx of [-0.95, 0.95]) face(ink, 'window', cx + dx, wy, zf + 0.012, ww, 1.1, 0x4a5a64, 0);
    }
    face(ink, 'window', cx, 1.05, zf + 0.012, 1.1, 2.1, 0x5a3a2c, 0); // the front door
    bx(ink, 'stack', cx - 0.7, cx + 0.7, ht + 0.4, ht + 1.5, T.minZ + 0.9, T.minZ + 1.5, BRICK[(i + 2) % BRICK.length], 0.3);
    for (let k = 0; k < 5; k++) { const p = terracePot(i, k); cyl(ink, 'pot', p.x, p.z, 0.07, 0.09, p.y, p.h, 0xa5503a, 6, hash01(i, k, 914) - 0.5); }
  }
}

/** Hedges on the south, west and east edges (the plan's rectangles, just past the bounds). */
export function drawHedges(/** @type {Ink} */ ink) {
  for (const [x0, x1, z0, z1] of P.HEDGES) bx(ink, 'hedge', x0, x1, 0, 1.5, z0, z1, HEDGE, 0.3);
}

/** A stone arch bridge far off to the west, in the haze: flat cards, no collider, beyond the bounds. */
export function drawFarBridge(/** @type {Ink} */ ink) {
  const x = -57, col = 0xa9b1b3;
  bx(ink, 'far', x - 1.8, x + 1.8, 3.4, 4.4, -12, 12, col, 0);
  for (const zc of [-7, 0, 7]) ink.kit.put('far', ink.M.paint, K.paint(K.place(new THREE.TorusGeometry(2.6, 0.5, 5, 10, Math.PI), x, 0.2, zc, { yaw: Math.PI / 2 }), col, 0));
  for (const zp of [-3.5, 3.5, -10.5, 10.5]) bx(ink, 'far', x - 1.6, x + 1.6, 0, 3.4, zp - 0.6, zp + 0.6, col, 0);
}

export { STONE, WALL, IRON };
