// ANDEAN TERRACES (slice 2): THE ANIMALS' SHAPES. Painted in vertex colours (hollowkit.js), flat-shaded boxes, in metres at full size, facing +z, standing on y = 0. The llama is four geometries so one
// InstancedMesh each draws the whole herd (terraceslife.js): the torso with its blanket and tail, the neck and head (pivot at the shoulder: it dips to graze), and the two diagonal pairs of legs (pivot at the hip:
// they swing). The wool colour is the instance colour (it multiplies the near-white wool), so five llamas are five looks of one drawing. The vizcacha is one small geometry; the condor is a flat painted cell.
// No canvas under test (the cell is then a plain square), no random number.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint, place } from './hollowkit.js';
import { vizcachaGeometry as wildViz } from './terraceswildshapes.js';

const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ l, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, opts = {}) =>
  paint(place(new THREE.BoxGeometry(w, h, l), x, y, z, opts), hex);
const merge = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };

/** The size of a full-grown llama: the shoulder (where the neck leaves) and the hip (where the legs swing from), in metres. */
export const LLAMA = Object.freeze({ hipY: 0.78, shoulder: Object.freeze({ y: 1.28, z: 0.42 }), length: 1.1, height: 1.95 });

// The shapes are the beauty pass's rounded ones (terraceswildshapes.js): the same four parts, pivots and facing as the boxes they replace.
export { llamaTorso, llamaHead, llamaLegs } from './terraceswildshapes.js';
/** The vizcacha in its hole: head, chest and ears (the walls hide the rest). */
export const vizcachaGeometry = () => wildViz(false);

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
