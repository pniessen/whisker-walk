// Granite Valley slice 2: the gadgets, the raft and the locker's door, drawn. The maker is our own made-up mail-order firm (a loose coiled spring inside a plain ring, in blue, on its plates and parcels): the
// Latch Lifter (a folding arm), the Nap Puffer (a self-inflating pillow), the Pinecone Pitcher (a catapult that fills a basket with pinecones, nothing else) and the Pulley Pantry (a rope lift up the wall),
// plus the little parcel drone (the Flapper), the pikas' hay box, the log raft and the locker's door and latch. Painted and merged like the cast (granitecritters.js). None is a weapon or aimed at an animal.
// Each `draw*` returns the group and the parts the life moves; the numbers are graniteliveplan.js's and graniteplan.js's. No random number, no clock.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as K from './hollowkit.js';
import * as P from './graniteplan.js';
import * as L from './graniteliveplan.js';
import { critterMaterial } from './granitecritters.js';

const BLUE = 0x2f6fd0, WOOD = 0x7a5430, WOOD_LIGHT = 0xa8814f, METAL = 0xb8b2a4, CREAM = 0xf0e4c8, ROPE = 0xc9b27e, HAY = 0xe3c262;
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {{ yaw?: number, pitch?: number, roll?: number }} */ o = {}) => K.paint(K.place(new THREE.BoxGeometry(w, h, d), x, y, z, o), hex);
const cyl = (/** @type {number} */ r0, /** @type {number} */ r1, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {{ yaw?: number, pitch?: number, roll?: number }} */ o = {}, seg = 8) => K.paint(K.place(new THREE.CylinderGeometry(r0, r1, h, seg), x, y, z, o), hex);
const ell = (/** @type {number} */ rx, /** @type {number} */ ry, /** @type {number} */ rz, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ hex, /** @type {{ yaw?: number, pitch?: number, roll?: number }} */ o = {}) => K.paint(K.place(new THREE.SphereGeometry(1, Math.max(rx, ry, rz) < 0.1 ? 6 : 8, Math.max(rx, ry, rz) < 0.1 ? 3 : 5), x, y, z, { sx: rx, sy: ry, sz: rz, ...o }), hex);
const mesh = (/** @type {string} */ name, /** @type {THREE.BufferGeometry[]} */ geos, cast = false) => {
  const m = new THREE.Mesh(mergeGeometries(geos), critterMaterial());
  m.name = name;
  m.castShadow = cast;
  m.receiveShadow = true;
  Object.assign(m.userData, { noContactShadow: true, noMerge: true });
  return m;
};
/** The firm's mark: a plain ring with a loose coiled spring (a zig-zag) inside, in blue, facing +z at (x, y, z). `s` is its size (1: a 0.2 m ring). */
export function logo(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, s = 1, yaw = 0) {
  const g = [K.paint(K.place(new THREE.TorusGeometry(0.1 * s, 0.012 * s, 4, 12), 0, 0, 0), BLUE)];
  for (let i = 0; i < 5; i++) g.push(box(0.05 * s, 0.012 * s, 0.01 * s, (i - 2) * 0.03 * s, (i % 2 ? 0.035 : -0.035) * s, 0, BLUE, { roll: (i % 2 ? 1 : -1) * 0.9 }));
  return g.map((p) => { p.rotateY(yaw); p.translate(x, y, z); return p; });
}

/** The locker's door and latch, over the camp's static locker (it faces south, turned 0.25): a dark inside, a door on a left hinge, and a latch bar on it that lifts. The jar sits inside. */
export function drawLockerDoor() {
  const Lk = P.LOCKER;
  const root = new THREE.Group();
  root.name = 'granite:locker-door';
  root.position.set(Lk.x, 0, Lk.z);
  root.rotation.y = 0.25;
  const inside = mesh('granite:locker-inside', [box(Lk.w * 0.8, Lk.h * 0.78, 0.04, 0, Lk.h * 0.5, Lk.d / 2 + 0.005, 0x1c140e)], false);
  const hinge = new THREE.Group();
  hinge.position.set(-Lk.w * 0.43, 0, Lk.d / 2 + 0.07);
  const door = mesh('granite:locker-door-leaf', [box(Lk.w * 0.86, Lk.h * 0.86, 0.07, Lk.w * 0.43, Lk.h * 0.5, 0, 0x7d5430), box(Lk.w * 0.72, Lk.h * 0.7, 0.02, Lk.w * 0.43, Lk.h * 0.5, 0.04, 0x6e4a2c), ...logo(Lk.w * 0.5, Lk.h * 0.78, 0.05, 0.6)]);
  const latch = new THREE.Group();
  latch.position.set(Lk.w * 0.62, Lk.h * 0.52, 0.06);
  latch.add(mesh('granite:locker-latch', [box(0.22, 0.05, 0.04, 0.05, 0, 0.01, METAL), box(0.05, 0.14, 0.04, 0.14, -0.04, 0.01, 0x8a847a)]));
  hinge.add(door, latch);
  const jar = new THREE.Group();
  jar.name = 'granite:jar';
  jar.add(mesh('granite:jar-mesh', [cyl(0.1, 0.1, 0.17, 0, 0.09, 0, 0x5a3320, {}, 10), cyl(0.105, 0.105, 0.04, 0, 0.2, 0, WOOD_LIGHT, {}, 10), box(0.13, 0.09, 0.002, 0, 0.09, 0.101, CREAM), ell(0.03, 0.04, 0.003, 0, 0.09, 0.104, 0x4f8a3a)], false)); // plain, round, a wooden lid, a cream label with one leaf
  jar.position.set(0, Lk.h * 0.12, 0.05);
  root.add(inside, hinge, jar);
  return { root, hinge, latch, jar };
}

