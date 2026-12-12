// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 38 (2026-12-11), dust motes drifting through the lamp's beam on clear nights. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no sound, no gameplay effect, no progress.
// Drawn into the tide module's pooled Points (lighthousetide.js calls drawDetail38 each frame; fixed slots, nothing made or grown while she walks; reuses the dot sprite):
//   THE BEAM MOTES  on a clear night with the lamp lit, a few slow motes of dust and sea-spray drift through the beam as it sweeps round, brightening near the bay.
// Reduced motion: motes hang still on the beam. Lite: none (all skipped).
// No Date and no random number: the hour comes in, a hash of indices decides each mote's position seed.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { TOWER, GALLERY_Y } from './lighthouseplan.js';

const TAU = Math.PI * 2;
const sst = (/** @type {number} */ u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
const hash = (/** @type {number} */ n) => { let h = (n * 374761393 + 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const band = (/** @type {number} */ h, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ f) => sst((h - a) / f) * sst((b - h) / f);

export const D38 = Object.freeze({ solid: 12, glow: 0, solidLite: 0, glowLite: 0, motes: 12, driftPerMote: 1.8 });

/** One frame of pass 38. `put` is the tide module's. Returns the glow weight (0). */
/** @param {{ put: (add: number, x: number, y: number, z: number, s: number, r: number, g: number, b: number, kd?: number) => void, t: number, hour: number, motion: boolean, lite: boolean, wx: { storm: number, fog: number } | null, view: { lit?: unknown, beam?: unknown } | null, dust?: unknown, frozen: boolean }} a */
export function drawDetail38({ put, t, hour, motion, lite, wx, view, dust, frozen }) {
  if (lite) return 0;
  const lit = view ? /** @type {number} */ (view.lit ?? 0) : 0;
  if (dust !== 'now' && lit <= 0.05) return 0;
  const storm = wx ? wx.storm : 0; const fog = wx ? wx.fog : 0;
  const clear = 1 - Math.min(1, Math.max(storm, fog) * 2);
  if (clear < 0.3) return 0; // need mostly clear skies
  const h24 = ((hour % 24) + 24) % 24;
  const nt = Math.max(band(h24, 19, 24.5, 0.9), band(h24 + 24, 19, 24.5, 0.9), band(h24, 0, 5.6, 0.9));
  if (nt < 0.4) return 0;
  const ang = view && Number.isFinite(view.beam) ? /** @type {number} */ (view.beam) : 0.6;
  const e = clear * Math.min(1, lit) * nt;
  for (let m = 0; m < D38.motes; m++) {
    const seed = hash(m * 7 + 71) * TAU; const phase = hash(m * 11 + 83);
    const d = 4 + 4.5 * hash(m * 13 + 97); // distance along beam
    const baseY = GALLERY_Y + 1.4 - 0.03 * d; const side = ((phase * 5 - 2) * 0.4); // side offset from beam axis
    const drift = motion ? 0.2 * Math.sin(t * (0.3 + 0.1 * phase) + m * 1.3) : 0; // vertical drift in beam
    const x = TOWER.x + d * Math.cos(ang) - side * Math.sin(ang);
    const z = TOWER.z + d * Math.sin(ang) + side * Math.cos(ang);
    const y = baseY + drift;
    const dBright = Math.max(0, 1 - (d - 7) ** 2 / 5); // brightest near distance 7 (over the bay)
    const size = 0.4 * (0.6 + 0.4 * dBright) * e;
    put(0, x, y, z, size, 0.9, 0.88, 0.8, KIND.dot);
  }
  return 0;
}
