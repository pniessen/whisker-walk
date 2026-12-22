// =============================================================================
// THE REEF: NATURE CORNERS (beauty pass 8). Five small composed scenes close beside the first swim, each ONE big thing a child can name, a few middle things
// and two or three tiny finds, all of what truly lives together on a sunlit coral-sand reef flat (the design's "warm blue-green water over dunes of sand with
// coral gardens"):
//   * THE BRAIN CORAL: a green dome with its maze of grooves painted in, crowned with Christmas-tree worms, rubble round its foot and a sea urchin.
//   * THE GIANT CLAM: a ribbed shell open a hand's width, its blue and violet mantle showing, set in rubble with a scallop and a sand dollar by it.
//   * (the drift log, the tube sponges and the conch are added in the next rounds)
// ONE merged, non-casting mesh 'reef:corners' (one draw call, no light, no collider, no clock: nothing moves, so reduced motion is the same still picture).
// The lower rungs draw the same corners at about two thirds of the segments and half the small finds (about half the triangles); the lite and bare rungs draw none.
// Seeded and fixed: the same plan every build. Lives in the lazy story stage (reefstagestory.js), made once in build().
// =============================================================================

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paint, shadePaint } from './reefparts.js';
import { reefY } from './reefplan.js';
import { hash01 } from './reefhash.js';
import { driftLog, oyster, logRadius, LOG_LEN, spongeRock, spongeTube } from './reefcornerparts2.js';
import { brainCoral, brainTop, treeWorm, clamValve, clamMantle } from './reefcornerparts.js';

const SALT = 0x72636f72;
export const CORNER_TRIS_MAX = 2500; // the brief's cap on this pass's triangles (the test reads it)
/** The corners: where each stands on the seabed (x, z), which way it faces (yaw), and how far its pieces reach (r, metres). Clear of every collider, find and story spot. */
export const CORNERS = Object.freeze([
  Object.freeze({ id: 'brain', x: 1.55, z: 33.4, yaw: 0.7, s: 1.5, r: 1.25 }),
  Object.freeze({ id: 'clam', x: -1.8, z: 33.8, yaw: -1.0, s: 1.3, r: 0.95 }),
  Object.freeze({ id: 'log', x: -9.2, z: 24.6, yaw: 0.9, s: 1.35, r: 1.6 }),
  Object.freeze({ id: 'sponge', x: 7.4, z: 21.0, yaw: 0.4, s: 1.2, r: 1.1 }),
]);

/** @param {THREE.BufferGeometry} g @param {number} x @param {number} z @param {number} yaw @param {number} [dy] one piece, turned about the vertical and set on the seabed (every vertex follows the ground under it). */
function drop(g, x, z, yaw, dy = 0) {
  if (yaw) g.rotateY(yaw);
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const wx = x + P.getX(i); const wz = z + P.getZ(i); P.setXYZ(i, wx, P.getY(i) + reefY(wx, wz) + dy, wz); }
  return g;
}
const stone = (/** @type {number} */ r, /** @type {number} */ hex, /** @type {number} */ i, /** @type {number} */ flat = 0.55) => paint(new THREE.OctahedronGeometry(r, 0).scale(1 + 0.3 * hash01(i, SALT + 3), flat, 1 + 0.3 * hash01(i, SALT + 4)).rotateY(hash01(i, SALT + 5) * 6.28), hex);
const urchin = (/** @type {number} */ hex, /** @type {number} */ spine) => [
  paint(new THREE.IcosahedronGeometry(0.075, 0).scale(1, 0.85, 1).translate(0, 0.045, 0), hex),
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => paint(new THREE.ConeGeometry(0.011, 0.13, 3, 1, true).rotateZ(-0.35 - 0.35 * (i % 3)).rotateY(i * 0.8).translate(0, 0.07, 0), spine)),
];

/** The brain coral's pieces, in the corner's own frame (origin at its middle on the sand). `hero` is the big body; `fine` the small things. */
function brainParts(/** @type {number} */ lod) {
  const hero = [brainCoral(lod)];
  const fine = /** @type {THREE.BufferGeometry[]} */ ([]);
  const tones = [[0x2f6ad8, 0xe8f0ff], [0xf08a2a, 0xffe0a0], [0xe0407a, 0xffd0e0], [0xf2d040, 0xfff6c0], [0x8a4ad0, 0xe8d0ff], [0xff6a50, 0xffe8d8], [0x30b8d8, 0xe0ffff]];
  const n = lod < 1 ? 4 : 7;
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + 0.5; const rr = 0.1 + 0.26 * hash01(i, SALT + 1);
    const x = Math.cos(a) * rr * 1.1; const z = Math.sin(a) * rr * 0.9; const s = 0.8 + 0.5 * hash01(i, SALT + 2);
    const lean = 0.25 * rr;
    for (const p of treeWorm(tones[i % tones.length][0], tones[i % tones.length][1], s)) fine.push(p.rotateZ(-Math.sin(a) * lean).rotateX(Math.cos(a) * lean).translate(x, brainTop(x, z) - 0.03, z));
  }
  for (let i = 0; i < (lod < 1 ? 5 : 9); i++) { // rubble round the foot, each stone sunk into the sand and leaning on the coral
    const a = i * 0.7 + 0.3 + 0.2 * hash01(i, SALT + 6); const rr = 0.56 + 0.2 * hash01(i, SALT + 7);
    hero.push(stone(0.07 + 0.08 * hash01(i, SALT + 8), [0xb6c7c2, 0x93a1ad, 0xd9c9a8][i % 3], i).translate(Math.cos(a) * rr * 1.05, 0.0, Math.sin(a) * rr * 0.9));
  }
  if (lod >= 1) fine.push(...urchin(0x6a2a70, 0xe8c0e0).map((g) => g.translate(0.55, 0, -0.62)));
  return { hero, fine };
}

