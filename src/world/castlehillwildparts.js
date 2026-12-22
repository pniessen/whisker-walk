// CASTLE HILL, wild animals: THE BODIES. A wild rabbit (agouti grey-brown, pale belly, rufous nape, long dark-tipped ears, white scut), a hedgehog (a dome of banded spines, a pale pointed face) and a common toad
// (warty olive-brown, gold eyes, a pale throat). Each is a list of named parts in a rest pose (feet on y 0, facing +z, metres); castlehillwild.js moves the parts about their pivots and writes the
// result into ONE geometry. Rounded shapes with a tone that follows the body (dark back, pale belly), never a plain tube or box. No clock and no random number: the little jitter is hash01 of the place.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';

/** @typedef {{ name: string, geo: THREE.BufferGeometry, pivot: [number, number, number] }} Part */
/** @typedef {(x: number, y: number, z: number, nx: number, ny: number, nz: number) => number} Tone */
/** @typedef {{ sx?: number, sy?: number, sz?: number, yaw?: number, pitch?: number, roll?: number, tone?: Tone, jag?: number }} Opt */

const _c = new THREE.Color();
/** Recolours a painted geometry vertex by vertex from `tone(x, y, z, nx, ny, nz)` (a hex). */
function retone(/** @type {THREE.BufferGeometry} */ g, /** @type {Tone} */ tone) {
  const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
  for (let i = 0; i < p.count; i++) { _c.setHex(tone(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i))); c.setXYZ(i, _c.r, _c.g, _c.b); }
  return g;
}
const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => { _c.setHex(a); const A = _c.clone(); _c.setHex(b); return A.lerp(_c, Math.min(1, Math.max(0, t))).getHex(); };
const sm = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A rounded body: an ellipsoid of radius r, `ws` x `hs` segments, centred at (x, y, z), toned by `tone`. */
function ell(/** @type {number} */ r, /** @type {number} */ ws, /** @type {number} */ hs, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {Opt} */ o = {}) {
  const g = K.paint(K.place(new THREE.SphereGeometry(r, ws, hs), x, y, z, o), 0x808080, 0);
  return o.tone ? retone(g, o.tone) : g;
}
/** A lumpy (jagged) body: an icosahedron whose points are pushed in or out by hash01 (`jag` = how much), flat-shaded so every lump and spine has an edge. */
function lump(/** @type {number} */ r, /** @type {number} */ detail, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {Opt & { jag: number, push?: (nx: number, ny: number, nz: number) => number }} */ o) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i), h = hash01(Math.round(vx * 997), Math.round(vz * 991), Math.round(vy * 983));
    const k = 1 + o.jag * (h * 2 - 0.55) * (o.push ? o.push(vx / r, vy / r, vz / r) : 1);
    p.setXYZ(i, vx * k, vy * k, vz * k);
  }
  const m = K.paint(K.place(g, x, y, z, o), 0x808080, 0);
  m.computeVertexNormals();
  return o.tone ? retone(m, o.tone) : m;
}
const merge = (/** @type {THREE.BufferGeometry[]} */ gs) => { const out = mergeNonIndexed(gs); for (const g of gs) g.dispose(); return out; };
function mergeNonIndexed(/** @type {THREE.BufferGeometry[]} */ gs) {
  let n = 0; for (const g of gs) n += g.attributes.position.count;
  const out = new THREE.BufferGeometry(), at = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), color: new Float32Array(n * 3) };
  let o = 0;
  for (const g of gs) { for (const k of /** @type {const} */ (['position', 'normal', 'color'])) at[k].set(/** @type {Float32Array} */ (g.attributes[k].array), o * 3); o += g.attributes.position.count; }
  for (const k of /** @type {const} */ (['position', 'normal', 'color'])) out.setAttribute(k, new THREE.BufferAttribute(at[k], 3));
  return out;
}
const part = (/** @type {string} */ name, /** @type {THREE.BufferGeometry[]} */ gs, /** @type {[number, number, number]} */ pivot) => ({ name, geo: merge(gs), pivot });

