// The Zinc Quays story's things, drawn plain (primitives and one lit or basic material each; the host frees them when the walk ends): Zinc's own figure (the life's cat, borrowed), a postcard, the long loaf, the pigeon on the zinc terrace,
// the postcards standing in the box, the four lamps' round glows, the stamp, Zinc's icon bubble (a postcard, a loaf, a lamp, a stamp). Warm colours, round shapes; nothing sharp: a young reader's place.
import * as THREE from 'three';
import { litMaterial } from '../../render/materials.js';
import { catBody, catHead } from '../../world/parislife.js';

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
const CREAM = 0xf6efe0, RED = 0xb8402c, CRUST = 0xc98a45, GOLD = 0xe0b050, SLATE = 0x8c95a0;

/** Zinc as the life draws him (the same body and head), scaled up a little so he reads from the bridge. `look(a)` turns the head. Faces +z at yaw 0. */
export function zincFigure() {
  const g = new THREE.Group();
  g.name = 'paris-story:zinc';
  const m = litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 });
  const body = new THREE.Mesh(catBody('zinc'), m), head = new THREE.Mesh(catHead('zinc'), m);
  for (const o of [body, head]) { o.castShadow = false; o.userData.noCast = true; }
  head.position.set(0, 0.34, 0.27);
  g.add(body, head);
  g.scale.setScalar(1.8);
  return { group: g, look(/** @type {number} */ a) { head.rotation.y = a; }, dispose() { body.geometry.dispose(); head.geometry.dispose(); m.dispose(); } };
}

/** A postcard lying on the ground: a cream card with a red stripe and a round stamp-mark, about 0.5 m across, with a faint glint so a small thing is seen. */
export function postcard() {
  const g = new THREE.Group();
  g.name = 'paris-story:card';
  mesh(new THREE.BoxGeometry(0.5, 0.025, 0.34), lit(CREAM), 0, 0.06, 0, g).rotation.y = 0.3;
  mesh(new THREE.BoxGeometry(0.5, 0.03, 0.05), lit(RED), 0, 0.065, 0.1, g).rotation.y = 0.3;
  mesh(new THREE.SphereGeometry(0.34, 10, 8), glow(0xfff0c0, 0.18), 0, 0.14, 0, g);
  g.scale.setScalar(1.5);
  return g;
}

/** The long loaf: a golden-brown roll about 0.8 m long with three pale slashes. */
export function longLoaf() {
  const g = new THREE.Group();
  g.name = 'paris-story:loaf';
  mesh(new THREE.SphereGeometry(0.14, 10, 8).scale(3, 1, 1), lit(CRUST, 0.8), 0, 0.2, 0, g);
  for (let i = -1; i <= 1; i++) mesh(new THREE.SphereGeometry(0.035, 6, 5).scale(1, 0.5, 2.6), lit(0xe8c890), i * 0.2, 0.32, 0, g);
  mesh(new THREE.SphereGeometry(0.4, 10, 8), glow(0xfff0c0, 0.18), 0, 0.22, 0, g);
  g.scale.setScalar(1.3);
  return g;
}

/** The pigeon on the zinc terrace's rail, waiting for bread: a plump blue-grey bird. `show(k)`: 0 on the rail, 1 down on the ground at the loaf (k in between: she is fluttering down). */
export function roofPigeon() {
  const g = new THREE.Group();
  g.name = 'paris-story:pigeon';
  const fur = lit(SLATE);
  mesh(new THREE.SphereGeometry(0.16, 10, 8).scale(1, 0.9, 1.35), fur, 0, 0.2, 0, g);
  mesh(new THREE.SphereGeometry(0.09, 8, 6), lit(0x7b8a9a), 0, 0.36, 0.14, g);
  mesh(new THREE.ConeGeometry(0.025, 0.08, 5).rotateX(Math.PI / 2), glow(0xd8b0a0), 0, 0.35, 0.24, g);
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.014, 5, 4), glow(0x1c1410), 0.04 * s, 0.38, 0.2, g);
  g.scale.setScalar(2.6);
  return g;
}

