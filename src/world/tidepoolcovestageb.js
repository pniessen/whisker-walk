// Tidepool Cove, stage b: the drawn pieces of the place (the headlands, the Skerry, the pools' rims and water, the stones, the loose pebbles and shells, the driftwood spot).
// Fills ST.b when it loads (tidepoolcovestages.js); tidepoolcove.js calls draw(scene, cove) inside its own withLocalUuids. Plain geometry painted one colour a piece and merged by
// material into a handful of meshes. Nothing here moves and nothing is alive (slice 1). No random number: the plan's seeded scatter and hash01 of each piece's own place.
import * as THREE from 'three';
import { ST } from './tidepoolcovestages.js';
import * as P from './tidepoolcoveplan.js';
import * as K from './hollowkit.js'; // the painted-and-merged drawing kit (shared with the Hollow and the Granite Valley)
import { hash01 } from './hashmath.js';
import { createTidepoolcoveLife } from './tidepoolcovelife.js';
import { drawPools } from './tidepoolcovepools.js';
import { drawHeadlands } from './tidepoolcovecliffs.js';
import { drawBeach, stoneFamilies, keepPebble } from './tidepoolcovebeach.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/tidepoolcove.js'; // the small things, finds, animals and strays
import { litMaterial } from '../render/materials.js';
import { drawShore } from './tidepoolcoveshore.js';

const WEED = P.LOOK.weed;
const ROCK = [0x8c8a85, 0x77746f, 0x9d9a91]; // cooler greys than the plan's warm start colour: lit by the sun they read as rock, not as more sand
const GRASS_CAP = 0x78a050;
const SHELL = [0xf3dfcf, 0xe9c9b4, 0xf6ecdc];

/** @param {K.Kit} kit @param {K.Mats} M */
function drawSkerry(kit, M) {
  const S = P.SKERRY; // the collider is r 3: the rock's widest reach (2.4 x 1.16) stays inside it
  kit.put('rock', M.paint, K.paint(K.blob(S.x, 0.9, S.z, 2.4, 5, { detail: 2, squash: 1.0 }), ROCK[0], 0.2));
  kit.put('rock', M.paint, K.paint(K.blob(S.x - 1.2, 0.5, S.z + 0.9, 1.4, 6, { detail: 1, squash: 0.9 }), ROCK[1], -0.4));
  kit.put('grass', M.paint, K.paint(K.place(new THREE.SphereGeometry(1.45, 12, 6), S.x - 0.1, 3.0, S.z - 0.1, { sy: 0.36 }), GRASS_CAP, 0));
  for (let k = 0; k < 7; k++) { // tufts on the top
    const a = hash01(k, 1, 21) * 6.28, d = 0.2 + hash01(k, 2, 21) * 0.9;
    kit.put('grass', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.09, 0.4, 4), S.x + Math.cos(a) * d, 3.3, S.z + Math.sin(a) * d), 0x6a9444, hash01(k, 3, 21) * 2 - 1));
  }
  for (let k = 0; k < 10; k++) { // weed and wet rock round the foot
    const a = (k / 10) * 6.28 + 0.2, d = 2.2 + hash01(k, 4, 21) * 0.3;
    kit.put('weed', M.paint, K.paint(K.place(new THREE.SphereGeometry(0.3, 7, 3), S.x + Math.cos(a) * d, 0.1, S.z + Math.sin(a) * d, { sy: 0.45, sx: 1.4 }), WEED, hash01(k, 5, 21) * 2 - 1));
  }
}

/** @param {K.Kit} kit @param {K.Mats} M */
function drawStones(kit, M) {
  P.TALL_STONES.forEach((s, i) => { // tops 0.35 m: dry at every tide
    const mossy = hash01(s.x, s.z, 40) < 0.45;
    kit.put('stones', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.6, 0.76, 0.58, 9), s.x, 0.06, s.z, { yaw: i * 0.7 }), hash01(s.x, s.z, 41) < 0.5 ? ROCK[1] : ROCK[0], hash01(s.x, s.z, 42) * 2 - 1));
    kit.put('stones', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.46, 0.52, 0.04, 9), s.x, 0.355, s.z, { yaw: i }), mossy ? 0x7d9060 : 0xaaa293, 0));
  });
  for (const s of P.FLAT_STONES) kit.put('flatstones', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.46, 0.56, 0.1, 8), s.x, -0.02, s.z, { yaw: s.x }), 0x9a968c, hash01(s.x, s.z, 43) * 2 - 1)); // level with the sand
}

/** @param {K.Kit} kit @param {K.Mats} M @param {{ shore: number }} cove */
function drawScatter(kit, M, cove, fams = stoneFamilies()) {
  const { pebbles, shells } = P.tidepoolcoveScatter();
  for (const p of pebbles) if (keepPebble(fams, p.x, p.z)) kit.put('pebbles', M.paint, K.paint(K.place(new THREE.IcosahedronGeometry(p.r, 0), p.x, p.r * 0.3, p.z, { sy: 0.55, yaw: p.tone * 6 }), p.tone < 0.4 ? 0x77746f : p.tone < 0.75 ? 0x9d9a91 : 0xb8b3a4, p.tone * 2 - 1));
  for (const s of shells) kit.put('pebbles', M.paint, K.paint(K.place(new THREE.ConeGeometry(s.r, s.r * 1.3, 6), s.x, s.r * 0.2, s.z, { sy: 0.55, yaw: s.yaw, pitch: Math.PI / 2 - 0.2 }), SHELL[Math.floor(s.tone * SHELL.length) % SHELL.length], 0));
  // the driftwood the jellyfish job will use (slice 2), lying where the sea's edge is today (z = shore - 1.5)
  const J = P.JELLY_SPOT, z = cove.shore - 1.5;
  kit.put('pebbles', M.paint, K.paint(K.place(new THREE.BoxGeometry(1.7, 0.09, 0.42), J.x, 0.05, z, { yaw: 0.35 }), 0xa88e6c, 0));
  kit.put('pebbles', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.9, 0.08, 0.2), J.x - 0.9, 0.045, z + 0.6, { yaw: -0.5 }), 0x937a5a, 0));
}

ST.b = Object.freeze({
  lively: livelyStage(LIVELY),
  /** Draws the stage into `scene`. @param {import('three').Scene} scene @param {ReturnType<typeof import('./tidepoolcovetide.js').coveAtTide>} cove @param {{ quality?: unknown, reducedMotion?: boolean }} [opts] */
  draw(scene, cove, opts = {}) {
    const M = { ...K.hollowMaterials(), water: litMaterial(0xffffff, { vertexColors: true, roughness: 0.55 }) }, kit = K.createKit('tidepoolcove');
    drawHeadlands(kit, M);
    drawSkerry(kit, M);
    drawPools(kit, M, cove, scene, opts);
    drawStones(kit, M);
    const fams = stoneFamilies(); drawScatter(kit, M, cove, fams); drawBeach(kit, M, cove, fams);
    for (const m of kit.meshes()) scene.add(m);
    return drawShore(scene, cove.shore, { reducedMotion: !!opts.reducedMotion }); // the sea's edge: its swash's clock goes back to the world, which runs it with the sea's
  },
  life: createTidepoolcoveLife, // slice 2: the ambient life (tidepoolcovelife.js), built once a walk by the world's `life` hook
  colliders: () => [], // the Skerry's collider is the plan's (tidepoolcove.js reads it): nothing else here is solid
});
