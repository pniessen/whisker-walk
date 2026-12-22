// =============================================================================
// THE REEF, beauty pass "rock and bark": the texture of what stands there. One lazy-stage file (reefstagestory.js hands it to reef.js), poured into the Reef's own lit "paint" mesh (NO new draw call),
// no collider, no light, nothing that moves (so reduced motion has nothing to hold: it is the same still frame). Biggest first, what fills the picture from the path:
//   * the Glow Cave's walls, tall rock pillars, gain bedded rock: layers of tilted strata with ledges between them, pale limestone and darker bands, and a dark crevice under every ledge;
//   * the thirteen rock clumps of the seabed get the same layered rock, a green algae film on the ledges and the top, and pink coralline crust on some;
//   * the galleon's hull (its two long sides) gains planking: strakes laid proud of the wall in alternating weathering, silvered and bleached high up, slimed green low
//     down, with some boards gone, so the box walls read as old timber and not as painted blocks.
// Every piece stands on the rock or wall that is already there (the colliders stay exactly where they are) and sits in the sand; none is on a path or a job spot.
// Seeded only (reefhash.js hash01 of the plan's own numbers; no Math.random, no clock, no date): the same every time. Lite rung: nothing. Low rung: half (every other group).
// The plan (rockBarkPlan) is pure data; the drawing (rockBarkGeometry) turns it into one flat-shaded, vertex-coloured geometry. docs/superpowers/plans/2026-11-26-reef.md.
// =============================================================================

import * as THREE from 'three';
import * as P from './reefplan.js';
import * as D from './reefdeep.js';
import * as W from './reefwreckplan.js';
import { hash01 } from './reefhash.js';

export const RB = Object.freeze({ maxTris: 2500, lowShare: 0.6, segs: 7 });
const TRIS = Object.freeze({ mass: 77, pillar: 133, spire: 77, strake: 10 });

const STONES = Object.freeze([0x8fa3a0, 0x8da59a, 0x93a1ad, 0xa0a496, 0x86a0a4]);
const DARK = 0x4f656a, ALGAE = 0x5f8f62, CORALLINE = 0xb9708e;
const WOODS = Object.freeze([0x8a6a46, 0x7d5f40, 0x96764f, 0x72593b]);
const SILVER = 0xa49f90, SLIME = 0x66794f;

/** The six rocks behind the Glow Cave's walls: [x, z, r, h], the numbers reefdeepparts.js draws them with. */
const BACK = Object.freeze([[-41.4, -41, 1.5, 3.6], [-44, -41.2, 1.4, 3.2], [-41.4, -33, 1.4, 3.2], [-44, -33, 1.3, 3.0], [-47, -39.6, 1.5, 3.4], [-47, -34.6, 1.4, 3.0]]);

/** @typedef {{ t: 'mass' | 'pillar' | 'spire' | 'strake', g: number, x: number, z: number, a: number, b: number, c: number, yaw: number, lean: number, hex: number, seed: number, d?: number, y?: number, side?: number, coral?: boolean }} Piece */

