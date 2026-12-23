// Bamboo Mist, stage b: the drawn pieces of the place. The boardwalk's planks and its beams, the rope rails where it crosses the stream, the lookout platform, the fog bank's pad, the tea hut (deck, room, roof, four corner posts),
// the three empty chime posts, the heron's post, the bamboo wall all round the edge with the plan's stalks inside it, the reeds and the lily pads. Fills ST.b when it loads (bamboostages.js); bamboo.js calls draw(scene) inside
// its own withLocalUuids. Plain geometry merged by bucket into a handful of meshes. No random number: the jitter is hash01 of a piece's own place.
import * as THREE from 'three';
import { ST } from './bamboostages.js';
import * as P from './bambooplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { createBambooLife } from './bamboomistlife.js';
import { groundTint2 } from './bamboomistground.js';
import { tintGround } from './dressing.js';
import { dressLawn } from './bamboomistsoil.js';
import * as RB from './bamboorockbark.js'; // the rock-and-bark beauty pass (texture of the culms, boards, hut and stones)
import * as BP from './bamboobigplants.js'; // the big-plants beauty pass (leaf sprays, arching clumps, young shoots)
import { createWind } from './bamboowind.js'; // the wind-and-motion beauty pass (a small vertex sway on the standing grove)
import * as FV from './bamboofirstview.js'; import * as LW from './bamboolandmark.js'; // the landmark-and-walls beauty pass (board seams, the hut's build, the bridge logs)
import * as LL from './bamboolight.js'; // the light-and-color beauty pass (soft shade and sun decals, warm and cool baked into the colours)
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/bamboo.js';

const BEAM = 0x6d5841;
const ROPE = 0xb59d74;
const LEAF = 0x86a56a;
const dim = (/** @type {number} */ hex, /** @type {number} */ k) => new THREE.Color(hex).multiplyScalar(k).getHex(); // the lit boards read paler than their plan colour: a touch darker
const PLANK = dim(P.LOOK.plank, 0.82);
const STEP = 1.2; // one plank every 1.2 m along the boards

/** @param {K.Kit} kit @param {K.Mats} M */
function drawBoards(kit, M) {
  const Y = P.BOARD_Y;
  for (const g of P.PATHS) {
    for (const [x0, z0, x1, z1] of g.segs) {
      const len = Math.hypot(x1 - x0, z1 - z0), yaw = -Math.atan2(z1 - z0, x1 - x0);
      kit.put('beams', M.paint, K.paint(K.place(new THREE.BoxGeometry(len, 0.07, g.w - 0.1), (x0 + x1) / 2, Y - 0.05, (z0 + z1) / 2, { yaw }), BEAM)); // the dark body under the planks
      const n = Math.max(1, Math.round(len / STEP));
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t;
        kit.put('planks', M.paint, K.paint(K.place(new THREE.BoxGeometry((len / n) * 0.86, 0.04, g.w), px, Y - 0.02, pz, { yaw }), PLANK, hash01(px, pz, 3) - 0.5)); RB.notePlank(px, pz, (len / n) * 0.86, g.w, yaw);
      }
    }
  }
}

/** A square pad of planks, `d` deep along z, `w` wide along x: the lookout's platform, the fog bank's pad, the hut's deck. */
function drawPad(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ d) {
  const Y = P.BOARD_Y;
  kit.put('beams', M.paint, K.paint(K.place(new THREE.BoxGeometry(w, 0.07, d), x, Y - 0.05, z), BEAM));
  const n = Math.round(d / 0.45);
  for (let i = 0; i < n; i++) {
    const pz = z - d / 2 + (i + 0.5) * (d / n);
    kit.put('planks', M.paint, K.paint(K.place(new THREE.BoxGeometry(w, 0.04, (d / n) * 0.88), x, Y - 0.02, pz), PLANK, hash01(x, pz, 4) - 0.5)); RB.notePlank(x, pz, w, (d / n) * 0.88, 0);
  }
}

/** A low rope rail with a post every 2 m along a stretch of the boards where it crosses the stream (and round the lookout's three open sides). */
function rail(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number[][]} */ pts) {
  for (let i = 0; i < pts.length; i++) kit.put('posts', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.045, 0.055, 0.95, 5), pts[i][0], P.BOARD_Y + 0.47, pts[i][1]), P.LOOK.wood));
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
    kit.put('rope', M.paint, K.paint(K.place(new THREE.BoxGeometry(Math.hypot(x1 - x0, z1 - z0), 0.035, 0.035), (x0 + x1) / 2, P.BOARD_Y + 0.85, (z0 + z1) / 2, { yaw: -Math.atan2(z1 - z0, x1 - x0) }), ROPE));
  }
}

