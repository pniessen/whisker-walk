// The Odd Sock Mystery's shapes: low-poly pieces folded into one vertex-coloured mesh each (one draw), sharing nothing, so the
// host frees them at walk end. No text, no clock, no dice.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../../render/materials.js';
import { PORCH } from './layout.js';

const WOOL = 0xd64550, MUD = 0x7a4a2c, EARTH = 0x9a7650, DARK = 0x5a3e28, WOOD = 0xb08a62, PALE = 0xe8dcc4;
const _c = new THREE.Color();

/** One piece: `geo` turned, moved and tinted. @returns {THREE.BufferGeometry} */
function part(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ color, /** @type {number[]} */ at = [0, 0, 0], /** @type {number[]} */ rot = [0, 0, 0], /** @type {number[]} */ scale = [1, 1, 1]) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  g.deleteAttribute('uv');
  g.scale(scale[0], scale[1], scale[2]);
  g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2])));
  g.translate(at[0], at[1], at[2]);
  _c.set(color);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([_c.r, _c.g, _c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ color, /** @type {number[]} */ at = [0, 0, 0], /** @type {number[]} */ rot = [0, 0, 0]) => part(new THREE.BoxGeometry(w, h, d), color, at, rot);
const ball = (/** @type {number} */ r, /** @type {number} */ color, /** @type {number[]} */ at = [0, 0, 0], /** @type {number[]} */ scale = [1, 1, 1]) => part(new THREE.IcosahedronGeometry(r, 0), color, at, [0, 0, 0], scale);
const disc = (/** @type {number} */ r, /** @type {number} */ color, /** @type {number[]} */ at, /** @type {number[]} */ scale = [1, 1, 1]) => part(new THREE.CircleGeometry(r, 10).rotateX(-Math.PI / 2), color, at, [0, 0, 0], scale);
const rod = (/** @type {number} */ r, /** @type {number} */ len, /** @type {number} */ color, /** @type {number[]} */ at, /** @type {number[]} */ rot = [0, 0, 0]) => part(new THREE.CylinderGeometry(r, r, len, 6), color, at, rot);

/** @returns {THREE.Mesh} */
function mesh(/** @type {string} */ name, /** @type {THREE.BufferGeometry[]} */ parts, /** @type {boolean} */ casts = false) {
  const geo = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  const m = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true }));
  m.name = `sockStory:${name}`;
  m.castShadow = casts;
  m.userData.noCast = !casts;
  return m;
}

// ---- the washing line -------------------------------------------------------
export function lineMesh(/** @type {readonly { x: number, z: number }[]} */ posts, /** @type {number} */ y) {
  const [a, b] = posts, mid = (a.x + b.x) / 2, len = b.x - a.x;
  return mesh('line', [
    ...[a, b].map((p) => rod(0.06, y + 0.15, WOOD, [p.x, (y + 0.15) / 2, p.z])),
    box(len, 0.02, 0.02, PALE, [mid, y, a.z]),
    // the pegs, and the bare one the sock was taken from
    ...[0.2, 0.45, 0.62, 0.84].map((u) => box(0.04, 0.11, 0.04, WOOD, [a.x + len * u, y, a.z])),
    box(0.06, 0.14, 0.06, 0xe0a040, [a.x + len * 0.3, y - 0.01, a.z]),
  ], true);
}
const sockParts = (/** @type {number} */ color, /** @type {number} */ toe) => [
  rod(0.055, 0.22, color, [0, 0, 0]),
  rod(0.055, 0.13, color, [0, -0.11, 0.045], [Math.PI / 2, 0, 0]),
  rod(0.058, 0.04, toe, [0, -0.11, 0.115], [Math.PI / 2, 0, 0]),
  rod(0.058, 0.035, toe, [0, 0.11, 0]),
];
const SOCKS = Object.freeze([[0x4f86d0, 0xf0f0e8], [0x58a860, 0xf2cf4a], [0xf0a0c0, 0x7a4aa0]]);
export const sockMesh = (/** @type {number} */ i) => mesh(`sock${i + 1}`, sockParts(SOCKS[i % 3][0], SOCKS[i % 3][1]));
// the odd socks still pegged out
export function hungSock(/** @type {number} */ i, /** @type {{ x: number, z: number }} */ at, /** @type {number} */ y) {
  const looks = [[0xf2cf4a, 0x2a4a70], [0xe8e2d0, 0xd9573f], [0x8a6ac0, 0xf0f0e8]];
  const m = mesh(`hung${i}`, sockParts(looks[i][0], looks[i][1]), true);
  m.position.set(at.x, y - 0.14, at.z);
  m.rotation.y = Math.PI / 2;
  return m;
}

