// The bigger shop's coats, capes, packs, floating piece and boots (2026-12-22; the rows are in src/shophook.js). Lazy:
// src/cat/shopkit.js loads this. Each is built by model.js's own builders as a found piece is (foundbody.js and
// foundfeet.js say how): a coat is the torso's own shell painted, a cape the Hero Cape's cloth painted, a pack the Tiny
// Backpack's body re-cut (backitems.js BACK_KIT), boots the plain paw recoloured with one trim mesh per leg. So each fits
// every breed and a kitten and moves with her. Nothing here reads the clock or throws dice; no colour is emissive.
/** @import { FloatKit, FeetKit, BackOpts } from '../types/catfound.js' */ import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';

const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, t))).getHex();
const GOLD = 0xf2c14e;

// ---- coats and capes (ux, uy, uz: the shell's unit direction, +y up, -z the chest; a, s: across and down the cape) ----

// Harbour Coat (1,200): a yellow oilskin raincoat, its panels in two yellows, a deep ochre hem and collar, a navy
// placket down the chest with white toggles on it.
const harbourcoat = (/** @type {number} */ ux, /** @type {number} */ uy, /** @type {number} */ uz) => {
  if (uz > 0.8 || uz < -0.74) return 0xc8901a;
  if (uy < -0.55 && Math.abs(ux) < 0.14) return Math.abs(uz + 0.5) % 0.28 < 0.07 || Math.abs(uz - 0.06) < 0.05 || Math.abs(uz - 0.36) < 0.05 ? 0xf8f4ec : 0x22386e;
  return Math.round(Math.atan2(ux, uy) * 4) % 2 ? 0xf6c42e : 0xeab422;
};
// Comet Cape (500): deep violet night, a gold comet streaking across the back with a pale tail fading behind it, small
// stars about, a silver seam at the edge and the hem.
const cometcape = (/** @type {number} */ a, /** @type {number} */ s) => {
  if (Math.abs(a) > 0.88 || s > 0.93) return 0xc8cce0;
  const head = Math.hypot(a - 0.32, (s - 0.36) * 1.3);
  if (head < 0.1) return head < 0.05 ? 0xfff6c8 : GOLD;
  const along = (0.32 - a) / 0.9, off = Math.abs(s - 0.36 - along * 0.3);
  if (along > 0 && along < 1 && off < 0.07 * (1 - along)) return mix(0xffe890, 0x6a4ac8, along);
  const i = Math.round(a * 6), j = Math.round(s * 10), h = (i * 11 + j * 7 + i * j * 3 + 50) % 9;
  if (h < 2 && Math.hypot(a * 6 - i, (s * 10 - j) * 0.7) < 0.5) return 0xf4f0ff;
  return s > 0.6 ? 0x2a1a5a : 0x3a2478;
};
// Petal Cape (1,300): overlapping rows of soft pink petals, each scalloped row darker at its edge, a leafy green yoke at
// the neck and a deep rose hem.
const petalcape = (/** @type {number} */ a, /** @type {number} */ s) => {
  if (s < 0.1) return Math.round((a + 1) * 8) % 2 ? 0x5aaa48 : 0x3f8a3a;
  if (s > 0.94) return 0xc8406a;
  const row = Math.floor(s * 7), f = s * 7 - row, scal = Math.abs(Math.sin((a + row * 0.12) * Math.PI * 4));
  const tone = [0xf8b8cc, 0xf6a6c0, 0xfac8d8][row % 3];
  return f > 0.62 + 0.3 * scal ? mix(tone, 0xd8507a, 0.55) : f < 0.2 ? mix(tone, 0xffffff, 0.35) : tone;
};
// Baker's Apron (500): a cream coat with a blue-and-white striped apron down the chest and belly, its strings and hem
// blue, and a round red pocket on it.
const bakerapron = (/** @type {number} */ ux, /** @type {number} */ uy, /** @type {number} */ uz) => {
  if (uz > 0.82 || uz < -0.74) return 0x3f74c0;
  if (Math.abs(uz - 0.62) < 0.05) return 0x3f74c0;
  if (uy < -0.35) {
    if (Math.hypot(ux * 1.4, uz - 0.22) < 0.13) return 0xd23a3a;
    return Math.round(Math.atan2(ux, -uy) * 9) % 2 ? 0xf8f6f0 : 0x7aa6dc;
  }
  return Math.round(uz * 16) % 2 ? 0xf4ecd8 : 0xe8dcc0;
};
// Castle Cloak (500): deep red velvet, a gold border down the flanks, a white ermine hem with little black tufts, and a
// gold tower worked in the middle of the back.
const castlecloak = (/** @type {number} */ a, /** @type {number} */ s) => {
  if (s > 0.86) return Math.round(a * 9 + s * 30) % 5 === 0 ? 0x1a1a1a : 0xfbf8f0;
  if (Math.abs(a) > 0.84) return GOLD;
  const x = Math.abs(a), y = s - 0.5;
  if ((x < 0.16 && y > -0.12 && y < 0.16) || (y <= -0.12 && y > -0.18 && x < 0.18 && Math.round(a * 22) % 2 === 0)) return y > 0.1 && x < 0.04 ? 0x5a1a14 : 0xf2c84e;
  return Math.round(s * 20) % 2 ? 0x8a1a2e : 0x9c2036;
};
// Candy Coat (500): mint with round pink and white dots, a pink-and-white twisted hem and collar.
const candycoat = (/** @type {number} */ ux, /** @type {number} */ uy, /** @type {number} */ uz) => {
  if (uz > 0.8 || uz < -0.72) return Math.round(Math.atan2(ux, uy) * 6 + uz * 20) % 2 ? 0xf28ab8 : 0xfdf4f8;
  const a = Math.atan2(ux, uy) * 3, b = uz * 6, i = Math.round(a), j = Math.round(b);
  if (Math.hypot(a - i, b - j) < 0.3) return (i + j) % 2 ? 0xfdf4f8 : 0xf28ab8;
  return 0xa8e8d0;
};
export const SHOP_BODY = Object.freeze({
  harbourcoat: Object.freeze({ kind: 'shell', colour: 0xf6c42e, paint: harbourcoat }),
  cometcape: Object.freeze({ kind: 'cape', colour: 0x3a2478, accent: GOLD, paint: cometcape }),
  gardenpetal: Object.freeze({ kind: 'cape', colour: 0xf8b8cc, accent: 0x5aaa48, paint: petalcape }),
  bakerapron: Object.freeze({ kind: 'shell', colour: 0xf4ecd8, paint: bakerapron }),
  castlecloak: Object.freeze({ kind: 'cape', colour: 0x8a1a2e, accent: GOLD, paint: castlecloak }),
  candycoat: Object.freeze({ kind: 'shell', colour: 0xa8e8d0, paint: candycoat }),
});

