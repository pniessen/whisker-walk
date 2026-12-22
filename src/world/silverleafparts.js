// =============================================================================
// GREECE, the drawn pieces (1 of 2): the helpers, the quay with its rail, bollards, coils, crates, the moored boat and the two shallows' water; the harbour hamlet; the olive grove with its press
// house and benches; the cypresses and pines. Plain geometry painted one colour each and merged by bucket (hollowkit.js). No random number: the jitter is hash01 of a piece's own place.
// =============================================================================

import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './silverleafplan.js';
import { greeceY, QUAY_Y } from './silverleafheight.js';
import { plantLevel, flameCypress, drawBigPlants } from './silverleafplants.js'; // the big plants (HIGH and LOW); LITE keeps the plain old shapes below

export const dim = (/** @type {number} */ hex, /** @type {number} */ k) => new THREE.Color(hex).multiplyScalar(k).getHex();
export const WHITE = 0xf0ece0;
export const WOOD = 0x8a6a46;
export const IRON = 0x3f3d3a;

/** A box w x h x d whose floor is at y (not its centre) at (x, z). */
export function box(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {string} */ key, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ colour, yaw = 0, jitter = 0) {
  kit.put(key, M.paint, K.paint(K.place(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, { yaw }), colour, jitter));
}
/** A upright cylinder (or cone) from y up. */
export function post(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {string} */ key, /** @type {number} */ rTop, /** @type {number} */ rBot, /** @type {number} */ h, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ colour, seg = 7) {
  kit.put(key, M.paint, K.paint(K.place(new THREE.CylinderGeometry(rTop, rBot, h, seg, 1), x, y + h / 2, z), colour));
}
/** A tall spindle of foliage (a cypress), s about 1.4 to 2.2: 4.5 m tall at s 1. */
export function cypress(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ colour) {
  if (plantLevel(kit) !== 'lite') { flameCypress(kit, M, x, y, z, s, colour, plantLevel(kit) === 'low'); post(kit, M, 'bark', 0.06 * s, 0.1 * s, 0.5 * s, x, y - 0.1, z, 0x5a4a38, 5); return; }
  const pts = [[0.001, 0], [0.5, 0.35], [0.62, 1.2], [0.48, 2.6], [0.2, 3.8], [0.001, 4.6]].map(([r, h]) => new THREE.Vector2(r * s * 0.7, h * s * 0.9));
  kit.put('cypress', M.paint, K.paint(K.place(new THREE.LatheGeometry(pts, 7), x, y - 0.1, z), colour, hash01(x, z, 41) - 0.5));
  post(kit, M, 'bark', 0.06 * s, 0.1 * s, 0.5 * s, x, y - 0.1, z, 0x5a4a38, 5);
}

function drawQuay(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const [x, z] of P.quayRail()) { // the rail: a post every 0.9 m, a top beam and a mid beam in two runs (the boat's gap between)
    const y = greeceY(x, z);
    box(kit, M, 'rail', 0.1, 1.1, 0.1, x, y, z, P.LOOK.stone, 0, hash01(x, z, 1) - 0.5);
  }
  const gap = [P.BOAT.x - 1.4, P.BOAT.x + 1.4];
  for (const [x0, x1] of [[-46, gap[0]], [gap[1], 46]]) for (const [h, t] of [[1.04, 0.12], [0.55, 0.07]]) {
    for (let a = x0; a < x1; a += 4) { // beams of 4 m, so each follows the quay's own height (the cove's shallows dip it)
      const b = Math.min(a + 4, x1), cx = (a + b) / 2;
      box(kit, M, 'rail', b - a, t, 0.1, cx, greeceY(cx, 39.8) + h - t / 2, 39.8, P.LOOK.stone);
    }
  }
  for (const [x, z] of P.QUAY_PROPS.bollards) { post(kit, M, 'iron', 0.13, 0.18, 0.5, x, greeceY(x, z), z, IRON, 8); post(kit, M, 'iron', 0.19, 0.14, 0.1, x, greeceY(x, z) + 0.5, z, IRON, 8); }
  for (const [x, z] of P.QUAY_PROPS.coils) for (let i = 0; i < 3; i++) kit.put('rope', M.paint, K.paint(K.place(new THREE.TorusGeometry(0.34 - i * 0.06, 0.07, 4, 10), x, greeceY(x, z) + 0.08 + i * 0.1, z, { pitch: Math.PI / 2 }), 0xb59d74));
  for (const [x, z] of P.QUAY_PROPS.crates) { box(kit, M, 'crate', 0.85, 0.5, 0.85, x, greeceY(x, z), z, 0x9a7b52, hash01(x, z, 4), hash01(x, z, 5) - 0.5); box(kit, M, 'crate', 0.7, 0.04, 0.7, x, greeceY(x, z) + 0.5, z, 0xa88a5e, hash01(x, z, 4)); }
}

