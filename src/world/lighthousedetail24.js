// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 24 (2026-11-29), an old sailor mending a net on the bench, a tern diving in the bay, a bell buoy. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no sound, no gameplay effect, no progress.
// Drawn into the tide module's pooled Points (lighthousetide.js calls drawDetail24 each frame; fixed slots, nothing made or grown while she walks):
//   THE SAILOR  by day in calm weather (1 walk in 3) an old sailor in a woolly cap sits on the bench with a net across his knees, his hand tugging, a needle glinting, a thread of pipe smoke rising.
//   THE TERN    in spring and summer by day (1 in 4, calm, dry) a tern glides in over the bay, hovers, folds and plunges with a splash, and climbs away; again after a pause.
//   THE BUOY    (1 walk in 2, any weather) a red bell buoy rides the swell in the bay; from dusk its lamp winks white every few seconds.
// Reduced motion: the sailor sits still, the tern hovers, the buoy rides level with its lamp steady at night. Lite: none of it.
// No Date and no random number: the hour comes in, the walk's seconds add to it, a hash of the room seed decides the rare ones. They can be forced ('now') for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { sst, hash } from './lighthousemath.js';
import { printHour, swallowHour } from './lighthousedetail23.js';

export const D24 = Object.freeze({ solid: 5, glow: 2, solidLite: 0, glowLite: 0, sailorEvery: 3, ternEvery: 4, buoyEvery: 2, round: 16, benchX: -12.2, benchZ: -6, ternX: 50, ternZ: 20, buoyX: 52, buoyZ: 6 });
const walk = (seed, a, b, n) => seed !== null && seed !== undefined && Math.floor(hash(Number(seed) * a + b) * n) === 0;
/** Whether a walk in room `seed` sees the sailor (1 in 3) / the tern (1 in 4) / the buoy (1 in 2). Pure. */
export const sailorWalk = (seed) => walk(seed, 73, 43, D24.sailorEvery);
export const ternWalk = (seed) => walk(seed, 79, 47, D24.ternEvery);
export const buoyWalk = (seed) => walk(seed, 83, 53, D24.buoyEvery);
/** The tern at walk second t: { x, y, dive (0..1 of the plunge), splash (0..1), e (0..1 seen) }. In, hover, plunge, splash, away; the rest of the round it is gone. Pure. */
export const ternAt = (t) => {
  const r = (((t % D24.round) + D24.round) % D24.round); const e = sst(r / 1.5) * sst((14 - r) / 1.5); const dive = sst((r - 8.4) / 0.9) * (r < 9.3 ? 1 : 0); const splash = (r >= 9.3 && r < 10.8) ? (r - 9.3) / 1.5 : 0;
  const inK = sst(r / 8); const outK = sst((r - 9.5) / 4.5);
  return { x: D24.ternX + 14 * (1 - inK) + 14 * outK, y: r < 9.3 ? 4.2 + 0.25 * Math.sin(r * 7) * (r > 7.5 ? 1 : 0) - 3.9 * dive + 0.8 * (1 - inK) : r < 10.8 ? -9 : 0.3 + 4.5 * outK, dive, splash, e: r >= 9.3 && r < 9.9 ? 0 : e };
};

/** One frame of pass 24. `put` is the tide module's; `st` its state. Returns the glow weight. */
export function drawDetail24({ put, st, t, hour, motion, lite, wx, seed, gy, sailor, tern, buoy, season, frozen }) {
  let gw = 0; if (lite) return gw; const storm = wx ? wx.storm : 0; const fog = wx ? wx.fog : 0; const h24 = ((hour % 24) + 24) % 24; const calm = 1 - Math.min(1, storm * 2); const q = (on, w) => on === 'now' || (!frozen && w(seed));
  // ---- THE SAILOR mending a net on the bench
  const sk = printHour(h24) * calm;
  if (q(sailor, sailorWalk) && sk > 0.3) {
    const x = D24.benchX; const z = D24.benchZ; const y = gy(x, z) + 0.7; const tug = motion ? Math.sin(t * 2.1) : 0;
    put(0, x, y + 0.02 * tug, z, 1.5, 0.2, 0.3, 0.42, KIND.sailor);
    put(0, x + 0.25 + 0.04 * Math.sin(t * 0.7), y + 0.9 + (motion ? ((t * 0.3) % 1) * 0.7 : 0.3), z, 0.45 * (motion ? 1 - ((t * 0.3) % 1) * 0.6 : 0.8), 0.75, 0.75, 0.78, KIND.wisp);
    const gl = motion ? Math.max(0, tug) ** 3 : 0.4; if (gl > 0.05) put(1, x + 0.3, y - 0.2, z + 0.3, 0.5 * gl, 1, 0.95, 0.75);
  }
  // ---- THE TERN over the bay
  const tk = swallowHour(h24) * calm * (1 - Math.min(1, fog * 1.5));
  if (q(tern, ternWalk) && (tern === 'now' || season === 'spring' || season === 'summer') && tk > 0.1) {
    const a = motion ? ternAt(t + 4) : { x: D24.ternX, y: 4.2, splash: 0, e: 1 }; const x = a.x; const z = D24.ternZ;
    if (a.e > 0.02 && a.y > 0) put(0, x, gy(x, z) + a.y, z, 2.0 * a.e * tk, 0.95, 0.95, 0.95, KIND.tern);
    if (a.splash > 0) { const w = Math.sin(a.splash * Math.PI); put(0, D24.ternX, 0.25 + 0.3 * w, z, 1.4 * w * tk, 0.85, 0.9, 0.92, KIND.dot); }
  }
  // ---- THE BELL BUOY in the bay, its lamp winking from dusk
  if (q(buoy, buoyWalk)) {
    const sw = 0.5 + storm * 2; const bob = motion ? 0.1 * sw * Math.sin(t * 0.8 + 2) + 0.03 * Math.sin(t * 2.3) : 0; const x = D24.buoyX + (motion ? 0.06 * sw * Math.sin(t * 0.6) : 0); const y = 0.5 + bob;
    put(0, x, y + 0.5, D24.buoyZ, 4.0, 0.85, 0.18, 0.12, KIND.buoy);
    const nl = 1 - printHour(h24); const wink = motion ? ((t % 4) < 0.8 ? 1 : 0.15) : 0.7; if (nl > 0.1) { put(1, x, y + 0.9, D24.buoyZ, 1.9 * nl * wink, 1, 0.95, 0.75); gw += 0.02 * nl * wink; }
  }
  return gw;
}