// ---- packs (the Tiny Backpack's body, its own paint and trims: x across, y up off the back, -z toward the head) ----

/** @typedef {typeof import('./backitems.js').BACK_KIT} BackKit */
/** @param {BackKit} K @param {THREE.BufferGeometry} g @param {number | ((x: number, y: number, z: number) => number)} hex */ const bit = (K, g, hex) => { g.deleteAttribute('uv'); return K.paint(g, hex); };
// Peak Pack (1,500): an orange hiking pack, a charcoal base and side pockets, a teal sleeping roll strapped across its
// top, a red tab and a silver clip at the front.
const peakpack = (/** @type {BackOpts} */ o, /** @type {BackKit} */ K) => K.backpack(o, null, { size: 1.1,
  paint: (h) => (x, y, z) => (y < -h[1] * 0.55 ? 0x3a3e46 : Math.abs(x) > h[0] * 0.82 ? 0x4a505a : Math.abs(z + h[2] * 0.4) < 0.006 ? 0xffb060 : 0xe8742a),
  trims: (h, lift, simple) => {
    const roll = new THREE.CylinderGeometry(h[1] * 0.55, h[1] * 0.55, h[0] * 2.1, simple ? 6 : 10, 1).rotateZ(Math.PI / 2).translate(0, lift + h[1] * 1.3, -h[2] * 0.35);
    const parts = [bit(K, roll, (x, y, z) => (Math.abs(x) > h[0] * 0.95 ? 0x2a8a84 : Math.abs(x) > h[0] * 0.6 && Math.abs(x) < h[0] * 0.7 ? 0x3a3e46 : 0x3fb8b0))];
    parts.push(bit(K, new THREE.BoxGeometry(0.02, 0.03, 0.006).translate(0, lift + h[1] * 0.2, -h[2] - 0.004), 0xd83a3a));
    if (!simple) parts.push(bit(K, new THREE.TorusGeometry(0.008, 0.0025, 3, 6).translate(0, lift - h[1] * 0.2, -h[2] - 0.006), 0xd0d4dc));
    return parts;
  },
});
// Little Guitar (1,800): a small wooden guitar slung on her back: a honey body, darker sides, a round black sound hole
// ringed cream, a brown bridge, and its neck running back along her with a dark headstock and six pegs.
const tuneguitar = (/** @type {BackOpts} */ o, /** @type {BackKit} */ K) => K.backpack(o, null, { size: 0.95,
  paint: (h) => (x, y, z) => {
    if (y < h[1] * 0.4) return 0x9a5a28;
    const r = Math.hypot(x / h[0], (z + h[2] * 0.1) / h[2]);
    return r < 0.3 ? 0x1a1208 : r < 0.38 ? 0xf2e6c8 : Math.abs((z - h[2] * 0.55) / h[2]) < 0.08 && Math.abs(x) < h[0] * 0.5 ? 0x5a3418 : 0xe0a456;
  },
  trims: (h, lift, simple) => {
    const top = lift + h[1] * 0.75, len = h[2] * 1.6;
    const neck = new THREE.BoxGeometry(0.028, 0.012, len).translate(0, top, h[2] + len / 2 - 0.01);
    const head = new THREE.BoxGeometry(0.036, 0.014, 0.04).translate(0, top, h[2] + len + 0.012);
    const parts = [bit(K, neck, (x, y, z) => (y > top + 0.005 && Math.round((z - h[2]) * 90) % 2 === 0 ? 0xd8d8d0 : 0x6a3c1c)), bit(K, head, 0x3a2410)];
    if (!simple) for (const side of [-1, 1]) for (let i = 0; i < 3; i++) parts.push(bit(K, new THREE.CylinderGeometry(0.004, 0.004, 0.012, 4).rotateZ(Math.PI / 2).translate(side * 0.022, top, h[2] + len + i * 0.012), 0xf2e6c8));
    return parts;
  },
});
export const SHOP_PACKS = Object.freeze({ peakpack, tuneguitar });

