// What the deep caves' builders share (caveroom.js, cavemouth.js): the easing
// helpers, the sin hash, the tunnel liner's profile and the hand-made vertex
// normals. It imports nothing, so no cycle can form through it.

export const smooth = (/** @type {number} */ t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;

// A small sin hash (builder.js's), for per-vertex jitter that draws nothing.
export function hashOf(/** @type {number} */ x, /** @type {number} */ z) {
  const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return h - Math.floor(h);
}

export const TUNNEL_HALF = 1.5; // the corridor's and the bend's half-width
// (u, h): one side of the profile, from the foot up to the vault's crown
export const TUNNEL_SIDE = [[1.5, -0.02], [1.5, 0.8], [1.5, 1.55], [1.35, 2.1], [0.9, 2.45]];

// Area-weighted smooth vertex normals of an indexed triangle list, by hand
// (no scratch BufferGeometry: each would draw Math.random for its uuid).
export function normalsOf(/** @type {number[]} */ pos, /** @type {number[]} */ idx) {
  const nor = new Array(pos.length).fill(0);
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const e1x = pos[b] - pos[a], e1y = pos[b + 1] - pos[a + 1], e1z = pos[b + 2] - pos[a + 2];
    const e2x = pos[c] - pos[a], e2y = pos[c + 1] - pos[a + 1], e2z = pos[c + 2] - pos[a + 2];
    const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    for (const v of [a, b, c]) { nor[v] += nx; nor[v + 1] += ny; nor[v + 2] += nz; }
  }
  for (let v = 0; v < nor.length; v += 3) {
    const l = Math.hypot(nor[v], nor[v + 1], nor[v + 2]);
    if (l > 1e-12) { nor[v] /= l; nor[v + 1] /= l; nor[v + 2] /= l; } else nor[v + 1] = 1;
  }
  return nor;
}
