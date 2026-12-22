// ALPINE VILLAGE: THE BUILT THINGS. Six chalets with window boxes, the dairy, the spring-fed fountain, the home pasture's fence and open gate, four hay huts on stone feet, the two cable-car stations
// with their wire and the viewing hut. Every position and size is alpinevillageplan.js's; each piece is seated on the slope (slopeY) and drawn a little inside its collider circle, so a cat never walks into a wall.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import * as P from './alpineplan.js';
import { gy, box, gable, bar, wire, post, lump } from './alpinekit.js';

/** @typedef {import('./alpinekit.js').Ctx} Ctx */

const PLASTER = 0xeadcc0, TIMBER = 0x8a6242, DARK = 0x5a4030, STONE = P.LOOK.stone, RED = P.LOOK.red, HAY = P.LOOK.hay;
const ROOFS = [0x7a4a34, 0x5e4636, 0x6d4b38];
const BLOOMS = [0xe0507a, 0xf0b0c8, 0xe8d070, 0xd8403a];

/** One chalet: stone plinth, plaster ground floor, timber upper floor and balcony, a deep gable roof, a door and two windows with red shutters and a box of flowers each. It faces south. */
function chalet(/** @type {Ctx} */ c, /** @type {{ x: number, z: number, w: number, d: number }} */ h, /** @type {number} */ i) {
  const { x, z } = h;
  const bw = 6.4, bd = 5.0; // the body sits inside the collider's circle (3.6 m); the eaves are the plan's 8 x 6
  const floor = gy(x, z) + 0.3, low = gy(x, z + bd / 2) - 0.1;
  box(c, 'stone', STONE, [bw + 0.3, floor - low + 0.1, bd + 0.3], x, low, z);
  box(c, 'plaster', PLASTER, [bw, 2.4, bd], x, floor, z, 0, hash01(x, z, 1) - 0.5);
  box(c, 'timber', TIMBER, [bw + 0.2, 1.5, bd + 0.2], x, floor + 2.4, z, 0, hash01(x, z, 2) - 0.5);
  box(c, 'timber', TIMBER, [bw - 0.6, 0.12, 1.1], x, floor + 2.35, z + bd / 2 + 0.55); // the balcony
  box(c, 'timber', DARK, [bw - 0.6, 0.55, 0.08], x, floor + 2.5, z + bd / 2 + 1.08); // its rail board
  gable(c, 'roof', ROOFS[i % ROOFS.length], [8.0, 6.0, 2.3], x, floor + 3.7, z, 0, hash01(x, z, 3) - 0.5);
  box(c, 'door', DARK, [0.95, 1.9, 0.12], x, floor, z + bd / 2 + 0.03);
  box(c, 'stone', STONE, [1.4, 0.16, 0.5], x, floor - 0.12, z + bd / 2 + 0.3);
  for (const s of [-1, 1]) {
    const wx = x + s * 2.0, wz = z + bd / 2 + 0.03;
    for (const wy of [floor + 1.0, floor + 2.9]) {
      box(c, 'glass', 0x9fb8c8, [0.85, 0.85, 0.1], wx, wy, wz);
      box(c, 'shutter', RED, [0.4, 0.9, 0.08], wx - 0.65, wy - 0.02, wz + 0.02);
      box(c, 'shutter', RED, [0.4, 0.9, 0.08], wx + 0.65, wy - 0.02, wz + 0.02);
      box(c, 'timber', DARK, [1.1, 0.22, 0.28], wx, wy - 0.3, wz + 0.16); // the window box
      for (let k = 0; k < 2; k++) lump(c, 'bloom', BLOOMS[(i + k + (s > 0 ? 1 : 0)) % BLOOMS.length], wx - 0.2 + k * 0.4, wy - 0.06, wz + 0.2, 0.15, 5 + k, { detail: 0 });
    }
  }
}

function dairy(/** @type {Ctx} */ c) {
  const D = P.DAIRY, floor = gy(D.x, D.z) + 0.2, low = gy(D.x, D.z + 1.7) - 0.1;
  box(c, 'stone', STONE, [5.4, floor - low + 0.1, 3.6], D.x, low, D.z);
  box(c, 'plaster', PLASTER, [5.0, 2.2, 3.4], D.x, floor, D.z);
  gable(c, 'roof', 0x6a5a4c, [6.0, 4.4, 1.7], D.x, floor + 2.2, D.z);
  box(c, 'door', DARK, [0.9, 1.7, 0.12], D.x, floor, D.z + 1.73);
  box(c, 'glass', 0x9fb8c8, [0.7, 0.7, 0.1], D.x + 1.5, floor + 1.0, D.z + 1.73);
  post(c, 'cheese', 0xe8c850, 0.42, 0.18, D.x, floor + 2.0, D.z + 1.82, 14); // the cheese wheel over the door
  post(c, 'cheese', 0xd0ac3a, 0.38, 0.2, D.x, floor + 2.0, D.z + 1.84, 14);
  for (const s of [-1, 1]) post(c, 'churn', 0xb8bcc0, 0.2, 0.7, D.x + 2.1 * s - (s > 0 ? 0.2 : -0.3), floor, D.z + 2.0, 8); // two milk churns at the door
}

