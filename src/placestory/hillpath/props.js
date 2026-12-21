// The Long Hill story's things, drawn plain (primitives and one lit or basic material each; the host frees them when the walk ends): a wooden tea tray with a cup and a pot, a fallen leaf, the icon bubble (a tray, a leaf,
// a ring, an up-arrow) and a small sit-ring. Matte and round, daylight only: nothing here glows or is lit (spec section 4), and no writing on anything (R3).
import * as THREE from 'three';

const lit = (/** @type {number} */ color, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });
const flat = (/** @type {number} */ color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: false });
const mesh = (/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Material} */ m, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Object3D} */ into) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = false;
  o.userData.noCast = true;
  into.add(o);
  return o;
};
const WOOD = 0x8a5f3a, CLAY = 0xb0764f, CREAM = 0xf1e8d4, LEAF = 0xb8a45a, GREEN = 0x6fa65a, BLUE = 0x5b8fb0;

/** A tea tray about 0.6 m across: a round wooden tray with a pot and one cup on it (not lit, never steaming light). The origin is the tray's underside on the ground. */
export function tray() {
  const g = new THREE.Group();
  g.name = 'hillpath-story:tray';
  mesh(new THREE.CylinderGeometry(0.3, 0.27, 0.05, 14), lit(WOOD), 0, 0.03, 0, g);
  mesh(new THREE.SphereGeometry(0.1, 10, 8).scale(1, 0.85, 1), lit(CLAY, 0.7), -0.06, 0.14, 0, g); // the pot
  mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.05, 8), lit(CLAY, 0.7), -0.06, 0.25, 0, g); // its lid knob
  mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.07, 10), lit(CREAM, 0.6), 0.15, 0.09, 0.04, g); // the cup
  g.scale.setScalar(1.5); // a child must see it across the yard
  return g;
}

/** A fallen leaf: a flat pale ellipse about 0.4 m long lying on the earth, with a short stalk. Rounded, never sharp. */
export function leaf(/** @type {boolean} */ halo = true) {
  const g = new THREE.Group();
  g.name = 'hillpath-story:leaf';
  mesh(new THREE.SphereGeometry(0.12, 8, 6).scale(2, 0.12, 0.8), lit(LEAF, 0.95), 0, 0.03, 0, g);
  mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.12, 4).rotateZ(Math.PI / 2), lit(0x7a6a34), 0.3, 0.03, 0, g);
  if (halo) mesh(new THREE.SphereGeometry(0.4, 10, 8), flat(0xe8f0c8, 0.2), 0, 0.15, 0, g).userData.halo = true;
  g.scale.setScalar(1.3);
  return g;
}

/** The icon bubble: a pale ball with a small picture inside (a tray, a leaf, a ring, an up-arrow), floating over what the animal points at. `show(name)`; null hides it. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'hillpath-story:bubble';
  mesh(new THREE.SphereGeometry(0.3, 12, 10), flat(0xffffff, 0.55), 0, 0, 0, g);
  const trayPic = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.03, 12), flat(WOOD), 0, -0.04, 0, trayPic);
  mesh(new THREE.SphereGeometry(0.06, 8, 6), flat(CLAY), -0.02, 0.03, 0, trayPic);
  g.add(trayPic);
  const leafPic = mesh(new THREE.SphereGeometry(0.1, 8, 6).scale(1.8, 0.3, 0.9), flat(GREEN), 0, 0, 0, g);
  const upPic = mesh(new THREE.ConeGeometry(0.12, 0.3, 5), flat(BLUE), 0, 0, 0, g);
  const ringPic = mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 14), flat(BLUE), 0, 0, 0, g);
  const pics = { tray: trayPic, leaf: leafPic, up: upPic, ring: ringPic };
  g.scale.setScalar(1.6); // (seen from across the yard)
  g.visible = false;
  return {
    group: g,
    show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [key, m] of Object.entries(pics)) m.visible = key === name; },
  };
}

/** A soft ring on the earth where she sat beside the fox kit: flat and pale; `show(k)` 0 hides it. */
export function sitRing() {
  const g = new THREE.Group();
  g.name = 'hillpath-story:sit';
  const r = mesh(new THREE.RingGeometry(0.7, 0.9, 24).rotateX(-Math.PI / 2), flat(0xf2ecd6, 0.7), 0, 0, 0, g);
  g.visible = false;
  return {
    group: g,
    show(/** @type {number} */ k) { g.visible = k > 0; r.scale.setScalar(0.6 + 0.6 * Math.min(1, k)); /** @type {THREE.MeshBasicMaterial} */ (r.material).opacity = 0.7 * (1 - 0.5 * Math.min(1, k)); },
  };
}
