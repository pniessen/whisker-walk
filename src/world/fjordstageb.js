// Fjord Harbour, stage b: the drawn pieces that are not the walls: the village (four painted houses, the boathouse, three drying racks, the jetty), the shelf path's stone and the niche behind Curtain Fall,
// Thread Fall's bluff, the rock tooth and Float Cove (a small beach, an arch, glass floats), the shore's rocks, the meadow's tufts and the stones. Fills ST.b when it loads (fjordstages.js);
// fjord.js calls draw(scene) inside its own withLocalUuids. Plain geometry merged by bucket into a handful of meshes. No random number. The colliders are the plan's (fjordHarbourColliders).
import * as THREE from 'three';
import { ST } from './fjordstages.js';
import * as P from './fjordharbourplan.js';
import * as K from './hollowkit.js';
import { fjordMaterials, addKit, wedge } from './fjordkit.js';
import { hash01 } from './hashmath.js';
import { createFjordLife } from './fjordlife.js'; import { drawRockBark, settleRockBark } from './fjordrock.js'; import { drawLandmark, settleLandmark } from './fjordlandmark.js'; import { createFjordWater, addWater } from './fjordwater.js';
import { drawGround } from './fjordground.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/fjord.js';
import { drawFjordTrees, withFjordTrees } from './fjordtrees.js'; import { withFjordWild } from './fjordwild.js'; import { drawCorners, withCorners } from './fjordcorners.js'; import { drawFjordUndergrowth, withFjordUndergrowth } from './fjordundergrowth.js';

/** The trees of the world now standing (drawn with the place, moved by its life). */
let ug = /** @type {ReturnType<typeof drawFjordUndergrowth> | null} */ (null); let trees = /** @type {ReturnType<typeof drawFjordTrees> | null} */ (null); let corners = /** @type {ReturnType<typeof drawCorners> | null} */ (null);
let fjordWater = /** @type {ReturnType<typeof createFjordWater> | null} */ (null); // (and the water's dressing)

const WOOD = 0x7a5a3a, DECK = 0x8a6a48, SLATE = 0x3d4452, WARM = 0xffd27a, ROCK = P.LOOK.rock, SHADE = P.LOOK.rockShade;
const PAINT = /** @type {Record<string, number>} */ ({ ochre: 0xd6a54a, paleblue: 0x8fb0d4, barnred: 0xa94a3c, palegreen: 0x9cc08a });

/** @typedef {ReturnType<typeof fjordMaterials>} Mats */
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, yaw = 0) => K.place(new THREE.BoxGeometry(w, h, d), x, y, z, { yaw });

/** A painted house w x w, 3 m to the eaves, a four-sided slate roof, a door and warm windows on the side that faces the water (north) and the lane (south). */
function house(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {{ x: number, z: number, w: number, colour: string }} */ h, /** @type {number} */ i) {
  const body = PAINT[h.colour] ?? 0xd6c8a8;
  kit.put('village', M.paint, K.paint(box(h.w, 3, h.w, h.x, 1.5, h.z), body, i * 0.3 - 0.4));
  kit.put('village', M.paint, K.paint(K.place(new THREE.ConeGeometry(h.w * 0.78, 2.2, 4), h.x, 4.1, h.z, { yaw: Math.PI / 4 }), SLATE, i * 0.2));
  kit.put('village', M.paint, K.paint(box(0.5, 1.1, 0.5, h.x + h.w * 0.22, 4.9, h.z - h.w * 0.15), 0x7a6a62, 0)); // a chimney
  for (const s of [-1, 1]) {
    kit.put('glow', M.glow, K.paint(box(0.7, 0.8, 0.06, h.x - h.w * 0.25, 1.7, h.z + s * (h.w / 2 + 0.03)), WARM, 0));
    kit.put('glow', M.glow, K.paint(box(0.7, 0.8, 0.06, h.x + h.w * 0.25, 1.7, h.z + s * (h.w / 2 + 0.03)), WARM, 0.5));
  }
  kit.put('village', M.paint, K.paint(box(0.9, 1.7, 0.08, h.x, 0.85, h.z + h.w / 2 + 0.04), 0x4a3a30, 0));
}