// ---- the wild rabbit (about 0.5 m nose to scut; one pattern for the doe, the buck and the kit) ----------------------------------------------------------------------------------
const FUR = 0x8c7658, BACK = 0x66533c, BELLY = 0xdccfb6, NAPE = 0xb98150, EAR_TIP = 0x2e251b;
/** @type {Tone} */ const furTone = (x, y, z, nx, ny, nz) => {
  const h = hash01(Math.round(x * 211), Math.round(z * 197), Math.round(y * 181)); // agouti ticking: a speckle of lighter and darker hairs
  let c = mix(BACK, FUR, sm(-0.1, 0.9, ny) * 0.8 + h * 0.35);
  c = mix(c, BELLY, sm(-0.35, -0.9, ny));
  c = mix(c, NAPE, sm(0.15, 0.3, z) * sm(0.15, 0.7, ny) * 0.8); // the rufous patch on the nape
  return nx * 0 + nz * 0 + c;
};
export function rabbitParts() {
  const furT = furTone;
  const rear = part('rear', [
    ell(0.2, 10, 6, 0, 0.2, -0.07, { sx: 0.82, sy: 0.92, sz: 1.35, tone: furT }), // the body, a long rounded loaf
    ell(0.13, 7, 4, -0.14, 0.17, -0.18, { sx: 0.7, sy: 1.05, sz: 1.3, tone: furT }), ell(0.13, 7, 4, 0.14, 0.17, -0.18, { sx: 0.7, sy: 1.05, sz: 1.3, tone: furT }), // the haunches
    ell(0.06, 6, 4, 0, 0.2, -0.36, { sx: 1, sy: 0.95, sz: 1, tone: () => 0xf4f0e6 }), // the white scut
  ], [0, 0.2, -0.05]);
  const front = part('front', [
    ell(0.12, 7, 4, 0, 0.19, 0.12, { sx: 0.95, sy: 1, sz: 1, tone: furT }), // the chest
    ell(0.03, 5, 3, -0.065, 0.09, 0.19, { sy: 1.9, sz: 1.2, tone: () => 0x7a6548 }), ell(0.03, 5, 3, 0.065, 0.09, 0.19, { sy: 1.9, sz: 1.2, tone: () => 0x7a6548 }), // fore legs
    ell(0.04, 5, 3, -0.15, 0.03, -0.1, { sx: 0.7, sy: 0.6, sz: 2.4, tone: () => 0xb09a78 }), ell(0.04, 5, 3, 0.15, 0.03, -0.1, { sx: 0.7, sy: 0.6, sz: 2.4, tone: () => 0xb09a78 }), // hind feet (long)
  ], [0, 0.19, 0.04]);
  const head = part('head', [
    ell(0.1, 8, 6, 0, 0.32, 0.27, { sx: 0.88, sy: 0.92, sz: 1.2, tone: furT }), // the head
    ell(0.055, 6, 4, 0, 0.3, 0.38, { sx: 0.9, sy: 0.85, sz: 1, tone: (x, y, z, nx, ny) => mix(0xc9b99c, FUR, sm(0.2, 0.9, ny)) }), // the muzzle, paler
    ell(0.018, 4, 3, 0, 0.315, 0.436, { tone: () => 0xd89a98 }), // the pink nose
    ell(0.022, 4, 3, -0.075, 0.355, 0.31, { tone: () => 0x1b1612 }), ell(0.022, 4, 3, 0.075, 0.355, 0.31, { tone: () => 0x1b1612 }), // the eyes, dark and round
  ], [0, 0.25, 0.2]);
  /** @type {Tone} */ const earTone = (x, y, z, nx, ny) => mix(mix(FUR, 0x54432f, 0.4), EAR_TIP, sm(0.5, 0.64, y) + ny * 0 + nx * 0);
  const ears = part('ears', [
    ell(0.034, 5, 3, -0.05, 0.47, 0.22, { sx: 0.45, sy: 3.3, sz: 1, roll: 0.22, pitch: -0.25, tone: earTone }), ell(0.034, 5, 3, 0.05, 0.47, 0.22, { sx: 0.45, sy: 3.3, sz: 1, roll: -0.22, pitch: -0.25, tone: earTone }),
  ], [0, 0.4, 0.24]);
  return [rear, front, head, ears];
}

