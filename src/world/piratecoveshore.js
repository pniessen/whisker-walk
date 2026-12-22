// PIRATE COVE: THE SHORE (the look pass). The sea deepens from a turquoise shallow to a deep blue out past the ship; soft foam lies at the waterline with two
// fainter broken bands further out; ripple marks lie on the wet sand; shells and seaweed mark the last high tide; a beached rowing boat and a half-sunk sea
// chest stand in view of the arrival. All painted pieces in the cove's kit (props and sea buckets): no textures, no clock, no Math.random (hash01 jitter).
import * as THREE from 'three';
import { paint, place, blob } from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './piratecoveplan.js';

/** @typedef {import('./hollowkit.js').Kit} Kit */
/** @typedef {[number, number, number]} RGB */

const SHALLOW = /** @type {RGB} */ ([0.5, 0.8, 0.78]), MID = /** @type {RGB} */ ([0.24, 0.5, 0.62]), DEEP = /** @type {RGB} */ ([0.15, 0.34, 0.5]);
const FOAM = /** @type {RGB} */ ([0.97, 0.97, 0.93]), RIPPLE = /** @type {RGB} */ ([0.47, 0.35, 0.19]); // linear: a shade under the dry sand, so a ripple is a ridge, not a chalk line
const mix = (/** @type {RGB} */ a, /** @type {RGB} */ b, /** @type {number} */ t) => /** @type {RGB} */ (a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t))));
/** The sea's colour at a distance `d` metres out from the waterline, with a gentle wander along x. */
function seaAt(/** @type {number} */ x, /** @type {number} */ d) {
  const w = (hash01(Math.floor(x / 9), Math.floor(d / 6), 31) - 0.5) * 0.04;
  const c = d < 9 ? mix(SHALLOW, MID, d / 9) : mix(MID, DEEP, (d - 9) / 40);
  return /** @type {RGB} */ (c.map((v) => v + w));
}

