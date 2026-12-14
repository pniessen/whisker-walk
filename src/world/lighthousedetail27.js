// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 27 (2026-11-29), the geese tightened into a clear V, a crab's tracks in the wet sand, rain drops catching the lamp's beam, a climber chalking up the pinnacle. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no sound, no gameplay effect, no progress.
// Drawn into the tide module's pooled Points (lighthousetide.js calls drawDetail27 each frame; fixed slots, nothing made or grown while she walks; no new drawn cell: it reuses the dot, the crab, the keeper's shape):
//   THE CRAB TRAIL  at low tide by day (1 walk in 4, calm) a crab sidles down the wet strand and leaves a double row of tiny dots behind it, then burrows in; the dots stay a while and the tide takes them.
//   THE BEAM RAIN   on a rainy night with the lamp lit, eight drops on the beam's line catch the light and glint as it sweeps round (any such night, no dice).
//   THE CLIMBER     by day (1 in 5, calm, dry) a small climber works up the pinnacle's east face hold by hold, a puff of chalk at each stop, a pair of chalk handprints left on every hold, and goes over the top.
// (Pass 26's geese: gooseSlot now stands the arms up and down from the lead, evenly, so five geese read as a V.)
// Reduced motion: the crab stands at the end of its finished trail, the drops hang on the beam, the climber rests part way up with its marks. Lite and the bare rung: none of it (all three are skipped).
// No Date and no random number: the hour comes in, the walk's seconds add to it, a hash of the room seed decides the rare ones. They can be forced ('now') for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { sst, walk, span } from './lighthousemath.js';
import { TOWER, GALLERY_Y, PINNACLE } from './lighthouseplan.js';
import { nightAt } from './lighthousenight.js';

export const D27 = Object.freeze({ solid: 22, glow: 8, solidLite: 0, glowLite: 0, trailEvery: 4, climbEvery: 5, trailRound: 60, climbRound: 56, steps: 5, drops: 8, holds: 4, strandX: 32.9, strandZ: 22.5, stride: 1.1 });
/** Whether a walk in room `seed` sees the crab's trail (1 in 4) / the climber (1 in 5). Pure. */
export const trailWalk = (/** @type {number | string | null | undefined} */ seed) => walk(seed, 113, 83, D27.trailEvery);
export const climbWalk = (/** @type {number | string | null | undefined} */ seed) => walk(seed, 127, 89, D27.climbEvery);
/** The hours of the crab trail and of the climber (0..1). Pure. */
export const trailHour = (/** @type {number} */ h) => span(h, 7, 18, 0.8);
export const climbHour = (/** @type {number} */ h) => span(h, 8.5, 17, 0.8);
/** The crab at walk second t: { k 0..steps (how many steps taken, fractional), e (0..1 seen), fade (the trail's 0..1) }. It walks 0..24 s, stands, burrows by 30 s; the trail fades from 52 s to the round's end. Pure. */
export const trailAt = (/** @type {number} */ t) => { const r = (((t % D27.trailRound) + D27.trailRound) % D27.trailRound); return { k: D27.steps * sst(r / 24), e: r < 24 ? sst(r / 2) : sst((30 - r) / 6), fade: sst((D27.trailRound - r) / 8) * (r > 1 ? 1 : 0) }; };
/** Where trail dot j lies (j 0..2*steps-1: step j>>1, the left or right foot): { x, z }. Pure. */
export const dotAt = (/** @type {number} */ j) => ({ x: D27.strandX + (j % 2 ? 0.22 : -0.22) + 0.12 * Math.sin((j >> 1) * 1.3), z: D27.strandZ + (j >> 1) * D27.stride });
/** The climber at walk second t: { u 0..1 up the face, hold (holds reached, 0..holds), chalk 0..1 (a puff just now), e (the climber seen), m (the marks seen) }. It climbs in stages, pausing at each hold. Pure. */
export const climberAt = (/** @type {number} */ t) => { const r = (((t % D27.climbRound) + D27.climbRound) % D27.climbRound); const q = Math.min(D27.holds, r / 9); const hold = Math.floor(q); const f = q - hold; const u = (hold + sst(f / 0.55)) / D27.holds; const chalk = f > 0.5 && hold < D27.holds ? Math.sin(Math.PI * Math.min(1, (f - 0.5) / 0.5)) : 0; return { u: Math.min(1, u), hold: hold + (f > 0.55 ? 1 : 0), chalk, e: sst(r / 2) * sst((38 - r) / 3), m: sst((D27.climbRound - r) / 5) }; };
/** The glint of drop k at walk second t, 0..1. Pure. */
export const glintAt = (/** @type {number} */ t, /** @type {number} */ k) => (0.5 + 0.5 * Math.sin(t * 7 + k * 2.3)) ** 3;

