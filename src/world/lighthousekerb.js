// THE LAMP ROOM'S KERB: a ring, open in the middle (its outer face, its inner face and the sill's top), with the door's gap.
// Capped cylinders drew a beige floor right across the lamp room, 0.45 m up, and she stood in it to her belly.
import * as THREE from 'three';
import { TOWER as T, LAMP_ROOM as LR } from './lighthouseplan.js';

const rad = (/** @type {number} */ deg) => (deg * Math.PI) / 180;

// A tube turned to face its own axis (seen from inside the room).
function inward(/** @type {THREE.BufferGeometry} */ g) {
  const index = /** @type {THREE.BufferAttribute} */ (g.index).array;
  for (let i = 0; i < index.length; i += 3) { const k = index[i]; index[i] = index[i + 1]; index[i + 1] = k; }
  const n = /** @type {THREE.BufferAttribute} */ (g.getAttribute('normal')).array;
  for (let i = 0; i < n.length; i++) n[i] = -n[i];
  return g;
}

/**
 * The kerb's pieces, each with the stone it is ('wall' or 'sill'): from `y0` to `top` and a 0.1 m sill, over the degrees
 * `from`..`from + span` round the tower (the rest is the doorway).
 * @param {number} y0 @param {number} top @param {number} from @param {number} span @returns {[THREE.BufferGeometry, string][]}
 */
export function lampKerb(y0, top, from, span) {
  const start = Math.PI / 2 - rad(from + span);
  const tube = (/** @type {number} */ r, /** @type {number} */ a, /** @type {number} */ b) => new THREE.CylinderGeometry(r, r, b - a, 28, 1, true, start, rad(span)).translate(T.x, (a + b) / 2, T.z);
  const sill = new THREE.RingGeometry(LR.r - 0.12, LR.r + 0.2, 28, 1, -rad(from + span), rad(span)).rotateX(-Math.PI / 2).translate(T.x, top + 0.1, T.z);
  return [[tube(LR.r + 0.12, y0, top), 'wall'], [inward(tube(LR.r - 0.12, y0, top + 0.1)), 'wall'], [tube(LR.r + 0.2, top, top + 0.1), 'sill'], [sill, 'sill']];
}
