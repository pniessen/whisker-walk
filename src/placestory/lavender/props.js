// The Lavender story's things, drawn plain (primitives and one lit or basic material each; the host frees them when the walk ends): the cut bunch, the lead bee, the apprentice's icon bubble (a bunch, a barn, a bee, a bench)
// and the one bee that lands on her paw. Warm colours, round shapes; nothing sharp: a young reader's place.
import * as THREE from 'three';

const lit = (/** @type {number} */ color, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });
const glow = (/** @type {number} */ color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: false });
const mesh = (/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Material} */ m, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Object3D} */ into) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = false;
  o.userData.noCast = true;
  into.add(o);
  return o;
};
const PURPLE = 0x8a62b8, STEM = 0x6a8a52, BEE = 0xe8b830;

/** A cut bunch of lavender, about 0.5 m, tied with a ribbon; a soft purple glow so it is seen across the rows. */
export function bunch() {
  const g = new THREE.Group();
  g.name = 'lavender-story:bunch';
  mesh(new THREE.CylinderGeometry(0.05, 0.12, 0.5, 8), lit(PURPLE, 0.8), 0, 0.3, 0, g);
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.25, 6), lit(STEM), 0, 0.02, 0, g);
  mesh(new THREE.TorusGeometry(0.06, 0.015, 5, 10).rotateX(Math.PI / 2), lit(0xb04a5a, 0.6), 0, 0.12, 0, g);
  mesh(new THREE.SphereGeometry(0.34, 10, 8), glow(0xd2b4f0, 0.2), 0, 0.28, 0, g);
  g.scale.setScalar(1.5);
  return g;
}

/** A friendly bee, about 0.2 m, scaled up so a child sees it across the rows: a round gold body with a dark stripe and two pale wings. */
export function bee() {
  const g = new THREE.Group();
  g.name = 'lavender-story:bee';
  mesh(new THREE.SphereGeometry(0.1, 10, 8).scale(1, 0.9, 1.3), glow(BEE), 0, 0, 0, g);
  mesh(new THREE.SphereGeometry(0.075, 8, 6).scale(1, 0.9, 0.7), glow(0x2a2218), 0, 0, -0.1, g);
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.07, 6, 5).scale(1.6, 0.2, 1), glow(0xf4f4f0, 0.8), 0.09 * s, 0.07, 0, g);
  g.scale.setScalar(1.6);
  return g;
}

/** The apprentice's bubble: a pale ball with a small picture inside it (a bunch, a barn, a bee, a bench), floating over what she points at. `show(name)`; null hides it. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'lavender-story:bubble';
  mesh(new THREE.SphereGeometry(0.3, 12, 10), glow(0xffffff, 0.55), 0, 0, 0, g);
  const pics = {
    bunch: mesh(new THREE.ConeGeometry(0.1, 0.28, 6).rotateX(Math.PI), glow(PURPLE), 0, 0, 0, g),
    barn: mesh(new THREE.BoxGeometry(0.22, 0.16, 0.16), glow(0xa8643a), 0, -0.02, 0, g),
    bee: mesh(new THREE.SphereGeometry(0.1, 8, 6).scale(1, 0.9, 1.3), glow(BEE), 0, 0, 0, g),
    bench: mesh(new THREE.BoxGeometry(0.28, 0.05, 0.1), glow(0xc9a36a), 0, -0.03, 0, g),
  };
  g.scale.setScalar(1.6);
  g.visible = false;
  return {
    group: g,
    show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [k, m] of Object.entries(pics)) m.visible = k === name; },
  };
}
