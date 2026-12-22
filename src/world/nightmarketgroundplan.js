// =============================================================================
// THE NIGHT MARKET'S GROUND (beauty pass): THE PLAN. What lies on the lanes and beside them, as numbers only (no THREE, no clock, no random number: hash01 of the spot alone, so every walk lays the same ground).
//   * SLABS: the swept lanes re-laid as real paving: uneven flagstones in a running bond, each its own stone colour, each tilted a little so the low lantern light catches it, a dark grimy joint round each one, a worn
//     pale middle where feet pass and a grimy margin by the walls; a few stones are missing (bare trail shows) or are dark repair stones. Grid cells never overlap; a stone stays only where its middle is on a lane.
//   * PUDDLES: the wet stone of an evening market: dark glossy pools at the lane margins and before the stalls, with a warm lantern gleam in the middle; and the gutter channels that run along the walls.
//   * LITTER: what a vegetable stall drops: cabbage and greens leaves, dry leaf wrappers, a scrap of paper, in small heaps before the stalls and in the lane corners. Leaves and paper only: no food, no words.
// Nothing is solid, nothing is a light. A pure function of the plan (nightmarketplan.js) and hash01. nightmarketground.js draws it.
// =============================================================================
import * as P from './nightmarketplan.js';
import { hash01 } from './hashmath.js';

const B = P.NIGHTMARKET_BOUNDS;
const G = P.NIGHTMARKET_GROUND;
export const GROUND = Object.freeze({
  /** Mid height of a slab's top above the floor (m): over the trail ribbon (y 0.01), under the lantern pools (y 0.05). */
  slabY: 0.033, tilt: 0.022, pillow: 0.006, joint: 0.06,
  /** A slab's middle must lie this far inside a lane's edge (m). */
  inset: 0.3,
  gutterW: 0.3, gutterOff: 0.22,
  /** The caps (a test pins them): slabs, leaves, puddles, gutter pieces. */
  maxSlabs: 520, maxLeaves: 90, maxPuddles: 40, maxGutters: 90,
});

const SLAB_COLOURS = Object.freeze([0x948076, 0x8a7a82, 0xa08874, 0x827874, 0x988078, 0x8e8480]);
const LEAF_COLOURS = Object.freeze([0x6f9a52, 0x88a85a, 0xa5bf6a, 0x5f8a4a, 0xc4a45a, 0xb89a50, 0xe4d8bc]);
const circles = P.nightMarketColliders();
const clearOfSolids = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ pad = 0.1) => circles.every((c) => Math.hypot(x - c.x, z - c.z) >= c.r + pad);
const flat = (/** @type {number} */ x, /** @type {number} */ z) => Math.abs(G.y(x, z)) < 0.02 && G.y(x + 0.6, z) < 0.02 && G.y(x - 0.6, z) < 0.02 && G.y(x, z + 0.6) < 0.02 && G.y(x, z - 0.6) < 0.02;
const inBox = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ m) => x > B.minX + m && x < B.maxX - m && z > B.minZ + m && z < B.maxZ - m;
const nearStall = (/** @type {number} */ x, /** @type {number} */ z) => P.STALLS.reduce((d, s) => Math.min(d, Math.hypot(x - s.x, z - s.z)), Infinity);
const r2 = (/** @type {number} */ v) => Math.round(v * 1000) / 1000;

/** @typedef {{ x: number, z: number, w: number, d: number, tx: number, tz: number, pillow: number, colour: number, dark: number, j: number[] }} Slab */
/** Every paving stone: a running bond of uneven rows over the whole place, kept where the middle is on a lane and the ground is level. Disjoint by construction. */
export function slabPlan() {
  /** @type {Slab[]} */
  const out = [];
  let row = 0;
  for (let z0 = B.minZ; z0 < B.maxZ && out.length < GROUND.maxSlabs; row++) {
    const d = 0.72 + hash01(row, 3, 901) * 0.3;
    let x0 = B.minX - hash01(row, 5, 902) * 1.3, i = 0;
    const cz = z0 + d / 2;
    while (x0 < B.maxX) {
      const w = 0.8 + hash01(row, i, 903) * 0.5, cx = x0 + w / 2;
      x0 += w; i++;
      const gap = P.pathGap(cx, cz);
      if (gap > -GROUND.inset || !inBox(cx, cz, 0.4) || !flat(cx, cz)) continue;
      if (hash01(cx, cz, 904) < 0.07) continue; // a missing stone: the bare trail shows
      const sw = w - GROUND.joint, sd = d - GROUND.joint;
      if (![[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]].every(([a, b]) => clearOfSolids(cx + (a * sw) / 2, cz + (b * sd) / 2, 0))) continue;
      const k = hash01(cx, cz, 905), polish = Math.min(1, Math.max(0, (-gap - 0.7) / 1)); // lane middles are worn pale, the margins by the walls grimy
      const dark = k > 0.93 ? 0.72 : 0.84 + 0.18 * polish - (nearStall(cx, cz) < 1.8 ? 0.08 : 0) + (hash01(cx, cz, 906) - 0.5) * 0.2;
      out.push(Object.freeze({
        x: r2(cx), z: r2(cz), w: r2(sw), d: r2(sd),
        tx: r2((hash01(cx, cz, 907) - 0.5) * 2 * GROUND.tilt * (0.4 + hash01(cx, cz, 908))), tz: r2((hash01(cx, cz, 909) - 0.5) * 2 * GROUND.tilt * (0.4 + hash01(cx, cz, 910))),
        pillow: r2(GROUND.pillow * (0.5 + hash01(cx, cz, 911))), colour: SLAB_COLOURS[Math.floor(hash01(cx, cz, 912) * SLAB_COLOURS.length)], dark: r2(dark),
        j: [0, 1, 2, 3, 4, 5, 6, 7].map((n) => r2((hash01(cx + n, cz, 913) - 0.5) * 0.09)), // the corners' small shifts
      }));
    }
    z0 += d;
  }
  return Object.freeze(out);
}

