import * as THREE from 'three';
import { colorParts } from './dressing.js';
import { mulberry32, seedFromCode } from '../rng.js';
import { PIER_DECK, SEASIDE_POSTS, BOARDWALK } from './seasideplan.js';

// Seaside landmark-and-walls beauty pass: the PIER (the one thing this beach is known for) and the boardwalk it leaves.
// Both were a bare textured sheet with no thickness, standing on nothing. Here the pier is built up under its own top:
//   * a rim of weathered boards (two courses, uneven lengths, a thin gap between) hangs from the deck's edge down to just over
//     the water, so the deck has a body; the top of every new piece stays UNDER the old deck (y 0.25), nothing is raised;
//   * round piles stand in the water against the rim, one pair every ~3 m (uneven), dark and wet at the waterline, silvered above;
//   * butt joints cross the boards of the pier and of the boardwalk's near stretch (4 mm over the plane, 3 cm wide, staggered).
// Geometry only, one seeded stream (nothing from Math.random), no collider, no clock: it holds the same still frame under
// reduced motion. seasidedecor.js merges it into the existing seasideSandwork mesh, so the area gains no mesh and no draw.

export const PIER_PARTS_MAX = 1300; // the triangle ceiling this file keeps (contract test)

const TONE = { rimA: 0x8a6e4c, rimB: 0x7c6244, rimC: 0x94785a, pile: 0x6a5238, pileWet: 0x2f261b, pileBar: 0x9a948a, seam: 0x6a5233, seamWalk: 0x7a603c };
const WATER_Y = 0, TOP = 0.245;

/** @param {number} a @param {number} b @param {() => number} r */
const between = (a, b, r) => a + (b - a) * r();

export function seasidePierParts() {
  /** @type {THREE.BufferGeometry[]} */
  const parts = [];
  const rnd = mulberry32(seedFromCode('seaside-pier'));
  /** @param {THREE.BufferGeometry} g @param {number | ((x: number, y: number, z: number) => number[])} c */
  const add = (g, c) => { parts.push(colorParts(g, c)); };
  const tone = (/** @type {number} */ hex, /** @type {number} */ k) => { const c = new THREE.Color(hex); const rgb = [c.r * k, c.g * k, c.b * k]; return () => rgb; };

  const { minX, maxX, minZ, maxZ } = PIER_DECK;
  // the rim: two courses of board along each long edge, then one across the seaward end
  const rimTone = [TONE.rimA, TONE.rimB, TONE.rimC];
  for (const side of [minZ, maxZ]) {
    const out = side === minZ ? -1 : 1;
    let x = minX + 0.02;
    let n = 0;
    while (x < maxX - 0.3) {
      const len = Math.min(between(1.6, 3.2, rnd), maxX - x);
      for (const [lo, hi] of [[0.02, 0.125], [0.13, TOP]]) {
        const g = new THREE.BoxGeometry(len - 0.025, hi - lo, 0.07);
        g.translate(x + len / 2, (lo + hi) / 2, side + out * 0.035);
        add(g, tone(rimTone[(n + (lo > 0.1 ? 1 : 0)) % 3], between(0.9, 1.08, rnd)));
      }
      x += len; n++;
    }
  }
  for (const [lo, hi] of [[0.02, 0.125], [0.13, TOP]]) {
    const g = new THREE.BoxGeometry(0.07, hi - lo, maxZ - minZ + 0.14);
    g.translate(maxX + 0.035, (lo + hi) / 2, (minZ + maxZ) / 2);
    add(g, tone(rimTone[lo > 0.1 ? 2 : 0], 1));
  }
  // piles: round, standing in the water against the rim; the old gull posts (SEASIDE_POSTS) are left alone
  const pile = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => {
    const top = TOP - 0.01 + (rnd() - 0.5) * 0.02;
    const shaft = new THREE.CylinderGeometry(r * 0.94, r, top - (WATER_Y - 0.5), 6, 1, true);
    shaft.translate(x, (top + WATER_Y - 0.5) / 2, z);
    add(shaft, (_x, y) => (y < WATER_Y + 0.05 ? tone(TONE.pileWet, 1)() : y < WATER_Y + 0.17 && y > WATER_Y + 0.09 ? tone(TONE.pileBar, 0.85)() : y < WATER_Y + 0.4 ? tone(TONE.pile, 0.7)() : tone(TONE.pile, 1)()));
    const cap = new THREE.CircleGeometry(r * 0.94, 6);
    cap.rotateX(-Math.PI / 2).translate(x, top, z);
    add(cap, tone(TONE.pile, 1.1));
  };
  /** @param {number} x @param {number} z */
  const nearPost = (x, z) => SEASIDE_POSTS.some((p) => Math.hypot(p.x - x, p.z - z) < 0.45);
  for (let x = minX + 1.4; x < maxX - 0.4; x += between(2.7, 3.5, rnd)) {
    for (const side of [minZ, maxZ]) {
      const z = side + (side === minZ ? -1 : 1) * (0.07 + 0.1);
      if (!nearPost(x, z)) pile(x, z, between(0.09, 0.115, rnd));
    }
  }
  for (const side of [minZ, maxZ]) pile(maxX + 0.17, side + (side === minZ ? -0.1 : 0.1), 0.115);

  // butt joints: flat 3 cm cross-lines, two boards wide, staggered from row to row
  const seam = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ y, /** @type {number} */ c, across = false) => {
    const g = new THREE.PlaneGeometry(0.03, w);
    g.rotateX(-Math.PI / 2);
    if (across) g.rotateY(Math.PI / 2);
    g.translate(x, y, z);
    add(g, c);
  };
  const lanes = 6, laneW = (maxZ - minZ - 0.1) / lanes;
  for (let l = 0; l < lanes; l++) {
    let x = minX + between(0.5, 2.4, rnd);
    while (x < maxX - 0.4) { seam(x, minZ + 0.05 + laneW * (l + 0.5), laneW, 0.254, TONE.seam); x += between(1.9, 3.1, rnd); }
  }
  const wl = (BOARDWALK.maxX - BOARDWALK.minX - 0.1) / 8;
  for (let l = 0; l < 8; l++) {
    let z = -4 + between(0, 2.6, rnd);
    while (z < BOARDWALK.maxZ - 1) { seam(BOARDWALK.minX + 0.05 + wl * (l + 0.5), z, wl, 0.034, TONE.seamWalk, true); z += between(2.2, 3.0, rnd); }
  }
  for (const g of parts) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  return parts;
}
