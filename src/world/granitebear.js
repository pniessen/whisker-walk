// Granite Valley: Bramwell the bear, drawn. A big, shaggy, grumpy-but-soft brown bear, our own: a pear-shaped body with a shoulder hump, thick forearms and big soft paws, a broad tan muzzle, a big nose, small wide-set ears
// and a heavy brow over half-lidded eyes (the brow is the character: it lifts for the laugh and drops for the sigh). The outline is broken by small four-sided tufts (cheeks, chest, elbows, hips, crown) and a darker saddle and
// legs come from vertex colour: no fur shader. A plain teal knitted loop sits low round his neck, half lost in the fur. Facing +z, seat and feet on y = 0 at the origin. No random number, no clock.
// Our own looks only: nothing here copies any show's or game's bear.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { ell, mesh } from './granitecritters.js';

const FUR = 0x84502e, FUR_LIGHT = 0x91603a, SADDLE = 0x5a361f, LEG = 0x4a2b1a, TAN = 0xc79c6a, TAN_DARK = 0xa47a4e, PAD = 0x7a5238, BROW = 0x3f2415, LID = 0x5d3822, TEAL = 0x2a8c8a, INK = 0x24160f, CREAM = 0xf0e2c4;

const UP = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3(), _n = new THREE.Vector3(), _q = new THREE.Quaternion();
/** One small four-sided tuft: its base sunk a little into the fur at (x, y, z), pointing along (dx, dy, dz). */
const tuft = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ dx, /** @type {number} */ dy, /** @type {number} */ dz, /** @type {number} */ len, /** @type {number} */ hex) => {
  const g = new THREE.ConeGeometry(len * 0.6, len, 4, 1, true); // broad and short: a clump of fur, not a thorn
  g.translate(0, len * 0.3, 0);
  g.applyQuaternion(_q.setFromUnitVectors(UP, _d.set(dx, dy, dz).normalize()));
  g.translate(x, y, z);
  return K.paint(g, hex);
};
/** Tufts on an ellipsoid (centre c, radii r): each [azimuth (0 faces +z, 1.57 is +x), elevation, length, colour], leaning a little downward as fur does. */
const furOn = (/** @type {number[]} */ c, /** @type {number[]} */ r, /** @type {number[][]} */ list) => list.map(([th, ph, len, hex]) => {
  const nx = Math.cos(ph) * Math.sin(th), ny = Math.sin(ph), nz = Math.cos(ph) * Math.cos(th);
  _n.set(nx / r[0], ny / r[1], nz / r[2]).normalize();
  return tuft(c[0] + r[0] * nx, c[1] + r[1] * ny, c[2] + r[2] * nz, _n.x, _n.y - 1.1, _n.z, len * 0.72, hex);
});
/** The same list mirrored left to right (azimuth negated). */
const both = (/** @type {number[][]} */ list) => [...list, ...list.map(([th, ph, len, hex]) => [-th, ph, len, hex])];

/** Bramwell: root (body, legs, arms, the teal loop, tufts), `head` (a pivot: head, ears, muzzle, nose, mouth), `eyes` (scaled shut to sleep or laugh), `brow` (the brows and lids: lifted for the laugh, dropped for the sigh) and `hat`
 *  (the old pose name: now the paw that is drawn over his eyes for the gag, hidden otherwise). About 1.7 m to the crown standing as drawn, a big pear of a bear sitting. */
