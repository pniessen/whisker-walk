// CASTLE HILL: THE WALK'S STONE. Drawn from the same list the ground is made of (castlehillplan.js castleSolids()), so every parapet, merlon and tumbled block she sees
// is exactly where the ground keeps her out of it. Dressed blocks with mortar joints between them (a core in the joint colour behind, the blocks a hair apart, as
// castlehilllandmark.js dressed() does), each block its own warm honey-grey; darker feet, moss on a few tops, worn merlons. Vertex colours only: no texture, no download.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { paint, place } from './hollowkit.js';
import * as P from './castlehillplan.js';

/** The castle's stone: three clearly different surfaces (the walk's flags, the parapets, the outer face is castlehillrock.js's), a joint colour, moss, a damp foot. */
export const STONE = Object.freeze({ walk: 0xa29479, flag: 0xb09f82, parapet: 0xc4b08c, merlon: 0xbba684, joint: 0x7d7262, foot: 0x8f8068, moss: 0x7a8a4e });
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) => new THREE.BoxGeometry(w, h, d);
const _c = new THREE.Color(), _m = new THREE.Color();
/** One stone's colour: the base, a little warmer or greyer, lighter or darker by its own hash; `moss` 0..1 greens it, `foot` 0..1 darkens it toward the damp foot. */
export function stoneHex(/** @type {number} */ base, /** @type {number} */ seed, moss = 0, foot = 0) {
  _c.setHex(base).offsetHSL((hash01(seed, 1, 41) - 0.5) * 0.025, (hash01(seed, 2, 41) - 0.5) * 0.06, (hash01(seed, 3, 41) - 0.5) * 0.09);
  if (foot > 0) _c.lerp(_m.setHex(STONE.foot), foot);
  if (moss > 0) _c.lerp(_m.setHex(STONE.moss), moss);
  return _c.getHex();
}
/** @typedef {ReturnType<typeof import('./hollowkit.js').createKit>} Kit */
/** @typedef {{ paint: THREE.Material }} Mats */

/** Keep only some faces of a one-segment box (0 +x, 1 −x, 2 top, 3 bottom, 4 +z, 5 −z): the faces nobody can see (a block's bottom on the course below, the ends against its neighbours) cost triangles and show nothing. */
function only(/** @type {THREE.BufferGeometry} */ g, /** @type {number[]} */ faces) {
  const ix = /** @type {THREE.BufferAttribute} */ (g.index), keep = [];
  for (const f of faces) for (let i = f * 6; i < f * 6 + 6; i++) keep.push(ix.getX(i));
  g.setIndex(keep);
  g.clearGroups();
  return g;
}
const SIDES = [0, 1], SIDES_TOP = [0, 1, 2], TOP = [2], NO_BOTTOM = [0, 1, 2, 4, 5], ALL = [0, 1, 2, 3, 4, 5];
/** A block's faces plus its end faces where its run stops (−z faces the strip's start, +z its end), so a parapet's end is closed. */
const ends = (/** @type {number[]} */ f, /** @type {boolean} */ first, /** @type {boolean} */ last) => (first || last ? [...f, ...(last ? [4] : []), ...(first ? [5] : [])] : f);

/** A box laid along a strip's slope: centred `up` from the strip's line (its walk, or its top), `lat` to the side, `w` wide and `h` tall, from t0 to t1 of its length; `faces` (only()) the ones it keeps. */
export function along(/** @type {P.CHStrip} */ p, /** @type {number} */ lat, /** @type {number} */ up, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ t0 = 0, t1 = 1, faces = ALL) {
  const dx = p.x1 - p.x0, dz = p.z1 - p.z0, len = Math.hypot(dx, dz), dy = p.y1 - p.y0, flat = (t1 - t0) * len || 0.01;
  const g = faces === ALL ? box(w, h, Math.hypot(flat, (dy * flat) / len)) : only(box(w, h, Math.hypot(flat, (dy * flat) / len)), faces);
  g.rotateX(-Math.atan2(dy, len));
  g.rotateY(Math.atan2(dx, dz));
  const t = (t0 + t1) / 2, nx = -dz / len, nz = dx / len;
  return g.translate(p.x0 + dx * t + nx * lat, p.y0 + dy * t + up, p.z0 + dz * t + nz * lat);
}

