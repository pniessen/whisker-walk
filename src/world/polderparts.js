// TULIP POLDER: THE DRAWN STRUCTURES (slice 1). The windmill's outside (static sails), the bulb barn with its drying racks, the stork's pole, the plank bridges, the lifting bridge (down), the barge
// (moored), the quay, the north landing, and the poplars and willows. Painted one colour each and merged by bucket (hollowkit.js). Every number is the plan's; the little jitter is hash01 of a piece's
// own place. The mill's inside, the lift, the barge's ride and the turning sails are slice 2.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { paint, place } from './hollowkit.js';
import { box } from './polderland.js';
import * as P from './polderplan.js';

/** @typedef {import('./polderland.js').Kit} Kit */
/** @typedef {import('./polderland.js').Mats} Mats */
const WOOD = 0x9a7650, WOOD_DARK = 0x6e5238, WHITE = 0xf4f1e8, TAR = 0x3b342f, RED = 0xa8553c;
const DT = P.DECK_TOP;

/** A deck of the plan's, drawn as boards (one slab a little under its tread, with a darker board line every 0.5 m along its long side). */
function deckBoards(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ d, /** @type {number} */ hex, /** @type {string} */ key = 'planks') {
  const w = d.maxX - d.minX, l = d.maxZ - d.minZ, cx = (d.minX + d.maxX) / 2, cz = (d.minZ + d.maxZ) / 2;
  kit.put(key, M.paint, paint(place(box(w, 0.1, l), cx, DT - 0.05, cz), hex, hash01(cx, cz, 61) - 0.5), { noCast: true });
  const alongX = w >= l, len = alongX ? w : l, cross = alongX ? l : w;
  for (let t = 0.5; t < len; t += 0.5) kit.put(key, M.paint, paint(alongX ? place(box(0.03, 0.02, cross), d.minX + t, DT + 0.005, cz) : place(box(cross, 0.02, 0.03), cx, DT + 0.005, d.minZ + t), WOOD_DARK), { noCast: true });
}

/** Every plank bridge, the lifting bridge's deck, the quay and the north jetty: one plan record each. */
export function drawDecks(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const w of P.WATERS) {
    for (const d of w.decks) {
      const lift = w.id === 'canal' && d.minZ < -13 && d.maxZ > -17;
      const quay = w.id === 'canal' && d.minZ > 30;
      deckBoards(kit, M, d, lift ? WHITE : quay ? 0x8a7a62 : WOOD);
      if (w.id !== 'canal') continue;
      const along = d.maxX - d.minX; // the two long edges: a low rail on the lifting bridge, bollards on the quay, a post at each end of the jetty
      if (lift) for (const z of [d.minZ + 0.05, d.maxZ - 0.05]) kit.put('white', M.paint, paint(place(box(along, 0.09, 0.09), (d.minX + d.maxX) / 2, DT + 0.7, z), WHITE));
      if (quay) for (const z of [d.minZ + 0.3, d.maxZ - 0.3]) kit.put('post', M.paint, paint(place(new THREE.CylinderGeometry(0.13, 0.16, 0.5, 8), d.minX + 0.5, DT + 0.25, z), TAR));
      if (!lift && !quay) for (const x of [d.minX + 0.2, d.maxX - 0.2]) kit.put('post', M.paint, paint(place(new THREE.CylinderGeometry(0.1, 0.12, 0.8, 6), x, DT + 0.3, d.maxZ - 0.15), WOOD_DARK));
    }
  }
}