export function drawBramwell() {
  const root = new THREE.Group();
  root.name = 'granite:bramwell';
  const body = mesh('granite:bear-body', [
    ell(0.66, 0.44, 0.56, 0, 0.44, -0.02, FUR, {}, 8), // the pear's wide seat
    ell(0.52, 0.5, 0.42, 0, 0.92, 0.02, FUR, {}, 8), // the chest
    ell(0.44, 0.24, 0.36, 0, 1.16, -0.12, SADDLE, {}, 6), // the shoulder hump
    ell(0.5, 0.5, 0.22, 0, 0.86, -0.28, SADDLE, {}, 6), // the darker saddle down his back
    ell(0.34, 0.38, 0.1, 0, 0.78, 0.4, TAN, {}, 6), // a soft tan tummy
    ell(0.27, 0.21, 0.46, -0.37, 0.22, 0.42, LEG, {}, 7), ell(0.27, 0.21, 0.46, 0.37, 0.22, 0.42, LEG, {}, 7), // the dark legs, stuck out in front
    ell(0.17, 0.19, 0.05, -0.37, 0.27, 0.88, TAN_DARK, {}, 5), ell(0.17, 0.19, 0.05, 0.37, 0.27, 0.88, TAN_DARK, {}, 5), // the soles of his feet
    ell(0.2, 0.36, 0.2, -0.62, 1.0, 0.0, FUR, { roll: 0.2 }, 6), ell(0.2, 0.36, 0.2, 0.62, 1.0, 0.0, FUR, { roll: -0.2 }, 6), // the upper arms
    ell(0.19, 0.3, 0.19, -0.67, 0.62, 0.17, LEG, { pitch: -0.3 }, 7), ell(0.19, 0.3, 0.19, 0.67, 0.62, 0.17, LEG, { pitch: -0.3 }, 7), // thick forearms
    ell(0.2, 0.13, 0.2, -0.68, 0.15, 0.34, LEG, {}, 7), ell(0.2, 0.13, 0.2, 0.68, 0.15, 0.34, LEG, {}, 7), // big soft paws on the ground
    ...[-0.08, 0, 0.08].flatMap((dx) => [-1, 1].map((s) => ell(0.04, 0.03, 0.035, s * 0.68 + dx * 1.3, 0.15, 0.52 - Math.abs(dx) * 0.4, PAD, {}, 4))), // short rounded pads
    ell(0.12, 0.1, 0.12, 0, 0.3, -0.6, LEG, {}, 5), // a stubby tail
    K.paint(K.place(new THREE.TorusGeometry(0.43, 0.07, 4, 10), 0, 1.04, 0.0, { pitch: Math.PI / 2, sz: 0.88 }), TEAL), // the plain knitted loop, low and half lost in the fur
    ...furOn([0, 0.92, 0.02], [0.52, 0.5, 0.42], [[0, 0.5, 0.17, FUR_LIGHT], [0.45, 0.35, 0.15, FUR], [-0.45, 0.35, 0.15, FUR_LIGHT], [0.9, 0.1, 0.17, FUR_LIGHT], [-0.9, 0.1, 0.17, FUR], [0.25, -0.1, 0.14, FUR_LIGHT], [-0.25, -0.1, 0.14, FUR_LIGHT]]), // chest
    ...furOn([0, 1.2, -0.1], [0.44, 0.27, 0.36], both([[2.6, 0.5, 0.15, SADDLE], [3.14, 0.7, 0.17, SADDLE], [1.6, 0.6, 0.14, FUR]])), // the hump
    ...furOn([-0.62, 1.0, 0], [0.2, 0.36, 0.2], [[-1.6, -0.55, 0.16, FUR_LIGHT], [-2.3, -0.4, 0.15, FUR], [-1.2, 0.5, 0.12, FUR]]), // elbows and shoulders
    ...furOn([0.62, 1.0, 0], [0.2, 0.36, 0.2], [[1.6, -0.55, 0.16, FUR_LIGHT], [2.3, -0.4, 0.15, FUR], [1.2, 0.5, 0.12, FUR]]),
    ...furOn([-0.67, 0.62, 0.17], [0.19, 0.3, 0.19], [[-1.7, -0.3, 0.13, LEG], [-2.5, -0.2, 0.12, LEG]]),
    ...furOn([0.67, 0.62, 0.17], [0.19, 0.3, 0.19], [[1.7, -0.3, 0.13, LEG], [2.5, -0.2, 0.12, LEG]]),
    ...furOn([0, 0.44, -0.02], [0.66, 0.44, 0.56], both([[1.5, -0.1, 0.17, FUR], [2.1, 0.1, 0.17, FUR_LIGHT], [2.8, 0.0, 0.16, SADDLE]])), // the hips' fringe
    ...furOn([-0.37, 0.22, 0.42], [0.27, 0.21, 0.46], [[-1.3, 0.3, 0.12, LEG]]), ...furOn([0.37, 0.22, 0.42], [0.27, 0.21, 0.46], [[1.3, 0.3, 0.12, LEG]]),
  ], true);
  const head = new THREE.Group();
  head.position.set(0, 1.08, 0.14);
  head.scale.setScalar(1.12); // a big head, set low between the shoulders
  head.add(mesh('granite:bear-head', [
    ell(0.4, 0.34, 0.36, 0, 0.3, 0, FUR, {}, 8), // the big skull
    ell(0.22, 0.18, 0.2, -0.3, 0.14, 0.06, FUR_LIGHT, {}, 6), ell(0.22, 0.18, 0.2, 0.3, 0.14, 0.06, FUR_LIGHT, {}, 6), // heavy jowls
    ell(0.24, 0.16, 0.19, 0, 0.13, 0.3, TAN, {}, 7), // the broad muzzle
    ell(0.12, 0.08, 0.1, 0, 0.0, 0.3, TAN, {}, 5), // a soft chin
    ell(0.1, 0.065, 0.07, 0, 0.22, 0.465, INK, {}, 6), // the big nose
    ell(0.1, 0.1, 0.05, -0.33, 0.57, -0.04, FUR, {}, 5), ell(0.1, 0.1, 0.05, 0.33, 0.57, -0.04, FUR, {}, 5), // small ears, set wide
    ell(0.055, 0.055, 0.03, -0.33, 0.57, -0.01, 0xb9775a), ell(0.055, 0.055, 0.03, 0.33, 0.57, -0.01, 0xb9775a),
    ...furOn([-0.3, 0.14, 0.06], [0.22, 0.18, 0.2], [[-1.4, -0.2, 0.13, FUR_LIGHT], [-2.0, -0.45, 0.14, FUR], [-0.9, -0.6, 0.12, FUR_LIGHT]]), // cheek tufts
    ...furOn([0.3, 0.14, 0.06], [0.22, 0.18, 0.2], [[1.4, -0.2, 0.13, FUR_LIGHT], [2.0, -0.45, 0.14, FUR], [0.9, -0.6, 0.12, FUR_LIGHT]]),
    ...furOn([0, 0.3, 0], [0.4, 0.34, 0.36], [[0.1, 1.25, 0.12, FUR_LIGHT], [0.9, 1.1, 0.11, FUR], [-0.8, 1.15, 0.12, FUR_LIGHT], [3.14, 1.0, 0.12, FUR]]), // the crown
  ]));
  const eyes = mesh('granite:bear-eyes', [ // drawn round their own centre (y 0.31), so scaling y shuts them in place: a line, not a vanishing
    ell(0.05, 0.055, 0.03, -0.16, 0, 0.335, INK, {}, 4), ell(0.05, 0.055, 0.03, 0.16, 0, 0.335, INK, {}, 4),
    ell(0.014, 0.014, 0.01, -0.145, 0.015, 0.36, CREAM, {}, 4), ell(0.014, 0.014, 0.01, 0.175, 0.015, 0.36, CREAM, {}, 4), // a glint: soft-hearted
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
  ]);
  brow.castShadow = false;
  head.add(brow);
  const paw = mesh('granite:bear-paw', [
    ell(0.24, 0.16, 0.1, 0, 0.31, 0.5, FUR, { roll: 0.12 }, 6), // the big paw, drawn over his eyes
    ...[-0.15, 0, 0.15].map((x) => ell(0.06, 0.07, 0.05, x, 0.45 - x * 0.12, 0.5, LEG, {}, 4)), // its toes
    ell(0.13, 0.36, 0.13, 0.33, -0.02, 0.5, FUR, { pitch: -0.1, roll: 0.55 }, 6), // the forearm, up from his chest on the right
  ]);
  paw.visible = false;
  head.add(paw);
  root.add(body, head);
  return { root, body, head, eyes, brow, mouth, hat: paw };
}

const MOUTH_Y = 0.1; // where the mouth sits on the head (y)
/** Frown (false) or smile (true): the same little arc, turned over round its own centre. */
export function setSmile(/** @type {THREE.Object3D} */ mouth, /** @type {boolean} */ on) {
  mouth.rotation.z = on ? Math.PI : 0;
}
