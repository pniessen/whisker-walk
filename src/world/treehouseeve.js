// THE TREEHOUSE VILLAGE: BEAUTY PASS 13 (2026-11-28), weather, night and festive evenings. NET ZERO triangles, no mesh, no caster, no new Points: every slot below is one more slot of the three pooled
// Points treehousefest.js already makes (sparkles S, friends M, soft glows G), so this file is only the plan and the per-frame numbers. Part of the lazy story stage.
//   * A WEATHER EVENT OF THE SEASON (about one slot in four by the walk's clock and the day-part, 70 s long, never over the village's own rain; the caps gate it): a SUMMER (and spring) SHOWER with big drops
//     and splashes on the leaves, then a rainbow arc between two trunks; an AUTUMN MIST drifting between the platforms; a WINTER FLURRY that frosts the rails brighter. Reduced motion: none.
//   * THE NIGHT: a string of little lanterns along each bridge that twinkle in sequence, warm windows with a figure moving behind the glass, a distant soft bell now and then.
//   * THE FESTIVE EVENING by the game's own holiday calendar (holidays.js, the Settings choice holidayDecor, ?holiday=): Christmas fairy lights spiralling up three trunks and red, gold, green and white
//     bulbs on the strings; Hanukkah blue and white ones; Winter Lights gold and ice white; and, in autumn on any other day, a harvest garland (orange, amber and rust, with leaf tassels). Off dresses nothing festive.
// Pure numbers: the date and hour come in (ctx.now, ctx.hour, ctx.eve), no clock is read here.
import { activeHolidays, nightOf } from '../holidays.js';
import { HALO, onShow } from './treehousehalos.js';

/** @typedef {{ kind: string, night: number } | null} Fest the festival the village wears (null: none) */
/** @typedef {{ nb: number, lights: boolean, trunkN: number[], nTrunk: number, harvest: boolean, strM: number, strG: number, tail: number, trunkM: number, trunkG: number, winN: number, sil: number, wxKind: string, drops: number, splash: number, band: number, mistG: number, flakes: number, s: number, m: number, g: number }} EveLayout the plan's slot counts */
/** @typedef {{ dawn: number, night: number, noon: number, gold: number }} DayHours */
/** @typedef {{ dusk: number, dim?: number, night?: number, rh: object | null, sway: number, pulse: number, lit?: (b: number, p: number) => number }} EveFrame */
/** @typedef {{ x: number, y: number, z: number }} EveXyz */
/** @typedef {{ S: object, M: object, G: object, put(pool: never, i: number, x: number, y: number, z: number, r: number, g: number, b: number, a: number): void, o: Record<string, number>, L: object, still: boolean, sd: number, fest: Fest, railAt: (b: number, p: number, off: number, out: EveXyz) => void, trees: { x: number, z: number, r: number }[], windows: EveXyz[], decks: readonly { x: number, y: number, z: number, w: number, d: number }[], ground?: { y?: (x: number, z: number) => number } | null, catAt?: EveXyz, seed?: number, forced?: string | null }} EveHost what the Treehouse hands createEve */
const TAU = Math.PI * 2;
const fr = (/** @type {number} */ v) => v - Math.floor(v);
const sm = (/** @type {number} */ u) => { const t = u < 0 ? 0 : u > 1 ? 1 : u; return t * t * (3 - 2 * t); };
const hx = (/** @type {number} */ i, /** @type {number} */ k) => fr(Math.sin(i * 127.1 + k * 311.7) * 43758.5453);
export const SLOT = 300; // seconds of the walk per weather slot
export const LIFE = 70; // how long one event lasts
export const NIGHT_BELL_GAP = 75;

/** which festival the village wears: { kind: 'christmas'|'hanukkah'|'both'|'winter'|'harvest', night } or null (the same rule as marketfest.js festivalOf; a test holds the two equal). */
export function eveFestival(pick = 'auto', now = new Date(), autumn = false) {
  if (pick === 'off') return null;
  const on = activeHolidays(now);
  let christmas = on.includes('christmas'); let hanukkah = on.includes('hanukkah');
  if (pick === 'christmas' && christmas) hanukkah = false; else if (pick === 'hanukkah' && hanukkah) christmas = false;
  if (christmas || hanukkah) return { kind: christmas && hanukkah ? 'both' : christmas ? 'christmas' : 'hanukkah', night: hanukkah ? nightOf(now) : 0 };
  if (on.includes('winter')) return { kind: 'winter', night: 0 };
  return autumn ? { kind: 'harvest', night: 0 } : null;
}
const PAL = Object.freeze({
  plain: [[1, 0.78, 0.4], [1, 0.66, 0.3]],
  christmas: [[1, 0.25, 0.22], [1, 0.8, 0.35], [0.3, 0.9, 0.4], [1, 0.97, 0.9]],
  hanukkah: [[0.45, 0.65, 1], [0.96, 0.98, 1]],
  winter: [[1, 0.8, 0.42], [0.88, 0.95, 1]],
  harvest: [[1, 0.58, 0.18], [0.95, 0.75, 0.25], [0.8, 0.32, 0.14], [0.62, 0.7, 0.24]],
});
export const paletteOf = (/** @type {Fest} */ fest, /** @type {number} */ i) => { const k = fest ? fest.kind : 'plain'; const p = k === 'both' ? PAL[i % 2 ? 'hanukkah' : 'christmas'] : PAL[/** @type {keyof typeof PAL} */ (k)]; return p[(k === 'both' ? i >> 1 : i) % p.length]; };

