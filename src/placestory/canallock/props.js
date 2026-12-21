// The Canal Lock story's things, drawn plain (primitives and one lit or basic material each; the host frees them when the walk ends): the red crank (carried, then fitted on the windlass post), the water gauge with its
// rising blue bar, three lanterns on poles, Tansy's supper bowl and Tansy's icon bubble. Soft shapes; nothing sharp: a young reader's place.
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
const move = (/** @type {THREE.Object3D} */ o, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => { o.position.set(x, y, z); };
const WOOD = 0x8a5a32, RED = 0xb8402c, WATER = 0x4f9fd0, AMBER = 0xffc766, WHITE = 0xf6f3ec;

/** The crank: a red handle on a short bar, about 0.9 m across, lying flat (a child must see it in the reeds). */
export function crank() {
  const g = new THREE.Group();
  g.name = 'canallock-story:crank';
  const m = lit(RED);
  mesh(new THREE.BoxGeometry(0.8, 0.1, 0.1), m, 0, 0.15, 0, g);
  mesh(new THREE.BoxGeometry(0.1, 0.1, 0.5), m, 0.4, 0.15, 0.2, g);
  mesh(new THREE.SphereGeometry(0.1, 8, 6), lit(WOOD), 0.4, 0.15, 0.45, g);
  g.scale.setScalar(1.4);
  return g;
}

/** The crank fitted on the windlass post: a red arm on the post's side. `turn(a)` spins it; hidden until fitted. */
export function fittedCrank() {
  const g = new THREE.Group();
  g.name = 'canallock-story:fitted';
  const arm = new THREE.Group();
  move(arm, 0, 1.0, 0.3);
  mesh(new THREE.BoxGeometry(0.9, 0.1, 0.1), lit(RED), 0, 0, 0, arm);
  mesh(new THREE.SphereGeometry(0.12, 8, 6), lit(WOOD), 0.45, 0, 0, arm);
  g.add(arm);
  g.visible = false;
  return { group: g, show() { g.visible = true; }, turn(/** @type {number} */ a) { arm.rotation.z = a; } };
}

/** The water gauge: a white board on a post with a blue bar inside it that rises. `rise(k)` 0..1. About 2 m tall. */
export function gauge() {
  const g = new THREE.Group();
  g.name = 'canallock-story:gauge';
  mesh(new THREE.BoxGeometry(0.12, 2.4, 0.12), lit(WOOD), 0, 1.2, 0, g);
  mesh(new THREE.BoxGeometry(0.7, 2.1, 0.06), lit(WHITE), 0, 1.3, 0.07, g);
  const bar = mesh(new THREE.BoxGeometry(0.46, 1, 0.05), glow(WATER), 0, 0.3, 0.12, g);
  const rise = (/** @type {number} */ k) => { const h = 0.05 + 1.85 * Math.min(1, Math.max(0, k)); bar.scale.y = h; bar.position.y = 0.3 + h / 2; };
  rise(0);
  return { group: g, rise };
}

/** A lantern on a pole (about 1.8 m): dark until `glowTo(k)` 0..1 brings its glass up and a soft halo around it. */
export function lantern() {
  const g = new THREE.Group();
  g.name = 'canallock-story:lantern';
  mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.7, 6), lit(WOOD), 0, 0.85, 0, g);
  mesh(new THREE.BoxGeometry(0.34, 0.06, 0.34), lit(0x3a3a3a), 0, 1.72, 0, g);
  const glass = new THREE.MeshBasicMaterial({ color: 0x6a6258 });
  mesh(new THREE.BoxGeometry(0.26, 0.34, 0.26), glass, 0, 1.92, 0, g);
  const halo = mesh(new THREE.SphereGeometry(0.7, 12, 8), glow(AMBER, 0.28), 0, 1.92, 0, g);
  halo.visible = false;
  return { group: g, glowTo(/** @type {number} */ k) { glass.color.setHex(k > 0 ? AMBER : 0x6a6258); halo.visible = k > 0.05; halo.scale.setScalar(0.4 + 0.6 * k); } };
}

/** Tansy's supper bowl: a round dish about 0.5 m across; `fill()` puts a heap of fish-coloured supper in it. */
export function bowl() {
  const g = new THREE.Group();
  g.name = 'canallock-story:bowl';
  mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.16, 12), lit(0x4b78a8), 0, 0.08, 0, g);
  const food = mesh(new THREE.SphereGeometry(0.22, 10, 6), lit(0xe0a070), 0, 0.17, 0, g);
  food.scale.y = 0.5;
  food.visible = false;
  g.scale.setScalar(1.3);
  return { group: g, fill() { food.visible = true; } };
}

/** Tansy's bubble: a pale ball with a small picture inside it (a crank, two hands, a rising bar, a lantern, a bowl) over her head. `show(name)`; null hides it. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'canallock-story:bubble';
  mesh(new THREE.SphereGeometry(0.3, 12, 10), glow(0xffffff, 0.55), 0, 0, 0, g);
  const pics = {
    crank: mesh(new THREE.BoxGeometry(0.28, 0.06, 0.06), glow(RED), 0, 0, 0, g),
    two: new THREE.Group(),
    up: mesh(new THREE.ConeGeometry(0.11, 0.28, 5), glow(WATER), 0, 0, 0, g),
    lamp: mesh(new THREE.SphereGeometry(0.1, 8, 6), glow(AMBER), 0, 0, 0, g),
    bowl: mesh(new THREE.CylinderGeometry(0.12, 0.08, 0.07, 8), glow(0x4b78a8), 0, 0, 0, g),
  };
  for (const x of [-0.08, 0.08]) mesh(new THREE.SphereGeometry(0.07, 8, 6), glow(RED), x, 0, 0, pics.two);
  g.add(pics.two);
  for (const m of Object.values(pics)) m.scale.multiplyScalar(1.6); // (the pictures fill the ball)
  g.scale.setScalar(2); // (seen from across the towpath)
  g.visible = false;
  return {
    group: g,
    show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [k, m] of Object.entries(pics)) m.visible = k === name; },
  };
}
