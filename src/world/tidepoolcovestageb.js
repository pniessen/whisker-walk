// Tidepool Cove, stage b: the drawn pieces of the place (the headlands, the Skerry, the pools' rims and water, the stones, the loose pebbles and shells, the driftwood spot).
// Fills ST.b when it loads (tidepoolcovestages.js); tidepoolcove.js calls draw(scene, cove) inside its own withLocalUuids. Plain geometry painted one colour a piece and merged by
// material into a handful of meshes. Nothing here moves and nothing is alive (slice 1). No random number: the plan's seeded scatter and hash01 of each piece's own place.
import * as THREE from 'three';
import { ST } from './tidepoolcovestages.js';
import * as P from './tidepoolcoveplan.js';
import * as K from './hollowkit.js'; // the painted-and-merged drawing kit (shared with the Hollow and the Granite Valley)
import { hash01 } from './hashmath.js';
import { createTidepoolcoveLife } from './tidepoolcovelife.js';

const WEED = P.LOOK.weed;
const ROCK = [0x8c8a85, 0x77746f, 0x9d9a91]; // cooler greys than the plan's warm start colour: lit by the sun they read as rock, not as more sand
const GRASS_CAP = 0x78a050;
const SHELL = [0xf3dfcf, 0xe9c9b4, 0xf6ecdc];

/** @param {K.Kit} kit @param {K.Mats} M */
function drawHeadlands(kit, M) {
  // Rock masses just OUTSIDE the walkable bounds (each blob's widest reach stays past the edge, so none needs a collider): the cat is held in by the bounds, the rock closes the view.
  const B = P.TIDEPOOLCOVE_BOUNDS, put = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ i, /** @type {number} */ detail) => {
    const tone = hash01(x, z, 11);
    const hex = ROCK[Math.floor(tone * 3) % 3];
    const y = r * 0.35 + hash01(x, z, 12) * r * 0.25;
    kit.put('headland', M.paint, K.paint(K.blob(x, y, z, r, 40 + i, { detail, squash: 1.1 + hash01(x, z, 13) * 0.5 }), hex, tone * 2 - 1));
    kit.put('headland', M.paint, K.paint(K.blob(x + (hash01(x, z, 14) - 0.5) * r, y + r * 0.85, z + (hash01(x, z, 15) - 0.5) * r, r * 0.55, 80 + i, { detail: 1, squash: 0.9 }), 0xa9a69c, 0.4)); // a paler shoulder
  };
  let i = 0;
  const reach = (/** @type {number} */ r) => r * 1.16 + 0.3; // how far a blob may reach past its centre
  for (let z = B.minZ - 6; z <= B.maxZ + 22; z += 5.2) { // west and east, running on south past the open sea (it frames the view)
    for (const side of /** @type {const} */ ([-1, 1])) {
      const r = 3.6 + hash01(side * 10, z, 2) * 2.2;
      const edge = side < 0 ? B.minX : B.maxX;
      put(edge + side * (reach(r) + hash01(side, z, 3) * 1.5), z, r, i++, 2);
      if (z > B.maxZ - 2) put(side * (26 + hash01(side, z, 4) * 4), z + 3, 3.6 + hash01(side, z, 5) * 1.6, i++, 1); // the tips, past the walk's south edge
      put(edge + side * (reach(r) + 7 + hash01(side, z, 6) * 4), z + 2, r + 1.5, i++, 1); // a second rank behind
    }
  }
  for (let x = B.minX - 3; x <= B.maxX + 3; x += 5.2) { // the north: a ridge that closes the top of the shingle
    const r = 3.8 + hash01(x, 7, 2) * 2.4;
    put(x, B.minZ - reach(r) - hash01(x, 7, 3) * 1.2, r, i++, 2);
    put(x + 2, B.minZ - reach(r) - 8, r + 2, i++, 1);
  }
}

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
    kit.put('weed', M.paint, K.paint(K.place(new THREE.SphereGeometry(0.3, 9, 5), S.x + Math.cos(a) * d, 0.1, S.z + Math.sin(a) * d, { sy: 0.45, sx: 1.4 }), WEED, hash01(k, 5, 21) * 2 - 1));
  }
}

