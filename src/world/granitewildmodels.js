// Granite Valley beauty pass (wild animals): the three small animals that really live where a granite valley's meadow meets its river, drawn as one merged, vertex-coloured geometry each (facing +z, feet on y = 0):
//   the golden-mantled ground squirrel (a copper head and shoulders, a cream stripe between two black ones down each flank, a pale eye-ring; the Sierra's meadow squirrel, often mistaken for a chipmunk),
//   the mountain yellow-legged frog (olive with dark blotches, gold eyes, a yellow belly and yellow under the legs; it sits on the bank of cold, shallow mountain water),
//   the western fence lizard (grey-brown with dark chevrons and the bright blue flank patches; it sunbathes on warm, stony ground and does push-ups).
// Our own drawings of real animals; no name, mark or word. Sizes are a little larger than life so a child can see them from the path. No random number, no clock.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as K from './hollowkit.js';

/** @typedef {{ sx?: number, sy?: number, sz?: number, yaw?: number, pitch?: number, roll?: number }} Opt */
const ell = (/** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {Opt} */ o = {}, w = 6, h = 4) =>
  K.paint(K.place(new THREE.SphereGeometry(1, w, h), x, y, z, { sx: rx, sy: ry, sz: rz, ...o }), hex);
const both = (/** @type {(s: number) => THREE.BufferGeometry} */ f) => [f(-1), f(1)];

