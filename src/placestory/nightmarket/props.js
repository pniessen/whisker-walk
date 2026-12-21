// The Night Market story's things, drawn plain (primitives and one lit or basic material each; the host frees them when the walk ends): the crate with its red ribbon, the washing basket on its rope, the little brass bell,
// the gutter grate, Kumquat's icon bubble and the two soft Points the ringing lights (the lantern glow and the stalls' one puff). Warm colours, round shapes; nothing sharp: a young reader's place.
import * as THREE from 'three';
import { LAMPS, COUNTERS } from './beats.js';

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
const WOOD = 0x8a5a32, PALE = 0xc9a56a, RED = 0xc23a2e, BRASS = 0xe0a83a, WICKER = 0xb98a4a, ROPE = 0xd9c08a, IRON = 0x3a3638;

/** The crate under the noodle stall: a slatted box about 0.7 m wide with its red ribbon, which `reveal()` lays on the lid (hidden until she looks). */
export function crate() {
  const g = new THREE.Group();
  g.name = 'nightmarket-story:crate';
  const wood = lit(WOOD);
  mesh(new THREE.BoxGeometry(0.7, 0.5, 0.5), wood, 0, 0.25, 0, g);
  for (let i = 0; i < 3; i++) mesh(new THREE.BoxGeometry(0.74, 0.08, 0.54), lit(PALE), 0, 0.12 + i * 0.18, 0, g);
  mesh(new THREE.BoxGeometry(0.76, 0.05, 0.56), wood, 0, 0.53, 0, g);
  const ribbon = new THREE.Group();
  mesh(new THREE.BoxGeometry(0.36, 0.015, 0.07), glow(RED), 0, 0.58, 0, ribbon);
  mesh(new THREE.BoxGeometry(0.16, 0.015, 0.07), glow(RED), 0.24, 0.585, 0.06, ribbon).rotation.y = 0.7;
  ribbon.visible = false;
  g.add(ribbon);
  return { group: g, reveal() { ribbon.visible = true; } };
}

/** The washing basket on the roof: a post with an arm and a pulley, a rope, and a wicker basket hanging a hand's breadth off the roof, 2.6 m tall. `sway(a)` swings it. */
export function washingBasket() {
  const g = new THREE.Group();
  g.name = 'nightmarket-story:basket';
  mesh(new THREE.BoxGeometry(0.14, 2.6, 0.14), lit(WOOD), 0, 1.3, 0, g);
  mesh(new THREE.BoxGeometry(0.9, 0.12, 0.12), lit(WOOD), 0.4, 2.55, 0, g);
  mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 10).rotateX(Math.PI / 2), lit(IRON), 0.78, 2.45, 0, g);
  const swing = new THREE.Group();
  move(swing, 0.78, 2.4, 0);
  mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.7, 5), lit(ROPE), 0, -0.85, 0, swing);
  mesh(new THREE.CylinderGeometry(0.34, 0.26, 0.4, 12), lit(WICKER), 0, -1.88, 0, swing);
  mesh(new THREE.TorusGeometry(0.34, 0.035, 5, 14).rotateX(Math.PI / 2), lit(PALE), 0, -1.68, 0, swing);
  mesh(new THREE.BoxGeometry(0.4, 0.04, 0.26), glow(0x8a9c9c), 0, -1.7, 0, swing).rotation.z = 0.2; // a cloth over the rim
  g.add(swing);
  return { group: g, sway(/** @type {number} */ a) { swing.rotation.z = a; } };
}

/** The little brass bell, about 0.3 m: a dome, a lip and a clapper. Faces up. */
export function bell() {
  const g = new THREE.Group();
  g.name = 'nightmarket-story:bell';
  const m = lit(BRASS, 0.4);
  mesh(new THREE.SphereGeometry(0.15, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), m, 0, 0.15, 0, g);
  mesh(new THREE.TorusGeometry(0.15, 0.025, 5, 14).rotateX(Math.PI / 2), m, 0, 0.03, 0, g);
  mesh(new THREE.SphereGeometry(0.05, 8, 6), lit(0xa87a22, 0.5), 0, 0.0, 0, g);
  mesh(new THREE.TorusGeometry(0.04, 0.012, 5, 8), m, 0, 0.32, 0, g);
  const halo = mesh(new THREE.SphereGeometry(0.34, 10, 8), glow(0xffc866, 0.22), 0, 0.14, 0, g); // a faint warm glow so a small bell is seen
  halo.userData.halo = true;
  g.scale.setScalar(1.4);
  return g;
}

