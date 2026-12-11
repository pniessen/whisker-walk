// The 3-D loading screen's butterfly (ending 'fly'): its shape, colours and flight (all pure functions of the clock). Its own frame: x to its right, y toward its head, z up off its back.
// The wings lie flat in x-y at rest and each turns on a hinge along the body (y), so they fold and open in depth.
import * as THREE from 'three';

const V = (/** @type {number} */ x, /** @type {number} */ y, z = 0) => new THREE.Vector3(x, y, z);

// The right wings' outlines, metres. A step is [x, y] (straight), or [controlX, controlY, x, y] (a curve).
const FORE = Object.freeze({
  start: [0.006, 0.022],
  steps: [[0.05, 0.14, 0.145, 0.15], [0.19, 0.155, 0.185, 0.115], [0.195, 0.09, 0.165, 0.078], [0.183, 0.052, 0.147, 0.047], [0.157, 0.018, 0.12, 0.02], [0.065, 0.012, 0.006, 0.002]],
});
const HIND = Object.freeze({
  start: [0.006, 0.004],
  steps: [[0.07, 0.022, 0.125, -0.012], [0.155, -0.035, 0.13, -0.06], [0.147, -0.09, 0.11, -0.092], [0.11, -0.125, 0.075, -0.113], [0.053, -0.14, 0.033, -0.108], [0.008, -0.075, 0.006, -0.022]],
});

/** @param {typeof FORE} o @returns {THREE.Vector2[]} the closed outline, root first */
function outline(o) {
  const s = new THREE.Shape();
  s.moveTo(o.start[0], o.start[1]);
  for (const p of o.steps) { if (p.length === 4) s.quadraticCurveTo(p[0], p[1], p[2], p[3]); else s.lineTo(p[0], p[1]); }
  return s.getPoints(7);
}

// Each wing's colours from its root outwards, its spots [x, y, radius, colour] and which outline points a vein runs to.
const EDGE = 0x4a2038, CREAM = 0xfff0d0, VEIN = 0xb4603a;
const PAINT = Object.freeze([
  { from: 0xffe58f, mid: 0xffb038, to: 0xe9622c, veins: [8, 13, 19, 25], spots: [[0.163, 0.137, 0.0085, CREAM], [0.176, 0.112, 0.0058, CREAM], [0.158, 0.088, 0.0048, CREAM], [0.136, 0.057, 0.0044, CREAM], [0.108, 0.108, 0.0075, 0xfff6c8]] },
  { from: 0xffe0a0, mid: 0xff9a5c, to: 0xd2517a, veins: [7, 14, 22, 30], spots: [[0.082, -0.075, 0.021, EDGE], [0.082, -0.075, 0.0132, 0x58b6c4], [0.087, -0.07, 0.0048, CREAM], [0.122, -0.036, 0.0048, CREAM], [0.052, -0.114, 0.0045, CREAM]] },
]);

/**
 * One wing as a single flat mesh, coloured by vertex: a soft gradient out from the root, a dark edge that thins to nothing at the root,
 * a few veins and spots. The veins and spots lie a hair to both sides, so they show from above and below.
 * @param {typeof FORE} o @param {typeof PAINT[number]} paint
 */
