// =============================================================================
// CLOCKBEND beauty pass "nature corners" (round 2: three corners): (1) a tide-line of dead reed stems with stones, and a drift of dry grass rooted at the wall's foot; (2) a MUTE SWAN'S NEST on the pond lawn by the kerb
// (a mound of reed and sticks, three pale eggs, two clumps of reed grass); (3) a MOSSY PLANE STUMP the river rolled onto the foreshore sand beside the ramp, in the arrival view, moss painted into its bark, a bracket pair,
// a garden snail on its sawn top and cockle and mussel shells at its foot. (The driftwood and the fallen limb of round 1 read as pipes and are gone.)
// One merged mesh (own shapes, vertex colour, smooth radial normals: clockbendcornersgeo.js) plus ONE kit grass call (makeGrassClump, scale 1, five clumps: the kit halves them itself on LOW).
// No collider, no light, nothing see-through, no random number and no clock (the walk's seconds only blow the grass, through tickCorners). LOW keeps the corners that fit in half the triangles, LITE none;
// reduced motion holds the kit's still frame. Lazy: clockbendstageb.js calls drawCorners inside the world's own build.
// =============================================================================
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';
import { makeGrassClump } from './natureplantflora.js';
import { rockLevel } from './clockbendrock.js';
import { createSoup, stump, bracket, ball, stalk, mix } from './clockbendcornersgeo.js';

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
  stump(S, { x, y: 0, z, r: 0.5 * NS, h: 0.1, flare: 0.28, n: 12, rings: 2, seed: 51, bark: reedA, moss: 0, top: 0x4a3f2a }); // the heaped mound it sits on
  const M = 14, rows = /** @type {number[][]} */ ([]); // the woven rim: a ring of reed and stalk, lumpy, 5 sides round
  for (let i = 0; i < M; i++) {
    const a = (i / M) * Math.PI * 2, R = NS * (0.5 + 0.06 * (hash01(52, i, 1) - 0.5)), row = /** @type {number[]} */ ([]);
    for (let j = 0; j < 5; j++) {
      const th = (j / 5) * Math.PI * 2, rr = 0.1 * (1 + 0.25 * (hash01(52, i, j + 2) - 0.5)), ox = Math.cos(a) * (R + Math.cos(th) * rr), oz = Math.sin(a) * (R + Math.cos(th) * rr), c = mix(reedA, reedB, hash01(53, i, j));
      row.push(S.v([x + ox, 0.14 + Math.sin(th) * rr + 0.02 * hash01(54, i, 0), z + oz], [Math.cos(a) * Math.cos(th), Math.sin(th), Math.sin(a) * Math.cos(th)], hex(c[0] * (0.85 + 0.2 * hash01(55, i, j)), c[1] * (0.85 + 0.2 * hash01(55, i, j)), c[2] * (0.85 + 0.2 * hash01(55, i, j)))));
    }
    rows.push(row);
  }
  rows.push(rows[0]);
  S.grid(rows, true);
  for (const [dx, dz, yaw] of /** @type {[number, number, number][]} */ ([[-0.02, 0.05, 0.1], [0.2, -0.1, 1.2], [-0.2, -0.08, 2.4]])) // three eggs, big and pale, in the dish
    ball(S, x + dx * 1.4, 0.19, z + dz * 1.4, 0.14, 0.105, 0.105, yaw, 56 + Math.floor(dx * 20), (j, h) => { const c = mix(0xe5dfc8, 0xf3efe0, h); return hex(c[0], c[1], c[2]); }, 8, 0.03);
  for (const [a, L, up] of /** @type {[number, number, number][]} */ ([[0.4, 0.3, 0.05], [2.0, 0.25, 0.03], [3.5, 0.32, 0.04], [5.2, 0.28, 0.05]])) // sticks poking out of the rim
    stalk(S, [x + Math.cos(a) * 0.55, 0.17, z + Math.sin(a) * 0.55], [x + Math.cos(a) * (0.55 + L), 0.1 + up, z + Math.sin(a) * (0.55 + L)], 0.02, hex(0.45, 0.35, 0.2), hex(0.38, 0.3, 0.18));
}

const STUMP = Object.freeze({ x: -5.5, z: 6.4, r: 0.46, h: 0.27 }); // a plane stump the river rolled onto the foreshore sand by the ramp, in the arrival view
function mossyStump(/** @type {Soup} */ S) {
  const { x, z, r, h } = STUMP;
  stump(S, { x, y: 0, z, r, h, flare: 0.42, n: 10, rings: 4, seed: 91, bark: 0x7c6b55, moss: 0.4, top: 0xd0b988, mossHex: [0x6f8f3e, 0x7f9c48, 0x5f7f34] });
  for (const [yy, side, rr] of /** @type {[number, number, number][]} */ ([[0.15, 0.0, 0.12], [0.08, 0.35, 0.09]])) bracket(S, x - r * 0.9, yy + 0.05, z + side * 0.2, Math.PI + side * 0.6, rr * 1.2, 92 + Math.floor(yy * 40), 0xb08a58); // a pair of shelves on the path side
  // the snail: a pale body on the sawn top, a banded shell on its back, two eye-stalks
  const sx = x + 0.04, sz = z - 0.03, ty = h + 0.015;
  ball(S, sx, ty + 0.012, sz, 0.1, 0.02, 0.036, 0.9, 95, (j, hh) => { const c = mix(0xa8997d, 0xc7b99c, hh); return hex(c[0], c[1], c[2]); }, 6, 0.05);
  ball(S, sx - 0.02, ty + 0.075, sz - 0.012, 0.055, 0.055, 0.04, 0.9, 96, (j) => { const c = mix(j % 2 ? 0xb07a3a : 0xe0c58a, 0x6a4a22, 0.1); return hex(c[0], c[1], c[2]); }, 8, 0.04);
  for (const dz of [-0.008, 0.012]) stalk(S, [sx + 0.09, ty + 0.022, sz + dz], [sx + 0.125, ty + 0.085, sz + dz * 2.2], 0.007, hex(0.62, 0.58, 0.48), hex(0.3, 0.27, 0.22));
  const shells = [[0.62, 0.3, 0.5, true], [0.78, 0.12, 2.1, false], [0.5, 0.55, 3.6, true], [-0.62, -0.1, 5.0, false]]; // cockles (cream, ribbed) and mussels (blue-black, long) left on the sand at its foot
  for (const [dx, dz, yaw, cockle] of /** @type {[number, number, number, boolean][]} */ (shells)) {
    const bands = (/** @type {number} */ j, /** @type {number} */ h) => { const c = cockle ? mix(j % 2 ? 0xe6d9bd : 0xcdb88f, 0xf2eadb, h * 0.5) : mix(j % 2 ? 0x2b3350 : 0x3b4466, 0x8a93aa, h * 0.35); return hex(c[0], c[1], c[2]); };
    ball(S, x + dx, 0.012, z + dz, cockle ? 0.065 : 0.085, cockle ? 0.04 : 0.03, cockle ? 0.06 : 0.042, yaw, 40 + Math.floor(dx * 10), bands, 6, 0.06);
  }
}

/** The groups in the order LOW keeps them (a corner a child names first): each with its name and what it draws. */
export const CORNERS = Object.freeze([
  Object.freeze({ id: 'nest', draw: nest }), Object.freeze({ id: 'stump', draw: mossyStump }), Object.freeze({ id: 'wrack', draw: wrack }),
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
