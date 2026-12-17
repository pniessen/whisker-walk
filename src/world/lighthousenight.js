// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 14 (2026-11-28), the keeper's world and night. NET ZERO triangles, no mesh, no caster, no light, no collider, no word, no gameplay effect, no progress.
// Drawn into the tide module's two pooled Points (lighthousetide.js calls drawNight each frame; fixed slots, nothing made or grown while she walks):
//   THE KEEPER'S EVENING  the tower's four slit windows light floor by floor at dusk (and go out the same way at dawn), the keeper's dark shape climbs the stair behind them and
//                         reaches the lamp room, a mug of tea steams on the porch; when the lamp is lit its beam's sweep flashes the lens as it turns toward her, with one soft
//                         sweep sound (sound.sweep, the four-accent cap) on every second pass.
//   THE NIGHT SEA         bioluminescent waves roll onto the beach with a glow of foam, a seal's head bobs in the moonlit bay (a drawn sprite on a slow path, now and then under),
//                         a moon over the east sea with its path of glints, a few stars; on a very rare clear night a shooting star streaks the sky with one soft chime (sound.wish).
// Caps (lighthousecaps.js): the glow weights go into the tide module's 'tide' glow, the shooting star raises the 'surprise' level, the sweep and the chime take accent slots.
// Reduced motion: still poses (windows lit, the keeper at one window, the seal and the moon path in place, no sweep, no shooting star). Lite: fewer points, no stars, no shooting star.
// No Date and no random number: the hour comes in, the walk's seconds add to it, a hash of counters decides the rest.
// =============================================================================
import { KIND } from './lighthousesprites.js';
import { TOWER, GALLERY_Y, PLATEAU_Y } from './lighthouseplan.js';
import { SIZE } from './lighthousedetail15.js';

