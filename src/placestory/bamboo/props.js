// The Quiet Chimes' things, drawn plain (primitives and one basic or lit material each; the host frees them when the walk ends): a bamboo wind-chime (five hollow tubes on a ring: carried, then hung on a post's hook), the story's
// frog and its lily pad, and the guides' icon bubble (a pale ball with a chime in it). Soft pale greens and woods; nothing sharp: a young reader's place.
import * as THREE from 'three';

const lit = (/** @type {number} */ color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness });
const glow = (/** @type {number} */ color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: false });
const mesh = (/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Material} */ m, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Object3D} */ into) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = false;
  o.userData.noCast = true;
  into.add(o);
  return o;
};
const move = (/** @type {THREE.Object3D} */ o, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => { o.position.set(x, y, z); };
const TUBES = [[-0.1, 0.42], [-0.05, 0.3], [0, 0.5], [0.05, 0.34], [0.1, 0.4]]; // x offset (towards the ring's rim), length of each tube

/**
 * A bamboo wind-chime: a wooden ring and five hollow pale tubes hanging from it on cords. About 0.5 m tall; its origin is the ring's top (the point it hangs from).
 * `sway(a)` swings the tubes by `a` radians; a still chime is `sway(0)`.
 */
export function chime() {
  const g = new THREE.Group();
  g.name = 'bamboo-story:chime';
  mesh(new THREE.TorusGeometry(0.11, 0.015, 5, 12).rotateX(Math.PI / 2), lit(0x8a6a38), 0, -0.1, 0, g);
  const swing = new THREE.Group();
  move(swing, 0, -0.1, 0);
  g.add(swing);
  TUBES.forEach(([x, len], i) => {
    const z = (i % 2 ? 0.05 : -0.05);
    mesh(new THREE.CylinderGeometry(0.018, 0.018, len, 6, 1, true), lit(0xd8d8a8), x * 1.4, -len / 2 - 0.04, z, swing);
  });
  mesh(new THREE.SphereGeometry(0.03, 6, 5), lit(0x7a5a36), 0, -0.2, 0, swing);
  return { group: g, sway(/** @type {number} */ a) { swing.rotation.z = a; swing.rotation.x = a * 0.6; } };
}

/** A chime lying on its side on the ground (the one to find and carry), its ring end at the origin and the tubes along +x; about 0.6 m long. */
export function lyingChime() {
  const g = new THREE.Group();
  g.name = 'bamboo-story:chime-lying';
  const c = chime().group;
  c.rotation.z = Math.PI / 2;
  move(c, 0, 0.14, 0);
  c.scale.setScalar(1.3);
  g.add(c);
  return g;
}

/** A small flat lily pad (a green disc with a notch), about 0.5 m across. */
export function lilyPad() {
  const g = new THREE.Group();
  g.name = 'bamboo-story:pad';
  mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.02, 12), lit(0x4f8a4a), 0, 0.05, 0, g);
  mesh(new THREE.SphereGeometry(0.05, 6, 5), lit(0xe8b8c8), 0.08, 0.09, 0.04, g);
  return g;
}

/** The story's frog (facing +z): a green body, two pale eyes. It sits, and `hop(u)` lifts it on a low arc for u in 0..1. */
export function frog() {
  const g = new THREE.Group();
  g.name = 'bamboo-story:frog';
  const body = new THREE.Group();
  g.add(body);
  mesh(new THREE.SphereGeometry(0.1, 8, 6), lit(0x6f9a48), 0, 0.08, 0, body).scale.set(1, 0.8, 1.2);
  mesh(new THREE.SphereGeometry(0.03, 6, 5), lit(0xe6dfa8), -0.05, 0.16, 0.07, body);
  mesh(new THREE.SphereGeometry(0.03, 6, 5), lit(0xe6dfa8), 0.05, 0.16, 0.07, body);
  return { group: g, hop(/** @type {number} */ u) { body.position.y = Math.sin(Math.min(1, Math.max(0, u)) * Math.PI) * 0.35; } };
}

/** A guide's bubble: a pale ball with a small picture in it (a chime, or a note once the wind plays), floating over its head. `show(name)`; null hides it. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'bamboo-story:bubble';
  mesh(new THREE.SphereGeometry(0.3, 12, 10), glow(0xffffff, 0.55), 0, 0, 0, g);
  const pics = {
    chime: new THREE.Group(),
    note: mesh(new THREE.SphereGeometry(0.09, 8, 6), glow(0x9ad0c0), 0, -0.03, 0, g),
  };
  [-0.1, 0, 0.1].forEach((x, i) => mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.16 + (i === 1 ? 0.08 : 0), 6), glow(0xd8c890), x, 0.02 - (i === 1 ? 0.04 : 0), 0, pics.chime));
  g.add(pics.chime);
  g.scale.setScalar(1.6); // (seen from across the track)
  g.visible = false;
  return {
    group: g,
    show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [k, m] of Object.entries(pics)) m.visible = k === name; },
  };
}
