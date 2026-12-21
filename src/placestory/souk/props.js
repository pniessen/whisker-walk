// The Souk story's things, drawn plain (primitives and one lit or basic material each; the host frees them when the walk ends): the brass trays that tip the sun, the sun spots, the dyer's skein and its pole,
// the lost tile picture, lamp and sleepy cat, the three lamps of the last stage, a glint of light, and Cumin's icon bubble. Warm colours, round shapes; nothing sharp: a young reader's place. No writing on anything.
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
const move = (/** @type {THREE.Object3D} */ o, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => { o.position.set(x, y, z); }; // (a child's offset inside its own group, which is placed on the ground)
const BRASS = 0xe0a83a, WOOD = 0x8a5a32, SUN = 0xffe49a, BLUE = 0x2f6fc4, DULL = 0x7d7468, TILE = 0x3f8fc4, CREAM = 0xefd9b0, GINGER = 0xd9a05b;

/** A round brass tray on a short stand, tilted on its post. `set(k)` turns it: 0 level, 1 tipped to the light (and `turn` swings it round to face a lamp). About 1 m tall, readable from across the courtyard. */
export function tray() {
  const g = new THREE.Group();
  g.name = 'souk-story:tray';
  add(new THREE.CylinderGeometry(0.06, 0.1, 0.8, 8), lit(WOOD), 0, 0.4, 0, g);
  add(new THREE.CylinderGeometry(0.16, 0.2, 0.06, 10), lit(WOOD), 0, 0.03, 0, g);
  const head = new THREE.Group();
  move(head, 0, 0.85, 0);
  add(new THREE.CylinderGeometry(0.5, 0.46, 0.05, 20), lit(BRASS, 0.3), 0, 0, 0, head);
  add(new THREE.TorusGeometry(0.5, 0.035, 5, 20).rotateX(Math.PI / 2), lit(0xb98822, 0.35), 0, 0.02, 0, head);
  add(new THREE.CylinderGeometry(0.28, 0.28, 0.056, 16), glow(0xfff0b8, 0.6), 0, 0.005, 0, head); // (a bright patch: the polish)
  g.add(head);
  const halo = add(new THREE.SphereGeometry(0.6, 10, 8), glow(0xffd070, 0.14), 0, 0.85, 0, g); // (a faint warm halo so a small tray is seen)
  halo.userData.halo = true;
  return {
    group: g,
    set(/** @type {number} */ k, /** @type {number} */ turn = 0) { head.rotation.set(-0.45 * k, turn, 0.2 * k); },
  };
}

/** A sun spot on the floor: a soft round patch, `show(k)` 0..1 sets its size and strength. */
export function sunSpot() {
  const g = new THREE.Group();
  g.name = 'souk-story:spot';
  const m = glow(0xf5c84a, 0.4); // (plain blending: an additive patch goes white on the pale paving)
  const disc = add(new THREE.CircleGeometry(1.1, 24).rotateX(-Math.PI / 2), m, 0, 0.03, 0, g);
  const rim = glow(0xffe38a, 0.45);
  const core = add(new THREE.CircleGeometry(0.6, 20).rotateX(-Math.PI / 2), rim, 0, 0.035, 0, g);
  g.visible = false;
  return { group: g, show(/** @type {number} */ k) { g.visible = k > 0; disc.scale.setScalar(0.2 + 0.8 * k); core.scale.setScalar(0.2 + 0.8 * k); m.opacity = 0.4 * k; rim.opacity = 0.45 * k; } };
}

/** The dyer's skein, a loop of wool tied in the middle, about 0.45 m: dull grey while it lies in shade, bright blue once the sun has it. `blue(on)`. */
export function skein() {
  const g = new THREE.Group();
  g.name = 'souk-story:skein';
  const m = lit(DULL);
  add(new THREE.TorusGeometry(0.2, 0.07, 6, 14).rotateX(Math.PI / 2), m, 0, 0.08, 0, g);
  add(new THREE.TorusGeometry(0.14, 0.06, 6, 12).rotateX(Math.PI / 2), m, 0.04, 0.14, 0, g);
  add(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 8), lit(0xc23a2e), 0, 0.12, 0, g); // a red tie
  return { group: g, blue(/** @type {boolean} */ on) { m.color.setHex(on ? BLUE : DULL); } };
}

/** The dyer's drying pole: two posts and a rail, 1.5 m tall. */
export function dryingPole() {
  const g = new THREE.Group();
  g.name = 'souk-story:pole';
  const w = lit(WOOD);
  for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.04, 0.05, 1.6, 6), w, s * 0.5, 0.8, 0, g);
  add(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6).rotateZ(Math.PI / 2), w, 0, 1.55, 0, g);
  return g;
}

/** The lost tile picture: a square of blue and cream tile with a round flower. About 0.6 m. */
export function tilePicture() {
  const g = new THREE.Group();
  g.name = 'souk-story:tile';
  add(new THREE.BoxGeometry(0.6, 0.05, 0.6), lit(CREAM), 0, 0.03, 0, g);
  add(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 12), lit(TILE), 0, 0.065, 0, g);
  add(new THREE.CylinderGeometry(0.07, 0.07, 0.025, 8), lit(0xe0a83a), 0, 0.08, 0, g);
  for (const [x, z] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) add(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 8), lit(TILE), x, 0.065, z, g);
  return g;
}