function wingGeometry(o, paint) {
  const pts = outline(o), n = pts.length;
  const root = pts[0];
  const mid = pts.reduce((m, p) => m.add(p), new THREE.Vector2()).divideScalar(n);
  const far = Math.max(...pts.map((p) => p.distanceTo(root)));
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const c = new THREE.Color(), c2 = new THREE.Color();
  const shade = (/** @type {THREE.Vector2} */ p) => {
    const u = Math.min(1, p.distanceTo(root) / far);
    return u < 0.55 ? c.set(paint.from).lerp(c2.set(paint.mid), u / 0.55).getHex() : c.set(paint.mid).lerp(c2.set(paint.to), (u - 0.55) / 0.45).getHex();
  };
  /** @param {[THREE.Vector2, number][]} tri @param {number} z */
  const face = (tri, z) => { for (const [p, hex] of tri) { pos.push(p.x, p.y, z); c.set(hex); col.push(c.r, c.g, c.b); } };
  // the inner outline: the outline drawn in toward the middle, by more the further out it is
  const inner = pts.map((p) => p.clone().lerp(mid, 0.2 * Math.min(1, p.distanceTo(root) / (0.45 * far))));
  const half = inner.map((p) => p.clone().lerp(mid, 0.45));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    face([[mid, shade(mid)], [half[i], shade(half[i])], [half[j], shade(half[j])]], 0);
    face([[half[i], shade(half[i])], [inner[i], shade(inner[i])], [inner[j], shade(inner[j])]], 0);
    face([[half[i], shade(half[i])], [inner[j], shade(inner[j])], [half[j], shade(half[j])]], 0);
    face([[inner[i], EDGE], [pts[i], EDGE], [pts[j], EDGE]], 0);
    face([[inner[i], EDGE], [pts[j], EDGE], [inner[j], EDGE]], 0);
  }
  for (const z of [0.0006, -0.0006]) {
    for (const i of paint.veins) {
      const end = inner[i % n], across = new THREE.Vector2(root.y - end.y, end.x - root.x).setLength(0.0019);
      face([[root.clone().add(across), VEIN], [end, VEIN], [root.clone().sub(across), VEIN]], z);
    }
    for (const [x, y, r, hex] of paint.spots) {
      const at = new THREE.Vector2(x, y), ring = Array.from({ length: 13 }, (_, k) => new THREE.Vector2(x + r * Math.cos(k * Math.PI / 6), y + r * Math.sin(k * Math.PI / 6)));
      for (let k = 0; k < 12; k++) face([[at, hex], [ring[k], hex], [ring[k + 1], hex]], z * (r > 0.015 ? 1.5 : r > 0.01 ? 2 : r < 0.005 ? 2.5 : 2));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** A slim body (head, thorax, long abdomen) and two antennae that curl at the tip. */
function body() {
  const g = new THREE.Group();
  const dark = new THREE.MeshLambertMaterial({ color: 0x5a3348 });
  const ball = new THREE.SphereGeometry(1, 10, 8);
  for (const [y, rx, ry] of [[0.045, 0.014, 0.015], [0.014, 0.014, 0.027], [-0.048, 0.0105, 0.055]]) {
    const m = new THREE.Mesh(ball, dark);
    m.position.set(0, y, 0.004); m.scale.set(rx, ry, rx);
    g.add(m);
  }
  const light = new THREE.MeshBasicMaterial({ color: 0xe9cf9f });
  const knob = new THREE.SphereGeometry(0.0062, 8, 6);
  for (const side of [-1, 1]) {
    // out, up, and round into a curl
    const pts = [V(side * 0.006, 0.055, 0.006), V(side * 0.022, 0.1, 0.014), V(side * 0.042, 0.128, 0.02), V(side * 0.064, 0.136, 0.022), V(side * 0.076, 0.122, 0.022), V(side * 0.066, 0.11, 0.022), V(side * 0.057, 0.118, 0.022)];
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0028, 4), light));
    const k = new THREE.Mesh(knob, light); k.position.copy(pts[pts.length - 1]); g.add(k);
  }
  return g;
}

/** The butterfly: `userData.wings` are the four hinges (each a group about the body's axis), fore and hind on both sides. */
export function createButterfly() {
  const fly = new THREE.Group();
  fly.name = 'butterfly';
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const shapes = [wingGeometry(FORE, PAINT[0]), wingGeometry(HIND, PAINT[1])];
  /** @type {THREE.Group[]} */ const wings = [];
  for (const side of [1, -1]) {
    shapes.forEach((geo, i) => {
      const hinge = new THREE.Group();
      hinge.userData = { side, hind: i === 1 };
      const m = new THREE.Mesh(geo, mat);
      m.scale.x = side; // the left wing is the right one's mirror image
      m.position.z = i === 1 ? -0.002 : 0; // the fore wing lies over the hind one
      hinge.add(m); fly.add(hinge); wings.push(hinge);
    });
  }
  fly.add(body());
  fly.userData.wings = wings;
  return fly;
}