/** The plan: every piece, grouped (g) so that the low rung can keep every other group. */
export function rockBarkPlan() {
  /** @type {Piece[]} */ const out = [];
  let tris = 0;
  const put = (/** @type {Omit<Piece, 'g'>} */ p, /** @type {number} */ g) => { out.push({ ...p, g }); tris += TRIS[p.t]; };
  const room = (/** @type {number} */ n) => tris + n <= RB.maxTris;

  // ---- the Glow Cave's walls: the biggest rock in the place ------------------------------------------------------------------------
  D.WALLS.forEach((w, i) => {
    const lean = w.z < D.GLOW.floorZ ? 0.12 : w.z > D.GLOW.floorZ ? -0.12 : 0; // the walls lean in toward the cleft, as the old pillars do
    if (room(TRIS.pillar)) put({ t: 'pillar', x: w.x, z: w.z, a: w.r * 1.32, b: w.h - 0.02, c: w.r * 1.22, yaw: i * 1.1, lean, hex: STONES[i % 5], seed: 300 + i }, i);
  });

  // the outcrop behind the walls (reefdeepparts.js draws these six), so the cleft is bedded rock all round
  BACK.forEach(([x, z, r, h], i) => { if (room(TRIS.spire)) put({ t: 'spire', x, z, a: r * 1.3, b: h - 0.02, c: r * 1.2, yaw: x, lean: 0, hex: STONES[(i + 2) % 5], seed: 400 + i }, 10 + i); });

  // ---- the seabed's rock clumps: the big ones, the ones the path shows ----------------------------------------------------------------
  P.scatterCoral().filter((k) => k.kind === 'rock').forEach((k, i) => {
    if (k.s < 0.97) return;
    if (room(TRIS.mass)) put({ t: 'mass', x: k.x, z: k.z, a: k.s * 0.99, b: k.s * 0.92, c: k.s * 0.99, yaw: k.yaw, lean: 0, hex: STONES[(i + 2) % 5], seed: 100 + i, coral: hash01(i, 77) < 0.4 }, 20 + i);
  });

  // ---- the galleon: strakes in courses on the stern wall (the biggest timber face) and on the low rail's outer side ----------------------------
  for (const side of [2, 1]) {
    for (let course = 0; course < 13; course++) {
      const lo = side === 2 ? -2.9 : -7.7, hi = side === 2 ? 2.9 : 3.4;
      let u = lo + hash01(course * 5 + side, 41) * 1.0;
      let n = 0;
      while (u < hi - 0.5) {
        const len = 1.2 + Math.floor(hash01(course * 31 + n * 7 + side, 42) * 3) * 0.7;
        const u1 = Math.min(hi, u + len);
        const gone = hash01(course * 13 + n + side * 3, 43) < 0.07;
        const clear = side === 2 || ((u1 <= W.BREACH.u0 - 0.05 || u >= W.BREACH.u1 + 0.05) && (u1 <= W.BOARDING.u0 - 0.05 || u >= W.BOARDING.u1 + 0.05)); // never across the breach or the boarding gap
        if (!gone && clear && u1 - u > 0.5 && room(TRIS.strake)) {
          put({ t: 'strake', x: (u + u1) / 2, z: 0, a: u1 - u, b: 0.24, c: 0.08 + hash01(course + n * 3, 44) * 0.07, yaw: 0, lean: 0, hex: WOODS[Math.floor(hash01(course * 3 + n, 45) * 4)], seed: 500 + course * 20 + n + side * 300, y: course, side }, 60 + course);
        }
        u = u1 + 0.03 + hash01(course + n, 46) * 0.08;
        n++;
      }
    }
  }
  return Object.freeze(out.map((p) => Object.freeze(p)));
}

export const planTris = (/** @type {readonly Piece[]} */ plan) => plan.reduce((n, p) => n + TRIS[p.t], 0);
/** The pieces a tier draws: all, every other group on the low rung (about half the triangles), none on the lite rung. */
export function piecesFor(/** @type {readonly Piece[]} */ plan, /** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (tier && (tier.bare === true || tier.name === 'lite' || tier.shadows === false || (tier.rung ?? 0) >= 4)) return [];
  if (tier && (tier.name === 'low' || (tier.rung ?? 0) >= 3)) return plan.filter((p) => p.g % 2 === 0);
  return plan;
}

const _a = new THREE.Color(), _b = new THREE.Color();
const mix = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ t, /** @type {THREE.Color} */ out) => out.setHex(x).lerp(_b.setHex(y), t);

