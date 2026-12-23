// Clockbend, stage b: the drawn pieces of the place: the river wall and its railing, the two iron footbridges, the Landing, the foreshore, the street and the parked red bus, the bus stop's
// shelter and the two red boxes, the lamps, the benches, the park's plane trees and the pond's kerb, the clock tower, the raven keep, the iron market hall, the terrace and the hedges.
// Fills ST.b when it loads (clockbendstages.js); clockbend.js calls draw(scene) inside its own withLocalUuids. Plain geometry merged by colour bucket: a handful of meshes.
import * as THREE from 'three';
import { ST } from './clockbendstages.js';
import { createClockbendLife } from './clockbendlife.js';
import * as P from './clockbendplan.js';
import * as K from './hollowkit.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { bx, flat, cyl, face, railing, STONE, WALL, IRON, RED, GLASS, WOOD } from './clockbenddraw.js';
import { drawTower, drawKeep, drawHall, drawTerrace, drawHedges, drawFarBridge } from './clockbendtown.js';
import { drawRock, rockLevel } from './clockbendrock.js'; import { drawLandmark } from './clockbendlandmark.js'; import { drawLight } from './clockbendlight.js';
import { drawCrowns, crowned } from './clockbendtrees.js'; import { drawCorners } from './clockbendcorners.js'; import { drawWind } from './clockbendwind.js'; import { drawFirst } from './clockbendfirst.js'; import { drawUndergrowth } from './clockbendundergrowth.js';
import { paintClockbendGround, withGround } from './clockbendground.js';
import { livelyStage } from './lively/plan.js';

/** @typedef {import('./clockbenddraw.js').Ink} Ink */

const DECK = 0x6c6a62;

/** The kerb and the street's dashes (the pavement, street, walk and sand are painted into the lawn: clockbendground.js). */
function drawGround(/** @type {Ink} */ ink) {
  const B = P.CLOCKBEND_BOUNDS;
  flat(ink, 'paving', B.minX, B.maxX, P.ROAD.minZ, P.ROAD.minZ + 0.25, 0.03, 0x8e8a80, 0); // the kerb
  for (let x = B.minX + 2; x < B.maxX - 3; x += 7) flat(ink, 'lines', x, x + 3, 17.25, 17.4, 0.03, 0xd8d6c8, 0); // the dashes down the street's middle
}

/** The river wall: a stone parapet with an iron railing on top, 1.1 m in all, in every piece the plan lists (it stops at the bridges and the ramp). */
function drawWall(/** @type {Ink} */ ink) {
  for (const [ax, az, bx2, bz] of P.RIVER_WALL) {
    bx(ink, 'wall', Math.min(ax, bx2), Math.max(ax, bx2), 0, 0.62, az - P.WALL_T, bz + P.WALL_T, WALL, hash01(ax, az, 3) * 0.4);
    bx(ink, 'wall', Math.min(ax, bx2), Math.max(ax, bx2), 0.62, 0.7, az - P.WALL_T - 0.05, bz + P.WALL_T + 0.05, STONE, 0);
    railing(ink, ax, az, bx2, bz, 0.7, 1.1);
  }
}

/** One iron footbridge: a deck, a side rail on each long side and an iron arch over each end (the deck sits a hand above the water). */
function drawBridge(/** @type {Ink} */ ink, /** @type {typeof P.DECKS.footbridge} */ d) {
  bx(ink, 'deck', d.minX, d.maxX, 0, 0.08, d.minZ, d.maxZ, DECK, 0.2);
  for (const r of P.bridgeRails().filter((s) => s.x0 >= d.minX - 0.01 && s.x1 <= d.maxX + 0.01)) { // the rails the plan solids use (they stop where the deck crosses the foreshore strip)
    bx(ink, 'iron', r.x0, r.x1, 0.08, 0.28, r.z0, r.z1, IRON, 0);
    railing(ink, (r.x0 + r.x1) / 2, r.z0, (r.x0 + r.x1) / 2, r.z1, 0.3, 1.1);
  }
  const cx = (d.minX + d.maxX) / 2, zm = (d.minZ + d.maxZ) / 2;
  for (const dz of [-6, 0, 6]) ink.kit.put('iron', ink.M.paint, K.paint(K.place(new THREE.TorusGeometry((d.maxX - d.minX) / 2 - 0.1, 0.05, 5, 12, Math.PI), cx, 1.0, zm + dz), IRON, 0)); // the arched ribs
}

