// The walk animals' shapes (src/critters.js builds the rest): rounded bodies instead of bare boxes and balls. Lazy: it
// rides with game/walkcritters.js and hands its builders to critters.js, so start-up carries none of it.
// Each animal is one mesh (two for the squirrel's kin: body and tail), vertex-coloured, facing -z, feet on y = 0.
// The shapes are made once and shared by every animal of a kind; nothing is rolled, so every device draws the same.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from './render/materials.js';
import { useCritterModels } from './critters.js';

/** @typedef {THREE.BufferGeometry} Geo */

const V = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => new THREE.Vector3(x, y, z);
const EYE = 0x14100e;

function paint(/** @type {Geo} */ g, /** @type {number} */ color) {
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
}

/** A smooth egg: radii (rx, ry, rz) at (x, y, z), tipped by `tilt` about x. */
function egg(/** @type {number} */ color, /** @type {number[]} */ [rx, ry, rz], /** @type {number[]} */ [x, y, z], tilt = 0, seg = 8) {
  const g = new THREE.SphereGeometry(1, seg, Math.max(4, Math.round(seg * 0.7)));
  g.scale(rx, ry, rz).rotateX(tilt).translate(x, y, z);
  return paint(g, color);
}

/** A round limb from a to b, `r0` thick at a and `r1` at b, with rounded ends. */
function limb(/** @type {number} */ color, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ r0, r1 = r0) {
  const from = V(a[0], a[1], a[2]), to = V(b[0], b[1], b[2]), dir = to.clone().sub(from), len = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, 5, 1, true);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.normalize()));
  g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return [paint(g, color), egg(color, [r0, r0, r0], a, 0, 5), egg(color, [r1, r1, r1], b, 0, 5)];
}

/** A pointed ear or beak: a cone `h` tall at (x, y, z), leaned by rx and rz. */
function tip(/** @type {number} */ color, /** @type {number} */ r, /** @type {number} */ h, /** @type {number[]} */ [x, y, z], rx = 0, rz = 0) {
  return paint(new THREE.ConeGeometry(r, h, 6).rotateX(rx).rotateZ(rz).translate(x, y, z), color);
}

/** A tapering tail along `points`: radii[i] at points[i], smooth between. */
function sweep(/** @type {number} */ color, /** @type {number[][]} */ points, /** @type {number[]} */ radii, steps = 14, round = 8) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => V(p[0], p[1], p[2])));
  const g = new THREE.TubeGeometry(curve, steps, 1, round, false);
  const pos = g.attributes.position, c = V(0, 0, 0), v = V(0, 0, 0);
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, k = u * (radii.length - 1), j = Math.min(radii.length - 2, Math.floor(k));
    const r = radii[j] + (radii[j + 1] - radii[j]) * (k - j);
    curve.getPointAt(u, c);
    for (let s = 0; s <= round; s++) {
      const n = i * (round + 1) + s;
      v.fromBufferAttribute(pos, n).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(n, v.x, v.y, v.z);
    }
  }
  const end = points[points.length - 1], r = radii[radii.length - 1];
  return [paint(g, color), egg(color, [r, r, r], end, 0, 6)];
}

const pair = (/** @type {(side: number) => (Geo | Geo[])} */ make) => [make(-1), make(1)].flat();
const eyes = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r) => pair((s) => egg(EYE, [r, r, r], [s * x, y, z], 0, 6));

/** @type {Map<string, Geo>} */ const made = new Map();
function shared(/** @type {string} */ key, /** @type {() => (Geo | Geo[])[]} */ parts) {
  let g = made.get(key);
  if (!g) made.set(key, (g = /** @type {Geo} */ (mergeGeometries(parts().flat()))));
  return g;
}
const mesh = (/** @type {Geo} */ g) => new THREE.Mesh(g, litMaterial(0xffffff, { vertexColors: true }));

