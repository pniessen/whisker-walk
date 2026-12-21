// GEYSER BASIN: THE DRAWN PIECES (kettlestageb.js calls these). Every number is kettleplan.js's (geyserbasinplan.js); the pieces are plain geometry painted one colour each and merged into two meshes.
// Nothing here is solid (the plan's colliders are the solid things); nothing draws a random number: the small jitter is hash01 of the piece's own place.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './kettleplan.js';

/** @typedef {{ put: (part: string, mat: THREE.Material, geo: THREE.BufferGeometry, o?: { noCast?: boolean }) => void }} Kit */
/** @typedef {ReturnType<typeof K.hollowMaterials>} Mats */

const L = P.LOOK;
const WOOD_DARK = 0x8d6a49, WOOD_LINE = 0x7c5b3e, RAIL = 0xb89468;
const POOL_COLOURS = /** @type {Record<string, number>} */ ({ gold: 0xe6b73c, green: 0x62b56a, blue: 0x4fa3d8, rust: 0xcf6f38 });
const RAINBOW = [0xd9503f, 0xe88a3a, 0xf0cf4a, 0x6fbf6a, 0x4aa9d6, 0x7a72d4]; // the rainbow pool's rings, outside in
const RIM = 0xf6efda; // the pools' pale mineral rim
const SHELF_EDGE = -18.5; // where the shelf spur's boards end and the paw-deep ledge begins (the pool's east edge)

/** A painted box: size w x h x d, its centre at (x, y, z), turned `yaw`. */
const box = (/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number[]} */ at, /** @type {number[]} */ size, /** @type {number} */ hex, yaw = 0, noCast = false) =>
  kit.put('b', M.paint, K.paint(K.place(new THREE.BoxGeometry(size[0], size[1], size[2]), at[0], at[1], at[2], { yaw }), hex, 0), { noCast });
/** A flat painted ellipse lying on the ground at height y. */
const flatDisc = (/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ hex, seg = 28) =>
  kit.put('f', M.paint, K.paint(K.place(new THREE.CircleGeometry(1, seg), x, y, z, { sx: rx, sy: rz, pitch: -Math.PI / 2 }), hex, 0), { noCast: true });

/** Is (x, z) on a board of a path group other than `gi`, or on the deck? (Plank lines stop where another board's lines run, so a junction is one set of planks, not a grid.) */
function onOtherBoards(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ gi) {
  const D = P.DECK;
  if (x >= D.x0 && x <= D.x1 && z >= D.z0 && z <= D.z1) return true;
  return P.PATHS.some((g, k) => k !== gi && g.segs.some(([ax, az, bx, bz]) => x >= Math.min(ax, bx) - g.w / 2 && x <= Math.max(ax, bx) + g.w / 2 && z >= Math.min(az, bz) - g.w / 2 && z <= Math.max(az, bz) + g.w / 2 && k < gi));
}

/** The boardwalks: each segment a slab, with a dark plank line every 0.55 m across it. The shelf spur stops at the pool's edge (the ledge takes over). */
export function drawBoardwalks(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  P.PATHS.forEach((g, gi) => {
    for (const [ax0, az0, bx0, bz0] of g.segs) {
      const spur = g.w === 2;
      const ax = ax0, az = az0, bx = spur ? Math.max(bx0, SHELF_EDGE) : bx0, bz = bz0;
      const len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
      const ext = g.w / 2, from = spur ? 0 : -ext, to = len + (spur ? 0 : ext); // a corner is square: each end runs half a width on
      const cx = ax + ux * (from + to) / 2, cz = az + uz * (from + to) / 2, yaw = Math.atan2(-uz, ux);
      box(kit, M, [cx, 0, cz], [to - from, 0.12, g.w], P.LOOK.wood, yaw);
      for (let t = from + 0.3; t < to - 0.1; t += 0.55) {
        if (onOtherBoards(ax + ux * t, az + uz * t, gi)) continue;
        kit.put('f', M.paint, K.paint(K.place(new THREE.PlaneGeometry(0.05, g.w), ax + ux * t, 0.062, az + uz * t, { pitch: -Math.PI / 2, yaw }), WOOD_LINE, 0), { noCast: true });
      }
    }
  });
}

