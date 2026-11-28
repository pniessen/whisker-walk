// =============================================================================
// LIGHTHOUSE POINT: BEAUTY PASS 13, FESTIVE EVENINGS and a calm regatta (2026-11-28). Dots only, written into the season layer's existing pooled Points
// (lighthouseseasons.js hands in its `put`): no mesh, no triangle, no caster, no light, no collider, no word, no gameplay effect.
// The game's own holiday mechanism (holidays.js activeHolidays and nightOf, the Settings choice 'holidayDecor' the walk hands in as ctx.holidayDecor, and `?holiday=`
// as everywhere); 'off' shows none, harvest included. The same rule as marketfest.js festivalOf and greenhousefeast.js (a chosen holiday that is not in its window falls
// back to Automatic); a test holds it equal to the Market's.
//   * FAIRY LIGHTS along the gallery's rail (swags between the posts) and under the cottage's south and porch eaves, twinkling in sequence, glowing more as the evening comes:
//     Christmas red, gold, green and white; Hanukkah blue and white; Winter Lights gold and ice.
//   * A WREATH with a red bow on the lamp room, above the door (Christmas).
//   * A HANUKKAH LAMP in the cottage window: blue-white, one more candle's glow for each night (nightOf).
//   * AUTUMN HARVEST BUNTING (on any autumn day that is no holiday): pennants in place of the bulbs, swaying.
//   * THE REGATTA: on a rare midday walk six tiny white sails cross the far east sea together, slowly. Nothing to do, nothing to find.
// Reduced motion keeps the festival still (steady glow, no sway, no twinkle) and leaves the regatta out. A pure function of the walk's seconds; the date arrives as `now` and the
// hour as `hour`, never read here.
// =============================================================================
import { activeHolidays, nightOf } from '../holidays.js';
import { TOWER, GALLERY_Y, LAMP_ROOM, COTTAGE, PLATEAU_Y } from './lighthouseplan.js';
import { KIND } from './lighthousesprites.js';