/** The lifting bridge's white frame (down for now): a tower each side of the deck's ends with a cross beam, and the winch post and wheel on the west bank. */
export function drawLiftBridge(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const d = P.LIFT_BRIDGE.deck, h = 3.6;
  for (const x of [d.minX - 0.5, d.maxX + 0.5]) {
    for (const z of [d.minZ - 0.1, d.maxZ + 0.1]) kit.put('white', M.paint, paint(place(box(0.28, h, 0.28), x, h / 2, z), WHITE));
    kit.put('white', M.paint, paint(place(box(0.2, 0.22, d.maxZ - d.minZ + 0.5), x, h, (d.minZ + d.maxZ) / 2), WHITE));
  }
  kit.put('white', M.paint, paint(place(box(d.maxX - d.minX + 1.4, 0.18, 0.2), (d.minX + d.maxX) / 2, h + 0.4, d.minZ - 0.1), WHITE));
  kit.put('white', M.paint, paint(place(box(d.maxX - d.minX + 1.4, 0.18, 0.2), (d.minX + d.maxX) / 2, h + 0.4, d.maxZ + 0.1), WHITE));
  const W = P.WINCH_POST;
  kit.put('post', M.paint, paint(place(box(0.3, 1.8, 0.3), W.x, 0.9, W.z), WOOD_DARK));
  kit.put('post', M.paint, paint(place(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 12).rotateX(Math.PI / 2), W.x, 1.55, W.z + 0.22), WOOD));
}

/** The barge moored on the canal: a long low hull, a deckhouse and a few crates of bulbs (not a ridden one yet). */
export function drawBarge(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const { x, z } = P.BARGE;
  kit.put('barge', M.paint, paint(place(box(2.5, 0.7, 9), x, 0.3, z), 0x2f4a56));
  kit.put('barge', M.paint, paint(place(box(2.7, 0.12, 9.2), x, 0.68, z), 0xe8e0d0));
  kit.put('barge', M.paint, paint(place(box(1.8, 1.3, 2.2), x, 1.35, z + 3), 0xe8e0d0));
  kit.put('barge', M.paint, paint(place(box(2.0, 0.12, 2.4), x, 2.05, z + 3), RED));
  for (let i = 0; i < 4; i++) kit.put('barge', M.paint, paint(place(box(0.8, 0.5, 0.8), x + (i % 2 ? 0.55 : -0.55), 0.99, z - 3.2 + Math.floor(i / 2) * 0.95), WOOD, hash01(i, z, 62) - 0.5));
}

/** The north landing: the bulb crates on the grass beside the path's end (P.CRATES: each one on the ground is a collider as wide as its box). */
export function drawLanding(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const c of P.CRATES) kit.put('crate', M.paint, paint(place(box(c.s, c.s, c.s), c.x, c.y + c.s / 2, c.z, { yaw: hash01(c.x, c.z, 66) - 0.5 }), WOOD, hash01(c.x, c.z, 63) - 0.5));
}