/** The rail posts (each a collider of the plan) and a top rail between every two posts that stand within a metre of each other (so a gap in a ring stays a gap). */
export function drawRails(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const ps = P.rails();
  for (const [x, z] of ps) box(kit, M, [x, 0.45, z], [0.12, 0.9, 0.12], RAIL, 0);
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      const dx = ps[j][0] - ps[i][0], dz = ps[j][1] - ps[i][1], d = Math.hypot(dx, dz);
      if (d > 1.0 || d < 0.3) continue;
      box(kit, M, [(ps[i][0] + ps[j][0]) / 2, 0.8, (ps[i][1] + ps[j][1]) / 2], [d, 0.07, 0.07], RAIL, Math.atan2(-dz, dx), true);
    }
  }
}

/** The hot pools: the rainbow pool's six rings, the four colour-ringed pools (pale rim, colour, a lighter heart), and the warm shelf. */
export function drawPools(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const R = P.POOLS[0], rx = (R.w ?? 0) / 2, rz = (R.d ?? 0) / 2;
  flatDisc(kit, M, R.x, 0.02, R.z, rx + 0.6, rz + 0.6, RIM);
  RAINBOW.forEach((hex, i) => flatDisc(kit, M, R.x, 0.035 + i * 0.01, R.z, rx * (1 - i * 0.15), rz * (1 - i * 0.15), hex, 36));
  const S = P.SHELF; // the warm shelf: a pale, shallow ledge on the pool's east side
  kit.put('f', M.paint, K.paint(K.place(new THREE.PlaneGeometry(S.w, S.d), S.x, 0.09, S.z, { pitch: -Math.PI / 2 }), 0xb9e0cf, 0), { noCast: true });
  for (const p of P.POOLS.slice(1)) {
    const c = POOL_COLOURS[p.colour] ?? 0x6fb8ad;
    flatDisc(kit, M, p.x, 0.02, p.z, p.r + 0.8, p.r + 0.8, RIM);
    flatDisc(kit, M, p.x, 0.035, p.z, p.r + 0.2, p.r + 0.2, c);
    flatDisc(kit, M, p.x, 0.05, p.z, p.r * 0.62, p.r * 0.62, L.water);
    flatDisc(kit, M, p.x, 0.065, p.z, p.r * 0.28, p.r * 0.28, 0xb4e2d4);
  }
}

/** The mud pots: a brown patch with four low domes, each with a dark wet centre. */
export function drawMud(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const U = P.MUD_POTS;
  kit.put('f', M.paint, K.paint(K.place(new THREE.PlaneGeometry(U.w + 1.2, U.d + 1.2), U.x, 0.02, U.z, { pitch: -Math.PI / 2 }), 0x9b8363, 0), { noCast: true });
  kit.put('f', M.paint, K.paint(K.place(new THREE.PlaneGeometry(U.w, U.d), U.x, 0.035, U.z, { pitch: -Math.PI / 2 }), 0x6d5644, 0), { noCast: true });
  U.pots.forEach(([x, z], i) => {
    kit.put('b', M.paint, K.paint(K.place(new THREE.SphereGeometry(0.62, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2), x, 0, z, { sy: 0.5 }), 0x86705a, hash01(x, z, 4) * 2 - 1));
    flatDisc(kit, M, x, 0.32, z, 0.26 - i * 0.01, 0.26 - i * 0.01, 0x4b3a2e, 10);
  });
}

