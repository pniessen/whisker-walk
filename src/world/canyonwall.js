// Rock Canyon, the wall skin: the great sandstone walls dressed as ONE continuous bedded surface, the way the Great Wall's faces are dressed in stone blocks. Courses of rock run the whole
// length of every wall from corner to corner, uneven in height (their joints rise and fall along the way), each course made of blocks of different length with a joint between them,
// slightly different stone colours side by side, long soft wavy bands of cream, orange and rust running through the courses, a dark underside to every course where it overhangs the softer
// layer beneath, and a broken, stepped top line. Nothing is a separate shelf or sticker: every block lies on the drawn wall (the same walkable outline and lean as canyonland.js),
// a hand's width proud at most. Blocks that would meet a painted facade are left out. No collider, no light, no random number, no clock; nothing moves.
import * as P from './canyonplan.js';
import { hash01 } from './hashmath.js';
import { add, shade, mixHex } from './canyonsoup.js';

/** @typedef {import('./canyonsoup.js').V3} V3 */
/** @typedef {import('./canyonsoup.js').Soup} Soup */
/** @typedef {{ a: { x: number, z: number }, b: { x: number, z: number }, n: number[], ma: number[], mb: number[], len: number, tan: V3, inward: V3 }} Edge */

export const WALL_H = 12;
const CREAM = 0xe2c28c, ORANGE = 0xc98a4a, RUST = 0xa25f32;
const UP = [0, 1, 0], DOWN = [0, -1, 0];
const TAU = 6.2832;

/** The wall's colour at (distance along it, height up it): long soft wavy bands, cream into orange into rust and back. */
export function bandColour(/** @type {number} */ along, /** @type {number} */ t, /** @type {number} */ ph) {
  const v = t * 3.4 + 0.55 * Math.sin(along * 0.19 + ph) + 0.3 * Math.sin(along * 0.53 + ph * 2.1 + t * 4) + 0.18 * Math.sin(along * 1.3 + ph * 3.7);
  const s = 0.5 + 0.5 * Math.sin(v * TAU * 0.5);
  const c = s < 0.5 ? mixHex(CREAM, ORANGE, s * 2) : mixHex(ORANGE, RUST, (s - 0.5) * 2);
  return shade(c, 0.8 + 0.2 * Math.min(1, t * 3)); // damper and darker near the ground
}

/**
 * The skin of one wall edge. `at(u, t)` is the wall's point (as canyonland.js draws it), `nrm(u, t)` its face direction. `facadeSpans` are [from, to] metres along the edge a painted facade covers.
 * Returns nothing; adds into the soup. `courses` is 5 (full) or 3 (a lighter tier).
 */
export function wallSkin(/** @type {Soup} */ s, /** @type {Edge} */ e, /** @type {number} */ ei, /** @type {number} */ courses, /** @type {(u: number, t: number) => V3} */ at, /** @type {(u: number, t: number) => V3} */ nrm, /** @type {number[][]} */ facadeSpans) {
  const h = (/** @type {number} */ k, /** @type {number} */ salt) => hash01(e.a.x * 1.7 + k * 3.13, e.a.z * 2.3 - k * 1.1, salt + ei);
  const C = courses, ph = ei * 1.37 + e.a.x * 0.11;
  const world = (/** @type {number} */ m) => m + e.a.x * 0.6 + e.a.z * 0.4; // metres along, offset so neighbouring edges do not repeat
  /** The height (0..1) of the joint between course c-1 and c at m metres along: uneven, rising and falling, and the top line stepped. */
  const bound = (/** @type {number} */ c, /** @type {number} */ m) => {
    if (c === 0) return 0.015;
    const base = c / C, wave = 0.035 * Math.sin(world(m) * 0.31 + c * 1.9) + 0.02 * Math.sin(world(m) * 0.83 + c * 4.1);
    return c === C ? 0.99 + 0.03 * (hash01(Math.round(world(m) * 1.7), c, 91) - 0.5) * 2 + wave * 0.5 : base + wave * 1.2;
  };
  for (let c = 0; c < C; c++) {
    let m = 0, k = 0;
    while (m < e.len - 0.4) {
      let len = (c === C - 1 ? 2.0 : 2.6) + (c === C - 1 ? 2.4 : 2.8) * h(c * 40 + k, 11);
      if (m + len > e.len - 1.4) len = e.len - m; // the last block of a course runs to the corner
      const m0 = m, m1 = m + len;
      m = m1; k++;
      let pieces = [[m0, m1]]; // a painted facade stands here: the low courses stop at its edges and go on beyond it
      if (c < 3) pieces = facadeSpans.reduce((acc, [f0, f1]) => acc.flatMap(([a, b]) => (b <= f0 || a >= f1 ? [[a, b]] : [[a, Math.min(b, f0)], [Math.max(a, f1), b]])), pieces).filter(([a, b]) => b - a > 0.5);
      for (const [m0p, m1p] of pieces) {
      const m0 = m0p, m1 = m1p;
      const tag = c * 40 + k, gap = 0.035;
      const u0 = (m0 + (m0 > 0 ? gap : 0)) / e.len, u1 = (m1 - (m1 < e.len ? gap : 0)) / e.len;
      const lo = [bound(c, m0), bound(c, m1)], hi = [bound(c + 1, m0), bound(c + 1, m1)];
      const pr = 0.13 + 0.14 * h(tag, 12), back = 0.02; // the bottom of the block stands proud, its top sits back: a soft ledge
      const jt = 0.94 + 0.12 * h(tag, 13), dim = c === C - 1 ? 1.04 : 1;
      const col = (/** @type {number} */ uu, /** @type {number} */ t) => shade(bandColour(world(uu * e.len), t, ph), jt * dim);
      const us = [u0, u1];
      const bottom = us.map((u, i) => add(at(u, lo[i]), nrm(u, lo[i]), pr)), top = us.map((u, i) => add(at(u, hi[i]), nrm(u, hi[i]), back));
      const cb = us.map((u, i) => shade(col(u, lo[i]), 1.02)), ct = us.map((u, i) => shade(col(u, hi[i]), c === C - 1 ? 1.1 : 0.9)); // darker at the top of a course (in the shade of the ledge above)
      s.quad([bottom[0], bottom[1], top[1], top[0]], [cb[0], cb[1], ct[1], ct[0]], nrm((u0 + u1) / 2, (lo[0] + hi[1]) / 2));
      // the underside of the overhanging bottom edge, in shadow, back to the wall
      const wall = us.map((u, i) => add(at(u, lo[i]), nrm(u, lo[i]), -0.03)), dk = us.map((u, i) => shade(col(u, lo[i]), 0.7));
      s.quad([wall[0], wall[1], bottom[1], bottom[0]], [dk[0], dk[1], dk[1], dk[0]], DOWN);
      if (c === C - 1) { // the broken crest: a cap on the top block, running back over the top of the wall
        const back2 = top.map((p) => add(add(p, e.inward, -0.25), [0, 0.12, 0])), cap = mixHex(CREAM, ORANGE, 0.3 * h(tag, 14));
        s.quad([top[0], top[1], back2[1], back2[0]], [cap, cap, shade(cap, 0.9), shade(cap, 0.9)], UP);
      }
      }
    }
  }
}