/** The Landing steps (flat paving with the tread lines drawn on it), the foreshore strip and its ramp: sand and pebbles at the foot of the wall. */
function drawShore(/** @type {Ink} */ ink) {
  const L = P.LANDING, F = P.FORESHORE, r = F.ramp; // the foreshore's sand stands above the water (y 0.05; the river is at 0.03): the Low-Tide Box job needs the beach dry
  flat(ink, 'sand', F.minX, F.maxX, F.minZ, F.maxZ, 0.05, 0xc9bb98, 0.3); flat(ink, 'sand', r.x - 1.4, r.x + 1.4, r.toZ, r.fromZ, 0.05, 0xbdb08f, 0.2); // the strip and its ramp
  flat(ink, 'steps', L.x - L.w / 2, L.x + L.w / 2, L.z - L.d / 2, L.z + L.d / 2, 0.03, 0xcfcab9, 0);
  for (let i = 0; i < 4; i++) flat(ink, 'lines', L.x - L.w / 2, L.x + L.w / 2, L.z - L.d / 2 + 0.2 + i * 0.6, L.z - L.d / 2 + 0.3 + i * 0.6, 0.035, 0x8e8a80, 0);
  for (let i = 0; i < 70; i++) {
    const x = F.minX + 0.6 + hash01(i, 1, 930) * (F.maxX - F.minX - 1.2), z = F.minZ + 0.3 + hash01(i, 2, 931) * (F.maxZ - F.minZ - 0.6);
    ink.kit.put('pebbles', ink.M.paint, K.paint(K.blob(x, 0.06, z, 0.08 + hash01(i, 3, 932) * 0.1, 940 + i, { detail: 0, squash: 0.6 }), [0x8a8f8e, 0xa59f92, 0x77746d][i % 3], hash01(i, 4, 933) - 0.5));
  }
  for (const [x0, x1] of P.foreshoreRope()) { // a rope rail along the open water edge, on short posts (it stops under the footbridge)
    for (let x = x0 + 0.2; x <= x1; x += 2.5) cyl(ink, 'iron', x, F.minZ - 0.08, 0.04, 0.04, 0.05, 0.6, WOOD, 5);
    bx(ink, 'rope', x0, x1, 0.58, 0.62, F.minZ - 0.1, F.minZ - 0.06, 0xb59a6a, 0);
  }
}

/** The bus stop: a glass shelter with its bench, and the two red boxes. */
function drawStop(/** @type {Ink} */ ink) {
  const { x, z } = P.BUS_STOP;
  for (const dx of [-1.7, 1.7]) cyl(ink, 'iron', x + dx, z + 0.4, 0.07, 0.07, 0, 2.5, IRON, 6);
  bx(ink, 'glass', x - 1.9, x + 1.9, 2.5, 2.62, z - 0.3, z + 0.7, GLASS, 0); // the roof, glass
  // (no back pane: the arriving camera stands behind the shelter and looks out through it, so the roof and posts frame the view and nothing veils it)
  bx(ink, 'wood', x - 1.1, x + 1.1, 0.47, 0.55, z + 0.05, z + 0.4, WOOD, 0); // the bench
  bx(ink, 'iron', x - 1.0, x - 0.9, 0, 0.42, z + 0.1, z + 0.35, IRON, 0);
  bx(ink, 'iron', x + 0.9, x + 1.0, 0, 0.42, z + 0.1, z + 0.35, IRON, 0);
  bx(ink, 'red', x + 2.4, x + 2.5, 1.7, 3.0, z + 0.2, z + 0.28, RED, 0); // the stop's flag, plain red
  cyl(ink, 'iron', x + 2.45, z + 0.24, 0.03, 0.03, 0, 1.7, IRON, 5);
  for (const b of P.BUS_BOXES) {
    bx(ink, 'red', b.x - 0.45, b.x + 0.45, 0, 2.3, b.z - 0.45, b.z + 0.45, RED, 0);
    cyl(ink, 'red', b.x, b.z, 0.5, 0.2, 2.3, 0.2, RED, 8);
    for (const [dx, dz, yaw] of [[0, 0.46, 0], [0, -0.46, Math.PI], [0.46, 0, Math.PI / 2], [-0.46, 0, -Math.PI / 2]]) face(ink, 'glass', b.x + dx, 1.5, b.z + dz, 0.6, 1.0, 0xe4d9a8, yaw);
  }
}

