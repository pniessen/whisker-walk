// The Jammed Windmill's things, drawn plain (the host frees them when the walk ends): Saffron (the game's own cat, pointed coat, a red neckerchief), the speaker's icon bubble, the tumbleweed stuck in the
// windmill, the pump rod and its tub, the water in the corral's trough and the drip from the tank's spout. Animals only; nothing sharp.
import * as THREE from 'three';
import { buildCat } from '../../cat/model.js';
import { weedShape } from '../../world/tumbleweed.js';
import { TROUGH, TANK, WINDMILL } from '../../world/tumblefordplan.js';
import { TUB_AT } from './beats.js';

const WATER = 0x5d9fc0, TIMBER = 0x7d5a38;
const noShadow = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; o.userData.noCast = true; o.userData.noMerge = true; o.userData.noContactShadow = true; return o; };
const basic = (/** @type {number} */ color, /** @type {Partial<THREE.MeshBasicMaterialParameters>} */ extra = {}) => new THREE.MeshBasicMaterial({ color, ...extra });
const lit = (/** @type {number} */ color) => new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
const mesh = (/** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Material} */ m, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Object3D} */ into) => {
  const o = /** @type {THREE.Mesh} */ (noShadow(new THREE.Mesh(g, m)));
  o.position.set(x, y, z);
  into.add(o);
  return o;
};

/** Saffron: a cream cat with a dark-brown mask, ears, socks and tail, and a red neckerchief. `group` is what is placed; `cat` is what is animated. */
export function saffron() {
  const group = new THREE.Group();
  group.name = 'tumbleford-story:saffron';
  group.userData.noMerge = true;
  const cat = buildCat('siamese', { collar: null, head: null, face: null, neck: 'bandana', body: null, back: null, feet: null }, { simple: true });
  cat.traverse((o) => {
    const m = /** @type {THREE.Mesh} */ (o);
    if (!m.isMesh) return;
    m.castShadow = false; m.userData.noCast = true;
    const mat = /** @type {THREE.MeshStandardMaterial} */ (m.material);
    if (mat?.color?.getHex?.() === 0x3a6ea5) { const red = mat.clone(); red.color.setHex(0xc8382c); m.material = red; } // (her neckerchief is red, not the shop's blue)
  });
  group.add(cat);
  return { group, cat };
}

/** The speaker's icon bubble: a round white bubble with a tiny picture in it (a picture, never a word). `show(name)` picks the picture. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'tumbleford-story:bubble';
  mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.02, 16), basic(0x8a6a4a), 0, 0, -0.02, g).rotation.x = Math.PI / 2; // a brown rim, so the bubble reads against a pale sky
  mesh(new THREE.CircleGeometry(0.31, 16), basic(0xfff4e0), 0, 0, 0, g);
  /** @type {Record<string, THREE.Group>} */ const icons = {};
  const icon = (/** @type {string} */ name, /** @type {(into: THREE.Group) => void} */ draw) => { const i = new THREE.Group(); i.position.z = 0.04; i.visible = false; draw(i); g.add(i); icons[name] = i; };
  const bar = (/** @type {THREE.Group} */ i, /** @type {number} */ color, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, z = 0) => mesh(new THREE.PlaneGeometry(w, h), basic(color), x, y, z, i);
  const dot = (/** @type {THREE.Group} */ i, /** @type {number} */ color, /** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, z = 0.005) => mesh(new THREE.CircleGeometry(r, 10), basic(color), x, y, z, i);
  icon('mill', (i) => { bar(i, TIMBER, 0.035, 0.22, 0, -0.1); for (let k = 0; k < 4; k++) bar(i, 0x6d4d33, 0.3, 0.05, 0, 0.05, 0.002 * k).rotation.z = (k * Math.PI) / 4; dot(i, 0xb8362a, 0.04, 0, 0.05, 0.012); });
  icon('pony', (i) => { bar(i, 0x8a5a36, 0.22, 0.11, -0.03, -0.03); bar(i, 0x8a5a36, 0.08, 0.17, 0.09, 0.05, 0.002); dot(i, 0x8a5a36, 0.065, 0.13, 0.12); for (const x of [-0.12, -0.05, 0.02, 0.07]) bar(i, 0x3a281c, 0.03, 0.1, x, -0.13, 0.003); });
  icon('weed', (i) => { for (let k = 0; k < 4; k++) mesh(new THREE.TorusGeometry(0.11 + k * 0.015, 0.012, 3, 12, Math.PI * 1.6), basic(k % 2 ? 0x8a6a38 : 0xa8854a), 0, 0, 0.004 * k, i).rotation.z = k * 1.7; });
  icon('drop', (i) => { dot(i, 0x3f86c4, 0.11, 0, -0.04); mesh(new THREE.CircleGeometry(0.13, 3), basic(0x3f86c4), 0, 0.05, 0, i).rotation.z = Math.PI / 2; });
  icon('cow', (i) => { dot(i, 0x9a6a44, 0.11, 0, -0.01); dot(i, 0xe8d0b8, 0.065, 0, -0.08, 0.008); for (const s of [-1, 1]) { bar(i, 0xb8a06a, 0.14, 0.035, s * 0.13, 0.09, 0.003).rotation.z = s * 0.5; dot(i, 0x2a1c14, 0.018, s * 0.045, 0.01, 0.012); } });
  let on = '';
  return {
    group: g,
    show(/** @type {string | null} */ name) { if (name === on) return; on = name ?? ''; for (const [k, i] of Object.entries(icons)) i.visible = k === name; g.visible = !!name; },
  };
}

