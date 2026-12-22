// =============================================================================
// AURORA ICE BAY, beauty pass "wind and motion": the bay is alive when nothing is happening. A steady cold breeze comes off the open water (the game's own WIND_DIR, src/render/grass.js), and
// the biggest soft things that stand in it answer it, each in its own time. The spruce already sway through the nature kit (natureplantbase.js), but the bay had no cloth at all, so this adds it:
//   * a red tapering pennant on each of the arrival's two lamp posts, two streamers (red and white) from each tall start post, a teal one on the
//     lookout's lamp post. Each is a strip of eight rows that hangs in a lull and streams out in a gust, with a flutter that runs from root to tip;
//   * a string of bunting across the arrival, a cord sagging between the two lamp posts with seven small flags whose top edges lie along the cord while the tips swing in the gusts, so the first view up the trail has something moving in it.
// (Blowing-snow flakes were tried: flat white pieces read as scraps of paper on the snow, so they were left out.) Gusts travel across the bay along the wind: the same wave moves every piece. All of it is
// fixed to posts that already stand; nothing that is a collider, a perch, a job thing or a hint moves. ONE merged mesh, ONE draw call, no light, no collider. Seeded only (hash01); the walk's clock drives it
// (no Date.now, no Math.random). Reduced motion holds one still, pleasantly hanging frame. LOW draws half of the pieces, LITE none. The update reuses its arrays: no garbage per frame.
// =============================================================================

import * as THREE from 'three';
import * as P from './auroraplan.js';
import { hash01 } from './hashmath.js';

export const WD = Object.freeze({ maxTris: 500, windX: 0.8, windZ: 0.6, still: 4.2 });

/** @typedef {{ g: number, kind: 'pennant' | 'cord' | 'flag', x: number, y: number, z: number, len: number, w: number, hex: number, taper: number, phase: number, segs: number, hang: number, reach: number, x2: number, z2: number, sag: number }} Piece */

const RED = 0xd8493c, WHITE = 0xf2f7ff;
const BUNT = Object.freeze([0xd8493c, 0xf2f7ff, 0x3fb7b0, 0xffcc4a, 0xd8493c, 0xf2f7ff, 0x3fb7b0]);

/** The plan: every piece in groups of one (so the lower rung keeps every other one). */
export function windPlan() {
  /** @type {Piece[]} */ const out = [];
  const pennant = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ len, /** @type {number} */ w, /** @type {number} */ hex, /** @type {number} */ taper) =>
    out.push({ g: out.length, kind: 'pennant', x, y, z, len, w, hex, taper, phase: hash01(x, z, 601) * 6.28 + y, segs: 8, hang: 0.3, reach: 1.05, x2: x, z2: z, sag: 0 });
  for (const k of P.LAMPS) pennant(k.x, 2.52, k.z, 1.35, 0.46, RED, 0.15);
  const S = P.SLIDE, half = P.SLIDE_WIDTH / 2;
  const [sx, sz] = S[0], [tx, tz] = S[1], d = Math.hypot(tx - sx, tz - sz), nx = -(tz - sz) / d, nz = (tx - sx) / d;
  for (const s of [1, -1]) {
    const x = sx + nx * s * (half + 0.35), z = sz + nz * s * (half + 0.35);
    pennant(x, 2.97, z, 2.1, 0.3, RED, 0.8);
    pennant(x, 2.72, z, 1.7, 0.22, WHITE, 0.8);
  }
  pennant(P.LOOKOUT.x - 2.8, 2.37, P.LOOKOUT.z + 2.2, 1.15, 0.34, 0x3fb7b0, 0.15);
  // the bunting across the arrival: a cord between the two lamp heads (the heads are at 2.75, the cord hangs from just under them) and seven flags
  const [a, b] = P.LAMPS, SAG = 0.32, TOP = 2.4;
  out.push({ g: out.length, kind: 'cord', x: a.x, y: TOP, z: a.z, len: 0, w: 0.03, hex: 0x5a3e2a, taper: 1, phase: 0, segs: 8, hang: 0, reach: 0, x2: b.x, z2: b.z, sag: SAG });
  // each flag's top edge lies along the cord (x2, z2 = the cord's unit direction; sag = the cord's slope there); only the tip swings
  const cl = Math.hypot(b.x - a.x, b.z - a.z) || 1, ux = (b.x - a.x) / cl, uz = (b.z - a.z) / cl;
  BUNT.forEach((hex, i) => {
    const u = (i + 1) / (BUNT.length + 1), s = 4 * u * (1 - u), slope = -4 * SAG * (1 - 2 * u) / cl;
    out.push({ g: out.length, kind: 'flag', x: a.x + (b.x - a.x) * u, y: TOP - SAG * s, z: a.z + (b.z - a.z) * u, len: 0.36, w: 0.3, hex, taper: 0.05, phase: i * 1.7, segs: 2, hang: 0.08, reach: 0.55, x2: ux, z2: uz, sag: slope });
  });
  return Object.freeze(out.map((p) => Object.freeze(p)));
}

/** Triangles of a plan. */
export const windTris = (/** @type {readonly Piece[]} */ plan) => plan.reduce((n, p) => n + p.segs * 2, 0);

