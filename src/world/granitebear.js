// Granite Valley: Bramwell the bear, drawn. A big, shaggy, grumpy-but-soft brown bear, our own: a pear-shaped body with a shoulder hump, thick forearms and big soft paws, a broad tan muzzle, a big nose, small wide-set ears
// and a heavy brow over half-lidded eyes (the brow is the character: it lifts for the laugh and drops for the sigh). The fur is rows of layered shingles lying along the body (granitebearfur.js: dark at the root, lighter at the tip) and a darker saddle and
// legs and a lighter muzzle and tummy come from vertex colour: no fur shader. His nose is its own small mesh so it can sniff; his eyes have an amber ring. A thick ruff of neck fur closes the gap under his chin. Facing +z, seat and feet on y = 0 at the origin. No random number, no clock.
// Our own looks only: nothing here copies any show's or game's bear.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { rows, shingle } from './granitebearfur.js';
import { ell, mesh } from './granitecritters.js';

const FUR = 0x84502e, FUR_LIGHT = 0x91603a, SADDLE = 0x5a361f, LEG = 0x4a2b1a, TAN = 0xc79c6a, TAN_DARK = 0xa47a4e, PAD = 0x7a5238, BROW = 0x3f2415, LID = 0x5d3822, INK = 0x24160f, CREAM = 0xf0e2c4, TAN_LIGHT = 0xd9b384, AMBER = 0xc98a3a;

/** @param {number[][]} list rows [elevation, count, azimuth from, azimuth to, length, colour, tip] mirrored left to right (the chest's middle stays free for the tummy) */
const sides = (list) => list.flatMap(([ph, n, a0, a1, ...rest]) => [[ph, n, a0, a1, ...rest], [ph, n, -a1, -a0, ...rest]]);
const T = { fur: 0xa8703f, light: 0xbd8a55, saddle: 0x77492a, leg: 0x69402c, belly: 0xe2c898 }; // the lighter tips of each coat colour
/** The body's fur: rows of layered shingles that follow the chest, tummy, hips, legs and arms, lighter at the tip. */
const bodyFur = () => [
  ...rows([0, 0.92, 0.02], [0.52, 0.5, 0.42], [[0.38, 8, -1.6, 1.6, 0.17, FUR, T.fur], ...sides([[0.08, 4, 0.6, 1.7, 0.18, FUR_LIGHT, T.light], [-0.22, 4, 0.6, 1.5, 0.17, FUR, T.fur]])], [0, -1, 0.15], 1),
  ...rows([0, 0.78, 0.4], [0.34, 0.38, 0.1], [[0.62, 5, -1.1, 1.1, 0.12, TAN, T.belly], [0.22, 6, -1.2, 1.2, 0.12, TAN, T.belly]], [0, -1, 0.2], 2), // the tummy's soft pale fuzz
  ...rows([0, 0.44, -0.02], [0.66, 0.44, 0.56], sides([[0.35, 5, 0.9, 2.1, 0.19, FUR, T.fur], [0.05, 5, 0.9, 2.1, 0.19, FUR_LIGHT, T.light]]), [0, -1, -0.2], 3), // the hips
  ...[-1, 1].flatMap((s) => rows([s * 0.37, 0.22, 0.42], [0.27, 0.21, 0.46], [[0.5, 4, -1.2, 1.2, 0.13, LEG, T.leg]], [0, -0.3, 1], 4 + s)), // the legs: fur lies toward the feet
  ...[-1, 1].flatMap((s) => rows([s * 0.67, 0.62, 0.17], [0.19, 0.3, 0.19], [[0.35, 4, s * 1.2 - 1, s * 1.2 + 1, 0.14, LEG, T.leg], [-0.1, 4, s * 1.2 - 1, s * 1.2 + 1, 0.13, LEG, T.leg]], [0, -1, 0.2], 7 + s)), // thick forearms
  ...rows([0, 1.12, 0.06], [0.4, 0.2, 0.34], [[0.1, 9, -1.8, 1.8, 0.14, FUR_LIGHT, T.light]], [0, -1, 0.3], 14), // the ruff under his chin, in two overlapping rows
];
/** The head's fur: cheek ruffs sweeping back along the jaw, and the crown lying back. */
const headFur = () => [
  ...rows([0, 0.3, 0], [0.4, 0.34, 0.36], [[0.1, 4, 1.1, 1.9, 0.11, FUR_LIGHT, T.light], [-0.22, 4, 1.0, 1.9, 0.11, FUR, T.fur]], [0.35, -0.5, -0.9], 20),
  ...rows([0, 0.3, 0], [0.4, 0.34, 0.36], [[0.1, 4, -1.9, -1.1, 0.11, FUR_LIGHT, T.light], [-0.22, 4, -1.9, -1.0, 0.11, FUR, T.fur]], [-0.35, -0.5, -0.9], 21),
  ...rows([0, 0.3, 0], [0.4, 0.34, 0.36], [[0.95, 6, -1.4, 1.4, 0.1, FUR, T.fur]], [0, -0.3, -1], 22), // the crown
];

