// The Highlands story's things, drawn plain (primitives and one lit or basic material each; the host frees them when the walk ends): the lantern,
// the warm circle it throws, the bothy's lit window and Bramble's little picture bubble. Warm and round; nothing sharp.
import * as THREE from 'three';

const lit = (/** @type {number} */ color, roughness = 0.7) => new THREE.MeshStandardMaterial({ color, roughness });
const glow = (/** @type {number} */ color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, fog: false });
const mesh = (/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Material} */ m, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Object3D} */ into) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = false;
  o.userData.noCast = true;
  into.add(o);
  return o;
};
const IRON = 0x2c2a28, GLASS = 0xb8c4c4, FLAME = 0xffd27a, WOOD = 0x5a4232;

/** A small square lantern, its foot at `body`'s origin. `light(on)` fills it with flame-light and a halo. */
export function lantern() {
  const g = new THREE.Group(), body = new THREE.Group();
  g.name = 'scottishhighlands-story:lantern';
  g.add(body);
  const iron = lit(IRON), dark = lit(GLASS, 0.3);
  const bright = glow(FLAME);
  const pane = mesh(new THREE.BoxGeometry(0.19, 0.22, 0.19), dark, 0, 0.17, 0, body);
  for (const y of [0.03, 0.31]) mesh(new THREE.BoxGeometry(0.25, 0.06, 0.25), iron, 0, y, 0, body);
  mesh(new THREE.TorusGeometry(0.09, 0.015, 6, 14, Math.PI), iron, 0, 0.34, 0, body); // the handle
  const halo = mesh(new THREE.SphereGeometry(0.42, 14, 10), glow(FLAME, 0.22), 0, 0.17, 0, body);
  halo.visible = false;
  return {
    group: g,
    body,
    light(/** @type {boolean} */ on) { pane.material = on ? bright : dark; halo.visible = on; },
    free() { dark.dispose(); bright.dispose(); },
  };
}

/** The soft warm circle on the ground round the lit lantern. */
export function lightPool() {
  const g = new THREE.Group();
  g.name = 'scottishhighlands-story:pool';
  for (const [r, o] of [[2.6, 0.09], [1.6, 0.1], [0.8, 0.13]]) mesh(new THREE.CircleGeometry(r, 28).rotateX(-Math.PI / 2), glow(FLAME, o), 0, r * 0.004, 0, g);
  g.visible = false;
  return g;
}

/** The bothy's little window beside its door, facing west (-x): dark panes until `light(true)`. */
export function bothyWindow() {
  const g = new THREE.Group();
  g.name = 'scottishhighlands-story:window';
  const dark = lit(0x39424a, 0.4), bright = glow(0xffd98a);
  mesh(new THREE.BoxGeometry(0.1, 0.68, 0.68), lit(WOOD), 0, 0, 0, g);
  const pane = mesh(new THREE.BoxGeometry(0.04, 0.54, 0.54), dark, -0.05, 0, 0, g);
  mesh(new THREE.BoxGeometry(0.04, 0.05, 0.56), lit(WOOD), -0.07, 0, 0, g);
  mesh(new THREE.BoxGeometry(0.04, 0.56, 0.05), lit(WOOD), -0.07, 0, 0, g);
  const halo = mesh(new THREE.SphereGeometry(0.6, 14, 10), glow(0xffd98a, 0.16), -0.2, 0, 0, g);
  halo.visible = false;
  return {
    group: g,
    light(/** @type {boolean} */ on) { pane.material = on ? bright : dark; halo.visible = on; },
    free() { dark.dispose(); bright.dispose(); },
  };
}

/** A picture bubble: a pale ball with a lantern (who she needs) or a heart (all is well). `show(name)`; null hides it. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'scottishhighlands-story:bubble';
  mesh(new THREE.SphereGeometry(0.3, 14, 10), glow(0xffffff, 0.6), 0, 0, 0, g);
  const lamp = new THREE.Group();
  mesh(new THREE.BoxGeometry(0.13, 0.15, 0.13), glow(0xffb84a), 0, 0, 0, lamp);
  for (const y of [-0.1, 0.1]) mesh(new THREE.BoxGeometry(0.17, 0.04, 0.17), glow(IRON), 0, y, 0, lamp);
  const heart = new THREE.Group();
  for (const x of [-0.065, 0.065]) mesh(new THREE.SphereGeometry(0.09, 10, 8), glow(0xf0708a), x, 0.04, 0, heart);
  mesh(new THREE.ConeGeometry(0.135, 0.17, 10).rotateZ(Math.PI), glow(0xf0708a), 0, -0.07, 0, heart);
  g.add(lamp, heart);
  const pics = { lantern: lamp, heart };
  g.scale.setScalar(1.5);
  g.visible = false;
  return {
    group: g,
    show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [k, m] of Object.entries(pics)) m.visible = k === name; },
  };
}
