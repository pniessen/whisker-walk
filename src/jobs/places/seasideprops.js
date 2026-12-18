// =============================================================================
// PLACE JOBS, THE SEASIDE: THE BALL (lazy jobs chunk only). One merged mesh, vertex colours, no shadow: the kids' beach ball, six stripes round it.
// A sphere of 80 triangles (an icosahedron cut once), each triangle painted by the stripe its middle falls in. Only the three.js members walk.js hands the chunk are used.
// =============================================================================
import { THREE, litMaterial } from '../tools.js';
import { bake } from './docksprops.js';

const STRIPES = [0xe2433a, 0xf4efe4, 0x3d7cc9, 0xf7c93b, 0x4eb86a, 0xf4efe4];

// The unit sphere's 80 triangles, each wound outward: [[x, y, z] x 3].
function sphereTris() {
  const t = (1 + Math.sqrt(5)) / 2;
  const v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
  const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const norm = (/** @type {number[]} */ p) => { const l = Math.hypot(...p); return p.map((/** @type {number} */ c) => c / l); };
  const mid = (/** @type {number[]} */ a, /** @type {number[]} */ b) => norm([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]);
  const out = [];
  for (const [i, j, k] of f) {
    const a = norm(v[i]), b = norm(v[j]), c = norm(v[k]), ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
    out.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
  }
  return out.map(([a, b, c]) => {
    const n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
    return n[0] * (a[0] + b[0] + c[0]) + n[1] * (a[1] + b[1] + c[1]) + n[2] * (a[2] + b[2] + c[2]) < 0 ? [a, c, b] : [a, b, c];
  });
}

// buildBall(r) -> a Group (userData.noMerge, name 'job-ball'), its middle at the group's origin. Free it with freeProp (docksprops.js).
export function buildBall(r = 0.28) {
  const tris = sphereTris().map((tri) => tri.map((p) => p.map((/** @type {number} */ c) => c * r)));
  const stripeOf = (/** @type {number[][]} */ tri) => { const x = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, z = (tri[0][2] + tri[1][2] + tri[2][2]) / 3; return Math.floor(((Math.atan2(z, x) / (Math.PI * 2) + 1) % 1) * 6) % 6; };
  const parts = STRIPES.map((color, s) => ({ tris: tris.filter((tri) => stripeOf(tri) === s), color, at: [0, 0, 0], flat: true })).filter((p) => p.tris.length);
  const mesh = new THREE.Mesh(bake(parts), litMaterial(0xffffff, { vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
  mesh.castShadow = false;
  mesh.userData.noCast = true;
  const g = new THREE.Group();
  g.name = 'job-ball';
  g.userData.noMerge = true;
  g.add(mesh);
  return g;
}
