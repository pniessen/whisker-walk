// The bigger shop's twenty den pieces (?newshop=1, src/shophook.js): four collections of five, each a little model from a table,
// and the toys among them that do something on E (the music box, the globe, the fish lamp, the train, the window seat and five more).
// A part is Q(shape, size, at, colour, opts): the shapes are dencart.js's plus 'cone' [r, h], 'tent' [w, h, d] (a three-sided prism
// along z), 'ring' [R, r] (standing up, facing z) and 'arc' [R, r, angle] (part of a standing ring, centred at the bottom: a rocker).
// opts: s (scale), rot ([x, y, z] in radians), tag (the moving part it belongs to), glow (lit up when the toy is on).
// A moving part's `at` is in the piece's own frame; it is hung on its pivot (look.pivots[tag]) so it turns about that point.
// Every piece faces +z (the camera), never over 1.3 m, with a small round collider; the window seat is also a perch.
// A lazy file: world/den.js imports it, so it loads with the den, never at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { addPhrases, phrase } from '../clanphrases.js';
import { DENSHOP_LINES } from './denshopwords.js';

addPhrases(DENSHOP_LINES);

/** @typedef {'cyl' | 'cylx' | 'cylz' | 'box' | 'sph' | 'tor' | 'cone' | 'tent' | 'ring' | 'arc'} Shape */
/** @type {Record<Shape, (s: number[]) => THREE.BufferGeometry>} */
const GEO = {
  cyl: ([a, b, h]) => new THREE.CylinderGeometry(a, b, h, 12),
  cylx: ([a, b, h]) => new THREE.CylinderGeometry(a, b, h, 12).rotateZ(Math.PI / 2),
  cylz: ([a, b, h]) => new THREE.CylinderGeometry(a, b, h, 12).rotateX(Math.PI / 2),
  box: ([w, h, d]) => new THREE.BoxGeometry(w, h, d),
  sph: ([r]) => new THREE.SphereGeometry(r, 12, 8),
  tor: ([R, r]) => new THREE.TorusGeometry(R, r, 6, 20).rotateX(Math.PI / 2),
  cone: ([r, h]) => new THREE.ConeGeometry(r, h, 12),
  tent: ([w, h, d]) => new THREE.CylinderGeometry(w / Math.sqrt(3), w / Math.sqrt(3), d, 3).rotateX(Math.PI / 2).rotateZ(Math.PI).scale(1, h / (w * 0.866), 1),
  ring: ([R, r]) => new THREE.TorusGeometry(R, r, 6, 20),
  arc: ([R, r, a]) => new THREE.TorusGeometry(R, r, 6, 12, a).rotateZ(-Math.PI / 2 - a / 2),
};
/** @typedef {{ s?: number[], rot?: number[], tag?: string, glow?: number }} PartOpts */
/** @param {Shape} shape @param {number[]} size @param {number[]} at @param {number} colour @param {PartOpts} [o] */
const Q = (shape, size, at, colour, o = {}) => ({ shape, size, at, colour, ...o });
/** @typedef {ReturnType<typeof Q>} Part */
/** @typedef {{ r: number, parts: Part[], pivots?: Record<string, number[]>, toy?: string, perch?: number }} ShopLook */

const WOOD = 0xa87a4a, DARK = 0x6a4a2a, ROPE = 0xd8c08a, SEA = 0x3a78b8, NAVY = 0x23305e, GOLD = 0xf2c14e, CREAM = 0xf4ecd8, WHITE = 0xf8f6f0;
const STAR = 0xffe27a, RED = 0xd84a3a, INK = 0x2a2430, BLUE = 0x4a8ad8, GREEN = 0x5aaa5a, PINK = 0xf2a0b8;
const range = (/** @type {number} */ n) => [...Array(n).keys()];
/** n copies of a part round a circle of radius R at height y (a star ring, the rails' sleepers, the spokes) */
const round = (/** @type {number} */ n, /** @type {(a: number, i: number) => Part} */ f) => range(n).map((i) => f((i / n) * Math.PI * 2, i));

const STARS = (/** @type {number} */ R, /** @type {number} */ y, /** @type {number} */ n, /** @type {number} */ r) => round(n, (a) => Q('sph', [r], [Math.cos(a) * R, y, Math.sin(a) * R], STAR, { s: [1, 0.3, 1] }));
// one wheel of the toy train, on the pivot that carries it round
const TRAIN_CAR = (/** @type {number} */ a, /** @type {number} */ colour, /** @type {boolean} */ engine) => {
  const R = 0.52, x = Math.cos(a) * R, z = Math.sin(a) * R, ry = -a, o = { tag: 'train', rot: [0, ry, 0] };
  const at = (/** @type {number} */ along, /** @type {number} */ y, /** @type {number} */ side = 0) => [x + Math.cos(a + Math.PI / 2) * along + Math.cos(a) * side, y, z + Math.sin(a + Math.PI / 2) * along + Math.sin(a) * side];
  return [
    Q('box', [0.1, 0.09, 0.2], at(0, 0.1), colour, o),
    ...[-0.06, 0.06].flatMap((al) => [-0.055, 0.055].map((sd) => Q('cylx', [0.03, 0.03, 0.02], at(al, 0.05, sd), INK, o))),
    ...(engine ? [Q('box', [0.1, 0.08, 0.07], at(-0.065, 0.19), RED, o), Q('cyl', [0.022, 0.03, 0.07], at(0.06, 0.18), INK, o), Q('box', [0.11, 0.015, 0.09], at(-0.065, 0.235), INK, o)]
      : [Q('box', [0.09, 0.04, 0.17], at(0, 0.165), CREAM, o)]),
  ];
};

