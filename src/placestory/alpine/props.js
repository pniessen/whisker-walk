// The Alpine story's things, drawn plain (primitives; glows are unlit basic materials, no light is added; the host frees them when the walk ends): a wandered cow or goat with its bell, the glow that shows
// where a bell is, the icon bubble over a head, the cheese, the fountain's sparkle and the village bell on its post. Warm wood, brass and cream; nothing sharp: a young reader's place.
import * as THREE from 'three';
import { buildCow, buildGoat, farmAnimalMaterial } from '../../farmmodels.js';

const lit = (/** @type {number} */ color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness });
const glow = (/** @type {number} */ color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: false });
const mesh = (/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Material} */ m, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Object3D} */ into) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = false;
  o.userData.noCast = true;
  into.add(o);
  return o;
};
const BEAM = 2.6; // the village bell's beam, metres up its posts
const BRASS = 0xd9a93a, WOOD = 0x8a6242, CHEESE = 0xf0c85a, WATER = 0x9fd8f0;

/** A little brass bell: a cone with a clapper (about 0.2 m), centred on its top. */
function bellShape(/** @type {THREE.Object3D} */ into, /** @type {number} */ scale) {
  const g = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: BRASS, roughness: 0.4 });
  mesh(new THREE.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), brass, 0, -0.06, 0, g); // the dome
  mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.05, 10), brass, 0, -0.085, 0, g); // the flared lip
  mesh(new THREE.SphereGeometry(0.035, 6, 5), lit(0x7a5a1e), 0, -0.14, 0, g);
  mesh(new THREE.TorusGeometry(0.03, 0.01, 4, 8), brass, 0, 0.0, 0, g); // the loop it hangs from
  g.scale.setScalar(scale);
  into.add(g);
  return g;
}

/** A cow or a goat as the farm draws it, with a brass bell at the neck. `ring(k)` swings the bell (0 still). Facing +z; scaled as the life draws them. */
export function animal(/** @type {'cow' | 'goat'} */ kind, /** @type {string} */ look) {
  const root = new THREE.Group();
  root.name = `alpine-story:${kind}`;
  const material = farmAnimalMaterial();
  const built = kind === 'cow' ? buildCow(look, material) : buildGoat(look, material);
  built.group.scale.setScalar(kind === 'cow' ? 1.1 : 1.25);
  root.add(built.group);
  const swing = new THREE.Group();
  swing.position.set(0, kind === 'cow' ? 1.0 : 0.66, kind === 'cow' ? 0.7 : 0.4);
  bellShape(swing, kind === 'cow' ? 1.3 : 1);
  root.add(swing);
  root.traverse((o) => { o.castShadow = false; o.userData.noCast = true; });
  return { group: root, ring(/** @type {number} */ k) { swing.rotation.z = k; } };
}

/** A soft column of light and a ring on the ground where a bell is, for a child who cannot hear it. `show(on, t, reduced)`. */
export function shimmer() {
  const g = new THREE.Group();
  g.name = 'alpine-story:shimmer';
  const ring = mesh(new THREE.RingGeometry(0.9, 1.15, 24).rotateX(-Math.PI / 2), glow(0xfff0b0, 0.85), 0, 0.08, 0, g);
  const column = mesh(new THREE.CylinderGeometry(0.45, 0.7, 6, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }), 0, 3, 0, g);
  g.visible = false;
  return {
    group: g,
    show(/** @type {boolean} */ on, /** @type {number} */ t, /** @type {boolean} */ reduced) {
      g.visible = on;
      ring.scale.setScalar(reduced ? 1.2 : 1 + 0.2 * Math.sin(t * 2.4));
      column.scale.set(reduced ? 1 : 1 + 0.12 * Math.sin(t * 1.7), 1, reduced ? 1 : 1 + 0.12 * Math.sin(t * 1.7));
    },
  };
}

