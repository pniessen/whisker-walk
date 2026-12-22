// =============================================================================
// DUNE OASIS, BEAUTY PASS: THE GROUND (the plan). Where the sand's own detail goes: wind-ripple ridges on the open sand, the caravan's hoof prints along the trodden tracks, plates of dried mud
// on the pool's shore, dry fronds fallen under the palms, and small sandstone stones round the rocks, the tracks and the gate. Pure and seeded (hash01, no random number, no clock):
// the same numbers every time. Everything is kept off the tracks (prints excepted: they are the tracks' own), the colliders, the pool, the slide's runs, the camp and court floors and the places of interest.
// What really lies together in a hot sand desert with an oasis: wind ripples on loose sand, hoof prints on the caravan way, cracked dry mud where the water has drawn back, date-palm fronds dropped under the
// palms, and weathered sandstone fragments that the wind has left at the foot of the outcrops (a "lag" of stones too heavy for the wind to move).
// =============================================================================
import { hash01 } from './hashmath.js';
import * as P from './dunesplan.js';
import { TRACKS, trackDist } from './dunesground.js';
import { runDist, boardColliders } from './dunesboardplan.js';

const TAU = Math.PI * 2;
const B = P.DUNES_BOUNDS;
/** Triangle shares of the 2,500-triangle budget on the high rung (the stones are 12 each). */
export const GRIT_BUDGET = Object.freeze({ ridges: 1150, prints: 300, plates: 200, fronds: 140, stones: 56 });
/** @type {readonly { x: number, z: number, r: number }[]} */
const SOLIDS = Object.freeze([...P.dunesColliders(), ...boardColliders()].map((c) => Object.freeze({ x: c.x, z: c.z, r: c.r })));

/** A seeded stream: next() in [0, 1). */
function stream(/** @type {number} */ seed) { let i = 0; return () => hash01(i++, seed, 11); }

/** Is (x, z) free ground for loose things of radius `r`: inside the walk, off the tracks, colliders, pool, slide, camp and court floors, spawn and the places of interest? */
export function clearAt(/** @type {number} */ x, /** @type {number} */ z, r = 0.2, onTrack = false) {
  if (x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2) return false;
  if (P.inPool(x, z, 0.5 + r)) return false;
  if (!onTrack && trackDist(x, z) < 1.2 + r) return false;
  if (runDist(x, z) < 3 + r) return false;
  if (Math.hypot(x - P.CAMP.x, z - P.CAMP.z) < P.CAMP.r + 1) return false;
  if (Math.hypot(x - P.COURT.x, z - P.COURT.z) < P.COURT.r + 0.5) return false;
  if (Math.hypot(x - P.GATE.x, z - P.GATE.z) < 5.5) return false;
  if (Math.hypot(x - P.DUNES_SPAWN.x, z - P.DUNES_SPAWN.z) < 3) return false;
  if (P.DUNES_POIS.some((p) => Math.hypot(x - p.x, z - p.z) < 2.5)) return false;
  return !SOLIDS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.1);
}

