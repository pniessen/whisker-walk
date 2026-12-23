// Clack's Grand Opening's things, drawn plain toys (primitives and one basic or lit material each; the host frees them when the walk ends): the brass key, a lump of coal, the signal flag, the tipper truck, Clack's coal bunker
// with its three lights, the signal post, the points lever, the short way's gold-white dots, a lamp at each station, the string of lights round the table's rim, and Clack's picture bubble. Bright flat toy paints; nothing sharp.
import * as THREE from 'three';

const lit = (/** @type {number} */ color, roughness = 0.8) => new THREE.MeshStandardMaterial({ color, roughness });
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
const named = (/** @type {string} */ name) => { const g = new THREE.Group(); g.name = 'tinytown-story:' + name; return g; };
const BRASS = 0xe0b040, CREAM = 0xf2ead6, RED = 0xc8503c, COAL = 0x2a2624;

/** The big brass key, lying flat (origin on the felt): a round bow, a shaft and two teeth; about 0.7 m long. */
export function keyMesh() {
  const g = named('key');
  mesh(new THREE.TorusGeometry(0.17, 0.05, 6, 12).rotateX(Math.PI / 2), lit(BRASS, 0.4), 0, 0.06, 0, g);
  mesh(new THREE.BoxGeometry(0.5, 0.06, 0.07), lit(BRASS, 0.4), 0.38, 0.06, 0, g);
  mesh(new THREE.BoxGeometry(0.07, 0.06, 0.16), lit(BRASS, 0.4), 0.55, 0.06, 0.08, g);
  mesh(new THREE.BoxGeometry(0.07, 0.06, 0.12), lit(BRASS, 0.4), 0.45, 0.06, 0.07, g);
  return g;
}
/** A lump of coal: a dark rough rock with a pale glint, about 0.4 m. */
export function coalMesh() {
  const g = named('coal');
  mesh(new THREE.IcosahedronGeometry(0.2, 0), lit(COAL, 0.6), 0, 0.17, 0, g).scale.set(1, 0.8, 1.1);
  mesh(new THREE.SphereGeometry(0.04, 5, 4), glow(0xbfc8d0), 0.08, 0.3, 0.06, g);
  return g;
}
/** The signal flag, lying (or planted: `flagOnPole`): a red and white cloth on a stick, about 0.8 m. */
export function flagMesh() {
  const g = named('flag');
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 5).rotateZ(Math.PI / 2), lit(0x7a5430), 0.1, 0.05, 0, g);
  mesh(new THREE.BoxGeometry(0.34, 0.03, 0.26), lit(RED), -0.15, 0.06, 0.1, g);
  mesh(new THREE.BoxGeometry(0.16, 0.035, 0.26), lit(CREAM), -0.28, 0.06, 0.1, g);
  g.scale.setScalar(1.6); // (a toy flag is small, but she must see it)
  return g;
}
/** The toy tipper truck by the Town houses: a red cab and a cream bed tipped up. */
export function tipperTruck() {
  const g = named('truck');
  mesh(new THREE.BoxGeometry(0.9, 0.5, 0.8), lit(RED), 0, 0.45, -0.9, g);
  mesh(new THREE.BoxGeometry(1.0, 0.1, 1.9), lit(0x5a4a3a), 0, 0.25, 0.1, g);
  const bed = mesh(new THREE.BoxGeometry(0.95, 0.5, 1.5), lit(CREAM), 0, 0.7, 0.55, g);
  bed.rotation.x = -0.35;
  for (const sx of [-0.55, 0.55]) for (const sz of [-1, 0.6]) mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 10).rotateZ(Math.PI / 2), lit(0x2a1c14), sx, 0.22, sz, g);
  return g;
}
/** Clack's coal bunker: an open wooden box with three round lights on its front; `lit(n)` glows the first n. About 1.4 m wide. */
export function bunker() {
  const g = named('bunker');
  mesh(new THREE.BoxGeometry(1.5, 0.8, 1.1), lit(0x9a6b3e), 0, 0.4, 0, g);
  mesh(new THREE.BoxGeometry(1.3, 0.1, 0.9), lit(COAL), 0, 0.82, 0, g);
  const bulbs = [-0.4, 0, 0.4].map((x) => mesh(new THREE.SphereGeometry(0.1, 8, 6), glow(0x8a8478), x, 0.55, 0.57, g));
  return { group: g, lit(/** @type {number} */ n) { bulbs.forEach((b, i) => { /** @type {THREE.MeshBasicMaterial} */ (b.material).color.setHex(i < n ? 0xffd070 : 0x8a8478); }); } };
}
/** The signal post at J1: a tall post and an arm; `plant(on)` puts the flag on its arm. About 2 m. */
export function signalPost() {
  const g = named('post');
  mesh(new THREE.CylinderGeometry(0.08, 0.1, 2, 6), lit(CREAM), 0, 1, 0, g);
  mesh(new THREE.BoxGeometry(0.7, 0.08, 0.08), lit(RED), 0.3, 1.85, 0, g);
  const f = flagMesh();
  f.rotation.z = Math.PI / 2;
  move(f, 0.7, 1.85, 0);
  f.scale.setScalar(1.5);
  f.visible = false;
  g.add(f);
  return { group: g, plant(/** @type {boolean} */ on) { f.visible = on; } };
}
/** The points lever: a low box and an arm that swings from -0.6 to 0.6 rad as `u` goes 0..1. */
export function lever() {
  const g = named('lever');
  mesh(new THREE.BoxGeometry(0.6, 0.35, 0.5), lit(0x7fa8c8), 0, 0.18, 0, g);
  const arm = new THREE.Group();
  move(arm, 0, 0.35, 0);
  g.add(arm);
  mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 6), lit(0x3a3a3a), 0, 0.42, 0, arm);
  mesh(new THREE.SphereGeometry(0.12, 8, 6), lit(RED), 0, 0.88, 0, arm);
  arm.rotation.z = -0.6;
  return { group: g, pull(/** @type {number} */ u) { arm.rotation.z = -0.6 + 1.2 * Math.max(0, Math.min(1, u)); } };
}
/** A tall beacon (pole, red pennant, soft light pillar) so the small flag and lever can be seen from far off. Hidden until shown. */
export function beacon() {
  const g = named('beacon');
  mesh(new THREE.CylinderGeometry(0.05, 0.05, 4, 6), lit(0x3a3a3a), 0, 2, 0, g);
  mesh(new THREE.BoxGeometry(0.9, 0.5, 0.05), lit(RED), 0.45, 3.7, 0, g);
  mesh(new THREE.CylinderGeometry(0.35, 0.35, 7, 12, 1, true), glow(0xfff0b0, 0.16), 0, 3.5, 0, g);
  g.visible = false;
  return g;
}
/** The short way's dots: round gold-white discs laid along a polyline every 1.5 m, hidden until the lever is pulled. `reveal(k)` shows the first share k (0..1). */
export function dots(/** @type {readonly { x: number, z: number }[]} */ pts, /** @type {(x: number, z: number) => number} */ y) {
  const g = named('dots');
  /** @type {THREE.Mesh[]} */ const all = [];
  const geo = new THREE.CylinderGeometry(0.28, 0.28, 0.05, 14), m = glow(0xffe9a0);
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / 1.5));
    for (let j = 0; j < n; j++) { const x = a.x + (b.x - a.x) * j / n, z = a.z + (b.z - a.z) * j / n; all.push(mesh(geo, m, x, y(x, z) + 0.05, z, g)); }
  }
  g.visible = false;
  return { group: g, count: all.length, reveal(/** @type {number} */ k) { g.visible = k > 0; all.forEach((o, i) => { o.visible = i < Math.ceil(k * all.length); }); } };
}
/** A station lamp: a post with a round bulb; `lightUp(on)` turns it from a pale grey to a warm glow. About 1.4 m. */
export function lampPost() {
  const g = named('lamp');
  mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.1, 6), lit(0x6a5a4a), 0, 0.55, 0, g);
  const bulb = mesh(new THREE.SphereGeometry(0.24, 10, 8), glow(0xb0aaa0), 0, 1.3, 0, g);
  const halo = mesh(new THREE.SphereGeometry(0.5, 10, 8), glow(0xfff0b0, 0.28), 0, 1.3, 0, g);
  halo.visible = false;
  return { group: g, lightUp(/** @type {boolean} */ on) { /** @type {THREE.MeshBasicMaterial} */ (bulb.material).color.setHex(on ? 0xfff0a0 : 0xb0aaa0); halo.visible = on; } };
}
/** A string of small round lights all round the table's rim (hidden until the opening): `on()` shows them. */
export function rimLights(/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ B, /** @type {(x: number, z: number) => number} */ y) {
  const g = named('rim');
  const colors = [0xff6a5a, 0xfff0a0, 0x6ab8ff, 0x7fe08a, 0xff9ad0];
  const geo = new THREE.SphereGeometry(0.16, 8, 6);
  const at = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ i) => mesh(geo, glow(colors[i % colors.length]), x, y(x, z) + 0.7, z, g);
  let i = 0;
  for (let x = B.minX + 1; x <= B.maxX - 1; x += 2) { at(x, B.minZ + 1, i++); at(x, B.maxZ - 1, i++); }
  for (let z = B.minZ + 3; z <= B.maxZ - 3; z += 2) { at(B.minX + 1, z, i++); at(B.maxX - 1, z, i++); }
  g.visible = false;
  return { group: g, on() { g.visible = true; } };
}
/** Clack's bubble: a pale ball with a small picture (key, coal, flag, lever, lamp, heart) floating over his head. `show(name)`; null hides it. */
export function bubble() {
  const g = named('bubble');
  mesh(new THREE.SphereGeometry(0.34, 12, 10), glow(0xffffff, 0.6), 0, 0, 0, g);
  const pics = { key: new THREE.Group(), coal: new THREE.Group(), flag: new THREE.Group(), lever: new THREE.Group(), lamp: new THREE.Group(), heart: new THREE.Group() };
  mesh(new THREE.TorusGeometry(0.08, 0.03, 6, 10), glow(BRASS), -0.1, 0.05, 0, pics.key);
  mesh(new THREE.BoxGeometry(0.22, 0.04, 0.04), glow(BRASS), 0.07, 0.05, 0, pics.key);
  mesh(new THREE.IcosahedronGeometry(0.13, 0), glow(COAL), 0, 0, 0, pics.coal);
  mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 5), glow(0x7a5430), -0.08, 0, 0, pics.flag);
  mesh(new THREE.BoxGeometry(0.2, 0.14, 0.02), glow(RED), 0.04, 0.08, 0, pics.flag);
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 5), glow(0x3a3a3a), 0, -0.02, 0, pics.lever).rotation.z = 0.5;
  mesh(new THREE.SphereGeometry(0.06, 6, 5), glow(RED), -0.07, 0.12, 0, pics.lever);
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 5), glow(0x6a5a4a), 0, -0.08, 0, pics.lamp);
  mesh(new THREE.SphereGeometry(0.11, 8, 6), glow(0xffe880), 0, 0.08, 0, pics.lamp);
  mesh(new THREE.SphereGeometry(0.08, 8, 6), glow(0xff7a8a), -0.06, 0.03, 0, pics.heart);
  mesh(new THREE.SphereGeometry(0.08, 8, 6), glow(0xff7a8a), 0.06, 0.03, 0, pics.heart);
  mesh(new THREE.ConeGeometry(0.13, 0.17, 8).rotateX(Math.PI), glow(0xff7a8a), 0, -0.07, 0, pics.heart);
  for (const p of Object.values(pics)) g.add(p);
  g.scale.setScalar(1.5);
  g.visible = false;
  return { group: g, show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [k, m] of Object.entries(pics)) m.visible = k === name; } };
}
