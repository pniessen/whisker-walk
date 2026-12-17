import * as THREE from 'three';

// The Old Docks' heaped nets and rope coils (docksdressing.js's kinds `net`
// and `rope`), as working gear: wet mesh going dark toward the cobbles,
// tar-brown ropes lying over each heap, floats in two oranges and a faded
// white with a warm highlight on top, and tarred coils with one paler coil.
// All of it is vertex colour on the parts the heaps already had: no triangle,
// mesh or collider is added. docksdressing.js hands over its `paint` and
// `hash01`, so this module imports nothing from it (no import cycle).

/** @typedef {import('../types/docksdressing.js').Parts} Parts */
/** @typedef {import('../types/docksdressing.js').Hash} Hash */
/** @typedef {import('../types/docksdressing.js').Cluster} Cluster */
/** @typedef {{ paint: (geo: THREE.BufferGeometry, hex: number, jitter?: number) => THREE.BufferGeometry, hash01: (x: number, z: number, salt: number) => number }} Kit */

// Net greens, darker than any grass, so a heap never reads as a bush or a pond.
export const NET_TONES = Object.freeze([0x2f5446, 0x2c5254, 0x3c5a48, 0x294a3c]);
export const NET_WET = 0x0d1c20;
export const TAR = 0x5c3c26;
export const FLOAT_COLOURS = Object.freeze([0xe0803a, 0xc2501e, 0xd6cfbc]);
export const FLOAT_SHINE = 0xffe2ae;
export const COIL_PALE = 0xb4915f;
const BLOB_WET = 0x0a1a24;

// Darkens each vertex toward NET_WET the nearer it is to the cobbles.
function wetFoot(/** @type {THREE.BufferGeometry} */ g) {
  const p = g.attributes.position, col = g.attributes.color;
  let top = 0;
  for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i));
  const wet = new THREE.Color(NET_WET), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const t = Math.max(0, 1 - p.getY(i) / (top * 0.85));
    c.setRGB(col.getX(i), col.getY(i), col.getZ(i)).lerp(wet, 0.9 * t);
    col.setXYZ(i, c.r, c.g, c.b);
  }
  return g;
}

// Paints ropes over a half-ellipsoid heap with `cols` columns round it: in each
// chosen column, one triangle of every quad, so a thin zig-zag runs from the
// cobbles to the crown. `sx`, `sz`, `x`, `z` are the heap's own.
function ropesOver(/** @type {THREE.BufferGeometry} */ g, /** @type {number[]} */ picks, /** @type {number} */ cols, /** @type {number} */ sx, /** @type {number} */ sz, /** @type {number} */ x, /** @type {number} */ z) {
  const p = g.attributes.position, col = g.attributes.color;
  const tar = new THREE.Color(TAR);
  for (let v = 0; v < p.count; v += 3) {
    const cx = (p.getX(v) + p.getX(v + 1) + p.getX(v + 2)) / 3 - x;
    const cz = (p.getZ(v) + p.getZ(v + 1) + p.getZ(v + 2)) / 3 - z;
    const turn = (Math.atan2(cz / sz, cx / sx) / (Math.PI * 2) + 1) % 1 * cols;
    if (!picks.includes(Math.floor(turn)) || turn % 1 >= 0.5) continue;
    for (let k = 0; k < 3; k++) col.setXYZ(v + k, tar.r, tar.g, tar.b);
  }
  return g;
}

// The float's crown vertex takes the warm highlight; it fades down the cap.
function shine(/** @type {THREE.BufferGeometry} */ g) {
  const p = g.attributes.position, col = g.attributes.color;
  let top = -Infinity;
  for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i));
  const warm = new THREE.Color(FLOAT_SHINE);
  for (let i = 0; i < p.count; i++) if (p.getY(i) > top - 1e-4) col.setXYZ(i, warm.r, warm.g, warm.b);
  return g;
}

