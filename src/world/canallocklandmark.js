// Canal Lock, beauty pass "landmark and walls": the lock-keeper's cottage and the black-and-white lock gates (the things this place is known for), and the big built faces round them. Real joinery where there were flat boxes:
// the cottage's window and door surrounds (stone lintels and sills, glazing bars, shutters, a porch hood, rain stains under the sills), its eaves (fascia and gutter), clay ridge, a taller chimney with pots and a dormer in the
// north slope; the lock's gates (heel posts, ledges, a diagonal brace, iron straps, paddle gear), its coping laid as separate stones, pilasters on its faces, bollards and a pale safety line; the narrowboats' painted bands, window
// surrounds and hatches; the footbridge's uneven planks and mid rails; the boatyard shed's battens and door frame. One more mesh (one draw call), plain boxes and flat quads, nothing solid, no light, nothing moving.
// Seeded only (hash01 of the piece's own place, no random number, no clock): the same pieces every walk, and reduced motion is the same still picture.
// Rungs: HIGH all of it; LOW the main pieces (about half: the surrounds, gates, coping, pilasters, dormer, chimney); LITE (no shadows, or rung 5 and below) none. Part of the lazy stage (canallockstageb.js).
import * as THREE from 'three';
import * as K from './hollowkit.js';
import * as P from './canallockplan.js';
import * as G from './canallockground.js';
import { box } from './canallockkit.js';
import { hash01 } from './hashmath.js';
import { wearAmount } from './canallockwear.js';

/** @typedef {import('./canallockkit.js').Mats} Mats */
/** @typedef {[number, number, number]} V3 */
const gy = (/** @type {number} */ x, /** @type {number} */ z) => G.CANALLOCK_GROUND.y(x, z);
const KEY = 'landmark';
const STONE = 0xb4ad9f, STONE_DK = 0x8a857b, CREAM = 0xe6dcbf, BRICK = 0x8c4a38, IRON = 0x34373a, CLAY = 0xa0553f, SLATE = 0x4b565c, GREEN = 0x3b5a4a, TIMBER = 0x2c2a27;
const NOCAST = { noCast: true };

/** A part, standing on `y`, centred on (x, z) (the kit's box, never casting: it dresses what already casts). */
function bx(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ hex, jit = 0.1, yaw = 0, roll = 0, pitch = 0) {
  box(kit, M, KEY, x, y, z, w, h, d, hex, jit, yaw, { noCast: true, roll, pitch });
}

/** A flat four-cornered piece a-b-c-d (round the edge) facing `hint`: two triangles. */
function quad(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {V3} */ a, /** @type {V3} */ b, /** @type {V3} */ c, /** @type {V3} */ d, /** @type {V3} */ hint, /** @type {number} */ hex, jit = 0) {
  const n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
  const flip = n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0;
  const V = flip ? [a, d, c, b] : [a, b, c, d];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...V[0], ...V[1], ...V[2], ...V[0], ...V[2], ...V[3]], 3));
  g.computeVertexNormals();
  kit.put(KEY, M.paint, K.paint(g, hex, jit), NOCAST);
}
/** A quad on a wall facing north or south (`nz` -1 or 1): from (x0, y0) to (x1, y1), at z. */
const wallQuad = (/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x0, /** @type {number} */ y0, /** @type {number} */ x1, /** @type {number} */ y1, /** @type {number} */ z, /** @type {number} */ nz, /** @type {number} */ hex, jit = 0) =>
  quad(kit, M, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, nz], hex, jit);
/** A quad on a wall facing east or west (`nx` -1 or 1): from (z0, y0) to (z1, y1), at x. */
const sideQuad = (/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ z0, /** @type {number} */ y0, /** @type {number} */ z1, /** @type {number} */ y1, /** @type {number} */ x, /** @type {number} */ nx, /** @type {number} */ hex, jit = 0) =>
  quad(kit, M, [x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], [nx, 0, 0], hex, jit);
/** A quad lying flat, facing up: x0..x1, z0..z1, at y. */
const topQuad = (/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ y, /** @type {number} */ hex, jit = 0) =>
  quad(kit, M, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0], hex, jit);

