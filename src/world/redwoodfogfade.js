// REDWOOD FOG: WHAT GETS OUT OF THE CAMERA'S WAY (world/viewfade.js). A hollow log is cut into pieces a few metres long (redwoodfogdraw.js tubeSegments); a piece
// between the camera and her, or round the camera, steps aside, so a cat inside a log is never seen through its own wall. Nothing else fades.
import * as THREE from 'three';
import { createViewFade } from './viewfade.js';
import { tubeSegments } from './redwoodfogdraw.js';

const c = new THREE.Vector3();

/** @returns {(bb: THREE.Box3, piece: THREE.BufferGeometry, mesh: string) => import('./viewfade.js').PartSpec | null} */
export function redwoodfogPart() {
  const segs = tubeSegments();
  return (bb, _piece, mesh) => {
    if (mesh !== 'redwoodfog:tube' && mesh !== 'redwoodfog:inner') return null;
    bb.getCenter(c);
    let best = /** @type {(typeof segs)[number] | null} */ (null), bestD = Infinity;
    for (const s of segs) {
      const d = Math.hypot(s.x - c.x, s.z - c.z);
      if (d < bestD) { bestD = d; best = s; }
    }
    return best && bestD < best.len / 2 + 0.3 ? { id: `log:${best.id}`, pad: -0.1, near: 1.6 } : null; // (the cut-end rings sit on a piece's edge: they go with the nearer one)
  };
}

export const createRedwoodfogFade = () => createViewFade(redwoodfogPart());