export function net(/** @type {Parts} */ parts, /** @type {Hash} */ h, /** @type {Cluster} */ c, /** @type {Kit} */ { paint, hash01 }) {
  // a heap: the top half of an ellipsoid, a = 1.2 across, b = 0.6 high,
  // c = 0.95 deep, its height made lumpy (by position, so the seams of the
  // sphere stay closed), with a second, taller lump slumped against it.
  // Out in a yard it lies flatter (b 0.42, the lump 0.48), so with the lumps
  // (up to ×1.18) and the floats it stays under 0.6 m (rule 2).
  const low = !!c.yard;
  const A = 1.2, B = low ? 0.42 : 0.6, C = 0.95;
  const lumpy = (/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ sx, /** @type {number} */ sy, /** @type {number} */ sz, /** @type {number} */ x, /** @type {number} */ z) => {
    g.scale(sx, sy, sz);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const f = 0.82 + 0.36 * hash01(Math.round(p.getX(i) * 100), Math.round(p.getZ(i) * 100), 5 + h(1));
      p.setY(i, p.getY(i) * f);
    }
    return g.translate(x, 0, z);
  };
  const half = () => new THREE.SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  const tone = (/** @type {number} */ k) => NET_TONES[Math.floor(h(k) * NET_TONES.length) % NET_TONES.length];
  const first = Math.floor(h(31) * 10), second = Math.floor(h(33) * 10);
  const big = paint(lumpy(half(), A, B, C, 0, 0), tone(30), 0.16);
  parts.push(ropesOver(wetFoot(big), [first, (first + 3) % 10, (first + 6) % 10], 10, A, C, 0, 0));
  const lump = paint(lumpy(half(), 0.6, low ? 0.48 : 0.78, 0.55, -0.4, 0.25), tone(32), 0.16);
  parts.push(ropesOver(wetFoot(lump), [second, (second + 5) % 10], 10, 0.6, 0.55, -0.4, 0.25));
  // a cord of floats draped over it, spread round the heap; every heap has all
  // three colours, starting at its own
  const turn = Math.floor(h(34) * FLOAT_COLOURS.length);
  for (let i = 0; i < 5; i++) {
    const ang = h(2) * Math.PI * 2 + i * 1.25 + (h(3 + i) - 0.5) * 0.4;
    const rr = 0.4 + h(8 + i) * 0.4;
    const fx = Math.cos(ang) * rr * A, fz = Math.sin(ang) * rr * C;
    const fy = B * Math.sqrt(Math.max(0, 1 - (fx / A) ** 2 - (fz / C) ** 2));
    const hex = FLOAT_COLOURS[(i + turn) % FLOAT_COLOURS.length];
    parts.push(shine(paint(new THREE.SphereGeometry(0.12, 6, 4), hex, 0.05)).translate(fx, fy + 0.06, fz));
  }
}

export function rope(/** @type {Parts} */ parts, /** @type {Hash} */ h, /** @type {Kit} */ { paint }) {
  const coil = (/** @type {number} */ R, /** @type {number} */ t, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex) => {
    const g = paint(new THREE.TorusGeometry(R, t, 5, 12).rotateX(Math.PI / 2).scale(1, 0.55, 1), hex, 0.14);
    parts.push(g.rotateY(h(9) * Math.PI).translate(x, y + t * 0.55, z));
  };
  coil(0.3, 0.085, -0.2, 0, 0, TAR);
  coil(0.22, 0.075, -0.2, 0.09, 0, COIL_PALE);
  coil(0.2, 0.07, 0.38, 0, 0.25, TAR);
}

// The cobbles beside a heap of net stay wet: its soft ground blob (rgba
// vertex colour, alpha only at the centre) goes deeper and sea-dark.
export function wetUnder(/** @type {THREE.BufferGeometry} */ blob, /** @type {string} */ kind) {
  if (kind !== 'net') return blob;
  const col = blob.attributes.color;
  const wet = new THREE.Color(BLOB_WET);
  for (let i = 0; i < col.count; i++) col.setXYZW(i, wet.r, wet.g, wet.b, col.getW(i) * 1.75);
  return blob;
}
