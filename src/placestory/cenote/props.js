// The Cenote story's things, drawn plain (primitives and one lit or basic material each; the host frees them when the walk ends): Miel the honey-coloured village cat, the coil of cord, the iron hook, the wooden
// handle, the cord as it hangs from the bell post, Miel's icon bubble (a cord, a hook, a handle, a bell) and the rings of sound. Warm colours, round shapes; nothing sharp: a young reader's place.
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
const HONEY = 0xd9a14a, CREAM = 0xf6efe0, BLUE = 0x8fa8c4, ROPE = 0xb8905a, IRON = 0x4a4a52, WOOD = 0x8a5a30, GOLD = 0xc89a3a;

/** Miel, an older round honey-coloured cat sitting: a white chest and a faded blue collar, about 0.6 m high. Faces +z at yaw 0. `look(a)` turns the head, `tail(a)` swings the tail. */
export function mielCat() {
  const g = new THREE.Group();
  g.name = 'cenote-story:miel';
  const fur = lit(HONEY), white = lit(CREAM);
  mesh(new THREE.SphereGeometry(0.3, 12, 10).scale(1, 1.1, 1.1), fur, 0, 0.31, -0.05, g); // body (a round, unhurried one)
  mesh(new THREE.SphereGeometry(0.2, 10, 8).scale(1, 1.1, 0.7), white, 0, 0.32, 0.17, g); // the white chest
  const head = new THREE.Group();
  move(head, 0, 0.64, 0.12);
  mesh(new THREE.SphereGeometry(0.18, 12, 10), fur, 0, 0, 0, head);
  mesh(new THREE.SphereGeometry(0.09, 8, 6).scale(1.2, 0.8, 0.8), white, 0, -0.06, 0.13, head); // the white muzzle
  for (const s of [-1, 1]) {
    mesh(new THREE.ConeGeometry(0.065, 0.14, 4), fur, 0.11 * s, 0.16, 0, head);
    mesh(new THREE.SphereGeometry(0.022, 6, 5), glow(0x2c2a24), 0.07 * s, 0.03, 0.16, head); // eyes: half-closed, unhurried
  }
  mesh(new THREE.SphereGeometry(0.03, 6, 5), glow(0xd78a8a), 0, -0.03, 0.18, head);
  g.add(head);
  mesh(new THREE.TorusGeometry(0.17, 0.027, 5, 14).rotateX(Math.PI / 2), lit(BLUE, 0.7), 0, 0.5, 0.03, g); // the faded blue collar
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.075, 8, 6).scale(1, 1, 0.8), white, 0.12 * s, 0.07, 0.22, g); // front paws
  const tail = new THREE.Group();
  move(tail, 0, 0.1, -0.3);
  mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.55, 6).rotateZ(Math.PI / 2), fur, 0.27, 0, 0, tail);
  g.add(tail);
  g.scale.setScalar(1.2);
  return { group: g, look(/** @type {number} */ a) { head.rotation.y = a; }, tail(/** @type {number} */ a) { tail.rotation.y = a; } };
}

/** A coil of cord (three rings, a loose end), about 0.5 m across: it lies by the sleeping dog. */
export function cordCoil() {
  const g = new THREE.Group();
  g.name = 'cenote-story:cord';
  const m = lit(ROPE);
  for (let i = 0; i < 3; i++) mesh(new THREE.TorusGeometry(0.2 - i * 0.03, 0.04, 6, 14).rotateX(Math.PI / 2), m, 0, 0.05 + i * 0.07, 0, g);
  mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.4, 6).rotateZ(Math.PI / 2), m, 0.3, 0.05, 0.1, g);
  mesh(new THREE.SphereGeometry(0.34, 10, 8), glow(0xfff0c0, 0.16), 0, 0.14, 0, g); // a faint glint so a small thing is seen
  g.scale.setScalar(1.5);
  return g;
}

/** The iron hook: a thick curved hook on a short shank, about 0.4 m. */
export function ironHook() {
  const g = new THREE.Group();
  g.name = 'cenote-story:hook';
  const m = lit(IRON, 0.5);
  mesh(new THREE.TorusGeometry(0.12, 0.035, 6, 14, Math.PI * 1.4), m, 0, 0.2, 0, g).rotation.z = Math.PI * 0.8;
  mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 6), m, 0.12, 0.33, 0, g).rotation.z = -0.15;
  mesh(new THREE.TorusGeometry(0.05, 0.02, 5, 10), m, 0.15, 0.49, 0, g);
  mesh(new THREE.SphereGeometry(0.3, 10, 8), glow(0xfff0c0, 0.16), 0, 0.26, 0, g);
  g.scale.setScalar(1.5);
  return g;
}