export const SHOP_DEN_LOOKS = Object.freeze(/** @type {Record<string, ShopLook>} */ ({
  // --- the harbour ---
  harbourcrate: { r: 0.4, parts: [
    Q('box', [0.6, 0.3, 0.42], [0, 0.15, 0], WOOD), ...[0.06, 0.24].map((y) => Q('box', [0.62, 0.05, 0.44], [0, y, 0], DARK)),
    ...[-0.29, 0.29].flatMap((x) => [-0.2, 0.2].map((z) => Q('box', [0.05, 0.32, 0.05], [x, 0.16, z], DARK))),
    Q('box', [0.56, 0.02, 0.38], [0, 0.305, 0], 0x4f8a9a),
    ...[[-0.1, 0.05, 0.3], [0.12, -0.06, -0.4]].flatMap(([x, z, ry]) => [Q('sph', [0.09], [x, 0.34, z], 0xa8c0d0, { s: [1.6, 0.6, 0.7], rot: [0, ry, 0] }),
      Q('cone', [0.05, 0.08], [x + Math.cos(ry) * 0.17, 0.34, z - Math.sin(ry) * 0.17], 0x8aa4b8, { rot: [0, ry, Math.PI / 2] })]),
    Q('tor', [0.17, 0.025], [0.32, 0.03, 0.12], ROPE), Q('tor', [0.12, 0.025], [0.32, 0.07, 0.12], ROPE),
  ] },
  harbourbottle: { r: 0.32, parts: [
    Q('box', [0.5, 0.06, 0.22], [0, 0.03, 0], DARK), ...[-0.15, 0.15].map((x) => Q('box', [0.05, 0.1, 0.16], [x, 0.1, 0], WOOD)),
    Q('cylx', [0.1, 0.1, 0.42], [0, 0.24, 0], 0xcfeee8), Q('cylx', [0.04, 0.07, 0.1], [0.26, 0.24, 0], 0xcfeee8), Q('cylx', [0.035, 0.035, 0.06], [0.33, 0.24, 0], 0xb88a5a),
    Q('box', [0.24, 0.05, 0.08], [-0.02, 0.2, 0.06], 0x8a4a2a), Q('cyl', [0.008, 0.008, 0.14], [-0.02, 0.28, 0.08], DARK),
    Q('box', [0.1, 0.09, 0.01], [-0.02, 0.29, 0.1], WHITE), Q('box', [0.03, 0.02, 0.01], [-0.02, 0.345, 0.1], RED),
    Q('box', [0.12, 0.02, 0.01], [0, 0.04, 0.115], GOLD),
  ] },
  harbourlamp: { r: 0.3, toy: 'lamp', pivots: { tail: [-0.2, 0.62, 0] }, parts: [
    Q('cyl', [0.18, 0.22, 0.06], [0, 0.03, 0], SEA), Q('cyl', [0.025, 0.025, 0.48], [0, 0.3, 0], ROPE), Q('tor', [0.05, 0.015], [0, 0.42, 0], DARK),
    Q('sph', [0.16], [0, 0.62, 0], 0xf6a04a, { s: [1.5, 0.95, 0.8], glow: 0xffb060 }), Q('sph', [0.1], [0.12, 0.66, 0], 0xffc87a, { s: [1, 1, 0.9], glow: 0xffd890 }),
    ...[-0.06, 0.06].map((z) => Q('sph', [0.028], [0.17, 0.66, z * 1.6], INK)), Q('cone', [0.05, 0.1], [0, 0.78, 0], 0xf28a3a, { rot: [0, 0, 0.3] }),
    Q('cone', [0.09, 0.14], [-0.27, 0.62, 0], 0xf28a3a, { rot: [0, 0, Math.PI / 2], s: [1, 1, 0.4], tag: 'tail' }),
  ] },
  harbourwheel: { r: 0.4, toy: 'wheel', pivots: { wheel: [0, 0.62, 0.08] }, parts: [
    Q('box', [0.5, 0.06, 0.32], [0, 0.03, 0], DARK), Q('box', [0.12, 0.6, 0.12], [0, 0.33, 0], WOOD), Q('box', [0.16, 0.06, 0.16], [0, 0.62, 0], DARK),
    Q('ring', [0.3, 0.03], [0, 0.62, 0.08], WOOD, { tag: 'wheel' }), Q('cylz', [0.07, 0.07, 0.08], [0, 0.62, 0.08], GOLD, { tag: 'wheel' }),
    ...round(8, (a) => Q('box', [0.62, 0.035, 0.035], [0, 0.62, 0.08], DARK, { rot: [0, 0, a / 2], tag: 'wheel' })).slice(0, 4),
    ...round(8, (a) => Q('sph', [0.04], [Math.cos(a) * 0.4, 0.62 + Math.sin(a) * 0.4, 0.08], WOOD, { s: [1, 1, 1.2], tag: 'wheel' })),
  ] },
  harbourseat: { r: 0.62, toy: 'seat', perch: 0.48, pivots: { shutL: [-0.42, 0.92, -0.2], shutR: [0.42, 0.92, -0.2], gull: [0, 0.9, -0.3] }, parts: [
    Q('box', [1.1, 0.34, 0.5], [0, 0.17, 0.05], 0xe8e0cc), Q('box', [1.06, 0.03, 0.46], [0, 0.01, 0.05], DARK),
    ...[-0.25, 0.25].map((x) => Q('box', [0.4, 0.22, 0.02], [x, 0.17, 0.305], 0xd0c8b0)),
    Q('box', [1.04, 0.1, 0.46], [0, 0.39, 0.06], SEA), ...[-0.35, 0, 0.35].map((x) => Q('box', [0.08, 0.102, 0.462], [x, 0.39, 0.06], WHITE)),
    ...[[-0.3, 0.2], [0.32, 0.1]].map(([x, ry]) => Q('box', [0.24, 0.16, 0.08], [x, 0.52, -0.08], ry > 0.15 ? GOLD : CREAM, { rot: [0.2, ry, 0] })),
    Q('box', [1.1, 0.94, 0.08], [0, 0.82, -0.24], 0xe8e0cc), Q('box', [0.76, 0.56, 0.02], [0, 0.92, -0.195], 0x9ad0ee),
    Q('box', [0.04, 0.56, 0.03], [0, 0.92, -0.19], WHITE), Q('box', [0.76, 0.04, 0.03], [0, 0.92, -0.19], WHITE),
    Q('box', [0.86, 0.05, 0.1], [0, 0.62, -0.17], WHITE), Q('box', [0.86, 0.06, 0.06], [0, 1.22, -0.2], WHITE),
    Q('box', [0.4, 0.58, 0.03], [-0.62, 0.92, -0.18], SEA, { tag: 'shutL' }), Q('box', [0.4, 0.58, 0.03], [0.62, 0.92, -0.18], SEA, { tag: 'shutR' }),
    ...[-1, 1].flatMap((sd) => [0.78, 1.06].map((y) => Q('box', [0.34, 0.03, 0.035], [sd * 0.62, y, -0.17], WHITE, { tag: sd < 0 ? 'shutL' : 'shutR' }))),
    Q('sph', [0.06], [0, 0.9, -0.3], WHITE, { s: [1.3, 0.8, 0.8], tag: 'gull' }), Q('box', [0.24, 0.015, 0.06], [0, 0.93, -0.3], 0xd0d4d8, { tag: 'gull' }),
    Q('cone', [0.015, 0.04], [0.09, 0.91, -0.3], GOLD, { rot: [0, 0, -Math.PI / 2], tag: 'gull' }),
  ] },
  // --- the comet ---
  cometrug: { r: 0.7, parts: [
    Q('cyl', [0.7, 0.7, 0.025], [0, 0.0125, 0], NAVY), Q('tor', [0.66, 0.02], [0, 0.025, 0], GOLD), Q('cyl', [0.18, 0.18, 0.03], [0.1, 0.02, -0.05], STAR),
    ...STARS(0.45, 0.03, 7, 0.045), ...STARS(0.27, 0.03, 4, 0.03).map((p, i) => ({ ...p, at: [p.at[0] - 0.05, p.at[1], p.at[2] + (i % 2) * 0.1] })),
    ...[0.08, 0.15, 0.22].map((d, i) => Q('box', [0.22 - i * 0.05, 0.028, 0.03], [-0.08 - d, 0.022, 0.08 + d * 0.8], 0xaab8f0, { rot: [0, 0.65, 0] })),
  ] },
  cometmobile: { r: 0.35, toy: 'mobile', pivots: { spin: [0, 1.1, 0] }, parts: [
    Q('cyl', [0.22, 0.26, 0.05], [0, 0.025, 0], NAVY), Q('cyl', [0.025, 0.025, 1.12], [0, 0.6, 0], GOLD), Q('sph', [0.05], [0, 1.18, 0], STAR),
    Q('box', [0.7, 0.02, 0.02], [0, 1.1, 0], GOLD, { tag: 'spin' }), Q('box', [0.02, 0.02, 0.5], [0, 1.1, 0], GOLD, { tag: 'spin' }),
    ...[[0.34, 0, 0.18, 0xe8784a], [-0.34, 0, 0.12, BLUE], [0, 0.24, 0.1, GREEN], [0, -0.24, 0.08, STAR]].flatMap(([x, z, y, c]) => [
      Q('cyl', [0.005, 0.005, y + 0.12], [x, 1.1 - (y + 0.12) / 2, z], CREAM, { tag: 'spin' }), Q('sph', [0.07], [x, 0.92 - y, z], c, { tag: 'spin' })]),
    Q('tor', [0.11, 0.012], [0.34, 0.8, 0], 0xf0d0a0, { rot: [0.4, 0, 0.3], tag: 'spin' }),
  ] },
  cometglobe: { r: 0.3, toy: 'globe', pivots: { globe: [0, 0.48, 0] }, parts: [
    Q('cyl', [0.14, 0.2, 0.06], [0, 0.03, 0], DARK), Q('cyl', [0.03, 0.04, 0.2], [0, 0.15, 0], GOLD),
    Q('arc', [0.25, 0.015, Math.PI * 1.2], [0, 0.48, 0], GOLD, { rot: [0, 0, 0.4] }),
    Q('sph', [0.22], [0, 0.48, 0], 0x4a9ad8, { tag: 'globe' }),
    ...[[0.4, 0.2, 0.12], [2.2, -0.1, 0.1], [3.6, 0.35, 0.08], [5.0, -0.3, 0.09], [1.3, -0.45, 0.06]].map(([a, h, r]) => Q('sph', [r], [Math.cos(a) * 0.2, 0.48 + h * 0.3, Math.sin(a) * 0.2], GREEN, { s: [1, 0.8, 1], tag: 'globe' })),
    Q('sph', [0.06], [0, 0.69, 0], WHITE, { s: [1.4, 0.4, 1.4], tag: 'globe' }),
  ] },
  cometrocket: { r: 0.42, parts: [
    Q('cyl', [0.3, 0.32, 0.8], [0, 0.48, 0], WHITE), Q('cone', [0.3, 0.42], [0, 1.09, 0], RED), Q('sph', [0.04], [0, 1.31, 0], GOLD),
    Q('tor', [0.31, 0.03], [0, 0.82, 0], RED), Q('cylz', [0.11, 0.11, 0.04], [0, 0.66, 0.29], 0x9ad0ee), Q('ring', [0.11, 0.025], [0, 0.66, 0.31], GOLD),
    Q('cylz', [0.15, 0.15, 0.04], [0, 0.22, 0.3], INK, { s: [1, 1.3, 1] }),
    ...round(3, (a) => Q('box', [0.04, 0.34, 0.24], [Math.sin(a + Math.PI) * 0.34, 0.2, Math.cos(a + Math.PI) * 0.34], RED, { rot: [0, a + Math.PI, 0] })),
    Q('cone', [0.2, 0.12], [0, 0.04, 0], 0xf2a03a, { rot: [Math.PI, 0, 0] }), ...STARS(0.33, 0.48, 6, 0.03).map((p) => ({ ...p, at: [p.at[0], 0.4 + p.at[0] * 0.3, p.at[2]], s: [1, 1, 1] })),
  ] },
  cometdome: { r: 0.6, toy: 'dome', pivots: { dome: [0, 0.6, 0] }, parts: [
    Q('cyl', [0.5, 0.54, 0.6], [0, 0.3, 0], 0xd8d4e8), Q('box', [0.24, 0.36, 0.03], [0, 0.2, 0.52], NAVY), Q('tor', [0.5, 0.03], [0, 0.6, 0], GOLD),
    ...STARS(0.53, 0.42, 9, 0.035).map((p) => ({ ...p, s: [1, 1, 0.3], glow: 0xffe27a })),
    Q('sph', [0.5], [0, 0.6, 0], 0xb8c0e0, { s: [1, 0.9, 1], tag: 'dome' }), Q('box', [0.16, 0.5, 0.82], [0, 0.82, 0], NAVY, { tag: 'dome' }),
    Q('cyl', [0.06, 0.08, 0.5], [0, 0.98, 0.32], GOLD, { rot: [0.8, 0, 0], tag: 'dome' }), Q('sph', [0.05], [0, 1.15, 0.5], STAR, { tag: 'dome', glow: 0xfff0a0 }),
  ] },
  // --- the tune ---
  tunedrum: { r: 0.3, toy: 'drum', pivots: { sticks: [0, 0.37, 0] }, parts: [
    Q('cyl', [0.26, 0.26, 0.3], [0, 0.17, 0], RED), Q('cyl', [0.255, 0.255, 0.012], [0, 0.325, 0], WHITE), Q('cyl', [0.255, 0.255, 0.012], [0, 0.015, 0], WHITE),
    Q('tor', [0.265, 0.02], [0, 0.32, 0], GOLD), Q('tor', [0.265, 0.02], [0, 0.02, 0], GOLD),
    ...round(8, (a) => Q('box', [0.015, 0.3, 0.015], [Math.cos(a) * 0.265, 0.17, Math.sin(a) * 0.265], GOLD, { rot: [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5] })),
    ...[-0.5, 0.5].flatMap((ry) => [Q('cylx', [0.012, 0.012, 0.36], [0, 0.37, ry * 0.12], 0xe8c890, { rot: [0, ry, 0], tag: 'sticks' }),
      Q('sph', [0.025], [Math.cos(ry) * 0.18, 0.37, ry * 0.12 - Math.sin(ry) * 0.18], 0xe8c890, { tag: 'sticks' })]),
  ] },
  tunestand: { r: 0.3, parts: [
    ...round(3, (a) => Q('cyl', [0.012, 0.012, 0.36], [Math.cos(a) * 0.1, 0.12, Math.sin(a) * 0.1], INK, { rot: [Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9] })),
    Q('cyl', [0.016, 0.016, 0.8], [0, 0.6, 0], INK), Q('box', [0.5, 0.36, 0.02], [0, 1.0, 0.02], INK, { rot: [-0.3, 0, 0] }), Q('box', [0.5, 0.04, 0.06], [0, 0.82, 0.08], INK),
    ...[-0.11, 0.11].map((x) => Q('box', [0.21, 0.29, 0.005], [x, 1.01, 0.04], WHITE, { rot: [-0.3, 0, 0] })),
    ...[0.08, 0, -0.08].flatMap((dy) => [-0.17, -0.08, 0.05, 0.14].map((x, i) => Q('sph', [0.014], [x, 1.02 + dy + (i % 2) * 0.02, 0.06 - dy * 0.3], INK, { s: [1.3, 1, 0.4] }))),
  ] },
  tunebox: { r: 0.3, toy: 'box', pivots: { lid: [0, 0.2, -0.14], dancer: [0, 0.2, 0] }, parts: [
    Q('box', [0.36, 0.18, 0.28], [0, 0.1, 0], PINK), Q('box', [0.38, 0.02, 0.3], [0, 0.01, 0], GOLD), Q('box', [0.38, 0.02, 0.3], [0, 0.19, 0], GOLD),
    Q('box', [0.1, 0.06, 0.005], [0, 0.1, 0.142], CREAM), Q('cylx', [0.012, 0.012, 0.08], [0.21, 0.1, 0], GOLD), Q('box', [0.02, 0.07, 0.02], [0.25, 0.1, 0], GOLD),
    Q('box', [0.36, 0.04, 0.28], [0, 0.22, 0], PINK, { tag: 'lid' }), Q('sph', [0.03], [0, 0.245, 0], GOLD, { tag: 'lid', s: [1, 0.4, 1] }),
    Q('cyl', [0.06, 0.06, 0.01], [0, 0.205, 0], 0xe8e0f0, { tag: 'dancer' }), Q('sph', [0.035], [0, 0.24, 0], WHITE, { s: [0.8, 1.1, 0.8], tag: 'dancer' }),
    Q('sph', [0.028], [0, 0.29, 0], WHITE, { tag: 'dancer' }), ...[-0.017, 0.017].map((x) => Q('cone', [0.01, 0.022], [x, 0.316, 0], WHITE, { tag: 'dancer' })),
    Q('cone', [0.03, 0.04], [0, 0.22, 0], PINK, { tag: 'dancer' }),
  ] },
  tunepiano: { r: 0.55, toy: 'piano', pivots: { keys: [0, 0.46, 0.16] }, parts: [
    Q('box', [0.9, 0.5, 0.36], [0, 0.55, -0.05], INK), Q('box', [0.9, 0.06, 0.2], [0, 0.44, 0.12], INK), Q('box', [0.86, 0.3, 0.02], [0, 0.95, -0.15], INK),
    ...[-0.4, 0.4].map((x) => Q('box', [0.06, 0.32, 0.06], [x, 0.16, 0.12], INK)), Q('box', [0.06, 0.04, 0.08], [0, 0.04, 0.0], GOLD),
    Q('box', [0.8, 0.03, 0.16], [0, 0.48, 0.15], WHITE, { tag: 'keys' }),
    ...[-0.33, -0.24, -0.1, -0.01, 0.08, 0.22, 0.31].map((x) => Q('box', [0.04, 0.03, 0.09], [x, 0.505, 0.12], INK, { tag: 'keys' })),
    Q('box', [0.3, 0.16, 0.02], [0, 0.88, -0.12], CREAM, { rot: [-0.2, 0, 0] }), Q('cyl', [0.03, 0.04, 0.08], [0.33, 0.84, -0.1], GOLD), Q('sph', [0.03], [0.33, 0.9, -0.1], 0xffe8a0),
  ] },
  tunerecord: { r: 0.45, toy: 'record', pivots: { disc: [0, 0.52, 0.02] }, parts: [
    Q('box', [0.6, 0.46, 0.46], [0, 0.23, 0], WOOD), Q('box', [0.62, 0.04, 0.48], [0, 0.48, 0], DARK), ...[-0.14, 0.14].map((x) => Q('box', [0.24, 0.3, 0.01], [x, 0.24, 0.235], DARK)),
    ...[-0.14, 0.14].map((x) => Q('sph', [0.02], [x * 0.2, 0.26, 0.245], GOLD)),
    Q('cyl', [0.2, 0.2, 0.02], [0, 0.52, 0.02], INK, { tag: 'disc' }), Q('cyl', [0.06, 0.06, 0.024], [0, 0.522, 0.02], RED, { tag: 'disc' }), Q('box', [0.02, 0.026, 0.05], [0.03, 0.524, 0.02], GOLD, { tag: 'disc' }),
    Q('cyl', [0.03, 0.03, 0.06], [0.24, 0.53, -0.16], GOLD), Q('box', [0.03, 0.02, 0.26], [0.2, 0.56, -0.05], GOLD, { rot: [0, 0.5, 0] }),
    Q('cyl', [0.03, 0.03, 0.4], [-0.2, 0.7, -0.15], GOLD), Q('cone', [0.2, 0.32], [-0.2, 0.98, -0.05], GOLD, { rot: [-0.9, 0, 0] }), Q('cylz', [0.15, 0.15, 0.01], [-0.2, 1.06, 0.07], 0x8a6a2a, { rot: [-0.9, 0, 0] }),
  ] },
  // --- the playroom ---
  playblocks: { r: 0.4, parts: [
    ...[[-0.16, 0.08, 0, RED, 0.2], [0.08, 0.08, 0.04, BLUE, -0.15], [0.3, 0.08, -0.08, GREEN, 0.4], [-0.04, 0.24, 0.02, GOLD, 0.1], [0.2, 0.24, -0.02, PINK, -0.3], [0.08, 0.4, 0, 0x9a6ad8, 0.2]]
      .flatMap(([x, y, z, c, ry]) => [Q('box', [0.16, 0.16, 0.16], [x, y, z], c, { rot: [0, ry, 0] }), Q('box', [0.1, 0.1, 0.005], [x + Math.sin(ry) * 0.081, y, z + Math.cos(ry) * 0.081], CREAM, { rot: [0, ry, 0] })]),
    Q('tent', [0.16, 0.14, 0.16], [-0.24, 0.07, 0.24], GOLD, { rot: [0, 0.6, 0] }), Q('cyl', [0.07, 0.07, 0.16], [0.36, 0.08, 0.22], RED),
  ] },
  playtop: { r: 0.25, toy: 'top', pivots: { top: [0, 0, 0] }, parts: [
    Q('cone', [0.2, 0.22], [0, 0.13, 0], RED, { rot: [Math.PI, 0, 0], tag: 'top' }), Q('cyl', [0.2, 0.2, 0.06], [0, 0.27, 0], GOLD, { tag: 'top' }),
    Q('cyl', [0.18, 0.2, 0.06], [0, 0.32, 0], BLUE, { tag: 'top' }), Q('cyl', [0.025, 0.025, 0.16], [0, 0.42, 0], WOOD, { tag: 'top' }), Q('sph', [0.04], [0, 0.5, 0], RED, { tag: 'top' }),
    ...round(6, (a) => Q('sph', [0.03], [Math.cos(a) * 0.2, 0.27, Math.sin(a) * 0.2], WHITE, { s: [1, 0.6, 1], tag: 'top' })),
    Q('cyl', [0.12, 0.12, 0.005], [0.22, 0.003, 0.1], 0xe8e0f0),
  ] },
  playhorse: { r: 0.5, toy: 'horse', pivots: { rock: [0, 0, 0] }, parts: [
    ...[-0.13, 0.13].map((z) => Q('arc', [1.0, 0.025, 0.9], [0, 1.02, z], 0xc83a2a, { tag: 'rock' })),
    ...[-0.25, 0.25].flatMap((x) => [-0.12, 0.12].map((z) => Q('cyl', [0.025, 0.025, 0.3], [x, 0.2, z], WOOD, { rot: [z > 0 ? 0.3 : -0.3, 0, 0], tag: 'rock' }))),
    Q('sph', [0.16], [0, 0.42, 0], CREAM, { s: [1.9, 1, 1], tag: 'rock' }), Q('box', [0.24, 0.04, 0.3], [-0.02, 0.56, 0], RED, { tag: 'rock' }),
    Q('cyl', [0.07, 0.09, 0.26], [0.26, 0.58, 0], CREAM, { rot: [0, 0, -0.5], tag: 'rock' }), Q('sph', [0.09], [0.36, 0.72, 0], CREAM, { s: [1.5, 1, 0.9], tag: 'rock' }),
    ...[-0.04, 0.04].map((z) => Q('cone', [0.025, 0.07], [0.31, 0.83, z], CREAM, { tag: 'rock' })), ...[-0.05, 0.05].map((z) => Q('sph', [0.015], [0.42, 0.75, z], INK, { tag: 'rock' })),
    Q('box', [0.24, 0.12, 0.03], [0.18, 0.7, 0], 0x8a5a2a, { rot: [0, 0, -0.6], tag: 'rock' }), Q('cone', [0.05, 0.22], [-0.33, 0.44, 0], 0x8a5a2a, { rot: [0, 0, 2.2], tag: 'rock' }),
    Q('cylz', [0.012, 0.012, 0.22], [0.3, 0.66, 0], GOLD, { tag: 'rock' }),
  ] },
  playtent: { r: 0.58, parts: [
    Q('tent', [0.9, 0.75, 0.9], [0, 0.375, 0], 0xf2d06a), ...[-0.2, 0.2].map((x) => Q('box', [0.12, 0.8, 0.92], [x, 0.37, 0], RED, { s: [1, 1, 1], rot: [0, 0, x > 0 ? -0.55 : 0.55] })),
    Q('tent', [0.42, 0.42, 0.02], [0, 0.21, 0.455], INK), Q('box', [0.06, 0.3, 0.02], [-0.22, 0.2, 0.47], 0xf2d06a, { rot: [0, 0, 0.5] }),
    Q('cyl', [0.012, 0.012, 0.3], [0, 0.88, 0.4], DARK), Q('box', [0.16, 0.08, 0.01], [0.08, 0.98, 0.4], BLUE), Q('cyl', [0.2, 0.2, 0.01], [0.12, 0.005, 0.56], 0x7ac0e0),
  ] },
  playtrain: { r: 0.66, toy: 'train', pivots: { train: [0, 0, 0] }, parts: [
    Q('tor', [0.52, 0.06], [0, 0.012, 0], 0x8aa870, { s: [1, 0.15, 1] }), Q('tor', [0.47, 0.01], [0, 0.03, 0], 0x9aa0a8), Q('tor', [0.57, 0.01], [0, 0.03, 0], 0x9aa0a8),
    ...round(16, (a) => Q('box', [0.15, 0.015, 0.035], [Math.cos(a) * 0.52, 0.02, Math.sin(a) * 0.52], DARK, { rot: [0, -a, 0] })),
    Q('box', [0.28, 0.2, 0.2], [0, 0.1, 0], CREAM), Q('tent', [0.32, 0.12, 0.24], [0, 0.26, 0], RED, { rot: [0, Math.PI / 2, 0] }), Q('box', [0.08, 0.12, 0.01], [0, 0.07, 0.1], BLUE),
    Q('cone', [0.08, 0.24], [0.26, 0.12, -0.24], GREEN), Q('cone', [0.06, 0.18], [-0.24, 0.09, 0.26], GREEN),
    ...TRAIN_CAR(0, RED, true), ...TRAIN_CAR(-0.42, BLUE, false), ...TRAIN_CAR(-0.84, GOLD, false),
  ] },
}));
export const SHOP_DEN_PARTS = Object.freeze(Object.fromEntries(Object.entries(SHOP_DEN_LOOKS).map(([id, l]) => [id, l.parts.length])));
/** the ten that do something on E (the star mobile only turns by itself) */
export const SHOP_DEN_TOYS = Object.freeze(Object.keys(SHOP_DEN_LOOKS).filter((id) => SHOP_DEN_LOOKS[id].toy && SHOP_DEN_LOOKS[id].toy !== 'mobile'));