// ---- wool: the two kinds of end ---------------------------------------------
// Both start at x `u`. Nibbled: short square tooth steps, even. Torn: long loose wisps fanned wide.
const nibbled = (/** @type {number} */ u, /** @type {number} */ color) => [-0.102, -0.034, 0.034, 0.102].map((z, i) => box(i % 2 ? 0.04 : 0.13, 0.07, 0.048, color, [u + (i % 2 ? 0.02 : 0.065), 0, z]));
const torn = (/** @type {number} */ u, /** @type {number} */ color) => [[-0.06, -1.15, 0.24], [-0.03, -0.45, 0.34], [0, 0.1, 0.2], [0.03, 0.6, 0.36], [0.06, 1.25, 0.22]].map(([z, a, len]) => box(len, 0.022, 0.022, color, [u + (len / 2) * Math.cos(a), 0, z + (len / 2) * Math.sin(a)], [0, -a, 0]));

const STUBS = Object.freeze({ 'stub-dog': { torn: true, muddy: true }, 'stub-squirrel': { torn: false, muddy: false }, 'stub-mouse': { torn: false, muddy: true } });
const FRESH = 0xff5a66, BRIGHT = 0xff9aa0, CAKED = 0x3a2314, CLOD = 0x241308; // caked mud is far darker than the earth it lies on
/** A chunky stub of wool, three fat strands: muddy ones are dark with big clods, clean ones bright. The broken end shows the
 * wool's own red on all three (its inside), so only its shape says how it broke. */
export function stubMesh(/** @type {keyof typeof STUBS} */ id) {
  const look = STUBS[id], c = look.muddy ? CAKED : WOOL;
  return mesh(id, [
    ...[-0.056, 0, 0.056].map((z, i) => rod(0.036, 0.26, i === 1 ? (look.muddy ? MUD : BRIGHT) : c, [0, i === 1 ? 0.018 : 0, z], [0, 0, Math.PI / 2])),
    ...(look.torn ? torn(0.12, FRESH) : nibbled(0.12, FRESH)),
    // the cut-off end, where it was tied: the same on all three
    box(0.055, 0.1, 0.17, c, [-0.145, 0.008, 0]),
    ...(look.muddy ? [ball(0.07, CLOD, [-0.085, 0.045, 0.07], [1.2, 0.7, 1]), ball(0.06, CLOD, [0.035, 0.045, -0.075], [1.2, 0.7, 1]), ball(0.04, CLOD, [-0.04, 0.05, -0.04], [1.2, 0.6, 1])] : []),
  ].map((g) => g.scale(1.2, 1.2, 1.2).translate(0, 0.04, 0))); // big enough for a phone, and up out of the grass
}
// the thread left on the peg: it hangs to a cat's nose, and its end is nibbled
export function pegThread(/** @type {{ x: number, z: number }} */ at, /** @type {number} */ y) {
  return mesh('thread', [
    box(0.024, y - 0.36, 0.024, WOOL, [at.x, (y + 0.36) / 2, at.z]),
    ...[-0.036, -0.012, 0.012, 0.036].map((x, i) => box(0.022, i % 2 ? 0.03 : 0.07, 0.05, WOOL, [at.x + x, 0.36 - (i % 2 ? 0.015 : 0.035), at.z])),
  ]);
}

