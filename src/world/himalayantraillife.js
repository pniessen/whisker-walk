// =============================================================================
// HIMALAYAN TRAIL (slice 2: life). THE DRAWING of the place's animals: the yak calf, its mother (the same shapes, bigger) and the snow leopard cub, one flat cut-out on a far crag. Where each one IS
// comes from himalayantraillifepose.js, a pure function of the life's clocks; under reduced motion they stay at STILL_T and nothing moves. E near a yak says hello: it lifts its head, a heart
// shows and it gives its low call. Animals only; nothing is solid, nothing chases, the cub never comes nearer and is silent. Sound spots use the walk's existing sounds only.
// Part of the lazy stage (himalayantrailstageb.js); nothing here runs at start-up. Draws no random number and reads no clock.
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { paint, place } from './hollowkit.js';
import { SOUND_SPOTS } from './himalayantraillifeplan.js';
import { LOOK, PIT, HIMALAYANTRAIL_GROUND } from './himalayantrailplan.js';
import * as M from './himalayantraillifepose.js';

const mark = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; Object.assign(o.userData, { noMerge: true, noCast: true, noContactShadow: true }); return o; };
const merged = (/** @type {THREE.BufferGeometry[]} */ parts) => { const g = mergeGeometries(parts) ?? new THREE.BufferGeometry(); for (const p of parts) p.dispose(); return g; };
const ball = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.SphereGeometry(r, 8, 6), x, y, z, o), hex, 0);
const cone = (/** @type {number} */ r, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, o = {}) => paint(place(new THREE.ConeGeometry(r, h, 5), x, y, z, o), hex, 0);

/** @typedef {Readonly<{ coat: number, shag: number, fringe: number, muzzle: number, horn: number }>} Coat */
/** The two coats: the calf's small dark one with a pale fringe, and its mother's. */
const CALF = Object.freeze({ coat: 0x3f2c22, shag: 0x2e1f18, fringe: 0xe8d8b8, muzzle: 0xc9a98a, horn: 0.09 });
const MOTHER = Object.freeze({ coat: 0x30241f, shag: 0x221915, fringe: 0xcdbb9c, muzzle: 0xb39478, horn: 0.2 });
const DARK = 0x17100c;

/** A yak's body facing +z, standing on y 0: a long round trunk, a shoulder hump, a shaggy skirt of locks down each side and a bushy tail. */
function yakBody(/** @type {Coat} */ c) {
  const parts = [ball(0.3, 0, 0.56, -0.05, c.coat, { sz: 1.45, sy: 0.95 }), ball(0.22, 0, 0.72, 0.18, c.coat), ball(0.2, 0, 0.62, -0.32, c.coat)];
  for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) parts.push(ball(0.11, sx * 0.19, 0.45 - (i % 2) * 0.035, -0.36 + i * 0.13, i % 2 ? c.coat : c.shag, { sx: 0.8, sy: 1.35 }));
  parts.push(ball(0.11, 0, 0.55, -0.52, c.shag, { sy: 1.9, sz: 0.9 }), ball(0.08, 0, 0.7, -0.47, c.coat));
  return merged(parts);
}
/** Two legs on a diagonal, swinging together from the hip (the mesh's origin is the hip height). */
function yakLegs(/** @type {Coat} */ c,/** @type {number} */ sx) {
  return merged([[sx, 0.27], [-sx, -0.3]].flatMap(([x, z]) => [paint(place(new THREE.CylinderGeometry(0.075, 0.06, 0.42, 6), x * 0.17, -0.2, z, {}), c.coat, 0), ball(0.07, x * 0.17, -0.38, z + 0.01, DARK, { sy: 0.65 })]));
}
/** The head, its origin at the neck: muzzle, eyes, ears, two little horns and the pale fringe over the brow. */
function yakHead(/** @type {Coat} */ c) {
  const parts = [ball(0.19, 0, 0.02, 0.16, c.coat, { sz: 1.1 }), ball(0.09, 0, -0.08, 0.33, c.muzzle, { sx: 1.1, sy: 0.75 }), ball(0.12, 0, -0.02, 0.0, c.coat)];
  for (const sx of [-1, 1]) {
    parts.push(ball(0.03, sx * 0.11, 0.05, 0.32, DARK), ball(0.01, sx * 0.102, 0.062, 0.348, 0xffffff), ball(0.013, sx * 0.035, -0.065, 0.42, DARK));
    parts.push(ball(0.08, sx * 0.21, 0.06, 0.08, c.coat, { sy: 0.5, sz: 0.55 }));
    // a horn in two pieces: out to the side, then curving up
    parts.push(cone(0.04, c.horn, sx * (0.16 + c.horn * 0.3), 0.15, 0.1, 0xd8cbb0, { roll: -sx * 1.45 }));
    parts.push(cone(0.026, c.horn * 0.8, sx * (0.16 + c.horn * 0.7), 0.15 + c.horn * 0.3, 0.1, 0xeae0c8, { roll: -sx * 0.25 }));
  }
  for (let i = -2; i <= 2; i++) parts.push(ball(0.05, i * 0.045, 0.17 - Math.abs(i) * 0.012, 0.27 - Math.abs(i) * 0.008, c.fringe, { sy: 0.85 }));
  return merged(parts);
}

