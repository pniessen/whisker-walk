// =============================================================================
// TULIP POLDER, LIGHT AND COLOUR (a beauty pass). One soft decal mesh, one draw, no light, no shadow map: round, faint, soft-edged pools of shade laid on the grass under the trees (second round: the track dapple and the broad lawn patches are gone, nothing above them cast them).
//   * Contact shade: a deep green-brown pool where each tree stands, longer to the east and south (the sun is in the north-west, so that is where the real shadow falls), strongest at the trunk and
//     gone at the edge. Only the trees nearest the places she walks are given one (the ones along the entry track, the farm track, the bank path and the willows at the south).
// Every patch is a fan of 12 triangles (round, never a stripe along a wall) whose colour alpha falls to nothing at the rim. Seeded (hash01 of the tree or the track), off water and the fields, no
// collider. High draws all of them, LOW about half, LITE none; nothing moves, so reduced motion is the same still picture. Part of the lazy stage (polderstageb.js).
// =============================================================================

import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { poplars, willows } from './tulippolderplan.js';
import { rockDetail } from './polderrock.js';

const SIDES = 12;
/** How many of each, at full quality. */
export const LIGHT_COUNTS = Object.freeze({ shade: 26 });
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

/** The patches for a quality: all (high), every other one (low), none (lite). */
export function lightPatches(/** @type {unknown} */ quality) {
  const step = rockDetail(quality);
  if (!step) return [];
  const all = shadePatches();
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