/** Bramwell: root (body, legs, arms, neck ruff, tufts), `head` (a pivot: head, ears, muzzle, nose, mouth), `eyes` (scaled shut to sleep or laugh), `brow` (the brows and lids: lifted for the laugh, dropped for the sigh) and `hat`
 *  (the old pose name: now the paw that is drawn over his eyes for the gag, hidden otherwise). About 1.7 m to the crown standing as drawn, a big pear of a bear sitting. */
export function drawBramwell() {
  const root = new THREE.Group();
  root.name = 'granite:bramwell';
  const body = mesh('granite:bear-body', [
    ell(0.66, 0.44, 0.56, 0, 0.44, -0.02, FUR, {}, 8), // the pear's wide seat
    ell(0.52, 0.5, 0.42, 0, 0.92, 0.02, FUR, {}, 8), // the chest
    ell(0.44, 0.24, 0.36, 0, 1.16, -0.12, SADDLE, {}, 6), // the shoulder hump
    ell(0.5, 0.5, 0.22, 0, 0.86, -0.28, SADDLE, {}, 6), // the darker saddle down his back
    ell(0.4, 0.44, 0.09, 0, 0.78, 0.37, 0xb08256, {}, 6), // a warmer ring round the tummy, so it fades into the coat
    ell(0.34, 0.38, 0.1, 0, 0.78, 0.4, TAN, {}, 6), // a soft tan tummy
    ell(0.27, 0.21, 0.46, -0.37, 0.22, 0.42, LEG, {}, 7), ell(0.27, 0.21, 0.46, 0.37, 0.22, 0.42, LEG, {}, 7), // the dark legs, stuck out in front
    ell(0.17, 0.19, 0.05, -0.37, 0.27, 0.88, TAN_DARK, {}, 5), ell(0.17, 0.19, 0.05, 0.37, 0.27, 0.88, TAN_DARK, {}, 5), // the soles of his feet
    ...[-1, 1].flatMap((s) => [-0.09, 0, 0.09].map((dx) => ell(0.05, 0.055, 0.035, s * 0.37 + dx, 0.41 - Math.abs(dx) * 0.4, 0.89, TAN_DARK, {}, 5))), // three round toes on each sole
    ell(0.2, 0.36, 0.2, -0.62, 1.0, 0.0, FUR, { roll: 0.2 }, 6), ell(0.2, 0.36, 0.2, 0.62, 1.0, 0.0, FUR, { roll: -0.2 }, 6), // the upper arms
    ell(0.19, 0.3, 0.19, -0.67, 0.62, 0.17, LEG, { pitch: -0.3 }, 7), ell(0.19, 0.3, 0.19, 0.67, 0.62, 0.17, LEG, { pitch: -0.3 }, 7), // thick forearms
    ell(0.2, 0.13, 0.2, -0.68, 0.15, 0.34, LEG, {}, 7), ell(0.2, 0.13, 0.2, 0.68, 0.15, 0.34, LEG, {}, 7), // big soft paws on the ground
    ...[-0.08, 0, 0.08].flatMap((dx) => [-1, 1].map((s) => ell(0.04, 0.03, 0.035, s * 0.68 + dx * 1.3, 0.15, 0.52 - Math.abs(dx) * 0.4, PAD, {}, 4))), // short rounded pads
    ell(0.12, 0.1, 0.12, 0, 0.3, -0.6, LEG, {}, 5), // a stubby tail
    ell(0.4, 0.2, 0.34, 0, 1.12, 0.06, FUR, {}, 7), // a thick ruff of neck and chest fur closing the gap under the chin
    ell(0.26, 0.14, 0.2, 0, 1.02, 0.3, FUR_LIGHT, {}, 6), // a soft bib of chest fur
    ...bodyFur(),
  ], true);
  const head = new THREE.Group();
  head.position.set(0, 1.08, 0.14);
  head.scale.setScalar(1.12); // a big head, set low between the shoulders
  head.add(mesh('granite:bear-head', [
    ell(0.4, 0.34, 0.36, 0, 0.3, 0, FUR, {}, 8), // the big skull
    ell(0.17, 0.12, 0.17, -0.27, 0.1, 0.07, FUR, {}, 6), ell(0.17, 0.12, 0.17, 0.27, 0.1, 0.07, FUR, {}, 6), // jowls: small, in the coat's own colour, lying flat along the jaw
    ell(0.24, 0.16, 0.19, 0, 0.13, 0.3, TAN_LIGHT, {}, 7), // the broad, lighter muzzle
    ell(0.1, 0.11, 0.14, 0, 0.27, 0.36, TAN, {}, 5), // the bridge of the nose, up between the brows
    ell(0.12, 0.11, 0.1, -0.25, 0.17, 0.23, FUR_LIGHT, {}, 6), ell(0.12, 0.11, 0.1, 0.25, 0.17, 0.23, FUR_LIGHT, {}, 6), // round cheeks: they lift when he laughs
    ell(0.075, 0.03, 0.04, -0.16, 0.265, 0.325, LID, {}, 5), ell(0.075, 0.03, 0.04, 0.16, 0.265, 0.325, LID, {}, 5), // sleepy bags under the eyes
    ell(0.12, 0.08, 0.1, 0, 0.0, 0.3, TAN_LIGHT, {}, 5), // a soft chin
    ell(0.1, 0.1, 0.05, -0.33, 0.57, -0.04, FUR, {}, 5), ell(0.1, 0.1, 0.05, 0.33, 0.57, -0.04, FUR, {}, 5), // small ears, set wide
    ell(0.055, 0.055, 0.03, -0.33, 0.57, -0.01, 0xb9775a), ell(0.055, 0.055, 0.03, 0.33, 0.57, -0.01, 0xb9775a),
    ...headFur(),
  ]));
  const eyes = mesh('granite:bear-eyes', [ // drawn round their own centre (y 0.31), so scaling y shuts them in place: a line, not a vanishing
    ell(0.068, 0.07, 0.025, -0.16, 0, 0.325, AMBER, {}, 6), ell(0.068, 0.07, 0.025, 0.16, 0, 0.325, AMBER, {}, 6), // amber, so his looks read from across the camp
    ell(0.04, 0.045, 0.03, -0.16, 0, 0.338, INK, {}, 4), ell(0.04, 0.045, 0.03, 0.16, 0, 0.338, INK, {}, 4),
    ell(0.014, 0.014, 0.01, -0.148, 0.018, 0.364, CREAM, {}, 4), ell(0.014, 0.014, 0.01, 0.172, 0.018, 0.364, CREAM, {}, 4), // a glint: soft-hearted
  ]);
  eyes.castShadow = false;
  eyes.position.y = 0.31;
  head.add(eyes);
  const mouth = mesh('granite:bear-mouth', [K.paint(K.place(new THREE.TorusGeometry(0.06, 0.014, 3, 6, Math.PI), 0, -0.03, 0, {}), INK)]); // a small downturned mouth: grumpy, not cross (turned over for the laugh)
  mouth.castShadow = false;
  mouth.position.set(0, MOUTH_Y, 0.48);
  head.add(mouth);
  const brow = mesh('granite:bear-brow', [
    ell(0.16, 0.05, 0.085, -0.15, 0.395, 0.29, BROW, { roll: -0.07 }, 6), ell(0.16, 0.05, 0.085, 0.15, 0.395, 0.29, BROW, { roll: 0.07 }, 6), // the heavy brow, its inner ends a little low
    ell(0.062, 0.03, 0.04, -0.16, 0.352, 0.34, LID, {}, 5), ell(0.062, 0.03, 0.04, 0.16, 0.352, 0.34, LID, {}, 5), // half-lidded
    ...[-1, 1].flatMap((s) => [0.04, 0.17].map((dx, i) => shingle([s * (0.1 + dx), 0.42 + (i === 1 ? 0.01 : 0), 0.29], [s * 0.5, 0.7, 0.1], [0, 1, 0.3], 0.07, BROW, 0x6a4430, i))), // bristly brow hairs, up and out
  ]);
  brow.castShadow = false;
  head.add(brow);
  const nose = mesh('granite:bear-nose', [ // a big damp nose that sniffs: it pivots on its own centre
    ell(0.1, 0.065, 0.07, 0, 0, 0, 0x2e1d15, {}, 6),
    ell(0.115, 0.04, 0.06, 0, -0.012, 0.005, 0x3a281d, {}, 5),
    ell(0.03, 0.02, 0.02, -0.04, 0.0, 0.065, INK, {}, 4), ell(0.03, 0.02, 0.02, 0.04, 0.0, 0.065, INK, {}, 4), // nostrils
    ell(0.035, 0.018, 0.02, -0.03, 0.045, 0.04, 0x8d7466, {}, 4), // a wet shine
  ]);
  nose.castShadow = false;
  nose.position.set(0, 0.22, 0.465);
  head.add(nose);
  const paw = mesh('granite:bear-paw', [
    ell(0.24, 0.16, 0.1, 0, 0.31, 0.5, FUR, { roll: 0.12 }, 6), // the big paw, drawn over his eyes
    ...[-0.15, 0, 0.15].map((x) => ell(0.06, 0.07, 0.05, x, 0.45 - x * 0.12, 0.5, LEG, {}, 4)), // its toes
    ell(0.13, 0.36, 0.13, 0.33, -0.02, 0.5, FUR, { pitch: -0.1, roll: 0.55 }, 6), // the forearm, up from his chest on the right
  ]);
  paw.visible = false;
  head.add(paw);
  root.add(body, head);
  return { root, body, head, eyes, brow, mouth, nose, hat: paw };
}

const MOUTH_Y = 0.1; // where the mouth sits on the head (y)
/** Frown (false) or smile (true): the same little arc, turned over round its own centre. */
export function setSmile(/** @type {THREE.Object3D} */ mouth, /** @type {boolean} */ on) {
  mouth.rotation.z = on ? Math.PI : 0;
}
