// Redwood Fog's story things, drawn plain (primitives and one lit or basic material each; the host frees them when the walk ends): the story's jay, the lantern (cold, then lit on its hook), a glow, the little
// green door with its tiny lit room, and the jay's icon bubble (a trail, a slug, a lantern, a door). Warm round shapes; no writing, no symbol: a young reader's place.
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

/** The story's jay (faces +z): a blue body, a dark crested head, a pale brow, a black beak, a long blue tail; wings folded. About 0.5 m, drawn big enough to see up the trail. */
export function jay() {
  const g = new THREE.Group();
  g.name = 'redwoodfog-story:jay';
  const body = mesh(new THREE.SphereGeometry(0.13, 10, 8), lit(0x3f6fa8), 0, 0.16, 0, g);
  body.scale.set(1, 0.95, 1.35);
  mesh(new THREE.SphereGeometry(0.095, 8, 6), lit(0x22304a), 0, 0.3, 0.14, g);
  mesh(new THREE.ConeGeometry(0.05, 0.16, 5), lit(0x22304a), 0, 0.42, 0.08, g).rotation.x = -0.5;
  mesh(new THREE.ConeGeometry(0.03, 0.12, 5).rotateX(Math.PI / 2), lit(0x15110e), 0, 0.3, 0.27, g);
  for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.02, 5, 4), lit(0x0e0a08), s * 0.06, 0.33, 0.2, g); mesh(new THREE.SphereGeometry(0.018, 5, 4), lit(0xdfe8f0), s * 0.05, 0.37, 0.18, g); }
  mesh(new THREE.BoxGeometry(0.09, 0.02, 0.3), lit(0x2e5a94), 0, 0.14, -0.3, g).rotation.x = 0.12;
  g.scale.setScalar(1.8);
  return g;
}

/** A hand lantern (about 0.35 m): a brass cap and foot, a glass body and a handle. Cold and grey-gold lying in the roots; `lightIt` makes the glass glow warm. */
export function lantern(/** @type {boolean} */ on = false) {
  const g = new THREE.Group();
  g.name = 'redwoodfog-story:lantern';
  const brass = lit(0x9a7a3a, 0.5);
  const glass = on ? glow(0xffe3a0) : lit(0xc9c2a8, 0.3);
  mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 10), glass, 0, 0.17, 0, g);
  mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 10), brass, 0, 0.05, 0, g);
  mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.05, 10), brass, 0, 0.29, 0, g);
  mesh(new THREE.TorusGeometry(0.07, 0.01, 5, 10, Math.PI), brass, 0, 0.31, 0, g);
  g.scale.setScalar(1.6); // a child must see it in the ferns
  return g;
}

/** A soft warm glow (a pulse the caller drives). */
export function halo(/** @type {number} */ r = 0.5, color = 0xffd79a) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }));
  o.castShadow = false; o.userData.noCast = true; o.name = 'redwoodfog-story:halo';
  return Object.assign(o, { pulse(/** @type {number} */ t, /** @type {boolean} */ still) { const k = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.6); o.scale.setScalar(0.85 + 0.25 * k); /** @type {THREE.MeshBasicMaterial} */ (o.material).opacity = 0.28 + 0.2 * k; } });
}

/** The little round door in the tree, with its tiny lit room behind it. Group origin: the door's centre on the trunk, facing +z (the caller turns it). `open(k)`: 0 shut .. 1 wide (the door swings on its left edge and the room shows). */
export function doorway() {
  const g = new THREE.Group();
  g.name = 'redwoodfog-story:door';
  const room = new THREE.Group();
  mesh(new THREE.CircleGeometry(0.5, 16), glow(0xffe9b8), 0, 0, 0.01, room); // the lit back of the little room
  mesh(new THREE.BoxGeometry(0.8, 0.04, 0.3), lit(0x7a5a3a), 0, -0.05, 0.16, room); // the shelf
  mesh(new THREE.BoxGeometry(0.06, 0.1, 0.06), glow(0xffd070), -0.15, 0.02, 0.2, room).name = 'redwoodfog-story:shelflight';
  mesh(new THREE.BoxGeometry(0.7, 0.02, 0.4), lit(0xc8372d), 0, -0.48, 0.25, room); // the rug
  mesh(new THREE.SphereGeometry(0.14, 8, 6), lit(0xd8a0a0), 0.18, -0.36, 0.2, room).scale.set(1.3, 0.6, 1); // the cushion
  const slug = mesh(new THREE.SphereGeometry(0.07, 8, 6), lit(0xe6c93a), 0.18, -0.27, 0.2, room); // the sleepy slug
  slug.scale.set(2.1, 0.8, 0.9);
  room.visible = false;
  g.add(room);
  const pivot = new THREE.Group();
  pivot.position.fromArray([-0.5, 0, 0.03]); // (a hinge inside the door group, which the scene places on the ground)
  const leaf = mesh(new THREE.CircleGeometry(0.5, 16), lit(0x9fd3a8, 0.7), 0.5, 0, 0, pivot); // the pale green door: no knob, no writing
  leaf.material.side = THREE.DoubleSide;
  g.add(pivot);
  return Object.assign(g, { open(/** @type {number} */ k) { pivot.rotation.y = -1.7 * k; room.visible = k > 0.05; } });
}

/** The jay's bubble: what it points at (a trail, a slug, a lantern, a door). */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'redwoodfog-story:bubble';
  mesh(new THREE.SphereGeometry(0.3, 12, 10), glow(0xffffff, 0.55), 0, 0, 0, g);
  const pics = {
    trail: mesh(new THREE.BoxGeometry(0.1, 0.3, 0.04), glow(0xc9a36a), 0, 0, 0, g),
    slug: mesh(new THREE.SphereGeometry(0.1, 8, 6), glow(0xe6c93a), 0, 0, 0, g),
    lantern: mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 8), glow(0xffd070), 0, 0, 0, g),
    door: mesh(new THREE.CircleGeometry(0.14, 14), glow(0x7fcf9a), 0, 0, 0, g),
  };
  pics.slug.scale.set(1, 0.7, 2.2);
  g.scale.setScalar(1.6); // (seen from up the trail)
  g.visible = false;
  return { group: g, show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [n, m] of Object.entries(pics)) m.visible = n === name; } };
}
