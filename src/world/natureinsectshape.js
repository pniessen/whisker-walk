// =============================================================================
// THE NATURE KIT, INSECTS (shape): butterflies with real wing shapes (a forewing with a pointed tip, a rounder hindwing with a small tail, a dark margin, a
// lighter middle, a spot), dragonflies (a long banded body, big eyes, four narrow wings with a dark tip-mark) and bees (a fuzzy thorax, a striped abdomen, two
// small wings a side). Plain data, no THREE (like naturebirdshape.js, whose tube() it uses). Each insect is a body piece plus wing pieces, each wing hinged at its
// root on the body's z axis (the body faces +z, the wings lie flat in x/z), so naturebirds-style CPU writing can flap them: a wing is a smooth fan (a ring of
// outline, a ring inside it, a centre) with its own vertex colours, never a see-through layer.
// =============================================================================
import { tube, lerpHex } from './naturebirdshape.js';
import { normals, join, empty } from './gullshape.js';

/** @typedef {import('./gullshape.js').Mesh0} Mesh0 */
/** @typedef {{ mesh: { pos: Float32Array, nor: Float32Array, hex: number[], index: number[] }, side: number, pivot: number[], lag: number }} Wing */
/** @typedef {{ body: { pos: Float32Array, nor: Float32Array, hex: number[], index: number[] }, wings: Wing[], triangles: number }} InsectTemplate */
/** @typedef {'butterfly' | 'dragonfly' | 'bee'} InsectKind */

/** Colours a butterfly takes: [wing, margin, spot]. */
export const BUTTERFLY_COLOURS = Object.freeze([
  Object.freeze([0xe8742a, 0x2a1810, 0xf4efe0]), // orange with a dark margin and a pale spot (a tortoiseshell)
  Object.freeze([0xf3d84a, 0x6b5a1e, 0xe8742a]), // sulphur yellow
  Object.freeze([0x5b8fe0, 0x23283a, 0xf4efe0]), // blue
  Object.freeze([0xf5f3ea, 0x23201c, 0x23201c]), // white, with a dark tip (a cabbage white)
  Object.freeze([0x2b2420, 0xd8402a, 0xf4efe0]), // dark with a red band (an admiral)
]);
export const INSECT_KINDS = Object.freeze(['butterfly', 'dragonfly', 'bee']);

/** Outlines of one (right) wing, [x outward, z forward] in metres for a butterfly of 0.2 m across. */
const FORE = [[0.004, 0.012], [0.04, 0.034], [0.075, 0.04], [0.092, 0.022], [0.095, 0.0], [0.085, -0.02], [0.05, -0.028], [0.012, -0.012]];
const HIND = [[0.004, -0.004], [0.03, 0], [0.062, -0.012], [0.078, -0.034], [0.07, -0.056], [0.057, -0.076], [0.04, -0.058], [0.012, -0.034]];
const DFORE = [[0.003, 0.012], [0.03, 0.016], [0.07, 0.011], [0.1, 0.004], [0.108, -0.003], [0.1, -0.01], [0.06, -0.012], [0.015, -0.008]];
const DHIND = [[0.003, 0.0], [0.03, 0.006], [0.065, 0.007], [0.096, 0.0], [0.1, -0.007], [0.09, -0.016], [0.05, -0.017], [0.012, -0.011]];
const BWING = [[0.002, 0.006], [0.012, 0.012], [0.026, 0.01], [0.034, 0.0], [0.03, -0.01], [0.016, -0.012], [0.004, -0.006]];

/** One round of corner cutting: the outline's points become twice as many and its corners round off (the root stays near the body). */
function chaikin(/** @type {number[][]} */ p) {
  const out = /** @type {number[][]} */ ([]);
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
  }
  return out;
}
/**
 * A wing as a smooth fan: outline ring, a ring 62 % of the way in, and the middle; `rings` is [outline, middle ring, middle] colours. Right-hand (x > 0); `side` -1 mirrors it.
 * @param {number[][]} outline @param {number} side @param {number[]} tones @param {number} k size
 */