function fountain(/** @type {Ctx} */ c) {
  const F = P.FOUNTAIN, g0 = gy(F.x, F.z + F.r) - 0.15, top = gy(F.x, F.z) + 0.55;
  post(c, 'stone', STONE, F.r, top - g0, F.x, g0, F.z, 18); // the basin
  post(c, 'water', 0x6fb8d6, F.r - 0.28, 0.04, F.x, top - 0.02, F.z, 18); // its water, a hand under the rim
  post(c, 'stone', STONE, 0.2, 1.3, F.x, top - 0.02, F.z, 8, 0.28); // the pillar
  post(c, 'stone', STONE, 0.3, 0.32, F.x, top + 1.18, F.z, 14, 0.66); // the cup: a flared bowl wider at the lip, where the water spills
  post(c, 'stone', 0xb4b0a4, 0.7, 0.07, F.x, top + 1.46, F.z, 14, 0.62); // its lip ring
  post(c, 'water', 0x7fc4e0, 0.58, 0.03, F.x, top + 1.5, F.z, 14); // the water in the cup
  post(c, 'stone', 0xb4b0a4, 1.56, 0.1, F.x, top - 0.12, F.z, 18, 1.48); // the basin's coping, a wider darker ring on the rim
  for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; lump(c, 'stone', k % 2 ? 0xa8a498 : 0xb9b5a8, F.x + Math.cos(a) * 1.35, top - 0.03, F.z + Math.sin(a) * 1.35, 0.15, 40 + k, { detail: 0 }); } // the rim's stones: small, rounded, 20 faces each, in the stone draw
  c.kit.put('spray', c.M.paint, K.paint(K.place(new THREE.ConeGeometry(0.1, 0.62, 8), F.x, top + 1.8, F.z), 0xcfeaf2, 0)); // the spout's tip
}

/** The pasture's fence: the plan's posts, two rails between neighbours, and the open gate (two taller gate posts and a leaf swung back on each side). */
function pasture(/** @type {Ctx} */ c) {
  const posts = P.pastureFencePosts();
  for (const p of posts) post(c, 'fence', DARK, 0.1, P.PASTURE.fenceH, p.x, gy(p.x, p.z), p.z, 4);
  for (let a = 0; a < posts.length; a++) {
    for (let b = a + 1; b < posts.length; b++) {
      const d = Math.hypot(posts[a].x - posts[b].x, posts[a].z - posts[b].z);
      if (d > 2.5 || d < 1.5) continue; // neighbours on one run only (the gate's gap is wider)
      if (posts[a].x !== posts[b].x && posts[a].z !== posts[b].z) continue;
      for (const lift of [0.38, 0.72]) bar(c, 'rail', TIMBER, posts[a].x, posts[a].z, posts[b].x, posts[b].z, lift, 0.07);
    }
  }
  const G = P.PASTURE.gate;
  for (const z of [P.PASTURE.minZ, P.PASTURE.maxZ]) {
    for (const s of [-1, 1]) { // the nearest fence post each side of the gap is the gate post (a solid one: she never walks through it)
      const gx = posts.filter((p) => p.z === z && (p.x - G.at) * s > 0).sort((p, q) => Math.abs(p.x - G.at) - Math.abs(q.x - G.at))[0].x;
      post(c, 'fence', TIMBER, 0.13, 1.25, gx, gy(gx, z), z, 6);
      bar(c, 'rail', TIMBER, gx, z, gx, z + (z === P.PASTURE.minZ ? -0.9 : 0.9), 0.55, 0.07); // the leaf, swung open
      bar(c, 'rail', TIMBER, gx, z, gx, z + (z === P.PASTURE.minZ ? -0.9 : 0.9), 0.9, 0.07);
    }
  }
}

/** A hay hut: a hay-roofed, slatted store raised on two stone feet (the plan's colliders), open to the weather beneath. */
function hut(/** @type {Ctx} */ c, /** @type {{ x: number, z: number, s: number }} */ h) {
  const base = gy(h.x, h.z) + 0.85;
  for (const s of [-1, 1]) post(c, 'stone', STONE, 0.32, 0.95, h.x + 1.5 * s, gy(h.x + 1.5 * s, h.z) - 0.05, h.z, 8, 0.24);
  box(c, 'timber', DARK, [4.0, 0.14, 3.0], h.x, base - 0.14, h.z); // the floor
  box(c, 'timber', TIMBER, [3.8, 1.5, 2.8], h.x, base, h.z, 0, hash01(h.x, h.z, 4) - 0.5);
  for (let k = -3; k <= 3; k++) box(c, 'dark', DARK, [0.05, 1.5, 0.02], h.x + k * 0.5, base, h.z + 1.41); // slats
  gable(c, 'hay', HAY, [3.6, 4.6, 1.5], h.x, base + 1.5, h.z, Math.PI / 2, hash01(h.x, h.z, 5) - 0.5);
  for (let k = 0; k < 4; k++) lump(c, 'haytuft', 0xe0cc82, h.x - 1.8 + k * 1.2, base + 1.55, h.z + (k % 2 ? 0.5 : -0.5), 0.3, 11 + k, { detail: 0 }); // hay poking out of the eaves
}

