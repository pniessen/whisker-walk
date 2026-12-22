// =============================================================================
// BAMBOO MIST (beauty pass: wild animals). THE BODIES of the grove's wild animals, drawn as plain merged geometry in vertex colour (no texture, no random number, no clock): a grey heron (folded wings in feather tiers,
// an S-shaped neck with a dark front streak, a black crest, a yellow dagger bill, jointed legs and toes that grip the post), a green frog (eyes, pale throat, dark back spots, folded hind legs with webbed feet) and a
// pond turtle (a domed shell of scutes with a pale rim, a striped head, four paddle legs and a tail). All real animals of a bamboo grove with a slow stream and a lily pond (East Asia: grey heron, tree and pond frogs, pond turtles).
// Every body faces +z at yaw 0 and stands on y = 0. Nothing here moves: bamboomistlife.js poses the pieces, bamboomistturtle.js says where the turtles are and what they do.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as K from './hollowkit.js';

/** @typedef {[number, number, number]} V3 */
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
/** An ellipsoid of radius `r` at (x, y, z), `w` x `h` segments, scaled by `o` (sx, sy, sz, pitch, yaw, roll). */
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}, w = 7, h = 5) => K.paint(K.place(new THREE.SphereGeometry(r, w, h), x, y, z, o), hex, 0);
/** A tapered limb from `a` (radius r0) to `b` (radius r1), `seg` sides: a leg, a neck piece, a toe, a bill or a feather. */
function limb(/** @type {V3} */ a, /** @type {V3} */ b, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ hex, seg = 5) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, seg, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return K.paint(g, hex, 0);
}
const mirror = (/** @type {(s: number) => THREE.BufferGeometry[]} */ f) => [...f(-1), ...f(1)];

/** The heron's body (grey, standing, facing +z, feet on y = 0): breast and belly, folded wings in three tiers with dark flight feathers, hanging breast plumes, a tail, jointed legs and gripping toes. The neck and head are their own pivot. */
export function heronBody() {
  const grey = 0x95a2aa, wing = 0x7b8992, tier = 0x66747d, flight = 0x39434b, leg = 0x8a8456;
  return merged([
    ball(0.2, 0, 0.78, 0, grey, { sy: 1.1, sz: 1.5 }, 8, 6), ball(0.14, 0, 0.66, 0.07, 0xc9d1d5, { sz: 1.3 }), ball(0.11, 0, 0.9, 0.14, 0xaab5bb), // body, pale belly, the neck's root
    ball(0.12, 0, 0.86, -0.28, 0x6f7b84, { sz: 1.6 }), ball(0.08, 0, 0.72, -0.5, 0x5f6b73, { sx: 0.7, sy: 0.4, sz: 2.4 }), // the back and the tail
    ...mirror((s) => [
      ball(0.16, s * 0.165, 0.84, -0.04, wing, { sx: 0.3, sy: 1.0, sz: 1.75 }, 7, 5), ball(0.13, s * 0.18, 0.74, -0.14, tier, { sx: 0.26, sy: 0.85, sz: 1.9 }, 7, 5), // the folded wing: cover, then a lower tier
      limb([s * 0.18, 0.78, -0.16], [s * 0.14, 0.6, -0.56], 0.045, 0.006, flight), limb([s * 0.16, 0.8, -0.1], [s * 0.1, 0.66, -0.52], 0.04, 0.006, 0x4a5760), // the long dark flight feathers crossing over the tail
      limb([s * 0.07, 0.62, 0.02], [s * 0.07, 0.42, 0.0], 0.05, 0.026, 0xaab4ba, 5), // the feathered thigh
      limb([s * 0.07, 0.42, 0.0], [s * 0.07, 0.03, 0.02], 0.02, 0.013, leg, 5), ball(0.026, s * 0.07, 0.41, 0.0, leg, {}, 5, 4), // the shin, and the knee
      limb([s * 0.07, 0.025, 0.02], [s * 0.07, 0.012, 0.14], 0.014, 0.004, leg, 3), limb([s * 0.07, 0.025, 0.02], [s * 0.115, 0.012, 0.11], 0.012, 0.004, leg, 3), limb([s * 0.07, 0.025, 0.02], [s * 0.025, 0.012, 0.11], 0.012, 0.004, leg, 3), limb([s * 0.07, 0.025, 0.02], [s * 0.07, 0.015, -0.07], 0.01, 0.004, leg, 3), // the toes
    ]),
    limb([-0.035, 0.88, 0.24], [-0.04, 0.68, 0.245], 0.026, 0.004, 0xe2e8ea, 4), limb([0.035, 0.88, 0.24], [0.04, 0.68, 0.245], 0.026, 0.004, 0xe2e8ea, 4), // the breast plumes
  ]);
}