// ---- marks in the dirt -------------------------------------------------------
/** The sock's drag line: one unbroken smear, a little wavy, with a heap of dirt at its far end. */
export function dragMesh(/** @type {string} */ name, /** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) {
  const n = Math.max(6, Math.round(Math.hypot(to.x - from.x, to.z - from.z) / 0.45));
  const side = { x: -(to.z - from.z), z: to.x - from.x }, sl = Math.hypot(side.x, side.z) || 1;
  const at = (/** @type {number} */ i) => {
    const u = i / n, w = Math.sin(u * Math.PI * 3) * 0.22;
    return { x: from.x + (to.x - from.x) * u + (side.x / sl) * w, z: from.z + (to.z - from.z) * u + (side.z / sl) * w };
  };
  const parts = [];
  for (let i = 0; i < n; i++) {
    const a = at(i), b = at(i + 1);
    parts.push(box(Math.hypot(b.x - a.x, b.z - a.z) + 0.05, 0.006, 0.17, EARTH, [(a.x + b.x) / 2, 0.014, (a.z + b.z) / 2], [0, -Math.atan2(b.z - a.z, b.x - a.x), 0]));
  }
  parts.push(disc(0.3, EARTH, [to.x, 0.019, to.z]), ball(0.07, MUD, [to.x + 0.12, 0.04, to.z]), ball(0.045, MUD, [to.x - 0.1, 0.03, to.z + 0.13]));
  return mesh(name, parts);
}
// One animal's print: [x, z, radius] of its pads, toes toward +x.
const PRINTS = Object.freeze({
  dog: [[0, 0, 0.065], [0.085, -0.06, 0.028], [0.105, -0.02, 0.028], [0.105, 0.025, 0.028], [0.085, 0.065, 0.028]],
  squirrel: [[0, 0, 0.032], [0.06, -0.05, 0.013], [0.08, -0.018, 0.013], [0.08, 0.018, 0.013], [0.06, 0.05, 0.013], [-0.06, -0.025, 0.013], [-0.06, 0.025, 0.013]],
  mouse: [[0, 0, 0.018], [0.032, -0.022, 0.008], [0.042, 0, 0.008], [0.032, 0.022, 0.008]],
});
/** A few of one animal's prints, leaving `from` toward `to`. */
export function printsMesh(/** @type {keyof typeof PRINTS} */ who, /** @type {{ x: number, z: number }} */ from, /** @type {{ x: number, z: number }} */ to) {
  const d = Math.hypot(to.x - from.x, to.z - from.z) || 1, ux = (to.x - from.x) / d, uz = (to.z - from.z) / d;
  const parts = [disc(1, EARTH, [from.x + ux * 1.1, 0.008, from.z + uz * 1.1], [0.32, 1, 0.32])];
  for (let k = 0; k < 7; k++) {
    const along = 0.55 + k * (who === 'mouse' ? 0.28 : 0.36), off = k % 2 ? 0.09 : -0.09;
    for (const [px, pz, r] of PRINTS[who]) {
      parts.push(disc(r, 0x3e2c1c, [from.x + ux * (along + px) - uz * (off + pz), 0.021, from.z + uz * (along + px) + ux * (off + pz)]));
    }
  }
  return mesh(`prints:${who}`, parts);
}

// ---- the patches --------------------------------------------------------------
export const patchMesh = (/** @type {string} */ who, /** @type {{ x: number, z: number }} */ p) => mesh(`patch:${who}`, [
  disc(0.55, EARTH, [p.x, 0.012, p.z]), disc(0.36, 0x8a6844, [p.x + 0.06, 0.015, p.z - 0.04]),
]);
// the little stake her wool is hooked on
export const stakeMesh = (/** @type {string} */ who, /** @type {{ x: number, z: number }} */ p) => mesh(`stake:${who}`, [
  rod(0.03, 0.4, WOOD, [p.x - 0.32, 0.2, p.z]), ball(0.04, WOOL, [p.x - 0.32, 0.4, p.z]),
]);
// the long strand, still hanging while nobody has been
export const strandMesh = (/** @type {string} */ who, /** @type {{ x: number, z: number }} */ p) => mesh(`strand:${who}`, [
  box(0.4, 0.03, 0.03, WOOL, [p.x - 0.13, 0.33, p.z], [0, 0, -0.42]),
  box(0.45, 0.03, 0.03, WOOL, [p.x + 0.24, 0.13, p.z], [0, 0, -0.28]),
  box(0.2, 0.03, 0.03, WOOL, [p.x + 0.52, 0.045, p.z + 0.06], [0, 0.6, 0]),
]);

// the wool she has set down, a bright red tangle on the bare earth that shows from a way off (?cues=1)
export const woolPatchMesh = (/** @type {string} */ who, /** @type {{ x: number, z: number }} */ p) => mesh(`woolPatch:${who}`, [
  disc(0.42, WOOL, [p.x + 0.1, 0.03, p.z + 0.04]),
  ...[[0.2, 0.1], [-0.12, 0.2], [0.02, -0.22], [0.3, -0.14], [-0.24, -0.08]].map(([dx, dz], i) => ball(0.1, i % 2 ? 0xe86a70 : WOOL, [p.x + dx, 0.08, p.z + dz], [1.3, 0.6, 1.3])),
]);

