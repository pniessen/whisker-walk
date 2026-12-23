// =============================================================================
// THE ZINC QUAYS (slice 1: the place). Behind ?paris=1 only: no catalog row, no map place, no gate, no walk count. The landing (this file) holds the sky, the lawn with its gravel garden and towpath, the river, the walls,
// the upper quay with its two stairs, and the footbridge; the trees, boxes, carousel, cafe, pond, bakery, mansard block, lamps, benches, barge and the far cards are the lazy stage (parisstageb.js).
// Draws no random number and reads no clock; builds in withLocalUuids. Slice 2 adds the ambient animals (parislife.js, lazy). Every number is parisplan.js's.
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import { tintGround, smoothstep, lerp3, lin } from './dressing.js';
import * as P from './parisplan.js';
import * as T from './paristowerplan.js';
import * as K from './hollowkit.js';
import { parisMaterials, box, slope, addKit } from './pariskit.js';
import { ST } from './parisstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { PARIS_NAME, PARIS_BOUNDS, PARIS_SPAWN } from './parisplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const STONE = 0xb7a98c, COPING = 0xd8cdb0, DECK = 0xc2b393, CHEEK = 0xa89a7e;
const TO_GRAVEL = lin(P.LOOK.gravel).map((v, i) => v / lin(P.LOOK.grass)[i]); // what the grass colour is multiplied by to read as gravel
const TO_STONE = lin(P.LOOK.stone).map((v, i) => v / lin(P.LOOK.grass)[i]);
const _g = [1, 1, 1];

/** The lawn's tint at (x, z): warm grass out past the edge, raked gravel in the garden, flagstone on the towpath. */
export function parisGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.95 + 0.05 * Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * Math.cos(z * 0.27 - x * 0.13);
  const inX = 1 - smoothstep(41, 44, Math.abs(x));
  let c = [m, m, m];
  const garden = inX * (1 - smoothstep(-14.5, -11.5, z)) * smoothstep(-39, -36, z);
  if (garden > 0) c = lerp3(c, [m * TO_GRAVEL[0], m * TO_GRAVEL[1], m * TO_GRAVEL[2]], garden);
  const tow = inX * smoothstep(1, 2.4, z) * (1 - smoothstep(7, 7.8, z));
  if (tow > 0) c = lerp3(c, [m * TO_STONE[0], m * TO_STONE[1], m * TO_STONE[2]], tow);
  _g[0] = c[0]; _g[1] = c[1]; _g[2] = c[2];
  return _g;
}

