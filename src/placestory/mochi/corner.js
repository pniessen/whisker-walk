// Mochi's corner of the den (slice 2): a basket and a shelf with three places on the east wall. It is drawn by the walk's own scene
// when a den walk begins (not a fixture of world/den.js, which is data the beauty-pass session edits), only once she is home. A
// keepsake stands on the shelf once she has put it there (slot[2], bit n for the keepsake of First n; the first is the corn-husk
// mouse). The basket is solid (one circle on the floor); the shelf is on the wall, out of reach and out of the camera's wedge.
import * as THREE from 'three';

export const BASKET = Object.freeze({ x: 7.4, z: -3.3, r: 0.5 });
export const SHELF = Object.freeze({ x: 8.35, y: 1.0, z: -3.3, front: 7.75 }); // `front`: where she stands to reach it
const FLOOR = 0; // the den's floor
export const PLACES = Object.freeze([-0.5, 0, 0.5]); // the three places along the shelf, in z from its middle

const mat = (/** @type {number} */ c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 });
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ c) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));

// the orange kitten's corn-husk mouse: a husk body, a string tail (also what she carries in her mouth)
export function makeHusk() {
  const g = new THREE.Group();
  const body = box(0.06, 0.04, 0.1, 0xd8c27a); const tail = box(0.01, 0.01, 0.1, 0xb59a52); tail.position.z = 0.1;
  g.add(body, tail);
  return g;
}

/** @param {{ scene: THREE.Scene, areaData: { colliders?: { x: number, z: number, r: number }[] } }} walk @param {number} shelved the keepsakes already on the shelf (bits) */
export function createCorner(walk, shelved) {
  const group = new THREE.Group();
  group.name = 'mochi-corner';
  const basket = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.4, 0.26, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0xa97c50, roughness: 0.95, side: THREE.DoubleSide }));
  wall.position.y = FLOOR + 0.13;
  const bed = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.07, 14), mat(0x8fb0c8));
  bed.position.y = FLOOR + 0.05;
  basket.add(wall, bed);
  basket.position.set(BASKET.x, FLOOR, BASKET.z);
  const plank = box(0.34, 0.05, 1.7, 0x8a6a45); plank.position.set(SHELF.x, SHELF.y, SHELF.z);
  const brackets = [-0.6, 0.6].map((dz) => { const b = box(0.05, 0.22, 0.05, 0x5a4630); b.position.set(SHELF.x + 0.1, SHELF.y - 0.14, SHELF.z + dz); return b; });
  group.add(basket, plank, ...brackets);
  /** @type {THREE.Object3D[]} */ const on = [];
  const put = (/** @type {number} */ n) => {
    const m = makeHusk(); // (the corn-husk mouse is the first; later keepsakes are drawn here as they come)
    m.position.set(SHELF.x, SHELF.y + 0.045, SHELF.z + PLACES[n % PLACES.length]); m.rotation.y = Math.PI / 2 + 0.4;
    group.add(m); on.push(m);
  };
  for (let n = 0; n < 3; n++) if (shelved & (1 << n)) put(n);
  walk.scene.add(group);
  const solid = { x: BASKET.x, z: BASKET.z, r: BASKET.r };
  walk.areaData.colliders?.push(solid);
  return {
    group,
    shelve: put,
    dispose() {
      group.removeFromParent();
      group.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); m.geometry?.dispose?.(); (/** @type {THREE.Material} */ (m.material))?.dispose?.(); });
      const i = walk.areaData.colliders?.indexOf(solid) ?? -1;
      if (i >= 0) walk.areaData.colliders?.splice(i, 1);
    },
  };
}