/** @typedef {{ x: number, z: number, r: number, stretch: number, yaw: number, wob: number[] }} Puddle */
/** Dark glossy pools: at the lane margins and before the stalls, clear of solids and of raised ground. */
export function puddlePlan() {
  /** @type {Puddle[]} */
  const out = [];
  /** @type {{ x: number, z: number, k: number, front?: string, seg?: readonly number[], w?: number }[]} */
  const spots = [...P.STALLS.map((s, i) => ({ x: s.x, z: s.z, k: i, front: s.side })), ...P.PATHS.flatMap((g, gi) => g.segs.map((s, si) => ({ x: s[0], z: s[1], k: 100 + gi * 7 + si, seg: s, w: g.w })))];
  for (const s of spots) {
    const tries = s.seg ? Math.max(1, Math.floor(Math.hypot(s.seg[2] - s.seg[0], s.seg[3] - s.seg[1]) / 7)) : 1;
    for (let t = 0; t < tries && out.length < GROUND.maxPuddles; t++) {
      const f = s.seg ? (t + 0.2 + hash01(s.k, t, 921) * 0.6) / tries : 0;
      const bx = s.seg ? s.seg[0] + (s.seg[2] - s.seg[0]) * f : s.x, bz = s.seg ? s.seg[1] + (s.seg[3] - s.seg[1]) * f : s.z;
      let x, z;
      if (s.seg) { // beside the lane's middle, toward one margin
        const len = Math.hypot(s.seg[2] - s.seg[0], s.seg[3] - s.seg[1]), nx = -(s.seg[3] - s.seg[1]) / len, nz = (s.seg[2] - s.seg[0]) / len, side = hash01(s.k, t, 922) > 0.5 ? 1 : -1, off = (s.w ?? 3) / 2 * (0.75 + hash01(s.k, t, 923) * 0.4);
        x = bx + nx * side * off; z = bz + nz * side * off;
      } else { // before a stall: one step out from its counter, to the side
        const fr = /** @type {Record<string, number[]>} */ ({ N: [0, 1], S: [0, -1], W: [1, 0], E: [-1, 0] })[s.front ?? 'N'];
        x = s.x + fr[0] * 1.15 + fr[1] * (hash01(s.k, 1, 924) - 0.5) * 1.6; z = s.z + fr[1] * 1.15 + fr[0] * (hash01(s.k, 2, 924) - 0.5) * 1.6;
        if (hash01(s.k, 3, 925) > 0.45) continue; // not every stall
      }
      if (!inBox(x, z, 1) || !flat(x, z) || !clearOfSolids(x, z, 0.3) || P.pathGap(x, z) > 1.4 || P.pathGap(x, z) < -0.9) continue;
      if (out.some((q) => Math.hypot(q.x - x, q.z - z) < 1.6)) continue; // never two pools on one spot
      out.push(Object.freeze({ x: r2(x), z: r2(z), r: r2(0.35 + hash01(x, z, 926) * 0.35), stretch: r2(1 + hash01(x, z, 927) * 0.4), yaw: r2(hash01(x, z, 928) * Math.PI), wob: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((n) => r2(0.8 + hash01(x + n, z, 929) * 0.3)) }));
    }
  }
  return Object.freeze(out);
}

