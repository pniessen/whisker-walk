// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 23 (2026-11-29), a cat's footprints in the wet sand, swallows over the lawn, far heat lightning. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no sound, no gameplay effect, no progress.
// Drawn into the tide module's pooled Points (lighthousetide.js calls drawDetail23 each frame; fixed slots, nothing made or grown while she walks):
//   THE PRINTS      at low tide by day (1 walk in 3) a trail of small paw prints crosses the wet strand; the sea licks the lowest two now and then, and the rising tide takes the lot.
//   THE SWALLOWS    in spring and summer by day (1 in 4, calm, dry) two swallows swoop and loop low over the lawn.
//   HEAT LIGHTNING  on a calm summer night (1 in 4) a far thunderhead stands on the east horizon and flashes silently inside, two or three times in a spell, then is dark a while.
// Reduced motion: the prints stand, the swallows are held mid-air, the cloud hangs with a soft steady glow. Lite: none of it.
// No Date and no random number: the hour comes in, the walk's seconds add to it, a hash of the room seed decides the rare ones. They can be forced ('now') for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { sst, hash, walk, span } from './lighthousemath.js';

export const D23 = Object.freeze({ solid: 9, glow: 2, solidLite: 0, glowLite: 0, printEvery: 3, swallowEvery: 4, heatEvery: 4, prints: 6, cloudX: 92, cloudY: 12, cloudZ: -12, round: 16 });
const STRAND = Object.freeze({ x: 32.6, z0: 11, step: 1.7 });
const LAWN = Object.freeze({ x: -14, z: 4 });

/** Whether a walk in room `seed` sees the cat's prints (1 in 3) / the swallows (1 in 4) / the heat lightning (1 in 4). Pure. */
/** @param {number | string | null | undefined} seed */
export const printWalk = (seed) => walk(seed, 61, 31, D23.printEvery);
/** @param {number | string | null | undefined} seed */
export const swallowWalk = (seed) => walk(seed, 67, 37, D23.swallowEvery);
/** @param {number | string | null | undefined} seed */
export const heatWalk = (seed) => walk(seed, 71, 41, D23.heatEvery);
/** The hours of the prints and swallows by day (0..1) and of the heat lightning's night (0..1). Pure. */
/** @param {number} h */
export const printHour = (h) => span(h, 6.5, 19, 0.8);
/** @param {number} h */
export const swallowHour = (h) => span(h, 7, 18.5, 0.7);
/** @param {number} h */
export const heatHour = (h) => { const x = ((h % 24) + 24) % 24; return x >= 19 ? sst((x - 19) / 0.7) : x < 3 ? sst((3 - x) / 0.7) : 0; };
/** @param {number} u */
const pulse = (u) => (u <= 0 || u >= 1 ? 0 : u < 0.15 ? u / 0.15 : (1 - u) / 0.85) ** 2;
/** The flash inside the far cloud at walk second t, 0..1: two or three quick pulses, then quiet for the rest of the round. Pure. */
/** @param {number} t */
export const flashAt = (t) => { const r = (((t % D23.round) + D23.round) % D23.round); return Math.min(1, pulse((r - 1.5) / 0.5) + 0.6 * pulse((r - 2.1) / 0.4) + 0.85 * pulse((r - 5) / 0.6) + 0.5 * pulse((r - 5.7) / 0.35)); };
/** Where a print lies, k from 0: { x, z } (the paws alternate either side of a line down the strand). Pure. */
/** @param {number} k */
export const printAt = (k) => ({ x: STRAND.x + 0.4 * Math.sin(k * 0.9) + (k % 2 ? 0.22 : -0.22), z: STRAND.z0 + k * STRAND.step });

/** One frame of pass 23. `put` is the tide module's; `st` its state. Returns the glow weight. */
/** @param {{ put: (slot: number, x: number, y: number, z: number, s: number, r: number, g: number, b: number, kind?: number) => void, st: Record<string, unknown>, t: number, hour: number, motion: boolean, lite: boolean, wx?: { storm: number, fog: number } | null, seed: number | string | null | undefined, gy: (x: number, z: number) => number, tideLevel?: number | null, season?: string, prints?: string | boolean, swallows?: string | boolean, heat?: string | boolean, frozen?: boolean }} o */
export function drawDetail23({ put, st, t, hour, motion, lite, wx, seed, gy, tideLevel, season, prints, swallows, heat, frozen }) {
  let gw = 0; if (lite) return gw; const storm = wx ? wx.storm : 0; const fog = wx ? wx.fog : 0; const h24 = ((hour % 24) + 24) % 24; st.heat = 0;
  // ---- THE PRINTS across the wet strand at low tide
  const low = sst((0.5 - (tideLevel ?? 0.5)) / 0.4); const pk = printHour(h24) * low * (1 - Math.min(1, storm * 2));
  if ((prints === 'now' || (!frozen && printWalk(seed))) && pk > 0.3) {
    for (let k = 0; k < D23.prints; k++) { const p = printAt(k); const lick = motion && k < 2 ? 1 - 0.75 * Math.max(0, Math.sin(t * 0.45 + k * 1.3)) ** 6 : 1; put(0, p.x, gy(p.x, p.z) + 0.13, p.z, 0.75 * pk * lick, 0.27, 0.23, 0.2, KIND.print); }
  }
  // ---- THE SWALLOWS looping low over the lawn
  const sk = swallowHour(h24) * (1 - Math.min(1, storm * 2)) * (1 - Math.min(1, fog * 1.5));
  if ((swallows === 'now' || (!frozen && (season === 'spring' || season === 'summer') && swallowWalk(seed))) && sk > 0.1) {
    for (let k = 0; k < 2; k++) { const a = (motion ? t : 4) * 0.55 + k * 2.6; const x = LAWN.x + 9 * Math.sin(a) + 2 * Math.sin(a * 2.3); const z = LAWN.z + 6 * Math.sin(a * 2); put(0, x, gy(x, z) + 2.4 + 0.7 * Math.sin(a * 3.1) + (motion ? 0.08 * Math.sin(t * 9 + k) : 0), z, 1.3 * sk, 0.1, 0.11, 0.16, KIND.swallow); }
  }
  // ---- HEAT LIGHTNING: a far thunderhead on the east horizon, lit from inside
  const hk = heatHour(h24) * (1 - Math.min(1, storm * 3)) * (1 - Math.min(1, fog * 2));
  if ((heat === 'now' || (!frozen && season === 'summer' && heatWalk(seed))) && hk > 0.05) {
    const f = motion ? flashAt(t) : 0.3; const e = hk * f; st.heat = e;
    const c = 0.12 + 0.85 * f; put(0, D23.cloudX, D23.cloudY, D23.cloudZ, 44 * hk, c * 0.9, c * 0.88, c, KIND.cloud);
    put(1, D23.cloudX - 3, D23.cloudY - 1, D23.cloudZ + 2, 84 * (0.4 + 0.6 * f), 0.5 * e, 0.45 * e, 0.8 * e); put(1, D23.cloudX - 3, D23.cloudY + 1, D23.cloudZ + 1, 40 * (0.3 + 0.7 * f), 0.7 * e, 0.66 * e, 0.95 * e); gw += 0.02 * e;
  }
  return gw;
}