// ---- the squirrel, mouse and rat: they sit when still and bound when they move ----------------------
const KIN = {
  squirrel: { s: 1, fur: 0xa9602c, belly: 0xf0d9b4, ear: 0xc9855a, paw: 0x7c4520, tail: 0xc4763a },
  mouse: { s: 0.5, fur: 0x8f8d96, belly: 0xd9d4d6, ear: 0xe0a4a8, paw: 0xd99c9c, tail: 0xc99496 },
  rat: { s: 0.75, fur: 0x655c55, belly: 0xb6aa9c, ear: 0xc48f8e, paw: 0xc99a94, tail: 0xb58a86 },
};

function kinHead(/** @type {typeof KIN.squirrel} */ k, /** @type {number} */ y, /** @type {number} */ z, /** @type {boolean} */ squirrel) {
  return [
    egg(k.fur, [0.05, 0.048, 0.056], [0, y, z]),
    egg(k.belly, [0.032, 0.025, 0.034], [0, y - 0.017, z - 0.038], 0, 8),
    egg(0x3a2420, [0.01, 0.009, 0.009], [0, y - 0.004, z - 0.072], 0, 6),
    ...eyes(0.036, y + 0.01, z - 0.032, 0.0105),
    ...pair((s) => (squirrel
      ? [tip(k.fur, 0.019, 0.055, [s * 0.03, y + 0.058, z + 0.008], 0, -s * 0.22), tip(k.ear, 0.01, 0.03, [s * 0.03, y + 0.05, z - 0.004], 0, -s * 0.22)]
      : [egg(k.fur, [0.032, 0.032, 0.009], [s * 0.042, y + 0.045, z + 0.008], 0, 8), egg(k.ear, [0.022, 0.022, 0.006], [s * 0.042, y + 0.045, z], 0, 8)])),
  ];
}

function kinBody(/** @type {keyof typeof KIN} */ type, /** @type {'sit' | 'run'} */ pose) {
  const k = KIN[type], squirrel = type === 'squirrel';
  const head = pose === 'sit' ? [0.205, -0.045] : [0.135, -0.12];
  const parts = pose === 'sit' ? [
    egg(k.fur, [0.068, 0.095, 0.07], [0, 0.105, 0.015], 0.18),
    egg(k.belly, [0.046, 0.072, 0.036], [0, 0.11, -0.035], 0.18),
    pair((s) => [
      egg(k.fur, [0.036, 0.052, 0.062], [s * 0.052, 0.056, 0.022]), // haunch
      egg(k.paw, [0.02, 0.014, 0.046], [s * 0.052, 0.014, -0.028], 0, 8), // hind foot
      limb(k.fur, [s * 0.046, 0.135, -0.025], [s * 0.018, 0.105, -0.078], 0.019, 0.013),
      egg(k.paw, [0.013, 0.012, 0.016], [s * 0.016, 0.103, -0.086], 0, 6), // paws together
    ].flat()),
  ] : [
    egg(k.fur, [0.062, 0.062, 0.112], [0, 0.095, 0]),
    egg(k.belly, [0.044, 0.036, 0.085], [0, 0.068, -0.008]),
    pair((s) => [
      egg(k.fur, [0.032, 0.044, 0.048], [s * 0.046, 0.082, 0.062]),
      limb(k.paw, [s * 0.048, 0.062, 0.07], [s * 0.05, 0.012, 0.045], 0.018, 0.012),
      egg(k.paw, [0.018, 0.012, 0.034], [s * 0.05, 0.012, 0.032], 0, 6),
      limb(k.fur, [s * 0.036, 0.085, -0.065], [s * 0.04, 0.014, -0.098], 0.019, 0.012),
      egg(k.paw, [0.015, 0.012, 0.022], [s * 0.04, 0.012, -0.107], 0, 6),
    ].flat()),
  ];
  return [...parts, ...kinHead(k, head[0], head[1], squirrel)];
}

