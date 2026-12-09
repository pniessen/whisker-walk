// THE TREEHOUSE VILLAGE: WHAT GETS OUT OF THE CAMERA'S WAY (world/viewfade.js). Each leaf clump overhead, each rim tree's crown, every other high tuft of leaves, each
// hut's walls and roof, and the great oak's trunk.
import * as THREE from 'three';
import * as P from './treehouseplan.js';
import { createViewFade } from './viewfade.js';

const OVERHEAD = P.CANOPY_MIN_Y - 1.5; // leaves wholly above this are canopy clumps
const HIGH = 3.5; // m: leaves wholly above this are over a cat on the ground

const c = new THREE.Vector3();
const nearest = (/** @type {{ x: number, z: number }[]} */ list, /** @type {number} */ x, /** @type {number} */ z) => {
  let at = 0, best = Infinity;
  for (let i = 0; i < list.length; i++) {
    const d = Math.hypot(list[i].x - x, list[i].z - z);
    if (d < best) { best = d; at = i; }
  }
  return { at, d: best };
};
// the whole box within r of (x, z), level
const within = (/** @type {THREE.Box3} */ bb, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => Math.hypot(Math.max(x - bb.min.x, bb.max.x - x), Math.max(z - bb.min.z, bb.max.z - z)) <= r;

/** @returns {(bb: THREE.Box3, piece: THREE.BufferGeometry, mesh: string) => import('./viewfade.js').PartSpec | null} */
export function treehousePart() {
  const canopy = P.scatterCanopy();
  const rim = P.scatterRim();
  const B = P.TREEHOUSE_BOUNDS;
  return (bb, piece, mesh) => {
    bb.getCenter(c);
    for (const k of P.DECKS) { // the huts: a roof (all above the walls' top) and the walls, which fade only when the line really goes into them
      const h = k.hut;
      if (!h || bb.min.y < k.y - 0.02 || bb.max.y > k.y + h.h + 3) continue;
      const roof = bb.min.y >= k.y + h.h - 0.2;
      const wide = h.roof === 'bell' ? (roof ? 2.3 : 1.35) : (roof ? 1.6 : 1.15); // how far out from the hut's middle, in radii
      if (within(bb, h.x, h.z, h.r * wide + 0.5)) return roof ? { id: `roof:${k.id}`, pad: -0.2 } : { id: `hut:${k.id}`, pad: -0.35 };
    }
    const O = P.OAK;
    if (within(bb, O.x, O.z, O.r * 1.5) && bb.max.y <= O.h + 0.1) return { id: 'oak', pad: -0.8 };
    if (mesh !== 'treehouse:leaves') return null;
    if (bb.min.y > OVERHEAD) {
      const n = nearest(canopy, c.x, c.z);
      const id = n.d <= canopy[n.at].s * 1.2 ? `canopy:${n.at}` : `canopy:${Math.round(c.x / 4)}:${Math.round(c.z / 4)}`;
      return { id, shape: 'ball', pad: 0.9, near: 1.8 };
    }
    if (bb.min.y <= HIGH) return null;
    const outside = c.x < B.minX || c.x > B.maxX || c.z < B.minZ || c.z > B.maxZ;
    if (outside) return { id: `rim:${nearest(rim, c.x, c.z).at}`, shape: 'ball', pad: 0.5, near: 1.2 };
    return { id: `tuft:${Math.round(c.x / 3)}:${Math.round(c.y / 3)}:${Math.round(c.z / 3)}`, shape: 'ball', pad: 0.4, near: 1 };
  };
}

export const createTreehouseFade = () => createViewFade(treehousePart());