function fan(rough, side, tones, k, spot = /** @type {number[] | null} */ (null), spotColour = 0) {
  const outline = chaikin(rough), m = empty(), n = outline.length;
  let cx = 0, cz = 0;
  for (const [x, z] of outline) { cx += x / n; cz += z / n; }
  const put = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ hex, y = 0) => { m.pos.push(side * x * k, y * k, z * k); m.hex.push(hex); };
  for (const [x, z] of outline) put(x, z, tones[0]);
  for (const [x, z] of outline) put(cx + (x - cx) * 0.62, cz + (z - cz) * 0.62, tones[1], 0.0012);
  put(cx * 0.8, cz, tones[2], 0.002);
  const c = 2 * n;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    m.index.push(i, j, n + i, j, n + j, n + i, n + i, n + j, c);
  }
  if (spot) {
    const b = m.pos.length / 3;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; put(spot[0] + Math.cos(a) * spot[2], spot[1] + Math.sin(a) * spot[2], spotColour, 0.003); }
    put(spot[0], spot[1], spotColour, 0.0035);
    for (let i = 0; i < 6; i++) m.index.push(b + i, b + ((i + 1) % 6), b + 6);
  }
  if (side < 0) for (let t = 0; t < m.index.length; t += 3) { const q = m.index[t + 1]; m.index[t + 1] = m.index[t + 2]; m.index[t + 2] = q; }
  return m;
}
/** Wing triangles all face up (+y), whichever side: turn any that face down. */
function faceUp(/** @type {Mesh0} */ m) {
  for (let t = 0; t < m.index.length; t += 3) {
    const [a, b, c] = [m.index[t] * 3, m.index[t + 1] * 3, m.index[t + 2] * 3];
    const ny = (m.pos[b + 2] - m.pos[a + 2]) * (m.pos[c] - m.pos[a]) - (m.pos[b] - m.pos[a]) * (m.pos[c + 2] - m.pos[a + 2]);
    if (ny < 0) { const q = m.index[t + 1]; m.index[t + 1] = m.index[t + 2]; m.index[t + 2] = q; }
  }
  return m;
}
const packed = (/** @type {Mesh0} */ m) => ({ pos: new Float32Array(m.pos), nor: normals(m.pos, m.index), hex: m.hex, index: m.index });
const wingOf = (/** @type {Mesh0} */ m, /** @type {number} */ side, /** @type {number[]} */ pivot, lag = 0) => ({ mesh: packed(faceUp(m)), side, pivot, lag });
const tally = (/** @type {Mesh0} */ b, /** @type {Wing[]} */ w) => b.index.length / 3 + w.reduce((n, x) => n + x.mesh.index.length / 3, 0);

function butterfly(/** @type {readonly number[]} */ c, /** @type {number} */ k) {
  const [main, edge, spot] = c, mid = lerpHex(main, edge, 0.22), light = lerpHex(main, 0xffffff, 0.22), dark = 0x2b2118;
  const body = tube([{ y: 0.004 * k, z: -0.05 * k, rx: 0.0012 * k, rn: 0.0012 * k }, { y: 0.004 * k, z: -0.03 * k, rx: 0.0042 * k, rn: 0.004 * k }, { y: 0.005 * k, z: 0.004 * k, rx: 0.0055 * k, rn: 0.0055 * k }, { y: 0.0055 * k, z: 0.022 * k, rx: 0.0045 * k, rn: 0.0045 * k }, { y: 0.0055 * k, z: 0.032 * k, rx: 0.0035 * k, rn: 0.0035 * k }], 5, dark);
  for (const s of [-1, 1]) join(body, { pos: [s * 0.002 * k, 0.007 * k, 0.03 * k, s * 0.004 * k, 0.007 * k, 0.03 * k, s * 0.03 * k, 0.014 * k, 0.074 * k], hex: [dark, dark, dark], index: [0, 1, 2] }); // an antenna
  const wings = [];
  for (const s of [1, -1]) {
    wings.push(wingOf(fan(FORE, s, [edge, mid, light], k, [0.063, 0.012, 0.007], spot), s, [s * 0.003 * k, 0.003 * k, 0.004 * k]));
    wings.push(wingOf(fan(HIND, s, [edge, mid, main], k), s, [s * 0.003 * k, 0.003 * k, -0.004 * k], 0.25));
  }
  const b = packed(body);
  return /** @type {InsectTemplate} */ ({ body: b, wings, triangles: tally({ pos: [], hex: [], index: b.index }, wings) });
}