/** A hanging lamp on a post, 1.7 m tall: a round brass lantern with a dark glass; `glowAt(k)` 0..1 lights it. */
export function lamp() {
  const g = new THREE.Group();
  g.name = 'souk-story:lamp';
  add(new THREE.CylinderGeometry(0.04, 0.06, 1.5, 6), lit(WOOD), 0, 0.75, 0, g);
  add(new THREE.BoxGeometry(0.4, 0.04, 0.04), lit(WOOD), 0.18, 1.5, 0, g);
  const hang = new THREE.Group();
  move(hang, 0.34, 1.32, 0);
  add(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 4), lit(BRASS, 0.4), 0, 0.17, 0, hang);
  const glass = glow(0x4a3a2a, 1);
  add(new THREE.SphereGeometry(0.2, 10, 8), glass, 0, 0, 0, hang);
  add(new THREE.CylinderGeometry(0.1, 0.16, 0.05, 10), lit(BRASS, 0.35), 0, 0.2, 0, hang); // (the cap and the foot)
  add(new THREE.CylinderGeometry(0.1, 0.06, 0.05, 10), lit(BRASS, 0.35), 0, -0.2, 0, hang);
  const halo = add(new THREE.SphereGeometry(0.8, 12, 10), glow(0xffc866, 0), 0, 0, 0, hang);
  g.add(hang);
  const pool = add(new THREE.CircleGeometry(1.5, 20).rotateX(-Math.PI / 2), glow(0xffc866, 0), 0.34, 0.025, 0, g);
  g.scale.setScalar(1.4); // (seen from across the courtyard)
  return {
    group: g,
    glowAt(/** @type {number} */ k) {
      glass.color.setHex(k > 0 ? 0xffe39a : 0x4a3a2a);
      halo.material.opacity = 0.55 * k;
      pool.material.opacity = 0.3 * k; // (a warm pool on the floor: plain blending, because additive light on pale paving goes white)
    },
  };
}

/** The lost sleepy cat: a small loaf of sandy-grey fur with two ears and a curled tail, asleep (it never moves but for a slow breath; `breathe(a)`). */
export function sleepyCat() {
  const g = new THREE.Group();
  g.name = 'souk-story:sleepycat';
  const fur = lit(0xb9b2a4);
  const body = add(new THREE.SphereGeometry(0.22, 10, 8), fur, 0, 0.14, 0, g);
  body.scale.set(1.2, 0.7, 1.5);
  add(new THREE.SphereGeometry(0.11, 8, 6), fur, 0, 0.12, 0.3, g);
  for (const s of [-1, 1]) add(new THREE.ConeGeometry(0.04, 0.09, 4), fur, s * 0.06, 0.24, 0.3, g);
  add(new THREE.TorusGeometry(0.16, 0.035, 5, 10, Math.PI * 1.3), fur, 0.12, 0.05, -0.1, g).rotation.x = Math.PI / 2;
  return { group: g, breathe(/** @type {number} */ a) { body.scale.y = 0.7 + a * 0.03; } };
}

/** A glint of light from a tray to its lamp: a thin soft cylinder between two points. `between(a, b)` aims it; `show(k)` 0..1 sets its brightness. */
export function beam() {
  const g = new THREE.Group();
  g.name = 'souk-story:beam';
  const m = glow(SUN, 0);
  m.blending = THREE.AdditiveBlending;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 8, 1, true), m);
  rod.userData.noCast = true;
  rod.castShadow = false;
  g.add(rod);
  g.visible = false;
  const up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  return {
    group: g,
    between(/** @type {{ x: number, y: number, z: number }} */ a, /** @type {{ x: number, y: number, z: number }} */ b) {
      dir.set(b.x - a.x, b.y - a.y, b.z - a.z);
      const len = dir.length() || 1;
      rod.scale.set(1, len, 1);
      rod.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
      rod.quaternion.setFromUnitVectors(up, dir.normalize());
    },
    show(/** @type {number} */ k) { g.visible = k > 0; m.opacity = 0.2 * k; },
  };
}

/** Cumin's bubble: a pale ball with a small picture inside it (an arrow, a tray, a skein, a lamp), floating over what she points at. `show(name)`; null hides it. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'souk-story:bubble';
  add(new THREE.SphereGeometry(0.3, 12, 10), glow(0xffffff, 0.55), 0, 0, 0, g);
  const pics = {
    arrow: add(new THREE.ConeGeometry(0.12, 0.3, 5), glow(0x3f8fc4), 0, 0, 0, g),
    tray: add(new THREE.CylinderGeometry(0.17, 0.15, 0.04, 14), glow(BRASS), 0, 0, 0, g),
    skein: add(new THREE.TorusGeometry(0.1, 0.045, 5, 12), glow(BLUE), 0, 0, 0, g),
    lamp: add(new THREE.SphereGeometry(0.11, 8, 6), glow(GINGER), 0, 0, 0, g),
  };
  pics.tray.rotation.x = 0.5;
  g.scale.setScalar(1.6); // (seen from across the lane)
  g.visible = false;
  return {
    group: g,
    show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [k, m] of Object.entries(pics)) m.visible = k === name; },
  };
}