/** The big geyser: three pale terraces rising to a gold crown and a small teal crater (it stays fenced; the plan's collider is one circle round it). */
export function drawGeyser(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const G = P.GEYSER;
  const tier = (/** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ h, /** @type {number} */ y, /** @type {number} */ hex) =>
    kit.put('b', M.paint, K.paint(K.place(new THREE.CylinderGeometry(1, 1.1, h, 20), G.x, y, G.z, { sx: rx, sz: rz }), hex, 0));
  flatDisc(kit, M, G.x, 0.02, G.z, G.w / 2 + 1.2, G.d / 2 + 1.2, 0xeadfc2, 32);
  tier(G.w / 2, G.d / 2, 0.36, 0.18, 0xe6d8b8);
  tier(G.w / 2 * 0.72, G.d / 2 * 0.72, 0.36, 0.54, 0xdccaa0);
  tier(G.w / 2 * 0.42, G.d / 2 * 0.42, 0.44, 0.94, 0xd9b97e);
  flatDisc(kit, M, G.x, 1.17, G.z, 1.15, 0.85, 0x5aa39c, 18);
  flatDisc(kit, M, G.x, 1.18, G.z, 0.5, 0.36, 0xc9efe3, 14);
}

/** The six vents (a ring of rust, a pale cone, a dark mouth) and the three paw plates on the boards beside them. */
export function drawVents(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const v of P.VENTS) {
    flatDisc(kit, M, v.x, 0.02, v.z, 1.3, 1.3, L.rust, 16);
    kit.put('b', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.35, 0.75, 0.55, 10), v.x, 0.27, v.z), 0xd8c59c, hash01(v.x, v.z, 2)));
    flatDisc(kit, M, v.x, 0.56, v.z, 0.28, 0.28, 0x5a4a40, 10);
  }
  for (const [x, z] of P.PLATES) {
    flatDisc(kit, M, x, 0.075, z, 0.52, 0.52, 0x7fc2b6, 16);
    flatDisc(kit, M, x, 0.085, z + 0.1, 0.2, 0.17, 0x2f7f78, 10); // the pad
    [[-0.22, -0.14], [-0.08, -0.26], [0.08, -0.26], [0.22, -0.14]].forEach(([dx, dz]) => flatDisc(kit, M, x + dx, 0.085, z + dz, 0.07, 0.07, 0x2f7f78, 8));
  }
}

/** The viewing deck: a pale-planked stage 16 x 8 m, a darker edge, two benches along its north side facing the geyser. */
export function drawDeck(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const D = P.DECK, cx = (D.x0 + D.x1) / 2, cz = (D.z0 + D.z1) / 2, w = D.x1 - D.x0, d = D.z1 - D.z0;
  box(kit, M, [cx, 0.015, cz], [w, 0.11, d], WOOD_DARK, 0);
  for (let x = D.x0 + 0.4; x < D.x1; x += 0.6) kit.put('f', M.paint, K.paint(K.place(new THREE.PlaneGeometry(0.05, d), x, 0.072, cz, { pitch: -Math.PI / 2 }), WOOD_LINE, 0), { noCast: true });
  for (let i = 0; i < D.benches; i++) {
    const { x: bx, z: bz } = P.BENCHES[i];
    box(kit, M, [bx, 0.42, bz], [2.4, 0.08, 0.55], 0xc7a272, 0);
    box(kit, M, [bx, 0.75, bz - 0.28], [2.4, 0.5, 0.07], 0xc7a272, 0);
    for (const dx of [-1, 1]) box(kit, M, [bx + dx * 1.05, 0.2, bz], [0.1, 0.4, 0.5], WOOD_LINE, 0);
  }
}