/** The Latch Lifter: a post with the firm's plate, an arm that folds out in two parts (`upper`, `fore`), and the pikas' hay box with a lid and a pika's head that pops up. */
export function drawLifter() {
  const G = L.GADGETS.lifter, H = L.HAY_BOX;
  const root = new THREE.Group();
  root.name = 'granite:lifter';
  const post = mesh('granite:lifter-post', [cyl(0.16, 0.2, 0.12, G.x, 0.06, G.z, WOOD, {}, 8), cyl(0.07, 0.09, 1.2, G.x, 0.66, G.z, WOOD_LIGHT, {}, 8), box(0.3, 0.16, 0.04, G.x, 0.85, G.z + 0.1, CREAM), ...logo(G.x, 0.85, G.z + 0.125, 0.8), box(0.12, 0.1, 0.12, G.x, 1.3, G.z, METAL),
    box(0.9, 0.5, 0.62, H.x, 0.25, H.z, WOOD_LIGHT), box(0.94, 0.04, 0.66, H.x, 0.02, H.z, WOOD), ell(0.4, 0.1, 0.26, H.x, 0.5, H.z, HAY), ...logo(H.x, 0.28, H.z + 0.32, 0.6)]); // the post and the hay box are one still mesh
  const arm = new THREE.Group();
  arm.position.set(G.x, 1.32, G.z);
  arm.add(mesh('granite:lifter-upper', [box(0.08, 0.08, 1.7, 0, 0, 0.85, METAL), cyl(0.07, 0.07, 0.1, 0, 0, 0, BLUE, { pitch: 0 }, 8)]));
  const fore = new THREE.Group();
  fore.position.z = 1.7;
  fore.add(mesh('granite:lifter-fore', [box(0.07, 0.07, 1.7, 0, 0, 0.85, 0xcfc8b8), cyl(0.06, 0.06, 0.09, 0, 0, 0, BLUE, {}, 8), box(0.05, 0.05, 0.22, 0.06, 0, 1.76, METAL), box(0.05, 0.05, 0.22, -0.06, 0, 1.76, METAL)])); // a pair of polite fingers
  arm.add(fore);
  const lid = new THREE.Group();
  lid.position.set(H.x, 0.52, H.z - 0.31);
  lid.add(mesh('granite:hay-lid', [box(0.94, 0.05, 0.66, 0, 0.0, 0.33, WOOD)]));
  const pop = mesh('granite:hay-pop', [ell(0.08, 0.075, 0.08, 0, 0.0, 0, 0xb3a58c), ell(0.055, 0.06, 0.02, -0.055, 0.08, 0, 0xb3a58c), ell(0.055, 0.06, 0.02, 0.055, 0.08, 0, 0xb3a58c), ell(0.014, 0.018, 0.01, -0.035, 0.01, 0.075, 0x2a1c14), ell(0.014, 0.018, 0.01, 0.035, 0.01, 0.075, 0x2a1c14), ...[-1, 1].map((s) => box(0.008, 0.09, 0.008, s * 0.08, -0.01, 0.07, 0xe3c262, { roll: s * 1.2 }))]);
  pop.position.set(H.x, 0.45, H.z + 0.02);
  pop.scale.y = 0.001;
  root.add(post, arm, lid, pop);
  return { root, arm, fore, lid, pop };
}