// ---- the soft things, and the button -----------------------------------------
export const pompomMesh = () => mesh('pompom', [
  ball(0.075, 0xf6c04a), ...[[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -0.7, 0], [0, 0, 1], [0, 0, -1], [0.7, 0.7, 0.5], [-0.7, 0.6, -0.6]].map(([x, y, z]) => ball(0.038, 0xfbd978, [x * 0.065, y * 0.065, z * 0.065])),
]);
export const flannelMesh = () => mesh('flannel', [
  box(0.3, 0.04, 0.24, 0x3f78b0), box(0.14, 0.05, 0.1, 0x2f5f90, [0.06, 0.01, 0.04], [0, 0.5, 0]),
  disc(0.24, 0x7fb4d8, [0, -0.021, 0]), ...[[0.2, 0.06], [-0.19, -0.1], [-0.04, 0.17]].map(([x, z]) => ball(0.028, 0xbfe4ff, [x, 0.02, z], [1, 1.4, 1])),
]);
export const towelMesh = () => mesh('towel', [
  box(1.0, 0.09, 0.66, 0xe8604a), ...[-0.32, 0, 0.32].map((x) => box(0.12, 0.095, 0.665, PALE, [x, 0, 0])), box(0.5, 0.06, 0.6, 0xd04a38, [0.18, 0.07, 0.03], [0, 0.1, 0]),
]);
export const buttonMesh = () => mesh('button', [
  part(new THREE.CylinderGeometry(0.09, 0.09, 0.035, 12), 0x2f6fd0),
  ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([x, z]) => rod(0.015, 0.04, 0x16355f, [x * 0.027, 0.002, z * 0.027])),
]);

