// THE GREENHOUSE: WHAT GETS OUT OF THE CAMERA'S WAY (world/viewfade.js): the tall plants (each monstera, banana plant and tree fern) and each palm's trunk and crown.
import * as THREE from 'three';
import * as P from './greenhouseplan.js';
import { createViewFade } from './viewfade.js';

const c = new THREE.Vector3();
const PLANTS = Object.freeze([{ name: 'monstera', spots: P.MONSTERA_SPOTS, r: 1.2 }, { name: 'banana', spots: P.BANANA_SPOTS, r: 2.2 }, { name: 'treefern', spots: P.TREE_FERN_SPOTS, r: 1.6 }]);

/** @returns {import('./viewfade.js').PartSpec | null} */
export function greenhousePart(/** @type {THREE.Box3} */ bb, /** @type {THREE.BufferGeometry} */ piece, /** @type {string} */ mesh) {
  bb.getCenter(c);
  if (mesh === 'ghPalms') {
    let at = 0, best = Infinity;
    P.PALM_SPOTS.forEach(([x, z], i) => { const d = Math.hypot(c.x - x, c.z - z); if (d < best) { best = d; at = i; } });
    return bb.min.y < 1 ? { id: `palm:${at}`, pad: -0.1 } : { id: `crown:${at}`, shape: 'ball', pad: 0.4, near: 1 };
  }
  if (bb.max.y < 0.35) return null; // the lawn's own detail stays
  for (const { name, spots, r } of PLANTS) {
    const i = spots.findIndex(([x, z]) => Math.hypot(c.x - x, c.z - z) < r);
    if (i >= 0) return { id: `${name}:${i}`, shape: 'ball', pad: 0.1, near: 0.5 };
  }
  return null;
}

export const createGreenhouseFade = () => createViewFade(greenhousePart);
