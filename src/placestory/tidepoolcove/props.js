// Button's story things, drawn plain (primitives and one lit material each; the host frees them when the walk ends): a shell to carry (a pale whorl, one tint each), and the same shell drawn at Button's own size
// for the try-on. Soft and round, nothing sharp: a young reader's place.
import * as THREE from 'three';

const mat = (/** @type {number} */ color) => new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
const part = (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ color, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Group} */ g) => {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z);
  m.castShadow = false;
  m.userData.noCast = true;
  g.add(m);
  return m;
};

/** A shell about 0.3 m long (a little big: she must see it across the sand): a rounded whorl, a pointed tip and a darker lip. */
export function shell(/** @type {number} */ tint) {
  const g = new THREE.Group();
  g.name = 'tidepoolcove-story:shell';
  part(new THREE.SphereGeometry(0.16, 10, 8), tint, 0, 0.14, 0, g).scale.set(1, 0.85, 1.15);
  const tip = part(new THREE.ConeGeometry(0.1, 0.22, 8), tint, 0, 0.27, -0.06, g);
  tip.rotation.x = -0.35;
  part(new THREE.TorusGeometry(0.09, 0.025, 6, 12), 0xe0a898, 0, 0.12, 0.13, g);
  g.scale.setScalar(1.6); // (a hand larger than life, like the Hollow's apples: a child must see it across the sand; the try-on sets its own size)
  return g;
}

/** The shell on Button for a try-on: the same drawing (the life draws him at 2.3 times, so the story scales it from that). Hidden until a try begins. */
export function tryShell() {
  const g = shell(0xf0d6c4);
  g.name = 'tidepoolcove-story:tryshell';
  g.visible = false;
  return g;
}

/** Paints the shell's whorl and tip in `tint` (the try-on shows the shell she brought). */
export function retint(/** @type {THREE.Group} */ g, /** @type {number} */ tint) {
  for (const m of g.children.slice(0, 2)) /** @type {THREE.MeshStandardMaterial} */ ((/** @type {THREE.Mesh} */ (m)).material).color.setHex(tint);
}