// ---- the cottage ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/** The cottage's north (garden) face: surrounds, door, porch hood, string course, rain stains; `all` adds the finer pieces. */
function cottageFront(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {boolean} */ all) {
  const C = P.COTTAGE, y = gy(C.x, C.z), z0 = C.z - C.d / 2;
  for (const dx of [-2.8, 2.8]) { // the two front windows: a stone lintel and sill, cream jambs, glazing bars, green shutters
    const xw = C.x + dx;
    bx(kit, M, xw, y + 2.0, z0 - 0.1, 1.5, 0.16, 0.2, STONE, 0.3); // lintel
    bx(kit, M, xw, y + 0.86, z0 - 0.13, 1.4, 0.09, 0.26, STONE, 0.3); // sill
    for (const s of [-1, 1]) bx(kit, M, xw + s * 0.54, y + 1.0, z0 - 0.1, 0.08, 1.0, 0.12, CREAM, 0.1); // jambs
    if (all) {
      wallQuad(kit, M, xw - 0.45, y + 1.5, xw + 0.45, y + 1.95, z0 - 0.095, -1, 0x5c7076, 0.3); // the sky in the upper glass
      bx(kit, M, xw, y + 1.0, z0 - 0.1, 0.04, 1.0, 0.06, CREAM, 0); // the glazing bars
      bx(kit, M, xw, y + 1.5, z0 - 0.1, 1.0, 0.04, 0.06, CREAM, 0);
      for (const s of [-1, 1]) bx(kit, M, xw + s * 0.8, y + 1.0, z0 - 0.07, 0.45, 1.0, 0.06, GREEN, 0.4); // the shutters, folded back
      for (const s of [-1, 1]) wallQuad(kit, M, xw + s * 0.4 - 0.04, y + 0.45, xw + s * 0.4 + 0.04, y + 0.86, z0 - 0.075, -1, 0x6b4a3f, 0); // the rain stain under the sill
    }
  }
  // the door: stone lintel, cream jambs, a step, panels, a hood on brackets
  bx(kit, M, C.x, y + 2.1, z0 - 0.1, 1.5, 0.18, 0.2, STONE, 0.3);
  for (const s of [-1, 1]) bx(kit, M, C.x + s * 0.56, y, z0 - 0.1, 0.1, 2.1, 0.14, CREAM, 0.1);
  bx(kit, M, C.x, y, z0 - 0.4, 1.5, 0.12, 0.5, STONE_DK, 0.4); // the worn step
  bx(kit, M, C.x, y + 2.3, z0 - 0.4, 1.5, 0.08, 0.7, SLATE, 0.2, 0, 0, -0.3); // the hood
  if (all) {
    for (const s of [-1, 1]) bx(kit, M, C.x + s * 0.7, y + 2.05, z0 - 0.3, 0.07, 0.4, 0.07, CREAM, 0);
    for (const s of [-1, 1]) { wallQuad(kit, M, C.x + s * 0.25 - 0.17, y + 1.0, C.x + s * 0.25 + 0.17, y + 1.9, z0 - 0.105, -1, 0x2c4a3a, 0.2); wallQuad(kit, M, C.x + s * 0.25 - 0.17, y + 0.12, C.x + s * 0.25 + 0.17, y + 0.9, z0 - 0.105, -1, 0x2c4a3a, 0.2); }
    bx(kit, M, C.x + 0.3, y + 1.0, z0 - 0.13, 0.07, 0.07, 0.04, 0xc9a24a, 0); // a brass knob
    bx(kit, M, C.x, y + 2.5, z0 - 0.04, C.w, 0.1, 0.07, STONE, 0.3); // the string course under the eaves
  }
}