/** @typedef {{ kind: string, pivots: Record<string, THREE.Group>, glows: THREE.MeshStandardMaterial[], on: boolean, t: number, v: number }} ToyState */

/** One piece, stood at a spot: { mesh, collider, perch? }; a toy's mesh carries userData.shopToy and is never merged (it moves). */
/** @param {ShopLook} look @param {{ x: number, z: number }} spot */
export function buildShopLook(look, spot) {
  const g = new THREE.Group();
  /** @type {Record<string, THREE.Group>} */ const pivots = {};
  for (const [name, at] of Object.entries(look.pivots ?? {})) { const p = new THREE.Group(); p.position.set(at[0], at[1], at[2]); p.name = name; pivots[name] = p; g.add(p); }
  /** @type {THREE.MeshStandardMaterial[]} */ const glows = [];
  for (const p of look.parts) {
    const mat = litMaterial(p.colour);
    if (p.glow) { mat.emissive.setHex(p.glow); mat.emissiveIntensity = 0; glows.push(mat); }
    const m = new THREE.Mesh(GEO[p.shape](p.size), mat);
    const pivot = p.tag ? pivots[p.tag] : null;
    m.position.set(p.at[0] - (pivot?.position.x ?? 0), p.at[1] - (pivot?.position.y ?? 0), p.at[2] - (pivot?.position.z ?? 0));
    if (p.rot) m.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
    if (p.s) m.scale.set(p.s[0], p.s[1], p.s[2]);
    (pivot ?? g).add(m);
  }
  g.position.set(spot.x, 0, spot.z);
  if (look.toy) {
    g.userData.noMerge = true; // (it moves: game/denlive.js's merge would weld its turning parts to the rest)
    g.userData.shopToy = /** @type {ToyState} */ ({ kind: look.toy, pivots, glows, on: false, t: 0, v: 0 });
  }
  return { mesh: g, collider: { x: spot.x, z: spot.z, r: look.r }, ...(look.perch ? { perch: { x: spot.x, z: spot.z, y: look.perch, kind: /** @type {'furniture'} */ ('furniture') } } : {}) };
}
const make = (/** @type {string} */ id) => (/** @type {{ x: number, z: number }} */ spot) => buildShopLook(SHOP_DEN_LOOKS[id], spot);
export const SHOP_DEN_BUILDERS = Object.freeze(Object.fromEntries(Object.keys(SHOP_DEN_LOOKS).map((id) => [id, make(id)])));