/** The clam's pieces: the bowl, the mantle in it, the opened lid, rubble, and a scallop and a sand dollar lying by it. */
function clamParts(/** @type {number} */ lod) {
  const hero = [];
  const fine = /** @type {THREE.BufferGeometry[]} */ ([]);
  const rim = 0.17;
  hero.push(clamValve(lod, false).translate(0, rim, 0), clamMantle(lod).translate(0, rim - 0.02, 0));
  hero.push(clamValve(lod, true).translate(0.42, 0, 0).rotateZ(0.34).translate(-0.42, rim + 0.01, 0)); // the lid, hinged at the back
  for (let i = 0; i < (lod < 1 ? 6 : 10); i++) { // the rubble the clam sits in
    const a = i * 0.63 + 0.2 + 0.2 * hash01(i, SALT + 9); const rr = 0.4 + 0.14 * hash01(i, SALT + 10);
    hero.push(stone(0.08 + 0.09 * hash01(i, SALT + 11), [0xb6c7c2, 0xa89a82, 0x93a1ad, 0xd9c9a8][i % 4], i + 20).translate(Math.cos(a) * rr * 1.1, 0.01, Math.sin(a) * rr * 0.85));
  }
  fine.push(paint(new THREE.CircleGeometry(0.1, 9).rotateX(-Math.PI / 2).translate(0.2, 0.012, 0.78), 0xe9dcc0));
  fine.push(paint(new THREE.CircleGeometry(0.055, 5).rotateX(-Math.PI / 2).translate(0.2, 0.02, 0.78), 0xc4b392));
  fine.push(paint(new THREE.ConeGeometry(0.06, 0.16, 5, 1, true).rotateZ(Math.PI / 2 - 0.2).translate(-0.55, 0.05, 0.7), 0xe8c4b8));
  return { hero, fine };
}