// ---- the hedgehog (about 0.45 m: a dome of banded spines, a pale pointed face, small dark feet) -----------------------------------------------------------------------------------
/** @type {Tone} */ const spineTone = (x, y, z, nx, ny) => {
  const h = hash01(Math.round(x * 389), Math.round(z * 373), Math.round(y * 359)), band = h > 0.8 ? 0xb9a67c : h > 0.4 ? 0x6e5238 : 0x4e3b2a; // banded spines: cream, brown, dark
  return mix(band, 0x4b3a29, sm(0.1, -0.6, ny) * 0.8 + sm(0.2, -0.2, y) * 0.0);
};
export function hogParts() {
  const body = part('body', [lump(0.2, 2, 0, 0.17, -0.02, { jag: 0.3, sx: 1, sy: 0.82, sz: 1.22, tone: spineTone, push: (nx, ny, nz) => (ny > -0.2 ? 1 : 0.15) + nz * 0 })], [0, 0.15, 0]);
  const face = part('face', [
    ell(0.075, 7, 5, 0, 0.1, 0.27, { sx: 0.85, sy: 0.85, sz: 1.5, tone: (x, y, z, nx, ny) => mix(0xcdb48d, 0x9a7e5a, sm(0.3, 0.9, ny)) }), // the pointed muzzle
    ell(0.022, 4, 3, 0, 0.11, 0.38, { tone: () => 0x1d1713 }), // the black nose
    ell(0.02, 5, 3, -0.045, 0.145, 0.3, { tone: () => 0x15110e }), ell(0.02, 5, 3, 0.045, 0.145, 0.3, { tone: () => 0x15110e }), // eyes
    ell(0.038, 5, 3, -0.075, 0.18, 0.22, { sy: 1, tone: () => 0xa78a64 }), ell(0.038, 5, 3, 0.075, 0.18, 0.22, { sy: 1, tone: () => 0xa78a64 }), // small round ears
  ], [0, 0.14, 0.14]);
  const feet = part('feet', [-1, 1].flatMap((sx) => [-1, 1].map((sz) => ell(0.035, 5, 3, sx * 0.1, 0.035, 0.1 * sz + (sz < 0 ? -0.02 : 0.07), { sx: 0.8, sy: 0.9, sz: 1.5, tone: () => 0x8a6e52 }))), [0, 0.1, 0.05]);
  return [body, face, feet];
}

// ---- the common toad (about 0.2 m before it is scaled: warty olive-brown, gold eyes, a pale throat that swells) ---------------------------------------------------------------------
/** @type {Tone} */ const toadTone = (x, y, z, nx, ny) => {
  const h = hash01(Math.round(x * 523), Math.round(z * 509), Math.round(y * 499)); // mottled: olive, brown, dark patches
  let c = mix(0x6f6340, 0x8b7449, h);
  c = mix(c, 0x4a3f2a, h > 0.8 ? 0.7 : 0);
  return mix(c, 0xcfc29c, sm(-0.1, -0.7, ny));
};
export function toadParts() {
  const body = part('body', [
    lump(0.1, 1, 0, 0.075, -0.01, { jag: 0.14, sx: 1, sy: 0.64, sz: 1.3, tone: toadTone }), // the squat, lumpy body and head
    ell(0.05, 6, 4, -0.095, 0.045, -0.075, { sx: 0.65, sy: 0.8, sz: 1.5, tone: toadTone }), ell(0.05, 6, 4, 0.095, 0.045, -0.075, { sx: 0.65, sy: 0.8, sz: 1.5, tone: toadTone }), // folded hind legs
    ell(0.022, 5, 3, -0.055, 0.03, 0.13, { sx: 0.8, sy: 1.3, sz: 1, tone: () => 0x8b7a52 }), ell(0.022, 5, 3, 0.055, 0.03, 0.13, { sx: 0.8, sy: 1.3, sz: 1, tone: () => 0x8b7a52 }), // the front legs
  ], [0, 0.05, 0]);
  const throat = part('throat', [ell(0.042, 6, 4, 0, 0.05, 0.12, { sx: 1, sy: 0.75, sz: 1, tone: () => 0xd8cdaa })], [0, 0.05, 0.1]);
  const eyes = part('eyes', [-1, 1].flatMap((s) => [ell(0.03, 5, 3, s * 0.05, 0.125, 0.1, { tone: () => 0xd2a232 }), ell(0.017, 4, 3, s * 0.05, 0.128, 0.128, { sx: 1.5, sy: 0.55, tone: () => 0x120e0a })]), [0, 0.125, 0.1]);
  return [body, throat, eyes];
}

