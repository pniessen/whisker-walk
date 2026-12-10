// =============================================================================
// THE MOON: DECOR, THE DRAWING (the enrichment plan's layer 3). Draws a decor list (moondecor.js) into the Moon's own kit buckets: 'paint' for the solid pieces,
// 'floor' for what lies flat (cables, footprints, lamp pools: never a caster), 'glow' (a basic vertex-coloured material: an emissive tint, no real light) for lamp
// heads, beacons, panels' status studs and the garden dome. So the whole decor costs NO draw call of its own. A beacon is a still amber glow (nothing to freeze
// for reduced motion). No clock, no Math.random: every number is the list's, a fixed one here, or a cairn's own seeded stream.
// =============================================================================

import * as THREE from 'three';
import { moonY } from './moonplan.js';
import { paint } from './moonparts.js';
import { mulberry32 } from '../rng.js';

/** @typedef {{ k: string, x: number, z: number, yaw: number, c: number, len: number }} DecorItem */
/** @typedef {{ put(key: string, mat: THREE.Material, geo: THREE.BufferGeometry, opts?: { noCast?: boolean }): void }} DecorKit */
/** @typedef {{ paint: THREE.Material, glow: THREE.Material }} DecorMats */
/** @typedef {(geo: THREE.BufferGeometry, hex: number, dy?: number, opts?: { flat?: boolean, glow?: boolean, dx?: number, dz?: number }) => void} DecorPutter */

const C = Object.freeze({
  steel: 0x7d848f, white: 0xe9ecf2, dark: 0x2a2f3a, yellow: 0xf0c43c, red: 0xd8503c, teal: 0x3a9aa8, panel: 0x25407a, cell: 0x3d62a8, frame: 0xc9cdd6,
  warm: 0xffd987, amber: 0xffb23c, pool: 0x9f9784, cable: 0x23272f, print: 0x6c6c72, rust: 0x8a6f5e, old: 0xb8b2a4, green: 0x2f6f5c, rim: 0xd9dde6, shade: 0x45454d,
});
const CRATES = [C.yellow, C.red, C.steel];

// A piece sits at (x, z) on the ground, `yaw` about the vertical; `geo` is built round its own origin, `dy` over the ground.
function putter(/** @type {DecorKit} */ kit, /** @type {DecorMats} */ M, /** @type {DecorItem} */ it) {
  const gy = moonY(it.x, it.z);
  return (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ hex, dy = 0, /** @type {{ flat?: boolean, glow?: boolean, dx?: number, dz?: number }} */ { flat = false, glow = false, dx = 0, dz = 0 } = {}) => {
    if (dx || dz) geo.translate(dx, 0, dz);
    geo.rotateY(it.yaw);
    geo.translate(it.x, gy + dy, it.z);
    if (glow) kit.put('glow', M.glow, paint(geo, hex), { noCast: true });
    else if (flat) kit.put('floor', M.paint, paint(geo, hex), { noCast: true });
    else kit.put('paint', M.paint, paint(geo, hex));
  };
}
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) => new THREE.BoxGeometry(w, h, d);
const cyl = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ h, s = 6) => new THREE.CylinderGeometry(a, b, h, s);
const flatPlane = (/** @type {number} */ w, /** @type {number} */ d) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
// A cylinder standing on the ground (or on a plate) without its bottom cap: nobody sees it, so it costs a few triangles less (the Moon's triangle row is tight).
/** @type {(a: number, b: number, h: number, s?: number) => THREE.BufferGeometry} */
const stand = (a, b, h, s = 6) => { const g = new THREE.CylinderGeometry(a, b, h, s); return g.setIndex(Array.from(/** @type {ArrayLike<number>} */ (g.index?.array)).slice(0, -s * 3)); };
const ball = (/** @type {number} */ r, w = 5, h = 3) => new THREE.SphereGeometry(r, w, h);

// (Hill beauty) a cairn: three or four flattened grey stones stacked (c 0: three, 1: four, 2: four with a tiny flag-stick). Its own seeded stream per cairn, so each leans differently.
export const CAIRN_SEED = 0x6d6f6f6e + 41;
const STONES = [0x77777f, 0x8a8a92, 0x9a9aa2, 0xa8a8b0];
/** @type {(p: DecorPutter, it: DecorItem) => void} */
const cairn = (p, it) => {
  const rng = mulberry32(CAIRN_SEED + Math.round(it.x * 37 + it.z * 91));
  const n = it.c ? 4 : 3;
  let y = 0;
  for (let i = 0; i < n; i++) {
    const r = 0.36 - i * 0.07 + rng() * 0.04;
    const h = 0.1 + rng() * 0.05;
    p(stand(r * 0.82, r, h, 5).rotateY(rng() * 3), STONES[(i + (rng() < 0.4 ? 1 : 0)) % 4], y + h / 2, { dx: (rng() - 0.5) * 0.07, dz: (rng() - 0.5) * 0.07 });
    y += h * 0.92;
  }
  if (it.c === 2) {
    p(new THREE.CylinderGeometry(0.012, 0.016, 0.6, 3, 1, true), C.steel, y + 0.3);
    p(new THREE.PlaneGeometry(0.2, 0.12), C.red, y + 0.52, { dx: 0.11 });
  }
};

