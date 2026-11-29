// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 19 (2026-11-28), the lamplighter, a boat being mended, a sandcastle by the tide. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no gameplay effect, no progress.
// Drawn into the tide module's two pooled Points (lighthousetide.js calls drawDetail19 each frame; fixed slots, nothing made or grown while she walks):
//   THE LAMPLIGHTER  at dusk (about 17.3 to 18.6 h) the keeper, a small dark figure, strolls round the lamp room's gallery with a lit lantern and stops on the sea side by the lens. If SHE has not lit the
//                    lamp, the lens takes a warm glint as he reaches it, then he goes in; if she has, the beam is already turning and he is simply there. The keeper never lights the real beam: the lamp job
//                    (the lever, the pay, the horn) stays hers alone.
//   THE MENDING      by day in calm weather the keeper kneels at the upturned boat on the slip and hammers a plank: three taps, a rest, three more (sound.tick, one of the four accents, never a tune), the
//                    hammer lifting and falling, a few small sparks flying off each tap.
//   THE SANDCASTLE   by day a little sandcastle with a pennant stands on the strand; it shrinks as the tide comes in and is gone at high water.
// Reduced motion: still poses (the lamplighter at the lens with the lantern lit, the keeper beside the boat with the hammer raised, no sparks, no sound; the castle stands). Lite: the lamplighter and his lantern only.
// No Date and no random number: the hour comes in, the walk's seconds add to it. The mending can be forced ('now') or switched off ('off') for the tests and the picture page.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { TOWER, GALLERY_Y, BOAT, STAIR_TOP_DEG } from './lighthouseplan.js';