/** The burrow's bank: a low grassy earth bank sunk into the meadow (no seam), a round dark hole in its front face and a fan of scraped soil in front of it. Faces +z. */
export function moundGeo() {
  const grassy = (/** @type {number} */ k) => (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ nx, /** @type {number} */ ny, /** @type {number} */ nz) => {
    const h = 0.55 + 0.45 * hash01(Math.round(x * 40), Math.round(z * 40), k);
    return mix(mix(mix(0x6f9450, 0x8cac66, h), 0xa6c17f, sm(0.9, 0.2, ny) * 0.5), mix(0x7a5c3e, 0x94764f, h), sm(0.15, 0.6, nz) * sm(0.92, 0.6, ny) * sm(-0.1, 0.1, y)); // turf like the meadow all over, bare earth only on the steep front where it is dug
  };
  const bank = ell(0.7, 10, 5, 0, -0.07, -0.3, { sx: 1.15, sy: 0.72, sz: 0.9, tone: grassy(1) }); // the long low bank
  const shoulder = ell(0.42, 7, 4, -0.68, -0.07, -0.25, { sx: 1.0, sy: 0.6, sz: 0.9, yaw: 0.4, tone: grassy(2) }); // its shoulder to one side, so the outline is not one ellipse
  const back = ell(0.45, 7, 4, 0.6, -0.07, -0.5, { sx: 1.1, sy: 0.62, sz: 0.85, yaw: -0.3, tone: grassy(3) }); // and a rise behind, where it grows into the hill
  const rim = ell(0.22, 8, 4, 0, 0.14, 0.2, { sx: 1.2, sy: 1.05, sz: 0.5, tone: () => 0x6d5236 }); // the pushed-out earth round the mouth
  const hole = ell(0.17, 8, 5, 0, 0.14, 0.27, { sx: 1.1, sy: 0.98, sz: 0.5, tone: (x, y, z, nx, ny) => mix(0x0e0907, 0x2a1d14, sm(0.3, 0.9, ny)) }); // the round dark mouth
  const fan = ell(0.55, 10, 3, 0, -0.035, 0.62, { sx: 1.05, sy: 0.12, sz: 0.8, tone: (x, y, z) => mix(0x866846, 0xa48762, hash01(Math.round(x * 30), Math.round(z * 30), 5)) }); // the scraped soil in front
  const clods = [[-0.3, 0.8, 0.05], [0.28, 0.95, 0.045], [0.05, 1.05, 0.035]].slice(0, 2).map(([x, z, r]) => ell(r, 5, 3, x, -0.005, z, { sy: 0.7, tone: () => 0x7b5e40 }));
  return merge([bank, shoulder, back, rim, hole, fan, ...clods]);
}
/** The soft ground shade under an animal (a dark-green centre fading to the grass at its rim: eight triangles). */
export function shadeGeo(/** @type {number} */ r) {
  const g = new THREE.CircleGeometry(r, 8).toNonIndexed(); // (a fan: centre first in every triangle)
  g.rotateX(-Math.PI / 2); g.translate(0, 0.025, 0);
  const p = g.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { _c.setHex(p.getX(i) === 0 && p.getZ(i) === 0 ? 0x587043 : 0x889f6c); col.set([_c.r, _c.g, _c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(p.count * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return g;
}
