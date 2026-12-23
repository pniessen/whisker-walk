// The Floating Market story's things, drawn plain (primitives and one lit or basic material each; the host frees them when the walk ends): a mango, a bundle of herbs, a bowl of noodles, a posy of flowers,
// the little woven mats they lie on, Gran's lunch mat (with its jar and bowls), the warmest mat, and the icon bubble the sellers point with. Warm colours, round shapes; nothing sharp, no writing, no garland, no costume.
import * as THREE from 'three';

const lit = (/** @type {number} */ color, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });
const glow = (/** @type {number} */ color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: false });
const add = (/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Material} */ m, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Object3D} */ into) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = false;
  o.userData.noCast = true;
  into.add(o);
  return o;
};
const TOP = 0.03; // the lunch mat's cloth: what lies on it sits this high
const MANGO = 0xf0a030, LEAF = 0x4f8f44, CREAM = 0xf2e6c4, REED = 0xb89a62, TEAL = 0x3f8c7a, SKY = 0x3f8fc4, PINK = 0xe07a9a, SUN = 0xf5d04a;

/** A mango, about 0.3 m: a plump orange body with a green leaf (it lies on its little woven mat). */
export function mango() {
  const g = new THREE.Group();
  g.name = 'floatingmarket-story:mango';
  add(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 14), lit(REED), 0, 0.02, 0, g); // (the woven mat it lies on)
  const body = add(new THREE.SphereGeometry(0.15, 10, 8), lit(MANGO, 0.5), 0, 0.17, 0, g);
  body.scale.set(1.15, 0.9, 0.95);
  add(new THREE.ConeGeometry(0.06, 0.16, 4), lit(LEAF), 0.04, 0.34, 0, g).rotation.z = -0.5;
  g.scale.setScalar(1.5); // (seen from across the planks)
  return g;
}
/** A bundle of herbs, about 0.5 m: green sprigs tied with string, on a woven mat. */
export function herbs() {
  const g = new THREE.Group();
  g.name = 'floatingmarket-story:herbs';
  add(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 14), lit(REED), 0, 0.02, 0, g);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    add(new THREE.ConeGeometry(0.07, 0.5, 4), lit(i % 2 ? LEAF : 0x6fa858), Math.cos(a) * 0.09, 0.26, Math.sin(a) * 0.09, g).rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
  }
  add(new THREE.TorusGeometry(0.075, 0.02, 4, 8).rotateX(Math.PI / 2), lit(0xc9a060), 0, 0.14, 0, g);
  g.scale.setScalar(1.5);
  return g;
}
/** A bowl of noodles, about 0.3 m: a cream bowl with a pale heap and a little steam, on a woven mat. */
export function bowl() {
  const g = new THREE.Group();
  g.name = 'floatingmarket-story:bowl';
  add(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 14), lit(REED), 0, 0.02, 0, g);
  add(new THREE.CylinderGeometry(0.2, 0.12, 0.16, 12), lit(0xe8e2d4, 0.4), 0, 0.12, 0, g);
  add(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 12), lit(0xf0d890), 0, 0.2, 0, g);
  add(new THREE.SphereGeometry(0.08, 8, 6), lit(LEAF), 0.04, 0.23, 0.02, g);
  for (const x of [-0.05, 0.05]) add(new THREE.SphereGeometry(0.035, 6, 5), glow(0xffffff, 0.45), x, 0.34 + Math.abs(x), 0, g);
  g.scale.setScalar(1.5);
  return g;
}
/** A posy of flowers, about 0.5 m: five stalks tied together, round yellow, pink and white heads, on a woven mat. */
export function posy() {
  const g = new THREE.Group();
  g.name = 'floatingmarket-story:posy';
  add(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 14), lit(REED), 0, 0.02, 0, g);
  const heads = [SUN, PINK, 0xffffff, SUN, PINK];
  heads.forEach((c, i) => {
    const a = (i / heads.length) * Math.PI * 2;
    const x = Math.cos(a) * 0.1, z = Math.sin(a) * 0.1;
    add(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 4), lit(LEAF), x * 0.6, 0.23, z * 0.6, g).rotation.set(z * 1.2, 0, -x * 1.2);
    add(new THREE.SphereGeometry(0.075, 8, 6), lit(c, 0.6), x, 0.46, z, g);
  });
  add(new THREE.TorusGeometry(0.03, 0.012, 4, 8).rotateX(Math.PI / 2), lit(TEAL), 0, 0.18, 0, g);
  g.scale.setScalar(1.5);
  return g;
}