const sst = (u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
export const D19 = Object.freeze({ solid: 5, glow: 5, solidLite: 2, glowLite: 0, tapEvery: 0.7, tapsPerBout: 4, boutEvery: 9, lightFrom: 17.3, lightLen: 1.3 });
const RAD = Math.PI / 180;
const GALLERY_R = 2.95; // between the lamp room's wall (2.3) and the gallery's rim, on the floor
const MEND = Object.freeze({ x: BOAT.x - 0.6, z: BOAT.z + 2.2 }); // the keeper kneels on the boat's seaward side, clear of the hull
const SANDCASTLE = Object.freeze({ x: 31.4, z: 8 });

/** The lamplighter's evening, 0..1 across about 17.3 to 18.6 h (below 0 / above 1: not there). Pure. */
export const lightU = (hour) => { const h = ((hour % 24) + 24) % 24; return (h - D19.lightFrom) / D19.lightLen; };
/** The keeper's place round the gallery (degrees) at evening progress u (0..1): from the stair's door round to the sea side. Pure. */
export const lampAngle = (u) => STAIR_TOP_DEG + 179 * sst(u / 0.7);
/** The hammer's tap number and how far through it (0..1) at walk second t, or null in the rest between bouts. Pure. */
export function tapAt(t) {
  const cyc = ((t % D19.boutEvery) + D19.boutEvery) % D19.boutEvery; const span = D19.tapEvery * D19.tapsPerBout; if (cyc >= span) return null;
  const n = Math.floor(cyc / D19.tapEvery); return { id: Math.floor(t / D19.boutEvery) * D19.tapsPerBout + n, s: (cyc - n * D19.tapEvery) / D19.tapEvery };
}
/** The sandcastle's size 0..1 for the tide level 0 (low) .. 1 (high). Pure. */
export const castleAt = (tide) => sst((0.78 - (tide ?? 0.5)) / 0.35);

/** One frame of pass 19. `put` is the tide module's; `st` its state (this pass keeps its bits on `st.d19`). Returns the glow weight. */
export function drawDetail19({ put, st, t, hour, motion, lite, wx, sound, gy, mend, lit, tideLevel, frozen }) {
  let gw = 0; const storm = wx ? wx.storm : 0; const fog = wx ? wx.fog : 0; const calm = 1 - 0.7 * Math.max(storm, fog); const h24 = ((hour % 24) + 24) % 24;
  const d = st.d19 ?? (st.d19 = { tap: -1 });
  // ---- THE LAMPLIGHTER, at dusk
  const u = lightU(h24); const here = u > 0 && u < 1 ? sst(u / 0.04) * sst((1 - u) / 0.05) : 0;
  if (here > 0.02) {
    const sw = motion ? 5 * Math.sin(t * 0.17) : 0; const a = (lampAngle(u) + sw) * RAD; const x = TOWER.x + GALLERY_R * Math.cos(a); const z = TOWER.z + GALLERY_R * Math.sin(a);
    const bob = motion ? 0.03 * Math.abs(Math.sin(t * 2.4)) : 0; const fl = motion ? 0.88 + 0.12 * Math.sin(t * 6.1) * Math.sin(t * 2.3) : 0.95;
    put(0, x, GALLERY_Y + 0.62 + bob, z, 1.6 * here, 0.34, 0.3, 0.36, KIND.keeper);
    put(0, x + 0.3 * Math.cos(a + 1.57), GALLERY_Y + 0.5 + bob, z + 0.3 * Math.sin(a + 1.57), 0.75 * here, 0.95, 0.72, 0.36, KIND.lamp);
    if (!lite) {
      put(1, x + 0.3 * Math.cos(a + 1.57), GALLERY_Y + 0.62 + bob, z + 0.3 * Math.sin(a + 1.57), 1.2 * here * fl, 1, 0.74, 0.38); gw += 0.04 * here;
      const arrive = sst((u - 0.7) / 0.2) * sst((0.98 - u) / 0.06) * (1 - Math.min(1, lit || 0)); // the lens takes the keeper's warmth (only while the lamp is still unlit)
      if (arrive > 0.02) { put(1, TOWER.x, GALLERY_Y + 1.4, TOWER.z, 2.4 * arrive * fl, 1, 0.82, 0.48); gw += 0.04 * arrive; }
    }
  }
  if (lite) return gw;
  // ---- THE MENDING, by day in calm weather: three taps, a rest, three more
  const day = h24 >= 8.6 && h24 < 17.0 ? sst((h24 - 8.6) / 0.6) * sst((17.0 - h24) / 0.6) : 0; const on = mend === 'off' ? 0 : mend === 'now' ? 1 : day * (calm > 0.6 ? 1 : 0);
  if (on > 0.3) {
    const kx = MEND.x; const kz = MEND.z; const base = gy(kx, kz); const tp = motion ? tapAt(t) : null;
    const up = tp ? (tp.s < 0.7 ? 0.32 * Math.sin((tp.s / 0.7) * Math.PI * 0.5) : tp.s < 0.85 ? 0.32 * (1 - (tp.s - 0.7) / 0.15) : 0) : (motion ? 0 : 0.32); // raised, then down on the plank
    put(0, kx, base + 0.62, kz, 1.3 * on, 0.9, 0.62, 0.16, KIND.mender);
    put(0, kx - 0.42, base + 0.52 + up, kz + 0.1, 0.45 * on, 0.6, 0.55, 0.5, KIND.hammer);
    if (tp) {
      if (tp.s >= 0.85 && tp.id !== d.tap) { d.tap = tp.id; if ((!frozen || mend === 'now')) { try { if (sound?.tick?.()) st.counts.mend = (st.counts.mend || 0) + 1; } catch { /* optional */ } } }
      const e = tp.s >= 0.85 ? (tp.s - 0.85) * D19.tapEvery : (tp.id % D19.tapsPerBout !== 0 ? (0.15 + tp.s) * D19.tapEvery : 9); // seconds since the last blow landed (the next beat carries the tail)
      if (e < 0.4) for (let k = 0; k < 3; k++) { put(1, kx - 0.55 + (-1.1 + k * 0.9) * e * 0.5, base + 0.5 + (1.4 + 0.5 * k) * e - 4 * e * e, kz + 0.1 + 0.2 * k * e, 0.4 * (1 - e / 0.4) * on, 1, 0.78, 0.4); gw += 0.003; }
    }
  }
  // ---- THE SANDCASTLE, by day, shrinking with the tide
  const cd = h24 >= 8 && h24 < 18.4 ? sst((h24 - 8) / 0.7) * sst((18.4 - h24) / 0.7) : 0; const ck = castleAt(tideLevel) * cd;
  if (ck > 0.05) { const sw = motion ? 0.02 * Math.sin(t * 3.1) : 0; put(0, SANDCASTLE.x + sw, gy(SANDCASTLE.x, SANDCASTLE.z) + 0.5 * ck, SANDCASTLE.z, 1.0 * ck, 0.86, 0.74, 0.5, KIND.sandcastle); }
  return gw;
}