function drawVillage(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  P.HOUSES.forEach((h, i) => house(kit, M, h, i));
  // the boathouse: a long low barn, its door (a dark mouth) on the east face where the lane ends, a gable roof (a flat cone, two-sided) and a warm lamp over the door
  const B = P.BOATHOUSE;
  kit.put('village', M.paint, K.paint(box(B.w, 3, B.d, B.x, 1.5, B.z), 0x7a4a3c, 0.3));
  kit.put('village', M.paint, K.paint(K.place(new THREE.ConeGeometry(B.w * 0.72, 2.4, 4), B.x, 4.2, B.z, { yaw: Math.PI / 4, sz: B.d / B.w * 1.15, sx: 1 }), SLATE, 0.2));
  kit.put('village', M.paint, K.paint(box(0.1, 2.2, 2.4, B.x + B.w / 2 + 0.04, 1.1, B.z), 0x2a2420, 0));
  kit.put('glow', M.glow, K.paint(box(0.12, 0.3, 0.3, B.x + B.w / 2 + 0.1, 2.6, B.z + 1.5), WARM, 0));
  // the three drying racks: two posts and a crossbar, a few empty hooks, a fish crate at the first
  for (let i = 0; i < P.RACKS.count; i++) {
    const x = P.RACKS.minX + 2 + i * 4, z = P.RACKS.minZ + 3;
    for (const s of [-1, 1]) kit.put('village', M.paint, K.paint(box(0.16, 2.2, 0.16, x + s * 1.4, 1.1, z), WOOD, i * 0.2));
    kit.put('village', M.paint, K.paint(box(3, 0.14, 0.14, x, 2.15, z), WOOD, 0.3));
    for (let k = 0; k < 3; k++) kit.put('village', M.paint, K.paint(box(0.05, 0.4, 0.05, x - 0.9 + k * 0.9, 1.9, z), 0x4a4a4a, 0));
  }
  kit.put('village', M.paint, K.paint(box(0.9, 0.5, 0.6, P.CRATE.x, 0.25, P.CRATE.z), 0x8a6a48, 0.2));
}

/** The jetty: boards on piles from the land's end of the lane out over the water's edge, bollards at the end, a post with a lamp. Walkable only to the water's edge (the cap of the shore chain holds her there); the boat ties up at its end in slice 2. */
function drawJetty(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  const J = P.JETTY, w = 2.4, z0 = J.z + 2, z1 = J.z - 3.4;
  for (let z = z0; z > z1; z -= 0.45) kit.put('jetty', M.paint, K.paint(box(w, 0.06, 0.4, J.x, 0.09, z - 0.2), DECK, hash01(z, 3, 41) - 0.5));
  for (const s of [-1, 1]) for (let z = z0 - 0.3; z > z1; z -= 2) kit.put('jetty', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.12, 0.14, 1.2, 6), J.x + s * (w / 2 - 0.1), 0.0, z), WOOD, 0));
  for (const s of [-1, 1]) kit.put('jetty', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.16, 0.2, 0.6, 7), J.x + s * (w / 2 - 0.2), 0.35, z1 + 0.5), 0x3d3a38, 0));
  kit.put('jetty', M.paint, K.paint(box(0.12, 1.9, 0.12, J.x + w / 2 - 0.2, 1.0, z0 - 0.8), WOOD, 0));
  kit.put('glow', M.glow, K.paint(K.place(new THREE.SphereGeometry(0.13, 6, 5), J.x + w / 2 - 0.2, 2.05, z0 - 0.8), WARM, 0));
}