/** A pale ball with a small picture inside, floating over a head: a bell, a cheese, or a little house (the way home). `show(name)`; null hides it. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'alpine-story:bubble';
  mesh(new THREE.SphereGeometry(0.36, 12, 10), glow(0xffffff, 0.55), 0, 0, 0, g);
  const bellPic = new THREE.Group(); // a dome, a flared lip and a clapper: a bell, not a cone
  mesh(new THREE.SphereGeometry(0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), glow(BRASS), 0, -0.02, 0, bellPic);
  mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.05, 10), glow(BRASS), 0, -0.045, 0, bellPic);
  mesh(new THREE.SphereGeometry(0.05, 6, 5), glow(0x7a5a1e), 0, -0.1, 0, bellPic);
  g.add(bellPic);
  const pics = {
    bell: bellPic,
    cheese: mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 10), glow(CHEESE), 0, 0, 0, g),
    home: mesh(new THREE.ConeGeometry(0.17, 0.2, 4), glow(0xb6402b), 0, 0.02, 0, g),
  };
  g.visible = false;
  return {
    group: g,
    show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [k, m] of Object.entries(pics)) m.visible = k === name; },
  };
}

/** A wheel of cheese on a little bench: the cheese that begins when the first animal is home. Hidden until `show()`. */
export function cheese() {
  const g = new THREE.Group();
  g.name = 'alpine-story:cheese';
  mesh(new THREE.BoxGeometry(0.9, 0.08, 0.5), lit(WOOD), 0, 0.7, 0, g);
  for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.08, 0.7, 0.4), lit(WOOD), sx * 0.38, 0.35, 0, g);
  mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.2, 14), lit(CHEESE, 0.6), 0, 0.84, 0, g);
  g.visible = false;
  return { group: g, show() { g.visible = true; } };
}

/** The fountain's sparkle: a thin jet and two soft rings at the water. Hidden until `show()`; `tick(t, reduced)` lets it breathe. */
export function sparkle() {
  const g = new THREE.Group();
  g.name = 'alpine-story:sparkle';
  const ring = mesh(new THREE.RingGeometry(0.8, 0.98, 24).rotateX(-Math.PI / 2), glow(0xeaffff, 0.85), 0, 0.02, 0, g);
  const ring2 = mesh(new THREE.RingGeometry(0.45, 0.58, 20).rotateX(-Math.PI / 2), glow(0xeaffff, 0.7), 0, 0.03, 0, g);
  const sparks = [0, 1, 2, 3, 4, 5].map((i) => mesh(new THREE.SphereGeometry(0.075, 6, 5), glow(i % 2 ? 0xfff6c8 : 0xeaffff, 0.95), 0, 0, 0, g)); // bright drops round the pillar
  g.visible = false;
  const place = (/** @type {number} */ t, /** @type {boolean} */ reduced) => sparks.forEach((s, i) => {
    const a = (i / sparks.length) * Math.PI * 2 + (reduced ? 0 : t * 0.9), rise = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.6 + i * 1.7);
    s.position.set(Math.cos(a) * 0.62, 0.35 + rise * 1.3, Math.sin(a) * 0.62);
  });
  place(0, true);
  return {
    group: g,
    show() { g.visible = true; },
    tick(/** @type {number} */ t, /** @type {boolean} */ reduced) {
      ring.scale.setScalar(reduced ? 1.1 : 1 + 0.18 * (0.5 + 0.5 * Math.sin(t * 2.2)));
      ring2.scale.setScalar(reduced ? 1.1 : 1 + 0.25 * (0.5 + 0.5 * Math.sin(t * 2.2 + 1.5)));
      place(t, reduced);
    },
  };
}

/** The village bell: two posts and a beam with a big brass bell hanging from it. `swing(k)` rocks it (radians); `lit(on)` shows a warm ring on the ground while it rings. */
export function villageBell() {
  const g = new THREE.Group();
  g.name = 'alpine-story:village-bell';
  for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.2, 2.6, 0.2), lit(WOOD), sx * 0.8, 1.3, 0, g);
  mesh(new THREE.BoxGeometry(1.9, 0.2, 0.22), lit(WOOD), 0, BEAM, 0, g);
  const pivot = new THREE.Group();
  pivot.position.set(0, BEAM - 0.1, 0);
  bellShape(pivot, 4.5);
  g.add(pivot);
  const halo = mesh(new THREE.RingGeometry(1.4, 1.7, 28).rotateX(-Math.PI / 2), glow(0xfff0b0, 0.6), 0, 0.06, 0, g);
  halo.visible = false;
  return { group: g, swing(/** @type {number} */ k) { pivot.rotation.z = k; }, lit(/** @type {boolean} */ on) { halo.visible = on; } };
}
