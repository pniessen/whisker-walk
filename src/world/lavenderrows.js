// LAVENDER VALLEY: THE LAVENDER'S CLUMPS (the look pass, 2026-12-22). A row is no longer a purple tube: it is a line of round bushes, each a low
// grey-green mound with a purple crown, and a spray of thin flower spikes standing up out of it, on a strip of dry earth. Near a path a clump
// carries many spikes; far off, fewer, and the crown's colour carries the purple. A near spike is a green stem and a purple head (two triangles), a far one a head alone; the rows' material is double-sided.
// Pure geometry with vertex colours: no Math.random (hash01 of the clump's own place), so the valley is the same every walk.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';

/** The clump's colours: the leaf's grey-green (foot and shoulder), the crown's muted purple, a spike's green stem, its purple head and paler tip; the dry earth. */
export const ROW_LOOK = Object.freeze({ foot: 0x66764a, shoulder: 0x9cab7c, crown: 0x9a7ed0, stem: 0x7d8f5c, head: 0xa274e6, tip: 0xd6bcfa, earth: 0xb89f78 });
/** How many spikes a clump carries: near a path, far off, and on the low tiers. */
export const SPIKES = Object.freeze({ near: 16, far: 7, low: 9, lite: 4 });
/** A clump this near a path (metres) is a near one: close set, seven-sided, full of spikes. */
export const NEAR = 6;
/** The sides of a clump near a path, and far off or on LITE. */
export const SIDES = Object.freeze({ near: 7, far: 5 });
const _a = new THREE.Color(), _b = new THREE.Color();

/** Writes a colour, lightened or darkened by `l` (about -0.5 to 0.5), into `out` at vertex `i`. */
function tone(/** @type {Float32Array} */ out, /** @type {number} */ i, /** @type {number} */ hex, /** @type {number} */ l) {
  _a.setHex(hex); _a.offsetHSL(0, 0, l * 0.06);
  out[i * 3] = _a.r; out[i * 3 + 1] = _a.g; out[i * 3 + 2] = _a.b;
}

/**
 * One clump at (x, y, z): a seven-sided mound of radius r and height h (foot ring, shoulder ring, a crown point; 21 triangles,
 * smooth-shaded), with `spikes` flower spikes rising out of its upper half and leaning outwards. Non-indexed, with normal, uv and colour.
 */
export function clumpGeometry(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ spikes, /** @type {number} */ sides = 7) {
  const s = hash01(x, z, 41);
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const idx = [];
  for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2 + s * 3, k = 0.88 + 0.24 * hash01(x + i, z, 42); pos.push(x + Math.cos(a) * r * k, y, z + Math.sin(a) * r * k); }
  for (let i = 0; i < sides; i++) { const a = ((i + 0.5) / sides) * Math.PI * 2 + s * 3, k = 0.8 + 0.2 * hash01(x, z + i, 43); pos.push(x + Math.cos(a) * r * k, y + h * (0.52 + 0.12 * hash01(x - i, z, 44)), z + Math.sin(a) * r * k); }
  pos.push(x, y + h, z);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    idx.push(i, sides + i, j, j, sides + i, sides + j, sides + i, 2 * sides, sides + j);
  }
  const mound = new THREE.BufferGeometry();
  mound.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  mound.setIndex(idx);
  mound.computeVertexNormals();
  const flat = mound.toNonIndexed(); mound.dispose();
  const mp = flat.attributes.position, mn = /** @type {THREE.BufferAttribute} */ (flat.attributes.normal);
  const two = sides >= SIDES.near; // a near clump's spike is a green stem and a purple head (two triangles); a far one's, a purple head alone
  const n = mp.count + spikes * (two ? 6 : 3);
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
  P.set(/** @type {Float32Array} */ (mp.array)); N.set(/** @type {Float32Array} */ (mn.array));
  const lift = hash01(z, x, 45) - 0.5, purple = two ? 0.42 : 0.66; // near, the spikes carry the purple; far off, the crown does
  for (let i = 0; i < mp.count; i++) {
    const f = (mp.getY(i) - y) / h; // 0 at the foot, 1 at the crown
    if (f > 0.95) { _b.setHex(ROW_LOOK.shoulder).lerp(_a.setHex(ROW_LOOK.crown), purple + 0.3); tone(C, i, _b.getHex(), lift); }
    else if (f > 0.3) { _b.setHex(ROW_LOOK.shoulder).lerp(_a.setHex(ROW_LOOK.crown), purple); tone(C, i, _b.getHex(), lift); }
    else tone(C, i, ROW_LOOK.foot, lift);
  }
  let v = mp.count; // the next free vertex
  /** One triangle (a, b at its foot, c its tip), lit by a normal that leans out and up so its two faces light alike. */
  const tri = (/** @type {number[]} */ p, /** @type {number} */ ca, /** @type {number} */ cc, /** @type {number} */ l, /** @type {number} */ ang) => {
    P.set(p, v * 3);
    const nx = Math.cos(ang) * 0.5, nz = Math.sin(ang) * 0.5, nl = Math.hypot(nx, 0.85, nz);
    for (let q = 0; q < 3; q++) N.set([nx / nl, 0.85 / nl, nz / nl], (v + q) * 3);
    tone(C, v, ca, l); tone(C, v + 1, ca, l); tone(C, v + 2, cc, l);
    v += 3;
  };
  for (let k = 0; k < spikes; k++) {
    const a = hash01(x, z, 50 + k) * Math.PI * 2, d = Math.sqrt(hash01(z, x, 70 + k)) * r * 0.8;
    const bx = x + Math.cos(a) * d, bz = z + Math.sin(a) * d, by = y + h * (1 - 0.5 * (d / r) ** 2) - 0.05;
    const len = 0.3 + 0.18 * hash01(k, x + z, 90), lean = (0.2 + 0.5 * (d / r)) * 0.5;
    const at = (/** @type {number} */ f) => [bx + Math.cos(a) * len * lean * f, by + len * f, bz + Math.sin(a) * len * lean * f];
    const yaw = hash01(x - k, z + k, 91) * Math.PI, cy = Math.cos(yaw), sy = Math.sin(yaw), hl = hash01(k, z - x, 92) - 0.5;
    const [hx, hy, hz] = two ? at(0.5) : [bx, by + len * 0.25, bz], [tx, ty, tz] = at(1), w = two ? 0.042 : 0.05;
    if (two) tri([bx - cy * 0.012, by, bz - sy * 0.012, bx + cy * 0.012, by, bz + sy * 0.012, hx, hy, hz], ROW_LOOK.stem, ROW_LOOK.stem, hl, a);
    tri([hx - cy * w, hy, hz - sy * w, hx + cy * w, hy, hz + sy * w, tx, ty, tz], ROW_LOOK.head, ROW_LOOK.tip, hl, a);
  }
  flat.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  return g;
}

/** The spikes a clump carries at `gap` metres from the nearest path, on a tier. */
export function spikesFor(/** @type {number} */ gap, /** @type {'high' | 'low' | 'lite'} */ tier) {
  if (tier === 'lite') return SPIKES.lite;
  if (tier === 'low') return gap < NEAR ? SPIKES.low : SPIKES.lite;
  return gap < NEAR ? SPIKES.near : SPIKES.far;
}