/** @typedef {{ x: number, z: number }} Pt */
/** Wind-ripple ridges: patches of long, wavering crests across the wind (north to south). Each ridge is a list of points, 1.5 m apart, tapering to nothing at both ends. */
export function ridges() {
  const rng = stream(0x71b1);
  /** @type {Pt[][]} */ const out = [];
  let tris = 0; let guard = 0;
  while (tris < GRIT_BUDGET.ridges - 40 && guard++ < 400) {
    let cx = B.minX + 6 + rng() * (B.maxX - B.minX - 12);
    let cz = B.minZ + 6 + rng() * (B.maxZ - B.minZ - 12);
    if (out.length < 90 && guard % 4 !== 0) { // most of the patches lie beside the tracks, where she walks and looks
      const line = TRACKS[Math.floor(rng() * TRACKS.length)]; const j = Math.floor(rng() * (line.length - 1)); const t = rng(); const side = rng() < 0.5 ? -1 : 1;
      cx = line[j][0] + (line[j + 1][0] - line[j][0]) * t + side * (3.4 + rng() * 3); cz = line[j][1] + (line[j + 1][1] - line[j][1]) * t + (rng() - 0.5) * 3;
    }
    const n = 9 + Math.floor(rng() * 4); // ridges in this patch
    const sp = 0.78 + rng() * 0.12;
    const phase = rng() * TAU;
    for (let k = 0; k < n && tris < GRIT_BUDGET.ridges - 40; k++) {
      const x0 = cx + (k - n / 2) * sp + (rng() - 0.5) * 0.18;
      const len = 4.5 + rng() * 4.5 - Math.abs(k - n / 2) * 0.35; // the patch is a lens: the outer ridges are shorter
      if (len < 2.5) continue;
      const z0 = cz - len / 2 + (rng() - 0.5) * 1.2;
      const m = Math.max(3, Math.round(len / 1.5) + 1);
      /** @type {Pt[]} */ const line = [];
      for (let i = 0; i < m; i++) {
        const z = z0 + (len * i) / (m - 1);
        line.push({ x: x0 + 0.34 * Math.sin(z * 0.42 + phase + k * 0.35) + 0.12 * Math.sin(z * 1.3 + k), z });
      }
      if (!line.every((p) => clearAt(p.x, p.z, 0.3))) continue;
      out.push(line);
      tris += (m - 1) * 4;
    }
  }
  return out;
}

/** Hoof prints of the caravan along the trodden tracks: left and right in turn, the way a walking camel puts them. x, z, yaw (the way the camel was going), size. */
export function prints() {
  /** @type {{ x: number, z: number, yaw: number, s: number }[]} */ const out = [];
  let side = 1; let n = 0;
  for (const line of TRACKS) {
    let carry = 0;
    for (let i = 0; i < line.length - 1; i++) {
      const [ax, az] = line[i]; const [bx, bz] = line[i + 1];
      const len = Math.hypot(bx - ax, bz - az); const dx = (bx - ax) / len; const dz = (bz - az) / len;
      for (let s = carry; s < len; s += 1.7) {
        side = -side;
        const j = hash01(n, 3, 5) - 0.5;
        const x = ax + dx * s - dz * side * (0.5 + j * 0.2); const z = az + dz * s + dx * side * (0.5 + j * 0.2);
        const yaw = Math.atan2(dx, dz) + j * 0.3; // (the print's long side lies along the walk)
        if (!P.inPool(x, z, 0.8) && Math.hypot(x - P.COURT.x, z - P.COURT.z) > 2.5 && Math.hypot(x - P.CAMP.x, z - P.CAMP.z) > 3 && SOLIDS.every((c) => Math.hypot(x - c.x, z - c.z) > c.r + 0.3)) {
          out.push({ x, z, yaw, s: 0.9 + hash01(n, 7, 1) * 0.3 });
          n++;
        }
        carry = s + 1.7 - len;
      }
      carry = Math.max(0, carry);
    }
  }
  return out.slice(0, Math.floor(GRIT_BUDGET.prints / 5));
}

/** Plates of dried mud round the pool's shore, where the water has drawn back: x, z, radius, turn, and a few angles for the corners. Not on the open beach the walk comes down by. */
export function plates() {
  /** @type {{ x: number, z: number, r: number, turn: number }[]} */ const out = [];
  const step = 0.95;
  for (let gx = -12; gx <= 12; gx += step) {
    for (let gz = -9; gz <= 9; gz += step) {
      const k = /** @type {number} */ (out.length + gx * 7 + gz * 13);
      const x = /** @type {number} */ (P.POOL.x + gx + (hash01(k, 1, 2) - 0.5) * 0.5); const z = P.POOL.z + gz + (hash01(k, 3, 4) - 0.5) * 0.5;
      const d = P.POOL.rx > 0 ? edge(x, z) : 0; // metres out from the water's edge
      if (d < 0.35 || d > 1.9 || P.inPool(x, z, 0.3)) continue;
      if (hash01(k, 5, 6) < 0.18 + 0.3 * (d / 1.9)) continue; // thinning out away from the water
      if (SOLIDS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.2)) continue;
      if (trackDist(x, z) < 0.6) continue;
      out.push({ x, z, r: 0.34 + hash01(k, 7, 8) * 0.12, turn: hash01(k, 9, 1) * TAU });
    }
  }
  return out.slice(0, Math.floor(GRIT_BUDGET.plates / 3));
}
/** Distance outside the pool's water edge, roughly (the ellipse's own scale). */
function edge(/** @type {number} */ x, /** @type {number} */ z) {
  const c = Math.cos(P.POOL.yaw); const s = Math.sin(P.POOL.yaw);
  const u = ((x - P.POOL.x) * c + (z - P.POOL.z) * s) / P.POOL.rx; const v = (-(x - P.POOL.x) * s + (z - P.POOL.z) * c) / P.POOL.rz;
  return (Math.hypot(u, v) - 1) * Math.min(P.POOL.rx, P.POOL.rz);
}

