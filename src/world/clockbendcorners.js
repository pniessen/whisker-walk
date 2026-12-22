// =============================================================================
// CLOCKBEND beauty pass "nature corners": five small natural scenes a cat can walk up to, each one composed group (a big thing, a few middle things, a few tiny finds), in what truly occurs on a
// tidal river town's banks and in a plane-tree park: (1) DRIFTWOOD on the foreshore's sand, silver and split, with a root stub, cockle and mussel shells and river stones round its end; (2) a tide-line
// of dead reed stems with stones, and a drift of dry grass rooted at the wall's foot; (3) a MUTE SWAN'S NEST on the pond lawn by the kerb (a mound of reed and sticks, three pale eggs, two clumps of
// reed grass); (4) a FALLEN PLANE LIMB on the pond lawn with moss painted into its upper bark, bracket fungi on the path side, honey mushrooms and spiky plane seed-balls (the swans' lawn has plane
// trees and a path to look at it from); (5) a MOSSY PLANE STUMP on the keep lawn with a garden snail on its sawn top, a bracket pair, honey fungus and seed-balls.
// One merged mesh (own shapes, vertex colour, smooth radial normals: clockbendcornersgeo.js) plus ONE kit grass call (makeGrassClump, scale 1, five clumps: the kit halves them itself on LOW).
// No collider, no light, nothing see-through, no random number and no clock (the walk's seconds only blow the grass, through tickCorners). LOW keeps the corners that fit in half the triangles, LITE none;
// reduced motion holds the kit's still frame. Lazy: clockbendstageb.js calls drawCorners inside the world's own build.
// =============================================================================
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { makeGrassClump } from './natureplant.js';
import { rockLevel } from './clockbendrock.js';
import { createSoup, log, logAt, stump, bracket, ball, stalk, mushroom, mix } from './clockbendcornersgeo.js';

/** @typedef {import('./clockbendcornersgeo.js').Soup} Soup */
/** @typedef {import('./natureplantbase.js').PlantResult} Plant */

export const CORNER_GRASS_SEED = 21;
/** The kit grass: where each clump roots (the wall's foot on the sand, and the pond's kerb beside the nest). Scale 1, never enlarged. */
export const GRASS_SPOTS = Object.freeze([
  Object.freeze({ x: -13.0, z: 7.42 }), Object.freeze({ x: -12.62, z: 7.5 }), Object.freeze({ x: -12.3, z: 7.4 }), // the drift at the foot of the river wall (sand: straw-olive)
  Object.freeze({ x: -29.75, z: -19.35 }), Object.freeze({ x: -29.45, z: -19.4 }), // reed grass at the kerb beside the nest
]);
const SAND_GRASS = 0x95985a; // straw-olive: the colour of the sand and the dry grass at the wall's foot, not a lawn green

const hex = (/** @type {number} */ r, /** @type {number} */ g, /** @type {number} */ b) => /** @type {[number, number, number]} */ ([r, g, b]);
const stoneColour = (/** @type {number} */ base, /** @type {number} */ seed) => (/** @type {number} */ j, /** @type {number} */ h) => { const c = mix(base, 0xcfc9bb, 0.18 * h + 0.12 * hash01(seed, j, 1)); return hex(c[0], c[1], c[2]); };