/** the slots the plan wants: { s, m, g } counts (n scales them by the rung) and the layout the draw reads. */
export function planEve(/** @type {{ sd: number, fest: Fest, n: (v: number) => number, trunks: number }} */ { sd, fest, n, trunks }) {
  const nb = n(9); const lights = !!fest && fest.kind !== 'harvest';
  const L = /** @type {EveLayout} */ ({ nb, lights, trunkN: lights ? [n(22), n(10), n(10)] : [0, 0, 0], nTrunk: lights ? trunks : 0, harvest: fest?.kind === 'harvest' });
  L.strM = 2 * nb; L.strG = 2 * nb; L.tail = L.harvest ? 2 * nb : 0;
  L.trunkM = L.trunkN.reduce((a, b) => a + b, 0); L.trunkG = L.trunkM;
  L.winN = sd === 3 ? 0 : 3; L.sil = 3;
  L.wxKind = sd < 2 ? 'shower' : sd === 2 ? 'mist' : 'flurry';
  L.drops = L.wxKind === 'shower' ? n(8) : 0; L.splash = L.wxKind === 'shower' ? n(8) : 0; L.band = L.wxKind === 'shower' ? n(36) : 0; L.mistG = L.wxKind === 'mist' ? n(9) : 0; L.flakes = L.wxKind === 'flurry' ? n(26) : 0;
  L.s = L.tail + L.sil + L.splash + L.flakes; L.m = L.strM + L.trunkM + L.sil + L.drops; L.g = L.strG + L.trunkG + L.winN + L.mistG + 4 * L.band;
  return L;
}

/** the weather event at the walk's time: { on 0..1, age } (pure). forced: 'on' | 'off' | null; roll thresholds follow the day-part so a shower likes the afternoon and a mist the dawn. */
export function eventAt(/** @type {number} */ t, /** @type {{ seed?: number, rh: DayHours, sd: number, forced?: string | null }} */ { seed = 0, rh, sd, forced = null }) {
  if (forced === 'off') return { on: 0, age: 0 };
  if (forced === 'on') { const a = t % (LIFE + 10); return { on: sm(a / 8) * (1 - sm((a - (LIFE - 12)) / 12)), age: a }; }
  const k = Math.floor(t / SLOT); const thr = 0.15 + 0.2 * (sd === 2 ? rh.dawn + 0.4 * rh.night : 0.6 * rh.noon + rh.gold);
  if (hx(k, 801 + (seed % 97)) >= thr) return { on: 0, age: 0 };
  const a = t - k * SLOT - (30 + 120 * hx(k, 802)); if (a < 0 || a > LIFE) return { on: 0, age: 0 };
  return { on: sm(a / 8) * (1 - sm((a - (LIFE - 12)) / 12)), age: a };
}

