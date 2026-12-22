// =============================================================================
// GREECE, the drawn pieces (2 of 2): the Thread Garden (low stone walls, the gate post, three marble cats, the round stone bowl), the Tumble Yard (fallen drums, a broken wall), the Overlook's
// view-mark, the Amphitheatre's stage mark, Temple Court (its low wall, the bench, two cypresses) and the one small plain temple (16 plain columns with square caps, a closed cella, a low roof,
// no sculpture, no frieze), and the edges past the bounds (the ridge's cypresses, the west wall and its cypresses, the east rock face's rocks). The temple is our own shape and is never named.
// =============================================================================

import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './silverleafplan.js';
import { greeceY, surfaceY as surfaceAt, BOWL } from './silverleafheight.js';
import { box, post, cypress, dim, WHITE } from './silverleafparts.js';
import { pine, plantLevel } from './silverleafplants.js';

import { outcrop } from './silverleafrock.js';
const CAT_STONE = 0xf1eee6, WALL = 0xd6cfbd; // marble; the garden wall's stone

/** A wall run drawn as boxes of about 1.6 m, each at its own ground height (so a wall on a slope steps). */
function wallRun(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {readonly number[]} */ run, /** @type {number} */ h, /** @type {number} */ thick, /** @type {number} */ colour) {
  const [x1, z1, x2, z2] = run, len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.round(len / 1.6)), yaw = -Math.atan2(z2 - z1, x2 - x1);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t, y = greeceY(x, z);
    box(kit, M, 'wall', len / n + 0.05, h + 0.35, thick, x, y - 0.35, z, colour, yaw, hash01(x, z, 11) - 0.5);
    box(kit, M, 'wall', len / n + 0.05, 0.08, thick + 0.14, x, y + h, z, dim(colour, 1.05), yaw); // a coping
  }
}

/** A marble cat, sitting on a block, looking south (+z) down the way in. */
function statue(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ x, /** @type {number} */ z) {
  const y = greeceY(x, z);
  box(kit, M, 'marble', 0.8, 0.55, 0.8, x, y, z, 0xd8d2c4);
  kit.put('marble', M.paint, K.paint(K.blob(x, y + 1.0, z - 0.04, 0.34, 61, { detail: 1, squash: 1.35 }), CAT_STONE)); // the body, sitting up
  kit.put('marble', M.paint, K.paint(K.blob(x, y + 1.62, z + 0.04, 0.25, 62, { detail: 1, squash: 0.95 }), CAT_STONE)); // the head
  for (const s of [-1, 1]) kit.put('marble', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.09, 0.2, 4), x + s * 0.14, y + 1.88, z + 0.02), CAT_STONE)); // two ears
  kit.put('marble', M.paint, K.paint(K.place(new THREE.TorusGeometry(0.2, 0.05, 4, 8, Math.PI * 1.3), x + 0.2, y + 0.75, z - 0.2, { pitch: Math.PI / 2 }), CAT_STONE)); // the tail curled round the foot
}

function drawMaze(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const run of P.MAZE_WALLS) wallRun(kit, M, run, P.MAZE.wall, 0.5, WALL);
  const [gx, gz] = [P.MAZE.gatePostAt[0] + 1.6, P.MAZE.gatePostAt[1]], gy = greeceY(gx, gz); // the gate post: a pier capping the east side of the gate's gap
  box(kit, M, 'wall', 0.62, 1.9, 0.62, gx, gy - 0.3, gz, 0xe0d9c6);
  box(kit, M, 'wall', 0.84, 0.16, 0.84, gx, gy + 1.6, gz, 0xece6d6);
  kit.put('rope', M.paint, K.paint(K.place(new THREE.TorusGeometry(0.1, 0.03, 4, 8), gx - 0.34, gy + 1.0, gz + 0.1, { yaw: Math.PI / 2 }), 0x6a8fc4)); // the blue ring the yarn is tied to
  for (const [x, z] of P.MAZE.statueAt) statue(kit, M, x, z);
  const b = P.MAZE.bowlAt, y = greeceY(b.x, b.z); // the round stone bowl: a low plinth, a thick lip, a dark hollow
  post(kit, M, 'wall', b.r * 0.9, b.r, 0.26, b.x, y, b.z, 0xd8d2c4, 16); // (low: a basin set in the floor that she steps over, the plan has it as a place, not a wall)
  kit.put('wall', M.paint, K.paint(K.place(new THREE.TorusGeometry(b.r * 0.82, 0.12, 5, 18), b.x, y + 0.3, b.z, { pitch: Math.PI / 2 }), 0xe6e0d0));
  kit.put('dark', M.paint, K.paint(K.place(new THREE.CircleGeometry(b.r * 0.78, 16), b.x, y + 0.27, b.z, { pitch: -Math.PI / 2 }), 0x4d5f66), { noCast: true });
}