// ---- the five groups, each a function of the soup; `name` is what a child would call it --------------------------------------------------
const DRIFTWOOD = Object.freeze({ x: -10.6, y: 0.22, z: 6.95, yaw: 0.05, len: 3.1, r0: 0.25, r1: 0.12, n: 9, rings: 5, rise: 0.03, sag: 0.02, wob: 0.16, seed: 31, bark: 0xc2bcac, bark2: 0xa59e8c, moss: 0, heart: 0xd8c9a6 });
function driftwood(/** @type {Soup} */ S) {
  log(S, DRIFTWOOD);
  const root = { x: -10.6, y: 0.25, z: 6.95, yaw: 0.95, len: 0.8, r0: 0.1, r1: 0.03, n: 7, rings: 3, rise: 0.3, wob: 0.2, seed: 33, bark: 0x9d9482, bark2: 0x7e7664, moss: 0, heart: 0xcdbb97 }; // a root stub that forks off the thick end
  log(S, root);
  log(S, { x: -10.3, y: 0.2, z: 7.15, yaw: -0.6, len: 0.6, r0: 0.06, r1: 0.025, n: 6, rings: 2, rise: 0.2, wob: 0.2, seed: 35, bark: 0xa59c8a, bark2: 0x8a826f, moss: 0, heart: 0xcdbb97 });
  const shells = [[-7.2, 6.45, 0.5, true], [-6.95, 6.2, 2.1, false], [-7.5, 6.05, 3.6, true], [-6.7, 6.5, 5.0, false]];
  for (const [x, z, yaw, cockle] of /** @type {[number, number, number, boolean][]} */ (shells)) { // cockles (cream, ribbed in bands) and mussels (blue-black, long)
    const bands = (/** @type {number} */ j, /** @type {number} */ h) => (cockle ? (() => { const c = mix(j % 2 ? 0xe6d9bd : 0xcdb88f, 0xf2eadb, h * 0.5); return hex(c[0], c[1], c[2]); })() : (() => { const c = mix(j % 2 ? 0x2b3350 : 0x3b4466, 0x8a93aa, h * 0.35); return hex(c[0], c[1], c[2]); })());
    ball(S, x, 0.012, z, cockle ? 0.065 : 0.085, cockle ? 0.04 : 0.03, cockle ? 0.06 : 0.042, yaw, 40 + Math.floor(x * 10), bands, 6, 0.06);
  }
  for (const [x, z, s, k] of /** @type {[number, number, number, number][]} */ ([[-7.0, 6.9, 0.1, 0x77746d], [-8.4, 6.0, 0.07, 0x8a8f8e]])) ball(S, x, s * 0.45, z, s, s * 0.55, s * 0.85, x * 3, Math.floor(-x * 17), stoneColour(k, 7), 6, 0.1);
}

const WRACK = Object.freeze([[-12.9, 6.85, 0.2], [-12.6, 6.55, 0.55], [-13.1, 6.4, -0.25], [-12.2, 6.8, 2.9], [-12.7, 6.2, 0.1], [-11.9, 6.45, -0.5]]);
function wrack(/** @type {Soup} */ S) {
  WRACK.forEach(([x, z, a], i) => { // dead reed stems stranded in a criss-cross heap, thin and long, one end lifted on its neighbour
    const L = 0.75 + 0.35 * hash01(i, 3, 77), lift = i % 2 ? 0.09 : 0.04;
    const c0 = mix(0xa38d55, 0xb9a46a, hash01(i, 4, 78)), c1 = mix(0x7d6a3a, 0xa38d55, hash01(i, 5, 78));
    stalk(S, [x, 0.015 + lift, z], [x + Math.cos(a) * L, 0.012, z - Math.sin(a) * L], 0.011, hex(c0[0], c0[1], c0[2]), hex(c1[0], c1[1], c1[2]));
  });
  for (const [x, z, s, k] of /** @type {[number, number, number, number][]} */ ([[-11.6, 6.9, 0.12, 0x7b7872], [-12.0, 6.15, 0.08, 0x9a9486], [-13.5, 6.7, 0.09, 0x6f6c66]])) ball(S, x, s * 0.45, z, s, s * 0.55, s * 0.9, x, Math.floor(-x * 13), stoneColour(k, 9), 6, 0.1);
}

