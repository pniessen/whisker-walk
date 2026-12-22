// SUNSET SAVANNA, rock and bark beauty pass: the texture of what stands there. The acacia trunk is ridged, spiral-grained and flared at the root (barkTube).
// The boulders are the place's own rounded stones, left exactly as they were; weatherStone only lays two faint things on their vertex colours: a darker
// side low down (the shady, damp lee) and a few small matt pale lichen spots. No new shape, no gloss, no bands. Merged into the buckets the place already
// draws: no new mesh, no collider, no clock, no random call (hash01 of the piece's own place). Three rungs: high (full), low (fewer facets on the trunk), lite
// (the old plain shapes: nothing new). A built place is the same every walk and holds perfectly still, so reduced motion needs nothing.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

/** @typedef {'high' | 'low' | 'lite'} Rung */

/** @type {WeakMap<object, Rung>} */ const RUNGS = new WeakMap();
/** Remembers which rung a kit is drawn on (the quality the place was built for). */
export function setRung(/** @type {object} */ kit, /** @type {string | undefined} */ q) { RUNGS.set(kit, q === 'lite' || q === 'low' ? q : 'high'); }
/** The rung of a kit (high when none was set). */
export function rungOf(/** @type {object} */ kit) { return RUNGS.get(kit) ?? 'high'; }

const sm = (/** @type {number} */ t) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
const LICHEN = new THREE.Color(0xcfcdb0); // small pale lichen: one matt colour

/**
 * Lays the two faint things on a painted boulder (its own colours stay): the lee side (away from the north-west sun) goes a little darker toward the
 * foot, and a few small pale lichen spots sit on the sunny upper face. Works on the geometry's vertex colours only; the shape is not touched.
 * Vertices at the same place get the same colour, so no seam opens. Returns the same geometry.
 */
export function weatherStone(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ salt, lichen = 1) {
  const p = g.attributes.position, col = g.attributes.color;
  if (!p || !col) return g;
  g.computeBoundingBox();
  const b = /** @type {THREE.Box3} */ (g.boundingBox), cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, hgt = Math.max(0.01, b.max.y - b.min.y);
  const rad = Math.max(0.01, (b.max.x - b.min.x + b.max.z - b.min.z) / 4), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const dx = (x - cx) / rad, dz = (z - cz) / rad, yN = (y - b.min.y) / hgt;
    const lee = Math.max(0, Math.min(1, dx * 0.83 + dz * 0.55)); // the south-east side, away from the sun
    c.setRGB(col.getX(i), col.getY(i), col.getZ(i));
    c.multiplyScalar(1 - 0.3 * lee * (1 - sm(yN / 0.6))); // faint, only low down
    // a spot sits at a few places (the same for every copy of a vertex): pale, matt, and weaker on the shady side
    const h = hash01(Math.round(x * 40), Math.round(z * 40) + Math.round(y * 40) * 131, salt + 29);
    if (h > 1 - 0.2 * lichen && yN > 0.25 && yN < 0.95) c.lerp(LICHEN, 0.72 * (1 - 0.5 * lee));
    col.setXYZ(i, c.r, c.g, c.b);
  }
  col.needsUpdate = true;
  return g;
}

/** Pushes one triangle (positions and colours of three vertices) with the face turned outward from `c`. */
function pushTri(/** @type {number[]} */ P, /** @type {number[]} */ C, /** @type {{ p: number[], c: THREE.Color }[]} */ v, /** @type {number[]} */ c) {
  let [a, b, d] = v;
  const ux = b.p[0] - a.p[0], uy = b.p[1] - a.p[1], uz = b.p[2] - a.p[2], wx = d.p[0] - a.p[0], wy = d.p[1] - a.p[1], wz = d.p[2] - a.p[2];
  const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
  const gx = (a.p[0] + b.p[0] + d.p[0]) / 3 - c[0], gy = (a.p[1] + b.p[1] + d.p[1]) / 3 - c[1], gz = (a.p[2] + b.p[2] + d.p[2]) / 3 - c[2];
  if (nx * gx + ny * gy + nz * gz < 0) [b, d] = [d, b];
  for (const q of [a, b, d]) { P.push(q.p[0], q.p[1], q.p[2]); C.push(q.c.r, q.c.g, q.c.b); }
}

/** Packs positions and colours into a merge-ready geometry (position, normal, uv, colour; flat-shaded facets). */
function pack(/** @type {number[]} */ P, /** @type {number[]} */ C) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}

/** @typedef {object} TubeOpts
 * @property {number} len @property {number} r0 @property {number} r1 @property {number} salt @property {number} dark @property {number} light
 * @property {number} [n] @property {number[]} [rings] @property {number} [ridge] @property {number} [flare] @property {number} [twist] */

/**
 * A bark tube along +y from 0 to `len`: ridged (every other column stands proud), spiral-grained, flared at the root, painted with dark fissures and
 * silvery ridges.
 */
export function barkTube(/** @type {TubeOpts} */ o) {
  const { len, r0, r1, salt, dark, light, n = 10, rings = [0, 0.12, 1], ridge = 0.16, flare = 0.3, twist = 0.18 } = o;
  const cD = new THREE.Color(dark), cL = new THREE.Color(light);
  /** @type {{ p: number[], c: THREE.Color }[][]} */ const V = [];
  rings.forEach((t, j) => {
    /** @type {{ p: number[], c: THREE.Color }[]} */ const row = [];
    for (let i = 0; i < n; i++) {
      const az = (i / n) * Math.PI * 2 + t * twist * 6, rid = i % 2 ? -1 : 1;
      const rad = (r0 + (r1 - r0) * t) * (1 + flare * Math.max(0, 1 - t / 0.2) ** 2) * (1 + rid * ridge * (0.7 + 0.6 * hash01(i + salt, j, salt)));
      const c = cD.clone().lerp(cL, rid > 0 ? 0.65 + 0.3 * hash01(i, j, salt + 2) : 0.12 * hash01(i, j, salt + 3));
      c.multiplyScalar(0.92 + 0.3 * t + 0.1 * hash01(salt, i, 6)); // the root is dark and dusty, the upper bark silvered
      row.push({ p: [Math.cos(az) * rad, len * t, Math.sin(az) * rad], c });
    }
    V.push(row);
  });
  /** @type {number[]} */ const P = [];
  /** @type {number[]} */ const C = [];
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
    const a = V[j][i], b = V[j][(i + 1) % n], c = V[j + 1][i], d = V[j + 1][(i + 1) % n];
    const m = [0, (a.p[1] + c.p[1]) / 2, 0];
    pushTri(P, C, [a, c, b], m);
    pushTri(P, C, [b, c, d], m);
  }
  return pack(P, C);
}
