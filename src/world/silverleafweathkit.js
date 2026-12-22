// SILVERLEAF, ROCK AND BARK: the small drawing tools of the weathering pass (silverleafweather.js and silverleafrock.js use them). A "frame" is a spot on a wall's face (x, y, z at the face's foot, `yaw` 0 = the
// face looks south, +z); quads and ragged patches are drawn in the frame's own (u across, v up, off out of the wall) and painted with a top and a bottom colour, so a stain can melt into the wall.
// No random number (hash01 of a piece's own place), no clock. Pieces go into a sink: `w` (the thin, non-casting skin laid on walls) and `r` (the solid, casting rock). Look only.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {{ level: string, w: THREE.BufferGeometry[], r: THREE.BufferGeometry[], pts: { x: number, z: number }[] }} Sink */
/** @typedef {{ sink: Sink, x: number, y: number, z: number, yaw: number }} Frame */

const _c = new THREE.Color();
const _t = new THREE.Color();

/** 'lite' (bare, or rung 7 and up): nothing; 'low' (name low, no shadows, or rung 3 and up): half; else 'high'. */
export function weatherLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

export function createSink(/** @type {string} */ level) {
  return /** @type {Sink} */ ({ level, w: [], r: [], pts: [] });
}
/** Thinning for LOW: every second piece of a run is left out (LITE draws no piece at all). */
export const keep = (/** @type {Sink} */ s, /** @type {number} */ i) => (s.level === 'high' ? true : s.level === 'low' ? i % 2 === 1 : false);

/** A colour as hollowkit's paint() gives it with `jitter` (so a skin laid on a wall matches the wall's own tone). */
export const jittered = (/** @type {number} */ hex, /** @type {number} */ j) => _c.setHex(hex).offsetHSL(j * 0.012, 0, j * 0.05).getHex();
export const shade =(/** @type {number} */ hex, /** @type {number} */ k) => _c.setHex(hex).multiplyScalar(k).getHex();
export const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => _c.setHex(a).lerp(_t.setHex(b), t).getHex();

/** Recolours a painted, un-placed geometry from `bot` at its lowest point to `top` at `reach` (0 to 1) of its height and above. */
export function gradient(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ top, /** @type {number} */ bot, reach = 1) {
  g.computeBoundingBox();
  const { min, max } = /** @type {THREE.Box3} */ (g.boundingBox), p = g.attributes.position, c = g.attributes.color, span = max.y - min.y || 1;
  for (let i = 0; i < p.count; i++) {
    _c.setHex(bot).lerp(_t.setHex(top), Math.min(1, (p.getY(i) - min.y) / span / reach));
    c.setXYZ(i, _c.r, _c.g, _c.b);
  }
  return g;
}

export function frame(/** @type {Sink} */ sink, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, yaw = 0) {
  return /** @type {Frame} */ ({ sink, x, y, z, yaw });
}

/** A quad on a face: u across (centre), v from the foot (bottom), w wide, h high, `off` out of the wall; `top` and `bot` colours. */
export function quad(/** @type {Frame} */ f, /** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ off, /** @type {number} */ top, bot = top, jit = 0) {
  const g = K.paint(new THREE.PlaneGeometry(w, h).translate(u, v + h / 2, off), top, jit);
  if (bot !== top) gradient(g, top, bot);
  f.sink.w.push(K.place(g, f.x, f.y, f.z, { yaw: f.yaw }));
}
/** A ragged patch (a polygon of `seg` sides, squashed rx by ry, turned by `rot`) on a face; its edge points are pushed in and out by hash01 of `seed`. */
export function patch(/** @type {Frame} */ f, /** @type {number} */ u, /** @type {number} */ v, /** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ seg, /** @type {number} */ off, /** @type {number} */ hex, seed = 0, rot = 0, bot = hex) {
  const g = new THREE.CircleGeometry(1, seg).toNonIndexed();
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), k = x === 0 && y === 0 ? 1 : 0.7 + 0.5 * hash01(Math.round(x * 9) + seed, Math.round(y * 9), seed + 5);
    p.setXYZ(i, x * k * rx, y * k * ry, 0);
  }
  if (rot) g.rotateZ(rot);
  g.translate(u, v, off);
  K.paint(g, hex);
  if (bot !== hex) gradient(g, hex, bot);
  f.sink.w.push(K.place(g, f.x, f.y, f.z, { yaw: f.yaw }));
}

/**
 * Dressed stone on a face: rows of blocks `courseH` high and about `blockW` wide over u0..u1, v0..v1, each a little darker or warmer than the wall (the gaps stay the wall's own, paler, like lime mortar), the rows
 * stepped half a block, a block now and then smaller. `skip(u, v, w, h)` leaves a space (a door). Returns how many blocks it drew.
 */
export function ashlar(/** @type {Frame} */ f, /** @type {number} */ u0, /** @type {number} */ u1, /** @type {number} */ v0, /** @type {number} */ v1, /** @type {number} */ courseH, /** @type {number} */ blockW, /** @type {number} */ off, /** @type {number} */ base, /** @type {number} */ seed, skip = (/** @type {number} */ _u, /** @type {number} */ _v, /** @type {number} */ _w, /** @type {number} */ _h) => false, tone = 0.1, damp = 0) {
  let n = 0, idx = 0;
  const rows = Math.max(1, Math.floor((v1 - v0) / courseH + 1e-6));
  for (let c = 0; c < rows; c++) {
    const v = v0 + c * courseH;
    let u = u0 - (c % 2) * blockW * 0.5 * (0.6 + 0.8 * hash01(seed, c, 71));
    while (u < u1 - 0.05) {
      const w = blockW * (0.75 + 0.5 * hash01(seed + c, idx, 72)), a = Math.max(u, u0), b = Math.min(u + w, u1);
      idx++;
      u += w;
      if (b - a < 0.12) continue;
      const bw = b - a - 0.035, bh = courseH - 0.035, cu = (a + b) / 2;
      if (skip(cu, v, bw, bh) || (f.sink.level === 'low' && idx % 2 === 0)) continue; // (LOW lays every second block)
      const t = hash01(seed + idx, c, 73), warm = hash01(seed + c, idx, 74) - 0.5;
      const wet = damp ? Math.max(0, 1 - v / damp) * 0.4 : 0; // the foot of a wall is darker with damp
      const col = mix(mix(shade(base, 1 - tone * t), 0xc9a878, Math.max(0, warm) * 0.16), 0x8c846c, wet); // darker, now and then warmer
      const hh = t > 0.86 ? bh * 0.72 : bh; // a chipped block: its top edge broken lower
      quad(f, cu, v + 0.0175, bw, hh, off, shade(col, 1.03), shade(col, 0.95));
      n++;
    }
  }
  return n;
}