/** How tall each kind of solid stands above the walk (its body; an outer parapet's merlons stand PARAPET.merlon higher). */
const BODY = Object.freeze({ parapet: P.PARAPET.wall, rail: P.PARAPET.rail, floor: P.PARAPET.floor, end: P.PARAPET.wall, rubble: P.PARAPET.rubble });
const JOINT = 0.025, SINK = 0.12; // the gap between blocks; how far the lowest course goes down into the walk's top slab

/** A run of dressed blocks along a solid: `rows` courses from `top` (below the strip's own top line) down to `bot`, the joint colour behind them. */
export function coursed(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {P.CHSolid} */ s, /** @type {number} */ top, /** @type {number} */ bot, /** @type {number} */ rows, /** @type {number} */ seed) {
  const len = Math.hypot(s.x1 - s.x0, s.z1 - s.z0), h = (bot - top) / rows;
  kit.put('stone', M.paint, paint(along(s, 0, -(top + bot) / 2, s.width - 0.04, bot - top - 0.02), STONE.joint, 0));
  for (let r = 0; r < rows; r++) {
    let a = -hash01(seed, r, 43) * 0.6;
    for (let n = 0; a < len - 0.05 && n < 60; n++) {
      const l = 0.5 + 0.55 * hash01(seed + n, r, 44), b0 = Math.max(a, 0) + JOINT / 2, b1 = Math.min(a + l, len) - JOINT / 2;
      a += l;
      if (b1 - b0 < 0.12) continue;
      const k = seed * 31 + n * 7 + r, cTop = top + r * h + JOINT / 2, cBot = top + (r + 1) * h - JOINT / 2;
      const moss = r === 0 && hash01(k, 5, 45) > 0.72 ? 0.25 + 0.2 * hash01(k, 6, 45) : 0, foot = r === rows - 1 ? 0.45 : 0;
      kit.put('stonelight', M.paint, paint(along(s, 0, -(cTop + cBot) / 2, s.width, cBot - cTop, b0 / len, b1 / len, ends(r === 0 ? SIDES_TOP : SIDES, b0 < JOINT, b1 > len - JOINT)), stoneHex(STONE.parapet, k, moss, foot), 0));
    }
  }
}

/** The merlons along an outer parapet: one every 1.3 m (a few fallen), as wide as the parapet, the worn ones lower and narrower with a mossy top. */
function merlons(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {P.CHSolid} */ s, /** @type {number} */ seed) {
  const len = Math.hypot(s.x1 - s.x0, s.z1 - s.z0), mh = P.PARAPET.merlon;
  for (let m = 0.6; m < len - 0.3; m += 1.3) {
    const k = seed * 13 + Math.round(m * 10);
    if (hash01(k, 1, 46) < 0.22) continue; // fallen
    const worn = hash01(k, 2, 46) > 0.6, h = worn ? mh * 0.75 : mh + 0.02, w = worn ? s.width - 0.05 : s.width, l = worn ? 0.42 : 0.5;
    kit.put('stonelight', M.paint, paint(along(s, 0, -mh + h / 2, w, h, (m - l / 2) / len, (m + l / 2) / len, NO_BOTTOM), stoneHex(STONE.merlon, k, worn ? 0.3 : 0.08 * hash01(k, 3, 46)), 0));
    if (!worn) kit.put('stonelight', M.paint, paint(along(s, 0, 0.01, w - 0.06, 0.03, (m - l / 2 + 0.03) / len, (m + l / 2 - 0.03) / len, TOP), stoneHex(STONE.merlon, k + 1, 0.18), 0)); // a worn, greener cap
  }
}