/** @typedef {{ x: number, z: number, len: number, yaw: number }} Gutter */
/** The runoff channel along the foot of the walls that face a lane: short pieces, each along a block face, clear of the lanes' own middles. */
export function gutterPlan() {
  /** @type {Gutter[]} */
  const out = [];
  P.BLOCKS.forEach((bl, bi) => {
    if (bl.h !== undefined && bl.h < 2) return;
    const faces = [
      { x0: bl.x0, x1: bl.x1, z: bl.z0 - GROUND.gutterOff, along: 'x', ok: bl.z0 > B.minZ + 0.1 }, { x0: bl.x0, x1: bl.x1, z: bl.z1 + GROUND.gutterOff, along: 'x', ok: bl.z1 < B.maxZ - 0.1 },
      { z0: bl.z0, z1: bl.z1, x: bl.x0 - GROUND.gutterOff, along: 'z', ok: bl.x0 > B.minX + 0.1 }, { z0: bl.z0, z1: bl.z1, x: bl.x1 + GROUND.gutterOff, along: 'z', ok: bl.x1 < B.maxX - 0.1 },
    ];
    faces.forEach((f, fi) => {
      if (!f.ok) return;
      const a = f.along === 'x' ? /** @type {number} */ (f.x0) : /** @type {number} */ (f.z0), b = f.along === 'x' ? /** @type {number} */ (f.x1) : /** @type {number} */ (f.z1);
      for (let u = a + 0.6; u < b - 1.4 && out.length < GROUND.maxGutters; u += 3.2 + hash01(bi, fi * 31 + Math.floor(u), 931) * 3) {
        const len = 1.6 + hash01(bi, fi * 17 + Math.floor(u), 932) * 2.2, mid = u + len / 2;
        const x = f.along === 'x' ? mid : /** @type {number} */ (f.x), z = f.along === 'x' ? /** @type {number} */ (f.z) : mid;
        const gap = P.pathGap(x, z);
        if (gap < 0.3 || gap > 2.4 || !flat(x, z) || !inBox(x, z, 0.6)) continue; // a face that lies on a lane's margin
        if (mid + len / 2 > b) continue;
        out.push(Object.freeze({ x: r2(x), z: r2(z), len: r2(len), yaw: f.along === 'x' ? 0 : Math.PI / 2 }));
      }
    });
  });
  return Object.freeze(out);
}

/** @typedef {{ x: number, z: number, len: number, wid: number, yaw: number, colour: number, onSlab: boolean, curl: number }} Leaf */
/** Leaf and paper litter: heaps before the stalls and in the lane margins, clear of solids and raised ground. */
export function litterPlan() {
  /** @type {Leaf[]} */
  const out = [];
  const heaps = [
    ...P.STALLS.map((s, i) => { const fr = /** @type {Record<string, number[]>} */ ({ N: [0, 1], S: [0, -1], W: [1, 0], E: [-1, 0] })[s.side]; return { x: s.x + fr[0] * 1.4 + fr[1] * (hash01(i, 1, 941) - 0.5) * 1.8, z: s.z + fr[1] * 1.4 + fr[0] * (hash01(i, 2, 941) - 0.5) * 1.8, n: 3 + Math.floor(hash01(i, 3, 942) * 3), k: i }; }),
    ...Array.from({ length: 14 }, (_, i) => { const g = P.PATHS[i % 4], s = g.segs[i % g.segs.length], f = hash01(i, 4, 943); return { x: s[0] + (s[2] - s[0]) * f + (hash01(i, 5, 944) - 0.5) * g.w * 0.9, z: s[1] + (s[3] - s[1]) * f + (hash01(i, 6, 944) - 0.5) * g.w * 0.9, n: 2 + (i % 3), k: 50 + i }; }),
  ];
  for (const h of heaps) {
    const kind = Math.floor(hash01(h.k, 7, 945) * 3); // each heap is mostly one thing
    for (let n = 0; n < h.n && out.length < GROUND.maxLeaves; n++) {
      const a = hash01(h.k, n, 946) * Math.PI * 2, d = hash01(h.k, n, 947) * 0.55, x = h.x + Math.cos(a) * d, z = h.z + Math.sin(a) * d;
      if (!inBox(x, z, 1) || !flat(x, z) || !clearOfSolids(x, z, 0.15) || P.pathGap(x, z) > 1.8) continue;
      const ci = hash01(h.k, n, 948) < 0.7 ? [0, 2, 4][kind] + Math.floor(hash01(h.k, n, 949) * 2) : 6 * (hash01(h.k, n, 950) > 0.5 ? 1 : 0) + (hash01(h.k, n, 951) > 0.5 ? 0 : 0);
      const len = 0.26 + hash01(h.k, n, 952) * 0.2;
      out.push(Object.freeze({ x: r2(x), z: r2(z), len: r2(len), wid: r2(len * (0.5 + hash01(h.k, n, 953) * 0.2)), yaw: r2(hash01(h.k, n, 954) * Math.PI * 2), colour: LEAF_COLOURS[ci % LEAF_COLOURS.length], onSlab: P.pathGap(x, z) < 0.5, curl: r2(0.01 + hash01(h.k, n, 955) * 0.015) }));
    }
  }
  return Object.freeze(out);
}

/** How many of `n` a tier draws: all, about half on the low rung, none on the bare one (the life's own tier shape: { bare, rung, name }). */
export function groundShare(/** @type {number} */ n, /** @type {{ bare?: boolean, rung?: number, name?: string } | null | undefined} */ tier) {
  if (tier && (tier.bare === true || (tier.rung ?? 0) >= 7)) return 0;
  if (tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3)) return Math.ceil(n / 2);
  return n;
}