// ---- floating ----

// Little Planet (1,400): a small ringed planet floating up behind her on a white string from the root of her tail: a
// banded orange and cream globe, a tilted gold-and-lilac ring round it, and a tiny pale moon at its side. One mesh.
function cometplanet(/** @type {FloatKit} */ { onBack, floatOn, floatString }) {
  const foot = new THREE.Vector3(...onBack(0, 0.5, 0.31)), top = new THREE.Vector3(0, 0.84, 0.42);
  floatString(foot, top, 0.0035);
  const paint = (/** @type {THREE.BufferGeometry} */ g, /** @type {(x: number, y: number, z: number) => number} */ f) => {
    const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv');
    const p = n.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) c.set(f(p.getX(i), p.getY(i), p.getZ(i))).toArray(col, i * 3);
    n.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return n;
  };
  const R = 0.075, bands = [0xf0a050, 0xf8e2b8, 0xd8743a, 0xf8e2b8, 0xf0a050];
  const globe = paint(new THREE.SphereGeometry(R, 12, 9), (x, y) => bands[Math.min(4, Math.max(0, Math.floor((y / R + 1) * 2.5)))]);
  const ring = paint(new THREE.RingGeometry(R * 1.3, R * 1.75, 18, 1).rotateX(-Math.PI / 2 + 0.35).rotateZ(0.25), (x, y, z) => (Math.hypot(x, y, z) > R * 1.55 ? 0xc8b0ec : 0xf6d27a));
  const moon = paint(new THREE.SphereGeometry(0.018, 6, 4).translate(R * 2.1, R * 0.5, 0), (x, y) => (y > R * 0.55 ? 0xffffff : 0xd8dce8));
  const planet = new THREE.Mesh(mergeGeometries([globe, ring, moon]), litMaterial(0xffffff, { vertexColors: true, side: THREE.DoubleSide, roughness: 0.6 }));
  planet.position.set(0, 0.84 + R + 0.01, 0.42);
  floatOn(planet, foot);
}
export const SHOP_FLOATS = Object.freeze({ cometplanet });