/** The cub: one flat cell, sitting, facing +z: a pale grey-cream coat with dark spots, round ears and its long thick tail curled round. */
function cubCell() {
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  const dot = (/** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ hex, /** @type {number} */ layer, /** @type {number} */ sx = 1, /** @type {number} */ sy = 1) => {
    const g = new THREE.CircleGeometry(r, 14);
    g.scale(sx, sy, 1);
    g.translate(x, y, layer * 0.012);
    parts.push(paint(g, hex, 0));
  };
  const FUR = 0xe4ded2, SHADE = 0xbfb8ab, SPOT = 0x3d3732;
  for (let i = 0; i < 9; i++) { const a = i / 8; dot(0.15 - a * 0.02, 0.3 + Math.sin(a * 2.4) * 0.55, 0.17 + a * a * 0.42, i % 2 ? SHADE : FUR, i / 12); if (i % 2) dot(0.05, 0.3 + Math.sin(a * 2.4) * 0.55, 0.17 + a * a * 0.42, SPOT, 1); }
  dot(0.34, 0, 0.4, FUR, 2, 0.95, 1.15); // the sitting body
  dot(0.2, -0.2, 0.17, SHADE, 3, 1.1, 0.8); dot(0.2, 0.2, 0.17, SHADE, 3, 1.1, 0.8); // haunches
  dot(0.09, -0.11, 0.09, FUR, 5, 1, 0.8); dot(0.09, 0.11, 0.09, FUR, 5, 1, 0.8); // forepaws
  for (const [x, y] of [[-0.19, 0.5], [0.2, 0.44], [-0.23, 0.29], [0.24, 0.24], [-0.08, 0.33], [0.1, 0.55], [-0.24, 0.14], [0.06, 0.24]]) dot(0.045, x, y, SPOT, 6);
  for (const sx of [-1, 1]) { dot(0.1, sx * 0.2, 1.06, SHADE, 6); dot(0.05, sx * 0.2, 1.06, SPOT, 7); }
  dot(0.27, 0, 0.86, FUR, 8, 1.05, 0.95); // the head
  for (const [x, y] of [[-0.08, 1.04], [0.07, 1.05], [0, 0.99], [-0.19, 0.88], [0.19, 0.88]]) dot(0.028, x, y, SPOT, 9);
  dot(0.11, 0, 0.77, 0xf6f2ea, 9, 1.15, 0.8);
  for (const sx of [-1, 1]) dot(0.04, sx * 0.095, 0.9, 0x1c1714, 10);
  dot(0.032, 0, 0.805, 0x7a5a55, 10, 1.2, 0.8);
  return merged(parts);
}

/** The far crag: three rough rock drums up from the gorge floor, a narrower one on each. */
function cragGeo() {
  const C = M.CRAG, h = C.top - PIT;
  const drums = [[1, 0.85, 0, 0.45], [0.78, 0.66, 0.45, 0.8], [0.62, 0.5, 0.8, 1]].map(([r0, r1, f0, f1], i) => paint(place(new THREE.CylinderGeometry(C.r * r1, C.r * r0, h * (f1 - f0), 7), C.x, PIT + h * (f0 + f1) / 2, C.z, { yaw: i * 0.7 }), LOOK.rock, i * 0.12 - 0.15));
  // broken rock on its ledges and round its foot, so it reads as a crag and not a stack of pots
  const lumps = [[-2.1, 0.45, 0.6, 1.1], [1.9, 0.45, -0.4, 0.9], [1.3, 0.8, 0.9, 0.7], [-1.4, 0.8, -0.5, 0.6], [-2.6, 0.05, 1.2, 1.5], [2.5, 0.02, 0.8, 1.7], [0.4, 0.2, 2.1, 1.2]]
    .map(([dx, f, dz, r], i) => paint(place(new THREE.DodecahedronGeometry(r, 0), C.x + dx, PIT + h * f, C.z + dz, { yaw: i }), LOOK.rock, (i % 3) * 0.14 - 0.14));
  return merged([...drums, ...lumps].map((g) => (g.index ? g.toNonIndexed() : g)));
}

function heartGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.13);
  s.bezierCurveTo(-0.22, 0.02, -0.16, 0.19, 0, 0.08);
  s.bezierCurveTo(0.16, 0.19, 0.22, 0.02, 0, -0.13);
  return new THREE.ShapeGeometry(s, 8);
}

const ground = (/** @type {number} */ x, /** @type {number} */ z) => HIMALAYANTRAIL_GROUND.y(x, z);
const HELLO_S = 2.4;
export const PROMPTS = Object.freeze({ calf: 'E — say hello to the little yak', mother: 'E — say hello to the big yak' });

/** The ambient life of the trail. `ctx.audio` is the walk's audio (its existing sounds); `ctx.reducedMotion` holds everything still. */
export function createHimalayantrailLife(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, audio?: Record<string, ((volume?: number) => void) | undefined> | null }} */ ctx) {
  const { scene } = ctx, still = !!ctx.reducedMotion, audio = ctx.audio ?? null;
  const group = new THREE.Group();
  group.name = 'himalayantrail:life';
  scene.add(group);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.95 });
  const flat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, color: 0xf4efe6 });
  const love = new THREE.MeshBasicMaterial({ color: 0xe8607a, side: THREE.DoubleSide });
  const geos = /** @type {THREE.BufferGeometry[]} */ ([]);
  const mesh = (/** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Material} */ m = mat) => { geos.push(g); return /** @type {THREE.Mesh} */ (mark(new THREE.Mesh(g, m))); };

  const yak = (/** @type {Coat} */ coat,/** @type {number} */ size, /** @type {string} */ name) => {
    const root = mark(new THREE.Group());
    root.name = name;
    root.scale.setScalar(size);
    const trunk = mesh(yakBody(coat)), head = mesh(yakHead(coat)), legs = [mesh(yakLegs(coat, -1)), mesh(yakLegs(coat, 1))];
    for (const l of legs) l.position.y = 0.42;
    head.position.set(0, 0.74, 0.38);
    root.add(trunk, head, ...legs);
    group.add(root);
    return { root, head, legs, size };
  };
  const animals = { calf: yak(CALF, 1.05, 'himalayantrail:calf'), mother: yak(MOTHER, 1.55, 'himalayantrail:mother') };

  group.add(mesh(cragGeo()));
  const cub = mesh(cubCell(), flat);
  cub.name = 'himalayantrail:cub';
  cub.position.set(M.CRAG.x, M.CRAG.top - 0.04, M.CRAG.z);
  cub.visible = false;
  group.add(cub);
  const heart = mesh(heartGeo(), love);
  heart.name = 'himalayantrail:heart';
  heart.visible = false;
  group.add(heart);

  const spottable = [{ type: 'himalayantrail-calf', label: 'a yak calf', pos: new THREE.Vector3() }, { type: 'himalayantrail-yak', label: 'a yak', pos: new THREE.Vector3() }];
  const poses = { calf: M.newPose(), mother: M.newPose() };
  const beat = SOUND_SPOTS.map(() => -1);
  let T = M.STILL_T, calfT = M.STILL_T, S = 0, since = 0, frames = 0, disposed = false;
  let hello = /** @type {'calf' | 'mother'} */ ('calf'), helloLeft = 0, target = /** @type {'calf' | 'mother' | null} */ (null);

  /** The story's hold on the calf (src/placestory/himalayantrail/): where it stands, instead of its own round; null gives the round back. */
  let led = /** @type {{ x: number, z: number, yaw: number, walking: boolean, head: number } | null} */ (null);

  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {{ position: { x: number, z: number } } | undefined} */ camera) {
    if (disposed) return;
    const step = Math.min(dt, 0.1);
    S += step;
    frames++;
    helloLeft = Math.max(0, helloLeft - step);
    if (!still) {
      T += step;
      const c = poses.calf;
      const waits = (helloLeft > 0 && hello === 'calf') || (!!cat && Math.hypot(cat.x - c.x, cat.z - c.z) < M.CALF_WAITS_M);
      if (!waits) calfT += step;
    }
    M.calfPose(calfT, still ? undefined : cat, poses.calf);
    M.motherPose(T, still ? undefined : cat, poses.mother);
    if (led) Object.assign(poses.calf, led, { y: ground(led.x, led.z) });
    for (const key of /** @type {const} */ (['calf', 'mother'])) {
      const a = animals[key], p = poses[key], greeted = helloLeft > 0 && hello === key;
      if (greeted) { p.head = 1; p.walking = false; if (cat && !still) p.yaw = M.yawTo(p.x, p.z, cat.x, cat.z); }
      const stride = p.walking && !still ? Math.sin((key === 'calf' && !led ? calfT : T) * 5) : 0;
      const bob = still ? 0 : greeted ? Math.abs(Math.sin(helloLeft * 5)) * 0.07 : Math.abs(stride) * 0.02;
      a.root.position.set(p.x, p.y + bob, p.z);
      a.root.rotation.y = p.yaw;
      a.legs[0].rotation.x = stride * 0.4;
      a.legs[1].rotation.x = -stride * 0.4;
      const chew = still || p.head >= 0 ? 0 : Math.sin(T * 6) * 0.04;
      a.head.rotation.x = p.head < 0 ? 0.75 + chew : p.head > 0 ? -0.22 : still ? 0.1 : 0.1 + Math.sin(T * 0.8 + a.size) * 0.06;
      a.head.position.y = p.head < 0 ? 0.62 : 0.74;
    }
    spottable[0].pos.copy(animals.calf.root.position);
    spottable[1].pos.copy(animals.mother.root.position);

    // the heart over whoever she greeted, turned to the camera
    heart.visible = helloLeft > 0;
    if (heart.visible) {
      const a = animals[hello], p = poses[hello];
      heart.position.set(p.x, p.y + 1.35 * a.size + (still ? 0 : (HELLO_S - helloLeft) * 0.12), p.z);
      heart.rotation.y = camera ? M.yawTo(p.x, p.z, camera.position.x, camera.position.z) : 0;
    }

    // the cub: there while she is at the lookout bench, for a slow count; it comes back the next time she does
    const there = M.atBench(cat);
    since = there || (since > 0 && since < M.CUB.stayS) ? since + step : 0;
    const shown = still ? (there ? 1 : 0) : M.cubShown(since);
    cub.visible = shown > 0.01;
    cub.scale.setScalar(1.35 * (0.85 + 0.15 * shown));
    cub.position.y = M.CRAG.top - 0.04 - (1 - shown) * 0.5;
    cub.rotation.y = camera ? M.yawTo(M.CRAG.x, M.CRAG.z, camera.position.x, camera.position.z) : 0;

    // the sound spots: while she is near one, its own existing sound on its own beat
    SOUND_SPOTS.forEach((spot, i) => {
      const of = M.SOUND_OF[spot.id];
      const k = Math.floor(S / of.period + i * 0.37);
      if (k === beat[i]) return;
      const first = beat[i] < 0;
      beat[i] = k;
      if (!first && cat && Math.hypot(cat.x - spot.x, cat.z - spot.z) <= of.hear) audio?.[of.call]?.(of.volume);
    });
  }
  update(0, 0, undefined, undefined); // the first frame is already drawn

  return {
    update,
    story: { calf(/** @type {typeof led} */ pose) { led = pose; } },
    group,
    spottable,
    /** The walk's prompt: the nearer yak within reach, else nothing. */
    promptAt(/** @type {{ x: number, z: number } | null | undefined} */ cat) {
      target = null;
      let best = Infinity;
      for (const key of /** @type {const} */ (['calf', 'mother'])) {
        const d = cat ? Math.hypot(cat.x - poses[key].x, cat.z - poses[key].z) : Infinity;
        if (d <= M.REACH[key] && d < best) { best = d; target = key; }
      }
      return target ? PROMPTS[target] : null;
    },
    /** E: the yak she was offered answers. */
    interact() {
      if (!target) return null;
      hello = target;
      helloLeft = HELLO_S;
      audio?.moo?.(target === 'calf' ? 0.4 : 0.55);
      return target;
    },
    /** What the last frame shows (a test and the picture sheet read it). */
    state: () => ({ frames, calf: { ...poses.calf }, mother: { ...poses.mother }, cub: cub.visible, heart: heart.visible }),
    dispose() {
      if (disposed) return;
      disposed = true;
      scene.remove(group);
      for (const g of geos) g.dispose();
      mat.dispose(); flat.dispose(); love.dispose();
    },
  };
}