function drawYard(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  /** [x, z, height, length, yaw] of the five fallen drums (the plan's colliders' places) */
  const drums = [[-40, -30, 0.4, 1.8, 0.3], [-37.2, -33.2, 0.8, 2.0, -0.6], [-31, -30, 1.2, 2.0, 1.1], [-27, -34, 0.8, 1.6, 0.2], [-42, -35, 0.4, 1.8, -0.3]];
  for (const [x, z, h, len, yaw] of drums) { // a drum lies on its side: a thick cylinder with its axis flat
    const g = new THREE.CylinderGeometry(h / 2, h / 2, len, 10, 1);
    g.rotateZ(Math.PI / 2);
    kit.put('drum', M.paint, K.paint(K.place(g, x, greeceY(x, z) + h / 2, z, { yaw }), 0xd4cdb8, hash01(x, z, 12) - 0.5));
    kit.put('drum', M.paint, K.paint(K.place(new THREE.CylinderGeometry(h / 2 * 0.9, h / 2 * 0.9, 0.04, 10).rotateZ(Math.PI / 2), x + Math.cos(yaw) * len / 2, greeceY(x, z) + h / 2, z - Math.sin(yaw) * len / 2, { yaw }), 0xbfb8a4));
  }
  for (const [x, w, h] of [[-33, 1.5, 1.2], [-31.2, 1.3, 0.75], [-29, 1.4, 1.0]]) box(kit, M, 'drum', w, h + 0.3, 0.55, x, greeceY(x, -36) - 0.3, -36, 0xd6cfbd, 0, hash01(x, 0, 13) - 0.5); // the broken wall, three stumps of different heights
  box(kit, M, 'drum', 0.8, 0.28, 0.8, -37.4, greeceY(-37.4, -28.6), -28.6, 0xcfc8b4, 0.5); // a fallen capital
  const o = P.GREECE_POIS[7]; // the Overlook's view-mark, a round slab at the ledge's edge
  kit.put('drum', M.paint, K.paint(K.place(new THREE.CylinderGeometry(1.1, 1.1, 0.05, 16), o.x, greeceY(o.x, o.z) + 0.03, o.z), 0xe2dcc8));
}

function drawAmph(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const y = greeceY(BOWL.x, BOWL.z);
  kit.put('drum', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.55, 0.55, 0.05, 14), BOWL.x, y + 0.03, BOWL.z), 0x9b8f78)); // the stage's centre mark: a round dark slab
}

function drawCourt(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const run of P.COURT_WALL) wallRun(kit, M, run, 0.6, 0.4, 0xdad3c0);
  for (let z = -3; z > -19.5; z -= 1.7) box(kit, M, 'wall', 3.1, 0.07, 0.42, 0, greeceY(0, z) - 0.02, z, 0xe6dfcb, 0, hash01(0, z, 14) - 0.5); // the flight of wide steps: a tread's edge every 1.7 m (the ground under them is the sloped stair)
  const b = P.COURT_BENCH, y = greeceY(b.x, b.z);
  box(kit, M, 'wall', 2.0, 0.1, 0.6, b.x, y + 0.42, b.z, P.LOOK.stone); // the bench, facing south over the hill and the sea
  for (const s of [-1, 1]) box(kit, M, 'wall', 0.3, 0.42, 0.55, b.x + s * 0.7, y, b.z, P.LOOK.stoneShade);
  for (const [x, z] of P.COURT_CYPRESSES) cypress(kit, M, x, greeceY(x, z), z, 1.9, 0x54704c);
}

