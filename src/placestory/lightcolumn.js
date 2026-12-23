// A soft tall column of pale light over the place a story wants next, so a newcomer sees it from where the last step ended
// (play-fix 17: in the Fjord the crate is 30 m from Tangle's door and out of sight; the Canyon's glints and the Redwood's hook hide behind rock and trunks).
// It stands only while she is farther than `near` metres from the place, so it never covers the thing itself.
import * as THREE from 'three';

/**
 * @param {string} name the story's name, for the mesh's name
 * @param {number} [color] the light's colour
 */
export function lightColumn(name, color = 0xdff6ff) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1, 12, 12, 1, true).translate(0, 6, 0), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }));
  m.name = `${name}:light-column`;
  m.castShadow = false;
  m.userData.noCast = true;
  m.visible = false;
  return m;
}

/**
 * Stand the column on `spot` (its ground height `y`) while she is farther than `near` metres from it; hide it when `spot` is null.
 * @param {THREE.Object3D} column
 * @param {{ x: number, z: number } | null} spot
 * @param {number} y
 * @param {{ x: number, z: number }} p where she is
 * @param {number} [near]
 */
export function placeColumn(column, spot, y, p, near = 5) {
  column.visible = !!spot && Math.hypot(p.x - spot.x, p.z - spot.z) > near;
  if (spot) column.position.set(spot.x, y, spot.z);
}