/** Sets the wings' angle up off the back, radians (0 = flat); the hind pair has its own, a beat behind. @param {THREE.Object3D} fly @param {number} fore @param {number} hind */
export function flapButterfly(fly, fore, hind) {
  for (const w of fly.userData.wings) w.rotation.y = -w.userData.side * (w.userData.hind ? hind : fore);
}

const clamp01 = (/** @type {number} */ x) => Math.min(1, Math.max(0, x));
const ease = (/** @type {number} */ x) => x * x * (3 - 2 * x);
const BEAT = 5.2; // wingbeats a second, give or take: it hurries and dawdles
const SIZE = 1.18; // the model is 0.37 m across
const beat = (/** @type {number} */ s) => 2 * Math.PI * BEAT * s + 1.4 * Math.sin(4.1 * s) + 0.6 * Math.sin(9.7 * s);

/**
 * Where it is s seconds into the ending: `frac` across the screen (0 = left), `y` metres up, `x` metres toward the camera. It drifts in
 * from the right, then climbs away; on the way it bobs unevenly, a little up on each downstroke and sinking between.
 * @param {number} s
 */
export function butterflyAt(s) {
  const gone = clamp01((s - 0.9) / 1.1);
  return {
    gone,
    frac: 1.05 - 0.3 * clamp01(s / 0.9) - 0.2 * ease(gone) + 0.022 * Math.sin(6.3 * s + 1) + 0.01 * Math.sin(15.1 * s),
    y: 0.58 + 0.9 * ease(gone) + 0.055 * Math.sin(7.9 * s + 0.4) + 0.025 * Math.sin(17.3 * s) - 0.022 * Math.cos(beat(s)),
    x: 0.1 + 0.08 * Math.sin(4.7 * s),
  };
}

/**
 * Its whole pose: its place (z from the stage's screen fraction), wing angles, how far its head leans toward where it is going (`lean`,
 * positive = screen left, world +z) and how far it turns about its own length (`bank`: it rolls into a turn).
 * @param {number} s @param {(frac: number) => number} worldZ
 */
export function butterflyFlight(s, worldZ) {
  const at = butterflyAt(s), h = 0.07;
  const before = butterflyAt(s - h), after = butterflyAt(s + h);
  const vz = (worldZ(after.frac) - worldZ(before.frac)) / (2 * h);
  const turn = (worldZ(after.frac) - 2 * worldZ(at.frac) + worldZ(before.frac)) / (h * h);
  const vy = (after.y - before.y) / (2 * h);
  const p = beat(s);
  return {
    on: s > 0 && at.gone < 1, x: at.x, y: at.y, z: worldZ(at.frac),
    flap: 0.6 + 0.68 * Math.sin(p), flapHind: 0.55 + 0.6 * Math.sin(p - 0.55),
    lean: 0.6 * Math.tanh(0.9 * vz / (1 + Math.max(0, vy))),
    bank: 0.55 * Math.tanh(0.12 * turn) + 0.18 * Math.sin(3.3 * s),
    size: SIZE * (1 - ease(clamp01((at.gone - 0.7) / 0.3))), // at the end it flies off into the distance
  };
}

const _basis = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, -1), V(0, 1, 0), V(1, 0, 0))); // head up, back to the camera (+x)
const _q = new THREE.Quaternion(), _x = V(1, 0, 0), _y = V(0, 1, 0);

/** Puts it where the flight says. @param {THREE.Object3D} fly @param {ReturnType<typeof butterflyFlight> | null} f null: not in this ending */
export function placeButterfly(fly, f) {
  fly.visible = !!f?.on;
  if (!f?.on) return;
  fly.position.set(f.x, f.y, f.z);
  fly.scale.setScalar(f.size);
  // lean in the screen's plane, then turn about its own length: always a little from one side, so near and far wings differ
  fly.quaternion.setFromAxisAngle(_x, f.lean).multiply(_basis).multiply(_q.setFromAxisAngle(_y, 0.5 + f.bank));
  flapButterfly(fly, f.flap, f.flapHind);
}
