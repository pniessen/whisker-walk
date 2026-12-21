// Arches' story things, drawn plain (primitives and one basic or lit material each; the host frees them when the walk ends): the clouds that gather over the Balanced Rock, the soft rain, the water that fills the dishes,
// the tiny life in two of them, a rainbow over the Long Span, the sun in the freestanding arch, a flat sitting stone in the rock's shade, and Rusk's icon bubble. Warm colours, round shapes; nothing sharp or dark: a young reader's place.
// No writing on anything, no people, no rock art, and the water is a thin sheet (never deep: the dishes are 0.15 m).
import * as THREE from 'three';
import { dropAt } from './beats.js';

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

/** A flat, warm sitting stone in the shade of the Balanced Rock (about 1 m across, a hand high): the thing she sits on to wait for the rain. */
export function shadeStone() {
  const g = new THREE.Group();
  g.name = 'arches-story:stone';
  add(new THREE.CylinderGeometry(0.55, 0.65, 0.18, 10), lit(0xa8603c), 0, 0.09, 0, g);
  add(new THREE.CylinderGeometry(0.4, 0.5, 0.05, 10), lit(0xc98a5a), 0, 0.2, 0, g);
  return g;
}

/** Soft white clouds gathering over a point: `show(k)` 0..1 brings them in (they rise, grow and thicken) and `show(0)` sends them away. About 20 m across. */
export function clouds() {
  const g = new THREE.Group();
  g.name = 'arches-story:clouds';
  const m = glow(0xf4f1ec, 0);
  const puffs = [[0, 0, 0, 3.2], [3.2, -0.4, 1, 2.6], [-3.1, -0.3, -0.6, 2.8], [1.2, 0.5, -2.8, 2.4], [-1.4, 0.2, 2.9, 2.5], [5.4, -0.8, -1.2, 2]].map(([x, y, z, r]) => {
    const p = add(new THREE.SphereGeometry(1, 10, 8), m, x, y, z, g);
    p.scale.set(r * 1.4, r * 0.62, r);
    p.userData.base = [x, y, z, r];
    return p;
  });
  g.scale.setScalar(1.6);
  g.visible = false;
  return {
    group: g,
    show(/** @type {number} */ k) {
      g.visible = k > 0;
      m.opacity = 0.86 * k;
      for (const p of puffs) { const [, y, , r] = p.userData.base; p.position.y = y + (1 - k) * 2.5; p.scale.set(r * 1.4 * (0.6 + 0.4 * k), r * 0.62 * (0.6 + 0.4 * k), r * (0.6 + 0.4 * k)); }
    },
  };
}