/** The river (one quad, one material: nobody swims), the two walls on its banks, the boxes' shelf, the quay with its stairs, and the footbridge. */
function drawLand(/** @type {K.Kit} */ kit, /** @type {ReturnType<typeof parisMaterials>} */ M) {
  const R = P.RIVER, D = P.FOOTBRIDGE.deck, Q = P.LEVELS, B = P.PARIS_BOUNDS;
  const W = 60; // the stone and water run on past the edge, into the haze
  kit.put('water', M.water, K.paint(K.place(new THREE.PlaneGeometry(2 * W, R.maxZ - R.minZ), 0, 0.06, (R.minZ + R.maxZ) / 2, { pitch: -Math.PI / 2 }), P.LOOK.water), { noCast: true });
  kit.put('water', M.water, K.paint(K.place(new THREE.PlaneGeometry(2 * W, 4), 0, 0.07, -5, { pitch: -Math.PI / 2 }), 0xc3cbb6), { noCast: true }); // a paler run down the middle
  // the north wall (z -12) and the boxes' shelf (the parapet, z 2): each stops at its gap, where the footbridge crosses
  for (const [w, depth, h, hex, z] of /** @type {[{ gap: readonly [number, number] }, number, number, number, number][]} */ ([[P.NORTH_WALL, 0.8, 1, STONE, P.NORTH_WALL.z], [P.PARAPET, 1.45, P.SHELF.h, 0x8f8470, P.PARAPET.z - 1.45 / 2 + 0.35]])) {
    for (const [x0, x1] of [[-W, w.gap[0] - 0.6], [w.gap[1] + 0.6, W]]) {
      box(kit, M, 'stone', (x0 + x1) / 2, 0, z, x1 - x0, h, depth, hex);
      box(kit, M, 'stone', (x0 + x1) / 2, h, z, x1 - x0, 0.1, depth + 0.16, COPING); // the coping
    }
  }
  for (const ring of P.MOORING_RINGS) kit.put('iron', M.paint, K.paint(K.place(new THREE.TorusGeometry(0.13, 0.03, 5, 10), ring.x, 0.55, P.PARAPET.z + 0.38), 0x3b4a44, 0), { noCast: true });
  // the upper quay: a stone slab 1.5 m up, its front edge a retaining wall, paved paths and the square on its top
  const qd = B.maxZ - Q.quayEdgeZ, qz = Q.quayEdgeZ + qd / 2;
  box(kit, M, 'quay', 0, 0, Q.quayEdgeZ + (qd + 12) / 2, 2 * W, Q.quayY, qd + 12, STONE); // runs on 12 m past the south edge
  box(kit, M, 'stone', 0, Q.quayY, Q.quayEdgeZ + 0.2, 2 * W, 0.1, 0.56, COPING);
  for (let x = B.minX + 2; x < B.maxX; x += 4) box(kit, M, 'pave', x, Q.quayY, qz, 0.07, 0.015, qd, 0x9f927a); // flagstone joints, every 4 m, so the quay has a scale
  for (let z = Q.quayEdgeZ + 3; z < B.maxZ; z += 4) box(kit, M, 'pave', 0, Q.quayY, z, B.maxX - B.minX, 0.015, 0.07, 0x9f927a);
  for (const g of [P.PATHS[0], P.PATHS[3]]) for (const [x1, z1, x2, z2] of g.segs) box(kit, M, 'pave', (x1 + x2) / 2, Q.quayY, (z1 + z2) / 2, Math.abs(x2 - x1) + g.w, 0.03, Math.abs(z2 - z1) + g.w, P.LOOK.path);
  kit.put('pave', M.paint, K.paint(K.place(new THREE.CylinderGeometry(8, 8, 0.05, 28), P.SQUARE.x, Q.quayY + 0.025, P.SQUARE.z), P.LOOK.stone, 0));
  for (const s of Q.stairs) { // a ribbed ramp (the walk is a smooth slope: bands of light and dark read as steps) with a low cheek wall each side
    const n = 9, dz = (Q.quayEdgeZ - Q.stairFootZ) / n;
    for (let i = 0; i < n; i++) {
      const z0 = Q.stairFootZ + i * dz, z1 = z0 + dz, y0 = (Q.quayY * i) / n, y1 = (Q.quayY * (i + 1)) / n;
      slope(kit, M, 'stairs', s.x, z0, y0, z1, y1, Q.stairW + 0.2, 0.5, i % 2 ? 0xd8ccb0 : 0xb9ab8c);
      if (z0 >= Q.cheekFromZ - 0.3) for (const side of [-1, 1]) slope(kit, M, 'stone', s.x + side * (Q.stairW / 2 + 0.2), z0, y0 + 0.5, z1, y1 + 0.5, 0.24, 0.6, CHEEK);
    }
  }
  // the footbridge: a deck rising from the garden over the river and down to the quay, a stone parapet each side, and a pier at each bank
  const prof = P.BRIDGE_PROFILE, cx = P.FOOTBRIDGE.x, dw = D.maxX - D.minX;
  for (let i = 1; i < prof.length; i++) {
    slope(kit, M, 'stone', cx, prof[i - 1][0], prof[i - 1][1], prof[i][0], prof[i][1], dw + 0.5, 0.55, DECK);
    for (const side of [-1, 1]) slope(kit, M, 'stone', cx + side * (dw / 2 + 0.1), prof[i - 1][0], prof[i - 1][1] + 0.7, prof[i][0], prof[i][1] + 0.7, 0.3, 0.7, COPING);
  }
  for (const z of [R.minZ + 0.8, R.maxZ - 0.8]) box(kit, M, 'stone', cx, 0, z, dw + 0.5, Math.max(0.1, P.bridgeY(z) - 0.55), 1.4, STONE);
}

export function build(/** @type {import('three').Scene} */ scene, { water = /** @type {{ quality?: unknown, reducedMotion?: boolean }} */ ({}) } = {}) {
  return withLocalUuids('paris-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = 60; scene.fog.far = 210; } // a long clear river view: the far cards are hazed by their own paint
    const lawn = b.ground(120, P.LOOK.grass, { surface: 'grass' });
    lawn.updateMatrix();
    tintGround(lawn, parisGroundTint);
    scene.add(lawn);
    // the paths on the ground (the garden's, the spur's and the towpath's); the quay's are paved on its slab, the stairs are drawn with the stairs
    addTrails(scene, [P.PATHS[1], P.PATHS[4], P.PATHS[5]].map((g) => ({ w: g.w, segs: g.segs })), { look: 'gravel', surface: 'sand', color: P.LOOK.path }, 'paris', { edge: 1000, extend: 0 });
    const M = parisMaterials();
    const kit = K.createKit('paris');
    drawLand(kit, M);
    addKit(scene, kit);
    ST.b?.draw?.(scene, water.quality, water.reducedMotion);
    const area = {
      name: P.PARIS_NAME,
      bounds: { ...T.PARIS_WALK_BOUNDS }, // the old town and the tower's lawn to the west (paristowerplan.js)
      spawn: { ...P.PARIS_SPAWN },
      colliders: [...P.quaysColliders(), ...T.lawnColliders()],
      ground: P.PARIS_GROUND, // the quay and the town edge 1.5 m up, the two stairs, and the footbridge's arch, raised and walkable
      waters: [], // nobody swims: the river is shut off by the walls and the bridge's rails (parisplan.js), the pond by its own circle
      waterFx: [],
      perches: [],
      pois: P.PARIS_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.grass,
      skyDusk: { top: 0x2b3a5c, horizon: 0x8a6a70 },
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier, player: /** @type {import('./paristowerlife.js').RidePlayer | null} */ (ctx?.player ?? null) }) ?? { update() {}, dispose() {} },
    };
    return ST.b?.lively?.(scene, area) ?? area;
  });
}