/** The heron's neck and head (the pivot is the neck's root): an S of pale neck pieces with a dark streak down the front, a white face with a black brow and a trailing crest, yellow eyes and a yellow dagger bill. */
export function heronHead() {
  /** @type {V3[]} */ const p = [[0, 0, 0], [0, 0.13, 0.08], [0, 0.27, 0.03], [0, 0.4, 0.1], [0, 0.51, 0.16]];
  const r = [0.062, 0.045, 0.037, 0.033, 0.03];
  const parts = [];
  for (let i = 0; i < p.length - 1; i++) { parts.push(limb(p[i], p[i + 1], r[i], r[i + 1], 0xdfe5e8, 6)); if (i) parts.push(ball(r[i] * 1.02, p[i][0], p[i][1], p[i][2], 0xdfe5e8, {}, 6, 4)); }
  for (let i = 1; i < 4; i++) parts.push(ball(0.016, 0, p[i][1] + 0.01, p[i][2] + r[i] * 0.85, 0x4b535a, { sx: 0.5, sy: 2.3, sz: 0.6 }, 4, 3)); // the dark streaks down the front of the neck
  parts.push(
    ball(0.052, 0, 0.565, 0.18, 0xf2f5f6, { sx: 0.95, sy: 0.85, sz: 1.55 }, 7, 5), // the head
    ball(0.03, 0, 0.6, 0.16, 0x23292e, { sx: 0.7, sy: 0.4, sz: 2.2 }, 5, 3), // the black crown
    ...mirror((s) => [
      ball(0.02, s * 0.036, 0.585, 0.17, 0x23292e, { sx: 0.5, sy: 0.5, sz: 2.2 }, 4, 3), // the black brow
      ball(0.015, s * 0.04, 0.578, 0.2, 0xf1d33a, {}, 5, 4), ball(0.007, s * 0.047, 0.578, 0.207, 0x14100c, {}, 4, 3), // the yellow eye and its pupil
      limb([s * 0.012, 0.6, 0.13], [s * 0.02, 0.555, -0.14], 0.012, 0.002, 0x1c2227, 3), // a crest plume trailing back
    ]),
    limb([0, 0.572, 0.225], [0, 0.554, 0.47], 0.029, 0.004, 0xe0b640, 5), limb([0, 0.56, 0.225], [0, 0.545, 0.43], 0.022, 0.004, 0xc99a30, 4), // the dagger bill, upper and lower
  );
  return merged(parts);
}

