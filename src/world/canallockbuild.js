// Canal Lock: the drawn ground and the lock (slice 1). The terrace the upper pound sits on, the lawn and the stone steps beside the lock, the retaining walls (drawn exactly where the ground's own edge rule makes a wall), the stone lock with its
// gates, balance beams, ladders and windlass posts, the weir and the footbridge, and the paths on the raised ground. Every number is canallockplan.js's or canallockground.js's; nothing here is a second copy of a position.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import * as P from './canallockplan.js';
import * as G from './canallockground.js';
import { box, flat, slab, wallRun } from './canallockkit.js';
import { hash01 } from './hashmath.js';

const GRASS = 0x78985f; // the meadow's grey-green (canallock.js paints the lawn with the same hex)
const WALL = 0x8a857b, WALL_DARK = 0x77736a, COPING = 0xa09b8f; // the lock's grey stone
const BLACK = P.LOOK.gate, WHITE = P.LOOK.gateWhite, IRON = 0x34373a;
const CH = Object.freeze({ half: P.LOCK.chamberW / 2, z: (P.POUNDS.upper.minZ + P.POUNDS.upper.maxZ) / 2 }); // the chamber is 2.6 m wide, down the middle of the lock

/** @typedef {import('./canallockkit.js').Mats} Mats */
const gy = (/** @type {number} */ x, /** @type {number} */ z) => G.CANALLOCK_GROUND.y(x, z);

/** The terrace: stone body with a grass top over the whole raised bank, the slope down to the meadow, and the lawn beside the stairs. */
function drawTerrace(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  const T = G.TERRACE, w = T.maxX - T.minX, cx = (T.minX + T.maxX) / 2, d = T.flatMaxZ - T.minZ;
  box(kit, M, 'stone', cx, -0.1, (T.minZ + T.flatMaxZ) / 2, w, T.y + 0.1 - 0.03, d, WALL_DARK, 0.1);
  slab(kit, M, 'grass', cx, T.minZ, T.y, cx, T.flatMaxZ, T.y, w, GRASS, 0.1);
  slab(kit, M, 'grass', cx, T.flatMaxZ, T.y, cx, T.slopeMaxZ, 0, w, GRASS, 0.05);
  const s = G.STAIR_RUN;
  slab(kit, M, 'grass', s.x0, s.z, 0, s.x1, s.z, P.STAIRS.riseM, s.w, GRASS, 0.05); // the lawn along the stairs
  slab(kit, M, 'grass', s.x1, s.z, P.STAIRS.riseM, T.minX, s.z, P.STAIRS.riseM, s.w, GRASS, 0.05);
  const n = G.NORTH_RAMP;
  slab(kit, M, 'grass', n.x0, n.z, 0, n.x1, n.z, T.y, n.w, GRASS, 0.08); // the north bank's grass ramp
  // the walls her ground makes: the lawn's south face, the terrace's west face down the slope, the north ramp's two sides and the terrace's north-west corner
  const topAt = (/** @type {number} */ dx, /** @type {number} */ dz) => (/** @type {number} */ x, /** @type {number} */ z) => gy(x + dx, z + dz);
  wallRun(kit, M, 'stone', s.x0, G.LAWN.z1, T.minX, G.LAWN.z1, 0.3, topAt(0, -0.2), WALL);
  wallRun(kit, M, 'stone', T.minX, G.LAWN.z1, T.minX, T.slopeMaxZ, 0.3, topAt(0.2, 0), WALL);
  wallRun(kit, M, 'stone', n.x0, n.z + n.w / 2, n.x1, n.z + n.w / 2, 0.3, topAt(0, -0.2), WALL);
  wallRun(kit, M, 'stone', n.x0, n.z - n.w / 2, n.x1, n.z - n.w / 2, 0.3, topAt(0, 0.2), WALL);
  wallRun(kit, M, 'stone', T.minX, T.minZ, T.minX, n.z - n.w / 2, 0.3, topAt(0.2, 0), WALL);
  wallRun(kit, M, 'stone', T.minX, n.z + n.w / 2, T.minX, P.POUNDS.upper.minZ, 0.3, topAt(0.2, 0), WALL);
}