/** createEve(h) -> { draw(t, f), counts }. h: { S, M, G, put, away, o (the offsets), L (the plan), still, sd, fest, ground, railAt, trees, windows, frost, wx }; f: { dusk, dim, night, rh, sway, pulse } */
export function createEve(/** @type {EveHost} */ h) {
  const { S, M, G, o, still, sd, fest, railAt, trees, windows } = h; const L = /** @type {EveLayout} */ (h.L); const put = /** @type {(pool: object, i: number, x: number, y: number, z: number, r: number, g: number, b: number, a: number) => void} */ (h.put); const live = { x: 0, y: 0, z: 0 };
  let gk = 1; // the caps' gate, eased
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => (h.ground?.y ? h.ground.y(x, z) : 0);
  const out = { wx: 0, age: 0, winter: 0 }; const bow = { on: false, x: 0, y: 0, z: 0 }; const hd = { x: 0, z: -1 }; let px = /** @type {number | null} */ (null); let pz = 0;
  function strings(/** @type {number} */ t, /** @type {EveFrame} */ f) {
    const base = still ? 0.85 : 0.18 + 0.82 * f.dusk; const harv = L.harvest;
    for (let b = 0; b < 2; b++) for (let i = 0; i < L.nb; i++) {
      const p = (i + 1) / (L.nb + 1); railAt(b, p, b ? -0.62 : 0.62, live); const sag = 0.2 * Math.sin(Math.PI * fr(p * (L.nb + 1) / 3)); const k = b * L.nb + i; const c = paletteOf(fest, i);
      const lk = f.lit ? f.lit(b, p) : 1; // pass 14: the lantern-lighter lights the string as he goes (1 when no round is on)
      const tw = (still ? 0.9 : 0.55 + 0.45 * Math.max(0, Math.sin(t * 2.4 - i * 0.95 - b * 1.7)) ** 2) * (0.12 + 0.88 * lk); // a ripple of brightness running along the string
      const sw = f.sway * Math.sin(5 * t + k) * 0.12; const a = base * tw * (1 + 0.5 * f.pulse);
      put(M, o.strM + k, live.x + sw, live.y + 0.1 - sag, live.z + sw * 0.4, c[0], c[1], c[2], Math.min(1, a));
      if (harv) put(S, o.tail + k, live.x + sw, live.y - 0.06 - sag, live.z + sw * 0.4, 0.8, 0.4 + 0.2 * hx(k, 5), 0.14, Math.min(1, base * 0.9));
      put(G, o.strG + k, live.x + sw, live.y + 0.1 - sag, live.z + sw * 0.4, c[0], c[1], c[2], Math.min(0.9, 0.2 + 0.7 * base * tw));
    }
  }
  function trunkLights(/** @type {number} */ t, /** @type {EveFrame} */ f) {
    if (!L.lights) return;
    const base = still ? 0.9 : 0.25 + 0.75 * f.dusk; let k = 0;
    for (let tr = 0; tr < L.nTrunk; tr++) {
      const T = trees[tr]; const y0 = gy(T.x, T.z); const hi = tr === 0 ? 6 : 3.2; const lo = tr === 0 ? 0.9 : 0.5; const cnt = L.trunkN[tr];
      for (let i = 0; i < cnt; i++, k++) {
        const u = (i + 0.5) / cnt; const a = u * TAU * (tr ? 2.2 : 3.2) + tr * 1.3; const r = T.r + 0.2; const c = paletteOf(fest, i + tr);
        const tw = still ? 0.9 : 0.45 + 0.55 * Math.max(0, Math.sin(t * 2 - i * 0.8 + tr)) ** 2;
        const bx = T.x + Math.cos(a) * r; const by = y0 + lo + (hi - lo) * u; const bz = T.z + Math.sin(a) * r;
        put(M, o.trunkM + k, bx, by, bz, c[0], c[1], c[2], Math.min(1, base * tw)); put(G, o.trunkG + k, bx, by, bz, c[0], c[1], c[2], Math.min(0.8, 0.15 + 0.6 * base * tw));
      }
    }
  }
  function windowsAt(/** @type {number} */ t, /** @type {EveFrame} */ f) { // the windows glow warm at night with a figure that moves behind them now and then (pass 14: the glow thins while the figure shows, so the dark shape reads from the play camera)
    const glow = still ? 0.8 : sm((/** @type {DayHours} */ (f.rh).gold + /** @type {DayHours} */ (f.rh).night) * 1.2);
    for (let w = 0; w < 3; w++) {
      const q = windows[w]; const seen = onShow(q);
      const u = still ? 0.3 : fr(t / 23 + w * 0.31); const show = seen * glow * (still ? 1 : sm(u * 8) * (1 - sm((u - 0.55) / 0.1))) * (still ? 0.8 : 1);
      if (L.winN) put(G, o.winN + w, q.x, q.y, q.z, 1, 0.74, 0.38, seen * HALO.window * (0.4 + 0.6 * glow) * (1 - 0.6 * show) * (still ? 1 : 0.94 + 0.06 * Math.sin(t * 1.9 + w)));
      const dx = still ? 0 : 0.1 * Math.sin(t * 0.5 + w * 2);
      put(M, o.sil + w, q.x + dx, q.y - 0.12, q.z + 0.03, 0.08, 0.05, 0.04, show * 0.95); put(S, o.silH + w, q.x + dx, q.y + 0.1, q.z + 0.03, 0.08, 0.05, 0.04, show * 0.95);
    }
  }
  function weather(/** @type {number} */ t) {
    const w = still ? 0 : gk * out.wx; const age = out.age; const c = /** @type {EveXyz} */ (h.catAt);
    if (L.wxKind === 'shower') {
      for (let i = 0; i < L.drops; i++) { const u = fr(t * (0.9 + 0.25 * hx(i, 3)) + hx(i, 4)); // big drops falling through the canopy near her
        put(M, o.drops + i, c.x + (hx(i, 5) - 0.5) * 18, c.y + 5.5 - 5.2 * u, c.z + (hx(i, 6) - 0.5) * 18, 0.75, 0.88, 1, w * 0.8 * (u < 0.9 ? 1 : 0)); }
      for (let i = 0; i < L.splash; i++) { const u = fr(t / 1.7 + hx(i, 7)); const d = h.decks[i % h.decks.length]; // splashes on the deck tops
        put(S, o.splash + i, d.x + (hx(i, 10) - 0.5) * d.w * 0.8, d.y + 0.08 + 0.4 * u * (1 - u), d.z + (hx(i, 11) - 0.5) * d.d * 0.8, 0.85, 0.95, 1, w * (1 - u) * 0.9); }
      const rb = sm((age - 38) / 14) * (1 - sm((age - 62) / 8)) * w; // the rainbow comes as the shower thins
      if (age < 3 || !bow.on) { bow.on = true; bow.x = c.x + hd.x * 14; bow.z = c.z + hd.z * 14; bow.y = gy(bow.x, bow.z); } // it stands where she was heading when the shower began, and stays there
      const half = 8; const mx = bow.x; const mz = bow.z; const dxu = -hd.z; const dzu = hd.x;
      const cols = [[1, 0.3, 0.28], [1, 0.82, 0.3], [0.4, 0.9, 0.45], [0.35, 0.55, 1]]; const y0 = bow.y;
      for (let bd = 0; bd < 4; bd++) for (let i = 0; i < L.band; i++) { const th = Math.PI * (i / Math.max(1, L.band - 1)); const r = half - bd * 0.7; const k = cols[bd]; // pass 14: four bands, wider and higher a smaller arc, nearer, so the whole of it sits in the play camera's picture
        put(G, o.band + bd * L.band + i, mx + Math.cos(th) * dxu * r, y0 + Math.sin(th) * r * 0.8, mz + Math.cos(th) * dzu * r, k[0], k[1], k[2], Math.min(1, rb * 1.15)); }
    } else if (L.wxKind === 'mist') {
      for (let i = 0; i < L.mistG; i++) { const q = t * 0.04 + i * 1.7; const d = h.decks[i % h.decks.length];
        put(G, o.mistG + i, d.x + 3 * Math.sin(q) + (hx(i, 9) - 0.5) * 4, d.y + 0.6 + 0.3 * Math.sin(q * 1.3), d.z + 3 * Math.cos(q * 0.8), 0.95, 0.9, 0.82, w * 0.5); }
    } else {
      for (let i = 0; i < L.flakes; i++) { const u = fr(t / (9 + 4 * hx(i, 3)) + hx(i, 4));
        put(S, o.flakes + i, c.x + (hx(i, 5) - 0.5) * 16 + 1.2 * Math.sin(u * 9 + i) + u * 3, c.y + 5 - 5.3 * u, c.z + (hx(i, 6) - 0.5) * 16 + 2, 1, 1, 1, w * 0.95 * (u < 0.92 ? 1 : 0)); }
    }
    out.winter = L.wxKind === 'flurry' ? w : 0;
  }
  return {
    out,
    draw(/** @type {number} */ t, /** @type {EveFrame} */ f, /** @type {number} */ gate, /** @type {EveXyz} */ catAt) {
      h.catAt = catAt; if (px !== null && !still) { const mx = catAt.x - px; const mz = catAt.z - pz; const m = Math.hypot(mx, mz); if (m > 0.02 && m < 3) { hd.x = hd.x * 0.97 + (mx / m) * 0.03; hd.z = hd.z * 0.97 + (mz / m) * 0.03; const q = Math.hypot(hd.x, hd.z) || 1; hd.x /= q; hd.z /= q; } } px = catAt.x; pz = catAt.z;
      const target = gate > 0 ? 1 : 0; gk += (target - gk) * (still ? 1 : 0.04);
      const e = still ? { on: 0, age: 0 } : eventAt(t, { seed: h.seed, rh: /** @type {DayHours} */ (f.rh), sd, forced: h.forced });
      out.wx = e.on; out.age = e.age; if (e.on <= 0) bow.on = false;
      strings(t, f); trunkLights(t, f); windowsAt(t, f); weather(t);
    },
  };
}