// The squirrel's tail is big and curls up over its back; the mouse's and rat's are long, thin and bare.
function kinTail(/** @type {keyof typeof KIN} */ type) {
  const k = KIN[type];
  if (type === 'squirrel') {
    return [
      sweep(k.tail, [[0, 0.07, 0.075], [0, 0.07, 0.155], [0, 0.17, 0.2], [0, 0.285, 0.155], [0, 0.315, 0.075], [0, 0.275, 0.045]], [0.022, 0.055, 0.074, 0.068, 0.045, 0.02], 18, 9),
      sweep(0xe9bd86, [[0, 0.2, 0.235], [0, 0.31, 0.19], [0, 0.368, 0.1], [0, 0.325, 0.045]], [0.012, 0.026, 0.02, 0.008], 10, 6),
    ];
  }
  const long = type === 'rat' ? 0.32 : 0.22;
  return [sweep(k.tail, [[0, 0.07, 0.09], [0, 0.02, 0.15], [0.04, 0.012, 0.15 + long * 0.5], [-0.015, 0.03, 0.15 + long]], [0.017, 0.011, 0.008, 0.004], 16, 6)];
}

const ROOT = [0.07, 0.08]; // where a tail joins (y, z)
function kin(/** @type {keyof typeof KIN} */ type) {
  return (/** @type {THREE.Group} */ g) => {
    const { s } = KIN[type];
    const sit = shared(`${type}:sit`, () => kinBody(type, 'sit')), run = shared(`${type}:run`, () => kinBody(type, 'run'));
    const body = mesh(sit), tail = mesh(shared(`${type}:tail`, () => kinTail(type).flat().map((p) => p.translate(0, -ROOT[0], -ROOT[1]))));
    tail.position.set(0, ROOT[0] * s, ROOT[1] * s); // it swings from the rump
    body.scale.setScalar(s);
    tail.scale.setScalar(s);
    const turn = new THREE.Group(); // turned to face the way it goes (the animal's own group is gameplay's: it never turns)
    turn.add(body, tail);
    g.add(turn);
    // moving: stretched out and bounding; still: up on its haunches, paws together
    const pose = (g.userData.pose = (/** @type {boolean} */ moving, /** @type {number} */ t) => {
      body.geometry = moving ? run : sit;
      const beat = moving ? Math.sin(t * 17) : 0;
      body.rotation.x = beat * 0.13;
      tail.rotation.x = moving ? 0.12 + beat * 0.16 : Math.sin(t * 2.3) * 0.05;
      body.position.y = Math.abs(beat) * 0.035 * s;
      tail.position.y = ROOT[0] * s + body.position.y;
    });
    facing(g, turn, pose);
    pose(false, 0);
  };
}

// A walk animal turns to face the way it goes (they all face -z), and one with a pose is told whether it is going.
function facing(/** @type {THREE.Group} */ g, /** @type {THREE.Object3D} */ turn, /** @type {((moving: boolean, t: number) => void) | null} */ pose) {
  g.userData.walk = (/** @type {number} */ dx, /** @type {number} */ dz, /** @type {number} */ dt, /** @type {number} */ t) => {
    const moving = Math.hypot(dx, dz) > 0.6 * dt; // (slow, at a patrol's turn or a startle, a squirrel sits up)
    if (moving) turn.rotation.y = Math.atan2(dx, dz) + Math.PI;
    pose?.(moving, t);
  };
}

// ---- the others -------------------------------------------------------------------------------------
const rabbit = () => {
  const fur = 0xa08a6a, pale = 0xefe8da;
  return [
    egg(fur, [0.082, 0.08, 0.12], [0, 0.105, 0.035], -0.15),
    egg(pale, [0.055, 0.05, 0.07], [0, 0.08, -0.025]),
    egg(fur, [0.058, 0.056, 0.064], [0, 0.185, -0.105]),
    egg(pale, [0.036, 0.026, 0.032], [0, 0.165, -0.15], 0, 8),
    egg(0xd98a8e, [0.01, 0.008, 0.008], [0, 0.178, -0.18], 0, 6),
    eyes(0.043, 0.2, -0.137, 0.01),
    pair((s) => [
      egg(fur, [0.022, 0.068, 0.012], [s * 0.028, 0.274, -0.09], 0.18, 8),
      egg(0xe3b0a8, [0.012, 0.05, 0.006], [s * 0.028, 0.272, -0.101], 0.18, 6),
      egg(fur, [0.036, 0.056, 0.068], [s * 0.064, 0.07, 0.07]),
      egg(fur, [0.022, 0.016, 0.062], [s * 0.064, 0.016, 0.035], 0, 8),
      limb(fur, [s * 0.032, 0.09, -0.06], [s * 0.034, 0.016, -0.088], 0.019, 0.015),
    ].flat()),
    egg(0xfbf8f2, [0.038, 0.038, 0.034], [0, 0.125, 0.158]),
  ];
};