/** The two stations, the wire and its towers, and the viewing hut with its low deck and the rails on its three outer sides. */
function lift(/** @type {Ctx} */ c) {
  const V = P.VALLEY_STATION, T = P.TOP_STATION;
  const vy = gy(V.x, V.z), ty = gy(T.x, T.z);
  box(c, 'stone', STONE, [5.0, 0.7, 3.4], V.x, vy - 0.3, V.z);
  box(c, 'timber', TIMBER, [4.6, 2.6, 3.0], V.x, vy + 0.4, V.z);
  box(c, 'red', RED, [5.0, 0.3, 3.4], V.x, vy + 3.0, V.z);
  box(c, 'door', DARK, [1.2, 1.8, 0.12], V.x, vy + 0.4, V.z + 1.53);
  post(c, 'drum', 0x4a4440, 0.7, 0.3, V.x, vy + 3.3, V.z, 14); // the wheel on the roof
  box(c, 'stone', STONE, [4.4, 0.7, 4.4], T.x, ty - 0.3, T.z);
  box(c, 'timber', TIMBER, [3.8, 2.4, 3.8], T.x, ty + 0.4, T.z);
  gable(c, 'roof', RED, [5.0, 5.0, 1.7], T.x, ty + 2.8, T.z);
  box(c, 'door', DARK, [1.1, 1.8, 0.12], T.x, ty + 0.4, T.z + 1.93);
  box(c, 'glass', 0x9fb8c8, [1.2, 0.8, 0.1], T.x - 1.0, ty + 1.3, T.z - 1.93); // a window north, onto the peaks
  box(c, 'timber', TIMBER, [5.0, 0.12, 5.0], T.x, ty - 0.14, T.z); // the viewing deck: low, flat and open on its south side
  const hw = P.VIEW_HUT.deck.w / 2, hd = P.VIEW_HUT.deck.d / 2;
  for (const [x1, z1, x2, z2] of [[T.x - hw, T.z - hd, T.x + hw, T.z - hd], [T.x - hw, T.z - hd, T.x - hw, T.z + hd], [T.x + hw, T.z - hd, T.x + hw, T.z + hd]]) {
    bar(c, 'rail', DARK, x1, z1, x2, z2, 0.9, 0.08);
    bar(c, 'rail', DARK, x1, z1, x2, z2, 0.5, 0.06);
    for (let k = 0; k <= 4; k++) post(c, 'fence', DARK, 0.06, 1.0, x1 + (x2 - x1) * k / 4, ty, z1 + (z2 - z1) * k / 4, 5);
  }
  // the wire: from the valley wheel to the top station's roof, on towers where nothing is in the way
  const a = [V.x, vy + 3.7, V.z], b = [T.x, ty + 3.9, T.z];
  wire(c, 'wire', 0x2e2a28, a, b, 0.07);
  const clear = (/** @type {number} */ x, /** @type {number} */ z) => P.pathGap(x, z) > 2.2 && P.alpineVillageColliders().every((k) => Math.hypot(x - k.x, z - k.z) > k.r + 1.5) && P.zoneAt(x, z) !== 'village';
  for (const want of [0.33, 0.66]) {
    /** @type {{ x: number, z: number, y: number } | null} */ let best = null;
    for (let d = 0; d < 0.2 && !best; d += 0.01) for (const f of [want - d, want + d]) { const x = a[0] + (b[0] - a[0]) * f, z = a[2] + (b[2] - a[2]) * f; if (!best && clear(x, z)) best = { x, z, y: a[1] + (b[1] - a[1]) * f }; }
    if (!best) continue;
    post(c, 'tower', 0x5a4a3c, 0.14, best.y - gy(best.x, best.z) + 0.1, best.x, gy(best.x, best.z), best.z, 6, 0.1);
    box(c, 'tower', 0x5a4a3c, [0.12, 0.12, 1.1], best.x, best.y - 0.1, best.z);
  }
}

/** Draws every built thing of the plan into the kit. */
export function drawBuildings(/** @type {Ctx} */ c) {
  P.CHALETS.forEach((h, i) => chalet(c, h, i));
  dairy(c);
  fountain(c);
  pasture(c);
  for (const h of P.HAY_HUTS) hut(c, h);
  lift(c);
}