function drawRails(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const seg of P.PATHS[1].segs) { // the loop: a rail along each side while the boards are over (or within 0.9 m of) the stream
    const [x0, z0, x1, z1] = seg, len = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / len, nz = (x1 - x0) / len;
    for (const s of [-1, 1]) {
      /** @type {number[][]} */ let run = [];
      for (let d = 0; d <= len + 1e-6; d += 1) {
        const x = x0 + ((x1 - x0) * d) / len + nx * s * 0.55, z = z0 + ((z1 - z0) * d) / len + nz * s * 0.55;
        if (P.streamGap(x0 + ((x1 - x0) * d) / len, z0 + ((z1 - z0) * d) / len) < 0.9) run.push([x, z]);
        else { if (run.length > 1) rail(kit, M, run); run = []; }
      }
      if (run.length > 1) rail(kit, M, run);
    }
  }
  const L = P.LOOKOUT, hw = L.platform.w / 2, hd = L.platform.d / 2; // the platform's three open sides (the spur comes in from the south-west)
  rail(kit, M, [[L.x - hw, L.z + hd - 0.2], [L.x - hw, L.z - hd], [L.x + hw, L.z - hd], [L.x + hw, L.z + hd]]);
}

function drawHut(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const H = P.HUT, d = H.deck, Y = P.BOARD_Y;
  drawPad(kit, M, H.x, H.z, d.w, d.d);
  const room = P.bambooMistColliders()[0]; // the room sits on the deck's east side
  kit.put('walls', M.paint, K.paint(K.place(new THREE.BoxGeometry(H.room.w, 2.1, H.room.d), room.x + 0.2, Y + 1.05, room.z), 0x9a8566));
  kit.put('walls', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.9, 1.5, 0.05), room.x - H.room.w / 2 + 0.95, Y + 0.85, room.z + H.room.d / 2 + 0.03), 0x4a3a2c)); // a dark doorway on the veranda side
  for (const { x, z } of P.bambooMistColliders().slice(1)) kit.put('posts', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.1, 0.12, 2.9, 6), x, Y + 1.45, z), P.LOOK.wood)); // the four stilt feet, standing up as the veranda's roof posts
  const roof = new THREE.CylinderGeometry(0.15, 3.9, 1.1, 4, 1);
  roof.rotateY(Math.PI / 4);
  kit.put('roof', M.paint, K.paint(K.place(roof, H.x + 0.3, Y + 3.45, H.z, { sx: (d.w / 2 + 0.4) / 2.76, sz: (d.d / 2 + 0.4) / 2.76 }), 0x6a7d5a)); // a plain, mossy thatch
  for (const [x, z] of [[H.x - d.w / 2 + 0.1, H.z - 0.8], [H.x - d.w / 2 + 0.1, H.z + 0.8]]) kit.put('posts', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.2, 0.2, 0.6, 7), x, Y + 0.3, z), 0x9c8760)); // the veranda's basket stand-in is a later slice: two stools only
}

function drawPosts(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const c of P.CHIME_POSTS) {
    kit.put('posts', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.06, 0.08, c.h, 6), c.x, c.h / 2, c.z), P.LOOK.wood));
    kit.put('posts', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.7, 0.06, 0.06), c.x + 0.3, c.h - 0.05, c.z), P.LOOK.wood)); // the arm with its empty hook
    kit.put('posts', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.03, 0.2, 0.03), c.x + 0.62, c.h - 0.17, c.z), 0x3d3228));
  }
  const h = P.HERON_POST;
  kit.put('posts', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.07, 0.1, h.h, 6), h.x, h.h / 2, h.z), 0x5d4a36));
}

/** One bamboo stalk of height `h`: a thin culm with a ring at each joint and a tuft of leaves near the top (a tuft on one in two). */
function stalk(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ colour, /** @type {number} */ r, wall = false) {
  RB.noteStalk(x, z, h, r, colour, wall); BP.note(x, z, h, r, colour, wall);
  kit.put('culms', M.paint, K.paint(K.place(new THREE.CylinderGeometry(r * 0.8, r, h, 5, 1, true), x, h / 2, z), colour, hash01(x, z, 7) - 0.5));
  if (hash01(x, z, 8) < 0.1) kit.put('leaves', M.paint, K.paint(K.blob(x, h * 0.88, z, 0.5 + hash01(x, z, 9) * 0.3, Math.round(x * 7 + z * 3), { detail: 0, squash: 0.45 }), LEAF, hash01(x, z, 10) - 0.5));
}

