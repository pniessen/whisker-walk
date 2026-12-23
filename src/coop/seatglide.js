// Cat two on Skyreach's glide (src/coop/seats.js). Cat two cannot glide, so it is carried across beside cat one and set down
// beside it on the same island: the pads are the only way over, and nobody is left behind the gap.
import { isWalkableAt } from '../player.js';

export function createSeat(/** @type {import('../types/coop.js').SeatHost} */ host) {
  let aloft = false;
  return {
    sources: [],
    carry(/** @type {number} */ _dt, /** @type {import('three').Object3D | null | undefined} */ body) {
      const s = host.session();
      if (!s || !body) return false;
      const cat = s.cat, sx = cat.position.x + Math.cos(cat.rotation.y), sz = cat.position.z - Math.sin(cat.rotation.y);
      if (s.traversal?.busy) {
        aloft = true;
        body.position.set(sx, cat.position.y + (s.hopLift ?? 0), sz);
        body.rotation.y = cat.rotation.y;
        return true;
      }
      if (aloft) { // landed: beside cat one where that is clear, else on its own spot
        aloft = false;
        const clear = isWalkableAt(s.areaData, sx, sz);
        body.position.set(clear ? sx : cat.position.x, s.ground.y(cat.position.x, cat.position.z), clear ? sz : cat.position.z);
      }
      return false;
    },
    release() { aloft = false; },
  };
}