const NEST = Object.freeze({ x: -31.0, z: -18.1 }), NS = 1.25; // NS: the nest's scale (a swan's nest is a heap well over a metre wide)
function nest(/** @type {Soup} */ S) {
  const { x, z } = NEST, reedA = 0x9d8a52, reedB = 0xb8a56e;
  stump(S, { x, y: 0, z, r: 0.5 * NS, h: 0.2, flare: 0.28, n: 12, rings: 2, seed: 51, bark: reedA, moss: 0, top: 0x4a3f2a }); // the heaped mound it sits on
  const M = 14, rows = /** @type {number[][]} */ ([]); // the woven rim: a ring of reed and stalk, lumpy, 5 sides round
  for (let i = 0; i < M; i++) {
    const a = (i / M) * Math.PI * 2, R = NS * (0.5 + 0.06 * (hash01(52, i, 1) - 0.5)), row = /** @type {number[]} */ ([]);
    for (let j = 0; j < 5; j++) {
      const th = (j / 5) * Math.PI * 2, rr = 0.12 * (1 + 0.25 * (hash01(52, i, j + 2) - 0.5)), ox = Math.cos(a) * (R + Math.cos(th) * rr), oz = Math.sin(a) * (R + Math.cos(th) * rr), c = mix(reedA, reedB, hash01(53, i, j));
      row.push(S.v([x + ox, 0.25 + Math.sin(th) * rr + 0.02 * hash01(54, i, 0), z + oz], [Math.cos(a) * Math.cos(th), Math.sin(th), Math.sin(a) * Math.cos(th)], hex(c[0] * (0.85 + 0.2 * hash01(55, i, j)), c[1] * (0.85 + 0.2 * hash01(55, i, j)), c[2] * (0.85 + 0.2 * hash01(55, i, j)))));
    }
    rows.push(row);
  }
  rows.push(rows[0]);
  S.grid(rows, true);
  for (const [dx, dz, yaw] of /** @type {[number, number, number][]} */ ([[-0.02, 0.05, 0.1], [0.2, -0.1, 1.2], [-0.2, -0.08, 2.4]])) // three eggs, big and pale, in the dish
    ball(S, x + dx * 1.4, 0.275, z + dz * 1.4, 0.14, 0.105, 0.105, yaw, 56 + Math.floor(dx * 20), (j, h) => { const c = mix(0xe5dfc8, 0xf3efe0, h); return hex(c[0], c[1], c[2]); }, 6, 0.03);
  for (const [a, L, up] of /** @type {[number, number, number][]} */ ([[0.4, 0.3, 0.05], [2.0, 0.25, 0.03], [3.5, 0.32, 0.04], [5.2, 0.28, 0.05]])) // sticks poking out of the rim
    stalk(S, [x + Math.cos(a) * 0.55, 0.22, z + Math.sin(a) * 0.55], [x + Math.cos(a) * (0.55 + L), 0.15 + up, z + Math.sin(a) * (0.55 + L)], 0.02, hex(0.45, 0.35, 0.2), hex(0.38, 0.3, 0.18));
}