/** The Nap Puffer: a cream pillow with blue stripes under Bramwell's seat, a hose, and a little pump with bellows by his side. */
export function drawPuffer() {
  const G = L.GADGETS.puffer, pump = G.pump;
  const root = new THREE.Group();
  root.name = 'granite:puffer';
  const pillow = mesh('granite:puffer-pillow', [ell(0.55, 0.13, 0.46, 0, 0.1, 0, CREAM), ell(0.56, 0.02, 0.1, 0, 0.19, 0.0, BLUE), ell(0.1, 0.02, 0.47, 0, 0.19, 0, BLUE), ell(0.06, 0.05, 0.06, 0.5, 0.1, 0.35, METAL)], false);
  pillow.position.set(G.x, 0, G.z);
  const base = mesh('granite:puffer-pump', [box(0.34, 0.18, 0.26, pump.x, 0.09, pump.z, WOOD), box(0.3, 0.06, 0.22, pump.x, 0.21, pump.z, BLUE), ...logo(pump.x, 0.11, pump.z + 0.14, 0.7), cyl(0.03, 0.03, 0.4, pump.x, 0.12, pump.z - 0.1, 0x3a8f6a, { roll: Math.PI / 2 + 0.25, yaw: -0.5 }, 5)]);
  const bellows = new THREE.Group();
  bellows.position.set(pump.x, 0.24, pump.z);
  bellows.add(mesh('granite:puffer-bellows', [cyl(0.1, 0.13, 0.12, 0, 0.06, 0, 0xc9a46a, {}, 8), cyl(0.05, 0.1, 0.06, 0, 0.15, 0, 0xb98c58, {}, 8)], false));
  root.add(pillow, base, bellows);
  return { root, pillow, bellows };
}

/** The Pinecone Pitcher: a base with the firm's plate, a catapult arm with a cup, a woven basket across the way, and eight pinecones (an instanced mesh: five rest in the basket, three fly). */
export function drawPitcher() {
  const G = L.GADGETS.pitcher, B = G.basket;
  const root = new THREE.Group();
  root.name = 'granite:pitcher';
  const base = mesh('granite:pitcher-base', [box(0.8, 0.14, 0.5, G.x, 0.07, G.z, WOOD), box(0.1, 0.5, 0.1, G.x - 0.25, 0.35, G.z, WOOD_LIGHT), box(0.1, 0.5, 0.1, G.x + 0.25, 0.35, G.z, WOOD_LIGHT), box(0.5, 0.06, 0.14, G.x, 0.58, G.z, METAL), ...logo(G.x, 0.2, G.z + 0.27, 0.8),
    cyl(0.3, 0.22, 0.4, B.x, 0.2, B.z, 0xb08a4a, {}, 10), K.paint(K.place(new THREE.TorusGeometry(0.3, 0.025, 4, 12), B.x, 0.4, B.z, { pitch: Math.PI / 2 }), WOOD), ...logo(B.x, 0.2, B.z + 0.3, 0.8)]); // the base and the basket across the way are one still mesh
  const arm = new THREE.Group();
  arm.position.set(G.x, 0.58, G.z);
  arm.rotation.y = Math.atan2(B.x - G.x, B.z - G.z);
  const swing = new THREE.Group();
  swing.add(mesh('granite:pitcher-arm', [box(0.06, 0.06, 0.9, 0, 0, 0.3, WOOD_LIGHT), cyl(0.1, 0.07, 0.07, 0, 0.02, 0.76, WOOD, {}, 8), box(0.07, 0.07, 0.3, 0, 0, -0.32, METAL)]));
  arm.add(swing);
  const cone = K.paint(new THREE.ConeGeometry(0.04, 0.1, 6).rotateX(Math.PI), 0x6e4a2a);
  const cones = new THREE.InstancedMesh(cone, critterMaterial(), L.PINECONES);
  cones.name = 'granite:pinecones';
  cones.castShadow = false;
  cones.frustumCulled = false;
  Object.assign(cones.userData, { noContactShadow: true, noMerge: true });
  root.add(base, arm, cones);
  return { root, swing, cones };
}