// --- the toys ---
// How long a press keeps each going (seconds), and the line that offers it (on, then off for the two that switch).
/** @type {Record<string, { run: number, line: () => string, off?: () => string }>} */
const TOYS = {
  lamp: { run: 0, line: () => phrase('denshop.lamp'), off: () => phrase('denshop.lamp.off') }, seat: { run: 0, line: () => phrase('denshop.seat'), off: () => phrase('denshop.seat.shut') },
  wheel: { run: 4, line: () => phrase('denshop.wheel') }, globe: { run: 5, line: () => phrase('denshop.globe') }, dome: { run: 3, line: () => phrase('denshop.dome') },
  drum: { run: 1.2, line: () => phrase('denshop.drum') }, box: { run: 8, line: () => phrase('denshop.box') }, piano: { run: 3, line: () => phrase('denshop.piano') },
  record: { run: 10, line: () => phrase('denshop.record') }, top: { run: 6, line: () => phrase('denshop.top') }, horse: { run: 4, line: () => phrase('denshop.horse') }, train: { run: 9, line: () => phrase('denshop.train') },
};
const REACH = 0.9; // beyond the piece's own collider

/** The toys standing in the room now (the den's pieces are its scene's own children; a re-placed one is found next time). @param {THREE.Object3D} scene */
const toysIn = (scene) => scene.children.filter((c) => c.userData.shopToy);
/** @param {THREE.Object3D} m */
const stateOf = (m) => /** @type {ToyState} */ (m.userData.shopToy);
/** The toy the cat is beside, or null. @param {THREE.Object3D} scene @param {{ x: number, z: number } | null | undefined} pos */
export function nearestShopToy(scene, pos) {
  if (!pos) return null;
  /** @type {THREE.Object3D | null} */ let best = null; let bestD = Infinity;
  for (const m of toysIn(scene)) {
    const s = stateOf(m);
    if (!TOYS[s.kind]) continue;
    const id = Object.keys(SHOP_DEN_LOOKS).find((k) => SHOP_DEN_LOOKS[k].toy === s.kind);
    const d = Math.hypot(m.position.x - pos.x, m.position.z - pos.z) - (id ? SHOP_DEN_LOOKS[id].r : 0.4);
    if (d < REACH && d < bestD) { best = m; bestD = d; }
  }
  return best;
}
/** Start (or switch) a toy. @param {ToyState} s @param {import('../types/net.js').AudioApi | null | undefined} audio */
export function pressShopToy(s, audio) {
  const spec = TOYS[s.kind];
  if (spec.run === 0) s.on = !s.on;
  else { s.on = true; s.t = spec.run; s.v = 1; }
  if (s.kind === 'drum') audio?.landThump?.(); else if (s.kind === 'seat' && s.on) audio?.peep?.(); else audio?.findChime?.();
}