function drawBamboo(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const s of P.bambooStalks()) stalk(kit, M, s.x, s.z, 9 * s.s, s.colour, 0.07 * s.s);
  const B = P.BAMBOO_BOUNDS, W = P.BAMBOO_WALL; // the wall: two rough rows all round the edge, 12 m tall, the fog the only horizon
  for (const [x0, z0, x1, z1] of [[B.minX, B.minZ, B.maxX, B.minZ], [B.maxX, B.minZ, B.maxX, B.maxZ], [B.maxX, B.maxZ, B.minX, B.maxZ], [B.minX, B.maxZ, B.minX, B.minZ]]) {
    const len = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / len, nz = (x1 - x0) / len, n = Math.floor(len / 1.3);
    for (let i = 0; i < n; i++) for (const row of [0.5, 1.7]) {
      const u = (i + hash01(i, row, 21)) * (len / n), o = row + hash01(i, row, 22) * 0.6;
      const x = x0 + ((x1 - x0) / len) * u + nx * o, z = z0 + ((z1 - z0) / len) * u + nz * o; // the normal points inward on these four runs
      if (P.streamGap(x, z) < 0.4) continue; // the stream passes under the wall
      stalk(kit, M, x, z, W.h * (0.85 + hash01(i, row, 23) * 0.3), 0x6f8f5a, 0.09, true);
    }
  }
}

function drawWet(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  for (const r of P.reeds()) kit.put('reeds', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.06, 1.1 + hash01(r.x, r.z, 31) * 0.5, 4), r.x, 0.6, r.z, { roll: (hash01(r.x, r.z, 32) - 0.5) * 0.3 }), 0x7d9a5a, hash01(r.x, r.z, 33) - 0.5));
  for (const p of P.lilyPads()) kit.put('pads', M.paint, K.paint(K.place(new THREE.CircleGeometry(p.r, 8), p.x, 0.06, p.z, { pitch: -Math.PI / 2 }), 0x5f8f4e, hash01(p.x, p.z, 34) - 0.5), { noCast: true });
}

/** @param {import('three').Scene} scene */
function draw(scene) {
  const M = K.hollowMaterials();
  const kit = K.createKit('bamboo');
  RB.begin(); BP.begin();
  drawBoards(kit, M);
  drawPad(kit, M, P.LOOKOUT.x, P.LOOKOUT.z, P.LOOKOUT.platform.w, P.LOOKOUT.platform.d);
  drawPad(kit, M, P.FOG_PAD.x, P.FOG_PAD.z, P.FOG_PAD.w, P.FOG_PAD.w);
  drawRails(kit, M);
  drawHut(kit, M);
  drawPosts(kit, M);
  drawBamboo(kit, M);
  drawWet(kit, M);
  const lawn = /** @type {THREE.Mesh | undefined} */ (scene.children.find((c) => c.userData.ground)); if (lawn) { tintGround(lawn, groundTint2); dressLawn(lawn); } // the lawn's richer tint and painted soil (bamboomistground.js, bamboomistsoil.js)
  for (const m of kit.meshes()) { if (!m.castShadow) m.userData.noCast = true; scene.add(m); }
  RB.draw(scene); BP.draw(scene); LW.draw(scene); LL.draw(scene); FV.draw(scene);
}

/** Gives the life the wind: the sway is put on the standing meshes (none on LITE) and runs on the life's own frames. */
function withWind(/** @type {Parameters<typeof createBambooLife>[0]} */ ctx, /** @type {ReturnType<typeof createBambooLife>} */ life) {
  const wind = createWind(ctx.scene, RB.tierLevel(ctx.tier), !!ctx.reducedMotion);
  return { ...life, update(/** @type {Parameters<typeof life.update>} */ ...a) { life.update(...a); wind.update(a[0]); }, dispose() { life.dispose(); wind.dispose(); } };
}

ST.b = Object.freeze({ draw, colliders: () => RB.stoneColliders(), life: (/** @type {Parameters<typeof createBambooLife>[0]} */ ctx) => { RB.thin(ctx.scene, ctx.tier); BP.thin(ctx.scene, RB.tierLevel(ctx.tier)); LW.thin(ctx.scene, ctx.tier); LL.thin(ctx.scene, RB.tierLevel(ctx.tier)); FV.thin(ctx.scene, RB.tierLevel(ctx.tier)); return withWind(ctx, createBambooLife(ctx)); }, lively: livelyStage(LIVELY) });