/** The towpath's stone steps (24 of them, 0.5 m of path and 0.1 m of rise each: the ground under them is the 1-in-5 ramp, and each tread's top is the ramp's height at its back edge, so the grass never covers one), and the earth paths on the raised ground. */
function drawSteps(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  const s = G.STAIR_RUN, n = 24, run = P.STAIRS.runM / n;
  for (let i = 0; i < n; i++) {
    const x = s.x0 + (i + 0.5) * run, top = gy(Math.min(x + run / 2, s.x1), P.STAIRS.z) + (i < 3 ? -0.012 : 0.005); // the first three treads stay under 0.3 m (litter to the solid-props test; the grass shows a hair over their backs)
    box(kit, M, 'stone', x, 0, P.STAIRS.z, run - 0.01, top, P.TOWPATH.w, i % 2 ? 0x9d968a : 0xa39c90, hash01(x, 3, 71) * 0.2);
  }
  flat(kit, M, 'path', s.x1, P.TOWPATH.z, P.TOWPATH.maxX, P.TOWPATH.z, P.TOWPATH.w, G.TERRACE.y + 0.02, P.LOOK.earth, 0.1);
  const [ax, az, bx, bz] = P.PATHS[2].segs[0];
  flat(kit, M, 'path', ax, az, bx, bz, P.PATHS[2].w, G.TERRACE.y + 0.02, P.LOOK.earth, 0.1);
}

/** The stone edging of both pounds, at the waterline. */
function drawEdging(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  const gap = [G.FOOT_DECK.minX - 0.1, G.FOOT_DECK.maxX + 0.1]; // the footbridge's deck runs over the edging: a break in it, so she never walks through a stone
  for (const pound of [P.POUNDS.lower, P.POUNDS.upper]) {
    const y = pound.waterY;
    for (const z of [pound.minZ - 0.15, pound.maxZ + 0.15]) {
      const runs = pound === P.POUNDS.lower ? [[pound.minX, gap[0]], [gap[1], pound.maxX]] : [[pound.minX, pound.maxX]];
      for (const [x0, x1] of runs) box(kit, M, 'stone', (x0 + x1) / 2, y - 0.1, z, x1 - x0, 0.25, 0.3, COPING, 0.2, 0, { noCast: true });
    }
  }
}

/** The lock: a stone block either side of the chamber, the coping, the black-and-white gates (shut), the balance beams, the iron ladders, the chamber's floor. */
function drawLock(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  const L = G.BLOCK, w = L.maxX - L.minX, cx = (L.minX + L.maxX) / 2;
  for (const [z0, z1] of [[L.minZ, CH.z - CH.half], [CH.z + CH.half, L.maxZ]]) {
    box(kit, M, 'stone', cx, -1.3, (z0 + z1) / 2, w, L.y + 1.3, z1 - z0, WALL, 0.1);
    box(kit, M, 'stone', cx, L.y, (z0 + z1) / 2, w + 0.2, 0.1, z1 - z0 + 0.2, COPING, 0.2); // the coping
  }
  box(kit, M, 'stone', cx, -1.4, CH.z, w, 0.1, P.LOCK.chamberW, 0x4a4f4c, 0); // the chamber floor
  for (const z of [L.minZ - 0.02, L.maxZ + 0.02]) for (const y of [0.6, 1.4, 2.2]) box(kit, M, 'stone', cx, y, z, w, 0.05, 0.05, WALL_DARK, 0); // the courses of the stone, on both outer faces
  for (const x of [L.minX, L.maxX]) for (const s of [-1, 1]) { // the gates: a leaf from each wall, meeting in a mitre that points up the canal (shut); black timber, white rails
    const hx = x === L.minX ? x + 0.2 : x - 1.0, heel = CH.z + s * CH.half, run = 0.55, len = Math.hypot(run, CH.half), yaw = -Math.atan2(CH.z - heel, run);
    const gx = hx + run / 2, gz = (heel + CH.z) / 2;
    box(kit, M, 'black', gx, -0.6, gz, len, 3.6, 0.28, BLACK, 0.1, yaw);
    box(kit, M, 'white', gx, 2.85, gz, len + 0.04, 0.2, 0.3, WHITE, 0.05, yaw); // the white top rail
    box(kit, M, 'white', gx, 1.4, gz, len + 0.04, 0.12, 0.3, WHITE, 0.05, yaw); // a white band
    // the balance beam: long, black, a white tip, lying over the coping beside the gate (the lower gate's beams point east, the upper gate's west) and rising a little
    const bd = x === L.minX ? 1 : -1, bz = heel + s * 0.55, bx = hx + (bd > 0 ? 0 : 1.0);
    box(kit, M, 'black', bx + bd * 2.1, L.y + 0.12, bz, 4.2, 0.2, 0.22, BLACK, 0.1, 0, { roll: bd * 0.03 });
    box(kit, M, 'white', bx + bd * 3.9, L.y + 0.2, bz, 0.5, 0.21, 0.23, WHITE, 0);
  }
  for (const x of [-3, 3]) for (const s of [-1, 1]) { // iron ladders in the chamber walls, down to the water
    const z = CH.z + s * (CH.half - 0.04);
    for (const o of [-0.2, 0.2]) box(kit, M, 'iron', x + o, -0.6, z, 0.05, 3.6, 0.06, IRON, 0);
    for (let k = 0; k < 8; k++) box(kit, M, 'iron', x, -0.3 + k * 0.45, z, 0.45, 0.04, 0.06, IRON, 0);
  }
  for (const k of P.WINDLASS_POSTS) { // the windlass posts: a grey post and a red crank
    const y = gy(k.x, k.z);
    kit.put('iron', M.paint,K.paint(K.place(new THREE.CylinderGeometry(k.r, k.r * 1.15, 1.1, 8), k.x, y + 0.55, k.z), 0x6a6d70));
    box(kit, M, 'crank', k.x, y + 1.1, k.z, 0.15, 0.1, 0.15, P.LOOK.crank, 0);
    box(kit, M, 'crank', k.x + 0.3, y + 1.1, k.z, 0.7, 0.09, 0.09, P.LOOK.crank, 0, 0.5);
    box(kit, M, 'crank', k.x + 0.62, y + 1.1, k.z + 0.16, 0.09, 0.09, 0.36, P.LOOK.crank, 0, 0.5);
  }
}