/** @param {K.Kit} kit @param {K.Mats} M @param {ReturnType<typeof import('./tidepoolcovetide.js').coveAtTide>} cove */
function drawPools(kit, M, cove) {
  const open = new Set(cove.openPools.map((p) => p.id));
  for (const p of P.POOLS) {
    const disc = (/** @type {number} */ r, /** @type {number} */ y, /** @type {number} */ hex) => kit.put('poolwater', M.paint, K.paint(K.place(new THREE.CircleGeometry(r, 22), p.x, y, p.z, { pitch: -Math.PI / 2 }), hex), { noCast: true });
    disc(p.r + 0.45, 0.012, P.LOOK.wet); // the wet sand ring round it
    disc(p.r, 0.04, open.has(p.id) ? 0x9fbcb8 : 0x7f9a9a); // the water (a covered pool's is seen through the sea)
    disc(p.r * 0.55, 0.046, open.has(p.id) ? 0x7fa6a6 : 0x6c8a8c); // deeper in the middle
    const n = Math.ceil((Math.PI * 2 * (p.r + 0.2)) / 0.62);
    for (let k = 0; k < (open.has(p.id) ? n : 0); k++) { // the rim (a pool the sea covers shows no rim above the water): a ring of small low stones, none on a path
      const a = (k / n) * 6.28 + hash01(p.x, p.z, 30) * 6, d = p.r + 0.12 + hash01(k, p.z, 31) * 0.18;
      const x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
      if (P.pathGap(x, z) < 0.35) continue;
      const s = 0.14 + hash01(k, p.x, 32) * 0.12;
      kit.put('rim', M.paint, K.paint(K.place(new THREE.IcosahedronGeometry(s, 0), x, s * 0.35, z, { sy: 0.65, yaw: a }), hash01(k, p.z, 33) < 0.5 ? ROCK[0] : ROCK[1], hash01(k, p.x, 34) * 2 - 1));
    }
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
function drawScatter(kit, M, cove) {
  const { pebbles, shells } = P.tidepoolcoveScatter();
  for (const p of pebbles) kit.put('pebbles', M.paint, K.paint(K.place(new THREE.IcosahedronGeometry(p.r, 0), p.x, p.r * 0.3, p.z, { sy: 0.55, yaw: p.tone * 6 }), p.tone < 0.4 ? 0x77746f : p.tone < 0.75 ? 0x9d9a91 : 0xb8b3a4, p.tone * 2 - 1));
  for (const s of shells) kit.put('shells', M.paint, K.paint(K.place(new THREE.ConeGeometry(s.r, s.r * 1.3, 6), s.x, s.r * 0.2, s.z, { sy: 0.55, yaw: s.yaw, pitch: Math.PI / 2 - 0.2 }), SHELL[Math.floor(s.tone * SHELL.length) % SHELL.length], 0));
  // the driftwood the jellyfish job will use (slice 2), lying where the sea's edge is today (z = shore - 1.5)
  const J = P.JELLY_SPOT, z = cove.shore - 1.5;
  kit.put('driftwood', M.paint, K.paint(K.place(new THREE.BoxGeometry(1.7, 0.09, 0.42), J.x, 0.05, z, { yaw: 0.35 }), 0xa88e6c, 0));
  kit.put('driftwood', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.9, 0.08, 0.2), J.x - 0.9, 0.045, z + 0.6, { yaw: -0.5 }), 0x937a5a, 0));
}

ST.b = Object.freeze({
  /** Draws the stage into `scene`. @param {import('three').Scene} scene @param {ReturnType<typeof import('./tidepoolcovetide.js').coveAtTide>} cove */
  draw(scene, cove) {
    const M = K.hollowMaterials(), kit = K.createKit('tidepoolcove');
    drawHeadlands(kit, M);
    drawSkerry(kit, M);
    drawPools(kit, M, cove);
    drawStones(kit, M);
    drawScatter(kit, M, cove);
    for (const m of kit.meshes()) scene.add(m);
  },
  life: createTidepoolcoveLife, // slice 2: the ambient life (tidepoolcovelife.js), built once a walk by the world's `life` hook
  colliders: () => [], // the Skerry's collider is the plan's (tidepoolcove.js reads it): nothing else here is solid
});