/** A horizontal grid strip: columns `xs`, `rows` rows placed by `zAt(x, row)`, height `yf(x, z)` and colour `cf(x, z, row)` per corner; facing up, non-indexed, ready for the kit. */
function strip(/** @type {number[]} */ xs, /** @type {number} */ rows, /** @type {(x: number, j: number) => number} */ zAt, /** @type {(x: number, z: number) => number} */ yf, /** @type {(x: number, z: number, j: number) => RGB} */ cf) {
  const pos = [], col = [];
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
    const c = [[xs[i], j], [xs[i + 1], j], [xs[i + 1], j + 1], [xs[i], j + 1]].map(([x, r]) => [x, zAt(x, r), r]);
    const tri = c[3][1] > c[0][1] ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]; // wound to face up whichever way the rows run
    for (const k of tri) { const [x, z, r] = c[k]; pos.push(x, yf(x, z), z); col.push(...cf(x, z, r)); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, k) => (k % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
const span = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/** Where the beach is kept clear of shore props: the ship's ramp, the boardwalk, the driftwood logs. */
function clearOf(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) {
  if (Math.abs(x) < 5.5 + r || Math.abs(x - 14) < 2.5 + r) return false;
  return P.driftwood().every((d) => Math.hypot(d.x - x, d.z - z) > d.r * 1.8 + r);
}

/** The sea (deepening outwards) and its foam: a lacy white edge at the waterline fading into the shallows, then two fainter broken bands further out. */
function drawSea(/** @type {Kit} */ kit, /** @type {THREE.Material} */ M) {
  const z0 = P.WATERS[0].maxZ, out = [0, 0.6, 1.4, 2.5, 4, 6, 9, 13, 19, 28, 42, 70, 120, 202];
  kit.put('props', M, strip(span(-200, 200, 50), out.length, (_, j) => z0 - out[j], () => 0.04, (x, z) => seaAt(x, z0 - z)), { noCast: true });
  const fx = span(-110, 110, 176), edge = (/** @type {number} */ x) => z0 + 0.3 + 0.22 * Math.sin(x * 0.9) + 0.14 * Math.sin(x * 2.3 + 1.7) + 0.12 * Math.sin(x * 0.27);
  const lace = [0, 0.16, 0.5, 1.7]; // the waterline's foam: white at its lacy front (on the wet sand), thinning into the shallows' colour 1.7 m out
  kit.put('props', M, strip(fx, lace.length, (x, j) => edge(x) - lace[j], () => 0.055, (x, z, j) => {
    const holes = 0.5 + 0.5 * Math.sin(x * 3.1 + Math.sin(x * 0.7) * 2);
    return mix(FOAM, seaAt(x, Math.max(0, z0 - z)), j === 0 ? 0 : j === 1 ? 0.08 + holes * 0.25 : j === 2 ? 0.45 + holes * 0.3 : 1);
  }), { noCast: true });
  for (const [o, k, salt] of [[2.4, 0.55, 1], [5, 0.35, 2]]) { // two fainter broken bands: pale where a wave's crest is, gone between
    kit.put('props', M, strip(fx, 3, (x, j) => z0 - o - 0.12 * Math.sin(x * 0.4 + salt) - j * 0.35, () => 0.048, (x, z, j) => {
      const crest = Math.max(0, Math.sin(x * 0.33 + salt * 2 + Math.sin(x * 0.11) * 2));
      return mix(seaAt(x, z0 - z), FOAM, j === 1 ? k * crest : 0);
    }), { noCast: true });
  }
}

/** Ripple marks on the wet sand: short wavy ridges parallel to the waterline, paler than the wet sand round them. */
function drawRipples(/** @type {Kit} */ kit, /** @type {THREE.Material} */ M) {
  const z0 = P.WATERS[0].maxZ;
  for (let z = z0 + 0.9; z < z0 + 7.5; z += 0.62) for (let x = -36; x < 36; x += 5.2) {
    const h = hash01(x, z, 41), x0 = x + h * 1.6, len = 2.2 + hash01(z, x, 42) * 2.6;
    if (h < 0.18 || !clearOf(x0 + len / 2, z, len / 2)) continue;
    const fade = 1 - (z - z0) / 8; // stronger near the sea, fading up the beach
    kit.put('props', M, strip(span(x0, x0 + len, 8), 2, (px, j) => z + 0.14 * Math.sin(px * 1.4 + z * 3) + j * 0.09, () => 0.018, () => mix([0.3, 0.24, 0.14], RIPPLE, fade)), { noCast: true });
  }
}

/** Shells (pink, cream, white) and tangles of seaweed along the last high tide's line, and a few down by the water. */
function drawTideLine(/** @type {Kit} */ kit, /** @type {THREE.Material} */ M) {
  const z0 = P.WATERS[0].maxZ, SHELL = [0xf0c8c0, 0xf3e6cc, 0xfbf8f0, 0xe7b89c];
  for (let i = 0; i < 46; i++) {
    const x = -35 + hash01(i, 1, 51) * 70, z = z0 + (i % 5 === 0 ? 1.5 + hash01(i, 2, 52) * 3 : 9.4 + hash01(i, 3, 53) * 1.3);
    if (!clearOf(x, z, 0.2)) continue;
    const s = 0.06 + hash01(i, 4, 54) * 0.05;
    kit.put('props', M, paint(place(new THREE.ConeGeometry(s, s * 0.7, 6), x, s * 0.25, z, { yaw: hash01(i, 5, 55) * 6.28, roll: 0.25 }), SHELL[i % 4]), { noCast: true });
  }
  for (let i = 0; i < 22; i++) {
    const x = -34 + hash01(i, 6, 56) * 68, z = z0 + 9.7 + hash01(i, 7, 57) * 0.9;
    if (!clearOf(x, z, 0.4)) continue;
    const r = 0.22 + hash01(i, 8, 58) * 0.2;
    kit.put('props', M, paint(place(new THREE.TorusGeometry(r, 0.05, 3, 9, 3.6 + hash01(i, 9, 59) * 2), x, 0.03, z, { sy: 0.55, pitch: -Math.PI / 2, yaw: hash01(i, 10, 60) * 6.28 }), i % 3 ? 0x5d6234 : 0x6e5a32), { noCast: true });
  }
}

/** Turns a geometry inside out (winding and normals), so a hull's inner skin shows from above. */
function inside(/** @type {THREE.BufferGeometry} */ geo) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = /** @type {Float32Array} */ (g.attributes.position.array), n = /** @type {Float32Array} */ (g.attributes.normal.array);
  for (let t = 0; t < p.length; t += 9) for (let k = 0; k < 3; k++) { const a = t + 3 + k, b = t + 6 + k; [p[a], p[b]] = [p[b], p[a]]; [n[a], n[b]] = [n[b], n[a]]; }
  for (let k = 0; k < n.length; k++) n[k] = -n[k];
  return g;
}
/** Sharpens a unit-sized piece toward the bow (+z) and sizes it to the boat: w wide, len long, h deep. */
function taper(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ w, /** @type {number} */ len, /** @type {number} */ h) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - 0.55 * Math.max(0, p.getZ(i)) ** 2));
  g.scale(w / 2, h, len / 2);
  g.computeVertexNormals();
  return g;
}
/** A hull skin: the lower half of a sphere, sharpened toward the bow. */
const hullSkin = (/** @type {number} */ w, /** @type {number} */ len, /** @type {number} */ h) => taper(new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), w, len, h);

