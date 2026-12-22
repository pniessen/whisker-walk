// Railway Halt, stage b: the drawn place. The track and its buffers, the fences, the platforms, shelter, office, signal box, board, crossing and the standing train (railwayhaltparts.js), the seeded trees,
// the oak and the meadow bench, the pond's bank and a hedge round the edge. Fills ST.b when it loads (railwayhaltstages.js); railwayhalt.js calls draw(scene) inside its own withLocalUuids.
import * as THREE from 'three';
import { ST } from './railwayhaltstages.js';
import * as P from './railwayhaltplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { createRailwayhaltLife } from './railwayhaltlife.js';
import { box, benchAt, drawPlatforms, drawShelter, drawOffice, drawSignalBox, drawBoard, drawCrossing, drawTrain } from './railwayhaltparts.js';

const L = P.LOOK;
/** @typedef {K.Kit} Kit */
/** @typedef {K.Mats} Mats */

/** One straight track: a ballast bed (the lane's gravel across it at the crossing), sleepers every 0.9 m, two rails and a buffer stop at each end. */
function drawTrack(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const T = P.TRACK, C = P.LEVEL_CROSSING, len = T.maxX - T.minX, gx0 = C.x - 1.9, gx1 = C.x + 1.9;
  for (const [a, b] of [[T.minX, gx0], [gx1, T.maxX]]) box(kit, M, 'ballast', L.ballast, (a + b) / 2, 0, T.z, b - a, 0.08, 2.6, { jit: 0.2, noCast: true });
  box(kit, M, 'gravel', L.gravel, C.x, 0, T.z, gx1 - gx0, 0.085, 2.6, { noCast: true }); // the lane's gravel over the bed
  for (let x = T.minX + 0.5; x < T.minX + len; x += 0.9) box(kit, M, 'sleepers', 0x5a4632, x, 0.08, T.z, 0.22, 0.07, 2.0, { noCast: true });
  for (const dz of [-0.72, 0.72]) box(kit, M, 'rails', L.rail, (T.minX + T.maxX) / 2, 0.15, T.z + dz, len, 0.09, 0.08, { noCast: true });
  for (const b of T.buffers) {
    box(kit, M, 'wood', 0x6b4f30, b.x, 0, b.z, 0.6, 0.9, 1.9);
    box(kit, M, 'red', 0xb8402c, b.x + (b.x < 0 ? 0.25 : -0.25), 0.55, b.z, 0.1, 0.3, 1.5);
  }
}

/** Posts every metre at the plan's fence posts and two rails along each line. */
function drawFences(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const p of P.fencePosts()) box(kit, M, 'fence', 0x9a7a52, p.x, 0, p.z, 0.14, 1.05, 0.14, { noCast: true });
  for (const { from, to } of P.FENCES.lines) {
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]), yaw = Math.atan2(-(to[1] - from[1]), to[0] - from[0]);
    for (const y of [0.45, 0.85]) box(kit, M, 'fence', 0x9a7a52, (from[0] + to[0]) / 2, y, (from[1] + to[1]) / 2, len, 0.08, 0.06, { yaw, noCast: true });
  }
}

/** The trees: the north belt, the meadow's, the oak. All round, green, painted one tone each. */
function drawTrees(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  for (const t of [...P.northTrees(), ...P.meadowTrees()]) K.autumnTree(kit, M, t.x, t.z, t.s, t.colour, hash01(t.x, t.z, 3), { leafy: 3 });
  K.autumnTree(kit, M, P.MEADOW.oak.x, P.MEADOW.oak.z, P.MEADOW.oak.s, 0x5f8a45, 0.4, { leafy: 4 });
  benchAt(kit, M, P.MEADOW.bench.x, 0, P.MEADOW.bench.z, 1.8, Math.PI * 0.5);
}

/** The pond's muddy bank and a few reed tufts; the water itself is a mesh (railwayhalt.js). */
function drawBank(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const W = P.POND, cx = (W.minX + W.maxX) / 2, cz = (W.minZ + W.maxZ) / 2;
  kit.put('bank', M.paint, K.paint(K.place(new THREE.PlaneGeometry(W.maxX - W.minX + 1.6, W.maxZ - W.minZ + 1.6).rotateX(-Math.PI / 2), cx, 0.02, cz), 0x6e6246, 0.3), { noCast: true });
  for (let i = 0; i < 14; i++) {
    const a = hash01(i, 1, 600) * 6.28, e = hash01(i, 2, 601), x = cx + Math.cos(a) * ((W.maxX - W.minX) / 2 + 0.3), z = cz + Math.sin(a) * ((W.maxZ - W.minZ) / 2 + 0.3);
    if (x > P.RAILWAYHALT_BOUNDS.maxX - 0.8) continue;
    for (let k = 0; k < 3; k++) kit.put('reeds', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.05, 0.9 + e * 0.5, 4), x + (k - 1) * 0.12, 0.5, z + (k % 2) * 0.1, { roll: (k - 1) * 0.12 }), 0x7f9a4a, e), { noCast: true });
  }
}

/** A low hedge round the walkable edge, one lumpy blob every 3 m, with the painted country beyond. */
function drawHedge(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  const B = P.RAILWAYHALT_BOUNDS, pts = [];
  for (let x = B.minX; x <= B.maxX; x += 3) pts.push([x, B.minZ - 2.2], [x, B.maxZ + 2.2]);
  for (let z = B.minZ + 3; z < B.maxZ; z += 3) pts.push([B.minX - 2.2, z], [B.maxX + 2.2, z]);
  pts.forEach(([x, z], i) => kit.put('hedge', M.paint, K.paint(K.blob(x, 0.55, z, 1.5, 700 + i, { detail: 0, squash: 0.75 }), 0x5b8a47, hash01(x, z, 9) * 2 - 1)));
}

ST.b = Object.freeze({
  draw(/** @type {THREE.Scene} */ scene) {
    const M = K.hollowMaterials();
    const kit = K.createKit('railwayhalt');
    drawTrack(kit, M);
    drawFences(kit, M);
    drawPlatforms(kit, M);
    drawShelter(kit, M);
    drawOffice(kit, M);
    drawSignalBox(kit, M);
    drawBoard(kit, M);
    drawCrossing(kit, M);
    const train = K.createKit('railwayhalt-train'); // the standing train in its own meshes ('railwayhalt-train:*'), so a view can be checked with it away
    drawTrain(train, M);
    for (const m of train.meshes()) scene.add(m);
    drawTrees(kit, M);
    drawBank(kit, M);
    drawHedge(kit, M);
    for (const m of kit.meshes()) scene.add(m);
  },
  colliders: () => P.railwayhaltColliders(),
  life: createRailwayhaltLife,
});
