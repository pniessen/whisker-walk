// =============================================================================
// WIND RIPPLES IN THE DRY SAND (first-view beauty pass). The wide dry beach beside
// the boardwalk was one unbroken sheet of sand. Where the wind off the sea works a
// dry beach it leaves ripples: low crests that run square to the wind (here
// north-south, the wind is from the east), in loose drifts of a handful side by side,
// each a few metres long and tapering away at both ends, with bare sand between
// the drifts. Each ripple here is one slim tapering sliver, a few per cent darker
// than the sand and with the SAME factor in red, green and blue (so it is sand-coloured
// shade, never a stain): 6 triangles, flat, a hair above the ground, merged into the
// seasideSandwork mesh (no draw call of its own, no collider, nothing in the shadow
// pass). Seeded (its own mulberry32 stream, no Math.random), kept off every prop,
// spot, the pier, the boardwalk and the painted castles' moats.
// `rippleParts(part, rank)`: rank 2 all, rank 1 half the drifts, rank 0 none (LITE).
// =============================================================================
import * as THREE from 'three';
import { mulberry32, seedFromCode } from '../rng.js';
import { sandFree } from './seasidebeauty.js';

export const RIPPLE_DRIFTS = 7;
export const RIPPLE_PER_DRIFT_MAX = 7;
export const RIPPLE_Y = 0.007;
/** 0.9 of the beach's own sand (0xdcc28e) in all three channels */
export const RIPPLE_HEX = 0xc6af80;
const ZONE = Object.freeze({ minX: -12, maxX: 15.4, minZ: 3, maxZ: 43 });

/** beachdress.js BEACH_SPOTS (its painted towel, umbrella and two moated castles), copied here because importing it closes an import cycle; the contract test pins them equal */
export const PAINTED_SPOTS = Object.freeze([[12.5, 39.5], [11.2, 40.6], [9.5, 28], [13.8, 4.5]]);
const clear = (/** @type {number} */ x, /** @type {number} */ z) => sandFree(x, z, 0.5)
  && PAINTED_SPOTS.every((s) => Math.hypot(x - s[0], z - s[1]) > 2.2);

/**
 * One sliver: a centre line from (x, z0) to (x + lean, z1), width tapering to nothing at both ends.
 * @param {number} x @param {number} z0 @param {number} len @param {number} lean @param {number} w
 */
function sliver(x, z0, len, lean, w) {
  const N = 4;
  /** @type {number[][]} */ const L = [];
  /** @type {number[][]} */ const R = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const half = (i === 0 || i === N ? 0 : w * 0.5 * Math.sin(Math.PI * t) ** 0.6);
    const cx = x + lean * t + 0.05 * Math.sin(t * 5 + x);
    const z = z0 + len * t;
    L.push([cx - half, z]); R.push([cx + half, z]);
  }
  /** @type {number[]} */ const pos = [];
  /** @type {number[][][]} */ const tris = [];
  for (let i = 0; i < N; i++) {
    if (i === 0) tris.push([L[0], R[1], L[1]]);
    else if (i === N - 1) tris.push([L[i], R[i], L[N]]);
    else { tris.push([L[i], R[i], R[i + 1]]); tris.push([L[i], R[i + 1], L[i + 1]]); }
  }
  for (const [a, b, c] of tris) {
    // wound so the face looks up (+y)
    const up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) >= 0;
    for (const p of up ? [a, b, c] : [a, c, b]) pos.push(p[0], RIPPLE_Y, p[1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * @param {(geo: THREE.BufferGeometry, hex: number) => THREE.BufferGeometry} part
 * @param {number} [rank] 2 all, 1 half the drifts, 0 none
 */
export function rippleParts(part, rank = 2) {
  /** @type {THREE.BufferGeometry[]} */
  const out = [];
  if (rank <= 0) return out;
  const rnd = mulberry32(seedFromCode('seaside-ripples'));
  const drifts = rank >= 2 ? RIPPLE_DRIFTS : RIPPLE_DRIFTS / 2;
  for (let d = 0; d < RIPPLE_DRIFTS; d++) {
    // the stream is always drawn in full, so LOW's drifts are the first of HIGH's, not another layout
    const cx = 1 + 12.5 * rnd(); // the drifts lie where the walk sees the beach: the near, open sand beside the boardwalk
    const cz = 6 + 36 * rnd();
    const n = 4 + Math.floor(rnd() * (RIPPLE_PER_DRIFT_MAX - 3));
    const spacing = 0.6 + 0.3 * rnd();
    const lean = (rnd() - 0.5) * 0.9;
    for (let i = 0; i < n; i++) {
      const len = 1.6 + 2.6 * rnd();
      const x = cx + (i - n / 2) * spacing + (rnd() - 0.5) * 0.15;
      const z0 = cz - len / 2 + (rnd() - 0.5) * 1.2;
      const w = 0.2 + 0.12 * rnd();
      const ok = [0, 0.25, 0.5, 0.75, 1].every((t) => {
        const px = x + lean * len / 3 * t; const pz = z0 + len * t;
        return px > ZONE.minX && px < ZONE.maxX + 0.6 && pz > ZONE.minZ && pz < ZONE.maxZ && clear(px, pz);
      });
      if (ok && d < drifts) out.push(part(sliver(x, z0, len, lean * len / 3, w), RIPPLE_HEX));
    }
  }
  return out;
}