/** One frame of pass 27. `put` is the tide module's. Returns the glow weight. */
/** @param {{ put: (add: number, x: number, y: number, z: number, s: number, r: number, g: number, b: number, kd?: number) => void, t: number, hour: number, motion: boolean, lite: boolean, wx: { storm: number, fog: number } | null, seed: number | string | null | undefined, gy: (x: number, z: number) => number, tideLevel: number | null | undefined, view: { lit?: unknown, cam?: unknown, beam?: unknown } | null, trail: unknown, drops: unknown, climber: unknown, frozen: boolean }} a */
export function drawDetail27({ put, t, hour, motion, lite, wx, seed, gy, tideLevel, view, trail, drops, climber, frozen }) {
  let gw = 0; if (lite) return gw; const storm = wx ? wx.storm : 0; const fog = wx ? wx.fog : 0; const h24 = ((hour % 24) + 24) % 24; const calm = 1 - Math.min(1, storm * 2); const q = (/** @type {unknown} */ on, /** @type {(s: number | string | null | undefined) => boolean} */ w) => on === 'now' || (!frozen && w(seed));
  // ---- THE CRAB TRAIL on the wet strand at low tide
  const low = sst((0.5 - (tideLevel ?? 0.5)) / 0.4); const tk = trailHour(h24) * low * calm;
  if (q(trail, trailWalk) && tk > 0.3) {
    const a = motion ? trailAt(t + 2) : { k: D27.steps, e: 1, fade: 1 };
    const last = Math.max(0, Math.min(D27.steps, a.k)); const cz = D27.strandZ + (last - 0.5) * D27.stride;
    for (let j = 0; j < 2 * D27.steps; j++) { const p = dotAt(j); const on = sst(last - (j >> 1)); if (on > 0.02) put(0, p.x, gy(p.x, p.z) + 0.1, p.z, 0.2 * on * a.fade * tk, 0.3, 0.25, 0.2, KIND.dot); }
    if (a.e > 0.02) { const x = D27.strandX; put(0, x, gy(x, cz) + 0.18, cz, 0.55 * a.e * tk, 0.9, 0.38, 0.22, KIND.crab); }
  }
  // ---- THE BEAM RAIN: drops on the beam's line glint as the lamp sweeps round
  const rain = drops === 'now' ? 0.8 : Math.min(1, Math.max(0, (storm - 0.12) / 0.3)); const lit = view ? /** @type {number} */ (view.lit ?? 0) : (drops === 'now' ? 1 : 0); const nt = nightAt(h24);
  if (rain > 0.05 && lit > 0.05 && nt > 0.4) {
    const ang = view && Number.isFinite(view.beam) ? /** @type {number} */ (view.beam) : 0.6; const e = rain * Math.min(1, lit) * nt;
    for (let k = 0; k < D27.drops; k++) { const d = 5 + 4.4 * k; const side = ((k * 7) % 5 - 2) * 0.35; const x = TOWER.x + d * Math.cos(ang) - side * Math.sin(ang); const z = TOWER.z + d * Math.sin(ang) + side * Math.cos(ang); const y = GALLERY_Y + 1.4 - 0.03 * d + 0.6 * Math.sin(k * 1.9); const g = motion ? glintAt(t, k) : 0.7; put(1, x, y, z, 0.9 * (1 + 0.04 * d) * (0.3 + 0.7 * g) * e, 0.95, 0.97, 1); }
    gw += 0.03 * e;
  }
  // ---- THE CLIMBER chalking up the pinnacle's east face
  const ck = climbHour(h24) * calm * (1 - Math.min(1, fog * 1.5));
  if (q(climber, climbWalk) && ck > 0.1) {
    const a = motion ? climberAt(t + 6) : { u: 0.55, hold: 2, chalk: 0, e: 1, m: 1 }; const x = PINNACLE.x + PINNACLE.r + 0.3; const z = PINNACLE.z; const y0 = gy(x, z) + 0.9; const y1 = PINNACLE.top - 0.5; const e = a.e * ck;
    if (e > 0.02 || a.m > 0.02) {
      if (e > 0.02) put(0, x, y0 + (y1 - y0) * a.u, z, 1.3 * e, 0.16, 0.18, 0.3, KIND.keeper);
      if (a.chalk > 0.02 && e > 0.02) put(0, x + 0.3, y0 + (y1 - y0) * a.u + 0.4 + 0.5 * a.chalk, z, (0.4 + 0.5 * a.chalk) * (1 - 0.4 * a.chalk) * e, 0.97, 0.97, 0.95, KIND.dot);
      for (let h = 0; h < D27.holds; h++) if (h < a.hold) { const hy = y0 + (y1 - y0) * ((h + 0.7) / D27.holds); for (const sd of [-1, 1]) put(0, x + 0.12, hy + 0.08 * sd, z + 0.26 * sd, 0.3 * a.m * ck, 0.96, 0.96, 0.92, KIND.dot); }
    }
  }
  return gw;
}
