// Hazel Halt's story things, drawn plain (primitives and one lit or basic material each; the host frees them when the walk ends): the paper ticket (plain, then stamped green), the little ticket post, a glow,
// the cream hen, a duck, and the icon bubble (a ticket, a pond, a flag). Warm round shapes; no writing, no symbol: a young reader's place.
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

/** A small paper ticket lying flat (about 0.3 m): cream card with a red stripe; stamped, it has a green stamp too. Drawn big enough to see across the platform. */
export function ticket(/** @type {boolean} */ stamped = false) {
  const g = new THREE.Group();
  g.name = 'railwayhalt-story:ticket';
  mesh(new THREE.BoxGeometry(0.34, 0.015, 0.2), lit(0xf3e8c8), 0, 0.02, 0, g);
  mesh(new THREE.BoxGeometry(0.34, 0.018, 0.04), lit(0xc8372d), 0, 0.022, 0.06, g);
  if (stamped) mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 10), lit(0x3a9a4a), -0.08, 0.03, -0.03, g);
  g.scale.setScalar(1.5);
  return g;
}

/** The little ticket post at Far End: a short timber post with a slotted box and a green cap. */
export function post() {
  const g = new THREE.Group();
  g.name = 'railwayhalt-story:post';
  mesh(new THREE.BoxGeometry(0.14, 0.9, 0.14), lit(0x7a5a3a), 0, 0.45, 0, g);
  mesh(new THREE.BoxGeometry(0.4, 0.28, 0.26), lit(0xb08850), 0, 1.0, 0, g);
  mesh(new THREE.BoxGeometry(0.44, 0.05, 0.3), lit(0x3a9a4a), 0, 1.17, 0, g);
  mesh(new THREE.BoxGeometry(0.22, 0.03, 0.02), lit(0x2a1c14), 0, 1.02, 0.135, g);
  return g;
}

/** A soft warm glow (a pulse the caller drives). */
export function halo(/** @type {number} */ r = 0.5, color = 0xffd79a) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }));
  o.castShadow = false; o.userData.noCast = true; o.name = 'railwayhalt-story:halo';
  return Object.assign(o, { pulse(/** @type {number} */ t, /** @type {boolean} */ still) { const k = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.6); o.scale.setScalar(0.85 + 0.25 * k); /** @type {THREE.MeshBasicMaterial} */ (o.material).opacity = 0.28 + 0.2 * k; } });
}

/** The cream hen of Far End (facing +z): a round body, a tail, a head with a beak and a red comb. */
export function hen() {
  const g = new THREE.Group();
  g.name = 'railwayhalt-story:hen';
  const body = mesh(new THREE.SphereGeometry(0.26, 10, 8), lit(0xf4ead4), 0, 0.34, 0, g);
  body.scale.set(1, 0.9, 1.15);
  mesh(new THREE.ConeGeometry(0.11, 0.26, 5), lit(0xe6dcc0), 0, 0.46, -0.3, g).rotation.x = -0.9;
  const head = mesh(new THREE.SphereGeometry(0.11, 8, 6), lit(0xf4ead4), 0, 0.64, 0.2, g);
  mesh(new THREE.ConeGeometry(0.04, 0.1, 4).rotateX(Math.PI / 2), lit(0xe8a030), 0, 0.63, 0.32, g);
  mesh(new THREE.SphereGeometry(0.04, 6, 5), lit(0xd8402c), 0, 0.76, 0.2, g);
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.018, 5, 4), lit(0x2a1c14), s * 0.06, 0.67, 0.29, g);
  g.scale.setScalar(1.5);
  return Object.assign(g, { head });
}

/** A small yellow duck on the water (facing +z). */
export function duck() {
  const g = new THREE.Group();
  g.name = 'railwayhalt-story:duck';
  const body = mesh(new THREE.SphereGeometry(0.2, 10, 8), lit(0xf1d04a), 0, 0.12, 0, g);
  body.scale.set(0.9, 0.7, 1.2);
  mesh(new THREE.SphereGeometry(0.1, 8, 6), lit(0xf1d04a), 0, 0.34, 0.2, g);
  mesh(new THREE.ConeGeometry(0.04, 0.1, 4).rotateX(Math.PI / 2), lit(0xe8832a), 0, 0.32, 0.31, g);
  g.scale.setScalar(1.5);
  return g;
}

/** The stationmaster's bubble: what she points at (a ticket, a pond, a flag). */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'railwayhalt-story:bubble';
  mesh(new THREE.SphereGeometry(0.3, 12, 10), glow(0xffffff, 0.55), 0, 0, 0, g);
  const pics = {
    ticket: mesh(new THREE.BoxGeometry(0.28, 0.18, 0.04), glow(0xf3e2a8), 0, 0, 0, g),
    pond: mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 14).rotateX(Math.PI / 2), glow(0x5aa2d8), 0, 0, 0, g),
    flag: mesh(new THREE.BoxGeometry(0.24, 0.16, 0.03), glow(0x3a9a4a), 0.04, 0.05, 0, g),
  };
  g.scale.setScalar(1.6); // (seen from across the platform)
  g.visible = false;
  return { group: g, show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [n, m] of Object.entries(pics)) m.visible = n === name; } };
}
