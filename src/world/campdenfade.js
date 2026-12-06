// The camp den's camera fade. The den (camp.js denGeometry) is a baked bramble mound, and at the Pines the low follow camera
// behind a cat at the kittens' rock (Long Dry, rock (-37.8, 40.9)) sits right over it (den (-38, 43), 2.1 m behind the rock on the
// camera's line): a green dome filled the lower half of a phone screen and hid the stick. The walk camera's fade (treefade.js)
// already fades anything tagged `userData.fadeOccluder`, so the den gets the same tag, on a group placed at the den's centre.
import * as THREE from 'three';

/** the den fades whenever the cat is this near (m): the follow camera rides above the dome, so its line to her never meets it */
export const DEN_FADE_DIST = 6;

/** @typedef {{ x: number, z: number, r: number }} DenDisc */

/** the fade shape for a den: a cylinder over its footprint, up to the dome's top (the mound is squashed to 0.8 of r) */
export function denFadeShape(/** @type {DenDisc} */ den) {
  return { t: 'cyl', r: den.r + 0.15, y0: 0, y1: den.r * 0.8 + 0.2 };
}

/**
 * Tag the den mesh (its geometry baked in world coordinates) for the walk camera's fade: stand the mesh at the den's centre and
 * shift its geometry back by the same, so it draws where it did. No new object (a flat camp's Math.random draws are pinned).
 */
export function fadeableDen(/** @type {THREE.Mesh} */ mesh, /** @type {DenDisc} */ den) {
  mesh.geometry.translate(-den.x, 0, -den.z);
  mesh.position.set(den.x, 0, den.z);
  mesh.userData.noMerge = true; // (a merged den could not fade on its own)
  mesh.userData.fadeOccluder = [denFadeShape(den)];
  mesh.userData.fadeNearCat = DEN_FADE_DIST;
  return mesh;
}