/** The ranger hut (8 x 6 m, door on its north wall facing the spawn court), a gable roof, two windows, and the map sign beside it. */
export function drawHut(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const H = P.RANGER_HUT, x0 = H.x - H.w / 2, z1 = H.z - H.d / 2; // the north wall's z
  box(kit, M, [H.x, 1.3, H.z], [H.w, 2.6, H.d], 0xdcc9a0, 0);
  const shape = new THREE.Shape([new THREE.Vector2(-H.d / 2 - 0.5, 0), new THREE.Vector2(H.d / 2 + 0.5, 0), new THREE.Vector2(0, 1.9)]);
  const roof = new THREE.ExtrudeGeometry(shape, { depth: H.w + 1, bevelEnabled: false }); // the gable runs east-west
  kit.put('b', M.paint, K.paint(K.place(roof.translate(0, 0, -(H.w + 1) / 2), H.x, 2.6, H.z, { yaw: Math.PI / 2 }), 0x8f5d3e, 0));
  box(kit, M, [-38, 0.95, z1 - 0.02], [1.1, 1.9, 0.1], 0x6e4a2f, 0, true);
  box(kit, M, [x0 + 1.6, 1.5, z1 - 0.03], [1.0, 0.8, 0.08], 0xbfe0e8, 0, true);
  box(kit, M, [x0 + H.w - 1.6, 1.5, z1 - 0.03], [1.0, 0.8, 0.08], 0xbfe0e8, 0, true);
  box(kit, M, [x0 - 0.03, 1.5, H.z], [0.08, 0.8, 1.0], 0xbfe0e8, 0, true);
  const S = P.MAP_SIGN; // two posts and a board with a pale map on it
  box(kit, M, [S.x - 0.6, 0.65, S.z], [0.1, 1.3, 0.1], WOOD_LINE, 0);
  box(kit, M, [S.x + 0.6, 0.65, S.z], [0.1, 1.3, 0.1], WOOD_LINE, 0);
  box(kit, M, [S.x, 1.15, S.z], [1.4, 0.9, 0.08], 0x8d6a49, 0);
  box(kit, M, [S.x, 1.15, S.z - 0.05], [1.2, 0.7, 0.03], 0xefe2c0, 0, true);
  box(kit, M, [S.x, 1.15, S.z - 0.07], [0.4, 0.4, 0.03], 0x6fbf6a, 0, true); // a green blot for the basin
}

/** The plan's seeded scatters: mineral ledges (pale crust, squashed rocks) and a few dry shrubs. */
export function drawScatter(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  P.crustLedges().forEach((c, i) => {
    kit.put('b', M.paint, K.paint(K.place(new THREE.DodecahedronGeometry(0.6 * c.s, 0), c.x, 0.12 * c.s, c.z, { sy: 0.5, yaw: i }), i % 2 ? 0xcbb98f : 0xd9c9a8, hash01(c.x, c.z, 6)));
  });
  P.dryShrubs().forEach((s, i) => {
    kit.put('b', M.paint, K.paint(K.blob(s.x, 0.3 * s.s, s.z, 0.55 * s.s, 70 + i), i % 2 ? 0x7d8f6a : 0x8a9c76, hash01(s.x, s.z, 8) * 2 - 1));
  });
}

/** The edge of the ground: a plain low rail wall all round, 0.8 m outside the bounds (the cat's walk stops at the bounds, so it is only what she sees, and nothing she can stand in). */
export function drawEdge(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const B = P.KETTLE_BOUNDS, e = -0.8, w = B.maxX - B.minX - 2 * e, d = B.maxZ - B.minZ - 2 * e;
  for (const y of [0.45, 0.85]) {
    box(kit, M, [0, y, B.minZ + e], [w, 0.07, 0.07], WOOD_DARK, 0, true);
    box(kit, M, [0, y, B.maxZ - e], [w, 0.07, 0.07], WOOD_DARK, 0, true);
    box(kit, M, [B.minX + e, y, 0], [0.07, 0.07, d], WOOD_DARK, 0, true);
    box(kit, M, [B.maxX - e, y, 0], [0.07, 0.07, d], WOOD_DARK, 0, true);
  }
  for (let x = B.minX + e; x <= B.maxX - e + 0.01; x += 3) { box(kit, M, [x, 0.5, B.minZ + e], [0.12, 1, 0.12], WOOD_DARK, 0, true); box(kit, M, [x, 0.5, B.maxZ - e], [0.12, 1, 0.12], WOOD_DARK, 0, true); }
  for (let z = B.minZ + 3 + e; z < B.maxZ - e - 1; z += 3) { box(kit, M, [B.minX + e, 0.5, z], [0.12, 1, 0.12], WOOD_DARK, 0, true); box(kit, M, [B.maxX - e, 0.5, z], [0.12, 1, 0.12], WOOD_DARK, 0, true); }
}
