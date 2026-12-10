// THE JUNGLE LODGE: WHAT GETS OUT OF THE CAMERA'S WAY (world/viewfade.js). The lodge's roof with all that hangs from it (rafters, lanterns, pots, vines, the bunting), its
// veranda posts, its walls, each tree's trunk and crown, the giant leaves, and whatever else stands high (the canopy walk's crowns and its lookout roof).
import * as THREE from 'three';
import * as P from './jungleplan.js';
import { createViewFade } from './viewfade.js';

const HANGS = 1.45; // m over the deck: what reaches this high and
const CLEAR = 0.7; // starts above this hangs from the roof (the herb bundles come down this far; rails and posts do not count)
const HIGH = 3.9; // m: anything wholly above this is overhead

const c = new THREE.Vector3();
const fits = (/** @type {THREE.Box3} */ bb, /** @type {{ x0: number, x1: number, z0: number, z1: number }} */ r, /** @type {number} */ m) => bb.min.x >= r.x0 - m && bb.max.x <= r.x1 + m && bb.min.z >= r.z0 - m && bb.max.z <= r.z1 + m;

/** @returns {import('./viewfade.js').PartSpec | null} */
export function junglePart(/** @type {THREE.Box3} */ bb, /** @type {THREE.BufferGeometry} */ piece) {
  bb.getCenter(c);
  const tree = piece.userData.fadeTree;
  if (tree) {
    return bb.min.y < P.jungleY(c.x, c.z) + 1 ? { id: `trunk:${tree}`, near: 0.3 } : { id: `crown:${tree}`, shape: 'ball', pad: 0.4, near: 1 };
  }
  for (let i = 0; i < P.LODGE_POSTS.length; i++) { // each veranda post, with its foot and cap
    const p = P.LODGE_POSTS[i];
    if (bb.min.y >= 0.4 && bb.max.x - bb.min.x < 0.6 && bb.max.z - bb.min.z < 0.6 && Math.hypot(c.x - p.x, c.z - p.z) < 0.15) return { id: `post:${i}`, pad: 0.15 };
  }
  if (bb.min.y >= 0.5 && bb.max.y <= P.LODGE_WALL.top + 0.05 && fits(bb, P.LODGE_WALL, 0.4)) return { id: 'walls', pad: -0.2 };
  if (bb.min.y >= P.LODGE.deck + CLEAR && bb.max.y >= P.LODGE.deck + HANGS && fits(bb, P.LODGE_ROOF, 0.8)) return { id: 'roof', pad: 0.3, under: true };
  for (let i = 0; i < P.LEAVES.length; i++) {
    const l = P.LEAVES[i];
    if (bb.min.y > P.jungleY(l.x, l.z) + l.h * 0.6 && bb.max.x - bb.min.x <= l.r * 2.1 && Math.hypot(c.x - l.x, c.z - l.z) < l.r * 0.5) return { id: `leaf:${i}`, shape: 'ball', pad: 0.2 };
  }
  if (bb.min.y > HIGH && bb.max.x - bb.min.x < 6) return { id: `high:${Math.round(c.x / 4)}:${Math.round(c.z / 4)}`, shape: 'ball', pad: 0.4, near: 1 };
  return null;
}

export const createJungleFade = () => createViewFade(junglePart);
