// BONEBROOK VALLEY (slice 2): THE SHAPES. The long-neck in two flat-shaded parts that share one set of instances (an InstancedMesh each, bonebrooklife.js): the body (belly, four legs, tail) and
// the neck with its head, which hangs from the shoulder (NECK_PIVOT) so the life can bow it to the grass. And Digby, the round mole in goggles: a body, a head that turns and a pair of eyes
// that blink. Soft round blobs, painted in vertex colours, no canvas, no Math.random. Both face +z at yaw 0 and stand on y = 0, in metres at size 1.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint, place } from './hollowkit.js';

export const DINO_COLORS = Object.freeze({ back: 0x8fae7a, belly: 0xb6c68e, legs: 0x7d9a6c, head: 0xa3bd88, eye: 0x2f2a24, tail: 0x7f9d6e });
/** Where the neck hangs from, in the body's own space (the shoulder). */
export const NECK_PIVOT = Object.freeze({ x: 0, y: 2.35, z: 1.25 });

/** A soft ball (a sphere of `seg` = [around, rings] facets, flat shaded by paint). */
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}, seg = [8, 5]) => paint(place(new THREE.SphereGeometry(r, seg[0], seg[1]), x, y, z, o), hex);
const merge = (/** @type {THREE.BufferGeometry[]} */ parts) => {
  const g = mergeGeometries(parts) ?? new THREE.BufferGeometry();
  for (const p of parts) p.dispose();
  return g;
};
/** A tapered rod from a to b (a neck segment, a leg). */
function taper(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ hex) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const g = new THREE.CylinderGeometry(r1, r0, d.length(), 6, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return paint(g, hex);
}

/** The long-neck's body: a rounded barrel, a paler belly, four stout legs and a long tail, standing on y = 0 (about 190 triangles). */
export function dinoBodyGeometry() {
  const C = DINO_COLORS, parts = [
    ball(1, 0, 2, -0.1, C.back, { sx: 0.88, sy: 0.82, sz: 1.95 }), // the barrel
    ball(0.8, 0, 1.78, -0.1, C.belly, { sx: 0.85, sy: 0.7, sz: 1.7 }, [7, 4]),
    ball(0.6, 0, 2.2, -1.9, C.tail, { sx: 0.8, sy: 0.8, sz: 1.4 }, [6, 4]), // the root of the tail
    taper([0, 2.15, -2.6], [0, 1.55, -5], 0.42, 0.04, C.tail), // the tail, trailing low
  ];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) parts.push(taper([sx * 0.62, 1.4, sz * 1.15 - 0.1], [sx * 0.62, 0, sz * 1.15 - 0.1], 0.48, 0.4, C.legs), ball(0.46, sx * 0.62, 0.1, sz * 1.15 - 0.05, C.legs, { sy: 0.5, sz: 1.3 }, [6, 3])); // four legs on round feet
  return merge(parts);
}

/** The neck and head, from the shoulder at the origin up and forward; bowing it about the x axis lowers the head to the grass (about 120 triangles). */
export function dinoNeckGeometry() {
  const C = DINO_COLORS, pts = [[0, 0, 0], [0, 1.0, 0.95], [0, 2.15, 1.65], [0, 3.35, 2.1], [0, 4.45, 2.6]], r = [0.72, 0.55, 0.42, 0.33, 0.26];
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  for (let i = 1; i < pts.length; i++) parts.push(taper(pts[i - 1], pts[i], r[i - 1], r[i], i % 2 ? C.back : C.belly));
  const [hx, hy, hz] = pts[pts.length - 1];
  parts.push(ball(0.3, hx, hy + 0.04, hz + 0.28, C.head, { sx: 0.85, sy: 0.8, sz: 1.35 }, [7, 4])); // the head, a soft long ball
  for (const s of [-1, 1]) parts.push(ball(0.05, hx + s * 0.2, hy + 0.14, hz + 0.3, C.eye, {}, [4, 3]));
  return merge(parts);
}

// ---- Digby ---------------------------------------------------------------------------------------------------------------------------
export const DIGBY_COLORS = Object.freeze({ fur: 0x6a5748, pale: 0xe6b5a3, brass: 0xd9a846, glass: 0xbfe3f0, strap: 0x5a3c2a, eye: 0x1c1814 });

/** Digby's round body, feet and hands (about 100 triangles). */
export function digbyBodyGeometry() {
  const C = DIGBY_COLORS, parts = [ball(0.44, 0, 0.46, 0, C.fur, { sx: 1, sy: 1.08, sz: 0.95 }), ball(0.3, 0, 0.36, 0.18, 0xf0dcc6, { sy: 1.1, sz: 0.7 }, [6, 4])]; // the round body and a pale front
  for (const s of [-1, 1]) parts.push(ball(0.13, s * 0.2, 0.06, 0.18, C.pale, { sy: 0.55, sz: 1.4 }, [5, 3]), ball(0.11, s * 0.4, 0.5, 0.26, C.pale, {}, [5, 3])); // two feet, two hands
  return merge(parts);
}
/** Digby's head, with the origin at his neck: fur, a pink nose, the goggles pushed up on his forehead (about 110 triangles). */
export function digbyHeadGeometry() {
  const C = DIGBY_COLORS, parts = [
    ball(0.31, 0, 0.18, 0, C.fur, { sy: 0.92 }),
    ball(0.12, 0, 0.12, 0.33, C.pale, { sx: 0.9, sz: 1.4 }, [6, 4]), // the long pink snout
    ball(0.045, 0, 0.14, 0.46, 0x3a2a26, {}, [5, 3]), // the nose
    paint(place(new THREE.TorusGeometry(0.31, 0.03, 4, 12), 0, 0.3, 0, { pitch: Math.PI / 2 }), C.strap), // the goggle strap round his head
  ];
  for (const s of [-1, 1]) parts.push(
    paint(place(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 6), s * 0.12, 0.43, 0.2, { pitch: Math.PI / 2 - 0.5 }), C.brass), // the rim
    paint(place(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 6), s * 0.12, 0.435, 0.22, { pitch: Math.PI / 2 - 0.5 }), C.glass), // the glass
  );
  return merge(parts);
}
/** Digby's two small eyes, one geometry so they blink together (scaled flat in y). */
export function digbyEyesGeometry() {
  return merge([-1, 1].map((s) => ball(0.04, s * 0.13, 0, 0, DIGBY_COLORS.eye, {}, [4, 3])));
}