/** The gutter grate in the Lantern Square: an iron slab flush with the stones, with bars. */
export function grate() {
  const g = new THREE.Group();
  g.name = 'nightmarket-story:grate';
  mesh(new THREE.BoxGeometry(0.9, 0.03, 0.5), lit(IRON), 0, 0.02, 0, g);
  for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(0.06, 0.05, 0.46), lit(0x6a6468, 0.5), -0.34 + i * 0.17, 0.045, 0, g);
  return g;
}

/** Kumquat's bubble: a pale ball with a small picture inside it (a crate, an up-arrow, a bell), floating over what she points at. `show(name)`; null hides it. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'nightmarket-story:bubble';
  mesh(new THREE.SphereGeometry(0.3, 12, 10), glow(0xffffff, 0.55), 0, 0, 0, g);
  const pics = {
    crate: mesh(new THREE.BoxGeometry(0.2, 0.16, 0.16), glow(0x8a5a32), 0, 0, 0, g),
    up: mesh(new THREE.ConeGeometry(0.12, 0.3, 5), glow(0x3f8fc4), 0, 0, 0, g),
    bell: mesh(new THREE.SphereGeometry(0.12, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.62), glow(BRASS), 0, -0.04, 0, g),
  };
  g.scale.setScalar(1.6); // (seen from across the lane)
  g.visible = false;
  return {
    group: g,
    show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [k, m] of Object.entries(pics)) m.visible = k === name; },
  };
}

/** A soft round dot (no canvas: a small data texture) so the glow and the puffs are round and not square. */
function dot() {
  const n = 32, data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const r = Math.hypot((i + 0.5) / n - 0.5, (j + 0.5) / n - 0.5) * 2, a = Math.max(0, 1 - r) ** 2;
    data.set([255, 255, 255, Math.round(a * 255)], (j * n + i) * 4);
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter; // (smooth, not blocky, when a lamp is near)
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/**
 * The ringing's lights, two Points draws: the lanterns' glow (`lit(t)` sets every lantern from showAt) and one steam puff per stall (`puff(t)`). Reduced motion calls `still()` for the end state: the settled glow, no puffs.
 * @param {(t: number, d: number) => number} showAt @param {(t: number, d: number) => { k: number, fade: number } | null} puffAt
 */
export function ringLights(showAt, puffAt) {
  const g = new THREE.Group();
  g.name = 'nightmarket-story:lights';
  const tex = dot();
  const gpos = new Float32Array(LAMPS.length * 3), gcol = new Float32Array(LAMPS.length * 3);
  LAMPS.forEach((l, i) => { gpos.set([l.x, 3.05, l.z], i * 3); });
  const gg = new THREE.BufferGeometry();
  gg.setAttribute('position', new THREE.BufferAttribute(gpos, 3));
  gg.setAttribute('color', new THREE.BufferAttribute(gcol, 3));
  const gm = new THREE.PointsMaterial({ size: 1.4, map: tex, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
  const lamps = new THREE.Points(gg, gm);
  lamps.frustumCulled = false;
  const ppos = new Float32Array(COUNTERS.length * 3), pcol = new Float32Array(COUNTERS.length * 3);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(ppos, 3));
  pg.setAttribute('color', new THREE.BufferAttribute(pcol, 3));
  const pm = new THREE.PointsMaterial({ size: 1.1, map: tex, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, fog: true });
  const puffs = new THREE.Points(pg, pm);
  puffs.frustumCulled = false;
  g.add(lamps, puffs);
  g.visible = false;
  const set = (/** @type {number} */ t) => {
    LAMPS.forEach((l, i) => { const v = showAt(t, l.d); gcol.set([1.0 * v, 0.62 * v, 0.27 * v], i * 3); });
    COUNTERS.forEach((c, i) => {
      const p = puffAt(t, c.d), f = p ? 0.2 + 0.8 * p.fade : 0;
      ppos.set([c.x, 1.3 + (p ? 1.4 * p.k : 0), c.z], i * 3);
      pcol.set([0.9 * f, 0.88 * f, 0.82 * f], i * 3);
    });
    gg.attributes.color.needsUpdate = true; pg.attributes.color.needsUpdate = true; pg.attributes.position.needsUpdate = true;
  };
  return {
    group: g,
    /** Show the lights at `t` seconds after the ring. */
    at(/** @type {number} */ t) { g.visible = true; set(t); },
    /** The end state: every lantern at the settled glow, no puff. */
    still() { g.visible = true; set(1e6); },
    dispose() { for (const o of [gg, pg, gm, pm, tex]) o.dispose(); },
  };
}