/** The red bus, parked along the street with its nose east (no ride yet): two decks, window bands, a roof, wheels and a plain destination board. */
function drawBus(/** @type {Ink} */ ink) {
  const B = P.BUS, x0 = B.x - B.len / 2, x1 = B.x + B.len / 2, z0 = B.z - B.wid / 2, z1 = B.z + B.wid / 2;
  bx(ink, 'red', x0, x1, 0.35, 3.3, z0, z1, RED, 0);
  bx(ink, 'dark', x0 + 0.1, x1 - 0.1, 0.25, 0.5, z0 - 0.02, z1 + 0.02, IRON, 0);
  for (const [y0, y1] of [[0.95, 1.85], [2.15, 3.0]]) for (const z of [z0 - 0.01, z1 + 0.01]) {
    bx(ink, 'busglass', x0 + 0.3, x1 - 0.5, y0, y1, z - 0.02, z + 0.02, 0x3f525c, 0);
    for (let k = 1; k < 7; k++) bx(ink, 'red', x0 + 0.3 + (k * (B.len - 0.8)) / 7 - 0.05, x0 + 0.3 + (k * (B.len - 0.8)) / 7 + 0.05, y0, y1, z - 0.03, z + 0.03, RED, 0);
  }
  bx(ink, 'busglass', x1 - 0.02, x1 + 0.02, 0.95, 1.85, z0 + 0.25, z1 - 0.25, 0x3f525c, 0); // the windscreens
  bx(ink, 'busglass', x1 - 0.02, x1 + 0.02, 2.15, 3.0, z0 + 0.2, z1 - 0.2, 0x3f525c, 0);
  bx(ink, 'busglass', x1 - 0.02, x1 + 0.03, 3.05, 3.25, z0 + 0.6, z1 - 0.6, 0xefe6b0, 0); // the destination board, blank
  bx(ink, 'roof', x0 + 0.05, x1 - 0.05, 3.3, 3.4, z0 + 0.05, z1 - 0.05, 0xd8d3c4, 0);
  for (const fx of [x0 + 1.5, x1 - 1.6]) for (const z of [z0 + 0.1, z1 - 0.1]) ink.kit.put('dark', ink.M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 12), fx, 0.5, z, { pitch: Math.PI / 2 }), 0x24292c, 0));
}

function drawLamps(/** @type {Ink} */ ink) {
  for (const l of P.LAMPS) {
    cyl(ink, 'iron', l.x, l.z, 0.12, 0.07, 0, 3.4, IRON, 6);
    cyl(ink, 'iron', l.x, l.z, 0.2, 0.2, 0, 0.35, IRON, 6);
    ink.kit.put('lamp', ink.M.paint, K.paint(K.place(new THREE.SphereGeometry(0.28, 8, 6), l.x, 3.6, l.z), 0xf2e6b8, 0), { noCast: true });
  }
}