/** The shelf path's stone: a wedge of rock under each raised piece, a low lip each side, and the slab of the ledge's floor; the niche's rock behind Curtain Fall. */
function drawShelf(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  P.SHELF_PIECES.forEach(([x0, z0, y0, x1, z1, y1], i) => {
    if (y0 === 0 && y1 === 0) return; // the flat foot is the ground's own trail
    kit.put('rocks', M.paint, K.paint(wedge(x0, z0, y0 + 0.02, x1, z1, y1 + 0.02, 2.4), 0x9a9486, hash01(x0, z0, 51) - 0.5));
    const len = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / len, nz = (x1 - x0) / len;
    const o = 1.1;
    for (const s of [-1, 1]) kit.put('rocks', M.paint, K.paint(wedge(x0 + nx * o * s, z0 + nz * o * s, y0 + 0.3, x1 + nx * o * s, z1 + nz * o * s, y1 + 0.3, 0.26, Math.min(y0, y1) - 0.05), ROCK, s * 0.3 + i * 0.1)); // the stone lip on each side: she never falls
  });
  // the ledge: the slab, the back wall and wings (the walls reach 14 m), the stone either side of the sheet
  const N = P.NICHE, F = P.LEDGE_FLOOR;
  const cx = (F.x0 + F.x1) / 2, cz = F.z0;
  kit.put('rocks', M.paint, K.paint(box(F.x1 - F.x0, 5, F.width, cx, 2.5, cz), 0x9a9486, 0.2));
  kit.put('rocks', M.paint, K.paint(box(F.x1 - F.x0 - 0.3, 0.06, F.width - 0.3, cx, 5.03, cz), 0xaaa498, -0.2));
  kit.put('rocks', M.paint, K.paint(box(2.9, 14, N.maxZ - N.minZ + 3.6, N.backX - 1.45, 7, (N.minZ + N.maxZ) / 2), ROCK, -0.2), { noCast: true });
  for (const z of [N.minZ - 0.2, N.maxZ + 0.2]) kit.put('rocks', M.paint, K.paint(box(N.frontX - N.backX + 2.4, 14, 1.2, (N.backX + N.frontX) / 2 - 1.2, 7, z), SHADE, z * 0.01), { noCast: true });
  kit.put('rocks', M.paint, K.paint(box(N.frontX - N.backX + 2.4, 4, N.maxZ - N.minZ + 3.6, (N.backX + N.frontX) / 2 - 1.2, 12, (N.minZ + N.maxZ) / 2), ROCK, 0.3), { noCast: true }); // the roof above the sheet
  for (const [a, b] of [[N.minZ, -27], [-21, N.maxZ]]) kit.put('rocks', M.paint, K.paint(box(1.2, 10, b - a, N.frontX - 0.2, 5, (a + b) / 2), SHADE, 0.2), { noCast: true }); // the stone either side of the sheet
}

/** Thread Fall's bluff, the rock tooth and the cove: a rock mass with the thin fall down its face; the tooth; a beach, an arch and three glass floats. */
function drawEast(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  const B = P.BLUFF;
  kit.put('rocks', M.paint, K.paint(box(3.3, B.h, B.maxZ - B.minZ, B.faceX + 0.1 + 1.65, B.h / 2, (B.minZ + B.maxZ) / 2), ROCK, 0.2), { noCast: true }); // starts at the face, so the thin fall hangs clear of it
  kit.put('water', M.paint, K.paint(K.place(new THREE.CircleGeometry(2.4, 12), B.faceX - 2.6, 0.056, P.THREAD_FALL.z, { pitch: -Math.PI / 2 }), 0xcfeaf2, 0), { noCast: true }); // the fall's little pool
  const T = P.ROCK_TOOTH;
  kit.put('rocks', M.paint, K.paint(K.place(new THREE.ConeGeometry(T.r * 0.95, 6.5, 6), T.x, 3.2, T.z, { yaw: 0.4 }), ROCK, 0.2));
  kit.put('rocks', M.paint, K.paint(K.blob(T.x + 1, 0.7, T.z + 0.8, 1.6, 211, { detail: 1, squash: 0.7 }), SHADE, 0));
  // the cove: sand along the inlet's east and north sides, an arch of two stones and a lintel, three glass floats
  const F = P.FLOAT_COVE, C = P.COVE_WATER;
  for (const [bx, bz, br] of [[F.x + 0.8, F.z - 0.5, 3.4], [F.x + 2.6, F.z + 2.2, 2.8], [F.x - 0.6, F.z + 2.6, 2.4]]) kit.put('beach', M.paint, K.paint(K.place(new THREE.CircleGeometry(br, 14), bx, 0.035, bz, { pitch: -Math.PI / 2 }), 0xd8c9a2, bx * 0.1), { noCast: true });
  for (const s of [-1, 1]) kit.put('rocks', M.paint, K.paint(K.blob(P.ARCH.x, 1.0, P.ARCH.z + s * P.ARCH.half, 1.0, 221 + s, { detail: 1, squash: 1.2 }), ROCK, s * 0.2));
  kit.put('rocks', M.paint, K.paint(box(1.6, 0.9, 4.2, P.ARCH.x, 2.4, P.ARCH.z), SHADE, 0.2));
  for (let i = 0; i < F.floats; i++) {
    const fx = F.x - 0.6 + i * 1.3, fz = F.z + 0.9 - (i % 2) * 1.8;
    kit.put('glow', M.glow, K.paint(K.place(new THREE.SphereGeometry(0.18, 8, 6), fx, 0.3, fz), [0x8fe0d0, 0x9fc8f0, 0x7fd8b0][i % 3], 0));
  }
}