/** What a tier draws: all, every other piece on the low rung, none on the bare one. */
export function windFor(/** @type {readonly Piece[]} */ plan, /** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  if (tier && (tier.bare === true || (tier.rung ?? 0) >= 7)) return [];
  if (tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3)) return plan.filter((p) => p.kind === 'cord' || p.g % 2 === 0);
  return [...plan];
}

/** The gust at a place and time, 0..1: a slow wave that travels along the wind. */
export const gustAt = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ t) => {
  const ph = 0.55 * t - 0.14 * (x * WD.windX + z * WD.windZ);
  return Math.min(1, Math.max(0, 0.5 + 0.38 * Math.sin(ph) + 0.12 * Math.sin(ph * 2.3 + 1.7)));
};

const HX = -WD.windZ, HZ = WD.windX; // the horizontal across the wind: the cloth's normal
const _col = new THREE.Color();

/** Builds the mesh from a tier's pieces; returns { mesh, tris, update(t), dispose }. */
export function createWind(/** @type {{ scene: THREE.Scene, tier?: { bare?: boolean, rung?: number, name?: string } | null, reducedMotion?: boolean }} */ ctx) {
  const reduced = !!ctx.reducedMotion;
  const pieces = windFor(windPlan(), ctx.tier);
  if (!pieces.length) return { mesh: null, tris: 0, update(/** @type {number} */ _t) {}, dispose() {} };
  /** @type {number[]} */ const starts = [];
  let nV = 0;
  for (const c of pieces) { starts.push(nV); nV += (c.segs + 1) * 2; }
  const pos = new Float32Array(nV * 3), nor = new Float32Array(nV * 3), col = new Float32Array(nV * 3);
  /** @type {number[]} */ const idx = [];
  pieces.forEach((c, i) => {
    const b = starts[i];
    for (let r = 0; r <= c.segs; r++) {
      _col.setHex(c.hex).multiplyScalar(1 - 0.16 * (r / c.segs));
      for (let k = 0; k < 2; k++) { const o = (b + r * 2 + k) * 3; col.set([_col.r, _col.g, _col.b], o); nor.set([HX, 0, HZ], o); }
      if (r < c.segs) { const a = b + r * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
  });
  const geo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(pos, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', posAttr);
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'aurorawind:cloth';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noContactShadow: true, noMerge: true });

  const place = (/** @type {number} */ t) => {
    for (let i = 0; i < pieces.length; i++) {
      const c = pieces[i], b = starts[i];
      if (c.kind === 'cord') { // a still sagging line, one catenary between the two heads
        for (let r = 0; r <= c.segs; r++) {
          const u = r / c.segs, y = c.y - c.sag * 4 * u * (1 - u), o = (b + r * 2) * 3;
          const x = c.x + (c.x2 - c.x) * u, z = c.z + (c.z2 - c.z) * u;
          pos[o] = x; pos[o + 1] = y + c.w / 2; pos[o + 2] = z; pos[o + 3] = x; pos[o + 4] = y - c.w / 2; pos[o + 5] = z;
        }
        continue;
      }
      const g = gustAt(c.x, c.z, t + c.phase * 0.1);
      if (c.kind === 'flag') { // top edge fixed on the cord; the swing grows toward the tip
        const sw = c.hang + c.reach * g;
        for (let r = 0; r <= c.segs; r++) {
          const u = r / c.segs, half = (c.w / 2) * (1 - (1 - c.taper) * u), th = sw * u;
          const out = c.len * Math.sin(th) * u + 0.03 * u * u * Math.sin(5.2 * t + c.phase) * (0.35 + 0.65 * g);
          const cx = c.x + WD.windX * out, cz = c.z + WD.windZ * out, cy = c.y - c.len * u * Math.cos(th);
          const o = (b + r * 2) * 3, sl = c.sag * half;
          pos[o] = cx - c.x2 * half; pos[o + 1] = cy - sl; pos[o + 2] = cz - c.z2 * half;
          pos[o + 3] = cx + c.x2 * half; pos[o + 4] = cy + sl; pos[o + 5] = cz + c.z2 * half;
        }
        continue;
      }
      const th = c.hang + c.reach * g; // angle from straight down: a lull hangs, a gust streams
      const st = Math.sin(th), ct = Math.cos(th);
      const dx = WD.windX * st, dy = -ct, dz = WD.windZ * st; // the way the cloth points (unit)
      let wx = -HZ * dy, wy = HZ * dx - HX * dz, wz = HX * dy; // the width: (HX,0,HZ) x (dx,dy,dz), in the wind's vertical plane
      const wl = Math.hypot(wx, wy, wz) || 1;
      wx /= wl; wy /= wl; wz /= wl;
      const amp = c.len * 0.1 * (0.35 + 0.65 * g);
      for (let r = 0; r <= c.segs; r++) {
        const u = r / c.segs, half = (c.w / 2) * (1 - (1 - c.taper) * u);
        const sag = (1 - g) * 0.2 * c.len * u * u;
        const fl = amp * u * Math.sin(5.2 * t - 6.5 * u + c.phase);
        const cx = c.x + dx * c.len * u + HX * fl, cy = c.y + dy * c.len * u - sag, cz = c.z + dz * c.len * u + HZ * fl;
        const o = (b + r * 2) * 3;
        pos[o] = cx + wx * half; pos[o + 1] = cy + wy * half; pos[o + 2] = cz + wz * half;
        pos[o + 3] = cx - wx * half; pos[o + 4] = cy - wy * half; pos[o + 5] = cz - wz * half;
      }
    }
    posAttr.needsUpdate = true;
  };
  place(reduced ? WD.still : 0);
  ctx.scene.add(mesh);
  return {
    mesh,
    tris: idx.length / 3,
    update(/** @type {number} */ t) { if (!reduced) place(t); },
    dispose() { ctx.scene.remove(mesh); geo.dispose(); material.dispose(); },
  };
}