/** The tumbleweed wedged in the windmill (bigger than the ones on the flats, with a twig or two reaching into the tower). `group` sits on the ground; `ball` turns as it rolls. */
export function stuckWeed() {
  const group = new THREE.Group();
  group.name = 'tumbleford-story:weed';
  const R = 0.75, geo = weedShape(R), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  const ball = new THREE.Group();
  ball.position.y = R; // (it rests on the ground)
  group.add(ball);
  for (const [k, yaw] of [[1, 0], [0.78, 1.1], [0.6, 2.3]]) { const o = mesh(geo, m, 0, 0, 0, ball); o.scale.setScalar(k); o.rotation.set(yaw * 0.7, yaw, 0); }
  return { group, ball };
}

/** The pump: a rod up the middle of the tower, a spout and a low tub. `set(k)` fills the tub; `pump(t)` works the rod. */
export function pump() {
  const g = new THREE.Group();
  g.name = 'tumbleford-story:pump';
  const rod = mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.4, 6), lit(0x3e3a36), WINDMILL.x, 2.4, WINDMILL.z, g);
  const spout = mesh(new THREE.CylinderGeometry(0.05, 0.05, Math.hypot(TUB_AT.x - WINDMILL.x, TUB_AT.z - WINDMILL.z), 6), lit(0x3e3a36), (WINDMILL.x + TUB_AT.x) / 2, 0.62, (WINDMILL.z + TUB_AT.z) / 2, g);
  spout.rotation.set(Math.PI / 2, 0, 0);
  spout.rotation.order = 'YXZ';
  spout.rotation.y = Math.atan2(TUB_AT.x - WINDMILL.x, TUB_AT.z - WINDMILL.z);
  mesh(new THREE.CylinderGeometry(0.55, 0.48, 0.4, 12, 1, true), new THREE.MeshStandardMaterial({ color: TIMBER, roughness: 0.9, side: THREE.DoubleSide }), TUB_AT.x, 0.2, TUB_AT.z, g);
  const water = mesh(new THREE.CircleGeometry(0.5, 12), basic(WATER), TUB_AT.x, 0.06, TUB_AT.z, g);
  water.rotation.x = -Math.PI / 2;
  water.visible = false;
  const stream = mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.45, 5), basic(0x9ed0e8), TUB_AT.x, 0.4, TUB_AT.z, g);
  stream.visible = false;
  return {
    group: g,
    set(/** @type {number} */ k) { water.visible = k > 0.02; water.position.y = 0.06 + 0.28 * k; stream.visible = k > 0 && k < 1; },
    pump(/** @type {number} */ t) { rod.position.y = 2.4 + Math.sin(t * 3) * 0.12; },
  };
}

/** The water that comes down the line: the corral's trough fills, and the tank's spout drips by the Depot. `set(k)` fills; `drip(t)` moves the drops. */
export function townWater() {
  const g = new THREE.Group();
  g.name = 'tumbleford-story:water';
  const trough = mesh(new THREE.PlaneGeometry(1.98, 0.58), basic(WATER), TROUGH.x, 0.915, TROUGH.z, g);
  trough.rotation.x = -Math.PI / 2;
  const drop = basic(0x8fc8e8), ball = new THREE.SphereGeometry(0.07, 6, 4);
  const drops = [0, 1, 2].map(() => mesh(ball, drop, TANK.x + 2.8, 2.9, TANK.z, g));
  g.visible = false;
  return {
    group: g,
    set(/** @type {number} */ k) { g.visible = k > 0.02; trough.scale.set(1, Math.max(0.05, k), 1); },
    drip(/** @type {number} */ t) { drops.forEach((d, i) => { d.position.y = 2.9 - ((t * 0.9 + i / 3) % 1) * 2.8; }); },
  };
}