/** The windmill's outside: its plinth, an eight-sided tapering body with a brick foot, a door and four windows, the gallery ring with its posts and rail, the cap and the four static sails. */
export function drawMill(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const { x, z, r } = P.MILL, top = 15, yaw = Math.atan2(88, 62); // the sails look at the arrival corner (the south-east)
  kit.put('mill', M.paint, paint(place(new THREE.CylinderGeometry(r + 0.1, r + 0.3, 1, 16), x, 0.5, z), 0x8a8478));
  kit.put('mill', M.paint, paint(place(new THREE.CylinderGeometry(r - 0.25, r + 0.05, 2.2, 8, 1).rotateY(Math.PI / 8), x, 2.1, z), RED));
  kit.put('mill', M.paint, paint(place(new THREE.CylinderGeometry(2.25, r - 0.25, top - 3.2, 8, 1).rotateY(Math.PI / 8), x, 3.2 + (top - 3.2) / 2, z), 0xeae3d2));
  kit.put('mill', M.paint, paint(place(box(1.3, 2.2, 0.3), x, 2.1, z + r - 0.05), 0x5a3f2c)); // the door, facing the farm track (south)
  kit.put('mill', M.paint, paint(place(box(1.5, 0.15, 0.6), x, 1.05, z + r + 0.2), 0x8a8478)); // its step
  for (const [wy, wr] of [[6.5, 3.05], [9.5, 2.8], [12, 2.6]]) for (const a of [0.9, 2.6, 4.4, 5.6]) kit.put('mill', M.paint, paint(place(box(0.55, 0.8, 0.12), x + Math.sin(a) * wr, wy, z + Math.cos(a) * wr, { yaw: a }), 0x3b4a58));
  const g = new THREE.Shape(), hole = new THREE.Path(); // the gallery: a ring 4 m up, posts to the ground, a rail round it
  g.absarc(0, 0, 6.5, 0, Math.PI * 2, false);
  hole.absarc(0, 0, 3.3, 0, Math.PI * 2, true);
  g.holes.push(hole);
  kit.put('gallery', M.paint, paint(new THREE.ExtrudeGeometry(g, { depth: 0.15, bevelEnabled: false, curveSegments: 20 }).rotateX(-Math.PI / 2).translate(x, 3.9, z), WOOD));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, px = x + Math.cos(a) * 6.3, pz = z + Math.sin(a) * 6.3;
    kit.put('gallery', M.paint, paint(place(box(0.16, 3.9, 0.16), px, 1.95, pz), WOOD_DARK));
    kit.put('gallery', M.paint, paint(place(box(0.08, 0.9, 0.08), px, 4.5, pz), WHITE));
  }
  kit.put('gallery', M.paint, paint(new THREE.TorusGeometry(6.3, 0.04, 4, 36).rotateX(Math.PI / 2).translate(x, 4.95, z), WHITE));
  kit.put('cap', M.paint, paint(place(new THREE.CylinderGeometry(1.6, 2.5, 0.7, 8, 1), x, top + 0.35, z), TAR));
  kit.put('cap', M.paint, paint(place(new THREE.ConeGeometry(2.7, 2.6, 8, 1), x, top + 1.9, z), TAR));
  const hx = x + Math.sin(yaw) * 2.3, hz = z + Math.cos(yaw) * 2.3, hy = 16; // the sail hub, 2.3 m out along the axis
  kit.put('cap', M.paint, paint(place(new THREE.CylinderGeometry(0.2, 0.2, 2.4, 8).rotateX(Math.PI / 2).rotateY(yaw), hx - Math.sin(yaw) * 1.1, hy, hz - Math.cos(yaw) * 1.1), WOOD_DARK));
  for (let k = 0; k < 4; k++) {
    const roll = 0.21 + (k * Math.PI) / 2; // the arms, turned a little off the cross
    const arm = (/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ along, /** @type {number} */ side = 0) => kit.put('sail', M.paint, paint(geo.translate(side, along, 0).rotateZ(roll).rotateY(yaw).translate(hx, hy, hz), WOOD_DARK, k - 1.5), { noCast: true });
    arm(box(0.3, 10.5, 0.14), 5.25);
    for (const s of [0.95, 1.45]) arm(box(0.1, 7, 0.06), 6.4, s); // the two long bars of the sail's frame
    for (let t = 3.2; t <= 9.6; t += 1.1) kit.put('sail', M.paint, paint(box(1.7, 0.09, 0.05).translate(1.2, t, 0).rotateZ(roll).rotateY(yaw).translate(hx, hy, hz), 0xe6dcc4), { noCast: true });
  }
}

