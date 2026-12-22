// SUNSET SAVANNA: THE DRAWING KIT. Pieces are painted one colour each (vertex colours) and merged by bucket, so the whole place is a handful of
// meshes. No canvas, no Math.random: every number is savannaplan.js's, and the shape jitter is hash01 of the piece's own position.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { paint, place, createKit, blob } from './hollowkit.js';
import * as P from './savannaplan.js';
import { strataRock, barkTube, rungOf } from './savannarock.js';

export { createKit };

export function savannaMaterials() {
  return { paint: litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 }) };
}
/** @typedef {ReturnType<typeof createKit>} Kit */
/** @typedef {ReturnType<typeof savannaMaterials>} Mats */

/** A flat-topped acacia: a leaning forked trunk and a wide, flat crown in three lumps. `s` is the size (1 is about 4 m tall). */
export function acacia(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s) {
  const lean = (hash01(x, z, 5) - 0.5) * 0.3, yaw = hash01(x, z, 6) * 6.28;
  const dx = Math.sin(lean) * 2.4 * s;
  const rung = rungOf(kit); // (high: the ridged, flared, grained trunk; low: fewer ridges; lite: the plain one)
  const trunk = rung === 'lite' ? paint(new THREE.CylinderGeometry(0.13 * s, 0.26 * s, 2.7 * s, 6, 1), P.LOOK.bark, hash01(x, z, 7)) : barkTube({ len: 2.7 * s, r0: 0.25 * s, r1: 0.125 * s, n: rung === 'low' ? 5 : 8, salt: Math.round(x * 7 + z * 3), dark: 0x4a3a2a, light: 0xa08a6c, ridge: 0.14, flare: 0.32 });
  kit.put('bark', M.paint, place(trunk.translate(0, -1.35 * s, 0), x + dx * 0.5, 1.35 * s, z, { roll: -lean }));
  for (const k of [-1, 1]) { // the fork
    kit.put('bark', M.paint, paint(place(new THREE.CylinderGeometry(0.08 * s, 0.14 * s, 1.5 * s, 5, 1), x + dx + k * 0.55 * s, 3.2 * s, z, { roll: k * 0.55 }), P.LOOK.bark, hash01(x, z, 8)));
  }
  const cx = x + dx, hue = hash01(x, z, 9) * 2 - 1;
  kit.put('leaf', M.paint, paint(blob(cx, 3.75 * s, z, 2.9 * s, 41, { detail: 1, squash: 0.2 }), P.LOOK.leaf, hue));
  kit.put('leaf', M.paint, paint(blob(cx + 0.9 * s * Math.cos(yaw), 4.05 * s, z + 0.9 * s * Math.sin(yaw), 2.0 * s, 43, { detail: 1, squash: 0.22 }), P.LOOK.leafLight, hue));
  kit.put('leaf', M.paint, paint(blob(cx - 1.5 * s * Math.cos(yaw), 3.55 * s, z - 1.2 * s * Math.sin(yaw), 1.5 * s, 47, { detail: 1, squash: 0.24 }), P.LOOK.leaf, hue + 0.5));
}

/** A rock top of the kopje: a lumpy stack reaching `y` at its middle, wider at the foot. */
export function rockTop(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ y, /** @type {number} */ salt) {
  const R = r * 1.05, rung = rungOf(kit);
  if (rung !== 'lite') {
    kit.put('rock', M.paint, strataRock({ x, z, r: R, h: y + 0.06, salt, hex: P.LOOK.rockDark, w: 13, hs: 8, ledge: 0.045, cracks: 2, lichen: 0.9, rung }));
    kit.put('rock', M.paint, strataRock({ x, z, r: r * 0.82, y0: y - 0.42, h: 0.5, salt: salt + 3, hex: P.LOOK.rock, w: 10, hs: 5, ledge: 0.03, cracks: 1, lichen: 0.9, flat: 0.6, rung }));
    return;
  }
  kit.put('rock', M.paint, paint(blob(x, y * 0.4, z, R, salt, { detail: 1, squash: (y * 0.6) / R }), P.LOOK.rockDark, 1));
  kit.put('rock', M.paint, paint(blob(x, y - 0.3, z, r * 0.8, salt + 3, { detail: 1, squash: 0.4 }), P.LOOK.rock, 0.5));
}

