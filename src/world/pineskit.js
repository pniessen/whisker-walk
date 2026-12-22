// A tiny triangle kit for the Pines landmark pass (pinesstones.js, pinesbridge.js). Pure arrays: it makes no
// Three object (Three draws four Math.random calls for the uuid of every object, and the Pines build's draw
// count is pinned). Triangles are unshared, so computeVertexNormals gives flat facets; each is wound to face
// away from a point inside its solid, so no face is ever missing from the near side.

/** @typedef {number[]} V3 */

/** @param {number} c */
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** sRGB hex to linear [r, g, b]. @param {number} hex @returns {V3} */
export function rgbLin(hex) {
  return [toLinear(((hex >> 16) & 255) / 255), toLinear(((hex >> 8) & 255) / 255), toLinear((hex & 255) / 255)];
}

/** @param {V3} a @param {V3} b @param {number} t @returns {V3} */
export const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** @param {V3} a @param {number} k @returns {V3} */
export const shade = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

/** @param {number} v */
export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** A small hash in [0, 1) of three numbers. @param {number} a @param {number} b @param {number} c */
export function hash3(a, b, c) {
  const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

/** @param {boolean} [cylindrical] the stones' uv: one tile a metre round and up (the surface map) */
export function kit(cylindrical = false) {
  const pos = /** @type {number[]} */ ([]);
  const col = /** @type {number[]} */ ([]);
  const uv = /** @type {number[]} */ ([]);
  /** One triangle, wound to face away from `inside`. @param {V3} a @param {V3} b @param {V3} c @param {V3} k @param {V3} inside */
  const tri = (a, b, c, k, inside) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const cx = (a[0] + b[0] + c[0]) / 3 - inside[0], cy = (a[1] + b[1] + c[1]) / 3 - inside[1], cz = (a[2] + b[2] + c[2]) / 3 - inside[2];
    const flip = nx * cx + ny * cy + nz * cz < 0;
    const p = flip ? [a, c, b] : [a, b, c];
    const ang = Math.atan2((a[2] + b[2] + c[2]) / 3, (a[0] + b[0] + c[0]) / 3);
    for (const q of p) {
      pos.push(q[0], q[1], q[2]);
      col.push(k[0], k[1], k[2]);
      if (cylindrical) uv.push(ang * Math.hypot(q[0], q[2]), q[1]); else uv.push(q[0], q[2]);
    }
  };
  /** A quad a-b-c-d. @param {V3} a @param {V3} b @param {V3} c @param {V3} d @param {V3} k @param {V3} inside */
  const quad = (a, b, c, d, k, inside) => { tri(a, b, c, k, inside); tri(a, c, d, k, inside); };
  const done = () => {
    const n = pos.length / 3;
    const index = n > 65535 ? new Uint32Array(n) : new Uint16Array(n);
    for (let i = 0; i < n; i++) index[i] = i;
    return { position: new Float32Array(pos), color: new Float32Array(col), uv: new Float32Array(uv), index };
  };
  return { tri, quad, done, count: () => pos.length / 9 };
}

/**
 * A little domed rock: a ring of `n` points at the base, a smaller ring higher up, a flat-ish crown. Sits on y.
 * @param {ReturnType<typeof kit>} K @param {number} x @param {number} y @param {number} z @param {number} r @param {number} h
 * @param {number} phase @param {(i: number, top: boolean) => V3} colour
 */
export function pebble(K, x, y, z, r, h, phase, colour) {
  const n = 6;
  const base = [], mid = [];
  for (let i = 0; i < n; i++) {
    const a = phase + (i / n) * Math.PI * 2;
    const j = 0.82 + 0.36 * hash3(x * 3 + i, z * 5, phase);
    base.push([x + Math.cos(a) * r * j, y, z + Math.sin(a) * r * j]);
    mid.push([x + Math.cos(a + 0.2) * r * j * 0.66, y + h * 0.78, z + Math.sin(a + 0.2) * r * j * 0.66]);
  }
  const crown = [x + r * 0.05, y + h, z - r * 0.04];
  const inside = [x, y + h * 0.3, z];
  for (let i = 0; i < n; i++) {
    const i1 = (i + 1) % n;
    K.quad(base[i], mid[i], mid[i1], base[i1], colour(i, false), inside);
    K.tri(mid[i], crown, mid[i1], colour(i, true), inside);
  }
}
