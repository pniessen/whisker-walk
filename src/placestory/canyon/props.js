// The canyon story's things, drawn plain (primitives; glows are unlit basic materials, no light is added; the host frees them when the walk ends): a glint on the water, a glow on each echo stone, the lamp bowl at the hall door,
// the potter's shelf and its clay jar, the cistern's brimming water, the lamp's flame and the fox kit's icon bubble. Warm sand colours and a cool water blue; nothing sharp: a young reader's place.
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
const CLAY = 0xb5653a, DARK_CLAY = 0x8a4a2a, WOOD = 0x8a5a32, WATER = 0x7fc4d4, FLAME = 0xffb43a;

/** A glint of water lying on the ground: a pale ring and a bright dot, about 1.6 m across, and a drop of light over it. `wake(on)` makes it shine; asleep it is a faint ring. */
export function glint() {
  const g = new THREE.Group();
  g.name = 'canyon-story:glint';
  const ring = mesh(new THREE.RingGeometry(0.5, 0.78, 24).rotateX(-Math.PI / 2), glow(WATER, 0.85), 0, 0.06, 0, g); // (play-fix 17: twice the size, and a drop of light bobbing over it, seen down the canyon)
  const dot = mesh(new THREE.CircleGeometry(0.3, 14).rotateX(-Math.PI / 2), glow(0xeaffff), 0, 0.07, 0, g);
  const drop = mesh(new THREE.SphereGeometry(0.3, 12, 8), glow(0xeaffff, 0.9), 0, 1.1, 0, g);
  return {
    group: g,
    /** @param {number} t seconds on the clock @param {boolean} reduced no pulse */
    pulse(t, reduced) { const k = reduced ? 1.15 : 1 + 0.18 * Math.sin(t * 3); ring.scale.setScalar(k); dot.scale.setScalar(k); drop.position.y = reduced ? 1.1 : 1.1 + 0.25 * Math.sin(t * 2); },
    wake() { g.visible = false; },
  };
}

/** A glow on top of one echo stone: a small standing disc and a halo. `show(level)` 0 off, 1 full. */
export function stoneGlow() {
  const g = new THREE.Group();
  g.name = 'canyon-story:stone';
  const halo = mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.04, 16), glow(0xffe27a, 0.8), 0, 0.14, 0, g);
  const core = mesh(new THREE.SphereGeometry(0.4, 12, 8), glow(0xffcf4a), 0, 0.85, 0, g);
  const beam = mesh(new THREE.CylinderGeometry(0.22, 0.55, 2.4, 12, 1, true), glow(0xffe8a0, 0.35), 0, 1.3, 0, g); // (story-findable 3: a soft column, so the lit stone shows over the cat)
  g.visible = false;
  return {
    group: g,
    show(/** @type {number} */ level) { g.visible = level > 0; halo.scale.setScalar(0.6 + 0.5 * level); core.scale.setScalar(0.6 + 0.6 * level); beam.scale.set(0.7 + 0.3 * level, 0.6 + 0.4 * level, 0.7 + 0.3 * level); },
  };
}

/** The lamp bowl by the hall door: a clay bowl on a short pillar; its small flame is hidden until the door opens. */
export function bowl() {
  const g = new THREE.Group();
  g.name = 'canyon-story:bowl';
  mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.7, 8), lit(0xc9a06a), 0, 0.35, 0, g);
  mesh(new THREE.CylinderGeometry(0.34, 0.2, 0.2, 10), lit(CLAY), 0, 0.78, 0, g);
  const flame = mesh(new THREE.ConeGeometry(0.11, 0.34, 7), glow(FLAME), 0, 1.04, 0, g);
  flame.visible = false;
  return { group: g, light(/** @type {boolean} */ on) { flame.visible = on; } };
}