/** The layered rock: rings stacked in strata (each a vertical face, then a ledge up to the next), the radius jittered per layer, the beds tilted; a domed top. */
function pushMass(/** @type {Piece} */ p, /** @type {number[]} */ pos, /** @type {number[]} */ col, /** @type {number} */ strata, /** @type {number} */ pillar) {
  const S = RB.segs;
  const gy = P.reefY(p.x, p.z);
  const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw), cl = Math.cos(p.lean), sl = Math.sin(p.lean);
  const tiltDir = hash01(p.seed, 1) * 6.283, tilt = 0.06 + 0.1 * hash01(p.seed, 2);
  const H = p.b, base = pillar ? -0.25 : -0.12;
  const env = (/** @type {number} */ t) => pillar ? Math.max(0.55, (1 - Math.abs(2 * t - 1) ** 2.2) ** (1 / 2.2)) : Math.max(0.36, (1 - t ** 2.4) ** (1 / 2.4));
  /** @type {number[][]} */ const rings = []; // per ring: S points, then y and the layer
  const f = [];
  for (let k = 0; k < strata; k++) f.push(0.93 + 0.2 * hash01(p.seed, 10 + k));
  const aj = Array.from({ length: S }, (_, i) => (i + (hash01(p.seed, 20 + i) - 0.5) * 0.5) / S * 6.2832);
  for (let k = 0; k < strata; k++) {
    for (const edge of [0, 1]) {
      const t = (k + edge) / strata;
      const ring = [];
      for (let i = 0; i < S; i++) {
        const rj = 1.03 + (hash01(p.seed * 7 + k, 30 + i) - 0.5) * 0.1;
        const r = env(t) * f[k] * rj;
        let x = Math.cos(aj[i]) * p.a * r, z = Math.sin(aj[i]) * p.c * r;
        let y = base + t * (H - base) + tilt * (x * Math.cos(tiltDir) + z * Math.sin(tiltDir)) * (pillar ? 0.5 : 1);
        // a little lean (the pillars) and the turn, then to the world
        const y1 = y * cl - z * sl, z1 = y * sl + z * cl;
        const xw = x * cy + z1 * sy, zw = -x * sy + z1 * cy;
        ring.push(p.x + xw, Math.max(gy - 0.3, gy + y1), p.z + zw);
      }
      rings.push(ring);
    }
  }
  const apex = [p.x, 0, p.z];
  { // the dome's middle: a little above the top ring's mean
    const top = rings[rings.length - 1];
    let mx = 0, my = 0, mz = 0;
    for (let i = 0; i < S; i++) { mx += top[i * 3]; my += top[i * 3 + 1]; mz += top[i * 3 + 2]; }
    apex[0] = mx / S; apex[1] = my / S + (pillar ? 0.12 : 0.1 * p.b); apex[2] = mz / S;
  }
  const tri = (/** @type {number[]} */ A, /** @type {number[]} */ B, /** @type {number[]} */ C, /** @type {THREE.Color} */ c, /** @type {number} */ j) => {
    pos.push(A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2]);
    const k = 0.93 + 0.14 * hash01(Math.round((A[0] + B[0] + C[0]) * 40), Math.round((A[1] + B[1] + C[1]) * 40) + j);
    for (let v = 0; v < 3; v++) col.push(c.r * k, c.g * k, c.b * k);
  };
  const pt = (/** @type {number[]} */ r, /** @type {number} */ i) => [r[(i % S) * 3], r[(i % S) * 3 + 1], r[(i % S) * 3 + 2]];
  const c = new THREE.Color();
  const bandTone = (/** @type {number} */ k) => { mix(p.hex, k % 2 ? 0xe2e4d0 : DARK, k % 2 ? 0.5 : 0.6, c); return c; };
  for (let r = 0; r + 1 < rings.length; r++) {
    const k = Math.floor(r / 2), ledge = r % 2 === 1; // ring pair (2k, 2k+1) is a face; (2k+1, 2k+2) is a ledge
    const lo = rings[r], hi = rings[r + 1];
    for (let i = 0; i < S; i++) {
      const A = pt(lo, i), B = pt(lo, i + 1), C = pt(hi, i + 1), E = pt(hi, i);
      if (ledge) {
        const over = f[k + 1] > f[k]; // the upper layer juts out: the ledge is a dark crevice, and faces down
        const lit = 0.5 + 0.5 * hash01(p.seed + i, 50 + k);
        mix(p.hex, ALGAE, over ? 0 : 0.4 + 0.3 * lit, c);
        if (over) c.multiplyScalar(0.55);
        else if (p.coral && i % 3 === 0) mix(p.hex, CORALLINE, 0.55, c);
        else if (hash01(p.seed + i, 55 + k) < 0.3) _a.setHex(0xd4cdb4), c.lerp(_a, 0.25); // pale sediment on a shelf
      } else {
        bandTone(k);
        const low = 1 - Math.min(1, ((A[1] - gy) + 0.2) / (pillar ? 1.6 : 0.6)); // slimed and dark toward the sand
        if (low > 0) c.lerp(_a.setHex(0x4d6d58), 0.45 * low * (0.6 + 0.4 * hash01(p.seed + i, 60)));
        if (hash01(p.seed + i, 61 + k) < 0.14) c.lerp(_a.setHex(0xd7d2c0), 0.28); // a bleached stain
      }
      const keep = c.clone();
      tri(A, C, B, keep, 0); tri(A, E, C, keep, 1);
    }
  }
  const top = rings[rings.length - 1];
  for (let i = 0; i < S; i++) {
    mix(p.hex, ALGAE, 0.5 + 0.2 * hash01(p.seed + i, 70), c);
    if (p.coral && i % 2 === 0) mix(p.hex, CORALLINE, 0.55, c);
    tri(pt(top, i + 1), pt(top, i), apex, c, 2);
  }
}