/** A starfish lying flat (ten triangles from its middle). */
const star = (/** @type {number} */ r, /** @type {number} */ hex) => {
  const pos = /** @type {number[]} */ ([]); const c = new THREE.Color(hex); const pale = new THREE.Color(hex).offsetHSL(0, -0.1, 0.14); const col = /** @type {number[]} */ ([]);
  const ring = (/** @type {number} */ i) => { const a = (i * Math.PI) / 5; const rr = i % 2 ? r * 0.38 : r; return [Math.cos(a) * rr, i % 2 ? 0.026 : 0.012, Math.sin(a) * rr]; };
  for (let i = 0; i < 10; i++) { pos.push(0, 0.05, 0, ...ring(i + 1), ...ring(i)); col.push(pale.r, pale.g, pale.b, c.r, c.g, c.b, c.r, c.g, c.b); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.computeVertexNormals();
  return g;
};

/** The drift log: the log, oyster shelves on the swimmer's side (+z), tube sponges at its far end, a starfish and a shell on the sand. */
function logParts(/** @type {number} */ lod) {
  const hero = [driftLog(lod).translate(0, 0.1, 0)];
  const fine = /** @type {THREE.BufferGeometry[]} */ ([]);
  const n = lod < 1 ? 4 : 7;
  for (let i = 0; i < n; i++) {
    const u = 0.18 + 0.62 * ((i * 0.37 + 0.1) % 1); const phi = -0.15 + 0.75 * hash01(i, SALT + 12); const R = logRadius(u, phi);
    const px = (u - 0.5) * LOG_LEN; const py = 0.1 + 0.06 * Math.sin(u * 3.1) + Math.sin(phi) * R; const pz = Math.cos(phi) * R - 0.015;
    fine.push(oyster(0.1 + 0.07 * hash01(i, SALT + 13), [0xe8dcc8, 0xd8c4d0, 0xcfd8d0][i % 3], [0xa89a86, 0x9a8a9a][i % 2]).rotateX(0.55).translate(px, py - 0.02, pz));
  }
  const tones = [[0x9a6ac8, 0xe0c8f0], [0xe8708a, 0xffd0dc], [0xf08a4b, 0xffe0b8]];
  for (let i = 0; i < 3; i++) for (const g of spongeTube(0.28 + 0.14 * ((i * 2) % 3), 0.045, tones[i][0], tones[i][1])) hero.push(g.rotateZ(-0.12 + 0.1 * i).translate(1.2 + 0.13 * i, 0.0, 0.1 - 0.12 * i + 0.06 * (i % 2)));
  fine.push(star(0.12, 0xe8703c).translate(-0.3, 0.0, 0.55), paint(new THREE.ConeGeometry(0.06, 0.16, 5, 1, true).rotateZ(Math.PI / 2 - 0.2).translate(0.3, 0.05, 0.62), 0xe8c4b8));
  return { hero, fine };
}

/** The sponge rock: a boulder, tube sponges leaning out of it, an urchin and pebbles at its foot. */
function spongeParts(/** @type {number} */ lod) {
  const hero = [spongeRock(lod)];
  const fine = /** @type {THREE.BufferGeometry[]} */ ([]);
  const tones = [[0x9a6ac8, 0xe0c8f0], [0xf08a4b, 0xffe0b8], [0xe8708a, 0xffd0dc], [0x9a6ac8, 0xe0c8f0], [0xf08a4b, 0xffe0b8], [0xe8708a, 0xffd0dc]];
  const m = lod < 1 ? 4 : 6;
  for (let i = 0; i < m; i++) {
    const a = i * 1.05 + 0.4; const rr = 0.12 + 0.22 * hash01(i, SALT + 14); const x = Math.cos(a) * rr; const z = Math.sin(a) * rr * 0.8;
    const top = 0.42 * Math.sqrt(Math.max(0.05, 1 - (x / 0.72) ** 2 - (z / 0.58) ** 2)) - 0.08;
    const lean = 0.3 + 0.25 * hash01(i, SALT + 15);
    for (const g of spongeTube(0.34 + 0.3 * hash01(i, SALT + 16), 0.055, tones[i][0], tones[i][1])) hero.push(g.rotateZ(-Math.cos(a) * lean).rotateX(Math.sin(a) * lean).translate(x, top, z));
  }
  for (let i = 0; i < (lod < 1 ? 4 : 7); i++) { const a = i * 0.9 + 0.5; hero.push(stone(0.06 + 0.06 * hash01(i, SALT + 17), [0xb6c7c2, 0xd9c9a8, 0x93a1ad][i % 3], i + 40).translate(Math.cos(a) * 0.82, 0.0, Math.sin(a) * 0.68)); }
  if (lod >= 1) fine.push(...urchin(0x23305a, 0x8fb8e0).map((g) => g.translate(-0.3, 0, 0.78)), star(0.11, 0xe8a04b).translate(0.5, 0, 0.7));
  return { hero, fine };
}

const BUILDERS = /** @type {Record<string, (lod: number) => { hero: THREE.BufferGeometry[], fine: THREE.BufferGeometry[] }>} */ ({ brain: brainParts, clam: clamParts, log: logParts, sponge: spongeParts });

/** All the corners as world-space geometry in two lists: the big bodies first, then the small finds. `lod` 1 is the full look, below 1 the lower rungs'. */
export function cornerGeometries(lod = 1) {
  const hero = /** @type {THREE.BufferGeometry[]} */ ([]);
  const fine = /** @type {THREE.BufferGeometry[]} */ ([]);
  for (const c of CORNERS) {
    const parts = BUILDERS[c.id](lod);
    for (const g of parts.hero) hero.push(shadePaint(drop(g.scale(c.s, c.s, c.s), c.x, c.z, c.yaw)));
    for (const g of parts.fine) fine.push(shadePaint(drop(g.scale(c.s, c.s, c.s), c.x, c.z, c.yaw)));
  }
  return { hero, fine };
}

/** @param {{ name?: string, shadows?: boolean, bare?: boolean } | null | undefined} tier @returns {'high' | 'low' | 'lite'} */
export function cornerRung(tier) {
  if (!tier) return 'high';
  if (tier.shadows === false || tier.bare) return 'lite';
  return tier.name === 'low' ? 'low' : 'high';
}

/** The one mesh (or null on the lite and bare rungs). @param {{ paint: THREE.Material }} M @param {{ name?: string, shadows?: boolean, bare?: boolean } | null | undefined} tier */
export function drawCorners(M, tier) {
  const rung = cornerRung(tier);
  if (rung === 'lite') return null;
  const { hero, fine } = cornerGeometries(rung === 'low' ? 0.6 : 1);
  const all = rung === 'low' ? [...hero, ...fine.filter((_, i) => i % 2 === 0)] : [...hero, ...fine];
  const mesh = new THREE.Mesh(mergeGeometries(all), M.paint);
  mesh.name = 'reef:corners';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true, rung });
  return mesh;
}