const frog = () => {
  const green = 0x5f9438, dark = 0x3f6e2a, pale = 0xd9dc8e;
  return [
    egg(green, [0.082, 0.048, 0.095], [0, 0.062, 0.008], 0.22),
    egg(green, [0.07, 0.036, 0.055], [0, 0.082, -0.065]),
    egg(pale, [0.06, 0.03, 0.07], [0, 0.046, -0.025], 0.2),
    egg(pale, [0.054, 0.012, 0.03], [0, 0.065, -0.098], 0, 8),
    pair((s) => [
      egg(green, [0.027, 0.027, 0.027], [s * 0.042, 0.116, -0.058], 0, 8),
      egg(0xf2d24a, [0.016, 0.017, 0.014], [s * 0.05, 0.12, -0.076], 0, 6),
      egg(EYE, [0.008, 0.01, 0.007], [s * 0.054, 0.121, -0.087], 0, 6),
      egg(dark, [0.012, 0.008, 0.012], [s * 0.03, 0.105, 0.035], 0, 6),
      limb(dark, [s * 0.062, 0.05, 0.04], [s * 0.125, 0.055, -0.01], 0.026, 0.017),
      limb(green, [s * 0.125, 0.055, -0.01], [s * 0.115, 0.012, 0.065], 0.017, 0.011),
      egg(dark, [0.022, 0.006, 0.034], [s * 0.128, 0.008, 0.045], 0, 6),
      limb(green, [s * 0.05, 0.058, -0.052], [s * 0.07, 0.01, -0.085], 0.015, 0.01),
      egg(dark, [0.018, 0.006, 0.018], [s * 0.074, 0.007, -0.096], 0, 6),
    ].flat()),
  ];
};

const songbird = () => {
  const back = 0x8a5434, wing = 0x5f3a26, breast = 0xe38b4e, beak = 0xf2a04e;
  return [
    egg(back, [0.066, 0.064, 0.084], [0, 0.098, 0.008], 0.35),
    egg(breast, [0.052, 0.05, 0.056], [0, 0.086, -0.03]),
    egg(back, [0.048, 0.047, 0.048], [0, 0.17, -0.052]),
    tip(beak, 0.017, 0.05, [0, 0.165, -0.114], -Math.PI / 2),
    eyes(0.035, 0.18, -0.08, 0.009),
    pair((s) => [
      egg(wing, [0.016, 0.037, 0.072], [s * 0.063, 0.103, 0.03], 0.4, 8),
      limb(0xb06a30, [s * 0.026, 0.05, 0.004], [s * 0.028, 0.006, -0.004], 0.006),
      egg(0xb06a30, [0.01, 0.005, 0.022], [s * 0.028, 0.005, -0.012], 0, 6),
    ].flat()),
    sweep(wing, [[0, 0.1, 0.065], [0, 0.122, 0.13], [0, 0.14, 0.17]], [0.026, 0.02, 0.012], 6, 5),
  ];
};