// ---- boots (the plain paw, scaled and painted; each leg's trims one mesh) ----

// A pair of boots: each paw the plain paw scaled by `scale` and painted look(x, y, z) (each a unit of the paw's own box:
// y +1 its top, -z its front), `rough` its gloss; trims(w, d, top) the pieces hung at PAW_Y round it (w and d the scaled
// paw's half width and depth, top its scaled top), one vertex-coloured mesh per leg.
/** @typedef {{ scale: [number, number, number], rough: number, look: (x: number, y: number, z: number) => number, trims?: (w: number, d: number, top: number) => THREE.BufferGeometry[] }} BootLook */
const boots = (/** @type {BootLook} */ L) => (/** @type {THREE.Object3D[]} */ legs, /** @type {FeetKit} */ { plainPaw, PAW_Y }) => {
  for (const leg of legs) {
    const paw = plainPaw(leg);
    paw.scale.set(...L.scale);
    paw.geometry.computeBoundingBox();
    const hb = /** @type {THREE.Box3} */ (paw.geometry.boundingBox).max, sc = paw.scale;
    const p = paw.geometry.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) c.set(L.look(p.getX(i) / hb.x, p.getY(i) / hb.y, p.getZ(i) / hb.z)).toArray(col, i * 3);
    paw.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
    paw.material = litMaterial(0xffffff, { vertexColors: true, roughness: L.rough });
    const parts = L.trims?.(hb.x * sc.x, hb.z * sc.z, hb.y * sc.y) ?? [];
    if (!parts.length) continue;
    const trim = new THREE.Mesh(mergeGeometries(parts.map((g) => { const n = g.index ? g.toNonIndexed() : g; if (n.attributes.uv) n.deleteAttribute('uv'); return n; })), litMaterial(0xffffff, { vertexColors: true, roughness: 0.5 }));
    trim.position.set(paw.position.x, PAW_Y, paw.position.z);
    leg.add(trim);
  }
};
/** @param {THREE.BufferGeometry} g @param {number | ((x: number, y: number, z: number) => number)} hex */ function tint(g, hex) {
  const n = g.index ? g.toNonIndexed() : g, p = n.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) c.set(typeof hex === 'function' ? hex(p.getX(i), p.getY(i), p.getZ(i)) : hex).toArray(col, i * 3);
  n.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return n;
}
// a band round the paw at height dy, h tall, 2 mm proud of a paw w by d
const band = (/** @type {number} */ w, /** @type {number} */ d, /** @type {number} */ dy, /** @type {number} */ h, /** @type {number | ((x: number, y: number, z: number) => number)} */ hex, segs = 8) =>
  tint(new THREE.CylinderGeometry(1, 1, h, segs, 1).scale(w + 0.003, 1, d + 0.003).translate(0, dy, 0), hex);
