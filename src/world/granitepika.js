// Granite Valley: the three pikas, drawn and posed. Nib (an acorn cap), Wick (a red collar) and Tuft (hay-stalk whiskers and a wisp of hay in his paws) are small, hunched, tailless round animals: a soft neck, big dark ears
// with a pale rim, whiskers, a paler belly and paws, and each its own build and coat so they tell apart at six metres. Two meshes each: the body, and `ears` (ears, nose and whiskers: a pivot at the head that flits and twitches).
// Facing +z, standing on y = 0 at the origin. Our own looks. No random number, no clock: `posePika` is given the time and the pika's own number.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { ell, mesh } from './granitecritters.js';

const HAY = 0xf2d878, INK = 0x2a1c14, RIM = 0xf1e6d0, EAR = 0x6c5440;
/** Each one's own build: coat, belly and paws, paler hind feet, how wide/long/tall the body is, how big the ears are. */
const LOOK = {
  nib: { coat: 0xa88a64, belly: 0xe9dcc0, feet: 0xcdb99a, w: 0.95, l: 0.92, h: 1.06, ear: 0.92 }, // the smallest and roundest, warm brown
  wick: { coat: 0x8f8f98, belly: 0xdcd9d2, feet: 0xb8b6b2, w: 0.88, l: 1.08, h: 1.0, ear: 1.0 }, // lean, cool grey, round ears
  tuft: { coat: 0xc3a468, belly: 0xede0b8, feet: 0xd6c08c, w: 1.14, l: 1.0, h: 0.96, ear: 1.0 }, // the chubby one, sandy gold
};
const PIVOT = { x: 0, y: 0.2, z: 0.11 }; // where the ears mesh turns: the middle of the head

/** A thin stalk (an open four-sided tube), from (x, y, z) leaning by `roll` and `pitch`. */
const stalk = (/** @type {number} */ len, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {import('./granitecritters.js').Opt} */ o) => K.paint(K.place(new THREE.CylinderGeometry(0.0036, 0.0036, len, 4, 1, true), x, y, z, o), hex);

/** A pika (about 0.25 m): `root` > `body` (the scaled mesh) > `ears`. `kind`: 'nib', 'wick' or 'tuft'. */
export function drawPika(/** @type {string} */ kind) {
  const k = /** @type {keyof typeof LOOK} */ (kind in LOOK ? kind : 'nib'), L = LOOK[k], { coat, belly, feet } = L;
  const g = [
    ell(0.108 * L.w, 0.105 * L.h, 0.115 * L.l, 0, 0.108, -0.025, coat, { pitch: 0.12 }, 7), // the hunched back and rump
    ell(0.075 * L.w, 0.062, 0.08, 0, 0.082, 0.04, belly), // the paler belly
    ell(0.068 * L.w, 0.07, 0.065, 0, 0.158, 0.075, coat, {}, 5), // the soft neck
    ell(0.078 * L.w, 0.072, 0.08, 0, 0.2, 0.105, coat, {}, 7), // the head
    ell(0.04 * L.w, 0.032, 0.04, 0, 0.18, 0.172, belly), // the pale muzzle
    ell(0.014, 0.019, 0.011, -0.046, 0.21, 0.165, INK, {}, 5), ell(0.014, 0.019, 0.011, 0.046, 0.21, 0.165, INK, {}, 5), // eyes
    ell(0.034, 0.02, 0.05, -0.06 * L.w, 0.02, 0.0, feet), ell(0.034, 0.02, 0.05, 0.06 * L.w, 0.02, 0.0, feet), // the paler hind feet
    ell(0.026, 0.05, 0.028, -0.042, 0.05, 0.12, coat), ell(0.026, 0.05, 0.028, 0.042, 0.05, 0.12, coat), // the short front legs and paws
  ];
  if (k === 'nib') g.push(ell(0.07, 0.034, 0.07, 0, 0.265, 0.1, 0x7a4e2a, {}, 6), K.paint(K.place(new THREE.CylinderGeometry(0.008, 0.012, 0.04, 4), 0, 0.298, 0.1), 0x4f3118)); // an acorn cap
  if (k === 'wick') g.push(K.paint(K.place(new THREE.TorusGeometry(0.058, 0.022, 4, 9), 0, 0.145, 0.082, { pitch: Math.PI / 2 - 0.3 }), 0xc8372d)); // a red collar
  if (k === 'tuft') for (let i = 0; i < 6; i++) { const roll = (i - 2.5) * 0.2, pitch = 0.75 + (i % 2) * 0.2, len = 0.09 + (i % 3) * 0.012, c = Math.cos(roll) * Math.cos(pitch), d = Math.cos(roll) * Math.sin(pitch); g.push(stalk(len, (i - 2.5) * 0.009 - Math.sin(roll) * len / 2, 0.06 + (c * len) / 2, 0.17 + (d * len) / 2, HAY, { roll, pitch })); } // a wisp of hay held in his paws, fanned up and forward
  const e = L.ear, ears = [
    ell(0.07 * e, 0.078 * e, 0.014, -0.056, 0.272, 0.095, RIM, { roll: 0.38 }, 5), ell(0.07 * e, 0.078 * e, 0.014, 0.056, 0.272, 0.095, RIM, { roll: -0.38 }, 5), // the pale rims, a little wider than the ears
    ell(0.056 * e, 0.065 * e, 0.016, -0.056, 0.274, 0.103, EAR, { roll: 0.38 }, 5), ell(0.056 * e, 0.065 * e, 0.016, 0.056, 0.274, 0.103, EAR, { roll: -0.38 }, 5), // the big round ears
    ell(0.014, 0.011, 0.011, 0, 0.19, 0.208, INK, {}, 5), // the nose
  ];
  if (k !== 'tuft') for (const s of [-1, 1]) for (let i = 0; i < 2; i++) ears.push(stalk(0.085, s * 0.07, 0.185 + i * 0.012, 0.19, 0xf4efe2, { roll: s * (Math.PI / 2 - 0.12 + i * 0.28), pitch: 0.2 })); // whiskers (Tuft's are hay stalks, below)
  if (k === 'tuft') for (const s of [-1, 1]) for (let i = 0; i < 2; i++) ears.push(stalk(0.09, s * 0.075, 0.2 + i * 0.012, 0.185, HAY, { roll: s * (1.3 + i * 0.3), pitch: 0.25 })); // his hay-stalk whiskers
  for (const geo of ears) geo.translate(-PIVOT.x, -PIVOT.y, -PIVOT.z);
  const m = mesh(`granite:pika-${k}`, g), em = mesh(`granite:pika-${k}-ears`, ears);
  em.position.set(PIVOT.x, PIVOT.y, PIVOT.z);
  m.add(em);
  const root = new THREE.Group();
  root.name = `granite:pika-${k}`;
  root.add(m);
  return { root, body: m, ears: em };
}

