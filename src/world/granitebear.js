// Granite Valley: Bramwell the bear, drawn. A big, shaggy, grumpy-but-soft brown bear, our own: heavy shoulders with a hump, a long broad tan muzzle, small round ears set wide, a big low belly and thick legs, under a coat of flat
// overlapping locks (granitefur.js) that lie along his body like roof tiles, in shades of his own brown: darker down the back and on the paws, lighter on the belly and cheeks. A heavy brow over half-lidded amber eyes is the
// character (it lifts for the laugh and drops for the sigh). Facing +z, seat and feet on y = 0 at the origin. No random number, no clock. Our own looks only: nothing here copies any show's or game's bear.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { ell, mesh } from './granitecritters.js';
import { furMaterial, grade, plain, tufts } from './granitefur.js';

const FUR_LIGHT = 0x9a6a40, SADDLE = 0x5a361f, LEG = 0x40261a, TAN = 0xcfa874, TAN_DARK = 0xa47a4e, PAD = 0x6a4430, BROW = 0x3a2113, LID = 0x5d3822, INK = 0x1c110b, CREAM = 0xf0e2c4, AMBER = 0xd99a2b;
const BACK = 0x8a5630, BELLY = 0xc79a66, ARM = 0x5e3a22, ARM_LOW = 0x7a4c2c, SHIN = 0x4a2b1a, TUFT = [0x9a6438, 0x8a5630, 0xa87240], TUFT_DARK = 0x6e4426;
/** A smooth, round body piece: a full ellipsoid with plenty of facets, graded dark on top to light below (granitefur.js). */
const fur = (/** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ top, /** @type {number} */ low, /** @type {import('./granitecritters.js').Opt} */ o = {}, seg = 10) => grade(ell(rx, ry, rz, x, y, z, top, o, seg), top, low);

/** Bramwell: root (body, legs, arms, locks), `head` (a pivot: head, ears, muzzle, nose, mouth), `eyes` (scaled shut to sleep or laugh), `brow` (the brows and lids: lifted for the laugh, dropped for the sigh) and `hat`
 *  (the old pose name: now the paw that is drawn over his eyes for the gag, hidden otherwise). About 1.8 m to the crown, a big pear of a bear sitting. */
