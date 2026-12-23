// LIVELY WORLDS: THE PLAYTHINGS' SHAPES. Every plaything a plan can stand (playthings in plan.js), made in code from a few painted boxes, cylinders and
// spheres: one merged mesh for what stays still and one for each part that moves (a bell, a seat, a lid). Each is built in its own frame (it stands on
// y 0 and faces +z), coloured by the plan's `c` and sized by its `s`. Its solid spots (colliders) and its seats (perches) are data here too, so plan.js
// can hand them to the walk at build without drawing anything. What each does when she plays with it is in playact.js. No clock, no random number.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint, place } from '../hollowkit.js';

/** @typedef {{ sx?: number, sy?: number, sz?: number, yaw?: number, pitch?: number, roll?: number }} Turn */
/** @typedef {{ root: THREE.Group, parts: Record<string, THREE.Object3D>, glow?: THREE.MeshBasicMaterial, line?: THREE.Line }} Built */
/** @typedef {'hop' | 'step' | 'walk' | 'bump' | 'perch' | null} Touch */
/**
 * @typedef {{ prompts: string[], touch: Touch, solid: [number, number, number][], seats: [number, number, number][], c: number, build: (c: number, mat: THREE.Material, p: { steps?: [number, number][] }) => Built }} Kind
 */

const WOOD = 0x8a6440, DARK = 0x4a3a2c, IRON = 0x55585e, ROPE = 0xc8b48a, CLOTH = 0xe8dcc0;

const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {Turn} */ o = {}) =>
  paint(place(new THREE.BoxGeometry(w, h, d), x, y, z, o), hex);
const cyl = (/** @type {number} */ rt, /** @type {number} */ rb, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {Turn} */ o = {}, seg = 10) =>
  paint(place(new THREE.CylinderGeometry(rt, rb, h, seg), x, y, z, o), hex);
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {Turn} */ o = {}) =>
  paint(place(new THREE.IcosahedronGeometry(r, 1), x, y, z, o), hex);

/** One mesh from painted parts (merged when there are several), named for the picture tool and the budget. */
function mesh(/** @type {THREE.BufferGeometry[]} */ geos, /** @type {THREE.Material} */ mat, /** @type {string} */ name) {
  const m = new THREE.Mesh(geos.length === 1 ? geos[0] : mergeGeometries(geos), mat);
  if (geos.length > 1) for (const g of geos) g.dispose();
  m.name = `lively:play:${name}`;
  m.castShadow = true;
  return m;
}

/** A group at (x, y, z) holding one mesh: a part that turns about the group's origin. */
function pivot(/** @type {THREE.Object3D} */ parent, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Object3D} */ child) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.add(child);
  parent.add(g);
  return g;
}

const start = () => /** @type {Built} */ ({ root: new THREE.Group(), parts: {} });

/** A bell's own shape, hanging from its origin down `drop` metres (its mouth at the bottom). */
const bellGeo = (/** @type {number} */ r, /** @type {number} */ drop, /** @type {number} */ hex) => [
  cyl(0.02, 0.02, drop - r * 1.2, 0, -(drop - r * 1.2) / 2, 0, IRON, {}, 5),
  cyl(r * 0.45, r, r * 1.2, 0, -drop + r * 0.6, 0, hex, {}, 12),
  ball(r * 0.25, 0, -drop - r * 0.1, 0, DARK),
];

