// Apples on a LEAFY crown (treecrowns.js): the Farm's apples (farmparts.js apples()) hang at canopy.r round the crown's centre, which on the
// old smooth blob was its skin. The leafy crown is lumps with sky between them and canopy.r is its widest leaf tip, so an apple there can hang
// in a gap, beside the crown, in the air. crownReach() gives apples() the crown's own skin along each apple's direction instead: a ray from
// outside, inward to the centre, and its first hit. Pure maths on the crown's positions (Ray and Vector3 draw no uuids, so the area build's
// draws do not move, test/waterlooks.test.js). The old trees (?trees=old) never get a reach, so their apples are as they were.
import * as THREE from 'three';

/**
 * A reach(a, down) for apples(): the distance from the crown's centre to its outer skin along the apple's direction (a round the trunk, down
 * 0 = the equator, 1 = straight down), in the tree Group's own frame. `crown` is the tree's leaves Mesh (its centre at the canopy's y).
 * @param {THREE.Mesh} crown @param {number} fallback the distance where no lump is hit (canopy.r)
 */
export function crownReach(crown, fallback) {
  const pos = /** @type {THREE.BufferAttribute} */ (crown.geometry.getAttribute('position'));
  const spin = crown.rotation.y, ray = new THREE.Ray(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), hit = new THREE.Vector3();
  return (/** @type {number} */ a, /** @type {number} */ down) => {
    const h = Math.sqrt(1 - down * down), la = a + spin; // into the crown's own (spun) frame: Ry(-spin) turns angle a into a + spin
    const dir = new THREE.Vector3(Math.cos(la) * h, -down, Math.sin(la) * h);
    ray.set(dir.clone().multiplyScalar(fallback * 3), dir.clone().negate());
    let best = -Infinity;
    for (let i = 0; i < pos.count; i += 3) {
      A.fromBufferAttribute(pos, i); B.fromBufferAttribute(pos, i + 1); C.fromBufferAttribute(pos, i + 2);
      if (ray.intersectTriangle(A, B, C, false, hit)) best = Math.max(best, hit.dot(dir));
    }
    return best > 0 ? best : fallback; // the outermost hit is the skin
  };
}