/** The roof's edges and the chimney: fascia and gutter along both eaves, a clay ridge, a downpipe, a taller stack with its pots. */
function cottageRoof(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {boolean} */ all) {
  const C = P.COTTAGE, y = gy(C.x, C.z), wallH = 2.7, roofH = 2.3, len = C.w + 0.8, eave = C.d / 2 + 0.7;
  bx(kit, M, C.x, y + wallH + roofH - 0.04, C.z, len + 0.1, 0.16, 0.36, CLAY, 0.4); // the clay ridge
  for (const s of [-1, 1]) { bx(kit, M, C.x, y + wallH - 0.08, C.z + s * (eave + 0.03), len, 0.2, 0.06, CREAM, 0.1); if (all) bx(kit, M, C.x, y + wallH - 0.2, C.z + s * (eave + 0.08), len, 0.1, 0.12, IRON, 0.2); } // fascia, gutter
  bx(kit, M, C.x + 2.6, y + wallH + 2.6, C.z, 0.8, 1.1, 0.8, BRICK, 0.6); // the stack, taller
  bx(kit, M, C.x + 2.6, y + wallH + 3.7, C.z, 1.0, 0.12, 1.0, STONE, 0.3); // its cap
  for (const s of [-1, 1]) bx(kit, M, C.x + 2.6 + s * 0.2, y + wallH + 3.82, C.z, 0.22, 0.45, 0.22, CLAY, 0.8); // the pots
  // the dormer in the north slope: cream cheeks and front, a small pitched roof, a window
  const dx = C.x - 1.2, zf = C.z - 2.4;
  bx(kit, M, dx, y + 3.3, zf + 0.85, 1.1, 0.95, 1.7, CREAM, 0.2);
  wallQuad(kit, M, dx - 0.3, y + 3.55, dx + 0.3, y + 4.15, zf - 0.005, -1, 0x2c3a40, 0.3);
  bx(kit, M, dx, y + 3.55, zf - 0.01, 0.04, 0.6, 0.05, CREAM, 0);
  bx(kit, M, dx, y + 3.82, zf - 0.01, 0.6, 0.04, 0.05, CREAM, 0);
  bx(kit, M, dx, y + 3.5, zf - 0.07, 0.8, 0.06, 0.16, STONE, 0.3); // its sill
  for (const s of [-1, 1]) bx(kit, M, dx + s * 0.33, y + 4.35, zf + 0.9, 0.8, 0.06, 2.0, SLATE, 0.5, 0, -s * 0.55);
  quad(kit, M, [dx - 0.55, y + 4.25, zf], [dx + 0.55, y + 4.25, zf], [dx, y + 4.55, zf], [dx, y + 4.55, zf], [0, 0, -1], CREAM, 0.1); // the little gable
  if (all) bx(kit, M, C.x + C.w / 2 - 0.15, y, C.z - C.d / 2 - 0.08, 0.08, wallH - 0.1, 0.08, IRON, 0.2); // the downpipe at the north-east corner
}

// ---- the lock ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const CH = Object.freeze({ half: P.LOCK.chamberW / 2, z: (P.POUNDS.upper.minZ + P.POUNDS.upper.maxZ) / 2 });

/** The four gate leaves (the same numbers as canallockbuild.js): a heel post, ledges and a diagonal brace in warm black timber, iron straps and the paddle gear. */
function lockGates(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {boolean} */ all) {
  const L = G.BLOCK;
  for (const x of [L.minX, L.maxX]) for (const s of [-1, 1]) {
    const hx = x === L.minX ? x + 0.2 : x - 1.0, heel = CH.z + s * CH.half, run = 0.55, len = Math.hypot(run, CH.half), yaw = -Math.atan2(CH.z - heel, run);
    const gx = hx + run / 2, gz = (heel + CH.z) / 2, c = Math.cos(yaw), sn = Math.sin(yaw);
    /** local (lx along the leaf toward the mitre, lz across it) to the world */
    const at = (/** @type {number} */ lx, /** @type {number} */ lz) => /** @type {[number, number]} */ ([gx + lx * c + lz * sn, gz - lx * sn + lz * c]);
    let [px, pz] = at(-len / 2 + 0.1, 0);
    bx(kit, M, px, -0.6, pz, 0.26, 3.9, 0.38, 0x1c1c1c, 0.3, yaw); // the heel post, standing a hand over the rail
    [px, pz] = at(0.04, 0);
    bx(kit, M, px, 0.55, pz, len * 0.86, 0.16, 0.34, TIMBER, 0.4, yaw); // the lower ledge
    bx(kit, M, px, 2.25, pz, len * 0.86, 0.16, 0.34, TIMBER, 0.4, yaw); // the upper ledge
    bx(kit, M, px, 1.0, pz, len * 0.86, 0.1, 0.33, TIMBER, 0.4, yaw, 0.55); // the diagonal brace, rising to the mitre
    if (all) {
      for (const h of [0.5, 2.3]) { [px, pz] = at(-len / 2 + 0.3, 0); bx(kit, M, px, h, pz, 0.6, 0.1, 0.34, IRON, 0.2, yaw); } // strap hinges
      [px, pz] = at(len * 0.22, 0);
      bx(kit, M, px, 3.05, pz, 0.28, 0.5, 0.28, IRON, 0.2, yaw); // the paddle gear
      bx(kit, M, px, 3.45, pz, 0.5, 0.06, 0.06, IRON, 0.2, yaw + 0.5);
    }
  }
}