function drawBoat(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const { x, z } = P.BOAT, y = QUAY_Y - 0.12; // the old oared boat in the slip, bow to the sea (+z)
  box(kit, M, 'boat', 1.7, 0.1, 3.2, x, y, z - 0.1, WOOD); // the floor
  for (const s of [-1, 1]) {
    kit.put('boat', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.1, 0.62, 3.2), x + s * 0.88, y + 0.31, z - 0.1, { roll: s * 0.12 }), dim(WOOD, 0.9))); // the sides, flared
    kit.put('boat', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.9, 0.6, 0.1), x + s * 0.42, y + 0.31, z + 1.58, { yaw: s * 0.5 }), dim(WOOD, 0.9))); // the two halves of the bow
  }
  kit.put('boat', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.2, 0.7, 4), x, y + 0.4, z + 1.9, { pitch: Math.PI / 2 }), dim(WOOD, 0.8))); // the prow's point
  for (const dz of [-0.9, 0.5]) box(kit, M, 'boat', 1.6, 0.07, 0.34, x, y + 0.3, z + dz, 0xa0805a); // two benches
  for (const s of [-1, 1]) kit.put('boat', M.paint, K.paint(K.place(new THREE.BoxGeometry(1.7, 0.04, 0.08), x + s * 1.35, y + 0.62, z - 0.2, { yaw: s * 0.25, roll: -s * 0.2 }), 0xb9a57c)); // two long oars, a blade dipping at the far end
  kit.put('boat', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.1, 0.1, 1.5, 7), x, y + 0.5, z - 0.2, { pitch: Math.PI / 2 }), 0xe6dcc0)); // the rolled sail, lashed along the benches
}

function drawWater(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const water = dim(P.LOOK.sea, 0.9), y = QUAY_Y - 0.1;
  kit.put('water', M.paint, K.paint(K.place(new THREE.CircleGeometry(P.COVE.r, 28), P.COVE.x, y, P.COVE.z, { pitch: -Math.PI / 2 }), water), { noCast: true }); // the cove's shallows
  kit.put('water', M.paint, K.paint(K.place(new THREE.CircleGeometry(1.5, 14), P.BOAT.x, y, P.BOAT.z, { pitch: -Math.PI / 2, sx: 0.9, sz: 1.35 }), water), { noCast: true }); // the boat's slip
}

function drawHamlet(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  P.HAMLET.forEach((h, i) => {
    const hw = h.w / 2, low = Math.min(greeceY(h.x - hw, h.z - hw), greeceY(h.x + hw, h.z - hw), greeceY(h.x - hw, h.z + hw), greeceY(h.x + hw, h.z + hw));
    const top = greeceY(h.x, h.z - hw) + 2.9 + (i % 3) * 0.35; // one storey, flat roofs, a different height each
    box(kit, M, 'white', h.w - 0.1, top - low + 0.4, h.w - 0.1, h.x, low - 0.4, h.z, WHITE, 0, hash01(h.x, h.z, 2) - 0.5);
    box(kit, M, 'white', h.w + 0.1, 0.14, h.w + 0.1, h.x, top, h.z, dim(WHITE, 0.94)); // the roof's lip
    const dz = h.z + hw - 0.04, base = greeceY(h.x, h.z + hw);
    box(kit, M, 'blue', 0.95, 1.75, 0.1, h.x - h.w * 0.12, base, dz, P.LOOK.door); // the small blue door, in the south wall
    box(kit, M, 'blue', 0.55, 0.55, 0.08, h.x + h.w * 0.22, base + 1.1, dz, P.LOOK.door); // a small blue shutter
    box(kit, M, 'white', 1.3, 0.1, 0.5, h.x - h.w * 0.12, base + 1.8, dz + 0.15, dim(WHITE, 0.9)); // a step of shade over the door
  });
}