/** One boulder of height `h` standing on the ground. */
export function boulder(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ salt, /** @type {number} */ hex = P.LOOK.rock) {
  const rung = rungOf(kit);
  if (rung === 'lite') { kit.put('rock', M.paint, paint(blob(x, h * 0.45, z, r, salt, { detail: 1, squash: (h * 0.55) / r }), hex, hash01(x, z, salt) * 2 - 1)); return; }
  const big = h > 0.5; // (the paw-high litter is the same stone with fewer facets)
  kit.put('rock', M.paint, strataRock({ x, z, r, h, salt, hex, w: big ? (r > 2 ? 15 : 12) : 7, hs: big ? (r > 2 ? 10 : 8) : 4, ledge: big ? 0.045 : 0.02, cracks: big ? (r > 2 ? 4 : 2) : 0, lichen: big ? 1 : 0.4, rung }));
}

/** The earth round the hole: dark and wet by the water, drying to pale mud, then fading into the grass colour (vertex colours by radius, no hard edge). */
export function mudRing(/** @type {Mats} */ M, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ r0, /** @type {number} */ r1) {
  const g = new THREE.RingGeometry(r0, r1 + 2.5, 56, 5).rotateX(-Math.PI / 2);
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  const wet = new THREE.Color(P.LOOK.mudWet), dry = new THREE.Color(P.LOOK.mud), grass = new THREE.Color(P.LOOK.grass).multiplyScalar(0.87), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const d = Math.hypot(pos.getX(i), pos.getZ(i));
    const t = (d - r0) / (r1 + 2.5 - r0);
    if (t < 0.35) c.copy(wet).lerp(dry, t / 0.35 * 0.6); else c.copy(dry).lerp(grass, Math.min(1, (t - 0.35) / 0.65));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const ring = new THREE.Mesh(g, M.paint);
  ring.position.set(cx, 0.014, cz);
  ring.name = 'mud';
  ring.castShadow = false;
  ring.receiveShadow = true;
  return ring;
}

/** A tuft of tall dry grass: two thin blades leaning out of one spot. */
export function tuft(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ hex, /** @type {number} */ jit) {
  for (let i = 0; i < 2; i++) {
    const a = hash01(x, z, 60 + i) * 6.28, lean = 0.06 + hash01(x, z, 70 + i) * 0.12;
    const g = new THREE.ConeGeometry(0.055, h * (0.8 + 0.25 * hash01(x, z, 80 + i)), 3, 1, true);
    g.translate(0, h * 0.4, 0);
    kit.put('tuft', M.paint, paint(place(g, x, 0, z, { pitch: Math.cos(a) * lean, roll: Math.sin(a) * lean }), hex, jit), { noCast: true });
  }
}

/** A painted pole (red and white bands) with its top at `h`. */
export function pole(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h) {
  for (let i = 0; i < 4; i++) {
    kit.put('pole', M.paint, paint(place(new THREE.CylinderGeometry(0.09, 0.09, h / 4, 6, 1), x, (i + 0.5) * (h / 4), z), i % 2 ? 0xf4ecd8 : 0xc8493a));
  }
  kit.put('pole', M.paint, paint(place(new THREE.SphereGeometry(0.15, 6, 4), x, h + 0.05, z), 0xf0c24a));
}

/** The den of the cub: a dark, squashed mouth standing in the rock foot. */
export function den(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ z) {
  kit.put('den', M.paint, paint(place(new THREE.SphereGeometry(0.85, 8, 6), x, 0.45, z, { sy: 0.9, sz: 0.8 }), 0x1e1610));
}

/** The gazelle ribbon: a flat strip between the two poles' tops. */
export function ribbon(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x1, /** @type {number} */ x2, /** @type {number} */ z, /** @type {number} */ y) {
  const g = new THREE.PlaneGeometry(x2 - x1, 0.18);
  g.rotateX(-Math.PI / 2);
  kit.put('pole', M.paint, paint(place(g, (x1 + x2) / 2, y, z), 0xe6603c), { noCast: true });
}