/** Move one toy along by dt (gentler and smaller with reduced motion). @param {ToyState} s @param {number} dt @param {number} t @param {boolean} calm @param {import('../types/net.js').AudioApi | null | undefined} audio */
export function stepShopToy(s, dt, t, calm, audio) {
  const k = calm ? 0.4 : 1, p = s.pivots;
  const run = s.t > 0 ? Math.min(1, s.t / 1.5) : 0; // eases out over the last second and a half
  const before = s.t;
  s.t = Math.max(0, s.t - dt);
  const ease = (/** @type {number} */ cur, /** @type {number} */ to, /** @type {number} */ rate) => cur + (to - cur) * Math.min(1, dt * rate);
  switch (s.kind) {
    case 'lamp':
      for (const m of s.glows) m.emissiveIntensity = ease(m.emissiveIntensity, s.on ? 0.9 : 0, 4);
      if (p.tail) p.tail.rotation.y = s.on ? Math.sin(t * 4) * 0.35 * k : ease(p.tail.rotation.y, 0, 3);
      break;
    case 'seat':
      if (p.shutL) p.shutL.rotation.y = ease(p.shutL.rotation.y, s.on ? -1.9 : 0, 3);
      if (p.shutR) p.shutR.rotation.y = ease(p.shutR.rotation.y, s.on ? 1.9 : 0, 3);
      if (p.gull) { p.gull.visible = s.on; p.gull.position.x = Math.sin(t * 0.5) * 0.25 * k; p.gull.position.y = 0.9 + Math.sin(t * 2) * 0.03 * k; }
      break;
    case 'mobile': if (p.spin) p.spin.rotation.y += dt * 0.3 * (calm ? 0 : 1); break;
    case 'wheel': if (p.wheel) p.wheel.rotation.z += dt * 5 * run * k; break;
    case 'globe': if (p.globe) p.globe.rotation.y += dt * 7 * run * k; break;
    case 'top':
      if (p.top) { p.top.rotation.y += dt * 18 * run * k; p.top.rotation.z = s.t > 0 ? Math.sin(t * 6) * 0.08 * (1 - run) : ease(p.top.rotation.z, 0.25, 4); }
      if (p.top && s.t === 0 && before === 0 && !s.on) p.top.rotation.z = 0; // (never pressed: it stands upright)
      break;
    case 'horse': if (p.rock) p.rock.rotation.z = Math.sin(t * 3.2) * 0.18 * run * k; break;
    case 'train': if (p.train) p.train.rotation.y += dt * 1.6 * run * k; break;
    case 'record': if (p.disc) p.disc.rotation.y += dt * 3.5 * run * k; break;
    case 'dome':
      if (p.dome) p.dome.rotation.y = ease(p.dome.rotation.y, s.on ? Math.round(p.dome.rotation.y / (Math.PI / 2) + (s.t > 0 && before === TOYS.dome.run ? 1 : 0)) * (Math.PI / 2) : 0, 2);
      for (const m of s.glows) m.emissiveIntensity = ease(m.emissiveIntensity, s.on ? 0.8 : 0, 2);
      break;
    case 'drum': if (p.sticks) p.sticks.position.y = 0.37 + Math.abs(Math.sin(s.t * 10)) * 0.06 * run * k; break;
    case 'box':
      if (p.lid) p.lid.rotation.x = ease(p.lid.rotation.x, s.t > 0 ? -1.6 : 0, 3);
      if (p.dancer) { p.dancer.rotation.y += dt * 2.5 * run * k; p.dancer.position.y = 0.2 + (s.t > 0 ? 0.03 : 0); }
      break;
    case 'piano': if (p.keys) p.keys.rotation.x = s.t > 0 ? Math.sin(t * 9) * 0.04 * k : 0; break;
  }
  // a tune for the music box, the piano and the record player: a soft chime on the beat while it plays
  if ((s.kind === 'box' || s.kind === 'piano' || s.kind === 'record') && s.t > 0 && Math.floor(before / 0.8) !== Math.floor(s.t / 0.8)) audio?.findChime?.();
}