/** @type {Record<string, Kind>} */
export const KINDS = {
  bell: {
    prompts: ['Ring the bell', 'Ring it again', 'Ring it hard'], touch: 'hop', solid: [[-0.5, 0, 0.12], [0.5, 0, 0.12]], seats: [], c: 0xc9a23a,
    build(c, mat) {
      const b = start();
      b.root.add(mesh([box(0.12, 1.7, 0.12, -0.5, 0.85, 0, WOOD), box(0.12, 1.7, 0.12, 0.5, 0.85, 0, WOOD), box(1.2, 0.12, 0.14, 0, 1.72, 0, DARK)], mat, 'bell-frame'));
      b.parts.bell = pivot(b.root, 0, 1.66, 0, mesh(bellGeo(0.2, 0.5, c), mat, 'bell'));
      return b;
    },
  },
  bells: {
    prompts: ['Play the bells', 'Play the next tune', 'Play them all'], touch: 'hop', solid: [[-1.1, 0, 0.12], [1.1, 0, 0.12]], seats: [], c: 0xd0a640,
    build(c, mat) {
      const b = start();
      b.root.add(mesh([box(0.1, 1.5, 0.1, -1.1, 0.75, 0, WOOD), box(0.1, 1.5, 0.1, 1.1, 0.75, 0, WOOD), box(2.4, 0.1, 0.12, 0, 1.5, 0, DARK)], mat, 'bells-frame'));
      for (let i = 0; i < 5; i++) b.parts[`b${i}`] = pivot(b.root, -0.8 + i * 0.4, 1.45, 0, mesh(bellGeo(0.15 - i * 0.015, 0.45 - i * 0.03, c), mat, `bells-${i}`));
      return b;
    },
  },
  chimes: {
    prompts: ['Bat the chimes', 'Bat them again', 'Give them a swipe'], touch: 'hop', solid: [[0, -0.35, 0.1]], seats: [], c: 0xb8c4cc,
    build(c, mat) {
      const b = start();
      b.root.add(mesh([box(0.1, 1.6, 0.1, 0, 0.8, -0.35, WOOD), box(0.08, 0.08, 0.5, 0, 1.58, -0.12, DARK), cyl(0.2, 0.2, 0.04, 0, 1.4, 0, DARK)], mat, 'chimes-frame'));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2, len = 0.55 - i * 0.05;
        b.parts[`t${i}`] = pivot(b.root, Math.cos(a) * 0.15, 1.38, Math.sin(a) * 0.15, mesh([cyl(0.025, 0.025, len, 0, -len / 2, 0, c, {}, 6)], mat, `chime-${i}`));
      }
      return b;
    },
  },
  drum: {
    prompts: ['Thump the drum', 'Thump it twice', 'Drum a roll'], touch: 'perch', solid: [[0, 0, 0.42]], seats: [[0, 0, 0.62]], c: 0xa0522d,
    build(c, mat) {
      const b = start();
      b.parts.body = pivot(b.root, 0, 0, 0, mesh([cyl(0.36, 0.4, 0.56, 0, 0.28, 0, c, {}, 14), cyl(0.37, 0.37, 0.03, 0, 0.58, 0, CLOTH, {}, 14), cyl(0.405, 0.405, 0.05, 0, 0.12, 0, DARK, {}, 14), cyl(0.385, 0.385, 0.05, 0, 0.46, 0, DARK, {}, 14)], mat, 'drum'));
      return b;
    },
  },
  pump: {
    prompts: ['Work the pump', 'Pump it harder', 'Make it splash'], touch: null, solid: [[0, 0, 0.2]], seats: [], c: 0x3f6f73,
    build(c, mat) {
      const b = start();
      b.root.add(mesh([cyl(0.1, 0.12, 1.0, 0, 0.5, 0, c), cyl(0.05, 0.05, 0.34, 0, 0.86, 0.17, c, { pitch: Math.PI / 2 }), cyl(0.3, 0.26, 0.24, 0, 0.12, 0.5, WOOD, {}, 12), cyl(0.27, 0.27, 0.02, 0, 0.22, 0.5, 0x6aa7c9, {}, 12)], mat, 'pump'));
      b.parts.handle = pivot(b.root, 0, 1.0, -0.05, mesh([box(0.05, 0.05, 0.6, 0, 0, -0.3, IRON, { pitch: -0.3 })], mat, 'pump-handle'));
      return b;
    },
  },
  windmill: {
    prompts: ['Spin the windmill', 'Spin it faster', 'Spin it the other way'], touch: null, solid: [[0, 0, 0.16]], seats: [], c: 0xd8d0c0,
    build(c, mat) {
      const b = start();
      b.root.add(mesh([cyl(0.06, 0.09, 1.8, 0, 0.9, 0, WOOD), box(0.2, 0.2, 0.36, 0, 1.85, -0.05, 0xa04a3a), box(0.04, 0.3, 0.5, 0, 1.9, -0.35, 0xa04a3a)], mat, 'windmill'));
      const sails = [0, 1, 2, 3].flatMap((i) => [box(0.05, 0.5, 0.02, 0, 0.3, 0, DARK, { roll: (i * Math.PI) / 2 }), box(0.16, 0.38, 0.015, 0.08, 0.34, 0.01, c, { roll: (i * Math.PI) / 2 })]);
      b.parts.rotor = pivot(b.root, 0, 1.85, 0.16, mesh(sails, mat, 'windmill-sails'));
      return b;
    },
  },
  swing: {
    prompts: ['Push the swing', 'Push it higher', 'Let it slow'], touch: 'perch', solid: [[-0.75, 0, 0.12], [0.75, 0, 0.12]], seats: [[0, 0, 0.5]], c: 0x8a6440,
    build(c, mat) {
      const b = start();
      b.root.add(mesh([box(0.12, 1.75, 0.12, -0.75, 0.87, 0, WOOD), box(0.12, 1.75, 0.12, 0.75, 0.87, 0, WOOD), box(1.7, 0.12, 0.14, 0, 1.75, 0, DARK)], mat, 'swing-frame'));
      b.parts.seat = pivot(b.root, 0, 1.7, 0, mesh([box(0.02, 1.25, 0.02, -0.3, -0.62, 0, ROPE), box(0.02, 1.25, 0.02, 0.3, -0.62, 0, ROPE), box(0.7, 0.06, 0.4, 0, -1.25, 0, c)], mat, 'swing-seat'));
      return b;
    },
  },
  seesaw: {
    prompts: ['Tip the plank', 'Tip it back', 'Bounce the plank'], touch: 'perch', solid: [[0, 0, 0.2]], seats: [[-1.15, 0, 0.42], [1.15, 0, 0.42]], c: 0x9a7a4a,
    build(c, mat) {
      const b = start();
      b.root.add(mesh([box(0.3, 0.3, 0.4, 0, 0.15, 0, DARK)], mat, 'seesaw-block'));
      b.parts.plank = pivot(b.root, 0, 0.33, 0, mesh([box(2.6, 0.07, 0.36, 0, 0, 0, c), box(0.36, 0.05, 0.4, -1.15, 0.05, 0, 0xb04a3a), box(0.36, 0.05, 0.4, 1.15, 0.05, 0, 0x3a6ab0)], mat, 'seesaw-plank'));
      return b;
    },
  },
  awning: {
    prompts: ['Shake the awning', 'Shake it again', 'Give it a bounce'], touch: 'perch', solid: [[-0.8, -0.5, 0.08], [0.8, -0.5, 0.08], [-0.8, 0.5, 0.08], [0.8, 0.5, 0.08]], seats: [[0, 0, 0.95]], c: 0xc24a3a,
    build(c, mat) {
      const b = start();
      b.root.add(mesh([-0.8, 0.8].flatMap((x) => [-0.5, 0.5].map((z) => cyl(0.04, 0.04, 0.9, x, 0.45, z, WOOD, {}, 6))), mat, 'awning-poles'));
      const stripes = [0, 1, 2, 3, 4].map((i) => box(0.36, 0.04, 1.1, -0.72 + i * 0.36, 0, 0, i % 2 ? CLOTH : c));
      b.parts.top = pivot(b.root, 0, 0.92, 0, mesh(stripes, mat, 'awning-top'));
      return b;
    },
  },
  branch: {
    prompts: ['Shake the branch', 'Shake it again', 'Give it a bounce'], touch: 'perch', solid: [[-0.9, 0, 0.35]], seats: [[0.5, 0, 0.75]], c: 0x6f8a3a,
    build(c, mat) {
      const b = start();
      b.root.add(mesh([cyl(0.3, 0.38, 0.6, -0.9, 0.3, 0, DARK, {}, 9)], mat, 'branch-stump'));
      b.parts.bough = pivot(b.root, -0.9, 0.5, 0, mesh([cyl(0.07, 0.12, 1.8, 0.9, 0.12, 0, WOOD, { roll: Math.PI / 2 - 0.12 }, 7), ball(0.35, 1.6, 0.35, 0.1, c, { sy: 0.6 }), ball(0.28, 1.2, 0.4, -0.2, c, { sy: 0.6 })], mat, 'branch'));
      return b;
    },
  },
  pulley: {
    prompts: ['Pull the rope', 'Let it down', 'Haul it up'], touch: null, solid: [[0, 0, 0.14]], seats: [], c: 0xb08850,
    build(c, mat) {
      const b = start();
      b.root.add(mesh([box(0.14, 2.5, 0.14, 0, 1.25, 0, WOOD), box(0.1, 0.1, 0.8, 0, 2.45, 0.35, DARK), cyl(0.1, 0.1, 0.05, 0, 2.38, 0.7, IRON, { roll: Math.PI / 2 }, 10)], mat, 'pulley'));
      b.parts.rope = pivot(b.root, 0, 2.3, 0.7, mesh([box(0.02, 1, 0.02, 0, -0.5, 0, ROPE)], mat, 'pulley-rope'));
      b.parts.basket = pivot(b.root, 0, 0, 0.7, mesh([cyl(0.24, 0.18, 0.3, 0, 0.15, 0, c, {}, 10), box(0.02, 0.2, 0.02, -0.16, 0.38, 0, ROPE, { roll: -0.5 }), box(0.02, 0.2, 0.02, 0.16, 0.38, 0, ROPE, { roll: 0.5 })], mat, 'pulley-basket'));
      b.parts.fish = pivot(b.parts.basket, 0, 0.32, 0, mesh([ball(0.08, 0, 0, 0, 0x9ab0c8, { sx: 2, sy: 0.8 }), box(0.06, 0.1, 0.02, 0.18, 0, 0, 0x9ab0c8)], mat, 'pulley-fish'));
      b.parts.fish.visible = false;
      return b;
    },
  },
  ball: {
    prompts: ['Bat the ball', 'Bat it again', 'Give it a big bat'], touch: 'bump', solid: [], seats: [], c: 0xd04a4a,
    build(c, mat) {
      const b = start();
      b.parts.ball = pivot(b.root, 0, 0.2, 0, mesh([ball(0.2, 0, 0, 0, c), cyl(0.205, 0.205, 0.06, 0, 0, 0, CLOTH, {}, 12)], mat, 'ball'));
      return b;
    },
  },
  pile: {
    prompts: ['Jump in the pile', 'Jump in again', 'Scatter it'], touch: 'walk', solid: [], seats: [], c: 0xc89a3a,
    build(c, mat) {
      const b = start();
      const lumps = [[0, 0, 0.55], [0.5, 0.2, 0.4], [-0.45, 0.15, 0.42], [0.1, -0.45, 0.4], [-0.2, 0.5, 0.35]].map(([x, z, r], i) => ball(r, x, r * 0.35, z, i % 2 ? c : c - 0x101008, { sy: 0.55 }));
      b.parts.pile = pivot(b.root, 0, 0, 0, mesh(lumps, mat, 'pile'));
      return b;
    },
  },
  stones: {
    prompts: ['Hop the stones', 'Play the stones', 'Play them back'], touch: 'step', solid: [], seats: [], c: 0x8c8c86,
    build(c, mat, p) {
      const b = start();
      for (const [i, [x, z]] of (p.steps ?? STONE_STEPS).entries()) b.parts[`s${i}`] = pivot(b.root, x, 0, z, mesh([cyl(0.34, 0.38, 0.12, 0, 0.06, 0, i % 2 ? c : c + 0x0a0a08, {}, 9)], mat, `stone-${i}`));
      return b;
    },
  },
  lid: {
    prompts: ['Lift the lid', 'Look again', 'Peek once more'], touch: null, solid: [[0, 0, 0.38]], seats: [], c: 0xc08a4a,
    build(c, mat) {
      const b = start();
      b.root.add(mesh([cyl(0.34, 0.3, 0.55, 0, 0.275, 0, c, {}, 12), cyl(0.35, 0.35, 0.04, 0, 0.2, 0, DARK, {}, 12)], mat, 'lid-basket'));
      b.parts.lid = pivot(b.root, 0, 0.56, -0.34, mesh([cyl(0.36, 0.36, 0.05, 0, 0.02, 0.34, DARK, {}, 12), ball(0.06, 0, 0.08, 0.34, c)], mat, 'lid'));
      b.parts.s0 = pivot(b.root, 0, 0.5, 0, mesh([ball(0.08, 0, 0.12, 0, 0xf0c040), ...[0, 1, 2, 3, 4].map((i) => ball(0.07, Math.cos(i * 1.256) * 0.11, 0.12, Math.sin(i * 1.256) * 0.11, 0xe05a8a)), cyl(0.012, 0.012, 0.2, 0, 0, 0, 0x4a8a3a, {}, 4)], mat, 'lid-flower'));
      b.parts.s1 = pivot(b.root, 0, 0.5, 0, mesh([ball(0.1, 0, 0.1, 0, 0x6a8ac8), ball(0.06, 0, 0.2, 0.07, 0x6a8ac8), box(0.03, 0.02, 0.06, 0, 0.2, 0.14, 0xf0a030)], mat, 'lid-bird'));
      b.parts.s0.visible = b.parts.s1.visible = false;
      return b;
    },
  },
  lamp: {
    prompts: ['Light the lamp', 'Change its glow', 'Put it out'], touch: null, solid: [[0, 0, 0.14]], seats: [], c: 0x3a3a3a,
    build(c, mat) {
      const b = start();
      b.root.add(mesh([cyl(0.05, 0.08, 1.5, 0, 0.75, 0, c, {}, 8), cyl(0.18, 0.14, 0.06, 0, 1.52, 0, c, {}, 8), cyl(0.04, 0.16, 0.14, 0, 1.95, 0, c, {}, 8)], mat, 'lamp'));
      b.glow = new THREE.MeshBasicMaterial({ color: 0x5a5040 });
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.34, 8), b.glow);
      glass.name = 'lively:play:lamp-glass';
      b.parts.glass = pivot(b.root, 0, 1.72, 0, glass);
      return b;
    },
  },
  kite: {
    prompts: ['Tug the kite', 'Tug it again', 'Make it loop'], touch: null, solid: [[0, 0, 0.14]], seats: [], c: 0xe0503a,
    build(c, mat) {
      const b = start();
      b.root.add(mesh([box(0.12, 0.6, 0.12, 0, 0.3, 0, WOOD), cyl(0.08, 0.08, 0.16, 0, 0.5, 0, ROPE, { roll: Math.PI / 2 }, 8)], mat, 'kite-post'));
      const kite = new THREE.Group();
      kite.add(mesh([box(0.5, 0.7, 0.02, 0, 0, 0, c, { roll: Math.PI / 4, sx: 0.8 }), box(0.02, 0.9, 0.025, 0, 0, 0, DARK), box(0.03, 0.03, 0.03, 0, -0.55, 0, 0xf0d040), box(0.03, 0.03, 0.03, 0, -0.75, 0, 0x40a0e0)], mat, 'kite'));
      b.parts.kite = pivot(b.root, 0, 4, 2.5, kite);
      const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
      b.line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xeeeeee }));
      b.line.frustumCulled = false;
      b.root.add(b.line);
      return b;
    },
  },
  telescope: {
    prompts: ['Look through it', 'Look somewhere else', 'Look again'], touch: null, solid: [[0, 0, 0.32]], seats: [], c: 0xb08a3a,
    build(c, mat) {
      const b = start();
      b.root.add(mesh([-1, 0, 1].map((i) => box(0.05, 1.05, 0.05, Math.sin(i * 2.1) * 0.22, 0.5, Math.cos(i * 2.1) * 0.22, DARK, { pitch: Math.cos(i * 2.1) * 0.2, roll: -Math.sin(i * 2.1) * 0.2 })), mat, 'scope-legs'));
      b.parts.tube = pivot(b.root, 0, 1.05, 0, mesh([cyl(0.06, 0.09, 0.8, 0, 0, 0.1, c, { pitch: Math.PI / 2 }, 10), cyl(0.1, 0.1, 0.06, 0, 0, 0.5, DARK, { pitch: Math.PI / 2 }, 10)], mat, 'scope-tube'));
      return b;
    },
  },
};

/** Where stepping stones lie when the plan does not say: five in a gentle curve, 0.9 m apart, along +z. */
export const STONE_STEPS = Object.freeze(/** @type {[number, number][]} */ ([[0, 0], [0.3, 0.9], [0.2, 1.8], [-0.2, 2.7], [-0.3, 3.6]]));

/** Every plaything kind, for the tests and the docs. */
export const PLAY_KINDS = Object.freeze(Object.keys(KINDS));