/** The coping laid as separate stones, a pale safety line along the chamber's edge, bollards, and pilasters up the lock's outer faces. */
function lockCoping(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {boolean} */ all) {
  const L = G.BLOCK, top = L.y + 0.1 + 0.004, gap = 0.03;
  for (const [za, zb] of [[L.minZ - 0.1, CH.z - CH.half], [CH.z + CH.half, L.maxZ + 0.1]]) {
    let x = L.minX - 0.1, i = 0;
    while (x < L.maxX + 0.1 - 0.3) {
      const w = Math.min(0.9 + hash01(i, za, 201) * 0.8, L.maxX + 0.1 - x), t = hash01(i, zb, 202);
      topQuad(kit, M, x + gap, za + gap, x + w - gap, zb - gap, top, t < 0.3 ? 0xb4afa3 : t < 0.7 ? 0x9a9588 : 0xa7a093, 0.5);
      x += w; i++;
    }
    if (all) {
      const edge = za < CH.z ? zb : za; // the chamber's own edge
      topQuad(kit, M, L.minX + 1.4, edge - (za < CH.z ? 0.2 : -0.1), L.maxX - 1.4, edge + (za < CH.z ? -0.1 : 0.2), top + 0.003, 0xdedacb, 0); // the safety line
    }
  }
  if (all) for (const [bxx, s] of [[-5, -1], [-1, 1], [2.5, -1], [5, 1]]) {
    const bz = CH.z + s * (CH.half + 0.7);
    bx(kit, M, bxx, L.y + 0.1, bz, 0.26, 0.34, 0.26, IRON, 0.3); bx(kit, M, bxx, L.y + 0.42, bz, 0.36, 0.1, 0.36, IRON, 0.3); // a mooring bollard
  }
  for (const z of [L.minZ - 0.07, L.maxZ + 0.07]) for (let i = 0; i < 5; i++) bx(kit, M, L.minX + 1.5 + i * 3, 0, z, 0.38, L.y - 0.02, 0.14, i % 2 ? 0x7f7b72 : 0x87837a, 0.6); // pilasters, a shade under the wall so they read as shadowed stone
}

// ---- the boats, the footbridge, the shed -----------------------------------------------------------------------------------------------------------------------------------
/** A narrowboat's painted bands, window surrounds and roof hatch (the numbers of canallockscenery.js's narrowboat). */
function boatDressing(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ y, /** @type {number} */ len, /** @type {number} */ band, /** @type {boolean} */ all) {
  const cab = len * 0.62, cx = x - len * 0.12;
  for (const s of [-1, 1]) bx(kit, M, x, y + 0.2, z + s * 0.955, len * 0.98, 0.1, 0.03, band, 0.2); // the painted band along the hull
  bx(kit, M, cx + cab * 0.1, y + 1.57, z, 1.1, 0.1, 0.7, band, 0.3); // the roof hatch
  if (!all) return;
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) wallQuad(kit, M, cx - cab / 2 + 0.8 + i * (cab - 1.6) / 3 - 0.37, y + 0.8, cx - cab / 2 + 0.8 + i * (cab - 1.6) / 3 + 0.37, y + 1.28, z + s * 0.862, s, 0xe8e2cc, 0.1); // the window surrounds
  bx(kit, M, cx - cab * 0.3, y + 1.57, z - 0.3, 0.16, 0.3, 0.16, 0x2a2a2a, 0); // a vent
}