/** The Pulley Pantry: a crank at the wall's foot, a rope up to a beam at the lookout, and a basket that rides it (a spare squashed hat in it). */
export function drawPulley() {
  const G = L.GADGETS.pulley, T = G.top;
  const root = new THREE.Group();
  root.name = 'granite:pulley';
  const top = { x: T.x, y: T.y + 0.2, z: T.z }, foot = { x: G.x + 0.1, y: 1.15, z: G.z - 0.1 };
  const len = Math.hypot(top.x - foot.x, top.y - foot.y, top.z - foot.z);
  const mid = [(top.x + foot.x) / 2, (top.y + foot.y) / 2, (top.z + foot.z) / 2];
  const rope = new THREE.BoxGeometry(0.03, 0.03, len);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(top.x - foot.x, top.y - foot.y, top.z - foot.z).normalize());
  rope.applyQuaternion(q);
  rope.translate(mid[0], mid[1], mid[2]);
  const fixed = mesh('granite:pulley-fixed', [
    box(0.7, 0.3, 0.7, G.x, 0.15, G.z, WOOD), box(0.12, 0.9, 0.12, G.x - 0.2, 0.75, G.z, WOOD_LIGHT), box(0.12, 0.9, 0.12, G.x + 0.2, 0.75, G.z, WOOD_LIGHT), cyl(0.2, 0.2, 0.08, G.x, 1.15, G.z, METAL, { roll: Math.PI / 2 }, 12),
    cyl(0.025, 0.025, 0.3, G.x + 0.35, 0.8, G.z, METAL, { roll: Math.PI / 2 }, 5), box(0.04, 0.2, 0.04, G.x + 0.5, 0.7, G.z, WOOD), ...logo(G.x, 0.4, G.z + 0.36, 0.9),
    K.paint(rope, ROPE), box(0.2, 0.2, 1.4, T.x, T.y + 0.1, T.z - 0.6, WOOD), box(0.12, 0.5, 0.12, T.x, T.y + 0.45, T.z - 1.2, WOOD), box(0.12, 0.12, 1.2, T.x, T.y + 0.7, T.z - 0.6, WOOD_LIGHT), cyl(0.12, 0.12, 0.06, T.x, T.y + 0.22, T.z, METAL, { roll: Math.PI / 2 }, 10),
  ]);
  const basket = new THREE.Group();
  basket.add(mesh('granite:pulley-basket', [cyl(0.2, 0.15, 0.24, 0, -0.14, 0, 0xb08a4a, {}, 8), K.paint(K.place(new THREE.TorusGeometry(0.2, 0.02, 4, 10), 0, -0.02, 0, { pitch: Math.PI / 2 }), WOOD), box(0.02, 0.3, 0.02, 0, 0.12, 0, ROPE)]));
  const hat = mesh('granite:pulley-hat', [cyl(0.12, 0.16, 0.1, 0, 0.0, 0, 0xb9a577, {}, 8), cyl(0.24, 0.24, 0.025, 0, -0.06, 0, 0xb9a577, {}, 10), cyl(0.165, 0.165, 0.03, 0, -0.03, 0, 0x2a8c8a, {}, 8)]);
  hat.position.y = 0.07;
  basket.add(hat);
  root.add(fixed, basket);
  return { root, basket, hat, foot, top, len };
}

/** The Flapper: the little parcel drone, a blue-ringed body with four rotors and a cream parcel on a string. `rotors` spins. */
export function drawDrone() {
  const root = new THREE.Group();
  root.name = 'granite:drone';
  const body = mesh('granite:drone-body', [
    ell(0.16, 0.07, 0.16, 0, 0, 0, 0xe8e0cc), box(0.5, 0.025, 0.04, 0, 0.02, 0, METAL, { yaw: Math.PI / 4 }), box(0.5, 0.025, 0.04, 0, 0.02, 0, METAL, { yaw: -Math.PI / 4 }),
    K.paint(K.place(new THREE.TorusGeometry(0.1, 0.012, 4, 10), 0, 0.075, 0, { pitch: Math.PI / 2 }), BLUE),
    box(0.01, 0.2, 0.01, 0, -0.17, 0, ROPE), box(0.16, 0.12, 0.16, 0, -0.33, 0, CREAM), box(0.17, 0.02, 0.04, 0, -0.33, 0, 0x7a3a2a), ...logo(0, -0.33, 0.085, 0.45),
  ]);
  const rotors = new THREE.Group();
  const disc = K.paint(new THREE.CylinderGeometry(0.11, 0.11, 0.008, 8), 0xd8d4c8);
  const pieces = [[0.18, 0.18], [-0.18, 0.18], [0.18, -0.18], [-0.18, -0.18]].map(([x, z]) => { const d = disc.clone(); d.translate(x, 0.06, z); return d; });
  rotors.add(mesh('granite:drone-rotors', pieces, false));
  root.add(body, rotors);
  return { root, rotors };
}

/** The log raft: five lashed logs with a blue-ringed plate and a short pole. Its middle is the seat. */
export function drawRaft() {
  const root = new THREE.Group();
  root.name = 'granite:raft';
  const logs = [-0.4, -0.2, 0, 0.2, 0.4].map((x, i) => cyl(0.1, 0.1, 1.7 - (i % 2) * 0.1, x, 0.02, 0, i % 2 ? 0x8a6038 : 0x9a6c40, { pitch: Math.PI / 2 }, 7));
  root.add(mesh('granite:raft-body', [...logs, box(1.1, 0.05, 0.08, 0, 0.13, 0.35, ROPE), box(1.1, 0.05, 0.08, 0, 0.13, -0.35, ROPE), cyl(0.025, 0.025, 1.2, 0.5, 0.7, 0.6, WOOD_LIGHT, {}, 5), box(0.3, 0.2, 0.01, 0.5, 1.1, 0.6, 0x3a8f9a), ...logo(0, 0.14, 0.78, 0.7)]));
  return { root };
}