/** The wooden handle: a short smooth bar with a loop, about 0.45 m. It floats, so it sits a little way above the ground (the water over it is at the wade line). */
export function woodHandle() {
  const g = new THREE.Group();
  g.name = 'cenote-story:handle';
  const m = lit(WOOD, 0.7);
  mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.46, 8).rotateZ(Math.PI / 2), m, 0, 0.6, 0, g);
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.065, 8, 6), m, 0.23 * s, 0.6, 0, g);
  mesh(new THREE.TorusGeometry(0.06, 0.018, 5, 10), m, 0, 0.68, 0, g);
  mesh(new THREE.SphereGeometry(0.34, 10, 8), glow(0xfff0c0, 0.2), 0, 0.6, 0, g);
  g.scale.setScalar(1.5);
  return g;
}

/** What hangs from the bell's arm once things are hung: `show(n)` 0 nothing, 1 the cord, 2 and the hook, 3 and the handle. Built at the origin, hung from the arm's height `top` (metres up). `swing(a)` sways it. */
export function hangingCord(/** @type {number} */ top) {
  const g = new THREE.Group();
  g.name = 'cenote-story:hanging';
  const sway = new THREE.Group();
  sway.position.y = top;
  g.add(sway);
  const cord = mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.2, 6), lit(ROPE), 0, -0.6, 0, sway);
  const hook = mesh(new THREE.TorusGeometry(0.14, 0.045, 6, 12, Math.PI * 1.4), lit(IRON, 0.5), 0, -1.3, 0, sway);
  hook.rotation.z = Math.PI * 0.8;
  const handle = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 8).rotateZ(Math.PI / 2), lit(WOOD, 0.7), 0, -1.5, 0, sway);
  for (const m of [cord, hook, handle]) m.visible = false;
  return {
    group: g,
    show(/** @type {number} */ n) { cord.visible = n >= 1; hook.visible = n >= 2; handle.visible = n >= 3; },
    swing(/** @type {number} */ a) { sway.rotation.z = a; },
  };
}

/** Miel's bubble: a pale ball with a small picture inside it (a cord, a hook, a handle, a bell), floating over what she points at. `show(name)`; null hides it. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'cenote-story:bubble';
  mesh(new THREE.SphereGeometry(0.3, 12, 10), glow(0xffffff, 0.55), 0, 0, 0, g);
  const pics = {
    cord: mesh(new THREE.TorusGeometry(0.1, 0.035, 6, 14), glow(ROPE), 0, 0, 0, g),
    hook: mesh(new THREE.TorusGeometry(0.09, 0.035, 6, 12, Math.PI * 1.4), glow(IRON), 0, 0, 0, g),
    handle: mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 8).rotateZ(Math.PI / 2), glow(WOOD), 0, 0, 0, g),
    bell: mesh(new THREE.ConeGeometry(0.13, 0.2, 10), glow(GOLD), 0, 0, 0, g),
  };
  g.scale.setScalar(1.6); // (seen from across the plaza)
  g.visible = false;
  return {
    group: g,
    show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [k, m] of Object.entries(pics)) m.visible = k === name; },
  };
}

/** Three soft shells of sound round the bell, which grow and fade (one still shell under reduced motion). `set(k)`: k 0 hidden, 0..1 the ring's age. */
export function soundRings() {
  const g = new THREE.Group();
  g.name = 'cenote-story:rings';
  const rings = [0, 1, 2].map(() => mesh(new THREE.SphereGeometry(1, 20, 12), glow(0xfff2c0, 0.4), 0, 0, 0, g)); // (soft shells: they read from every side)
  g.visible = false;
  return {
    group: g,
    set(/** @type {number} */ k, /** @type {boolean} */ still) {
      g.visible = k > 0 && k < 1;
      rings.forEach((r, i) => {
        const a = still ? 0.5 : Math.min(1, Math.max(0, k * 1.4 - i * 0.2));
        r.scale.setScalar(still ? 1.5 : 0.5 + a * 2.4);
        /** @type {THREE.MeshBasicMaterial} */ (r.material).opacity = still ? 0.28 : 0.38 * (1 - a);
      });
    },
  };
}