/** The weir and the footbridge at x -22: a low stone sill across the pound, white foam below it, plank deck with rails, stone abutments. */
function drawWeir(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  const W = P.WEIR, F = P.FOOTBRIDGE, lo = P.POUNDS.lower, len = lo.maxZ - lo.minZ;
  box(kit, M, 'stone', W.x, -0.4, (lo.minZ + lo.maxZ) / 2, 1.2, 0.5, len, WALL, 0.1, 0, { noCast: true });
  for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) box(kit, M, 'white', W.x - 0.8 - i * 0.6 - (j % 2) * 0.25, 0.05, lo.minZ + 1 + j * 2 + hash01(i, j, 73) * 0.4, 0.12, 0.02, 0.8 + hash01(j, i, 72) * 0.6, WHITE, 0, 0, { noCast: true }); // broken foam below the sill
  const dl = G.FOOT_DECK.maxZ - G.FOOT_DECK.minZ, dz = (G.FOOT_DECK.minZ + G.FOOT_DECK.maxZ) / 2; // the deck, exactly the footprint she is lifted on
  box(kit, M, 'wood', F.x, 0.0, dz, F.w, G.FOOT_DECK_TOP, dl, 0x7a5a3a, 0.2);
  for (let k = 0; k < 18; k++) box(kit, M, 'woodDark', F.x, G.FOOT_DECK_TOP - 0.005, G.FOOT_DECK.minZ + 0.3 + k * ((dl - 0.6) / 17), F.w + 0.02, 0.02, 0.07, 0x5a3f28, 0, 0, { noCast: true });
  for (const s of [-1, 1]) {
    box(kit, M, 'white', F.x + s * (F.w / 2 + 0.04), 0.82, dz, 0.07, 0.07, dl, WHITE, 0.05); // the rail
    for (let k = 0; k < 6; k++) box(kit, M, 'white', F.x + s * (F.w / 2 + 0.04), G.FOOT_DECK_TOP, G.FOOT_DECK.minZ + 0.1 + k * ((dl - 0.2) / 5), 0.08, 0.72, 0.08, WHITE, 0);
  }
}

/** The painted ground, the walls and the lock, into `kit`. */
export function drawStructures(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  drawTerrace(kit, M);
  drawSteps(kit, M);
  drawEdging(kit, M);
  drawLock(kit, M);
  drawWeir(kit, M);
}
