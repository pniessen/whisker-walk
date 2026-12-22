// LAVENDER VALLEY beauty pass "big plants", round two: the cypress, drawn by hand. An Italian cypress is a slim straight spire: widest just above the ground, a long even taper to a thin point, foliage right
// to the grass, an outline that is never quite smooth (tufts and gaps). Eight ridges round, rings stacked up the height with every second ring turned half a step (so the faces are zigzag tufts, not a smooth cone),
// each ridge pushed in and out a little by hash01. The foot is sunk into the ground (0.35 m below it) and the tip is a thin leader; no trunk shows, no balloon: the widest ring is 0.5 m out for a 5.2 m tree.
// Every face points outward (so the sun and shade fall on the right side); the plants' material is double-sided, but its lighting follows the face's own direction. Pure: three and hash01 only.
import { hash01 } from './hashmath.js';
import { createMesher, rgb, clamp } from './natureplantgeo.js';

/** @typedef {[number, number, number]} V3 */

export const SPIRE_HEIGHT = 5.2, SPIRE_RADIUS = 0.5, SPIRE_SINK = 0.35, SPIRE_SIDES = 8;
/** Ring heights as a share of the height, and the ring's radius as a share of the widest: widest at 0.1, then an even taper to a point. */
const RINGS = /** @type {[number, number][]} */ ([[-0.07, 0.8], [0.0, 0.96], [0.1, 1], [0.3, 0.86], [0.5, 0.66], [0.7, 0.43], [0.88, 0.2], [1, 0]]);

/** The spire at scale 1 (y = 0 is the ground; the foot is below it). `lean` is the strength of the uneven outline (0 = a clean spire). @param {number} [salt] */
export function spireGeometry(salt = 3) {
  const m = createMesher(), n = SPIRE_SIDES;
  const dark = rgb(0xffffff, 0.55), light = rgb(0xffffff, 1.18);
  m.tint = 1; // the leaves take the instance's own dark green
  /** @type {V3[][]} */ const rings = [];
  /** @type {number[]} */ const shade = [];
  RINGS.forEach(([u, k], i) => {
    const y = u * SPIRE_HEIGHT, ring = /** @type {V3[]} */ ([]);
    for (let s = 0; s < n; s++) {
      const a = ((s + (i % 2) * 0.5) / n) * Math.PI * 2;
      const tuft = s % 2 === 0 ? 1 : 0.8; // ridges and hollows
      const r = SPIRE_RADIUS * k * tuft * (0.88 + 0.24 * hash01(i * 3.1 + s, salt, 61));
      ring.push([Math.cos(a) * r, y, Math.sin(a) * r]);
    }
    rings.push(ring);
    shade.push(0.9 + 0.2 * hash01(i, salt, 62));
  });
  const bend = (/** @type {number} */ _x, /** @type {number} */ y) => clamp(y / SPIRE_HEIGHT, 0, 1) * 0.8;
  const colourAt = (/** @type {number} */ i) => {
    const t = clamp(RINGS[i][0], 0, 1), c = /** @type {V3} */ ([0, 1, 2].map((j) => (dark[j] + (light[j] - dark[j]) * t) * shade[i]));
    return c;
  };
  /** One face, wound so its normal points away from the axis. */
  const face = (/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {number} */ ia, /** @type {number} */ ib, /** @type {number} */ ic) => {
    const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const out = nx * (a[0] + b[0] + c[0]) + nz * (a[2] + b[2] + c[2]) >= 0;
    if (out) m.tri(a, b, c, colourAt(ia), colourAt(ib), colourAt(ic), bend);
    else m.tri(a, c, b, colourAt(ia), colourAt(ic), colourAt(ib), bend);
  };
  for (let i = 0; i < rings.length - 1; i++) {
    const lo = rings[i], hi = rings[i + 1], odd = i % 2 === 1; // the rings take turns to sit half a step round, so every face is a triangle between them
    for (let s = 0; s < n; s++) {
      const s2 = (s + 1) % n, p = (s + n - 1) % n;
      if (!odd) { // the upper ring sits half a step ahead: upper s lies between lower s and s + 1
        face(lo[s], lo[s2], hi[s], i, i, i + 1);
        face(lo[s2], hi[s2], hi[s], i, i + 1, i + 1);
      } else { // the lower ring sits half a step ahead: upper s lies between lower s - 1 and s
        face(lo[p], lo[s], hi[s], i, i, i + 1);
        face(lo[s], hi[s2], hi[s], i, i + 1, i + 1);
      }
    }
  }
  return m.build();
}
