// Granite Valley: Bramwell the bear, drawn. A big, shaggy, grumpy-but-soft brown bear, our own: heavy shoulders with a hump, a long broad tan muzzle, small round ears set wide, a big low belly and thick legs, under a coat of flat
// overlapping locks (granitefur.js) that lie along his body like roof tiles, in shades of his own brown: darker down the back and on the paws, lighter on the belly and cheeks. A heavy brow over half-lidded amber eyes is the
// character (it lifts for the laugh and drops for the sigh). Facing +z, seat and feet on y = 0 at the origin. No random number, no clock. Our own looks only: nothing here copies any show's or game's bear.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { ell, mesh } from './granitecritters.js';
import { coat } from './granitefur.js';

const FUR = 0x84502e, FUR_LIGHT = 0x9a6a40, SADDLE = 0x5a361f, LEG = 0x40261a, TAN = 0xcfa874, TAN_DARK = 0xa47a4e, PAD = 0x6a4430, BROW = 0x3a2113, LID = 0x5d3822, INK = 0x1c110b, CREAM = 0xf0e2c4, UNDER = 0x6a3f25, AMBER = 0xd99a2b;
const BACK = [0x4f2e1a, 0x5a361f, 0x66402a, 0x74492c], COAT = [0x7a4a2a, 0x84502e, 0x8e5a35, 0x6f4326], BELLY = [0x8e5a35, 0x9a6a40, 0xa07048, 0x84502e], PAWS = [0x40261a, 0x4a2b1a, 0x56331f], CHEEK = [0x9a6a40, 0xa77648, 0x8e5a35];

/** The smooth body under the locks, drawn a hand smaller than the coat's surface, so no facet of it ever shows through a lock. */
const sub = (/** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {import('./granitecritters.js').Opt} */ o, /** @type {number} */ seg) => ell(rx * 0.9, ry * 0.9, rz * 0.9, x, y, z, hex, o, seg);

/** Bramwell: root (body, legs, arms, locks), `head` (a pivot: head, ears, muzzle, nose, mouth), `eyes` (scaled shut to sleep or laugh), `brow` (the brows and lids: lifted for the laugh, dropped for the sigh) and `hat`
 *  (the old pose name: now the paw that is drawn over his eyes for the gag, hidden otherwise). About 1.8 m to the crown, a big pear of a bear sitting. */