function drawTemple(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const T = P.TEMPLE, y = greeceY(T.x, T.z);
  box(kit, M, 'marble', T.w + 0.8, 0.12, T.d + 0.8, T.x, y, T.z, 0xe4dfd0); // the stylobate, a thin slab flush with the court
  for (const k of [1, 2]) box(kit, M, 'marble', 5 + k * 0.4, 0.05, 0.4, T.x, y + 0.12 - k * 0.05 + 0.03, T.z + T.d / 2 + 0.4 + k * 0.1, 0xd9d3c2); // the porch's two shallow steps, floor she may walk and sit on
  const cella = [T.w - 1.6, T.d - 2];
  box(kit, M, 'marble', cella[0], 3.2, cella[1], T.x, y + 0.12, T.z, 0xece7d8); // the cella: a closed block, no inside
  box(kit, M, 'dark', 1.4, 2.2, 0.08, T.x, y + 0.12, T.z + cella[1] / 2 + 0.02, 0x4a4234); // its door, a dark recess
  for (const [x, z] of P.templeColumns()) { // plain unfluted columns with a square cap, no base, no carving
    post(kit, M, 'marble', 0.27, 0.32, 3.0, x, y + 0.12, z, WHITE, 8);
    box(kit, M, 'marble', 0.85, 0.2, 0.85, x, y + 3.12, z, 0xe6e0d0);
  }
  box(kit, M, 'marble', T.w + 0.4, 0.45, T.d + 0.4, T.x, y + 3.32, T.z, 0xeae4d4); // the architrave: one plain band, no frieze
  for (const s of [-1, 1]) kit.put('roof', M.paint, K.paint(K.place(new THREE.BoxGeometry(T.w + 1.0, 0.18, (T.d + 1.0) / 2 / Math.cos(0.2)), T.x, y + 4.0 + 0.3, T.z + s * (T.d + 1) / 4, { roll: 0, pitch: s * 0.2 }), 0xc9b9a0)); // a low roof: two shallow pitches, the eaves low and the ridge high (they were turned the other way, a valley)
  box(kit, M, 'roof', T.w + 1.0, 0.26, 0.2, T.x, y + 4.0 + 0.5, T.z, 0xbdad94); // the ridge
}

function drawEdges(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const B = P.GREECE_BOUNDS;
  for (let x = -62; x <= 62; x += 5) cypress(kit, M, x + hash01(x, 1, 21) * 2, surfaceAt(x, B.minZ - 4), B.minZ - 4 - hash01(x, 2, 22) * 2.5, 2.0 + hash01(x, 3, 23) * 0.6, 0x4f6a48); // the north ridge's line of cypresses against the sky
  for (let z = -38; z <= 38; z += 3) wallRun(kit, M, [B.minX - 0.6, z, B.minX - 0.6, z + 3], 0.9, 0.5, 0xd2cab6); // the west wall, a low stone wall
  for (let z = -36; z <= 36; z += 9) cypress(kit, M, B.minX - 4, surfaceAt(B.minX - 4, z), z + hash01(z, 1, 24) * 2, 2.0 + hash01(z, 2, 25) * 0.5, 0x54704c); // a row of cypresses behind it
  for (let z = -38; z <= 30; z += 6) { // the east rock face: grey boulders against the rise
    const x = B.maxX + 1.2 + hash01(z, 1, 26) * 1.4, y = surfaceAt(x, z);
    for (const g of outcrop(x, y, z, 1.8 + hash01(z, 2, 27) * 1.2, 70 + z)) kit.put('rock', M.paint, g); // bedded limestone in two layers with lichen (silverleafrock.js)
  }
  for (let z = -34; z <= 24; z += 14) { const x = B.maxX + 6, y = surfaceAt(x, z); if (plantLevel(kit) !== 'lite') { pine(kit, M, { x, z, s: 1.7, colour: 0x4a6a4a }, plantLevel(kit) === 'low', y); continue; } post(kit, M, 'bark', 0.1, 0.17, 2.2, x, y, z, 0x5f4a34, 6); kit.put('pine', M.paint, K.paint(K.place(new THREE.ConeGeometry(1.3, 3.0, 7), x, y + 3.3, z), 0x4a6a4a)); }
}
/** Part 2 of the stage's drawing. */
export function drawGardenCourtAndEdges(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  drawMaze(kit, M);
  drawYard(kit, M);
  drawAmph(kit, M);
  drawCourt(kit, M);
  drawTemple(kit, M);
  drawEdges(kit, M);
}