/** A clay jar, about 0.6 m tall with a wide belly and a neck; the thing she carries. */
export function jar() {
  const g = new THREE.Group();
  g.name = 'canyon-story:jar';
  mesh(new THREE.SphereGeometry(0.26, 10, 8), lit(CLAY), 0, 0.28, 0, g).scale.set(1, 1.05, 1);
  mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.2, 8), lit(CLAY), 0, 0.58, 0, g);
  mesh(new THREE.TorusGeometry(0.11, 0.025, 6, 12).rotateX(Math.PI / 2), lit(DARK_CLAY), 0, 0.68, 0, g);
  mesh(new THREE.TorusGeometry(0.2, 0.02, 6, 16).rotateX(Math.PI / 2), lit(DARK_CLAY), 0, 0.3, 0, g);
  return g;
}

/** The potter's shelf: two posts and two boards of wood with a few empty jars on them (the one she carries is not here: it is her own item). Facing +z. */
export function shelf() {
  const g = new THREE.Group();
  g.name = 'canyon-story:shelf';
  for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.12, 1.4, 0.4), lit(WOOD), sx * 0.9, 0.7, 0, g);
  for (const y of [0.45, 1.0]) mesh(new THREE.BoxGeometry(2.0, 0.08, 0.45), lit(WOOD), 0, y, 0, g);
  for (const [x, y] of [[-0.5, 1.04], [0.3, 1.04], [0.5, 0.49]]) { const j = jar(); j.scale.setScalar(0.7); j.position.set(x, y, -0.02); g.add(j); }
  return g;
}

/** The cistern's brimming water: a flat blue disc on its rim that rises into view. `rise(k)` 0..1. */
export function brim(/** @type {number} */ radius) {
  const m = mesh(new THREE.CircleGeometry(radius, 24).rotateX(-Math.PI / 2), glow(WATER, 0.7), 0, 0, 0, new THREE.Group());
  m.name = 'canyon-story:brim';
  m.visible = false;
  return { mesh: m, rise(/** @type {number} */ k) { m.visible = k > 0; m.scale.setScalar(0.3 + 0.7 * Math.min(1, k)); } };
}

/** The lamp's flame on the wall, over the niche's bowl that the place already draws (the wall's own frame: +z out of the wall), and a wash of warm light behind it: `grow(k)` 0 (out) to 1 (lit). */
export function lampFlame() {
  const g = new THREE.Group();
  g.name = 'canyon-story:lamp';
  const flame = mesh(new THREE.ConeGeometry(0.26, 0.8, 8), glow(FLAME), 0, 1.5, 0.35, g);
  const core = mesh(new THREE.ConeGeometry(0.13, 0.5, 8), glow(0xfff2c0), 0, 1.42, 0.37, g);
  // the wash: three soft, stacked discs (a stepped glow: no texture, no light) behind the flame
  const wash = [[2.0, 0.1], [1.4, 0.12], [0.8, 0.16]].map(([r, o], i) => mesh(new THREE.CircleGeometry(r, 24), glow(0xffd48a, o), 0, 1.6, 0.1 + i * 0.01, g));
  const all = [flame, core, ...wash];
  all.forEach((m) => { m.visible = false; });
  return {
    group: g,
    grow(/** @type {number} */ k) { all.forEach((m) => { m.visible = k > 0; m.scale.setScalar(Math.max(0.01, k)); }); },
  };
}

/** The fox kit's bubble: a pale ball with a small picture inside it (a water drop, a note, a jar, a flame), floating over its head. `show(name)`; null hides it. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'canyon-story:bubble';
  mesh(new THREE.SphereGeometry(0.3, 12, 10), glow(0xffffff, 0.55), 0, 0, 0, g);
  const pics = {
    drop: mesh(new THREE.SphereGeometry(0.13, 8, 6), glow(0x3f8fc4), 0, -0.03, 0, g),
    note: mesh(new THREE.SphereGeometry(0.1, 8, 6), glow(0x5a4a8a), 0, -0.05, 0, g),
    jar: mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.24, 8), glow(CLAY), 0, 0, 0, g),
    flame: mesh(new THREE.ConeGeometry(0.1, 0.26, 7), glow(FLAME), 0, 0, 0, g),
  };
  g.visible = false;
  return {
    group: g,
    show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [k, m] of Object.entries(pics)) m.visible = k === name; },
  };
}