/** Gran's lunch mat, about 1.6 x 1.1 m: a striped cloth on the planks. `stage(on)` shows what has been put on it: the mango, the bowl of noodles, the jar of flowers. */
export function lunchMat() {
  const g = new THREE.Group();
  g.name = 'floatingmarket-story:lunchmat';
  add(new THREE.BoxGeometry(1.6, 0.03, 1.1), lit(CREAM), 0, 0.015, 0, g);
  for (const z of [-0.4, 0, 0.4]) add(new THREE.BoxGeometry(1.6, 0.034, 0.12), lit(TEAL), 0, 0.017, z, g);
  const on = {
    fruit: new THREE.Group(), bowl: new THREE.Group(), posy: new THREE.Group(),
  };
  add(new THREE.SphereGeometry(0.12, 8, 6), lit(MANGO, 0.5), 0, 0.12, 0, on.fruit).scale.set(1.15, 0.9, 0.95);
  on.fruit.position.set(-0.5, TOP, 0.2);
  add(new THREE.CylinderGeometry(0.16, 0.1, 0.12, 10), lit(0xe8e2d4, 0.4), 0, 0.09, 0, on.bowl);
  add(new THREE.CylinderGeometry(0.135, 0.135, 0.03, 10), lit(0xf0d890), 0, 0.15, 0, on.bowl);
  add(new THREE.SphereGeometry(0.03, 6, 5), glow(0xffffff, 0.45), 0, 0.26, 0, on.bowl);
  on.bowl.position.set(0.1, TOP, 0.15);
  add(new THREE.CylinderGeometry(0.09, 0.075, 0.22, 10), lit(0x7aa8c8, 0.5), 0, 0.11, 0, on.posy);
  for (const [i, c] of [SUN, PINK, 0xffffff].entries()) add(new THREE.SphereGeometry(0.065, 8, 6), lit(c, 0.6), (i - 1) * 0.08, 0.3 + (i === 1 ? 0.06 : 0), (i - 1) * 0.02, on.posy);
  on.posy.position.set(0.55, TOP, -0.15);
  for (const o of Object.values(on)) { o.visible = false; g.add(o); }
  return { group: g, stage(/** @type {'fruit' | 'bowl' | 'posy'} */ id, /** @type {boolean} */ shown) { on[id].visible = shown; } };
}

/** The warmest mat: a thick round cushion in warm red and gold with a soft glow on the planks around it; `glowAt(k)` 0..1. */
export function cushion() {
  const g = new THREE.Group();
  g.name = 'floatingmarket-story:cushion';
  add(new THREE.CylinderGeometry(0.5, 0.5, 0.14, 16), lit(0xc9694a), 0, 0.07, 0, g);
  add(new THREE.CylinderGeometry(0.34, 0.34, 0.16, 14), lit(0xe8b45a), 0, 0.075, 0, g);
  const pool = add(new THREE.CircleGeometry(1.1, 20).rotateX(-Math.PI / 2), glow(0xffd070, 0), 0, 0.02, 0, g);
  g.visible = false;
  return { group: g, glowAt(/** @type {number} */ k) { g.visible = k > 0; pool.material.opacity = 0.3 * k; } };
}

/** The small blue bird that shows where the herbs lie, about 0.3 m: a round sky-blue body, a pale breast, an orange beak and two wings; `flap(k)` -1..1 lifts the wings, `hop(y)` raises it. */
export function blueBird() {
  const g = new THREE.Group();
  g.name = 'floatingmarket-story:bird';
  const body = new THREE.Group();
  g.add(body);
  add(new THREE.SphereGeometry(0.1, 10, 8), lit(SKY, 0.6), 0, 0.12, 0, body).scale.set(1.3, 1, 1);
  add(new THREE.SphereGeometry(0.06, 8, 6), lit(CREAM), 0.05, 0.1, 0, body);
  add(new THREE.SphereGeometry(0.065, 8, 6), lit(SKY, 0.6), 0.1, 0.21, 0, body);
  add(new THREE.ConeGeometry(0.022, 0.07, 4).rotateZ(-Math.PI / 2), lit(MANGO), 0.18, 0.21, 0, body);
  add(new THREE.ConeGeometry(0.04, 0.12, 4).rotateZ(Math.PI / 2 + 0.3), lit(SKY, 0.6), -0.16, 0.15, 0, body);
  const wings = [-1, 1].map((s) => {
    const w = new THREE.Group();
    w.position.set(0, 0.15, s * 0.08);
    add(new THREE.BoxGeometry(0.14, 0.015, 0.14), lit(0x2f6fa0, 0.6), -0.02, 0, s * 0.07, w);
    body.add(w);
    return { w, s };
  });
  g.scale.setScalar(1.6); // (small, but seen from the bridge)
  return {
    group: g,
    flap(/** @type {number} */ k) { for (const { w, s } of wings) w.rotation.x = s * (0.2 + 0.9 * k); },
    hop(/** @type {number} */ y) { body.position.y = y; },
  };
}

/** A bright glint that turns over the thing she is sent to pick up (seen from afar, so a running cat slows for it). */
export function glint() {
  const g = new THREE.Group();
  g.name = 'floatingmarket-story:glint';
  add(new THREE.OctahedronGeometry(0.16), glow(0xffe27a, 0.9), 0, 0, 0, g);
  g.visible = false;
  return g;
}

/** The sellers' bubble: a pale ball with a small picture inside it (a mango, a bird, herbs, a bowl, flowers, a mat), floating over what they point at. `show(name)`; null hides it. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'floatingmarket-story:bubble';
  add(new THREE.SphereGeometry(0.3, 12, 10), glow(0xffffff, 0.55), 0, 0, 0, g);
  const pics = {
    fruit: add(new THREE.SphereGeometry(0.13, 10, 8), glow(MANGO), 0, 0, 0, g),
    bird: add(new THREE.ConeGeometry(0.1, 0.28, 5).rotateZ(Math.PI / 2), glow(SKY), 0, 0, 0, g),
    herbs: add(new THREE.ConeGeometry(0.11, 0.3, 5), glow(LEAF), 0, 0, 0, g),
    bowl: add(new THREE.CylinderGeometry(0.15, 0.09, 0.12, 10), glow(0xe8e2d4), 0, 0, 0, g),
    posy: add(new THREE.SphereGeometry(0.12, 8, 6), glow(PINK), 0, 0, 0, g),
    mat: add(new THREE.BoxGeometry(0.3, 0.04, 0.2), glow(TEAL), 0, 0, 0, g),
  };
  pics.mat.rotation.x = 0.5;
  g.scale.setScalar(1.6); // (seen from across the planks)
  g.visible = false;
  return {
    group: g,
    show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [k, m] of Object.entries(pics)) m.visible = k === name; },
  };
}
