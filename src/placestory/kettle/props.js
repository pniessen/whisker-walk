// The Geyser Basin story's own small things, drawn plain (primitives, one unlit material each; the host frees them when the walk ends): Ranger Ivy's bubble (a paw, a puff of steam, the big geyser's plume, a map stamp)
// and the glow on each paw plate (a flat disc that grows while she stands on it and stays lit). Nothing here casts a shadow. The steam itself is NOT drawn here: it is the walk's own particle burst (index.js).
import * as THREE from 'three';

const glow = (/** @type {number} */ color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
const mark = (/** @type {THREE.Object3D} */ o) => { o.userData.noCast = true; o.castShadow = false; return o; };
const mesh = (/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Material} */ mat, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Group} */ g) => {
  const m = mark(new THREE.Mesh(geo, mat));
  m.position.set(x, y, z);
  g.add(m);
  return m;
};

/** Ranger Ivy's bubble: a pale ball with a small picture inside it (a paw, a puff, the big plume, a stamp), floating over what she points at. `show(name)`; null hides it. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'kettle-story:bubble';
  mesh(new THREE.SphereGeometry(0.3, 12, 10), glow(0xffffff, 0.84), 0, 0, 0, g);
  const paw = new THREE.Group(), puff = new THREE.Group(), plume = new THREE.Group(), stamp = new THREE.Group();
  mesh(new THREE.SphereGeometry(0.1, 8, 6).scale(1.2, 0.9, 1), glow(0x8a5a3c), 0, -0.05, 0, paw);
  for (const x of [-0.12, 0, 0.12]) mesh(new THREE.SphereGeometry(0.045, 8, 6), glow(0x8a5a3c), x, 0.08 + (x === 0 ? 0.04 : 0), 0, paw);
  for (const [x, y, r] of [[-0.08, -0.06, 0.09], [0.07, -0.02, 0.1], [-0.02, 0.09, 0.08]]) mesh(new THREE.SphereGeometry(r, 10, 8), glow(0x9fb0b6), x, y, 0, puff);
  mesh(new THREE.ConeGeometry(0.1, 0.34, 8), glow(0xb58f5e), 0, -0.04, 0, plume);
  for (const [x, y, r] of [[-0.09, 0.14, 0.07], [0.08, 0.13, 0.07], [0, 0.2, 0.08]]) mesh(new THREE.SphereGeometry(r, 10, 8), glow(0x8fa8b0), x, y, 0, plume);
  mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 12).rotateX(Math.PI / 2), glow(0xb8483a), 0, -0.06, 0, stamp);
  mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.16, 8), glow(0x7a5c34), 0, 0.06, 0, stamp);
  const pics = { paw, puff, plume, stamp };
  for (const p of Object.values(pics)) g.add(p);
  g.scale.setScalar(1.6); // (seen from across the boardwalk)
  g.visible = false;
  return {
    group: g,
    show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [k, p] of Object.entries(pics)) p.visible = k === name; },
  };
}

/** The glow on a paw plate: a flat warm disc laid a hair over the boards. `fill(k)`: 0 hides it, 0..1 grows it while she stands there, 1 is the full lit plate. */
export function plateGlow(/** @type {{ x: number, z: number }} */ at, /** @type {number} */ y, /** @type {number} */ i) {
  const m = mark(new THREE.Mesh(new THREE.CircleGeometry(0.62, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })));
  m.name = `kettle-story:plate${i}`;
  m.position.set(at.x, y + 0.04, at.z);
  m.visible = false;
  return { mesh: m, fill(/** @type {number} */ k) { m.visible = k > 0; m.scale.setScalar(Math.max(0.05, Math.min(1, k))); } };
}
