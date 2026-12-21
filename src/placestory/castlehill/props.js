// The story's own small things, drawn plain (primitives and one lit material each; the host frees them when the walk ends): the twine ball and the bell rope (lying things she can take), the rope's end hanging from the nest,
// the rope on the bell, three saucers, a story jackdaw, and the speech bubbles with their pictures (a bell, a ball of twine).
import * as THREE from 'three';

const mat = (/** @type {number} */ color, roughness = 0.8) => new THREE.MeshStandardMaterial({ color, roughness });
const part = (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ color, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Object3D} */ g) => {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z);
  m.castShadow = false;
  m.userData.noCast = true;
  g.add(m);
  return m;
};
const WING_Y = 0.2; // (an offset inside the jackdaw's own group)
const TWINE = 0xd9bd7c, ROPE = 0xb98a4e, INK = 0x2b2f36, GOLD = 0xd2a93a;

/** The gardener's old ball of twine, about 0.3 m across, with a loose end (a child must see it across the yard). */
export function twineBall() {
  const g = new THREE.Group();
  g.name = 'castlehill-story:twine';
  part(new THREE.SphereGeometry(0.13, 10, 8), TWINE, 0, 0.14, 0, g);
  for (const r of [0.3, 0.9, 1.5]) part(new THREE.TorusGeometry(0.135, 0.012, 5, 14), 0xb59858, 0, 0.14, 0, g).rotation.set(r, r * 0.7, 0);
  part(new THREE.CylinderGeometry(0.01, 0.01, 0.22, 4), TWINE, 0.16, 0.04, 0.05, g).rotation.z = Math.PI / 2;
  g.scale.setScalar(1.8);
  return g;
}
/** The bell rope, coiled on the ground: three rings and a frayed end, about 0.4 m across. */
export function ropeCoil() {
  const g = new THREE.Group();
  g.name = 'castlehill-story:rope';
  for (let i = 0; i < 3; i++) part(new THREE.TorusGeometry(0.15 - i * 0.025, 0.03, 6, 14), ROPE, 0, 0.04 + i * 0.05, 0, g).rotation.x = Math.PI / 2;
  part(new THREE.CylinderGeometry(0.03, 0.04, 0.3, 6), ROPE, 0.2, 0.05, 0.1, g).rotation.z = Math.PI / 2;
  g.scale.setScalar(1.7);
  return g;
}
/** The rope's end hanging from the nest, down a metre (`gone()` puts it away once she has swapped for it). */
export function nestRope() {
  const g = new THREE.Group();
  g.name = 'castlehill-story:nestrope';
  part(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6), ROPE, 0, -0.55, 0, g);
  part(new THREE.SphereGeometry(0.09, 6, 5), 0xd9bd7c, 0, -1.12, 0, g);
  g.scale.setScalar(1.6);
  return { group: g, gone() { g.visible = false; } };
}
/** The rope on the bell: it hangs from the bell's cross-beam down to a reach (hidden until the ring). */
export function bellRope() {
  const g = new THREE.Group();
  g.name = 'castlehill-story:bellrope';
  part(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), ROPE, 0, 0.8, 0, g);
  part(new THREE.SphereGeometry(0.09, 6, 5), ROPE, 0, 0.0, 0, g);
  g.visible = false;
  return g;
}
/** Three saucers, which fade in (`show(k)`, 0..1): a round pale dish with a pinch of food. */
export function saucers(/** @type {readonly { x: number, z: number }[]} */ at) {
  const g = new THREE.Group();
  g.name = 'castlehill-story:saucers';
  /** @type {THREE.Object3D[]} */ const all = [];
  for (const p of at) {
    const s = new THREE.Group();
    s.position.x = p.x;
    s.position.z = p.z;
    part(new THREE.CylinderGeometry(0.26, 0.2, 0.06, 12), 0xf3f0e6, 0, 0.03, 0, s);
    part(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 12), 0xe8a3a0, 0, 0.055, 0, s);
    s.scale.setScalar(0.001);
    g.add(s);
    all.push(s);
  }
  g.visible = false;
  return { group: g, items: all, show(/** @type {number} */ k) { g.visible = k > 0; for (const s of all) s.scale.setScalar(Math.max(0.001, k)); } };
}
/** A jackdaw for its ring round the castle: a grey-black body, a pale nape, a short beak, two wings that `flap(k)` swings (k in radians). */
export function storyJackdaw() {
  const g = new THREE.Group();
  g.name = 'castlehill-story:jackdaw';
  const body = part(new THREE.SphereGeometry(0.1, 8, 6), 0x3a3d44, 0, 0.16, 0, g);
  body.scale.set(0.9, 0.9, 1.5);
  part(new THREE.SphereGeometry(0.06, 8, 6), 0x3a3d44, 0, 0.27, 0.12, g);
  part(new THREE.SphereGeometry(0.045, 6, 5), 0xa7abb2, 0, 0.27, 0.07, g);
  part(new THREE.ConeGeometry(0.022, 0.09, 5), 0x14161c, 0, 0.26, 0.2, g).rotation.x = Math.PI / 2;
  /** @type {THREE.Object3D[]} */ const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group();
    w.position.x = s * 0.08;
    w.position.y = WING_Y;
    part(new THREE.BoxGeometry(0.3, 0.015, 0.16), 0x2a2d33, s * 0.15, 0, 0, w);
    g.add(w);
    wings.push(w);
  }
  g.scale.setScalar(3);
  return { group: g, flap(/** @type {number} */ k) { wings[0].rotation.z = k; wings[1].rotation.z = -k; } };
}

/** A speech bubble with a picture in it: 'bell' or 'twine'. */
export function bubble(/** @type {'bell' | 'twine'} */ icon) {
  const g = new THREE.Group();
  g.name = `castlehill-story:bubble-${icon}`;
  const disc = part(new THREE.SphereGeometry(0.32, 12, 8), 0xffffff, 0, 0, 0, g);
  disc.scale.set(1, 1, 0.25);
  const pic = new THREE.Group();
  pic.position.z = 0.1;
  g.add(pic);
  if (icon === 'bell') {
    part(new THREE.CylinderGeometry(0.07, 0.17, 0.24, 12), GOLD, 0, -0.02, 0, pic);
    part(new THREE.BoxGeometry(0.4, 0.03, 0.02), INK, 0, 0.17, 0, pic);
    part(new THREE.SphereGeometry(0.04, 6, 5), INK, 0, -0.17, 0.01, pic);
  } else {
    part(new THREE.SphereGeometry(0.15, 10, 8), 0xd9bd7c, -0.03, 0.03, 0, pic);
    for (const r of [0.5, 1.2]) part(new THREE.TorusGeometry(0.152, 0.018, 5, 14), 0x9c7f3e, -0.03, 0.03, 0, pic).rotation.set(r, r * 0.8, 0);
    part(new THREE.BoxGeometry(0.17, 0.03, 0.02), 0xd9bd7c, 0.12, -0.14, 0, pic).rotation.z = 0.5;
  }
  g.scale.setScalar(1.5);
  return g;
}