const TAU = Math.PI * 2;
const sst = (u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
const hash = (n) => { let h = (n * 374761393 + 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const RAIL_N = 20; export const SOUTH_N = 10; export const PORCH_N = 4;
export const FEST_SOLID = RAIL_N + SOUTH_N + PORCH_N + 3; // bulbs or pennants, the wreath, its bow, the lamp
export const FEST_GLOW = RAIL_N / 2 + SOUTH_N / 2 + 2 + 2; // halos on every second bulb, the lamp's two
export const RG = Object.freeze({ every: 6, at: 12, life: 110, boats: 6 });

/** the festival the point wears: { kind: 'christmas'|'hanukkah'|'both'|'winter'|'harvest', christmas, hanukkah, night } or null */
export function festivalOf(pick = 'auto', now = undefined, season = null) {
  if (pick === 'off') return null;
  const on = activeHolidays(now);
  let christmas = on.includes('christmas'); let hanukkah = on.includes('hanukkah');
  if (pick === 'christmas' && christmas) hanukkah = false; else if (pick === 'hanukkah' && hanukkah) christmas = false;
  if (christmas || hanukkah) return { kind: christmas && hanukkah ? 'both' : christmas ? 'christmas' : 'hanukkah', christmas, hanukkah, night: hanukkah ? nightOf(now) : 0 };
  if (on.includes('winter')) return { kind: 'winter', christmas: false, hanukkah: false, night: 0 };
  if (season === 'autumn') return { kind: 'harvest', christmas: false, hanukkah: false, night: 0 };
  return null;
}

const PAL = Object.freeze({
  christmas: [[1, 0.25, 0.22], [1, 0.8, 0.35], [0.3, 0.9, 0.4], [1, 0.97, 0.9]],
  hanukkah: [[0.45, 0.65, 1], [0.96, 0.98, 1], [0.6, 0.8, 1]],
  winter: [[1, 0.8, 0.42], [0.88, 0.95, 1]],
  harvest: [[1, 0.58, 0.18], [0.95, 0.75, 0.25], [0.8, 0.32, 0.14], [0.62, 0.7, 0.24]],
});
const SOUTH_Z = COTTAGE.z + COTTAGE.d / 2 + 0.45; const EAVE_Y = PLATEAU_Y + 2.5 - 0.06; const PORCH_X = COTTAGE.x + COTTAGE.w / 2 + 2.1; const PORCH_Y = PLATEAU_Y + 2.4 - 0.06;
const LAMP = Object.freeze({ x: -33.4, y: 7.55, z: -4.3 }); // in the cottage's lit south window (the season layer's WINDOW)
const DOOR = (LAMP_ROOM.door * Math.PI) / 180;

/** where bulb i hangs (0 .. RAIL_N + SOUTH_N + PORCH_N - 1): out [x, y, z] */
export function bulbAt(i, out = [0, 0, 0]) {
  if (i < RAIL_N) { const a = (i / RAIL_N) * TAU; const sag = 0.2 * Math.sin((Math.PI * ((i % 4) + 0.5)) / 4); out[0] = TOWER.x + 4.45 * Math.cos(a); out[1] = GALLERY_Y + 1.02 - sag; out[2] = TOWER.z + 4.45 * Math.sin(a); return out; }
  if (i < RAIL_N + SOUTH_N) { const k = i - RAIL_N; const u = k / (SOUTH_N - 1); out[0] = COTTAGE.x - COTTAGE.w / 2 - 0.4 + (COTTAGE.w + 0.8) * u; out[1] = EAVE_Y - 0.1 - 0.3 * Math.sin(Math.PI * ((k % 3) / 2)); out[2] = SOUTH_Z + 0.08; return out; }
  const k = i - RAIL_N - SOUTH_N; out[0] = PORCH_X + 0.08; out[1] = PORCH_Y - 0.1 - 0.22 * Math.sin(Math.PI * ((k % 2) / 1.5)); out[2] = COTTAGE.z - 1.3 + (2.6 * k) / (PORCH_N - 1); return out;
}

const _b = [0, 0, 0];
/** one frame of the festival: `put(add, x, y, z, size, r, g, b, kind)` is the layer's own. dusk 0..1 (the keeper's lantern hour), t the walk's seconds. Returns the additive weight written (for the glow budget). */
export function drawFest({ put, fest, t, motion, lite, dusk }) {
  if (!fest) return 0;
  let gw = 0; const harvest = fest.kind === 'harvest';
  const pal = PAL[fest.kind === 'both' ? 'christmas' : fest.kind] ?? PAL.winter;
  const ev = 0.35 + 0.65 * dusk; // the lights glow as the evening comes
  const step = lite ? 2 : 1;
  for (let i = 0; i < RAIL_N + SOUTH_N + PORCH_N; i += step) {
    bulbAt(i, _b); const c = pal[i % pal.length];
    if (harvest) { const sw = motion ? 0.09 * Math.sin(t * 1.3 + i * 0.7) : 0; put(0, _b[0] + sw, _b[1] - 0.12, _b[2] + sw * 0.6, 0.8, c[0], c[1], c[2], KIND.flag); continue; }
    const tw = motion ? 0.55 + 0.45 * Math.max(0, Math.sin(t * 2.1 - i * 0.85)) ** 2 : 0.9;
    const k = 0.78 + 0.22 * ev * tw; put(0, _b[0], _b[1], _b[2], 0.82, c[0] * k, c[1] * k, c[2] * k, KIND.dot);
    if (!(i & 1)) { const h = ev * dusk * tw; if (h > 0.02) { put(1, _b[0], _b[1], _b[2], 2.2 * h, c[0], c[1], c[2]); gw += 0.012 * h; } }
  }
  if (harvest) return gw;
  if (fest.christmas) { // the wreath over the lamp room's door, a red bow below it
    const x = TOWER.x + 2.5 * Math.cos(DOOR); const z = TOWER.z + 2.5 * Math.sin(DOOR); const y = GALLERY_Y + 2.35;
    put(0, x, y, z, 1.9, 0.16, 0.5, 0.2, KIND.wreath); put(0, x, y - 0.8, z, 0.7, 0.95, 0.12, 0.14, KIND.bow);
  }
  if (fest.hanukkah) { // the lamp in the window: one more candle's glow each night
    const n = Math.max(1, Math.min(8, fest.night || 1)); const fl = motion ? 0.93 + 0.07 * Math.sin(t * 4.1) * Math.sin(t * 1.7) : 1; const k = (0.55 + 0.45 * (n / 8)) * (0.6 + 0.4 * ev) * fl;
    put(0, LAMP.x, LAMP.y, LAMP.z, 0.95, 0.74 * (0.8 + 0.2 * k), 0.86 * (0.8 + 0.2 * k), 1, KIND.lamp);
    put(1, LAMP.x, LAMP.y + 0.1, LAMP.z + 0.15, 2.6 * k, 0.5, 0.7, 1); put(1, LAMP.x, LAMP.y + 0.15, LAMP.z + 0.2, 1.0 * k, 0.9, 0.95, 1); gw += 0.05 * k;
  }
  return gw;
}

/** Whether a walk in room `seed` meets the regatta (rare). Pure. */
export const regattaWalk = (seed) => seed !== null && seed !== undefined && Math.floor(hash(Number(seed) * 7 + 31) * RG.every) === 0;
/** The regatta's level 0..1 at walk second `t0` into its crossing (in, hold, out). Pure. */
export const regattaLife = (t0) => sst(t0 / RG.life / 0.08) * sst((1 - t0 / RG.life) / 0.08);
/** midday, 0..1: the hours the regatta sails (11 to 14.5) */
export const middayAt = (hour) => { const h = ((hour % 24) + 24) % 24; return sst((h - 10.4) / 0.6) * sst((15.1 - h) / 0.6); };
const SAILS = Object.freeze([[1, 1, 1], [1, 1, 1], [1, 0.9, 0.78], [1, 1, 1], [0.86, 0.94, 1], [1, 1, 1]]);
/** the flotilla at crossing second t0: writes the sails with `put`; returns the level */
export function drawRegatta({ put, t0, level, motion }) {
  if (level <= 0.02) return 0;
  const u = t0 / RG.life; const zc = -34 + 76 * u;
  for (let k = 0; k < RG.boats; k++) {
    const x = 47 + 3.1 * k + 1.8 * Math.sin(k * 2.1); const z = zc + (k - 2.5) * 3.8 + 1.5 * Math.sin(k * 3.3);
    const y = 0.95 + (motion ? 0.07 * Math.sin(t0 * 0.9 + k * 1.3) : 0); const c = SAILS[k % SAILS.length];
    put(0, x, y, z, 4.4 * level, c[0], c[1], c[2], KIND.sail);
  }
  return level;
}
