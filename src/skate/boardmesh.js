// The found board: a wooden deck with a kicked nose and tail, two trucks, four coral wheels. 188 triangles (the ceiling is 300). Its own geometry and materials, freed
// by dispose(). The group's origin is on the ground under the middle of the deck; DECK_TOP is where her paws go.
import * as THREE from 'three';

export const DECK_TOP = 0.13;
export const DECK_LEN = 0.9;
const LEAN = 1.3; // rad from flat while it stands propped
const TRUCK_Z = 0.25; // the trucks, either side of the middle

export function createBoardMesh() {
  const wood = new THREE.MeshStandardMaterial({ color: 0xc8955a, roughness: 0.8 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.5 });
  const coral = new THREE.MeshStandardMaterial({ color: 0xe8604c, roughness: 0.6 });
  const geos = [new THREE.BoxGeometry(0.34, 0.035, 0.66), new THREE.BoxGeometry(0.34, 0.035, 0.13), new THREE.BoxGeometry(0.26, 0.04, 0.06), new THREE.CylinderGeometry(0.045, 0.045, 0.06, 8)];
  const [deckGeo, kickGeo, truckGeo, wheelGeo] = geos;
  const group = new THREE.Group();
  const board = new THREE.Group(); // the lean and the wobble roll this one
  group.add(board);
  const put = (/** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Material} */ m, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    board.add(mesh);
    return mesh;
  };
  put(deckGeo, wood, 0, DECK_TOP - 0.0175, 0).castShadow = true;
  for (const end of [1, -1]) {
    put(kickGeo, wood, 0, DECK_TOP + 0.005, end * 0.385).rotation.x = -end * 0.35;
    put(truckGeo, metal, 0, DECK_TOP - 0.055, end * TRUCK_Z);
    for (const side of [1, -1]) put(wheelGeo, coral, side * 0.15, 0.045, end * TRUCK_Z).rotation.z = Math.PI / 2;
  }
  group.rotation.order = 'YXZ';
  return {
    group,
    /** Standing on its tail, nose toward `yaw`, turned over so its wheels face out: a board, not a plank. */
    prop(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw) {
      group.position.set(x, y + (DECK_LEN / 2) * Math.sin(LEAN), z);
      group.rotation.set(-LEAN, yaw, 0);
      board.rotation.z = Math.PI;
      board.position.set(0, DECK_TOP * 2, 0);
    },
    /** Flat on its wheels; `tilt` rolls the deck into a carve; `flip` turns it about its own long axis (the kickflip); `pitch` presses the tail down on the back wheels. */
    lay(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ heading, tilt = 0, flip = 0, pitch = 0) {
      const back = TRUCK_Z * (1 - Math.cos(pitch)); // the back wheels stay where they are
      group.position.set(x - Math.sin(heading) * back, y + TRUCK_Z * Math.sin(pitch), z - Math.cos(heading) * back);
      group.rotation.set(-pitch, heading, 0);
      board.rotation.z = tilt + flip;
      board.position.set(DECK_TOP * Math.sin(flip), DECK_TOP * (1 - Math.cos(flip)), 0);
    },
    dispose() {
      group.removeFromParent();
      for (const g of geos) g.dispose();
      for (const m of [wood, metal, coral]) m.dispose();
    },
  };
}
