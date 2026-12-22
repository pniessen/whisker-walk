// Rock Canyon, the wall skin: the great sandstone walls dressed as ONE continuous bedded surface, the way the Great Wall's faces are dressed in stone blocks. Courses of rock run the whole
// length of every wall from corner to corner, uneven in height (their joints rise and fall along the way), each course made of blocks of different length with a joint between them,
// slightly different stone colours side by side, long soft wavy bands of cream, orange and rust running through the courses, a dark underside to every course where it overhangs the softer
// layer beneath, and a broken, stepped top line. Nothing is a separate shelf or sticker: every block lies on the drawn wall (the same walkable outline and lean as canyonland.js),
// a hand's width proud at most. Blocks that would meet a painted facade are left out. No collider, no light, no random number, no clock; nothing moves.
import * as P from './canyonplan.js';
import { hash01 } from './hashmath.js';
import { add, shade, mixHex } from './canyonsoup.js'; import { wallLight } from './canyonlight.js';

/** @typedef {import('./canyonsoup.js').V3} V3 */
/** @typedef {import('./canyonsoup.js').Soup} Soup */
/** @typedef {{ a: { x: number, z: number }, b: { x: number, z: number }, n: number[], ma: number[], mb: number[], len: number, tan: V3, inward: V3 }} Edge */

export const WALL_H = 12;
const CREAM = 0xe2c28c, ORANGE = 0xc98a4a, RUST = 0xa25f32;
const UP = [0, 1, 0], DOWN = [0, -1, 0];
const TAU = 6.2832;
export const PANEL_TOP = 0.45; // the height (0..1) of a facade's cornice on the wall: the lintel stone over it starts here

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
      let pieces = [[m0, m1, 0]]; // a painted facade stands here: the low courses stop at its edges and go on beyond it, and over its cornice the course runs on (a lintel stone), so the front is cut into the cliff
      if (c < 3) {
        const cut = facadeSpans.reduce((acc, [f0, f1]) => acc.flatMap(([a, b, z]) => (b <= f0 || a >= f1 ? [[a, b, z]] : [[a, Math.min(b, f0), z], [Math.max(a, f1), b, z]])), pieces).filter(([a, b]) => b - a > 0.3);
        const over = c === 2 ? facadeSpans.flatMap(([f0, f1]) => (m1 <= f0 || m0 >= f1 ? [] : [[Math.max(m0, f0), Math.min(m1, f1), 1]])).filter(([a, b]) => b - a > 0.3) : [];
        pieces = [...cut, ...over];
      }
      for (const [m0p, m1p, raised] of pieces) {
      const m0 = m0p, m1 = m1p;
      const tag = c * 40 + k, gap = 0.035;
      const u0 = (m0 + (m0 > 0 ? gap : 0)) / e.len, u1 = (m1 - (m1 < e.len ? gap : 0)) / e.len;
      const lo = [bound(c, m0), bound(c, m1)].map((v) => (raised ? Math.max(v, PANEL_TOP) : v)), hi = [bound(c + 1, m0), bound(c + 1, m1)];
      const pr = 0.13 + 0.14 * h(tag, 12), back = 0.02; // the bottom of the block stands proud, its top sits back: a soft ledge
      const jt = 0.94 + 0.12 * h(tag, 13), dim = c === C - 1 ? 1.04 : 1;
      const col = (/** @type {number} */ uu, /** @type {number} */ t) => wallLight(shade(bandColour(world(uu * e.len), t, ph), jt * dim), e.inward, t);
      const us = [u0, u1];
      const bottom = us.map((u, i) => add(at(u, lo[i]), nrm(u, lo[i]), pr)), top = us.map((u, i) => add(at(u, hi[i]), nrm(u, hi[i]), back));
      const cb = us.map((u, i) => shade(col(u, lo[i]), 1.02)), ct = us.map((u, i) => shade(col(u, hi[i]), c === C - 1 ? 1.1 : 0.9)); // darker at the top of a course (in the shade of the ledge above)
      s.quad([bottom[0], bottom[1], top[1], top[0]], [cb[0], cb[1], ct[1], ct[0]], nrm((u0 + u1) / 2, (lo[0] + hi[1]) / 2));
      // the underside of the overhanging bottom edge, in shadow, back to the wall
      const wall = us.map((u, i) => add(at(u, lo[i]), nrm(u, lo[i]), -0.03)), dk = us.map((u, i) => shade(col(u, lo[i]), 0.7));
      s.quad([wall[0], wall[1], bottom[1], bottom[0]], [dk[0], dk[1], dk[1], dk[0]], DOWN);
      if (!raised) { // a block that ends at a carved front shows its cut end, in shade, where it stands proud of the recess
        const ends = /** @type {number[]} */ ([u0, u1]), cuts = [m0 > 0 && facadeSpans.some(([, f1]) => Math.abs(f1 - m0) < 1e-6), facadeSpans.some(([f0]) => Math.abs(f0 - m1) < 1e-6)];
        ends.forEach((uu, i) => {
          if (!cuts[i]) return;
          const sgn = i === 0 ? -1 : 1;
          const t0 = lo[i], t1 = hi[i], dk2 = shade(col(uu, (t0 + t1) / 2), 0.62), tn = e.tan;
          s.quad([add(at(uu, t0), nrm(uu, t0), -0.03), add(at(uu, t1), nrm(uu, t1), -0.03), add(at(uu, t1), nrm(uu, t1), back), add(at(uu, t0), nrm(uu, t0), pr)], [dk2, dk2, dk2, dk2], [tn[0] * sgn, 0, tn[2] * sgn]);
        });
      }
      if (c === C - 1) { // the broken crest: a cap on the top block, running back over the top of the wall
        const back2 = top.map((p) => add(add(p, e.inward, -0.25), [0, 0.12, 0])), cap = mixHex(CREAM, ORANGE, 0.3 * h(tag, 14));
        s.quad([top[0], top[1], back2[1], back2[0]], [cap, cap, shade(cap, 0.9), shade(cap, 0.9)], UP);
      }
      }
    }
  }
}
