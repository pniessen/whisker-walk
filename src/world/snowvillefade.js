// SNOWVILLE: WHAT GETS OUT OF THE CAMERA'S WAY (world/viewfade.js): each cottage's walls and its roof (a cottage between the camera and the cat filled half the view).
import * as THREE from 'three';
import * as P from './snowvilleplan.js';
import { createViewFade } from './viewfade.js';

const c = new THREE.Vector3();

/** @returns {import('./viewfade.js').PartSpec | null} */
export function snowvillePart(/** @type {THREE.Box3} */ bb) {
  bb.getCenter(c);
  for (const k of P.COTTAGES) {
    const dx = c.x - k.x, dz = c.z - k.z, sn = Math.sin(k.yaw), cs = Math.cos(k.yaw);
    if (Math.abs(dx * cs - dz * sn) > k.w / 2 + 0.5 || Math.abs(dx * sn + dz * cs) > k.d / 2 + 0.6) continue;
    const y = P.snowY(k.x, k.z);
    const wide = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z);
    if (wide > Math.hypot(k.w, k.d) + 1.5 || bb.max.y < y + 0.6) continue;
    return bb.min.y >= y + k.h - 0.2 ? { id: `roof:${k.id}`, pad: -0.3 } : { id: `cottage:${k.id}`, pad: -0.4 };
  }
  return null;
}

export const createSnowvilleFade = () => createViewFade(snowvillePart);
