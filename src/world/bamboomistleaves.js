// =============================================================================
// BAMBOO MIST (beauty pass): a few narrow bamboo leaves that drift down, turning, from the stalks beside the boards and the pond. Leaves only (no temple parts, lanterns, bells or people).
// The plan and the pose are pure (no THREE, no clock, no random draw: hash01 only); the drawing is ONE merged non-casting mesh of two-triangle leaves, so nothing here is a light, a collider or a second draw.
// bamboomistlife.js adds it to its group; the clock is the life's own T (frozen at STILL_T under reduced motion).
// =============================================================================

import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import { POND, HUT, pathGap, bambooStalks, bambooMistColliders } from './bamboomistplan.js';

export const LEAF = Object.freeze({ max: 40, low: 20, length: 0.55, width: 0.11, ground: 0.12, sway: 0.5 });
/** The clock a still frame holds at: leaves spread through their fall. */
export const STILL_LEAF_T = 23.7;
const COLOURS = Object.freeze([0xa9b84e, 0x92af45, 0xc4bd62, 0x7da048]);

/** The stalks the leaves let go from: near the boards (within 4.5 m of a path) or the pond (within 8 m of its middle), clear of the hut and its colliders. */
export function leafStalks() {
  return bambooStalks().filter((s) => {
    if (Math.hypot(s.x - HUT.x, s.z - HUT.z) < 7) return false;
    if (bambooMistColliders().some((c) => Math.hypot(s.x - c.x, s.z - c.z) < c.r + 2)) return false;
    return pathGap(s.x, s.z) < 4.5 || Math.hypot(s.x - POND.x, s.z - POND.z) < POND.r + 3;
  });
}
const STALKS = leafStalks();
/** Every leaf's own numbers, from the stalk list and hash01 alone. Spread evenly so a smaller tier keeps a leaf over every stretch. */
export const LEAF_PLAN = Object.freeze(Array.from({ length: STALKS.length ? LEAF.max : 0 }, (_, i) => {
  const k = (i * 7) % LEAF.max, s = STALKS[k % STALKS.length], a = hash01(i, 1, 201) * Math.PI * 2, d = 0.15 + hash01(i, 2, 202) * 0.35;
  return Object.freeze({
    x: Math.round((s.x + Math.cos(a) * d) * 100) / 100, z: Math.round((s.z + Math.sin(a) * d) * 100) / 100,
    top: 9 * s.s * (0.55 + hash01(i, 3, 203) * 0.35), period: 12 + hash01(i, 4, 204) * 6, phase: hash01(i, 5, 205), rate: 0.7 + hash01(i, 6, 206) * 0.8,
    ph2: hash01(i, 7, 207) * 6.28, spin: 0.8 + hash01(i, 8, 208) * 1.2, drift: 0.12 + hash01(i, 9, 209) * 0.12, colour: COLOURS[Math.floor(hash01(i, 10, 210) * COLOURS.length)],
  });
}));
const fract = (/** @type {number} */ v) => v - Math.floor(v);

/** Leaf i at T: lets go high on its stalk, rocks and turns down, fades into the mist near the ground. `s` is its size 0..1 (grows in, shrinks out). Writes into `out`. */
export function leafPose(/** @type {number} */ i, /** @type {number} */ T, /** @type {{ x: number, y: number, z: number, yaw: number, roll: number, s: number }} */ out) {
  const L = LEAF_PLAN[i], f = fract(T / L.period + L.phase);
  out.y = LEAF.ground + (L.top - LEAF.ground) * (1 - f) ** 1.1;
  const sw = LEAF.sway * (0.5 + 0.5 * (1 - f));
  out.x = L.x + Math.sin(T * L.rate + L.ph2) * sw + L.drift * L.period * f;
  out.z = L.z + Math.cos(T * L.rate * 0.8 + L.ph2) * sw * 0.7;
  out.yaw = T * L.spin + L.ph2;
  out.roll = Math.sin(T * L.rate * 1.3 + L.ph2) * 1.0;
  out.s = Math.min(1, f / 0.06, (1 - f) / 0.1);
  return out;
}

/** How many leaves a tier draws: all, half on the low rung, none on the bare one. */
export function leafCount(/** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  const n = LEAF_PLAN.length;
  if (tier && (tier.bare === true || (tier.rung ?? 0) >= 7)) return 0;
  if (tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3)) return Math.min(n, LEAF.low);
  return n;
}

/** The drawing: one mesh, `n` leaves of four corners each. Returns { mesh, update(T), dispose() }. */
export function createLeaves(/** @type {number} */ n, /** @type {boolean} */ still) {
  const pos = new Float32Array(n * 12), col = new Float32Array(n * 12), c = new THREE.Color(), idx = [];
  for (let i = 0; i < n; i++) { c.setHex(LEAF_PLAN[i].colour); for (let v = 0; v < 4; v++) col.set([c.r, c.g, c.b], i * 12 + v * 3); idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'bamboo:leaves-falling'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const p = { x: 0, y: 0, z: 0, yaw: 0, roll: 0, s: 0 };
  // a leaf's four corners: tip, widest left, base, widest right; along the (yaw) axis, tipped by the roll
  const corner = [[0, 0.5], [-0.5, 0.15], [0, -0.5], [0.5, 0.15]];
  function update(/** @type {number} */ T) {
    for (let i = 0; i < n; i++) {
      leafPose(i, still ? STILL_LEAF_T : T, p);
      const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), cr = Math.cos(p.roll), sr = Math.sin(p.roll);
      for (let v = 0; v < 4; v++) {
        const w = corner[v][0] * LEAF.width * p.s, l = corner[v][1] * LEAF.length * p.s;
        const lx = w * cr, ly = w * sr; // the width tips with the roll
        const o = i * 12 + v * 3;
        pos[o] = p.x + lx * cy + l * sy; pos[o + 1] = p.y + ly + l * 0.3 * Math.sin(p.roll * 1.7); pos[o + 2] = p.z - lx * sy + l * cy;
      }
    }
    geo.attributes.position.needsUpdate = true;
  }
  update(0);
  return { mesh, update, dispose() { geo.dispose(); mat.dispose(); } };
}
