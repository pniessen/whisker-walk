// =============================================================================
// THE SEASIDE BOARDWALK, LAID BOARD BY BOARD (first-view beauty pass).
// The deck was one plane with a repeating plank tile: sixteen endless boards, the
// same tone, running 90 m with no joint in them, and it fills a third of the
// first view. From the arrival end to z = DECK_NEAR_TO it is now laid the way a
// boardwalk is really laid: sixteen 0.25 m boards across (the tile's own board
// lines, so the grain still shows through), each board a length of 2.4 to 3.1 m
// with its butt joint where it ends, the joints staggered from column to column,
// and each board a shade of its own (silvered, weathered, new), the shades
// averaging exactly 1 so the deck is as bright as it was. The far deck stays one
// quad. Pure: no randomness (a hash of the board's place), no Math.random.
// `deckGeometry()` replaces the plane's geometry (one geometry, same uv, same
// area); `deckJointParts(part)` gives the dark butt joints, for the merged
// sandwork mesh (they are lines, so they need no grain).
// =============================================================================
import * as THREE from 'three';

export const DECK = Object.freeze({ minX: 18, maxX: 22, minZ: -45, maxZ: 45, y: 0.03 });
/** The boards are laid out from the +z end down to here; beyond it the deck is one plain quad. */
export const DECK_NEAR_TO = 15;
export const DECK_COLUMNS = 16;
const COL_W = (DECK.maxX - DECK.minX) / DECK_COLUMNS;
export const JOINT_W = 0.03;
const UNDER = 0.015;

/** @param {number} a @param {number} b @param {number} c */
const hash = (a, b, c) => {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/**
 * The boards: [column, zFrom (the +z end), zTo (the -z end), tone, jointed]. Near the arrival end
 * (z 45 to DECK_NEAR_TO) they are 2.4 to 3.1 m long with a joint; beyond, 8 to 14 m long and
 * without one (a joint you cannot see from the cat is not worth its triangles).
 */
export function deckBoards() {
  /** @type {Array<[number, number, number, number, boolean]>} */
  const out = [];
  for (let c = 0; c < DECK_COLUMNS; c++) {
    let z = /** @type {number} */ (DECK.maxZ);
    let k = 0;
    const seam = DECK_NEAR_TO + 3.5 * hash(c, 99, 5); // each column turns to long boards at its own place, so no straight line crosses the deck
    // the first board of each column is cut short by a different amount: that is what staggers the joints
    let len = 0.5 + 2.5 * hash(c, 0, 1);
    while (z > DECK.minZ) {
      const near = z > seam;
      let to = z - len;
      if (near && to < seam + 0.4) to = seam; // no sliver of a board at the seam
      if (!near && to < DECK.minZ + 1) to = DECK.minZ;
      // 0.9..1.1, mean 1: new pale boards, weathered grey-brown ones, a few dark damp ones
      out.push([c, z, to, 0.9 + 0.2 * hash(c, k, 7), near && to > seam]);
      z = to;
      k++;
      len = (z > seam ? 2.4 + 0.7 * hash(c, k, 3) : 8 + 6 * hash(c, k, 3));
    }
  }
  return out;
}

/** The walk mesh's centre x: seaside.js puts the plane at (DECK_CX, DECK.y, 0) with rotation.x = -PI/2. */
export const DECK_CX = (DECK.minX + DECK.maxX) / 2;

/**
 * Pushes one quad in the PLANE's own local frame (the 4 x 90 PlaneGeometry that seaside.js rotates
 * -PI/2 about x and places at DECK_CX, DECK.y, 0): local x = world x - DECK_CX, local y = -world z,
 * local z = world y - DECK.y. That rotation is a proper one, so the winding below still faces up.
 * @param {number[]} pos @param {number[]} uv @param {number[]} col @param {number} x0 @param {number} x1 @param {number} z0 @param {number} z1 @param {number} tone @param {number} [y]
 */
function quad(pos, uv, col, x0, x1, z0, z1, tone, y = DECK.y) {
  const U = (/** @type {number} */ x) => (x - DECK.minX) / (DECK.maxX - DECK.minX);
  const V = (/** @type {number} */ z) => (DECK.maxZ - z) / (DECK.maxZ - DECK.minZ);
  // z0 is the +z (near) edge, z1 the -z edge; wound so the face looks up (+y)
  const A = [x0, z0]; const B = [x0, z1]; const C = [x1, z1]; const D = [x1, z0];
  for (const [p, q, r] of [[A, C, B], [A, D, C]]) {
    for (const v of [p, q, r]) { pos.push(v[0] - DECK_CX, -v[1], y - DECK.y); uv.push(U(v[0]), V(v[1])); col.push(tone, tone, tone); }
  }
}

/**
 * The deck's geometry: one quad per board, in the plane's own local frame. It starts from
 * new PlaneGeometry(4, 90), so grass.js flatFootprints and pawprints.js groundStrips still see
 * a flat 4 x 90 strip (they read geometry.type and .parameters), and the world places are unchanged.
 */
export function deckGeometry() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const uv = [];
  /** @type {number[]} */ const col = [];
  for (const [c, z0, z1, tone] of deckBoards()) quad(pos, uv, col, DECK.minX + c * COL_W, DECK.minX + (c + 1) * COL_W, z0, z1, tone);
  quad(pos, uv, col, DECK.minX, DECK.maxX, DECK.maxZ, DECK.minZ, 1, DECK.y - UNDER); // one plain deck-coloured quad under the boards: no pale pinhole shows through a seam
  const g = new THREE.PlaneGeometry(DECK.maxX - DECK.minX, DECK.maxZ - DECK.minZ);
  g.setIndex(null);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const n = new Float32Array(pos.length);
  for (let i = 2; i < n.length; i += 3) n[i] = 1; // local +z is world up
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  return g;
}

/**
 * The butt joints: a dark seam across the board where each board ends (not at
 * the ends of the deck). Flat quads a hair above the deck.
 * @param {(geo: THREE.BufferGeometry, hex: number) => THREE.BufferGeometry} part
 */
export function deckJointParts(part) {
  /** @type {THREE.BufferGeometry[]} */
  const out = [];
  for (const [c, , z1, , jointed] of deckBoards()) {
    if (!jointed) continue;
    const g = new THREE.PlaneGeometry(COL_W - 0.012, JOINT_W).rotateX(-Math.PI / 2).translate(DECK.minX + (c + 0.5) * COL_W, DECK.y + 0.004, z1);
    out.push(part(g, 0x8f7850)); // a little lighter than the old 0x77603a: the dark joints read as holes at the cat's height
  }
  return out;
}