/** A plank laid on the hull: front, top, bottom and both ends (the back is against the wall). Side 1: the low rail's outer face (south); side 2: the stern wall's outer face. */
function pushStrake(/** @type {Piece} */ p, /** @type {number[]} */ pos, /** @type {number[]} */ col) {
  const side = p.side ?? 1, course = p.y ?? 0;
  const X = W.WRECK.x, Z = W.WRECK.z;
  const stern = side === 2;
  const base = stern ? W.baseY(X - 8, Z + p.x) : W.baseY(X + p.x, Z + 3.05);
  const roof = W.cabinCeilY();
  const top = stern ? roof + 0.5 : (p.x + p.a / 2 < W.CABIN.u1 ? roof : base + W.WRECK.rail);
  const y0 = base + 0.12 + course * 0.3;
  if (y0 + p.b > top - 0.05) return;
  if (stern && [-1.9, 0, 1.9].some((wv) => Math.abs(p.x - wv) < p.a / 2 + 0.4 && y0 + p.b > base + 1.85 && y0 < base + 2.7)) return; // the three windows stay clear
  const g = new THREE.BoxGeometry(stern ? p.c : p.a, p.b, stern ? p.a : p.c).toNonIndexed();
  const q = g.attributes.position;
  _a.setHex(p.hex);
  if (course < 2) _a.lerp(_b.setHex(SLIME), 0.45 - course * 0.2); // slimed green near the sand
  else if (course >= 5) _a.lerp(_b.setHex(SILVER), 0.1 + 0.2 * (course / 12)); // silvered, bleached by the light up high
  // Box faces: 0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z. The back (against the wall) is left out.
  const faces = stern ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4];
  const cx = stern ? X - 8.02 - p.c / 2 : X + p.x, cz = stern ? Z + p.x : Z + 3.05 + p.c / 2;
  for (const f of faces) {
    for (let t = 0; t < 6; t++) {
      const idx = f * 6 + t;
      pos.push(cx + q.getX(idx), y0 + p.b / 2 + q.getY(idx), cz + q.getZ(idx));
      const k = (f === 2 ? 1.15 : f === 3 ? 0.5 : 1) * (0.9 + 0.2 * hash01(p.seed, 8 + f));
      col.push(_a.r * k, _a.g * k, _a.b * k);
    }
  }
  g.dispose();
}

/** Turns pieces into one flat-shaded, vertex-coloured geometry (non-indexed). */
export function rockBarkGeometry(/** @type {readonly Piece[]} */ pieces) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  for (const p of pieces) {
    if (p.t === 'mass') pushMass(p, pos, col, 3, 0);
    else if (p.t === 'spire') pushMass(p, pos, col, 3, 1);
    else if (p.t === 'pillar') pushMass(p, pos, col, 5, 1);
    else pushStrake(p, pos, col);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}

/** The pass: pours its triangles into the Reef's own lit 'paint' bucket (one merged mesh already: NO new draw call). Nothing on the lite rung. Returns the triangle count. `quality` is the walk's tier object or name. */
export function drawReefRockBark(/** @type {{ put: (key: string, mat: THREE.Material, geo: THREE.BufferGeometry, o?: { noCast?: boolean }) => unknown }} */ kit, /** @type {{ paint: THREE.Material }} */ M, /** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | string | null | undefined} */ tier = null) {
  const t = typeof tier === 'string' ? { name: tier } : tier;
  const pieces = piecesFor(rockBarkPlan(), t);
  if (!pieces.length) return 0;
  const geo = rockBarkGeometry(pieces);
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2)); // (the kit's pieces all carry a uv, so they merge)
  kit.put('paint', M.paint, geo);
  return geo.attributes.position.count / 3;
}
