// The polder story's things, drawn plain (primitives and one lit or basic material each; the host frees them when the walk ends): the brake rope by the mill door, the winch wheel, the windvane with its pinwheel,
// the wheel of twigs (carried, then lying on the stork pole), the dyke bench and Wiek's icon bubble. Spring colours, soft shapes; nothing sharp: a young reader's place.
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
const WOOD = 0x8a5a32, ROPE = 0xd9c08a, TWIG = 0x7a5a36, RED = 0xb8352a, WHITE = 0xf6f3ec, SKY = 0x7fb4d8;

/** The brake rope: a post by the door with a thick rope hanging from a beam and a red knob at its end, about 2.4 m tall. `pull(k)` 0..1 lowers the rope a little and swings it. */
export function brakeRope() {
  const g = new THREE.Group();
  g.name = 'polder-story:rope';
  mesh(new THREE.BoxGeometry(0.16, 2.4, 0.16), lit(WOOD), 0, 1.2, 0, g);
  mesh(new THREE.BoxGeometry(0.9, 0.14, 0.14), lit(WOOD), 0.4, 2.35, 0, g);
  const rope = new THREE.Group();
  move(rope, 0.75, 2.3, 0);
  mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 6), lit(ROPE), 0, -0.75, 0, rope);
  mesh(new THREE.SphereGeometry(0.14, 8, 6), lit(RED), 0, -1.55, 0, rope);
  g.add(rope);
  return { group: g, pull(/** @type {number} */ k) { rope.rotation.z = 0.35 * Math.sin(Math.min(1, k) * Math.PI * 2); rope.position.y = 2.3 - 0.25 * Math.sin(Math.min(1, k) * Math.PI); } };
}

/** The winch wheel: a spoked wooden wheel on a post, 1.3 m across, with a handle. `turn(angle)` spins it. */
export function winchWheel() {
  const g = new THREE.Group();
  g.name = 'polder-story:wheel';
  mesh(new THREE.BoxGeometry(0.2, 1.4, 0.2), lit(WOOD), 0, 0.7, 0, g);
  const wheel = new THREE.Group();
  move(wheel, 0, 1.4, 0.18);
  mesh(new THREE.TorusGeometry(0.65, 0.06, 6, 20), lit(WOOD), 0, 0, 0, wheel);
  for (let i = 0; i < 4; i++) { const s = mesh(new THREE.BoxGeometry(1.3, 0.07, 0.07), lit(WOOD), 0, 0, 0, wheel); s.rotation.z = (i * Math.PI) / 4; }
  mesh(new THREE.SphereGeometry(0.12, 8, 6), lit(RED), 0.65, 0, 0.1, wheel);
  g.add(wheel);
  return { group: g, turn(/** @type {number} */ a) { wheel.rotation.z = a; } };
}

/** The windvane: a post with an arrow that swings to face the wind, and a four-bladed pinwheel under it that spins once the arrow has settled. `swing(yaw)`, `spin(angle)`. */
export function windvane() {
  const g = new THREE.Group();
  g.name = 'polder-story:vane';
  mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.6, 6), lit(WOOD), 0, 1.8, 0, g);
  const arrow = new THREE.Group();
  move(arrow, 0, 3.7, 0);
  mesh(new THREE.BoxGeometry(0.08, 0.08, 1.4), lit(RED), 0, 0, 0, arrow);
  const head = mesh(new THREE.ConeGeometry(0.16, 0.4, 5), lit(RED), 0, 0, 0.85, arrow);
  head.rotation.x = Math.PI / 2;
  mesh(new THREE.BoxGeometry(0.04, 0.4, 0.4), lit(WHITE), 0, 0, -0.65, arrow);
  g.add(arrow);
  const wheel = new THREE.Group();
  move(wheel, 0, 3.0, 0.2);
  for (let i = 0; i < 4; i++) { const b = mesh(new THREE.BoxGeometry(0.9, 0.34, 0.03), lit(i % 2 ? WHITE : SKY), 0, 0, 0, wheel); b.position.set(Math.cos((i * Math.PI) / 2) * 0.4, Math.sin((i * Math.PI) / 2) * 0.4, 0); b.rotation.z = (i * Math.PI) / 2 + Math.PI / 2; }
  g.add(wheel);
  g.scale.setScalar(1.5); // (a child must see it from the mill door)
  return { group: g, swing(/** @type {number} */ yaw) { arrow.rotation.y = yaw; wheel.rotation.y = yaw; }, spin(/** @type {number} */ a) { wheel.rotation.z = a; } };
}

/** A wheel of twigs: a flat ring of woven sticks about 1.1 m across (an old cartwheel with sticks on it), lying flat. */
export function twigWheel() {
  const g = new THREE.Group();
  g.name = 'polder-story:twigs';
  mesh(new THREE.TorusGeometry(0.5, 0.09, 6, 16).rotateX(Math.PI / 2), lit(TWIG), 0, 0.15, 0, g);
  mesh(new THREE.TorusGeometry(0.34, 0.07, 6, 14).rotateX(Math.PI / 2), lit(0x8e6b40), 0, 0.26, 0, g);
  for (let i = 0; i < 5; i++) { const s = mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 4), lit(TWIG), 0, 0.2, 0, g); s.rotation.set(Math.PI / 2, 0, (i * Math.PI) / 5); }
  g.scale.setScalar(1.4); // a child must see it across the landing
  return g;
}

/** The dyke bench: two legs, a seat and a back, about 1.6 m long, its seat looking west over the river (its own frame: the seat faces +x... the caller turns it). */
export function bench() {
  const g = new THREE.Group();
  g.name = 'polder-story:bench';
  for (const z of [-0.65, 0.65]) mesh(new THREE.BoxGeometry(0.5, 0.45, 0.1), lit(WOOD), 0, 0.22, z, g);
  mesh(new THREE.BoxGeometry(0.5, 0.07, 1.6), lit(0xa8814f), 0, 0.48, 0, g);
  mesh(new THREE.BoxGeometry(0.07, 0.5, 1.6), lit(0xa8814f), 0.24, 0.78, 0, g);
  return g;
}

/** Wiek's bubble: a pale ball with a small picture inside it (a rope, a windvane, a nest of twigs, a stork), floating over her head. `show(name)`; null hides it. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'polder-story:bubble';
  mesh(new THREE.SphereGeometry(0.3, 12, 10), glow(0xffffff, 0.55), 0, 0, 0, g);
  const pics = {
    rope: mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 6), glow(0xb08a4a), 0, 0, 0, g),
    wind: mesh(new THREE.ConeGeometry(0.1, 0.28, 5).rotateZ(-Math.PI / 2), glow(0x3f8fc4), 0, 0, 0, g),
    twigs: mesh(new THREE.TorusGeometry(0.11, 0.04, 5, 10), glow(0x7a5a36), 0, 0, 0, g),
    stork: mesh(new THREE.SphereGeometry(0.12, 8, 6), glow(0xffffff), 0, -0.02, 0, g),
  };
  pics.stork.scale.set(1.3, 0.8, 1);
  g.scale.setScalar(1.6); // (seen from across the track)
  g.visible = false;
  return {
    group: g,
    show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [k, m] of Object.entries(pics)) m.visible = k === name; },
  };
}
