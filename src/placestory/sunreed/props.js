// The story's own small things, drawn plain (primitives and one lit material each; the host frees them when the walk ends): the spilled grain, the wet reed nest, a reed bundle, the family's basket of grain, a lamp.
// No writing, no figures, nothing to hurt anyone. Every mesh casts no shadow (the place's budget is the draw calls).
import * as THREE from 'three';

const mat = (/** @type {number} */ color, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });
const part = (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ color, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Group} */ g) => {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z);
  m.castShadow = false;
  m.userData.noCast = true;
  g.add(m);
  return m;
};

/** A little heap of grain: pale gold seeds. Laid along the trail (one per few metres). */
export function grainHeap() {
  const g = new THREE.Group();
  g.name = 'sunreed-story:grain';
  for (const [x, z, s] of [[0, 0, 1], [0.16, 0.08, 0.7], [-0.14, 0.1, 0.8], [0.04, -0.16, 0.6]]) part(new THREE.SphereGeometry(0.1 * s, 6, 4), 0xe2c36a, x, 0.05 * s, z, g).scale.y = 0.6;
  g.scale.setScalar(1.5); // a child must see it across the yard
  return g;
}

/** The soaked reed nest: a dark, flat tangle of reeds with a puddle beside it. `dry` swaps the dark for straw gold (it is never drawn dry: the family leaves). */
export function wetNest() {
  const g = new THREE.Group();
  g.name = 'sunreed-story:nest';
  part(new THREE.CylinderGeometry(0.55, 0.65, 0.18, 9), 0x6f6a45, 0, 0.09, 0, g);
  part(new THREE.TorusGeometry(0.5, 0.07, 5, 10).rotateX(Math.PI / 2), 0x5b5a3a, 0, 0.2, 0, g);
  const puddle = part(new THREE.CircleGeometry(0.8, 14).rotateX(-Math.PI / 2), 0x6f9fb2, 0.7, 0.02, 0.5, g);
  puddle.scale.set(1.2, 1, 0.8);
  return g;
}

/** A bundle of dry reeds tied with a plain teal cord, about 0.5 m long. */
export function reedBundle() {
  const g = new THREE.Group();
  g.name = 'sunreed-story:reeds';
  for (const [dz, c] of [[-0.08, 0xcdb878], [0, 0xd8c68a], [0.08, 0xc2ae6c]]) part(new THREE.CylinderGeometry(0.045, 0.045, 0.52, 6), c, 0, 0.07, dz, g).rotation.z = Math.PI / 2;
  part(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 8), 0x3a8a8a, 0, 0.07, 0, g).rotation.z = Math.PI / 2;
  g.scale.setScalar(2.4); // a child must see it from the bank
  return g;
}

/** The family's own basket of grain: a round basket, heaped with gold. */
export function grainBasket() {
  const g = new THREE.Group();
  g.name = 'sunreed-story:basket';
  part(new THREE.CylinderGeometry(0.34, 0.27, 0.26, 10), 0xa8814f, 0, 0.13, 0, g);
  part(new THREE.SphereGeometry(0.28, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0xe2c36a, 0, 0.26, 0, g).scale.y = 0.5;
  return g;
}

/** A clay lamp on a short post. `setLit` turns the flame on: a warm glow on the lamp and a pale halo (no light source: the draw count and the shadows stay as they were). */
export function lamp() {
  const g = new THREE.Group();
  g.name = 'sunreed-story:lamp';
  part(new THREE.CylinderGeometry(0.07, 0.1, 0.8, 6), 0x8a6a48, 0, 0.4, 0, g);
  part(new THREE.CylinderGeometry(0.2, 0.13, 0.16, 8), 0xb98a58, 0, 0.88, 0, g);
  const flame = part(new THREE.SphereGeometry(0.1, 8, 6), 0x5a5048, 0, 1.03, 0, g);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.4, depthWrite: false }));
  halo.position.copy(flame.position); // (the flame's own spot: the lamp's group is what stands on the ground)
  halo.visible = false;
  halo.userData.noCast = true;
  g.add(halo);
  g.userData.setLit = (/** @type {boolean} */ on) => {
    const m = /** @type {THREE.MeshStandardMaterial} */ (flame.material);
    m.color.setHex(on ? 0xffe08a : 0x5a5048);
    m.emissive.setHex(on ? 0xffb13a : 0x000000);
    m.emissiveIntensity = on ? 1.4 : 0;
    halo.visible = on;
  };
  g.scale.setScalar(1.4);
  return g;
}