/** The bulb barn: a tarred-brick shell with a gable roof, a big door on the quay side, and open drying racks along its south face; the stork's pole beside it. */
export function drawBarn(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const { x, z, w, d } = P.BARN, wall = 4.2, ridge = 7.4;
  kit.put('barn', M.paint, paint(place(box(w, wall, d), x, wall / 2, z), 0x8a4a38));
  const roof = new THREE.Shape();
  roof.moveTo(-d / 2 - 0.6, 0); roof.lineTo(0, ridge - wall); roof.lineTo(d / 2 + 0.6, 0);
  kit.put('barn', M.paint, paint(new THREE.ExtrudeGeometry(roof, { depth: w + 1.0, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(x + w / 2 + 0.5, wall, z), 0x4c4440));
  kit.put('barn', M.paint, paint(place(box(0.2, 3.0, 3.2), x - w / 2 - 0.02, 1.5, z), 0x3b2d25)); // the big door, west, toward the quay
  kit.put('barn', M.paint, paint(place(box(0.16, 0.3, 0.16), x - w / 2 - 0.2, 3.2, z), 0xe8e0d0));
  for (let i = 0; i < 5; i++) kit.put('barn', M.paint, paint(place(box(0.7, 0.9, 0.12), x - 6 + i * 3, 2.6, z + d / 2 + 0.02), 0x2f2a28)); // dark vents
  const rz = z + d / 2 + 1.1; // the racks: a frame with slatted shelves, bulbs on them
  for (let i = 0; i <= 6; i++) kit.put('rack', M.paint, paint(place(box(0.14, 2.8, 0.14), x - w / 2 + 1 + i * ((w - 2) / 6), 1.4, rz + 0.5), WOOD_DARK));
  for (const y of [0.9, 1.6, 2.3]) {
    kit.put('rack', M.paint, paint(place(box(w - 2, 0.07, 1.1), x, y, rz), WOOD));
    for (let i = 0; i < 12; i++) kit.put('bulb', M.paint, paint(place(new THREE.IcosahedronGeometry(0.17, 0), x - w / 2 + 1.4 + i * 1.4, y + 0.14, rz + (hash01(i, y, 64) - 0.5) * 0.5), 0xd9b27a, hash01(i, y, 65) - 0.5), { noCast: true });
  }
  const S = P.STORK_POLE; // the stork's pole: a tall post, a cart-wheel and a nest of sticks
  kit.put('pole', M.paint, paint(place(new THREE.CylinderGeometry(0.14, 0.2, S.h, 8), S.x, S.h / 2, S.z), WOOD_DARK));
  kit.put('pole', M.paint, paint(place(new THREE.CylinderGeometry(0.9, 0.9, 0.1, 10), S.x, S.h, S.z), WOOD));
  kit.put('pole', M.paint, paint(place(new THREE.IcosahedronGeometry(0.85, 1), S.x, S.h + 0.35, S.z, { sy: 0.45 }), 0x8a7650, 0.5));
}

/** The poplar rows and the pollard willows: the plan's seeded scatter, each trunk as wide as its collider. */
export function drawTrees(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const t of P.poplars()) {
    const j = hash01(t.x, t.z, 71) - 0.5;
    kit.put('trunk', M.paint, paint(place(new THREE.CylinderGeometry(0.2 * t.s, 0.3 * t.s, 2.6 * t.s, 6), t.x, 1.3 * t.s, t.z), 0x6a5a48));
    kit.put('crown', M.paint, paint(place(new THREE.IcosahedronGeometry(1, 1), t.x, 3.9 * t.s, t.z, { sx: 0.75 * t.s, sy: 2.5 * t.s, sz: 0.75 * t.s }), t.colour, j * 1.5));
  }
  for (const t of P.willows()) {
    const j = hash01(t.x, t.z, 72) - 0.5;
    kit.put('trunk', M.paint, paint(place(new THREE.CylinderGeometry(0.27 * t.s, 0.34 * t.s, 1.7 * t.s, 7), t.x, 0.85 * t.s, t.z), 0x7a6a56));
    for (let k = 0; k < 7; k++) { // the shoots that grow from the pollard's head
      const a = (k / 7) * Math.PI * 2 + j, lean = 0.45;
      kit.put('crown', M.paint, paint(place(new THREE.ConeGeometry(0.09 * t.s, 1.5 * t.s, 4), t.x + Math.sin(a) * 0.35 * t.s, 2.35 * t.s, t.z + Math.cos(a) * 0.35 * t.s, { roll: Math.cos(a) * lean, pitch: -Math.sin(a) * lean }), t.colour, j + k * 0.1));
    }
    kit.put('crown', M.paint, paint(place(new THREE.IcosahedronGeometry(0.75, 1), t.x, 2.1 * t.s, t.z, { sx: t.s, sy: 0.6 * t.s, sz: t.s }), t.colour, j));
  }
}
