// The Secret Garden's playing water and its weather (water and weather pass), drawn from the shared nature kit's parts (docs/nature-kit/water.md): the kit's `makeRipples` puts rings on
// the basin where the veil lands, and ONE more mesh, written here because the kit has no round fountain (its `makeFall` is a straight sheet): a falling veil off each dish, a slender
// central jet with six small arcs, a broken foam collar where each veil lands, and a soft damp band on the paving round the basin (where the splash reaches; it fades out and never
// stands above the water). Unlit paint like the kit's own water. Seeded; the clock is the walk's; reduced motion holds one still, joined frame (every veil runs from its dish to its pool,
// nothing hangs loose); LOW draws about half; LITE nothing. No light, no collider, no Points.
import * as THREE from 'three';
import { tierOf, nothing, bin, paintMaterial, liveMesh, streamOf, rgbOf, gridIndex, clamp01, noise1, countFor } from './naturewatercore.js';
import { makeRipples } from './naturewaterripples.js';
import { FOUNTAIN_LEVELS as L } from './gardenfountain.js';
/** @import { KitBase, Built } from './naturewatercore.js' */

const STILL_T = 3.1;
const TAU = Math.PI * 2;
const WATER = rgbOf(0xa4d4e2), FOAM = rgbOf(0xeaf6f9), DAMP = rgbOf(0x3c4036);

/**
 * makeGardenWater({ x, z, r, seed, tier, reducedMotion }): the water that plays above and around the fountain at (x, z); `r` the basin's collider radius.
 * @param {KitBase & { x: number, z: number, r?: number }} o
 * @returns {Built & { ripples: Built, tris: () => number }}
 */
