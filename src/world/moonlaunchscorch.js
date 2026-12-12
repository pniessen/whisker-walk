// =============================================================================
// THE LAUNCH PAD HAS BEEN USED (beauty MON-4): a soft dark scorch ring and radial blast streaks on the regolith round the pad (flat, never a caster,
// in the kit's 'floor' bucket: no mesh of their own), soot on the pad's edge and the nearest fuel sphere (vertex colours only), and a faint heat shimmer
// over the pad while the engine burns on the ground (high rung only: a few of the smoke's own Points that are idle during the burn, so no new draw).
// Fixed numbers only: no random number, no clock. No collider and no path change.
// =============================================================================

import * as THREE from 'three';
import * as P from './moonplan.js';
import { SMOKE, BURN_SECS, COUNT } from './moonlaunch.js';

const TAU = Math.PI * 2;
export const SCORCH = Object.freeze({
  ringY: 0.022, streakY: 0.027, segments: 32, width: 2.0, clearance: 0.45,
  inner: 0x171514, mid: 0x35312f, outer: 0x6a6865, tip: 0x3a3634, // the outer edge is near the regolith's own grey, so the ring fades out rather than ending
});
// each blast streak: [angle (radians, from +x toward +z), length (m), width at its foot (m)]
export const STREAKS = Object.freeze([
  [0.25, 3.8, 1.3], [0.95, 3.0, 0.9], [1.65, 4.2, 1.4], [2.3, 3.4, 1.0], [2.85, 4.4, 1.3], [3.55, 2.6, 0.9], [4.15, 3.8, 1.1], [4.65, 2.8, 1.0], [5.95, 2.4, 1.0],
].map((s) => Object.freeze(s)));

const blocked = (/** @type {number} */ x, /** @type {number} */ z) => P.MOON_COLLIDERS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + SCORCH.clearance);

/** Where the scorch begins at angle `a`: just outside the pad, pushed out past a collider (the nearer fuel sphere stands on the pad's edge). */
export function scorchStart(/** @type {number} */ a) {
  let r = P.PAD.r + 0.03;
  while (blocked(P.PAD.x + Math.cos(a) * r, P.PAD.z + Math.sin(a) * r)) r += 0.1;
  return r;
}