/** The den's life with its shop toys added: a prompt beside one, E to start it, and every toy moved each frame.
 * @template {{ update(dt: number, t: number, pos: unknown, ...rest: unknown[]): void, promptAt?(pos: { x: number, z: number } | null | undefined): string | null, interact?(): unknown }} L
 * @param {L} life @param {THREE.Object3D} scene @param {{ audio?: import('../types/net.js').AudioApi | null, reducedMotion?: boolean } | undefined} ctx */
export function withShopToys(life, scene, ctx) {
  /** @type {THREE.Object3D | null} */ let offer = null;
  return {
    ...life,
    promptAt(/** @type {{ x: number, z: number } | null | undefined} */ pos) {
      const own = life.promptAt?.(pos) ?? null;
      offer = own ? null : nearestShopToy(scene, pos);
      if (!offer) return own;
      const s = stateOf(offer), spec = TOYS[s.kind];
      return (s.on && spec.off ? spec.off : spec.line)();
    },
    interact() {
      if (!offer) return life.interact?.();
      pressShopToy(stateOf(offer), ctx?.audio);
      return null;
    },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown} */ pos, /** @type {unknown[]} */ ...rest) {
      life.update(dt, t, pos, ...rest);
      const d = Number.isFinite(dt) && dt > 0 ? Math.min(dt, 0.1) : 0;
      for (const m of toysIn(scene)) stepShopToy(stateOf(m), d, t, !!ctx?.reducedMotion, ctx?.audio);
    },
  };
}