// (Hill beauty) a long low shadow patch for the game's fixed north-west sun: a dark ellipse a hair over the dust (a floor piece, never a caster). The row's yaw turns its long
// axis away from the sun and the row's place is the prop's foot (c 0: a flag's pole and banner, 1: a pair of solar panels, 2: a dish).
// Each patch is [half length, half width, how far along the row's yaw]; the geometry is made when drawn, so loading the Moon makes none.
const SHADES = [[[2.2, 0.07, 2.2], [0.42, 0.24, 3.9]], [[1.9, 0.85, 1.2]], [[1.1, 0.55, 1.0]]];
/** @type {(p: DecorPutter, it: DecorItem) => void} */
const shade = (p, it) => {
  for (const [hx, hz, dx] of SHADES[it.c] ?? []) p(new THREE.CircleGeometry(1, 8).rotateX(-Math.PI / 2).scale(hx, 1, hz), C.shade, 0.045, { flat: true, dx });
};

/** @type {Record<string, (p: DecorPutter, it: DecorItem) => void>} */
const KINDS = {
  cairn,
  shade,
  antenna(/** @type {DecorPutter} */ p, /** @type {DecorItem} */ it) {
    p(stand(0.04, 0.07, 3.2, 4), C.steel, 1.6);
    p(box(1.0, 0.04, 0.04), C.steel, 2.6);
        p(stand(0.2, 0.2, 0.1, 5), C.dark, 0.05);
    p(ball(0.08, 4, 2), 0xff5a4a, 3.25, { glow: true });
  },
  dish(/** @type {DecorPutter} */ p) {
    p(stand(0.06, 0.09, 1.1), C.steel, 0.55);
    const cap = new THREE.SphereGeometry(0.75, 10, 3, 0, Math.PI * 2, Math.PI - 0.8, 0.8).translate(0, 0.75, 0).rotateX(0.7);
    p(cap, C.white, 1.1);
    p(cyl(0.02, 0.02, 0.6, 4).rotateX(0.7).translate(0, 0.25, 0.3), C.steel, 1.4);
  },
  solar(/** @type {DecorPutter} */ p, /** @type {DecorItem} */ it) {
    for (let i = 0; i < 2; i++) {
      const dx = (i - 0.5) * 1.55;
      p(box(1.45, 0.05, 0.95).rotateX(-0.5), C.panel, 0.72, { dx });
      p(box(1.47, 0.056, 0.03).rotateX(-0.5), C.frame, 0.73, { dx }); // a seam across the cells
      p(stand(0.04, 0.05, 0.7, 4), C.steel, 0.35, { dx, dz: 0.25 });
    }
    p(ball(0.07, 4, 2), (it.c ?? 0) ? C.amber : 0x8affc0, 0.9, { glow: true, dx: -1.6, dz: 0.3 });
  },
  crate(/** @type {DecorPutter} */ p, /** @type {DecorItem} */ it) {
    const col = CRATES[it.c % 3];
    p(box(0.9, 0.7, 0.7), col, 0.35);
    p(box(0.94, 0.08, 0.74), C.dark, 0.5);
    p(box(0.1, 0.72, 0.72), C.frame, 0.35, { dx: 0.2 });
  },
  pod(/** @type {DecorPutter} */ p) {
    p(cyl(0.45, 0.45, 1.9, 6).rotateZ(Math.PI / 2), C.white, 0.55);
    p(cyl(0.47, 0.47, 0.22, 6).rotateZ(Math.PI / 2), C.teal, 0.55, { dx: -0.45 });
    for (const s of [-1, 1]) p(box(0.12, 0.2, 0.7), C.steel, 0.1, { dx: s * 0.65 });
  },
  flag(/** @type {DecorPutter} */ p, /** @type {DecorItem} */ it) {
    p(stand(0.025, 0.035, 2.2, 5), C.steel, 1.1);
    p(box(0.7, 0.45, 0.02), it.c ? C.red : C.teal, 1.95, { dx: 0.37 });
    p(box(0.7, 0.07, 0.025), C.white, 1.85, { dx: 0.37 });
  },
  beacon(/** @type {DecorPutter} */ p) {
    p(stand(0.05, 0.08, 1.3, 4), C.steel, 0.65);
    p(stand(0.16, 0.2, 0.12, 5), C.dark, 0.06);
    
    p(ball(0.15, 4, 3), C.amber, 1.5, { glow: true });
  },
  lamp(/** @type {DecorPutter} */ p) {
    p(stand(0.04, 0.07, 2.4), C.steel, 1.2);
    p(box(0.5, 0.05, 0.05), C.steel, 2.4, { dx: 0.2 });
    p(new THREE.OctahedronGeometry(0.15, 0), C.warm, 2.32, { glow: true, dx: 0.42 });
    p(new THREE.CircleGeometry(1.1, 8).rotateX(-Math.PI / 2), C.pool, 0.03, { flat: true, dx: 0.42 }); // the lamp's soft pool on the dust
  },
  sign(/** @type {DecorPutter} */ p) {
    p(stand(0.035, 0.045, 1.5, 5), C.steel, 0.75);
    p(box(0.95, 0.5, 0.05), C.dark, 1.4);
    p(box(0.95, 0.1, 0.06), C.yellow, 1.62);
    p(box(0.55, 0.06, 0.06), C.white, 1.34, { dx: -0.1 });
    p(box(0.12, 0.2, 0.06), C.teal, 1.32, { dx: 0.34 });
  },
  wreck(/** @type {DecorPutter} */ p) {
    p(cyl(1.0, 1.15, 0.9, 8).rotateZ(0.32), C.old, 0.7);
    p(cyl(1.02, 1.02, 0.18, 8).rotateZ(0.32), C.rust, 0.75, { dx: 0.05 });
    p(box(0.7, 0.9, 0.08).rotateZ(0.32), C.dark, 0.8, { dz: 1.0 });
    p(box(0.16, 1.5, 0.16).rotateZ(1.0), C.steel, 0.25, { dx: 1.4, dz: 0.4 });
    p(box(0.16, 1.4, 0.16).rotateZ(-0.35), C.steel, 0.5, { dx: -1.2, dz: -0.5 });
    p(box(1.3, 0.05, 0.8).rotateX(0.2), C.panel, 0.15, { dx: 0.4, dz: -1.2 });
    p(cyl(0.04, 0.04, 1.0, 4).rotateZ(1.3), C.steel, 0.9, { dx: -0.2, dz: 0.2 });
  },
  garden(/** @type {DecorPutter} */ p) {
    p(cyl(1.75, 1.85, 0.3, 10), C.rim, 0.15);
    const dome = new THREE.SphereGeometry(1.7, 10, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1);
    p(dome, C.green, 0.3, { glow: true }); // a still silhouette: dark green, the glow of plants behind glass
    for (let i = 0; i < 2; i++) p(new THREE.TorusGeometry(1.7, 0.04, 3, 8, Math.PI).scale(1, 0.62, 1).rotateY((i / 2) * Math.PI), C.rim, 0.3);
    p(box(0.8, 0.9, 0.6), C.white, 0.45, { dz: 1.9 }); // the door pod
  },
  rack(/** @type {DecorPutter} */ p) {
    for (const s of [-1, 1]) p(box(0.08, 1.4, 0.08), C.steel, 0.7, { dx: s * 0.7 });
    p(box(1.5, 0.06, 0.1), C.steel, 1.35);
    p(box(1.5, 0.05, 0.1), C.steel, 0.7);
    [[-0.5, C.red], [-0.15, C.yellow], [0.2, C.teal], [0.55, C.red]].forEach((/** @type {number[]} */ [x, hex], i) => p(box(0.07, 0.55 + 0.08 * i, 0.04), hex, 1.05, { dx: x, dz: 0.07 }));
    p(box(0.5, 0.25, 0.3), C.frame, 0.12, { dx: 0.2, dz: 0.3 });
  },
  tank(/** @type {DecorPutter} */ p) {
    for (let i = 0; i < 2; i++) {
      const dx = (i - 0.5) * 0.5;
      p(stand(0.2, 0.2, 1.1, 6), i ? C.teal : C.white, 0.65, { dx });
      p(cyl(0.1, 0.2, 0.22, 6), C.yellow, 1.3, { dx }); // the valve's shoulder
    }
    p(box(1.3, 0.06, 0.5), C.steel, 0.14);
  },
  cable(/** @type {DecorPutter} */ p, /** @type {DecorItem} */ it) {
    p(flatPlane(0.11, it.len || 1.6), C.cable, 0.03, { flat: true });
    if (it.c) p(box(0.2, 0.08, 0.2), C.steel, 0.05, { flat: true });
  },
  trail(/** @type {DecorPutter} */ p, /** @type {DecorItem} */ it) {
    // a pair of paw-sized prints, one a step ahead of the other
    const s = it.c ? 1 : -1;
    p(flatPlane(0.17, 0.26), C.print, 0.035, { flat: true, dx: 0.16 * s });
    p(flatPlane(0.17, 0.26), C.print, 0.035, { flat: true, dx: -0.16 * s, dz: 0.38 });
  },
};

/** Draws a decor list (moondecor.js placeDecor) into the kit's buckets; no mesh of its own. */
export function drawDecor(/** @type {DecorKit} */ kit, /** @type {DecorMats} */ M, /** @type {DecorItem[]} */ list) {
  for (const it of list) KINDS[it.k](putter(kit, M, it), it);
}