const TAU = Math.PI * 2;
const sst = (/** @type {number} */ u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
const hash = (/** @type {number} */ n) => { let h = (n * 374761393 + 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const band = (/** @type {number} */ h, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ f) => sst((h - a) / f) * sst((b - h) / f);
export const NT = Object.freeze({ solid: 8, glow: 50, solidLite: 6, glowLite: 22, shootAt: 40, shootLen: 1.6, shootEvery: 8, sweepEvery: 2 });
const SLITS = Object.freeze([[110, 8.4], [200, 9.2], [290, 10.9], [20, 12.2]]); // the shaft's slit windows (lighthouseparts.js), lowest first: [degrees round the tower, y]
const PORCH_MUG = Object.freeze({ x: -28.4, y: 6.36, z: -5.72 });
const MOON = Object.freeze({ x: 100, y: 17, z: 10 });
const SEAL = Object.freeze({ x: 44, z: 12, a: 4, b: 5 });
const _d = (/** @type {number} */ deg) => (deg * Math.PI) / 180;
const wrap = (/** @type {number} */ a) => { const x = (((a + Math.PI) % TAU) + TAU) % TAU; return x - Math.PI; };

/** The night, 0..1, from the hour (late evening to the small hours). Pure. */
export function nightAt(/** @type {number} */ hour) { const h = ((hour % 24) + 24) % 24; return Math.max(band(h, 19, 24.5, 0.9), band(h + 24, 19, 24.5, 0.9), band(h, 0, 5.6, 0.9)); }
/** Whether slit window `i` (0 lowest .. 3) is lit at `hour`: lit floor by floor from 17.2 h, out floor by floor from 5.8 h. Pure. */
export function windowOn(/** @type {number} */ hour, /** @type {number} */ i) { const h = ((hour % 24) + 24) % 24; return h >= 12 ? sst((h - 17.2 - 0.4 * i) / 0.5) : 1 - sst((h - 5.8 - 0.3 * i) / 0.5); }
/** Where slit window `i` is, just outside the shaft: writes [x, y, z] into `out`. Pure. */
export function slitAt(/** @type {number} */ i, out = /** @type {number[]} */ ([0, 0, 0]), off = 0.3) {
  const [deg, y] = SLITS[i]; const r = 3.4 - 0.5 * ((y - (PLATEAU_Y + 1.05)) / (GALLERY_Y - (PLATEAU_Y + 1.05))) + off;
  out[0] = TOWER.x + r * Math.cos(_d(deg)); out[1] = y; out[2] = TOWER.z + r * Math.sin(_d(deg)); return out;
}
/** Whether a night walk in room `seed` has a shooting star (very rare, 1 in 8). Pure. */
export const shootWalk = (/** @type {unknown} */ seed) => seed !== null && seed !== undefined && Math.floor(hash(Number(seed) * 5 + 41) * NT.shootEvery) === 0;
/** The keeper's place on the climb at walk second t: which window (0..3, 4 the lamp room) or -1 (resting below). Pure. */
export const keeperAt = (/** @type {number} */ t) => { const u = (t / 7) % 6; return u < 5 ? Math.floor(u) : -1; };

const _p = [0, 0, 0];
/** One frame of the night. `put(add, x, y, z, size, r, g, b, kind)` is the tide module's; `st` its state (night walks keep their own bits on it). Returns the glow weight. */
export function drawNight(/** @type {{ put: (add: number, x: number, y: number, z: number, s: number, r: number, g: number, b: number, kd?: number) => void, st: { night: { d: number, pass: number, wished: boolean }, counts: { sweep: number, wish: number }, shoot: number }, t: number, hour: number, motion: boolean, lite: boolean, wx: { storm: number, fog: number, stars?: number } | null | undefined, view: { lit?: unknown, cam?: unknown } | null | undefined, sound: { sweep?: () => unknown, wish?: () => unknown } | null | undefined, tideV: number, shoot: unknown, seed: unknown, frozen: boolean }} */ { put, st, t, hour, motion, lite, wx, view, sound, tideV, shoot, seed, frozen }) {
  let gw = 0; const nt = nightAt(hour); const sea = nt * (wx ? 1 - 0.7 * Math.max(wx.storm, wx.fog) : 1)
  // ---- THE KEEPER'S EVENING: the slit windows, floor by floor
  let any = 0;
  for (let i = 0; i < SLITS.length; i++) {
    const on = windowOn(hour, i); if (on < 0.02) continue; any = Math.max(any, on); slitAt(i, _p);
    const fl = motion ? 0.94 + 0.06 * Math.sin(t * 3.1 + i * 1.7) : 1; put(1, _p[0], _p[1], _p[2], 1.5 * on * fl, 1, 0.78, 0.42); gw += 0.018 * on;
  }
  if (any > 0.5) { // the keeper's dark shape climbs the stair behind the windows (still: one window)
    const k = motion ? keeperAt(t) : 1;
    if (k >= 0 && k < 4) { slitAt(k, _p, 0.17); const on = windowOn(hour, k); if (on > 0.5) put(0, _p[0], _p[1] - 0.05, _p[2], SIZE.keeper * 0.95 * on, 0.1, 0.07, 0.07, KIND.keeper); }
    else if (k === 4 && windowOn(hour, 3) > 0.5) { const a = _d(200); put(0, TOWER.x + 1.9 * Math.cos(a), GALLERY_Y + 0.9, TOWER.z + 1.9 * Math.sin(a), SIZE.keeper, 0.1, 0.07, 0.07, KIND.keeper); }
  }
  // the porch's mug of tea, steaming, from the evening
  const h24 = ((hour % 24) + 24) % 24; const eve = h24 >= 12 ? sst((h24 - 17) / 0.8) : 1 - sst((h24 - 6) / 0.8);
  if (eve > 0.02) {
    put(0, PORCH_MUG.x, PORCH_MUG.y, PORCH_MUG.z, SIZE.mugPorch * eve, 0.3, 0.5, 0.8, KIND.mug);
    for (let k = 0; k < 3; k++) { const u = motion ? ((t * 0.4 + k / 3) % 1) : (k + 0.5) / 3; put(0, PORCH_MUG.x + 0.05 * Math.sin(u * 6 + k), PORCH_MUG.y + 0.3 + 0.8 * u, PORCH_MUG.z, (0.4 + 0.45 * u) * eve * Math.sin(u * Math.PI), 0.98, 0.98, 0.99, KIND.wisp); }
  }
  // the lamp's sweep: the lens flashes as the beam turns toward her; one soft sound on every second pass
  const lit = /** @type {number} */ (view?.lit ?? 0); const st2 = st.night;
  if (lit > 0.05 && view?.cam) {
    const cam = /** @type {{ x: number, z: number }} */ (view.cam);
    const ac = Math.atan2(cam.z - TOWER.z, cam.x - TOWER.x); const d = wrap(/** @type {{ beam: number }} */ (view).beam - ac);
    if (motion) {
      const fl = Math.max(0, Math.cos(d)) ** 14 * lit * (0.35 + 0.65 * Math.max(nt, windowOn(hour, 0)));
      if (fl > 0.02) { put(1, TOWER.x, GALLERY_Y + 1.4, TOWER.z, 3.2 * fl, 1, 0.9, 0.62); gw += 0.08 * fl; }
      if (!frozen && st2.d < 0 && d >= 0 && nt > 0.3 && lit > 0.8) { st2.pass++; if (st2.pass % NT.sweepEvery === 0) { try { if (sound?.sweep?.()) st.counts.sweep++; } catch { /* optional */ } } }
    }
    st2.d = d;
  }
  if (sea < 0.02) return gw;
  // ---- THE NIGHT SEA
  // the moon and its path of glints toward the beach
  const mk = sea; put(1, MOON.x, MOON.y, MOON.z, 5.5 * mk, 0.78, 0.85, 1); put(1, MOON.x, MOON.y, MOON.z, 2.2 * mk, 1, 1, 0.92); gw += 0.05 * mk;
  const PN = lite ? 5 : 10;
  for (let i = 0; i < PN; i++) {
    const u = (i + 0.5) / PN; const x = 92 - 54 * u; const z = 10.4 + 8 * u + 0.9 * Math.sin(i * 2.7); const tw = motion ? 0.55 + 0.45 * Math.sin(t * 1.6 + i * 2.3) : 0.8;
    put(1, x, 0.35, z, (2.4 + 4.2 * u) * tw * mk, 0.8, 0.88, 1); gw += 0.004 * mk;
  }
  if (!lite) for (let i = 0; i < 8; i++) { // a few stars over the east sea (the weather's own starry night adds more)
    const x = 62 + 50 * hash(i * 3 + 1); const z = -34 + 80 * hash(i * 3 + 2); const y = 15 + 22 * hash(i * 3 + 3); const tw = motion ? 0.6 + 0.4 * Math.sin(t * 1.9 + i * 2.9) : 0.8;
    put(1, x, y, z, (0.6 + 0.35 * hash(i + 90)) * tw * mk * (1 - 0.5 * (wx?.stars ?? 0)), 0.85, 0.9, 1); gw += 0.002 * mk;
  }
  // bioluminescent waves: rows of glow-foam roll onto the beach and go out as they reach the sand (the tide, -1..1, moves the line)
  const WN = lite ? 6 : 14;
  for (let i = 0; i < WN; i++) {
    const g = i >> 1; const ph = motion ? ((t / 7.5 + g * 0.37 + hash(g + 70) * 0.4) % 1) : (g * 0.37 + 0.45) % 1; const e = sst(ph / 0.25) * sst((1 - ph) / 0.4);
    const x = 40.2 - 4.4 * ph + 0.9 * tideV; const z = -4 + (g + 0.5) * (46 / (WN / 2)) + (i & 1) * 0.9 + 0.7 * Math.sin(g * 2.3);
    put(1, x, 0.3, z, 1.15 * e * sea, 0.22, 0.95, 0.82); gw += 0.006 * e * sea;
  }
  // the seal's head in the moonlit bay: a slow loop, a bob, and under now and then
  {
    const w = motion ? t * 0.045 : 0.6; const x = SEAL.x + SEAL.a * Math.cos(w); const z = SEAL.z + SEAL.b * Math.sin(w * 1.3);
    const dive = motion ? sst(1 - Math.abs(((t / 26) % 1) - 0.5) / 0.12) : 0; const up = (1 - dive) * sea; const y = 0.5 + (motion ? 0.07 * Math.sin(t * 1.3) : 0);
    if (up > 0.02) { put(0, x, y, z, SIZE.seal * up, 0.5, 0.46, 0.44, KIND.seal); put(1, x, 0.32, z, 1.8 * up, 0.5, 0.62, 0.8); gw += 0.006 * up; }
  }
  // the shooting star: a very rare clear night; one streak, one soft chime
  const eligible = !lite && motion && (shoot === 'now' || (!frozen && shootWalk(seed) && nt > 0.6)) && (!wx || (wx.storm < 0.05 && wx.fog < 0.05));
  if (eligible) {
    const t0 = t - (shoot === 'now' ? 1 : NT.shootAt); const u = t0 / NT.shootLen;
    if (u > 0 && u < 1) {
      for (let k = 0; k < 9; k++) {
        const q = u - k * 0.03; if (q < 0) continue; const x = 96 - 40 * q; const y = 40 - 20 * q; const z = -26 + 56 * q; const f = 1 - k / 9;
        put(1, x, y, z, (3.4 - 0.3 * k), 1 * f, 0.95 * f, 0.8 * f); gw += 0.01 * f;
      }
      st.shoot = 1; if (!st2.wished) { st2.wished = true; try { if (sound?.wish?.()) st.counts.wish++; } catch { /* optional */ } }
    } else st.shoot = 0;
  } else st.shoot = 0;
  return gw;
}
