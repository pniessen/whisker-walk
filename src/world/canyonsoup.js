// Rock Canyon, rock and bark pass: the small toolbox the weathering is drawn with. A "soup" collects flat-shaded triangles with a colour at each corner (so a stain can fade into the wall it
// sits on), turns each one to face the way the caller says, and ends as one geometry. Plain arrays for points. No random number, no clock.
import * as THREE from 'three';

/** @typedef {number[]} V3 */

export const add = (/** @type {V3} */ a, /** @type {V3} */ b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (/** @type {V3} */ a, /** @type {V3} */ b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (/** @type {V3} */ a, /** @type {V3} */ b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (/** @type {V3} */ a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp3 = (/** @type {V3} */ a, /** @type {V3} */ b, /** @type {number} */ t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const _c = new THREE.Color();
const chan = (/** @type {number} */ v) => Math.max(0, Math.min(255, Math.round(v)));
/** A colour (0xRRGGBB) made darker (k < 1) or lighter (k > 1). */
export const shade = (/** @type {number} */ hex, /** @type {number} */ k) => (chan((hex >> 16 & 255) * k) << 16) | (chan((hex >> 8 & 255) * k) << 8) | chan((hex & 255) * k);
/** The colour t of the way from a to b. */
export const mixHex = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => {
  const m = (/** @type {number} */ s) => chan((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * t);
  return (m(16) << 16) | (m(8) << 8) | m(0);
};

export function createSoup() {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  let n = 0;
  const push = (/** @type {V3} */ p, /** @type {number} */ hex) => { pos.push(p[0], p[1], p[2]); _c.setHex(hex); col.push(_c.r, _c.g, _c.b); };
  /** One triangle, turned to face `hint` (a direction it should look toward). */
  function tri(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {number} */ ha, /** @type {number} */ hb, /** @type {number} */ hc, /** @type {V3} */ hint) {
    const k = cross(sub(b, a), sub(c, a));
    if (k[0] * hint[0] + k[1] * hint[1] + k[2] * hint[2] < 0) { push(a, ha); push(c, hc); push(b, hb); } else { push(a, ha); push(b, hb); push(c, hc); }
    n++;
  }
  /** A quad a, b, c, d (in order round it), a colour at each corner. */
  function quad(/** @type {V3[]} */ p, /** @type {number[]} */ h, /** @type {V3} */ hint) {
    tri(p[0], p[1], p[2], h[0], h[1], h[2], hint);
    tri(p[0], p[2], p[3], h[0], h[2], h[3], hint);
  }
  /** A ribbon along `pts`: at each point the left and right edges are `lefts[i]` and `rights[i]` away from it, coloured `cols[i]`. */
  function strip(/** @type {V3[]} */ pts, /** @type {V3[]} */ lefts, /** @type {V3[]} */ rights, /** @type {number[]} */ cols, /** @type {V3} */ hint) {
    for (let i = 0; i < pts.length - 1; i++) quad([add(pts[i], lefts[i]), add(pts[i], rights[i]), add(pts[i + 1], rights[i + 1]), add(pts[i + 1], lefts[i + 1])], [cols[i], cols[i], cols[i + 1], cols[i + 1]], hint);
  }
  function geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.computeVertexNormals(); // every triangle has its own corners: flat shading
    return g;
  }
  return { tri, quad, strip, geometry, count: () => n };
}
/** @typedef {ReturnType<typeof createSoup>} Soup */