export function drawBramwell() {
  const root = new THREE.Group();
  root.name = 'granite:bramwell';
  const fwd = [0, 0, 1]; // fur down a leg that lies forward runs toward the foot
  const body = mesh('granite:bear-body', [
    sub(0.7, 0.46, 0.58, 0, 0.46, -0.05, UNDER, {}, 6), // the pear's wide seat
    sub(0.56, 0.5, 0.46, 0, 0.72, 0.12, UNDER, {}, 6), // the big low belly
    sub(0.54, 0.5, 0.44, 0, 1.0, 0.0, UNDER, {}, 6), // the chest
    sub(0.46, 0.34, 0.42, 0, 1.27, -0.2, UNDER, {}, 6), // the shoulder hump
    sub(0.42, 0.26, 0.34, 0, 1.2, 0.12, UNDER, {}, 6), // neck and chest, closing the gap under the chin
    sub(0.3, 0.26, 0.5, -0.4, 0.26, 0.42, UNDER, {}, 6), sub(0.3, 0.26, 0.5, 0.4, 0.26, 0.42, UNDER, {}, 6), // thick legs, stuck out in front
    ell(0.18, 0.2, 0.05, -0.4, 0.27, 0.87, TAN_DARK, {}, 6), ell(0.18, 0.2, 0.05, 0.4, 0.27, 0.87, TAN_DARK, {}, 6), // the soles of his feet
    sub(0.25, 0.4, 0.24, -0.66, 0.98, 0.0, UNDER, { roll: 0.2 }, 6), sub(0.25, 0.4, 0.24, 0.66, 0.98, 0.0, UNDER, { roll: -0.2 }, 6), // the upper arms
    sub(0.22, 0.32, 0.22, -0.7, 0.6, 0.15, UNDER, { pitch: -0.3 }, 6), sub(0.22, 0.32, 0.22, 0.7, 0.6, 0.15, UNDER, { pitch: -0.3 }, 6), // thick forearms
    ell(0.23, 0.14, 0.24, -0.7, 0.15, 0.36, LEG, {}, 7), ell(0.23, 0.14, 0.24, 0.7, 0.15, 0.36, LEG, {}, 7), // big soft paws on the ground
    ...[-1, 1].flatMap((s) => [-0.075, 0, 0.075].map((dx) => ell(0.045, 0.03, 0.035, s * 0.7 + dx * 1.6, 0.14, 0.58 - Math.abs(dx) * 0.5, PAD, {}, 4))), // short rounded toe pads
    ...[-1, 1].flatMap((s) => [[-0.1, 1.2], [0, 1.3], [0.1, 1.2]].map(([dx, hy]) => ell(0.04, 0.045, 0.02, s * 0.4 + dx * 1.2, 0.27 + hy * 0.1, 0.915, PAD, {}, 4))), // toe pads on the soles
    ...[-1, 1].map((s) => ell(0.085, 0.07, 0.02, s * 0.4, 0.2, 0.92, PAD, {}, 4)), // heel pads
    ell(0.14, 0.12, 0.13, 0, 0.3, -0.64, SADDLE, {}, 4), // a stubby tail
    // the locks, each patch flowing along its part
    ...coat([0, 0.46, -0.05], [0.7, 0.46, 0.58], { rows: [-0.1, 1.0], az: [0.9, 5.4], len: 0.63, wid: 0.53, lift: 0.09, liftTop: -0.07, cols: COAT, seed: 1 }), // the seat and hips: tips free at the seat
    ...coat([0, 0.72, 0.12], [0.56, 0.5, 0.46], { rows: [-0.2, 0.7], az: [-1.3, 1.3], len: 0.57, wid: 0.50, lift: 0.08, liftTop: -0.06, cols: BELLY, seed: 2 }), // the belly: free tips along its lower edge
    ...coat([0, 1.0, 0], [0.54, 0.5, 0.44], { rows: [-0.1, 1.15], len: 0.63, wid: 0.53, lift: 0.02, cols: COAT, seed: 3 }), // the chest and back
    ...coat([0, 1.27, -0.2], [0.46, 0.34, 0.42], { rows: [0.1, 1.3], len: 0.60, wid: 0.53, lift: 0.03, liftTop: 0.04, drift: [0, 0, -0.5], cols: BACK, seed: 4 }), // the hump: dark, its tips a little free at the back of the neck
    ...coat([0, 1.2, 0.12], [0.42, 0.26, 0.34], { rows: [0.0, 1.0], az: [-2.4, 2.4], len: 0.44, wid: 0.38, lift: 0.045, cols: CHEEK, seed: 5 }), // the ruff
    ...[-1, 1].flatMap((s, i) => [
      ...coat([s * 0.4, 0.26, 0.42], [0.3, 0.26, 0.5], { rows: [-0.1, 1.2], len: 0.53, wid: 0.45, lift: 0.03, dir: fwd, cols: PAWS, seed: 6 + i }), // the legs: toward the foot
      ...coat([s * 0.66, 0.98, 0], [0.25, 0.4, 0.24], { rows: [-0.9, 1.1], len: 0.49, wid: 0.43, lift: 0.03, liftTop: 0.03, cols: COAT, seed: 8 + i }), // the upper arms: elbows a little free
      ...coat([s * 0.7, 0.6, 0.15], [0.22, 0.32, 0.22], { rows: [-0.7, 0.9], len: 0.44, wid: 0.38, lift: 0.03, cols: PAWS, seed: 10 + i }), // the forearms
    ]),
  ], true);
  const head = new THREE.Group();
  head.position.set(0, 1.08, 0.14);
  head.scale.setScalar(1.12); // a big head, set low between the shoulders
  head.add(mesh('granite:bear-head', [
    sub(0.4, 0.34, 0.36, 0, 0.3, 0, UNDER, {}, 8), // the big skull
    sub(0.19, 0.14, 0.2, -0.27, 0.1, 0.1, UNDER, {}, 6), sub(0.19, 0.14, 0.2, 0.27, 0.1, 0.1, UNDER, {}, 6), // jowls
    ell(0.12, 0.08, 0.1, -0.2, 0.2, 0.3, FUR_LIGHT, {}, 6), ell(0.12, 0.08, 0.1, 0.2, 0.2, 0.3, FUR_LIGHT, {}, 6), // soft cheeks under the eyes
    ell(0.21, 0.15, 0.3, 0, 0.14, 0.36, TAN, {}, 8), // the long, broad muzzle
    ell(0.12, 0.08, 0.12, 0, 0.0, 0.4, TAN, {}, 5), // a soft chin
    ell(0.105, 0.07, 0.07, 0, 0.225, 0.64, 0x3d2b25, {}, 6), // the big nose
    ell(0.024, 0.03, 0.02, -0.045, 0.225, 0.7, INK, {}, 4), ell(0.024, 0.03, 0.02, 0.045, 0.225, 0.7, INK, {}, 4), // its nostrils
    sub(0.115, 0.115, 0.05, -0.34, 0.58, -0.04, UNDER, {}, 5), sub(0.115, 0.115, 0.05, 0.34, 0.58, -0.04, UNDER, {}, 5), // small round ears, set wide
    ell(0.065, 0.065, 0.03, -0.34, 0.58, -0.005, 0xb9775a, {}, 5), ell(0.065, 0.065, 0.03, 0.34, 0.58, -0.005, 0xb9775a, {}, 5),
    ...coat([0, 0.3, 0], [0.4, 0.34, 0.36], { rows: [-0.35, 1.15], az: [0.75, 5.5], len: 0.35, wid: 0.30, lift: 0.025, drift: [0, 0, -0.9], cols: COAT, seed: 20 }), // the skull: locks lie back from the brow
    ...coat([0, 0.3, 0], [0.4, 0.34, 0.36], { rows: [0.8, 1.2], az: [-0.8, 0.8], len: 0.30, wid: 0.29, lift: 0.02, drift: [0, 0, -1.2], cols: BACK, seed: 21 }), // the forehead and crown
    ...[-1, 1].flatMap((s, i) => coat([s * 0.27, 0.1, 0.1], [0.19, 0.14, 0.2], { rows: [-0.3, 0.8], az: s > 0 ? [0.4, 2.7] : [-2.7, -0.4], len: 0.30, wid: 0.26, lift: 0.06, liftTop: -0.02, dir: [s * 0.5, -0.8, -0.5], cols: CHEEK, seed: 22 + i })), // cheek ruffs: tips free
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
  root.add(body, head);
  return { root, body, head, eyes, brow, mouth, hat: paw };
}

const MOUTH_Y = 0.085; // where the mouth sits on the head (y)
/** Frown (false) or smile (true): the same little arc, turned over round its own centre. */
export function setSmile(/** @type {THREE.Object3D} */ mouth, /** @type {boolean} */ on) {
  mouth.rotation.z = on ? Math.PI : 0;
}