/** The gap's tumbled blocks: the low band left of the wall, uneven lumps that never leave it. */
function tumbled(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {P.CHSolid} */ s, /** @type {number} */ seed) {
  const len = Math.hypot(s.x1 - s.x0, s.z1 - s.z0);
  for (let a = 0.05, n = 0; a < len - 0.1 && n < 30; n++) {
    const l = 0.3 + 0.3 * hash01(seed, n, 47), h = P.PARAPET.rubble * (0.55 + 0.45 * hash01(seed, n, 48)), b1 = Math.min(a + l, len);
    kit.put('rubble', M.paint, paint(along(s, 0, -P.PARAPET.rubble + h / 2 - 0.05, s.width - 0.02 * (n % 3), h + 0.1, a / len, b1 / len, NO_BOTTOM), stoneHex(STONE.parapet, seed + n, 0.2 * hash01(seed, n, 49), 0.3), 0));
    a = b1 + 0.03;
  }
}

/** Every parapet, rail, floor band, landing end and tumbled band from castleSolids(), drawn to its exact place and top. (The piers and the bridge's rails are drawn with the gate and the bridge.) */
export function parapets(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  P.castleSolids().strips.forEach((s, i) => {
    if (s.kind === 'pier' || s.kind === 'bridge') return;
    const seed = 300 + i * 17;
    if (s.kind === 'rubble') { tumbled(kit, M, s, seed); return; }
    const body = BODY[s.kind], cap = s.outer ? P.PARAPET.merlon : 0;
    coursed(kit, M, s, cap, cap + body + SINK, body > 0.7 ? 2 : 1, seed);
    if (s.outer) merlons(kit, M, s, seed);
  });
}

/** The walk's own floor: flagstones two across on a bed in the joint colour, each its own tone, a few greened at the edges. Darker than the parapets: the walk reads as the walk. */
export function walkFlags(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {P.CHPiece} */ p, /** @type {number} */ seed) {
  const len = Math.hypot(p.x1 - p.x0, p.z1 - p.z0), half = p.width / 2 - 0.02;
  kit.put('stone', M.paint, paint(along(p, 0, 0.04, p.width + 0.2, 0.16), STONE.joint, 0));
  for (const [li, lat] of [[0, -half / 2], [1, half / 2]]) {
    let a = -hash01(seed, li, 50) * 0.5;
    for (let n = 0; a < len - 0.05 && n < 80; n++) {
      const l = 0.7 + 0.5 * hash01(seed + n, li, 51), b0 = Math.max(a, 0) + JOINT, b1 = Math.min(a + l, len) - JOINT;
      a += l;
      if (b1 - b0 < 0.15) continue;
      const k = seed * 29 + n * 3 + li, moss = hash01(k, 7, 52) > 0.85 ? 0.25 : 0;
      kit.put('stone', M.paint, paint(along(p, lat, 0.125, half - JOINT * 2, 0.03, b0 / len, b1 / len, TOP), stoneHex(n % 2 ? STONE.flag : STONE.walk, k, moss), 0), { noCast: true });
    }
  }
}

/** A stair's tread, a step of the walk's stone (each tread its own tone, the nosing a little lighter). */
export function tread(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {THREE.BufferGeometry} */ g, /** @type {number} */ seed) {
  kit.put('stone', M.paint, paint(g, stoneHex(STONE.flag, seed, hash01(seed, 9, 53) > 0.8 ? 0.2 : 0), 0));
}

/** The fallen stones round the broken corner's stump (the plan's STUMP_STONES: the ground keeps her out of each). */
export function stumpStones(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const S = P.BROKEN_CORNER;
  P.STUMP_STONES.forEach((st, i) => kit.put('stonelight', M.paint, paint(place(box(0.7, st.h, 0.6), st.x, S.stumpY + 0.2, st.z, { yaw: st.a, roll: (hash01(i, 7, 11) - 0.5) * 0.3 }), stoneHex(STONE.parapet, 700 + i, i % 2 ? 0.3 : 0.1), 0)));
}
