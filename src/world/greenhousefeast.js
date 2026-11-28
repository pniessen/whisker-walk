// =============================================================================
// THE GREENHOUSE'S FESTIVE EVENINGS (beauty pass 13, 2026-11-28). Dots only, in the seasons layer's existing pooled Points (the slots are
// handed in by greenhouseseasons.js): no mesh, no triangle, no caster, no light, no collider, no word, no gameplay effect.
// The game's own holiday mechanism (holidays.js activeHolidays and nightOf, the Settings choice 'holidayDecor' the walk hands in as
// ctx.holidayDecor, and `?holiday=` as everywhere); 'off' shows none, harvest included. The same rule as marketfest.js festivalOf and
// holidaydecor.js decorSet (a chosen holiday that is not in its window falls back to Automatic); a test holds it equal to the Market's.
//   * FAIRY LIGHTS strung along the Palm House's south glass eave and wound round the court arch's pillars, twinkling in sequence:
//     Christmas red, gold and green; Hanukkah blue and white; Winter Lights gold and ice; the autumn fair warm amber.
//   * A CHRISTMAS POINSETTIA BED: three red-and-gold poinsettias in bloom in the west catnip bed, opening over the first seconds.
//   * A HANUKKAH LANTERN on the potting bench: a blue-white glow and a small flame that flickers (a candle each night, up to eight).
//   * AUTUMN HARVEST BASKETS (on any autumn day that is no holiday): three baskets of apples, squash and wheat by the fountain, the east
//     catnip bed and the potting bench.
// Reduced motion keeps all of it still (full bloom, steady glow, no twinkle). The lights glow brighter as the evening comes.
// A pure function of the walk's seconds; the date arrives as `now`, never read here.
// =============================================================================
import { activeHolidays, nightOf } from '../holidays.js';
import * as P from './greenhouseplan.js';