const crab = () => {
  const shell = 0xe06848, leg = 0xb94a34, pale = 0xf4a78a;
  return [
    egg(shell, [0.108, 0.05, 0.078], [0, 0.072, 0], 0, 12),
    egg(pale, [0.082, 0.03, 0.06], [0, 0.054, -0.006]),
    pair((s) => [
      limb(shell, [s * 0.025, 0.098, -0.055], [s * 0.032, 0.135, -0.065], 0.007),
      egg(0xffffff, [0.015, 0.015, 0.015], [s * 0.033, 0.145, -0.067], 0, 8),
      egg(EYE, [0.008, 0.009, 0.006], [s * 0.033, 0.147, -0.08], 0, 6),
      limb(leg, [s * 0.085, 0.07, -0.035], [s * 0.145, 0.082, -0.075], 0.017, 0.014),
      egg(shell, [0.034, 0.03, 0.036], [s * 0.15, 0.09, -0.1], 0, 8),
      tip(shell, 0.013, 0.045, [s * 0.133, 0.1, -0.137], -Math.PI / 2),
      tip(pale, 0.01, 0.036, [s * 0.164, 0.082, -0.133], -Math.PI / 2),
      ...[-0.02, 0.018, 0.052].flatMap((z) => [limb(leg, [s * 0.085, 0.062, z], [s * 0.14, 0.07, z * 1.3], 0.012, 0.009), limb(leg, [s * 0.14, 0.07, z * 1.3], [s * 0.17, 0.008, z * 1.6], 0.009, 0.005)].flat()),
    ].flat()),
  ];
};

const goat = () => {
  const coat = 0xdcd8d0, shade = 0xc2bcb2, horn = 0x6a6258, hoof = 0x4a4238;
  return [
    egg(coat, [0.17, 0.2, 0.34], [0, 0.52, 0.02], 0, 12),
    egg(shade, [0.14, 0.13, 0.26], [0, 0.43, 0.02]),
    limb(coat, [0, 0.58, -0.23], [0, 0.75, -0.37], 0.1, 0.07),
    egg(coat, [0.085, 0.09, 0.11], [0, 0.775, -0.4]),
    egg(shade, [0.056, 0.058, 0.09], [0, 0.735, -0.49], 0.35),
    egg(0x3c3430, [0.028, 0.018, 0.015], [0, 0.72, -0.575], 0, 8),
    eyes(0.072, 0.8, -0.455, 0.015),
    tip(shade, 0.026, 0.11, [0, 0.655, -0.475], Math.PI),
    pair((s) => [
      egg(shade, [0.07, 0.022, 0.032], [s * 0.125, 0.785, -0.375], 0, 8),
      sweep(horn, [[s * 0.04, 0.845, -0.39], [s * 0.065, 0.93, -0.34], [s * 0.085, 0.935, -0.25]], [0.026, 0.017, 0.006], 8, 6),
      ...[-0.22, 0.24].flatMap((z) => [
        limb(coat, [s * 0.105, 0.47, z], [s * 0.11, 0.24, z + (z > 0 ? 0.04 : -0.01)], 0.062, 0.032),
        limb(shade, [s * 0.11, 0.24, z + (z > 0 ? 0.04 : -0.01)], [s * 0.11, 0.045, z], 0.032, 0.026),
        egg(hoof, [0.036, 0.03, 0.044], [s * 0.11, 0.028, z - 0.008], 0, 8),
      ].flat()),
    ].flat()),
    sweep(coat, [[0, 0.62, 0.32], [0, 0.69, 0.39], [0, 0.72, 0.4]], [0.04, 0.026, 0.012], 6, 6),
  ];
};

const butterfly = () => {
  const color = 0xe070b0;
  return [
    pair((s) => [
      egg(color, [0.079, 0.01, 0.06], [s * 0.05, 0, 0], 0, 6),
    ].flat()),
    egg(0x4a3a26, [0.012, 0.012, 0.016], [0, 0, 0], 0, 6),
  ];
};

// (turns false: a crab goes sideways, so it keeps facing the way it was)
const one = (/** @type {string} */ name, /** @type {() => (Geo | Geo[])[]} */ parts, turns = true) => (/** @type {THREE.Group} */ g) => {
  const m = mesh(shared(name, parts));
  g.add(m);
  if (turns) facing(g, m, null);
};

useCritterModels({
  squirrel: kin('squirrel'),
  mouse: kin('mouse'),
  rat: kin('rat'),
  rabbit: one('rabbit', rabbit),
  frog: one('frog', frog),
  bird: one('bird', songbird),
  crab: one('crab', crab, false),
  goat: one('goat', goat),
  butterfly: one('butterfly', butterfly),
});