export function drawBramwell() {
  const root = new THREE.Group();
  root.name = 'granite:bramwell';
  const body = mesh('granite:bear-body', [
    fur(0.7, 0.46, 0.58, 0, 0.46, -0.05, BACK, BELLY, {}, 8), // the pear's wide seat
    fur(0.56, 0.5, 0.46, 0, 0.72, 0.12, BACK, BELLY, {}, 8), // the big low belly
    fur(0.54, 0.5, 0.44, 0, 1.0, 0.0, BACK, BELLY, {}, 8), // the chest
    fur(0.46, 0.34, 0.42, 0, 1.27, -0.2, 0x6e4426, BACK, {}, 7), // the shoulder hump, darker
    fur(0.42, 0.26, 0.34, 0, 1.2, 0.12, BACK, BELLY, {}, 7), // neck and chest, closing the gap under the chin
    fur(0.3, 0.26, 0.5, -0.4, 0.26, 0.42, ARM, SHIN, {}, 7), fur(0.3, 0.26, 0.5, 0.4, 0.26, 0.42, ARM, SHIN, {}, 7), // thick legs, stuck out in front, darker
    plain(ell(0.18, 0.2, 0.05, -0.4, 0.27, 0.87, TAN_DARK, {}, 6)), plain(ell(0.18, 0.2, 0.05, 0.4, 0.27, 0.87, TAN_DARK, {}, 6)), // the soles of his feet
    fur(0.25, 0.4, 0.24, -0.66, 0.98, 0.0, ARM_LOW, ARM, { roll: 0.2 }, 7), fur(0.25, 0.4, 0.24, 0.66, 0.98, 0.0, ARM_LOW, ARM, { roll: -0.2 }, 7), // the upper arms
    fur(0.22, 0.32, 0.22, -0.7, 0.6, 0.15, ARM, SHIN, { pitch: -0.3 }, 7), fur(0.22, 0.32, 0.22, 0.7, 0.6, 0.15, ARM, SHIN, { pitch: -0.3 }, 7), // thick forearms
    fur(0.23, 0.14, 0.24, -0.7, 0.15, 0.36, SHIN, LEG, {}, 8), fur(0.23, 0.14, 0.24, 0.7, 0.15, 0.36, SHIN, LEG, {}, 8), // big soft paws on the ground
    ...[-1, 1].flatMap((s) => [-0.075, 0, 0.075].map((dx) => plain(ell(0.045, 0.03, 0.035, s * 0.7 + dx * 1.6, 0.14, 0.58 - Math.abs(dx) * 0.5, PAD, {}, 3)))), // short rounded toe pads
    ...[-1, 1].flatMap((s) => [[-0.1, 1.2], [0, 1.3], [0.1, 1.2]].map(([dx, hy]) => plain(ell(0.04, 0.045, 0.02, s * 0.4 + dx * 1.2, 0.27 + hy * 0.1, 0.915, PAD, {}, 3)))), // toe pads on the soles
    fur(0.14, 0.12, 0.13, 0, 0.3, -0.64, SADDLE, LEG, {}, 6), // a stubby tail
    // a few soft tufts that break the outline: the back of the neck hump, the seat, the elbows, the belly's lower edge
    tufts([0, 1.27, -0.2], [0.46, 0.34, 0.42], [[2.5, 0.95], [3.14, 1.1], [3.8, 0.95], [3.14, 0.7], [2.7, 0.55], [3.6, 0.55]].map(([az, el]) => ({ az, el, len: 0.2, flow: [0, 0.1, -1], hex: TUFT_DARK }))),
    tufts([0, 0.46, -0.05], [0.7, 0.46, 0.58], [[2.3, 0.45], [2.75, 0.3], [3.14, 0.4], [3.55, 0.3], [4.0, 0.45], [2.0, 0.1], [4.3, 0.1]].map(([az, el]) => ({ az, el, len: 0.2, flow: [0, -0.5, -0.8], hex: TUFT[0] }))),
    ...[-1, 1].map((s) => tufts([s * 0.66, 0.98, 0], [0.25, 0.4, 0.24], [[s * 2.3, -0.5], [s * 2.8, -0.2], [s * 1.7, -0.7], [s * 2.0, -0.9]].map(([az, el]) => ({ az, el, len: 0.2, flow: [s * 0.3, -0.5, -0.8], hex: TUFT[1] })))), // the elbows
    tufts([0, 0.72, 0.12], [0.56, 0.5, 0.46], [[-1.0, -0.35], [-0.5, -0.5], [0.5, -0.5], [1.0, -0.35]].map(([az, el]) => ({ az, el, len: 0.2, flow: [Math.sin(az), -0.6, 0.3], hex: BELLY }))), // the belly's edge, lighter
  ], true);
  const head = new THREE.Group();
  head.position.set(0, 1.08, 0.14);
  head.scale.setScalar(1.12); // a big head, set low between the shoulders
  head.add(mesh('granite:bear-head', [
    fur(0.4, 0.34, 0.36, 0, 0.3, 0, BACK, 0x9a6a40, {}, 11), // the big skull
    fur(0.19, 0.14, 0.2, -0.27, 0.1, 0.1, 0x9a6a40, 0xa77648, {}, 6), fur(0.19, 0.14, 0.2, 0.27, 0.1, 0.1, 0x9a6a40, 0xa77648, {}, 6), // jowls
    fur(0.12, 0.08, 0.1, -0.2, 0.2, 0.3, FUR_LIGHT, 0xa77648, {}, 6), fur(0.12, 0.08, 0.1, 0.2, 0.2, 0.3, FUR_LIGHT, 0xa77648, {}, 6), // soft cheeks under the eyes
    fur(0.21, 0.15, 0.3, 0, 0.14, 0.36, 0xd2ae7c, 0xe0c394, {}, 8), // the long, broad muzzle, lighter
    fur(0.12, 0.08, 0.12, 0, 0.0, 0.4, TAN, 0xe0c394, {}, 6), // a soft chin
    plain(ell(0.105, 0.07, 0.07, 0, 0.225, 0.64, 0x3d2b25, {}, 6)), // the big nose
    plain(ell(0.024, 0.03, 0.02, -0.045, 0.225, 0.7, INK, {}, 4)), plain(ell(0.024, 0.03, 0.02, 0.045, 0.225, 0.7, INK, {}, 4)), // its nostrils
    fur(0.115, 0.115, 0.05, -0.34, 0.58, -0.04, 0x6e4426, BACK, {}, 7), fur(0.115, 0.115, 0.05, 0.34, 0.58, -0.04, 0x6e4426, BACK, {}, 7), // small round ears, set wide
    plain(ell(0.065, 0.065, 0.03, -0.34, 0.58, -0.005, 0xb9775a, {}, 6)), plain(ell(0.065, 0.065, 0.03, 0.34, 0.58, -0.005, 0xb9775a, {}, 6)),
    tufts([0, 0.3, 0], [0.4, 0.34, 0.36], [[-0.35, 1.3], [0, 1.4], [0.35, 1.3], [-0.2, 1.1]].map(([az, el]) => ({ az, el, len: 0.13, flow: [az * 0.5, 0.3, -0.6], hex: 0x7a4a2a }))), // the top of the head
    ...[-1, 1].map((s) => tufts([s * 0.27, 0.1, 0.1], [0.19, 0.14, 0.2], [[s * 1.7, -0.1], [s * 2.1, -0.3], [s * 1.3, -0.5]].map(([az, el]) => ({ az, el, len: 0.15, flow: [s * 0.5, -0.6, -0.1], hex: 0xa77648 })))), // cheek ruffs: tips free at the sides
  ]));
  const eyes = mesh('granite:bear-eyes', [ // drawn round their own centre (y 0.31), so scaling y shuts them in place: a line, not a vanishing
    ell(0.056, 0.06, 0.03, -0.16, 0, 0.335, AMBER, {}, 5), ell(0.056, 0.06, 0.03, 0.16, 0, 0.335, AMBER, {}, 5),
    ell(0.021, 0.03, 0.015, -0.16, -0.012, 0.355, INK, {}, 4), ell(0.021, 0.03, 0.015, 0.16, -0.012, 0.355, INK, {}, 4), // the pupils
    ell(0.011, 0.011, 0.008, -0.148, 0.012, 0.366, CREAM, {}, 4), ell(0.011, 0.011, 0.008, 0.172, 0.012, 0.366, CREAM, {}, 4), // a glint: soft-hearted
  ]);
  eyes.castShadow = false;
  eyes.position.y = 0.31;
  head.add(eyes);
  const mouth = mesh('granite:bear-mouth', [K.paint(K.place(new THREE.TorusGeometry(0.06, 0.014, 3, 6, Math.PI), 0, -0.03, 0, {}), INK)]); // a small downturned mouth: grumpy, not cross (turned over for the laugh)
  mouth.castShadow = false;
  mouth.position.set(0, MOUTH_Y, 0.635);
  head.add(mouth);
  const brow = mesh('granite:bear-brow', [
    ell(0.17, 0.055, 0.09, -0.15, 0.4, 0.29, BROW, { roll: -0.1 }, 5), ell(0.17, 0.055, 0.09, 0.15, 0.4, 0.29, BROW, { roll: 0.1 }, 5), // the heavy brow, its inner ends a little low
    ell(0.072, 0.036, 0.045, -0.16, 0.34, 0.335, LID, {}, 5), ell(0.072, 0.036, 0.045, 0.16, 0.34, 0.335, LID, {}, 5), // half-lidded
  ]);
  brow.castShadow = false;
  head.add(brow);
  const paw = mesh('granite:bear-paw', [
    ell(0.25, 0.17, 0.1, 0, 0.31, 0.6, SADDLE, { roll: 0.12 }, 5), // the big paw, drawn over his eyes
    ...[-0.15, 0, 0.15].map((x) => ell(0.065, 0.05, 0.05, x, 0.4 - Math.abs(x) * 0.25, 0.64, PAD, {}, 4)), // its toes, along its top edge
    ell(0.13, 0.36, 0.13, 0.33, -0.02, 0.6, SADDLE, { pitch: -0.1, roll: 0.55 }, 5), // the forearm, up from his chest on the right
  ]);
  paw.visible = false;
  head.add(paw);
  for (const m of [eyes, mouth, brow]) plain(m.geometry); // no strokes on the eyes, mouth or brow
  root.add(body, head);
  root.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh) /** @type {THREE.Mesh} */ (o).material = furMaterial(); });
  return { root, body, head, eyes, brow, mouth, hat: paw };
}

const MOUTH_Y = 0.085; // where the mouth sits on the head (y)
/** Frown (false) or smile (true): the same little arc, turned over round its own centre. */
export function setSmile(/** @type {THREE.Object3D} */ mouth, /** @type {boolean} */ on) {
  mouth.rotation.z = on ? Math.PI : 0;
}