const TAU = Math.PI * 2;
const sst = (u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
export const LIGHTS = 24, POINS = 15, LANTERN = 3, BASKETS = 9;
const NEEDED = LIGHTS + Math.max(POINS, BASKETS) + LANTERN;
export const FEAST_COUNT = NEEDED; // lights, then the poinsettias or the baskets (never both), then the lantern

const PAL = Object.freeze({
  christmas: [[1, 0.12, 0.1], [1, 0.76, 0.22], [0.15, 0.9, 0.3]],
  hanukkah: [[0.25, 0.5, 1], [0.95, 0.98, 1], [0.55, 0.78, 1]],
  winter: [[1, 0.8, 0.35], [0.78, 0.92, 1], [1, 0.92, 0.65]],
  harvest: [[1, 0.55, 0.12], [0.95, 0.3, 0.12], [1, 0.78, 0.2]],
});
const RED = [0.95, 0.1, 0.12], GOLD = [1, 0.82, 0.25], LEAFG = [0.2, 0.55, 0.2];
const BASKET = [[3.9, 15.4], [P.CATNIP_BEDS[1].x + 1.7, P.CATNIP_BEDS[1].z + 1.1], [P.POTTING.x - 1.9, P.POTTING.z - 1.4]];
const PRODUCE = [[0.9, 0.18, 0.15], [0.95, 0.55, 0.12], [0.95, 0.8, 0.25]];

// the festival the greenhouse wears: { kind: 'christmas'|'hanukkah'|'both'|'winter'|'harvest', christmas, hanukkah, night } or null
export function festivalOf(pick = 'auto', now = undefined, season = null) {
  if (pick === 'off') return null;
  const on = activeHolidays(now);
  let christmas = on.includes('christmas');
  let hanukkah = on.includes('hanukkah');
  if (pick === 'christmas' && christmas) hanukkah = false;
  else if (pick === 'hanukkah' && hanukkah) christmas = false;
  if (christmas || hanukkah) return { kind: christmas && hanukkah ? 'both' : christmas ? 'christmas' : 'hanukkah', christmas, hanukkah, night: hanukkah ? nightOf(now) : 0 };
  if (on.includes('winter')) return { kind: 'winter', christmas: false, hanukkah: false, night: 0 };
  if (season === 'autumn') return { kind: 'harvest', christmas: false, hanukkah: false, night: 0 };
  return null;
}

// where the string's bulbs hang: the south eave (swags between the ribs) and four turns round the arch's pillars
export function lightAt(i) {
  if (i < LIGHTS - 4) { const u = (i % 4) / 3, x = P.PALM_HOUSE.x0 + 1 + (P.PALM_HOUSE.x1 - P.PALM_HOUSE.x0 - 2) * (i / (LIGHTS - 5)); return [x, P.PALM_HOUSE.wallH - 0.12 - 0.42 * Math.sin(Math.PI * u), P.PALM_HOUSE.z1 + 0.16]; }
  const k = i - (LIGHTS - 4), side = k < 2 ? -1 : 1;
  return [P.RETURN_ARCH.x + side * (P.RETURN_ARCH.pillarGap + 0.1), 0.7 + 0.7 * (k % 2) + 0.3 * k, P.RETURN_ARCH.z];
}

/** writes the festive dots into slots j0 .. j0 + FEAST_COUNT - 1 of the seasons' Points; `put(j, x, y, z, rgb, a, size)` and `hide(j)` are the layer's own */
export function feastDots({ put, hide, j0, fest, clock, still, lite = false, evening = 0 }) {
  let j = j0;
  const end = j0 + FEAST_COUNT;
  if (!fest) { for (; j < end; j++) hide(j); return; }
  const pal = PAL[fest.kind === 'both' ? 'christmas' : fest.kind];
  const glow = 0.78 + 0.22 * evening, bright = 0.85 + 0.15 * evening;
  for (let i = 0; i < LIGHTS; i++, j++) {
    if (lite && (i & 1)) { hide(j); continue; }
    const tw = still ? 0.9 : 0.55 + 0.45 * Math.max(0, Math.sin(clock * 2.1 - i * 0.85)) ** 2;
    const c = pal[i % pal.length], p = lightAt(i);
    put(j, p[0], p[1], p[2], c, Math.min(1, glow * bright * (0.35 + 0.65 * tw) + 0.1), (0.8 + 0.2 * evening) * (0.88 + 0.12 * tw));
  }
  const bloom = still ? 1 : sst(clock / 14);
  if (fest.kind === 'christmas' || fest.kind === 'both') {
    const bed = P.CATNIP_BEDS[0];
    for (let q = 0; q < 3; q++) {
      const cx = bed.x + (q - 1) * 0.72, cz = bed.z + 0.12 * Math.sin(q * 2.1), r = 0.16 + 0.2 * bloom;
      for (let k = 0; k < 4; k++, j++) { const a = (k / 4) * TAU + q * 0.6; put(j, cx + Math.cos(a) * r, 0.52 + 0.1 * bloom, cz + Math.sin(a) * r * 0.9, RED, 0.97, 0.36 + 0.2 * bloom); }
      put(j++, cx, 0.64 + 0.1 * bloom, cz, GOLD, 0.97, 0.22 + 0.1 * bloom);
    }
  } else if (fest.kind === 'harvest') {
    for (let q = 0; q < 3; q++) {
      const b = BASKET[q];
      put(j++, b[0], 0.16, b[1], [0.58, 0.36, 0.16], 0.97, 1.3);
      put(j++, b[0] - 0.12, 0.3, b[1], PRODUCE[q % 3], 0.97, 0.6);
      put(j++, b[0] + 0.12, 0.3, b[1] + 0.05, PRODUCE[(q + 1) % 3], 0.97, 0.55);
    }
  }
  for (; j < j0 + LIGHTS + Math.max(POINS, BASKETS); j++) hide(j);
  if (fest.kind === 'hanukkah' || fest.kind === 'both') {
    const x = P.POTTING.x + 1.15, z = P.POTTING.z - 0.1, y = P.POTTING.h + 0.16, fl = still ? 1 : 0.88 + 0.12 * Math.sin(clock * 5.3) * Math.sin(clock * 3.1 + 1);
    put(j++, x, y + 0.04, z, PAL.hanukkah[2], 0.55 * fl * glow, 4);
    put(j++, x, y, z, [0.6, 0.8, 1], 1, 1.7);
    put(j++, x, y + 0.1, z, [1, 0.98, 0.9], 0.97 * fl, 0.7 + 0.05 * Math.min(8, Math.max(1, fest.night || 1)));
  } else for (; j < end; j++) hide(j);
}