const pulse = (/** @type {number} */ x, /** @type {number} */ w) => { const f = x - Math.floor(x); return f < w ? Math.sin((f / w) * Math.PI) : 0; };
/**
 * A pika's pose, small and quick, from the clock and its own number `i` (no random number). `state` is 'sit', 'hop' or 'eep'; `lift` is how high a hop has it (0 on the ground); `land` is 1 as it lands, down to 0 over a moment.
 * Sets the root's turn and scale and the ears mesh's flit; `reduced` holds one pleasant still frame.
 */
export function posePika(/** @type {{ root: THREE.Object3D, ears: THREE.Object3D }} */ m, /** @type {string} */ state, /** @type {number} */ t, /** @type {number} */ i, /** @type {number} */ lift, /** @type {number} */ land, /** @type {boolean} */ reduced) {
  const eep = state === 'eep';
  let sy = eep ? 1.3 : 1, sxz = eep ? 0.93 : 1;
  if (!reduced) {
    if (state === 'hop') { const a = Math.min(1, lift / 0.1); sy = 1 + 0.07 * a - 0.18 * (1 - Math.min(1, a * 5)); sxz = 1 / Math.sqrt(sy); }
    else if (!eep) { sy = 1 - 0.2 * land + 0.012 * Math.sin(t * 2.6 + i * 2); sxz = 1 / Math.sqrt(sy); } // a squash as it lands, then a small breath
  }
  m.root.rotation.x = eep ? -0.18 : 0;
  m.root.scale.set(sxz, sy, sxz);
  const flit = reduced ? 0 : pulse(t * (0.42 + 0.07 * i) + i * 0.37, 0.1) - 0.6 * pulse(t * (0.31 + 0.05 * i) + i * 0.61 + 0.5, 0.08); // one ear-flit every few seconds, now and then a back one
  const nose = reduced ? 0 : pulse(t * 0.37 + i * 0.29, 0.28) * Math.sin(t * (21 + 3 * i)); // a short run of quick nose twitches
  m.ears.rotation.set(eep ? -0.28 : 0.1 * flit + 0.012 * nose, 0.05 * nose, 0.12 * flit);
  m.ears.scale.set(1, eep ? 1.12 : 1, 1);
}