function drawGrove(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const t of P.oliveTrees()) { // an olive: a short, bent, grey trunk and three flat silver masses
    const y = greeceY(t.x, t.z), s = t.s, lean = (hash01(t.x, t.z, 7) - 0.5) * 0.4;
    kit.put('bark', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.14 * s, 0.24 * s, 1.5 * s, 6, 1), t.x, y + 0.7 * s, t.z, { roll: lean }), 0x7a6c58));
    if (plantLevel(kit) === 'lite') [[0, 1.75, 0, 1.05], [0.65, 1.5, 0.3, 0.8], [-0.55, 1.55, -0.4, 0.85]].forEach(([dx, dy, dz, r], i) => kit.put('olive', M.paint, K.paint(K.blob(t.x + dx * s, y + dy * s, t.z + dz * s, r * s, 51 + i, { detail: 0, squash: 0.62 }), t.colour, hash01(t.x, t.z, 8 + i) - 0.5)));
  }
  const H = P.PRESS_HOUSE, y = greeceY(H.x, H.z), top = y + 2.6;
  box(kit, M, 'stone', H.w - 0.05, 2.9, H.d - 0.05, H.x, y - 0.3, H.z, P.LOOK.stone, 0, 0.2);
  box(kit, M, 'stone', H.w + 0.5, 0.2, H.d + 0.5, H.x, top, H.z, 0xb9ad94); // a flat stone slab roof
  box(kit, M, 'dark', 1.0, 1.7, 0.1, H.x - 1.1, y, H.z + H.d / 2 - 0.02, 0x5a5042); // the door, dark
  kit.put('stone', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.75, 0.75, 0.22, 14), H.x - H.w / 2 - 1.5, y + 0.11, H.z - 0.5), 0xcfc9b8)); // the round millstone outside
  kit.put('stone', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.1, 0.1, 0.32, 6), H.x - H.w / 2 - 1.5, y + 0.38, H.z - 0.5), 0x6b5a46));
  for (const [x, z] of P.BENCHES) { // a stone bench: a slab on two blocks, its back to the hill
    const by = greeceY(x, z);
    box(kit, M, 'stone', 1.7, 0.1, 0.55, x, by + 0.4, z, P.LOOK.stone);
    for (const s of [-1, 1]) box(kit, M, 'stone', 0.25, 0.4, 0.5, x + s * 0.6, by, z, P.LOOK.stoneShade);
  }
}

function drawTrees(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const c of P.cypressRows()) cypress(kit, M, c.x, greeceY(c.x, c.z), c.z, c.s, c.colour);
  if (plantLevel(kit) !== 'lite') drawBigPlants(kit, M, plantLevel(kit)); // the olives' crowns and the pines (silverleafplants.js)
  else for (const p of P.pines()) { // LITE: the east rock face's pines, a bare trunk and two stacked cones
    const y = greeceY(p.x, p.z), s = p.s;
    post(kit, M, 'bark', 0.1 * s, 0.17 * s, 2.0 * s, p.x, y, p.z, 0x5f4a34, 6);
    kit.put('pine', M.paint, K.paint(K.place(new THREE.ConeGeometry(1.2 * s, 2.6 * s, 7), p.x, y + 2.7 * s, p.z), p.colour));
    kit.put('pine', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.85 * s, 2.0 * s, 7), p.x, y + 4.0 * s, p.z), dim(p.colour, 1.1)));
  }
}

/** Part 1 of the stage's drawing. */
export function drawHarbourAndGrove(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  drawQuay(kit, M);
  drawBoat(kit, M);
  drawWater(kit, M);
  drawHamlet(kit, M);
  drawGrove(kit, M);
  drawTrees(kit, M);
}