/** The footbridge's planks: uneven in width and shade, laid over the deck, and a mid rail each side. */
function bridgePlanks(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  const F = P.FOOTBRIDGE, D = G.FOOT_DECK, top = G.FOOT_DECK_TOP + 0.003, dl = D.maxZ - D.minZ;
  let z = D.minZ + 0.05, i = 0;
  while (z < D.maxZ - 0.3) {
    const w = Math.min(0.22 + hash01(i, 5, 211) * 0.16, D.maxZ - 0.05 - z), t = hash01(i, 6, 212);
    topQuad(kit, M, F.x - F.w / 2 + 0.02, z + 0.015, F.x + F.w / 2 - 0.02, z + w - 0.015, top, t < 0.35 ? 0x8a6a46 : t < 0.7 ? 0x7a5a3a : 0x6b4e33, 0.5);
    z += w; i++;
  }
  for (const s of [-1, 1]) bx(kit, M, F.x + s * (F.w / 2 + 0.04), G.FOOT_DECK_TOP + 0.38, (D.minZ + D.maxZ) / 2, 0.05, 0.05, dl, 0xeae6d6, 0.05);
}

/** The boatyard shed: battens on three faces and a framed, braced door. */
function shedBattens(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  const S = P.SHED, y = gy(S.x, S.z);
  for (let i = 0; i < 8; i++) {
    const o = -0.7 + i * 0.2;
    if (Math.abs(o) > 0.38) wallQuad(kit, M, S.x + o - 0.025, y + 0.05, S.x + o + 0.025, y + 1.85, S.z - 0.81, -1, 0x4a3a2c, 0.3);
    for (const sx of [-1, 1]) sideQuad(kit, M, S.z + o - 0.025, y + 0.05, S.z + o + 0.025, y + 1.85, S.x + sx * 0.81, sx, 0x4a3a2c, 0.3);
  }
  for (const s of [-1, 1]) bx(kit, M, S.x + s * 0.34, y, S.z - 0.82, 0.08, 1.45, 0.06, 0xb8a47a, 0.2);
  bx(kit, M, S.x, y + 1.4, S.z - 0.82, 0.76, 0.08, 0.06, 0xb8a47a, 0.2);
  bx(kit, M, S.x, y + 0.5, S.z - 0.82, 0.6, 0.07, 0.07, 0xb8a47a, 0.2, 0, 0.5);
}

/** All of it into `kit`; returns the triangle count (0 on the lite rungs). */
export function drawLandmark(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {unknown} */ tier = null) {
  const amount = wearAmount(tier);
  if (amount <= 0) return 0;
  const all = amount >= 1;
  cottageFront(kit, M, all);
  cottageRoof(kit, M, all);
  lockGates(kit, M, all);
  lockCoping(kit, M, all);
  if (all) {
    boatDressing(kit, M, P.WREN.x, P.WREN.z, 0.04, 10, 0xe6dcbf, true);
    boatDressing(kit, M, 44, -3.4, P.POUNDS.upper.waterY + 0.04, 9, 0xd6d0b8, true);
    bridgePlanks(kit, M);
    shedBattens(kit, M);
  } else {
    boatDressing(kit, M, P.WREN.x, P.WREN.z, 0.04, 10, 0xe6dcbf, false); // the Wren, the one boat in the arrival view, keeps her band
  }
  return 1;
}

/** The triangle count of `drawLandmark` at a rung (for the contract and the budget notes). */
export function landmarkTriangles(/** @type {unknown} */ tier = null) {
  /** @type {{ n: number }} */ const out = { n: 0 };
  const fake = /** @type {K.Kit} */ (/** @type {unknown} */ ({ put: (/** @type {string} */ _k, /** @type {unknown} */ _m, /** @type {THREE.BufferGeometry} */ g) => { out.n += g.attributes.position.count / 3; } }));
  drawLandmark(fake, /** @type {Mats} */ ({ paint: /** @type {THREE.Material} */ (/** @type {unknown} */ (null)) }), tier);
  return out.n;
}
