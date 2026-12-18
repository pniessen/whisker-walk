// The story's own small things, drawn plain (primitives and one lit material each; the host frees them when the walk ends): a hay bundle, the fish basket, a ripple ring, the picnic cloth with the jar and its cakes.
// The jar is never drawn with a trout: the basket is gone (delivered) before the picnic is laid, and the cast's trout rest while the picnic is on (granitecast.js gather).
import * as THREE from 'three';

const mat = (/** @type {number} */ color, /** @type {number} */ roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });
const part = (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ color, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Group} */ g) => {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z);
  m.castShadow = false;
  m.userData.noCast = true;
  g.add(m);
  return m;
};

/** A bundle of hay tied with a red string, about 0.4 m long. */
export function hayBundle() {
  const g = new THREE.Group();
  g.name = 'granite-story:hay';
  const cyl = new THREE.CylinderGeometry(0.11, 0.11, 0.42, 8);
  part(cyl, 0xe3c262, 0, 0.11, 0, g).rotation.z = Math.PI / 2;
  part(new THREE.CylinderGeometry(0.115, 0.115, 0.05, 8), 0xc8372d, 0, 0.11, 0, g).rotation.z = Math.PI / 2;
  g.scale.setScalar(1.7); // a child must see it across the camp
  return g;
}

/** Bramwell's fish basket: a round wicker basket with one trout in it. (The trout never shares a scene with the spread.) */
export function fishBasket() {
  const g = new THREE.Group();
  g.name = 'granite-story:basket';
  part(new THREE.CylinderGeometry(0.2, 0.15, 0.17, 10), 0xa8814f, 0, 0.09, 0, g);
  const trout = part(new THREE.SphereGeometry(0.07, 8, 6), 0xc4d4d8, 0.02, 0.2, 0, g);
  trout.scale.set(2.4, 0.8, 1);
  part(new THREE.ConeGeometry(0.05, 0.1, 4), 0x9db4bc, -0.14, 0.2, 0, g).rotation.z = Math.PI / 2;
  return g;
}

/** A widening ring on the water where a trout rose. Its scale and opacity are the caller's. */
export function rippleRing() {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.58, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf2fbff, transparent: true, opacity: 0.8, depthWrite: false }));
  m.name = 'granite-story:ripple';
  m.userData.noCast = true;
  m.castShadow = false;
  return m;
}

/** The picnic cloth (red and cream), the jar (our own spread: brown, a wooden lid) and three round hay cakes for the pikas. Laid flat; `y` is where the ground is. */
export function picnic() {
  const g = new THREE.Group();
  g.name = 'granite-story:picnic';
  part(new THREE.BoxGeometry(1.7, 0.02, 1.3), 0xf0e4c8, 0, 0.01, 0, g);
  for (const dz of [-0.42, 0, 0.42]) part(new THREE.BoxGeometry(1.7, 0.022, 0.2), 0xc8372d, 0, 0.012, dz, g);
  part(new THREE.CylinderGeometry(0.1, 0.1, 0.17, 10), 0x5a3320, 0.1, 0.105, 0.05, g);
  part(new THREE.CylinderGeometry(0.105, 0.105, 0.04, 10), 0xa8814f, 0.1, 0.205, 0.05, g);
  for (const [x, z] of [[-0.45, -0.25], [-0.5, 0.15], [-0.15, 0.35]]) part(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 8), 0xd9b25a, x, 0.04, z, g);
  return g;
}
