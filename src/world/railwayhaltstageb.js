// Railway Halt, stage b: the drawn place. The track and its buffers, the fences, the platforms, shelter, office, signal box, board, crossing and the standing train (railwayhaltparts.js),
// the meadow bench, and the country from railwayhaltnature.js (painted lawn, pond bank and reeds, hedgerow, far hills, station trees, worn platform stone). Fills ST.b when it loads (railwayhaltstages.js); railwayhalt.js calls draw(scene) inside its own withLocalUuids.
import * as THREE from 'three';
import { ST } from './railwayhaltstages.js';
import * as P from './railwayhaltplan.js';
import * as K from './hollowkit.js';
import { createRailwayhaltLife } from './railwayhaltlife.js';
import { paintRailwayhaltGround, stationTrees, hedgerow, farHills, pondBank, pondReeds, drawPlatformWear } from './railwayhaltnature.js';
import { box, benchAt, drawPlatforms, drawShelter, drawOffice, drawSignalBox, drawBoard, drawCrossing, drawTrain } from './railwayhaltparts.js';
import { livelyStage } from './lively/plan.js';
import { PLAN as LIVELY } from './lively/plans/railwayhalt.js';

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

/** The meadow bench (the trees, hedge, bank and hills are the nature kit's: railwayhaltnature.js). */
function drawBench(/** @type {Kit} */ kit, /** @type {Mats} */ M) {
  benchAt(kit, M, P.MEADOW.bench.x, 0, P.MEADOW.bench.z, 1.8, Math.PI * 0.5);
}

/** @type {WeakMap<THREE.Scene, ReturnType<typeof paintRailwayhaltGround>>} */ const painted = new WeakMap(); // each build's painted floor, tiered and torn down by that scene's life
const withPainted = (/** @type {ReturnType<typeof createRailwayhaltLife>} */ life, /** @type {{ scene: THREE.Scene, tier?: unknown }} */ ctx) => {
  const mine = painted.get(ctx.scene) ?? [];
  for (const p of mine) p.setTier(/** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier));
  const done = life.dispose;
  life.dispose = () => { for (const p of mine) p.dispose(); done.call(life); };
  return life;
};

ST.b = Object.freeze({
  draw(/** @type {THREE.Scene} */ scene, /** @type {unknown} */ tier) {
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
    drawPlatformWear(kit, M);
    drawBench(kit, M);
    scene.add(stationTrees(), hedgerow(), farHills(), pondBank(), pondReeds());
    for (const m of kit.meshes()) scene.add(m);
    painted.set(scene, paintRailwayhaltGround(scene, /** @type {import('./naturegroundmat.js').TierLike} */ (tier))); // the lawn and the bank in the nature kit's paint (no new draw)
  },
  colliders: () => P.railwayhaltColliders(),
  lively: livelyStage(LIVELY),
  life: (/** @type {Parameters<typeof createRailwayhaltLife>[0]} */ ctx) => withPainted(createRailwayhaltLife(ctx), ctx),
});