const LIMB = Object.freeze({ x: -20.0, y: 0.27, z: -21.0, yaw: 0.52, len: 3.1, r0: 0.28, r1: 0.15, n: 9, rings: 6, rise: 0.04, sag: 0.03, wob: 0.18, seed: 61, bark: 0x5b4e40, bark2: 0x7a6e58, moss: 0.5, heart: 0xb99f70 });
const SEEDBALL = (/** @type {number} */ j, /** @type {number} */ h) => { const c = mix(0x5b4332, 0x8a6a48, h * 0.6 + (j % 3) * 0.1); return hex(c[0], c[1], c[2]); };
function fallenLimb(/** @type {Soup} */ S) {
  log(S, LIMB);
  log(S, { x: -18.8, y: 0.28, z: -21.9, yaw: 0.52 + 1.0, len: 0.8, r0: 0.07, r1: 0.03, n: 6, rings: 2, rise: 0.12, wob: 0.2, seed: 63, bark: 0x5b4e40, bark2: 0x7a6e58, moss: 0.3, heart: 0xb99f70 }); // a snapped side branch
  for (const [t, up, r, side] of /** @type {[number, number, number, number][]} */ ([[0.2, 0.0, 0.15, 0], [0.24, 0.1, 0.11, 0.2], [0.44, 0.02, 0.17, 0.15], [0.5, 0.12, 0.12, -0.1], [0.68, 0.0, 0.13, 0.1]])) { // shelves up the path side (west, a little south), small ones above big ones
    const p = logAt(LIMB, t), nx = Math.sin(LIMB.yaw), nz = Math.cos(LIMB.yaw), yawB = Math.atan2(-nz, nx) + side; // out of the log's south face, the side the lawn path and the camera look at
    bracket(S, p.x + nx * p.r * 0.85, p.y + p.r * (0.1 + up * 3), p.z + nz * p.r * 0.85, yawB, r, 70 + Math.floor(t * 50));
  }
  for (const [dx, dz, h, r] of /** @type {[number, number, number, number][]} */ ([[0.2, 0.05, 0.07, 0.03], [0.3, -0.04, 0.05, 0.022]])) mushroom(S, -16.9 + dx, 0.0, -22.9 + dz, h, r, 80, 0xc79a4a, 0xe3d6b0, 0.1); // honey fungus at the thin end
  for (const [x, z] of /** @type {[number, number][]} */ ([[-19.4, -19.9], [-18.8, -20.2]])) ball(S, x, 0.038, z, 0.04, 0.038, 0.04, x, Math.floor(-x * 11), SEEDBALL, 6, 0.1); // plane seed-balls
}

const STUMP = Object.freeze({ x: 6.4, z: -18.2, r: 0.46, h: 0.58 });
function mossyStump(/** @type {Soup} */ S) {
  const { x, z, r, h } = STUMP;
  stump(S, { x, y: 0, z, r, h, flare: 0.42, n: 10, rings: 4, seed: 91, bark: 0x7c6b55, moss: 0.4, top: 0xd0b988, mossHex: [0x6f8f3e, 0x7f9c48, 0x5f7f34] });
  for (const [yy, side, rr] of /** @type {[number, number, number][]} */ ([[0.26, 0.0, 0.12], [0.15, 0.35, 0.09]])) bracket(S, x - r * 0.9, yy + 0.05, z + side * 0.2, Math.PI + side * 0.6, rr * 1.2, 92 + Math.floor(yy * 40), 0xb08a58); // a pair of shelves on the path side
  // the snail: a pale body on the sawn top, a banded shell on its back, two eye-stalks
  const sx = x + 0.04, sz = z - 0.03, ty = h + 0.015;
  ball(S, sx, ty + 0.012, sz, 0.1, 0.02, 0.036, 0.9, 95, (j, hh) => { const c = mix(0xa8997d, 0xc7b99c, hh); return hex(c[0], c[1], c[2]); }, 6, 0.05);
  ball(S, sx - 0.02, ty + 0.075, sz - 0.012, 0.055, 0.055, 0.04, 0.9, 96, (j) => { const c = mix(j % 2 ? 0xb07a3a : 0xe0c58a, 0x6a4a22, 0.1); return hex(c[0], c[1], c[2]); }, 8, 0.04);
  for (const dz of [-0.008, 0.012]) stalk(S, [sx + 0.09, ty + 0.022, sz + dz], [sx + 0.125, ty + 0.085, sz + dz * 2.2], 0.007, hex(0.62, 0.58, 0.48), hex(0.3, 0.27, 0.22));
  for (const [dx, dz, hh, rr] of /** @type {[number, number, number, number][]} */ ([[0.12, 0.44, 0.09, 0.04], [0.22, 0.47, 0.065, 0.03]])) mushroom(S, x - 0.05 + dx - 0.15, 0.0, z + dz, hh, rr, 97, 0xc79a4a, 0xe3d6b0, -0.1); // honey fungus at the foot
  for (const [dx, dz] of /** @type {[number, number][]} */ ([[-0.6, -0.1], [-0.7, 0.2]])) ball(S, x + dx, 0.038, z + dz, 0.04, 0.038, 0.04, dx, Math.floor(-dx * 19), SEEDBALL, 6, 0.1);
}

