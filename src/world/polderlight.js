// =============================================================================
// TULIP POLDER, LIGHT AND COLOUR (a beauty pass). One soft decal mesh, one draw, no light, no shadow map: round, faint, soft-edged patches laid on the grass and the tracks.
//   * Contact shade: a deep green-brown pool where each tree stands, longer to the east and south (the sun is in the north-west, so that is where the real shadow falls), strongest at the trunk and
//     gone at the edge. Only the trees nearest the places she walks are given one (the ones along the entry track, the farm track, the bank path and the willows at the south).
//   * Sun on the tracks: warm, pale patches of dappled light on the sand of the entry and farm tracks, as where the poplars' gaps let the sun through.
//   * Light and cool on the grass: a few wide, very faint patches, warm where the sun lies open and a cooler, deeper green where the land dips, so the lawn is not one flat tone.
// Every patch is a fan of 12 triangles (round, never a stripe along a wall) whose colour alpha falls to nothing at the rim. Seeded (hash01 of the tree or the track), off water and the fields, no
// collider. High draws all of them, LOW about half, LITE none; nothing moves, so reduced motion is the same still picture. Part of the lazy stage (polderstageb.js).
// =============================================================================

import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { poplars, willows, pathGap, inWater, FIELDS, WATERS, TULIPPOLDER_BOUNDS, MILL, BARN } from './tulippolderplan.js';
import { rockDetail } from './polderrock.js';

const SIDES = 12;
/** How many of each, at full quality. */
export const LIGHT_COUNTS = Object.freeze({ shade: 26, sun: 10, wide: 4 });
/** Where she walks: the trees (and the broad patches) nearest these get the work first. */
const ANCHORS = Object.freeze([[50, 44], [50, 26], [50, 8], [30, -15], [10, 30], [-14, 44], [-30, 40]]);
const SUN_DIR = Object.freeze([0.83, 0.55]); // the way a shadow falls (x, z): away from the sun in the north-west

/** @typedef {{ x: number, z: number, rx: number, rz: number, yaw: number, rgb: number, a: number }} Patch */

/** The trees' pools of shade, nearest the walk first (at most `n`). */
export function shadePatches(n = LIGHT_COUNTS.shade) {
  const trees = [...poplars().map((t) => ({ ...t, w: false })), ...willows().map((t) => ({ ...t, w: true }))];
  const near = (/** @type {{ x: number, z: number }} */ t) => Math.min(...ANCHORS.map(([ax, az]) => Math.hypot(t.x - ax, t.z - az)));
  return trees.sort((a, b) => near(a) - near(b)).slice(0, n).map((t) => {
    const r = (t.w ? 1.5 : 1.1) * (0.7 + 0.35 * t.s), j = hash01(t.x, t.z, 91);
    return /** @type {Patch} */ ({ x: t.x + SUN_DIR[0] * r * 0.28, z: t.z + SUN_DIR[1] * r * 0.28, rx: r * (1.15 + 0.1 * j), rz: r * 0.95, yaw: Math.atan2(SUN_DIR[0], SUN_DIR[1]) - Math.PI / 2, rgb: 0x1d3012, a: 0.4 });
  });
}

/** Dapple on the entry track (x 50), under the east poplars' reach: leaf shade (a soft green-brown) and, between, a pale patch of sun, in pairs along it, nearer the east side where the trees stand. */
export function sunPatches(n = LIGHT_COUNTS.sun) {
  /** @type {Patch[]} */
  const out = [];
  for (let i = 0; i < n; i++) {
    const shade = i % 2 === 0, k = i >> 1, j = hash01(i, 7, 93);
    const z = 40 - k * 6.5 - j * 2.5, x = 50.3 + (hash01(i, 8, 93) - 0.4) * 1.0;
    out.push({ x, z, rx: shade ? 0.85 + 0.2 * j : 0.8, rz: shade ? 1.5 + 0.5 * j : 1.5, yaw: 0, rgb: shade ? 0x4a5c2a : 0xfff0b4, a: shade ? 0.2 : 0.5 });
  }
  return out;
}

/** True where a broad patch may lie: inside the bounds, clear of the tracks, the water, the fields, the mill and the barn. */
export function wideOk(/** @type {number} */ x, /** @type {number} */ z, r = 4) {
  const B = TULIPPOLDER_BOUNDS;
  if (x < -44 || x > B.maxX - 3 || z < B.minZ + 4 || z > B.maxZ - 4) return false; // (east of the dyke's foot: x -50 and up)
  if (pathGap(x, z) < r * 0.5 || inWater(x, z)) return false;
  if (WATERS.some((w) => x > w.minX - r && x < w.maxX + r && z > w.minZ - r && z < w.maxZ + r)) return false;
  if (FIELDS.some((f) => x > f.minX - r && x < f.maxX + r && z > f.minZ - r && z < f.maxZ + r)) return false;
  if (Math.hypot(x - MILL.x, z - MILL.z) < MILL.moundR + r) return false;
  if (x > BARN.x - BARN.w / 2 - r && x < BARN.x + BARN.w / 2 + r && z > BARN.z - BARN.d / 2 - r && z < BARN.z + BARN.d / 2 + r) return false;
  return true;
}

/** Broad, faint patches on the open lawn near the walk: warm where the sun lies, a cooler deeper green between (alternating). */
export function widePatches(n = LIGHT_COUNTS.wide) {
  /** @type {Patch[]} */
  const out = [];
  for (let i = 0, tries = 0; out.length < n && tries < 200; tries++) {
    const [ax, az] = ANCHORS[(i + tries) % ANCHORS.length];
    const x = ax + (hash01(tries, 3, 95) - 0.5) * 24, z = az + (hash01(tries, 4, 95) - 0.5) * 24;
    if (!wideOk(x, z, 7)) continue;
    const warm = i % 2 === 0, j = hash01(tries, 5, 95);
    out.push({ x, z, rx: 5 + 2 * j, rz: 3.6 + 1.6 * j, yaw: hash01(tries, 6, 95) * Math.PI, rgb: warm ? 0xfff0a6 : 0x3f7f3f, a: warm ? 0.2 : 0.2 });
    i++;
  }
  return out;
}

/** The patches for a quality: all (high), every other one (low), none (lite). */
export function lightPatches(/** @type {unknown} */ quality) {
  const step = rockDetail(quality);
  if (!step) return [];
  const all = [...shadePatches(), ...sunPatches(), ...widePatches()];
  return step === 1 ? all : all.filter((_, i) => i % 2 === 0);
}

/** One mesh of the patches (null when there are none): a 12-sided fan each, alpha full at the middle and nothing at the rim. */
export function createPolderLight(/** @type {unknown} */ quality = 'high') {
  const patches = lightPatches(quality);
  if (!patches.length) return null;
  const pos = [], col = [];
  const c = new THREE.Color();
  for (const p of patches) {
    c.set(p.rgb);
    const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw);
    const at = (/** @type {number} */ k) => { const a = (k / SIDES) * Math.PI * 2, u = Math.cos(a) * p.rx, v = Math.sin(a) * p.rz; return [p.x + u * cy + v * sy, 0.045, p.z - u * sy + v * cy]; };
    for (let k = 0; k < SIDES; k++) {
      pos.push(p.x, 0.045, p.z, ...at(k + 1), ...at(k)); // (upward-facing winding)
      col.push(c.r, c.g, c.b, p.a, c.r, c.g, c.b, 0, c.r, c.g, c.b, 0);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'polder-light';
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;
  return mesh;
}