/** Dry date-palm fronds fallen on the sand under the palms: x, z, yaw, length. */
export function fronds() {
  /** @type {{ x: number, z: number, yaw: number, len: number }[]} */ const out = [];
  P.PALMS.forEach((p, i) => {
    for (let k = 0; k < 3; k++) {
      const a = hash01(i, k, 21) * TAU; const d = 0.9 + hash01(i, k, 22) * 1.5;
      const x = p.x + Math.cos(a) * d; const z = p.z + Math.sin(a) * d;
      if (P.inPool(x, z, 0.2) || Math.hypot(x - P.COURT.x, z - P.COURT.z) < 1.5 || x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2) continue;
      if (SOLIDS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.2)) continue;
      out.push({ x, z, yaw: a + (hash01(i, k, 23) - 0.5) * 0.8, len: 1.1 + hash01(i, k, 24) * 0.7 });
    }
  });
  return out.slice(0, Math.floor(GRIT_BUDGET.fronds / 4));
}

/** Sandstone fragments: a skirt round each rock, a strew beside the tracks, a lag of them on the gate's apron and a few on the pool's shore. x, z, size (the radius, m), yaw, tint index. */
export function stones() {
  /** @type {{ x: number, z: number, s: number, yaw: number, tint: number }[]} */ const out = [];
  const add = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ k) => {
    if (clearAt(x, z, s)) out.push({ x, z, s, yaw: hash01(k, 4, 4) * TAU, tint: Math.floor(hash01(k, 5, 5) * 6) });
  };
  let k = 0;
  for (const r of P.ROCKS) {
    const m = r.s >= 1.5 ? 6 : 4;
    for (let i = 0; i < m; i++, k++) { const a = hash01(k, 1, 1) * TAU; const d = r.s * (r.s >= 0.9 ? 0.8 : 0.5) + 0.45 + hash01(k, 2, 2) * 1.5; add(r.x + Math.cos(a) * d, r.z + Math.sin(a) * d, 0.12 + hash01(k, 3, 3) * 0.16, k); }
  }
  for (let i = 0; i < 22; i++, k++) { // beside the tracks
    const line = TRACKS[i % TRACKS.length]; const j = Math.floor(hash01(k, 6, 6) * (line.length - 1)); const t = hash01(k, 7, 7);
    const x = line[j][0] + (line[j + 1][0] - line[j][0]) * t; const z = line[j][1] + (line[j + 1][1] - line[j][1]) * t;
    const a = hash01(k, 8, 8) * TAU; const d = 1.5 + hash01(k, 9, 9) * 2.2;
    add(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.1 + hash01(k, 3, 3) * 0.14, k);
  }
  for (let i = 0; i < 16; i++, k++) { const a = hash01(k, 1, 2) * TAU; const d = 6.5 + hash01(k, 2, 3) * 5; add(P.GATE.x + Math.cos(a) * d, P.GATE.z + Math.sin(a) * d * 0.8 + 3, 0.1 + hash01(k, 3, 4) * 0.16, k); }
  for (let i = 0; i < 10; i++, k++) { const [x, z] = P.shore(hash01(k, 1, 3) * TAU, 1.4 + hash01(k, 2, 4) * 2.4); add(x, z, 0.1 + hash01(k, 3, 5) * 0.12, k); }
  return out.slice(0, GRIT_BUDGET.stones);
}
