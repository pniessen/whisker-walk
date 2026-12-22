// Temple Garden's story things, drawn plain (primitives and one lit or basic material each; the host frees them when the walk ends): the fallen bamboo leaf, Moss's icon bubble (the pond, the koi, the leaf, the tea house, a
// sleeping moon), the cushion on the veranda, and a soft glow over each stone lantern for the late light. Soft colours, round shapes: a young reader's place. No shrine, no statue, no offering.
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
const LEAF_GREEN = 0x7fb04a, WATER_BLUE = 0x5aa6d8, KOI_ORANGE = 0xe8672a;

/** A fallen bamboo leaf, long and pointed, about 0.9 m, with a soft green glow so it is seen across the gravel. */
export function leaf() {
  const g = new THREE.Group();
  g.name = 'templegarden-story:leaf';
  mesh(new THREE.SphereGeometry(0.5, 10, 6).scale(1, 0.05, 0.22), lit(LEAF_GREEN, 0.7), 0, 0.05, 0, g);
  mesh(new THREE.BoxGeometry(0.85, 0.012, 0.02), lit(0xb9d27a, 0.7), 0, 0.085, 0, g);
  mesh(new THREE.SphereGeometry(0.5, 10, 8).scale(1, 0.5, 0.6), glow(0xd8f0a0, 0.28), 0, 0.1, 0, g);
  g.scale.setScalar(1.6); // (a child must see it across the court)
  return g;
}

/** Moss's bubble: a pale ball with a small picture inside it, floating over what she means. `show(name)`; null hides it. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'templegarden-story:bubble';
  mesh(new THREE.SphereGeometry(0.3, 12, 10), glow(0xffffff, 0.55), 0, 0, 0, g);
  // (each picture is chunky, seen from any side, never a flat card)
  const pic = (/** @type {(into: THREE.Group) => void} */ draw) => { const p = new THREE.Group(); draw(p); g.add(p); return p; };
  const pics = {
    pond: pic((p) => { mesh(new THREE.SphereGeometry(0.17, 12, 8).scale(1.1, 0.6, 1.1), glow(WATER_BLUE), 0, -0.03, 0, p); mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 16).rotateX(Math.PI / 2), glow(0xffffff), 0, -0.01, 0, p); }),
    koi: pic((p) => { mesh(new THREE.SphereGeometry(0.11, 10, 8).scale(1.8, 0.9, 0.9), glow(KOI_ORANGE), 0.03, 0, 0, p); mesh(new THREE.ConeGeometry(0.09, 0.14, 5).rotateZ(Math.PI / 2), glow(KOI_ORANGE), -0.2, 0, 0, p); }),
    leaf: pic((p) => { mesh(new THREE.SphereGeometry(0.12, 10, 8).scale(2.2, 0.5, 0.9), glow(LEAF_GREEN), 0, 0, 0, p); mesh(new THREE.BoxGeometry(0.4, 0.02, 0.02), glow(0xd8f0a0), 0, 0.05, 0, p); }),
    house: pic((p) => { mesh(new THREE.BoxGeometry(0.24, 0.13, 0.18), glow(0xd8c8a8), 0, -0.07, 0, p); mesh(new THREE.ConeGeometry(0.2, 0.12, 4).rotateY(Math.PI / 4), glow(0x6f6a60), 0, 0.05, 0, p); }),
    moon: pic((p) => { mesh(new THREE.TorusGeometry(0.1, 0.04, 6, 14, Math.PI * 1.5), glow(0xe0b830), 0, 0, 0, p); mesh(new THREE.SphereGeometry(0.03, 6, 5), glow(0xe0b830), 0.1, 0.09, 0, p); mesh(new THREE.SphereGeometry(0.02, 6, 5), glow(0xe0b830), -0.02, 0.13, 0, p); }),
  };
  g.scale.setScalar(1.9);
  g.visible = false;
  return {
    group: g,
    show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [k, m] of Object.entries(pics)) m.visible = k === name; },
  };
}

/** A round floor cushion, about 0.7 m across and 0.14 m high, laid on the veranda. */
export function cushion() {
  const g = new THREE.Group();
  g.name = 'templegarden-story:cushion';
  mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.12, 14), lit(0xb4584a, 0.95), 0, 0.06, 0, g);
  mesh(new THREE.TorusGeometry(0.38, 0.03, 5, 16).rotateX(Math.PI / 2), lit(0xe8d4a2, 0.9), 0, 0.12, 0, g);
  return g;
}

/** A soft warm glow over each of the lanterns (positions from the plan; `y` the glass box's height), shown while the light is late. `fade(k)` 0..1. */
export function lanternGlows(/** @type {readonly { x: number, z: number }[]} */ at, /** @type {(x: number, z: number) => number} */ groundY) {
  const g = new THREE.Group();
  g.name = 'templegarden-story:glows';
  const m = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const geo = new THREE.SphereGeometry(0.34, 10, 8);
  for (const p of at) mesh(geo, m, p.x, groundY(p.x, p.z) + 0.85, p.z, g);
  g.visible = false;
  return { group: g, fade(/** @type {number} */ k) { g.visible = k > 0; m.opacity = 0.17 * k; } };
}