/** A frog sitting (facing +z, about 0.2 m long): a green back with a pale stripe and dark spots, a pale throat, a head with gold eyes, folded hind legs with webbed feet and two short front legs. */
export function frogBody() {
  const back = 0x6a9a44, dark = 0x3f6130, leg = 0x5d8a3c;
  return merged([
    ball(0.085, 0, 0.075, -0.01, back, { sy: 0.78, sz: 1.3 }, 8, 5), ball(0.07, 0, 0.045, 0.035, 0xdfe3a8, { sy: 0.5, sz: 1.3 }, 7, 4), ball(0.062, 0, 0.1, 0.085, 0x75a64c, { sx: 1.15, sy: 0.8 }, 7, 5),
    ball(0.03, 0, 0.145, -0.02, 0xb9d27a, { sx: 0.35, sy: 0.2, sz: 3.2 }, 5, 3),
    ...[[0.055, 0.115, -0.03], [0.06, 0.095, -0.075], [0.045, 0.135, 0.02]].flatMap(([x, y, z]) => [ball(0.018, x, y, z, dark, { sy: 0.4, sz: 1.3 }, 4, 3), ball(0.018, -x, y, z, dark, { sy: 0.4, sz: 1.3 }, 4, 3)]),
    ...mirror((s) => [
      ball(0.03, s * 0.042, 0.15, 0.09, 0xe8c04a, {}, 6, 4), ball(0.013, s * 0.05, 0.156, 0.108, 0x14100c, { sx: 0.5 }, 4, 3), // the gold eye and its slit
      ball(0.05, s * 0.085, 0.06, -0.06, leg, { sx: 0.55, sz: 1.8 }, 6, 4), limb([s * 0.1, 0.05, 0.02], [s * 0.09, 0.02, -0.13], 0.02, 0.012, leg, 4), // the folded thigh and shin
      limb([s * 0.09, 0.012, -0.12], [s * 0.13, 0.01, 0.02], 0.013, 0.01, leg, 3), limb([s * 0.13, 0.01, 0.02], [s * 0.11, 0.008, 0.075], 0.008, 0.003, leg, 3), limb([s * 0.13, 0.01, 0.02], [s * 0.15, 0.008, 0.075], 0.008, 0.003, leg, 3), // the webbed foot and toes
      limb([s * 0.045, 0.07, 0.085], [s * 0.05, 0.008, 0.105], 0.016, 0.012, leg, 4), // the front leg
    ]),
  ]);
}

/** The shell: a dome of scutes (a ring of large plates on top, a pale marginal rim), flat-shaded so each plate catches the light. */
function shell() {
  const g = new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed();
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
  for (let t = 0; t < pos.count; t += 3) {
    const cx = (pos.getX(t) + pos.getX(t + 1) + pos.getX(t + 2)) / 3, cy = (pos.getY(t) + pos.getY(t + 1) + pos.getY(t + 2)) / 3, cz = (pos.getZ(t) + pos.getZ(t + 1) + pos.getZ(t + 2)) / 3;
    const ring = Math.min(4, Math.floor((Math.acos(Math.min(1, cy / Math.hypot(cx, cy, cz))) / (Math.PI / 2)) * 5)), seg = Math.floor(((Math.atan2(cz, cx) / (Math.PI * 2) + 1) % 1) * 10);
    c.setHex(ring >= 4 ? 0xa39a5a : 0x57643a).offsetHSL(0, 0, ((ring + seg) % 2 ? 0.045 : -0.02) + (ring === 0 ? -0.03 : 0));
    for (let v = 0; v < 3; v++) col.set([c.r, c.g, c.b], (t + v) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.scale(0.2, 0.2 * 0.62, 0.2 * 1.3);
  g.computeVertexNormals();
  return g;
}
/** A pond turtle (facing +z, about 0.5 m long, base on y = 0): the scute shell, a striped head on a short neck, four paddle legs and a tail. */
export function turtleBody() {
  const skin = 0x6d7448;
  const parts = [shell(), ball(0.045, 0, 0.065, 0.27, 0x7b8050, { sy: 0.8, sz: 1.2 }, 6, 4), ball(0.046, 0, 0.075, 0.315, skin, { sz: 1.35 }, 7, 5), limb([0, 0.03, -0.24], [0, 0.02, -0.37], 0.03, 0.004, skin, 4)];
  for (const s of [-1, 1]) {
    parts.push(
      ball(0.03, s * 0.036, 0.085, 0.322, 0xe0cc58, { sx: 0.3, sy: 0.4, sz: 2.4 }, 4, 3), ball(0.011, s * 0.038, 0.095, 0.345, 0x14100c, {}, 4, 3), // the pale stripe and the dark eye
      ball(0.055, s * 0.17, 0.028, 0.14, skin, { sx: 0.8, sy: 0.4, sz: 1.5 }, 6, 4), ball(0.055, s * 0.15, 0.028, -0.13, skin, { sx: 0.8, sy: 0.4, sz: 1.4 }, 6, 4), // the front and hind paddles
    );
  }
  return merged(parts);
}