// ---- the porch -----------------------------------------------------------------
const posts = () => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => [PORCH.x + sx * (PORCH.w / 2 - 0.08), PORCH.z + sz * (PORCH.d / 2 - 0.08)]);
export const porchFrame = () => mesh('porch', [
  ...posts().map(([x, z]) => rod(0.07, PORCH.roof, DARK, [x, PORCH.roof / 2, z])),
  box(PORCH.w, PORCH.roof, 0.14, 0xd8c4a0, [PORCH.x, PORCH.roof / 2, PORCH.z - PORCH.d / 2 - 0.06]),
  ...[0.3, 0.65, 1.0].map((y) => box(PORCH.w, 0.03, 0.15, WOOD, [PORCH.x, y, PORCH.z - PORCH.d / 2 - 0.06])),
], true);
// the floor and the roof, each with its own material so they can be seen through while she is under them
export function porchFloor() {
  return mesh('porchFloor', [
    box(PORCH.w, 0.09, PORCH.d, WOOD, [PORCH.x, PORCH.deck, PORCH.z]),
    ...[-1.05, -0.35, 0.35, 1.05].map((x) => box(0.025, 0.1, PORCH.d, DARK, [PORCH.x + x, PORCH.deck, PORCH.z])),
    box(PORCH.w, 0.12, 0.05, PALE, [PORCH.x, PORCH.deck - 0.02, PORCH.z + PORCH.d / 2]),
  ], true);
}
export function porchRoof() {
  return mesh('porchRoof', [
    box(PORCH.w + 0.2, 0.07, PORCH.d + 0.1, 0x8a5a52, [PORCH.x, PORCH.roof - 0.02, PORCH.z]),
    ...[-1.2, -0.4, 0.4, 1.2].map((x) => box(0.04, 0.02, PORCH.d + 0.1, 0x6e443e, [PORCH.x + x, PORCH.roof + 0.025, PORCH.z])),
  ], true);
}
// the dark gap under the porch
export const shadeMesh = () => mesh('shade', [disc(1, 0x2a2018, [PORCH.x, 0.01, PORCH.z], [PORCH.w * 0.55, 1, PORCH.d * 0.62])]);
export function crackMesh(/** @type {{ x: number, z: number }} */ p, /** @type {number} */ y) {
  return mesh('crack', [box(0.09, 0.012, 0.5, 0x140e0a, [p.x, y, p.z]), box(0.05, 0.016, 0.16, 0x4f9ae8, [p.x, y, p.z + 0.04])]);
}
export function nestMesh(/** @type {{ x: number, z: number }} */ p) {
  return mesh('nest', [
    part(new THREE.TorusGeometry(0.28, 0.09, 5, 10).rotateX(Math.PI / 2), 0xc9a860, [p.x, 0.07, p.z]),
    disc(0.28, 0xdcc27e, [p.x, 0.03, p.z]),
  ]);
}
export function babyMesh(/** @type {number} */ i) {
  return mesh(`baby${i}`, [
    ball(0.055, 0xe8a8a0, [0, 0, 0], [1, 0.8, 1.4]), ball(0.04, 0xf0b8b0, [0, 0.012, 0.08]),
    ball(0.008, 0x2a2018, [-0.018, 0.03, 0.11]), ball(0.008, 0x2a2018, [0.018, 0.03, 0.11]),
  ]);
}
// the mouse, front toward +z, paws at y 0
export function mouseMesh() {
  return mesh('mouse', [
    ball(0.09, 0x9a929c, [0, 0.09, -0.02], [0.9, 0.9, 1.35]), ball(0.062, 0xa8a0aa, [0, 0.12, 0.12]),
    ball(0.016, 0xe07a8a, [0, 0.11, 0.185]), ball(0.012, 0x1c1410, [-0.03, 0.145, 0.165]), ball(0.012, 0x1c1410, [0.03, 0.145, 0.165]),
    ...[-1, 1].map((s) => ball(0.045, 0xe0a0a8, [s * 0.052, 0.19, 0.1], [1, 1, 0.3])),
    box(0.016, 0.016, 0.24, 0xe0a0a8, [0, 0.05, -0.24], [-0.15, 0, 0]),
  ], true);
}
// a strand on the way in, from the grass to under the porch floor
export function leadThread() {
  const z = PORCH.z + PORCH.d / 2;
  return mesh('leadThread', [[-0.5, 1.5, 0.5], [-0.15, 0.95, -0.6], [-0.3, 0.4, 0.45], [0.05, -0.15, -0.5]].map(([x, dz, a]) => box(0.028, 0.012, 0.62, WOOL, [PORCH.x + x + 0.4, 0.024, z + dz], [0, a, 0])));
}
export const shellsMesh = (/** @type {string} */ name, /** @type {readonly { x: number, z: number }[]} */ spots) => mesh(name, spots.flatMap((p) => [
  part(new THREE.SphereGeometry(0.07, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2), 0x9a6a38, [p.x, 0.015, p.z], [0.3, 0, 0.2]),
  part(new THREE.SphereGeometry(0.05, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2), 0xd8b880, [p.x + 0.13, 0.012, p.z + 0.07], [2.6, 0, 0]),
]));
// the thread that dangles from the front of the porch roof
export const danglingThread = () => mesh('dangle', [
  box(0.028, 0.5, 0.028, 0x2f6fd0, [PORCH.x - 0.4, PORCH.roof - 0.27, PORCH.z + PORCH.d / 2 + 0.07]),
  box(0.028, 0.028, 0.14, 0x2f6fd0, [PORCH.x - 0.4, PORCH.roof - 0.03, PORCH.z + PORCH.d / 2 + 0.02]),
]);
export const hollowMesh = (/** @type {{ x: number, z: number }} */ p) => mesh('hollow', [part(new THREE.CircleGeometry(0.14, 8), 0x1c1410, [p.x, 0.2, p.z - 0.2])]);

// ---- the woman's evidence board --------------------------------------------------
export function boardMesh(/** @type {{ x: number, z: number }} */ p) {
  return mesh('board', [
    box(0.9, 0.03, 0.55, PALE, [p.x, 0.02, p.z]),
    // the peg thread, nibbled; the drag line
    box(0.2, 0.02, 0.025, WOOL, [p.x - 0.28, 0.05, p.z - 0.13]),
    ...nibbled(p.x - 0.19, WOOL).map((g) => g.translate(0, 0.05, p.z - 0.13)),
    box(0.24, 0.006, 0.09, EARTH, [p.x + 0.2, 0.04, p.z - 0.1], [0, 0.35, 0]), ball(0.035, MUD, [p.x + 0.34, 0.05, p.z - 0.15]),
  ]);
}

// "look here": a small pale diamond that turns over the thing
export function glintMesh() {
  const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), new THREE.MeshBasicMaterial({ color: 0xfff2a0, transparent: true, opacity: 0.85, depthWrite: false }));
  m.name = 'sockStory:glint';
  m.userData.noCast = true;
  m.visible = false;
  return m;
}