function dragonfly(/** @type {readonly number[]} */ c, /** @type {number} */ k) {
  const [main, band, eye] = c, ab = (/** @type {number} */ z) => (Math.floor((z / k + 0.1) * 55) % 2 ? band : main);
  const body = tube([{ y: 0, z: -0.105 * k, rx: 0.0025 * k, rn: 0.0025 * k }, { y: 0, z: -0.06 * k, rx: 0.0035 * k, rn: 0.0035 * k }, { y: 0.001, z: 0.0 * k, rx: 0.0045 * k, rn: 0.0045 * k }, { y: 0.0035, z: 0.035 * k, rx: 0.0105 * k, rn: 0.011 * k }, { y: 0.004, z: 0.062 * k, rx: 0.0095 * k, rn: 0.0095 * k }, { y: 0.0035, z: 0.074 * k, rx: 0.006 * k, rn: 0.006 * k }], 6, (_x, _y, z) => (z > 0.03 * k ? lerpHex(main, 0x2b2118, 0.35) : ab(z)));
  for (const s of [-1, 1]) join(body, tube([{ y: 0.005 * k, z: 0.066 * k, rx: 0.0045 * k, rn: 0.0065 * k }, { y: 0.0058 * k, z: 0.072 * k, rx: 0.0068 * k, rn: 0.0075 * k }, { y: 0.005 * k, z: 0.078 * k, rx: 0.0042 * k, rn: 0.006 * k }], 6, eye, s * 0.0048 * k));
  const wings = [], glass = 0xbfd9e3, rim = 0x7f9aa8, tipMark = 0x3a2a1e;
  for (const s of [1, -1]) {
    wings.push(wingOf(fan(DFORE, s, [rim, glass, glass], k, [0.094, 0.0, 0.004], tipMark), s, [s * 0.004 * k, 0.007 * k, 0.04 * k]));
    wings.push(wingOf(fan(DHIND, s, [rim, glass, glass], k, [0.088, -0.003, 0.004], tipMark), s, [s * 0.004 * k, 0.007 * k, 0.028 * k], 0.5));
  }
  const b = packed(body);
  return /** @type {InsectTemplate} */ ({ body: b, wings, triangles: tally({ pos: [], hex: [], index: b.index }, wings) });
}

function bee(/** @type {readonly number[]} */ c, /** @type {number} */ k) {
  const [yellow, black, fur] = c, dark = lerpHex(black, 0x000000, 0.3);
  // [z, radius, colour] from the sting to the face: two stripes on the abdomen, a round furry thorax, a dark head
  const K = [[-0.036, 0.0015, black], [-0.033, 0.0065, black], [-0.028, 0.0095, yellow], [-0.022, 0.0105, black], [-0.016, 0.0105, yellow], [-0.01, 0.0095, black], [-0.005, 0.0082, fur], [0.001, 0.0095, fur], [0.007, 0.0118, fur], [0.014, 0.0118, fur], [0.02, 0.0092, fur], [0.025, 0.0078, dark], [0.031, 0.0078, dark], [0.035, 0.0045, dark]];
  const body = tube(K.map(([z, r], i) => ({ y: (i > 6 ? 0.0015 : 0) * k, z: z * k, rx: r * k, rn: r * k * 1.04 })), 8, (_x, _y, _z, i) => K[i][2]);
  const wings = [];
  for (const s of [1, -1]) {
    wings.push(wingOf(fan(BWING, s, [0xb9cbd0, 0xe6f0f2, 0xf2f8f9], k * 1.2), s, [s * 0.004 * k, 0.011 * k, 0.004 * k]));
    wings.push(wingOf(fan(BWING.map(([x, z]) => [x * 0.7, z * 0.8 - 0.004]), s, [0xb9cbd0, 0xe6f0f2, 0xf2f8f9], k * 1.2), s, [s * 0.004 * k, 0.011 * k, -0.002 * k], 0.5));
  }
  const b = packed(body);
  return /** @type {InsectTemplate} */ ({ body: b, wings, triangles: tally({ pos: [], hex: [], index: b.index }, wings) });
}

/**
 * One insect's pieces. `colours`: a butterfly [wing, margin, spot]; a dragonfly [body, band, eye]; a bee [stripe, black, fur]. `size` scales it (1: a butterfly 0.2 m across).
 * @param {InsectKind} kind @param {readonly number[] | undefined} colours @param {number} size
 * @returns {InsectTemplate}
 */
export function insectPieces(kind, colours, size = 1) {
  if (kind === 'dragonfly') return dragonfly(colours ?? [0x2e7fd4, 0x1c3b66, 0x3aa86a], size);
  if (kind === 'bee') return bee(colours ?? [0xf2b81c, 0x1e1a14, 0xc99a28], size * 2);
  return butterfly(colours ?? BUTTERFLY_COLOURS[0], size);
}