/** The three postcards standing in the last box's mouth: `show(n)` shows the first n. */
export function boxCards() {
  const g = new THREE.Group();
  g.name = 'paris-story:boxcards';
  const cards = [0, 1, 2].map((i) => {
    const c = mesh(new THREE.BoxGeometry(0.5, 0.36, 0.02), lit(i === 1 ? 0xf3e2c0 : CREAM), (i - 1) * 0.3, 0, 0, g);
    c.rotation.set(-0.25, 0, (i - 1) * 0.28);
    mesh(new THREE.BoxGeometry(0.46, 0.04, 0.03), lit(i === 0 ? RED : 0x4f6f8a), 0, 0.1, 0.01, c);
    c.visible = false;
    return c;
  });
  return { group: g, show(/** @type {number} */ n) { cards.forEach((c, i) => { c.visible = i < n; }); } };
}

/** A lamp's round warm glow, round the lamp's globe: soft, white and round (never a star). `set(k)`: 0 hidden, 1 lit (in between it comes up). */
export function lampGlow() {
  const g = new THREE.Group();
  g.name = 'paris-story:lamp';
  const halo = mesh(new THREE.SphereGeometry(1.1, 14, 10), glow(0xffe9a8, 0.42), 0, 0, 0, g);
  const core = mesh(new THREE.SphereGeometry(0.3, 12, 8), glow(0xffffff, 0.9), 0, 0, 0, g);
  g.visible = false;
  return { group: g, set(/** @type {number} */ k) { g.visible = k > 0; const v = Math.min(1, Math.max(0, k)); halo.scale.setScalar(0.4 + 0.6 * v); core.scale.setScalar(0.5 + 0.5 * v); } };
}

/** The stamp's mark: a round red stamp with a small white bridge on it, floating up over Zinc then settling. `show(k)`: 0 hidden, 1 settled. */
export function stampMark() {
  const g = new THREE.Group();
  g.name = 'paris-story:stamp';
  mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 20).rotateX(Math.PI / 2), glow(RED), 0, 0, 0, g);
  mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 14, Math.PI), glow(0xffffff), 0, -0.08, 0.04, g);
  mesh(new THREE.BoxGeometry(0.56, 0.05, 0.02), glow(0xffffff), 0, -0.08, 0.04, g);
  g.visible = false;
  return { group: g, show(/** @type {number} */ k) { g.visible = k > 0; g.scale.setScalar(0.4 + 0.6 * Math.min(1, k)); } };
}

/** Zinc's bubble: a pale ball with a small picture inside it (a postcard, a loaf, a lamp, a stamp), floating over what he points at. `show(name)`; null hides it. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'paris-story:bubble';
  mesh(new THREE.SphereGeometry(0.3, 12, 10), glow(0xb8d0e4, 0.85), 0, 0, 0, g);
  const pics = {
    card: mesh(new THREE.BoxGeometry(0.26, 0.17, 0.02), glow(CREAM), 0, 0, 0, g),
    loaf: mesh(new THREE.SphereGeometry(0.08, 8, 6).scale(2.2, 1, 1), glow(CRUST), 0, 0, 0, g),
    lamp: mesh(new THREE.SphereGeometry(0.11, 10, 8), glow(GOLD), 0, 0, 0, g),
    stamp: mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 14).rotateX(Math.PI / 2), glow(RED), 0, 0, 0, g),
  };
  mesh(new THREE.BoxGeometry(0.2, 0.04, 0.02), glow(RED), 0, 0.03, 0.015, pics.card); // (the card's red stripe and blue corner: it reads as a postcard, not a white box)
  mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), glow(0x4f6f8a), 0.09, -0.04, 0.015, pics.card);
  g.scale.setScalar(1.5); // (seen from across the square)
  g.visible = false;
  return {
    group: g,
    show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [k, m] of Object.entries(pics)) m.visible = k === name; },
  };
}
