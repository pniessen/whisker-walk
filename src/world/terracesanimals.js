// ANDEAN TERRACES (slice 2): THE ANIMALS' SHAPES. Painted in vertex colours (hollowkit.js), flat-shaded boxes, in metres at full size, facing +z, standing on y = 0. The llama is four geometries so one
// InstancedMesh each draws the whole herd (terraceslife.js): the torso with its blanket and tail, the neck and head (pivot at the shoulder: it dips to graze), and the two diagonal pairs of legs (pivot at the hip:
// they swing). The wool colour is the instance colour (it multiplies the near-white wool), so five llamas are five looks of one drawing. The vizcacha is one small geometry; the condor is a flat painted cell.
// No canvas under test (the cell is then a plain square), no random number.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint, place } from './hollowkit.js';

const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ l, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, opts = {}) =>
  paint(place(new THREE.BoxGeometry(w, h, l), x, y, z, opts), hex);
const merge = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };

/** The size of a full-grown llama: the shoulder (where the neck leaves) and the hip (where the legs swing from), in metres. */
export const LLAMA = Object.freeze({ hipY: 0.78, shoulder: Object.freeze({ y: 1.28, z: 0.42 }), length: 1.1, height: 1.95 });

const WOOL = 0xffffff, SOCK = 0xe8dfd0, FACE = 0xefe3d3, DARK = 0x4a3a30;

/** The torso: body, belly fleece, tail, and a bright woven blanket (so the family reads as kept llamas). */
export function llamaTorso() {
  return merge([
    box(0.5, 0.52, 1.02, 0, 1.0, 0, WOOL),
    box(0.44, 0.14, 0.9, 0, 0.7, 0, SOCK), // the belly
    box(0.52, 0.06, 0.34, 0, 1.28, 0.02, 0xc8503f), // the blanket, red
    box(0.53, 0.04, 0.06, 0, 1.285, -0.12, 0xf1c04a), // its yellow edge
    box(0.12, 0.2, 0.1, 0, 1.1, -0.56, WOOL, { pitch: 0.5 }), // the tail
  ]);
}
/** The neck and head, with the shoulder at the origin (its pivot): a long neck rising forward, a small head with banana ears and a topknot. */
export function llamaHead() {
  return merge([
    box(0.24, 0.62, 0.22, 0, 0.3, 0.08, WOOL, { pitch: -0.28 }), // the neck
    box(0.22, 0.26, 0.34, 0, 0.7, 0.26, FACE, { pitch: 0.18 }), // the head
    box(0.14, 0.12, 0.14, 0, 0.64, 0.46, DARK), // the muzzle
    box(0.05, 0.22, 0.07, -0.08, 0.92, 0.14, FACE, { roll: 0.22 }), // the ears
    box(0.05, 0.22, 0.07, 0.08, 0.92, 0.14, FACE, { roll: -0.22 }),
    box(0.16, 0.1, 0.16, 0, 0.86, 0.2, WOOL), // the topknot
  ]);
}
/** One diagonal pair of legs, hips at the origin: `side` 1 is front-left with hind-right, -1 is front-right with hind-left. */
export function llamaLegs(/** @type {1 | -1} */ side) {
  const leg = (/** @type {number} */ x, /** @type {number} */ z) => [box(0.12, 0.66, 0.12, x, -0.33, z, SOCK), box(0.14, 0.1, 0.16, x, -0.72, z + 0.02, DARK)];
  return merge([...leg(-0.16 * side, 0.36), ...leg(0.16 * side, -0.36)]);
}

/** The vizcacha, sitting up: a grey-brown body, a rounded head with long whiskers and tall ears, a pale belly, a long tail behind. About 0.5 m tall. */
export function vizcachaGeometry() {
  const fur = 0x8d8272, pale = 0xd8d0c0, dark = 0x3d3631;
  return merge([
    box(0.3, 0.32, 0.42, 0, 0.26, 0, fur, { pitch: -0.35 }),
    box(0.22, 0.2, 0.2, 0, 0.12, 0.08, pale, { pitch: -0.35 }),
    box(0.22, 0.2, 0.24, 0, 0.48, 0.14, fur),
    box(0.07, 0.07, 0.07, 0, 0.45, 0.28, dark), // the nose
    box(0.07, 0.16, 0.04, -0.07, 0.65, 0.1, fur, { roll: 0.12 }), // ears
    box(0.07, 0.16, 0.04, 0.07, 0.65, 0.1, fur, { roll: -0.12 }),
    box(0.3, 0.03, 0.03, 0, 0.44, 0.27, pale), // the whiskers
    box(0.08, 0.08, 0.4, 0, 0.1, -0.34, fur, { pitch: 0.3 }), // the tail
  ]);
}

/** The trough: a low wooden box with maize heaped in it. */
export function troughGeometry(/** @type {number} */ w, /** @type {number} */ d) {
  return merge([
    box(w, 0.28, d, 0, 0.14, 0, 0x6a4a34),
    box(w - 0.16, 0.1, d - 0.16, 0, 0.3, 0, 0xe4b93c), // the maize
  ]);
}

/** A dark half-moon on the wall's face: the vizcacha's hole. */
export function holeGeometry() {
  return paint(place(new THREE.CircleGeometry(0.34, 10), 0, 0.22, 0), 0x2a2420);
}

/** A soft puff (the pool's wisps) and a condor's painted cell, one canvas each, painted once. Null where there is no canvas (a test): the points are then plain squares. */
function canvas(/** @type {number} */ w, /** @type {number} */ h, /** @type {(c: CanvasRenderingContext2D) => void} */ draw) {
  const cv = globalThis.document?.createElement?.('canvas');
  if (!cv?.getContext?.('2d')) return null;
  cv.width = w; cv.height = h;
  draw(/** @type {CanvasRenderingContext2D} */ (cv.getContext('2d')));
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
export const puffCell = () => canvas(64, 64, (c) => {
  const g = c.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
});
/** A condor seen from below with its wings wide: a dark body, long fingered wings, a white ruff and white wing bars. */
export const condorCell = () => canvas(128, 128, (c) => {
  c.translate(0, 32); // (a point sprite is square: the bird sits in the middle band)
  c.fillStyle = '#2a2a30';
  c.beginPath();
  c.moveTo(64, 26); c.lineTo(104, 22); c.lineTo(126, 30); c.lineTo(112, 33); c.lineTo(122, 38); c.lineTo(104, 38); c.lineTo(112, 44);
  c.lineTo(86, 38); c.lineTo(70, 50); c.lineTo(64, 56); c.lineTo(58, 50); c.lineTo(42, 38);
  c.lineTo(16, 44); c.lineTo(24, 38); c.lineTo(6, 38); c.lineTo(16, 33); c.lineTo(2, 30); c.lineTo(24, 22); c.closePath();
  c.fill();
  c.fillStyle = '#f2f2ee';
  c.fillRect(58, 20, 12, 5); // the ruff
  c.fillRect(20, 28, 14, 3); c.fillRect(94, 28, 14, 3); // the wing bars
});