function drawBenches(/** @type {Ink} */ ink) {
  for (const b of P.parkBenches()) {
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
    const put = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ lx, /** @type {number} */ y, /** @type {number} */ lz, /** @type {number} */ hex) =>
      ink.kit.put('bench', ink.M.paint, K.paint(K.place(new THREE.BoxGeometry(w, h, d), b.x + lx * c + lz * s, y, b.z - lx * s + lz * c, { yaw: b.yaw }), hex, 0));
    put(1.7, 0.06, 0.5, 0, 0.52, 0, WOOD); // the seat (its underside above a cat's back: she walks under)
    put(1.7, 0.4, 0.05, 0, 0.85, -0.25, WOOD); // the back, on the side away from the water
    for (const lx of [-0.75, 0.75]) put(0.06, 0.5, 0.3, lx, 0.25, 0, IRON);
  }
}

function drawPark(/** @type {Ink} */ ink, /** @type {Set<string>} */ done) {
  const pond = P.WATERS[1];
  bx(ink, 'wall', pond.minX - 0.3, pond.maxX + 0.3, 0, 0.28, pond.minZ - 0.3, pond.minZ, STONE, 0.2); // the pond's kerb, in four pieces
  bx(ink, 'wall', pond.minX - 0.3, pond.maxX + 0.3, 0, 0.28, pond.maxZ, pond.maxZ + 0.3, STONE, 0.2);
  bx(ink, 'wall', pond.minX - 0.3, pond.minX, 0, 0.28, pond.minZ, pond.maxZ, STONE, 0.2);
  bx(ink, 'wall', pond.maxX, pond.maxX + 0.3, 0, 0.28, pond.minZ, pond.maxZ, STONE, 0.2);
  for (const t of P.parkTrees()) K.autumnTree(ink.kit, ink.M, t.x, t.z, t.s, t.colour, 0.5, { leafy: crowned(done, t) ? -1 : 4 }); // the trunk always (the rock pass paints its bark); the old lumps only where no kit crown (clockbendtrees.js) stands
}

/** @type {WeakMap<THREE.Scene, NonNullable<ReturnType<typeof paintClockbendGround>>>} */ const painted = new WeakMap();
ST.b = Object.freeze({
  draw(/** @type {THREE.Scene} */ scene, /** @type {unknown} */ quality, /** @type {unknown} */ reducedMotion) {
    const paint = paintClockbendGround(scene); if (paint) painted.set(scene, paint);
    const M = { ...K.hollowMaterials(), glass: litMaterial(0xffffff, { vertexColors: true, transparent: true, opacity: 0.38, roughness: 0.2, side: THREE.DoubleSide, depthWrite: false }) };
    const kit = K.createKit('clockbendb');
    const ink = { kit, M };
    drawGround(ink);
    drawWall(ink);
    drawBridge(ink, P.DECKS.footbridge);
    drawBridge(ink, P.DECKS.westfoot);
    drawShore(ink);
    drawStop(ink);
    drawBus(ink);
    drawLamps(ink);
    drawBenches(ink);
    const lvl = rockLevel(quality);
    drawPark(ink, drawCrowns(scene, lvl >= 1 ? 'high' : lvl > 0 ? 'low' : 'lite'));
    drawTower(ink);
    drawKeep(ink);
    drawHall(ink);
    drawTerrace(ink);
    drawHedges(ink);
    drawFarBridge(ink); drawRock(scene, quality); drawLandmark(scene, quality); drawLight(scene, quality); drawCorners(scene, quality); drawWind(scene, quality); drawFirst(scene, quality); drawUndergrowth(scene, lvl >= 1 ? 'high' : lvl > 0 ? 'low' : 'lite', reducedMotion === true);
    for (const m of kit.meshes()) scene.add(m);
  },
  colliders: () => [],
  lively: (/** @type {import('three').Object3D} */ scene, /** @type {Record<string, unknown>} */ area, /** @type {import('./lively/plan.js').Plan} */ plan) => livelyStage(plan)(scene, area), // the plan itself rides in the landing (clockbend.js), which has room
  life: (/** @type {Parameters<typeof createClockbendLife>[0]} */ ctx) => withGround(createClockbendLife(ctx), ctx, painted.get(ctx.scene) ?? null),
});