/** The shore: every other rock of the plan's chain, drawn as a low grey stone (the colliders are the plan's, every one), the meadow's tufts and the few shore stones. */
function drawScatter(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  P.shoreChain().forEach((c, i) => {
    if (i % 2 || Math.abs(c.x) < 2.6 && c.z > 40) return; // none under the jetty's deck
    kit.put('shore', M.paint, K.paint(K.blob(c.x, 0.02, c.z, 0.6 + 0.7 * hash01(c.z, c.x, 303), 301 + (i % 7), { detail: 0, squash: 0.4 + 0.3 * hash01(c.x, c.z, 304) }), i % 4 ? 0x6f7784 : 0x7b8390, hash01(c.x, c.z, 302) - 0.5));
  });
  for (const s of P.shoreStones()) kit.put('shore', M.paint, K.paint(K.blob(s.x, 0.15, s.z, 0.5 * s.s, 311, { detail: 1, squash: 0.7 }), 0x8a8a82, s.s));
  for (const t of P.grassTufts()) {
    for (let k = 0; k < 3; k++) kit.put('tufts', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.08 * t.s * 2, 0.5 * t.s * 2, 4), t.x + (k - 1) * 0.16 * t.s, 0.25 * t.s * 2, t.z + (k % 2) * 0.1, { roll: (k - 1) * 0.25 }), 0x7d8f6a, k * 0.3), { noCast: true });
  }
}

ST.b = Object.freeze({
  draw(/** @type {THREE.Scene} */ scene, /** @type {import('./fjordground.js').Tier} */ tier = null, /** @type {{ reducedMotion?: boolean } | undefined} */ water = undefined) {
    const M = fjordMaterials();
    const kit = K.createKit('fjordb');
    drawVillage(kit, M);
    drawJetty(kit, M);
    drawShelf(kit, M);
    drawEast(kit, M);
    drawScatter(kit, M);    addKit(scene, kit);
    drawGround(scene, tier); // the beauty pass's ground: turf patches, tussocks, shingle, stones (fjordground.js)
    drawRockBark(scene); drawLandmark(scene);
    trees = drawFjordTrees(scene, { water: { quality: tier, reducedMotion: !!water?.reducedMotion } }); ug = drawFjordUndergrowth(scene, { water: { quality: tier, reducedMotion: !!water?.reducedMotion } }); fjordWater = createFjordWater({ scene, tier, reducedMotion: !!water?.reducedMotion }); corners = drawCorners(scene, tier, water);
  },
  lively: livelyStage(LIVELY), // the small things, finds, animals and friendly strays (lively/plans/fjord.js), added to fjord.js's data
  colliders: () => [], // the plan's colliders are fjord.js's own (fjordHarbourColliders): this stage draws only
  life: (/** @type {Parameters<typeof createFjordLife>[0]} */ ctx) => withFjordWild(withCorners(withFjordUndergrowth(withFjordTrees(addWater(settleLandmark(settleRockBark(createFjordLife(ctx), ctx), ctx), fjordWater), trees), ug), corners), ctx),
});