/** A smooth tapered tube through `pts` ([x, y, z]) with a radius at each (`r`, and `flat` squashes it across `ref`'s side), closed at the tip: a tail in one piece instead of a string of beads. */
function tube(/** @type {number[][]} */ pts, /** @type {number[]} */ r, /** @type {number[]} */ ref, /** @type {number} */ sides, /** @type {number} */ hex, flat = 1) {
  const V = THREE.Vector3, ringsN = pts.length;
  /** @type {THREE.Vector3[][]} */ const rings = [];
  pts.forEach((p, i) => {
    const t = new V(...(pts[Math.min(ringsN - 1, i + 1)])).sub(new V(...(pts[Math.max(0, i - 1)]))).normalize();
    const a = new V().crossVectors(t, new V(...ref)).normalize(), b = new V().crossVectors(t, a).normalize();
    rings.push(Array.from({ length: sides }, (_, k) => { const an = (k / sides) * Math.PI * 2; return new V(...p).addScaledVector(a, Math.cos(an) * r[i]).addScaledVector(b, Math.sin(an) * r[i] * flat); }));
  });
  /** @type {number[]} */ const pos = [];
  const tri = (/** @type {THREE.Vector3} */ a, /** @type {THREE.Vector3} */ b, /** @type {THREE.Vector3} */ c) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let i = 0; i + 1 < ringsN; i++) for (let k = 0; k < sides; k++) { const k2 = (k + 1) % sides; tri(rings[i][k], rings[i][k2], rings[i + 1][k]); tri(rings[i][k2], rings[i + 1][k2], rings[i + 1][k]); }
  const tip = new V(...pts[ringsN - 1]);
  for (let k = 0; k < sides; k++) tri(rings[ringsN - 1][k], rings[ringsN - 1][(k + 1) % sides], tip.clone().addScaledVector(new V(...pts[ringsN - 1]).sub(new V(...pts[ringsN - 2])).normalize(), r[ringsN - 1]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return K.paint(g, hex);
}

const COPPER = 0xc87a36, COPPER_D = 0x9c5a28, BACK = 0x8c7656, TAILC = 0x7a6548, CREAM = 0xe9dcbc, INK = 0x1c1510, BUFF = 0xcdb083;
const BODY = { rx: 0.1, ry: 0.15, rz: 0.11, y: 0.19, z: -0.03, pitch: 0.2 };
/** One stripe down a flank, hugging the body's curve (three flat quads between four points on the surface), `z` along the body and `w` wide; `s` is the side. */
function flankStripe(/** @type {number} */ s, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ hex) {
  const surf = (/** @type {number} */ dy, /** @type {number} */ dz) => BODY.rx * Math.sqrt(Math.max(0.02, 1 - (dy / BODY.ry) ** 2 - (dz / BODY.rz) ** 2)) * 1.03 * s;
  const rows = [-0.115, -0.04, 0.04, 0.115].map((dy) => [[surf(dy, z - w / 2), dy, z - w / 2], [surf(dy, z + w / 2), dy, z + w / 2]]);
  /** @type {number[]} */ const pos = [];
  for (let k = 0; k < 3; k++) {
    const [a0, a1] = rows[k], [b0, b1] = rows[k + 1];
    const quad = s > 0 ? [a0, b0, a1, a1, b0, b1] : [a0, a1, b0, b0, a1, b1];
    quad.forEach((p) => pos.push(...p));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return K.paint(K.place(g, 0, BODY.y, BODY.z, { pitch: BODY.pitch }), hex);
}

/** The golden-mantled ground squirrel, sitting up: about 0.45 m tall, a hand-sized head, a bushy tail curled up behind. */
export function squirrelGeometry() {
  const g = [
    ell(BODY.rx, BODY.ry, BODY.rz, 0, BODY.y, BODY.z, BACK, { pitch: BODY.pitch }), // the body, sitting up
    ell(0.07, 0.1, 0.05, 0, 0.17, 0.06, CREAM, { pitch: 0.2 }, 5, 3), // the pale belly
    ell(0.092, 0.075, 0.09, 0, 0.33, 0.05, COPPER), // the copper mantle: shoulders
    ell(0.08, 0.07, 0.085, 0, 0.385, 0.1, COPPER, {}, 6, 5), // the head
    ell(0.034, 0.03, 0.04, 0, 0.365, 0.175, BUFF, {}, 5, 3), // the muzzle
    ell(0.013, 0.011, 0.01, 0, 0.376, 0.213, INK, {}, 4, 2), // the nose
    ...both((s) => ell(0.017, 0.022, 0.012, s * 0.054, 0.41, 0.14, INK, {}, 4, 2)), // the eyes
    ...both((s) => ell(0.026, 0.028, 0.008, s * 0.052, 0.41, 0.133, CREAM, {}, 4, 2)), // each in a pale ring
    ...both((s) => ell(0.028, 0.032, 0.01, s * 0.054, 0.457, 0.07, COPPER_D, { roll: s * 0.3 }, 4, 2)), // the small round ears
    ...both((s) => ell(0.04, 0.055, 0.075, s * 0.085, 0.075, -0.04, BACK, {}, 5, 3)), // the haunches
    ...both((s) => ell(0.024, 0.012, 0.06, s * 0.075, 0.012, 0.045, BUFF, {}, 4, 2)), // the hind feet
    ...both((s) => ell(0.022, 0.07, 0.025, s * 0.054, 0.235, 0.14, COPPER, { pitch: 0.35 }, 4, 3)), // the arms, held to the chest
    ...both((s) => ell(0.022, 0.014, 0.03, s * 0.042, 0.17, 0.185, BUFF, {}, 4, 2)), // the little hands
    ...both((s) => mergeGeometries([flankStripe(s, -0.075, 0.024, INK), flankStripe(s, -0.04, 0.03, CREAM), flankStripe(s, -0.002, 0.024, INK)])), // black, cream, black down each flank
    tube([[0, 0.07, -0.1], [0, 0.09, -0.17], [0, 0.14, -0.23], [0, 0.21, -0.27], [0, 0.29, -0.28]], [0.03, 0.052, 0.062, 0.066, 0.064], [1, 0, 0], 6, TAILC), // the bushy tail, curled up behind
    tube([[0, 0.29, -0.28], [0, 0.37, -0.25], [0, 0.44, -0.2]], [0.067, 0.054, 0.016], [1, 0, 0], 6, BUFF), // with a pale tip
  ];
  return mergeGeometries(g);
}

const OLIVE = 0x8c8b3a, OLIVE_D = 0x48441f, YELLOW = 0xe6cc3e, GOLD = 0xe8b030, PALE = 0xece08e;
/** The mountain yellow-legged frog, sitting up at the water's edge: about 0.3 m long, wide in the body, a blunt snout, gold eyes standing up on its head, yellow underneath. */
export function frogGeometry() {
  const g = [
    ell(0.105, 0.08, 0.12, 0, 0.085, -0.02, OLIVE, { pitch: -0.2 }, 7, 5), // the body, front end lifted
    ell(0.07, 0.04, 0.07, 0, 0.055, 0.12, PALE, {}, 5, 3), // the pale throat
    ell(0.085, 0.05, 0.075, 0, 0.125, 0.105, OLIVE, { pitch: -0.15 }, 6, 4), // the broad head
    ell(0.05, 0.035, 0.05, 0, 0.115, 0.175, OLIVE, {}, 5, 3), // the blunt snout
    ...both((s) => ell(0.032, 0.032, 0.032, s * 0.058, 0.175, 0.12, GOLD, {}, 5, 4)), // the gold eyes, standing up on the head
    ...both((s) => ell(0.007, 0.022, 0.014, s * 0.088, 0.175, 0.125, INK, {}, 4, 3)), // each with a dark pupil
    ...both((s) => ell(0.044, 0.05, 0.09, s * 0.108, 0.06, -0.04, OLIVE, { yaw: s * 0.3 }, 5, 3)), // the folded thighs
    ...both((s) => ell(0.026, 0.024, 0.1, s * 0.145, 0.032, 0.04, YELLOW, { yaw: s * -0.3 }, 4, 3)), // the shins, yellow
    ...both((s) => ell(0.024, 0.01, 0.08, s * 0.13, 0.012, 0.13, OLIVE_D, { yaw: s * 0.3 }, 4, 2)), // the long webbed feet
    ...both((s) => ell(0.02, 0.07, 0.022, s * 0.07, 0.065, 0.14, PALE, { pitch: 0.15 }, 4, 3)), // the front legs, straight
    ...both((s) => ell(0.028, 0.01, 0.036, s * 0.074, 0.01, 0.17, OLIVE_D, { yaw: s * 0.3 }, 4, 2)), // the hands
    ...[[-0.05, 0.158, -0.06, 0.034], [0.05, 0.16, -0.02, 0.036], [-0.02, 0.172, 0.035, 0.024]].map(([x, y, z, r]) => ell(r, r * 0.3, r, x, y, z, 0x5f5b26, {}, 5, 2)), // the dark blotches on the back
  ];
  return mergeGeometries(g);
}

const SCALE = 0x9a8766, SCALE_D = 0x4b3f31, SCALE_L = 0xb09e7c, BLUE = 0x2f7fe0;
/** The western fence lizard, flat on warm ground with its head up: about 0.55 m with the tail, dark chevrons across the back, a blue patch on each side. */
export function lizardGeometry() {
  const g = [
    ell(0.07, 0.042, 0.14, 0, 0.048, 0, SCALE, {}, 7, 4), // the body
    ell(0.047, 0.034, 0.065, 0, 0.06, 0.155, SCALE_L, { pitch: -0.12 }, 6, 4), // the head, a little raised
    ell(0.024, 0.02, 0.04, 0, 0.056, 0.205, SCALE_L, {}, 5, 3), // the snout
    ...both((s) => ell(0.01, 0.01, 0.008, s * 0.032, 0.074, 0.172, INK, {}, 4, 2)), // the eyes
    ...both((s) => ell(0.016, 0.03, 0.07, s * 0.057, 0.042, 0.005, BLUE, {}, 4, 3)), // the blue patch on each flank
    ...[-0.06, -0.005, 0.05].map((z) => ell(0.048, 0.008, 0.015, 0, 0.082, z, SCALE_D, {}, 4, 2)), // the dark chevrons across the back
    tube([[0, 0.038, -0.12], [0, 0.036, -0.2], [0.012, 0.032, -0.28], [0.038, 0.028, -0.35]], [0.05, 0.042, 0.034, 0.027], [0, 1, 0], 5, SCALE, 0.8), // the tail, tapering and curving to one side
    tube([[0.038, 0.028, -0.35], [0.075, 0.025, -0.41], [0.118, 0.022, -0.46], [0.165, 0.02, -0.49]], [0.028, 0.02, 0.013, 0.005], [0, 1, 0], 5, 0x66563f, 0.8), // darker towards the tip
    ...both((s) => ell(0.05, 0.012, 0.018, s * 0.09, 0.036, 0.075, SCALE, { yaw: s * -0.5 }, 4, 2)), // the front legs, out to the side
    ...both((s) => ell(0.05, 0.012, 0.018, s * 0.095, 0.036, -0.075, SCALE, { yaw: s * 0.6 }, 4, 2)), // the hind legs
    ...both((s) => ell(0.024, 0.008, 0.024, s * 0.13, 0.01, 0.105, SCALE_D, {}, 4, 2)), // the front toes
    ...both((s) => ell(0.024, 0.008, 0.024, s * 0.14, 0.01, -0.095, SCALE_D, {}, 4, 2)), // the hind toes
  ];
  return mergeGeometries(g);
}

/** Triangles in a geometry. */
export const triCount = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