export function makeGardenWater(o) {
  const tier = tierOf(o), still = !!o.reducedMotion;
  if (tier === 'lite') return Object.assign(nothing('garden:water'), { ripples: nothing('garden:ripples'), tris: () => 0 });
  const rnd = streamOf(o.seed, 77), k = (o.r ?? 1.3) / 1.3;
  const segUp = countFor(20, tier), segLow = countFor(24, tier), segDamp = countFor(16, tier), arcs = countFor(3, tier);
  const ROWS_V = 4, ROWS_J = 8, ROWS_A = 8;

  // layout: damp band, upper veil, lower veil, upper foot ring, lower foot ring, plume (2 ribbons), arcs (2 ribbons each)
  /** @type {number[]} */ const ind = [];
  let V = 0;
  /** @param {number} cols @param {number} rows */
  const grid = (cols, rows) => { const at = V; for (const q of gridIndex(cols, rows)) ind.push(at + q); V += cols * rows; return at; };
  const dampAt = grid(segDamp + 1, 3), upAt = grid(segUp + 1, ROWS_V), lowAt = grid(segLow + 1, ROWS_V), ringUpAt = grid(segUp + 1, 3), ringLowAt = grid(segLow + 1, 3);
  const plumeAt = [grid(2, ROWS_J), grid(2, ROWS_J)], arcAt = Array.from({ length: arcs * 2 }, () => grid(2, ROWS_A));
  const bins = bin();
  const live = liveMesh(V, new Uint32Array(ind), bins.mat(paintMaterial({ transparent: true, unlit: true })), true, 'garden:water');
  bins.geo(live.geometry);
  const P = live.positions, C = live.colors, cx = o.x, cz = o.z;
  const put = (/** @type {number} */ i, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number[]} */ col, /** @type {number} */ a) => {
    P[i * 3] = cx + x; P[i * 3 + 1] = y; P[i * 3 + 2] = cz + z;
    C[i * 4] = col[0]; C[i * 4 + 1] = col[1]; C[i * 4 + 2] = col[2]; C[i * 4 + 3] = a;
  };
  const ringTable = (/** @type {number} */ n) => { const c = new Float32Array(n + 1), s = new Float32Array(n + 1); for (let i = 0; i <= n; i++) { c[i] = Math.cos((i / n) * TAU); s[i] = Math.sin((i / n) * TAU); } return { c, s }; };
  const tUp = ringTable(segUp), tLow = ringTable(segLow), tDamp = ringTable(segDamp);
  const phU = new Float32Array(segUp + 1), phL = new Float32Array(segLow + 1);
  for (let i = 0; i < segUp; i++) phU[i] = rnd() * TAU;
  for (let i = 0; i < segLow; i++) phL[i] = rnd() * TAU;
  phU[segUp] = phU[0]; phL[segLow] = phL[0];
  const arcA = Float32Array.from({ length: arcs }, (_, i) => (i / arcs) * TAU + 0.35 + (rnd() - 0.5) * 0.3);

  // the damp band: written once. Dark and fairly even at the basin's foot, then broken and thinning out to nothing about 0.8 m beyond; the outer edge is uneven (it is where the splash fell)
  for (let c = 0; c <= segDamp; c++) {
    const w = c % segDamp, reach = 0.55 + 0.3 * (0.5 + 0.5 * noise1(w * 0.8, 3)) + 0.2 * noise1(w * 2.3, 5);
    const inner = 1.4 * k, mid = inner + reach * 0.45, outer = inner + reach;
    const south = 0.8 + 0.2 * tDamp.s[c]; // a little wider on the side the wind pushes the spray (south)
    put(dampAt + c, tDamp.c[c] * inner, 0.036, tDamp.s[c] * inner, DAMP, 0.42);
    put(dampAt + (segDamp + 1) + c, tDamp.c[c] * mid * south, 0.036, tDamp.s[c] * mid * south, DAMP, 0.2);
    put(dampAt + 2 * (segDamp + 1) + c, tDamp.c[c] * outer * south, 0.036, tDamp.s[c] * outer * south, DAMP, 0);
  }

  const mix = (/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ t, /** @type {number[]} */ out) => { out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t; out[2] = a[2] + (b[2] - a[2]) * t; return out; };
  const tmp = [0, 0, 0];
  /** One veil: water leaves the lip level, curves out, falls onto the pool. `strands` is how many streaks run down it. */
  const veil = (/** @type {number} */ at, /** @type {number} */ seg, /** @type {{ c: Float32Array, s: Float32Array }} */ tb, /** @type {Float32Array} */ ph, /** @type {number} */ r0, /** @type {number} */ y0, /** @type {number} */ y1, /** @type {number} */ out, /** @type {number} */ strands, /** @type {number} */ t) => {
    for (let row = 0; row < ROWS_V; row++) {
      const s = row / (ROWS_V - 1), rad = r0 + out * Math.sqrt(s), y = y0 + (y1 - y0) * s * s * (1 - 0.15 * (1 - s)) ; // (it speeds up as it falls)
      for (let c = 0; c <= seg; c++) {
        const a = (c / seg) * TAU, streak = (0.5 + 0.5 * Math.sin(a * strands + ph[c] * 0.25)) ** 4, run = 0.55 + 0.45 * Math.sin(s * 11 - t * 6.5 + a * 3 + ph[c]);
        const body = 0.9 * streak, lip = Math.min(1, 0.25 + s * 5), a2 = clamp01(body * lip * (0.75 + 0.35 * run));
        put(at + row * (seg + 1) + c, tb.c[c] * rad, y, tb.s[c] * rad, mix(WATER, FOAM, clamp01(streak * run * 0.9), tmp), a2);
      }
    }
  };
  /** A broken foam collar where a veil lands: three rows across, alpha breathing round it. */
  const collar = (/** @type {number} */ at, /** @type {number} */ seg, /** @type {{ c: Float32Array, s: Float32Array }} */ tb, /** @type {number} */ r, /** @type {number} */ y, /** @type {number} */ width, /** @type {number} */ t) => {
    for (let c = 0; c <= seg; c++) {
      const a = (c / seg) * TAU, br = 0.5 + 0.5 * Math.sin(a * 7 + t * 1.7) * Math.sin(a * 3 - t * 0.9), body = clamp01(0.25 + 0.5 * br);
      for (let row = 0; row < 3; row++) {
        const d = (row - 1) * width * (0.85 + 0.3 * br), edge = row === 1 ? body : body * 0.05;
        put(at + row * (seg + 1) + c, tb.c[c] * (r + d), y, tb.s[c] * (r + d), FOAM, edge * 0.85);
      }
    }
  };
  const ribbon = (/** @type {number} */ at, /** @type {number} */ row, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ wx, /** @type {number} */ wy, /** @type {number} */ wz, /** @type {number} */ a, /** @type {number[]} */ col) => {
    put(at + row * 2, x - wx, y - wy, z - wz, col, a); put(at + row * 2 + 1, x + wx, y + wy, z + wz, col, a);
  };

  function frame(/** @type {number} */ t) {
    veil(upAt, segUp, tUp, phU, L.upperR + 0.01, L.upperLip - 0.015, L.lowerWater + 0.03, 0.15, 9, t);
    veil(lowAt, segLow, tLow, phL, L.lowerR + 0.03, L.lowerLip - 0.015, L.basinWater + 0.01, 0.08, 13, t);
    collar(ringUpAt, segUp, tUp, L.upperR + 0.17, L.lowerWater + 0.012, 0.07, t);
    collar(ringLowAt, segLow, tLow, L.lowerR + 0.1, L.basinWater + 0.012, 0.09, t);
    // the central jet: a slender column that thins and breaks into spray at the top
    const H = 0.62 + 0.06 * Math.sin(t * 2.3), y0 = L.nozzle - 0.02;
    for (let q = 0; q < 2; q++) {
      for (let row = 0; row < ROWS_J; row++) {
        const s = row / (ROWS_J - 1), w = 0.034 + 0.07 * s * s + 0.006 * Math.sin(t * 9 + row), run = 0.6 + 0.4 * Math.sin(s * 9 - t * 12);
        ribbon(plumeAt[q], row, 0, y0 + H * (1 - (1 - s) * (1 - s)), 0, q ? 0 : w, 0, q ? w : 0, clamp01((0.95 - 0.6 * s * s) * (0.8 + 0.2 * run)), mix(WATER, FOAM, 0.35 + 0.5 * s, tmp));
      }
    }
    // six small arcs from the nozzle down into the small dish
    for (let i = 0; i < arcs; i++) {
      const ca = Math.cos(arcA[i]), sa = Math.sin(arcA[i]), reach = 0.37 + 0.03 * Math.sin(t * 2.3 + i), lift = 0.85 + 0.1 * Math.sin(t * 2.3 + i * 1.7);
      for (let q = 0; q < 2; q++) {
        for (let row = 0; row < ROWS_A; row++) {
          const s = row / (ROWS_A - 1), rad = reach * s, y = L.nozzle - 0.04 + (L.upperWater - L.nozzle + 0.04) * s + lift * s * (1 - s), w = 0.026 + 0.012 * s;
          const run = 0.7 + 0.3 * Math.sin(s * 14 - t * 11 + i), tx = -sa * w, tz = ca * w;
          ribbon(arcAt[i * 2 + q], row, ca * rad, y, sa * rad, q ? tx * 0.7 : tx, q ? w * 0.7 : 0, q ? tz * 0.7 : tz, clamp01(0.95 * run * Math.min(1, 0.3 + s * 4)), mix(WATER, FOAM, 0.3 + 0.4 * run, tmp));
        }
      }
    }
    live.touch();
  }
  frame(still ? STILL_T : 0);

  // the rings come from the kit: where the lower veil lands on the basin (six places round it, one touched every so often) and the breath of wind across it
  const RS = 0.25; // the kit's rings spread about 2 m: here they are drawn a quarter as wide, so they die inside the basin (it has no radius option: reported in the PR)
  const landing = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * TAU + 0.2; return { x: Math.cos(a) * (L.lowerR - 0.05) / RS, z: Math.sin(a) * (L.lowerR - 0.05) / RS }; });
  const ripples = makeRipples({ seed: o.seed, tier: o.tier, reducedMotion: still, ambient: landing, every: 0.7, y: L.basinWater, max: 4 });
  const holder = new THREE.Group();
  holder.position.set(o.x, 0, o.z);
  holder.scale.set(RS, 1, RS);
  holder.add(ripples.object);
  if (still) ripples.update(STILL_T);
  const object = new THREE.Group();
  object.name = 'garden:water-group';
  object.add(live.mesh, holder);
  const cost = () => { let n = 0; for (const m of [live.mesh]) n += m.geometry.index ? m.geometry.index.count / 3 : 0; return Math.round(n); };
  return {
    object, ripples, tris: cost,
    update(/** @type {number} */ t) { if (still) return; frame(t); ripples.update(t); },
    dispose() { ripples.dispose(); bins.free(); },
  };
}