/** The rain: 110 thin pale streaks falling from the clouds over a disc about 14 m across. `show(k, t)`: k 0..1 how hard (how many fall and how bright), t the seconds, so the same time draws the same rain. */
export function rain(/** @type {number} */ count = 110) {
  const g = new THREE.Group();
  g.name = 'arches-story:rain';
  const m = glow(0xe4f0f8, 0.5);
  const inst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.022, 0.9, 4), m, count);
  inst.userData.noCast = true;
  inst.castShadow = false;
  inst.frustumCulled = false;
  g.add(inst);
  const d = new THREE.Object3D();
  const spots = Array.from({ length: count }, (_, i) => ({ a: i * 2.399963, r: 7 * Math.sqrt(((i * 0.754877) % 1) + 0.02) }));
  g.visible = false;
  return {
    group: g,
    show(/** @type {number} */ k, /** @type {number} */ t) {
      g.visible = k > 0;
      m.opacity = 0.7 * Math.min(1, k * 2);
      const n = Math.round(count * Math.min(1, k * 1.7));
      inst.count = n;
      for (let i = 0; i < n; i++) {
        d.position.set(Math.cos(spots[i].a) * spots[i].r, 15 - dropAt(i, t) * 14.6, Math.sin(spots[i].a) * spots[i].r);
        d.updateMatrix();
        inst.setMatrixAt(i, d.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    },
  };
}

/** A filled dish: a thin sheet of rainwater over the dry floor (blue-green and pale, never deep: 0.04 m above the ground). `show(k)` 0..1 fills it from the middle out. */
export function water(/** @type {number} */ radius) {
  const g = new THREE.Group();
  g.name = 'arches-story:water';
  const m = glow(0x6fb4c4, 0.8);
  const sheet = add(new THREE.CircleGeometry(radius * 0.96, 20).rotateX(-Math.PI / 2), m, 0, 0.062, 0, g);
  const shine = glow(0xdff3f2, 0.5);
  const hi = add(new THREE.CircleGeometry(radius * 0.4, 14).rotateX(-Math.PI / 2), shine, -radius * 0.2, 0.066, -radius * 0.15, g); // (a pale patch, round: never a gold star)
  g.visible = false;
  return { group: g, show(/** @type {number} */ k) { g.visible = k > 0; sheet.scale.setScalar(0.15 + 0.85 * k); hi.scale.setScalar(0.15 + 0.85 * k); m.opacity = 0.8 * Math.min(1, k * 1.5); shine.opacity = 0.5 * k; } };
}

/** The tiny life in a filled dish: three fairy shrimp (pale curls), a tadpole (a dark dot with a tail) and a snail (a cream shell). About 0.5 m across in all, in a ring round the dish's middle. `show(k)` 0..1, `drift(t)` moves the shrimp a little. */
export function tinyLife() {
  const g = new THREE.Group();
  g.name = 'arches-story:tinylife';
  const shrimp = [0, 1, 2].map((i) => add(new THREE.TorusGeometry(0.05, 0.012, 4, 8, Math.PI * 1.4), glow(0xf0d8c8), Math.cos(i * 2.1) * 0.28, 0.09, Math.sin(i * 2.1) * 0.28, g));
  for (const s of shrimp) s.rotation.x = Math.PI / 2;
  add(new THREE.SphereGeometry(0.045, 6, 5), glow(0x3c3a34), 0.1, 0.085, 0.36, g); // the tadpole's body
  add(new THREE.ConeGeometry(0.02, 0.12, 4).rotateZ(-Math.PI / 2), glow(0x3c3a34), 0.19, 0.085, 0.36, g); // its tail
  add(new THREE.SphereGeometry(0.06, 8, 6), lit(0xe8d8b8), -0.3, 0.1, -0.08, g); // the snail's shell
  g.visible = false;
  return { group: g, show(/** @type {number} */ k) { g.visible = k > 0.5; }, drift(/** @type {number} */ t) { shrimp.forEach((s, i) => { s.rotation.z = t * 0.6 + i * 2; }); } };
}

/** A rainbow standing over the Long Span: seven soft bands of a half ring, 17 m up. `show(k)` 0..1. Pale and wide, on the far side of the arch so she sees it from the path. */
export function rainbow() {
  const g = new THREE.Group();
  g.name = 'arches-story:rainbow';
  const bands = [0xe0766a, 0xe8a05a, 0xeed06a, 0x8fc47a, 0x6fb4c4, 0x7a8ad0, 0xa886c8].map((c, i) => {
    const m = glow(c, 0);
    add(new THREE.TorusGeometry(16 - i * 0.55, 0.28, 4, 40, Math.PI), m, 0, 0, 0, g);
    return m;
  });
  g.visible = false;
  return { group: g, show(/** @type {number} */ k) { g.visible = k > 0; for (const m of bands) m.opacity = 0.52 * k; } };
}

/** The setting sun in the freestanding arch: a warm round glow with a soft ring, facing east (so a cat on the frame stone sees it through the opening). `show(k)` 0..1 grows it. */
export function sun() {
  const g = new THREE.Group();
  g.name = 'arches-story:sun';
  const core = glow(0xffcf5a, 0);
  const halo = glow(0xff9a3c, 0);
  const a = add(new THREE.CircleGeometry(1.1, 24), core, 0, 0, 0, g);
  const b = add(new THREE.RingGeometry(1.1, 2.1, 28), halo, 0, 0, 0.001, g);
  g.rotation.y = Math.PI / 2; // (a circle faces +z; turned to face +x, the way she looks back at it)
  g.visible = false;
  return { group: g, show(/** @type {number} */ k) { g.visible = k > 0; a.scale.setScalar(0.3 + 0.7 * k); b.scale.setScalar(0.3 + 0.7 * k); core.opacity = 0.95 * k; halo.opacity = 0.45 * k; } };
}

/** Rusk's bubble: a pale ball with a small picture inside it (an arrow, a window, a cloud, a drop, a sun), floating over what she points at. `show(name)`; null hides it. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'arches-story:bubble';
  add(new THREE.SphereGeometry(0.3, 12, 10), glow(0xffffff, 0.55), 0, 0, 0, g);
  const pics = {
    arrow: add(new THREE.ConeGeometry(0.12, 0.3, 5), glow(0xc2562e), 0, 0, 0, g),
    window: add(new THREE.TorusGeometry(0.11, 0.04, 5, 12, Math.PI * 1.2).rotateZ(Math.PI * 0.4), glow(0xb5623e), 0, 0, 0, g),
    cloud: add(new THREE.SphereGeometry(0.13, 8, 6), glow(0x8a9aa8), 0, 0, 0, g),
    drop: add(new THREE.SphereGeometry(0.1, 8, 6), glow(0x3f8fc4), 0, 0, 0, g),
    sun: add(new THREE.CircleGeometry(0.14, 12), glow(0xf2b02a), 0, 0, 0.05, g),
  };
  pics.cloud.scale.set(1.4, 0.8, 1);
  g.scale.setScalar(1.6); // (seen from across the slickrock)
  g.visible = false;
  return {
    group: g,
    show(/** @type {'arrow' | 'window' | 'cloud' | 'drop' | 'sun' | null} */ name) { g.visible = name !== null; for (const [k, m] of Object.entries(pics)) m.visible = k === name; },
  };
}