/** The beached rowing boat (faded red outside, bare wood inside, two thwarts, a pair of oars) and the sea chest sunk to its lid in the sand. */
function drawBeachProps(/** @type {Kit} */ kit, /** @type {THREE.Material} */ M) {
  const b = P.ROWBOAT, tilt = { yaw: b.yaw, roll: 0.14 };
  const boat = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex, /** @type {string} */ key = 'props') => kit.put(key, M, paint(place(g, b.x, 0.36, b.z, tilt), hex));
  boat(hullSkin(b.w, b.len, 0.5), 0xa0503c, 'wood');
  boat(inside(hullSkin(b.w - 0.12, b.len - 0.14, 0.44)), 0x8a6a48);
  boat(taper(new THREE.TorusGeometry(1, 0.045, 3, 20).rotateX(Math.PI / 2), b.w, b.len, 1), 0x6b4a32); // the gunwale
  for (const t of [-0.35, 0.3]) boat(new THREE.BoxGeometry(b.w * 0.86 * (1 - 0.3 * Math.max(0, t) ** 2), 0.05, 0.24).translate(0, -0.06, t * b.len * 0.5), 0x9c7c56); // the thwarts
  for (const s of [-1, 1]) boat(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 5).rotateX(Math.PI / 2).rotateY(s * 0.12).translate(s * 0.22, -0.02, -0.1), 0xc4a676); // the oars, shipped
  for (const s of [-1, 1]) boat(new THREE.BoxGeometry(0.16, 0.02, 0.5).translate(s * 0.22 + s * 0.13, -0.02, -1.28), 0xb89a6a); // their blades
  const c = P.SEA_CHEST, w = c.r * 1.8, lean = { yaw: c.yaw, pitch: 0.12, roll: -0.09 }, cy = 0.04;
  const chest = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ hex) => kit.put('props', M, paint(place(g, c.x, cy, c.z, lean), hex));
  chest(new THREE.BoxGeometry(w, 0.5, w * 0.6), 0x6e4a2c);
  chest(new THREE.CylinderGeometry(w * 0.3, w * 0.3, w, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.7, 1).translate(0, 0.25, 0), 0x7d5634); // the curved lid
  for (const s of [-0.32, 0.32]) chest(new THREE.BoxGeometry(0.07, 0.72, w * 0.62).translate(s * w, 0.08, 0), 0x3f4650); // iron bands
  chest(new THREE.BoxGeometry(0.14, 0.16, 0.05).translate(0, 0.2, w * 0.31), 0xd9a83a); // the brass lock
  kit.put('props', M, paint(place(blob(0, 0, 0, 1, 61, { detail: 1, squash: 1 }), c.x, -0.02, c.z, { sx: w * 0.85, sy: 0.12, sz: w * 0.65 }), 0xcfbb8c)); // the sand heaped round it
}

/** Draws the shore into the cove's kit: the sea and its foam, the ripples, the tide line, the boat and the chest. */
export function drawShore(/** @type {Kit} */ kit, /** @type {THREE.Material} */ M) {
  drawSea(kit, M);
  drawRipples(kit, M);
  drawTideLine(kit, M);
  drawBeachProps(kit, M);
}