/** The groups in the order LOW keeps them (a corner a child names first): each with its name and what it draws. */
export const CORNERS = Object.freeze([
  Object.freeze({ id: 'driftwood', draw: driftwood }), Object.freeze({ id: 'limb', draw: fallenLimb }), Object.freeze({ id: 'nest', draw: nest }), Object.freeze({ id: 'stump', draw: mossyStump }), Object.freeze({ id: 'wrack', draw: wrack }),
]);

/** Triangles of each corner, measured (pure: builds each into its own soup). */
export function cornerTriangles() { return CORNERS.map((c) => { const S = createSoup(); c.draw(S); return { id: c.id, tris: S.tris }; }); }

/** The corners a level draws: all (1), those that fit in half the triangles (0.5), none (0). */
export function cornersFor(/** @type {number} */ level) {
  if (level >= 1) return CORNERS.map((c) => c.id);
  if (level <= 0) return [];
  const tris = cornerTriangles(), half = tris.reduce((n, c) => n + c.tris, 0) / 2, kept = /** @type {string[]} */ ([]);
  let n = 0;
  for (const c of tris) if (n + c.tris <= half) { n += c.tris; kept.push(c.id); }
  return kept;
}

/** @type {{ meshes: THREE.Mesh[], plant: Plant | null, scene: THREE.Scene | null }} */
const live = { meshes: [], plant: null, scene: null };

/** The mesh of the given corners, or null. */
export function buildCorners(/** @type {string[]} */ ids) {
  if (!ids.length) return null;
  const S = createSoup();
  for (const c of CORNERS) if (ids.includes(c.id)) c.draw(S);
  const mesh = new THREE.Mesh(S.geometry(), litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 }));
  mesh.name = 'clockbend-corners'; mesh.castShadow = false; mesh.receiveShadow = true;
  return mesh;
}

/** Adds the pass to `scene` for the quality the world was built at (the mesh, and the one kit grass call). */
export function drawCorners(/** @type {THREE.Scene} */ scene, /** @type {unknown} */ quality, reducedMotion = false) {
  for (const m of live.meshes.splice(0)) { m.removeFromParent(); m.geometry.dispose(); }
  if (live.plant) { live.plant.object.removeFromParent(); live.plant.dispose(); live.plant = null; }
  const level = rockLevel(quality);
  if (level <= 0) return;
  const mesh = buildCorners(cornersFor(level));
  if (mesh) { scene.add(mesh); live.meshes.push(mesh); }
  const tier = level >= 1 ? 'high' : 'low';
  const grass = makeGrassClump({ placements: GRASS_SPOTS.map((p) => ({ x: p.x, z: p.z })), blade: SAND_GRASS, dry: 0.7, seed: CORNER_GRASS_SEED, tier, reducedMotion });
  scene.add(grass.object); live.plant = grass;
}

/** The walk's clock and the cat's spot, once a frame (clockbendlife.js calls it): only the grass moves. */
export function tickCorners(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { live.plant?.update(t, cat); }

/** Triangles the live pass draws now (a test and the picture sheet read it). */
export function cornersDrawn() {
  const own = live.meshes.reduce((n, m) => n + (m.geometry.index ? m.geometry.index.count / 3 : 0), 0);
  const grass = live.plant ? /** @type {THREE.InstancedMesh} */ (live.plant.object.children[0])?.count * live.plant.stats.trianglesEach : 0;
  return { own, grass: grass || 0, draws: live.meshes.length + (live.plant && grass ? 1 : 0) };
}