/** @typedef {[number, number, number]} Corner  angle, radius, colour */
/** A flat, upward-facing triangle list round the pad. @param {Corner[][]} tris @param {number} y */
function flatTris(tris, y) {
  const pos = [];
  const col = [];
  const c = new THREE.Color();
  for (const tri of tris) {
    const pts = tri.map(([a, r, hex]) => ({ x: P.PAD.x + Math.cos(a) * r, z: P.PAD.z + Math.sin(a) * r, hex }));
    const [p, q, s] = pts;
    if ((q.z - p.z) * (s.x - p.x) - (q.x - p.x) * (s.z - p.z) < 0) pts.reverse();
    for (const v of pts) {
      pos.push(v.x, y, v.z);
      c.setHex(v.hex);
      col.push(c.r, c.g, c.b);
    }
  }
  const n = pos.length / 3;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** The ring: two bands (dark to mid, mid to dust), its outer edge ragged. */
export function scorchRingGeometry() {
  const tris = /** @type {Corner[][]} */ ([]);
  const at = (/** @type {number} */ i) => {
    const a = ((i % SCORCH.segments) / SCORCH.segments) * TAU;
    const r0 = scorchStart(a);
    const w = SCORCH.width + 0.35 * Math.sin(a * 5 + 1) + 0.25 * Math.sin(a * 11);
    return { a: (i / SCORCH.segments) * TAU, r0, r1: r0 + w * 0.4, r2: r0 + w };
  };
  for (let i = 0; i < SCORCH.segments; i++) {
    const p = at(i);
    const q = at(i + 1);
    for (const [from, to, c0, c1] of /** @type {const} */ ([['r0', 'r1', SCORCH.inner, SCORCH.mid], ['r1', 'r2', SCORCH.mid, SCORCH.outer]])) {
      tris.push([[p.a, p[from], c0], [p.a, p[to], c1], [q.a, q[to], c1]], [[p.a, p[from], c0], [q.a, q[to], c1], [q.a, q[from], c0]]);
    }
  }
  return flatTris(tris, SCORCH.ringY);
}

/** The streaks: one long thin triangle each, black at its foot in the ring, sooty to its tip. */
export function scorchStreakGeometry() {
  return flatTris(STREAKS.map(([a, len, w]) => {
    const r = scorchStart(a) + 0.2;
    const half = w / 2 / r;
    return /** @type {Corner[]} */ ([[a - half, r, SCORCH.inner], [a + half, r, SCORCH.inner], [a, r + len, SCORCH.tip]]);
  }), SCORCH.streakY);
}

/** Puts the ring and the streaks in the kit's floor bucket. @param {{ put(key: string, mat: THREE.Material, geo: THREE.BufferGeometry, opts?: { noCast?: boolean }): void }} kit @param {{ paint: THREE.Material }} M */
export function drawScorch(kit, M) {
  kit.put('floor', M.paint, scorchRingGeometry(), { noCast: true });
  kit.put('floor', M.paint, scorchStreakGeometry(), { noCast: true });
}

// Darken each vertex of a painted geometry by amount(x, y, z) (0..1), a touch browner than grey.
function darken(/** @type {THREE.BufferGeometry} */ geo, /** @type {(x: number, y: number, z: number) => number} */ amount) {
  const p = geo.attributes.position;
  const c = geo.attributes.color;
  for (let i = 0; i < p.count; i++) {
    const s = amount(p.getX(i), p.getY(i), p.getZ(i));
    c.setXYZ(i, c.getX(i) * (1 - s * 0.9), c.getY(i) * (1 - s), c.getZ(i) * (1 - s * 1.1));
  }
  return geo;
}
const unit = (/** @type {number} */ v) => Math.min(1, Math.max(0, v));

/** Soot on the pad's disc, growing from its middle to its edge. */
export const sootPad = (/** @type {THREE.BufferGeometry} */ geo) => darken(geo, (x, _y, z) => 0.42 * unit(Math.hypot(x - P.PAD.x, z - P.PAD.z) / P.PAD.r));

const NEAREST = [...P.TANKS].sort((a, b) => Math.hypot(a.x - P.PAD.x, a.z - P.PAD.z) - Math.hypot(b.x - P.PAD.x, b.z - P.PAD.z))[0];
/** Soot on the fuel sphere nearest the rocket (its geometry already in place): heaviest low down on the side that faces the pad. Another tank is left as it is. */
export function sootTank(/** @type {THREE.BufferGeometry} */ geo, /** @type {{ x: number, z: number, r: number }} */ tank) {
  if (tank !== NEAREST) return geo;
  const d = Math.hypot(P.PAD.x - tank.x, P.PAD.z - tank.z);
  const fx = (P.PAD.x - tank.x) / d;
  const fz = (P.PAD.z - tank.z) / d;
  return darken(geo, (x, y, z) => {
    const low = unit((tank.r * 2 + 0.5 - y) / (tank.r * 2));
    const facing = unit(0.5 + 0.5 * (((x - tank.x) * fx + (z - tank.z) * fz) / tank.r));
    return 0.65 * unit(low * 1.2) * (0.3 + 0.7 * facing);
  });
}

// ---- the heat shimmer ----
export const SHIMMER = Object.freeze({ count: 24, period: 1.6, top: 5.2, alpha: 0.17 });

/** 1 only while the engine burns over the pad, on the high rung with motion allowed; else 0. */
export const shimmerStrength = (/** @type {string | undefined} */ phase, /** @type {{ reduced?: boolean, low?: boolean }} */ { reduced = false, low = false } = {}) => (phase === 'burn' && !reduced && !low ? 1 : 0);

/**
 * Draws the shimmer into the last SHIMMER.count points of the full smoke pool (those puffs are not born until well after the burn), after the smoke has
 * written the buffers. Only the full pool (the high rung) carries it. `t` is seconds after T0.
 * @param {THREE.BufferAttribute | THREE.InterleavedBufferAttribute} pos @param {THREE.BufferAttribute | THREE.InterleavedBufferAttribute} col
 */
export function shimmerPuffs(pos, col, /** @type {number} */ puffs, /** @type {string | undefined} */ phase, /** @type {number} */ t, /** @type {number} */ baseY) {
  const k = shimmerStrength(phase, { low: puffs !== SMOKE.high });
  if (!k) return;
  const t5 = Math.min(BURN_SECS, Math.max(0, t - COUNT.normal));
  for (let i = 0; i < SHIMMER.count; i++) {
    const rise = (t5 / SHIMMER.period + i * 0.618) % 1;
    const a = i * 2.399963;
    const r = 1.4 + 2.6 * ((i * 0.381) % 1);
    const sway = 0.3 * Math.sin(TAU * 1.1 * t5 + i * 1.7);
    const alpha = k * SHIMMER.alpha * Math.sin(Math.PI * rise);
    const j = puffs - SHIMMER.count + i;
    pos.setXYZ(j, P.PAD.x + Math.cos(a) * r + sway, baseY + 0.6 + SHIMMER.top * rise, P.PAD.z + Math.sin(a) * r - sway);
    col.setXYZ(j, alpha, alpha * 0.78, alpha * 0.55); // warm, and far fainter than the smoke
  }
}