const gloss = (/** @type {number} */ base, /** @type {number} */ shine, /** @type {number} */ deep) => (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) =>
  mix(mix(base, shine, Math.min(0.55, Math.max(0, 0.45 * y - 0.5 * z - 0.25 * x - 0.3))), deep, Math.max(0, -y - 0.3));

export const SHOP_FEET = Object.freeze({
  // Harbour Boots (500): tall navy wellies, a white sole band and a red rolled top.
  harbourboots: boots({ scale: [1.12, 1.6, 1.12], rough: 0.4, look: gloss(0x22386e, 0x6a86c0, 0x18284e),
    trims: (w, d, top) => [band(w * 0.98, d * 0.98, -0.03, 0.012, 0xf8f8f4), band(w * 0.72, d * 0.72, top * 0.62, 0.01, 0xd8403a)] }),
  // Comet Boots (250): puffy midnight-blue moon boots, quilted in rings, a gold star on each toe.
  cometboots: boots({ scale: [1.25, 1.4, 1.25], rough: 0.5, look: (x, y, z) => (Math.round(y * 4) % 2 ? 0x4850b8 : 0x343a8c),
    trims: (w, d) => {
      const s = new THREE.Shape();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.006 : 0.014, a = Math.PI / 2 + (i * Math.PI) / 5; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      return [tint(new THREE.ShapeGeometry(s).rotateY(Math.PI).translate(0, -0.006, -d - 0.004), GOLD), band(w * 0.7, d * 0.7, 0.012, 0.008, 0x8a90a0)];
    } }),
  // Garden Clogs (250): red wooden clogs with a pale sole and a white daisy on each toe.
  gardenclogs: boots({ scale: [1.15, 1.25, 1.2], rough: 0.55, look: (x, y, z) => (y < -0.55 ? 0xe8d0a0 : mix(0xd8403a, 0xf27060, 0.4 * y - 0.4 * z)),
    trims: (w, d) => [...Array.from({ length: 6 }, (_, i) => tint(new THREE.CircleGeometry(0.006, 5).translate(0, 0.008, 0).rotateZ((i * Math.PI) / 3).rotateY(Math.PI).translate(0, -0.005, -d - 0.004), 0xffffff)),
      tint(new THREE.SphereGeometry(0.004, 5, 3).translate(0, -0.005, -d - 0.006), 0xf6c838)] }),
  // Bun Slippers (250): round soft bread-roll slippers, golden brown with a paler crown and a floury top.
  bakerbuns: boots({ scale: [1.3, 1.25, 1.3], rough: 0.85, look: (x, y, z) => (y > 0.55 ? 0xf8ecd4 : y < -0.6 ? 0x8a5424 : mix(0xb87838, 0xe0a860, 0.5 + 0.5 * y)),
    trims: (w, d) => [band(w * 0.95, d * 0.95, -0.018, 0.006, 0x8a5424, 10)] }),
  // Castle Boots (250): soft brown leather boots with a gold buckle band and a turned-down cuff.
  castleboots: boots({ scale: [1.1, 1.5, 1.1], rough: 0.65, look: gloss(0x7a4a26, 0xb07a48, 0x4a2a14),
    trims: (w, d, top) => [band(w * 0.85, d * 0.85, top * 0.15, 0.008, GOLD), band(w * 0.72, d * 0.72, top * 0.6, 0.014, 0x5a3418)] }),
  // Jelly Boots (250): glossy strawberry jelly boots, shining pink, a mint band round each.
  candyjelly: boots({ scale: [1.15, 1.4, 1.15], rough: 0.2, look: gloss(0xf06aa8, 0xffd0e6, 0xc23a7a),
    trims: (w, d) => [band(w * 0.9, d * 0.9, -0.008, 0.008, 0x8ae0c0)] }),
});
