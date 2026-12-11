// SNOWVILLE, BEAUTY PASS 14: THE TOWN'S PEOPLE AND THE SEASON'S RHYTHM. NET ZERO triangles, meshes and casters: no new object at all. Every slot below is one more slot of pass 12's pooled Points ("snowville:night",
// normal blending, darker and bluer tints, one CanvasTexture atlas that gains a ring cell), so this file is only the plan and the per-frame numbers. Part of the lazy story stage; nothing here runs at start-up.
//   (a) THE TOWN ON THE CLOCK (the walk's hour, weather.state.hour, which comes from the overridable `now`): the shop doors (baker, east and west cottages) open in the morning with a puff of warm light and one soft
//       bell, then stand warmly open until the evening; the baker's tray of loaves in the window with steam; two kids sledding the hill's track on a loop (one soft squeal at a time, never two voices at once);
//       a snow-shoveller clearing the path's edge; a postman with his sack walking his round from door to door; the shoveller and the postman wave (a mitten lifts and swings) when she passes.
//   (b) THE REAL HOLIDAY through the game's own mechanism (holidays.js, the Settings choice holidayDecor, ?holiday=; the same rule as treehouseeve.js eveFestival and holidaydecor.js decorSet, a test holds them equal):
//       a gift-wrapped wreath on every cottage door (ring, bow and a soft glow), a lit town tree on the square (Christmas), the menorah's flames on the baker's sill (Hanukkah, one more each night), a glow behind
//       each light on the notice board's string (any holiday). 'off' shows none. The festival-date logic (snowvillefestival.js festivalAt) is untouched: the night module's `rich` only makes evenings richer.
//   (d) A CALM SURPRISE: on some winter evenings (more often on the festival evenings) a SNOW-GLOBE MOMENT: once a walk the whole square glimmers with falling sparkles for about fourteen seconds, with one glassy chime.
// Ordinary days are gentler; festive evenings richer. Reduced motion = still (doors open by the hour, the tray, the sledders waiting on the hill, the shoveller and postman standing, the wreaths; no puff, steam, sled
// run, wave, twinkle or globe). Lite = fewer slots. Draws no random number, reads no clock (the date comes in as `now`, the hour from the weather, time as `t`). Everything is pooled: nothing grows.
import * as P from './snowvilleplan.js';
import { iceChime, villageBell, squeal } from './snowvillesound.js';
import { activeHolidays, nightOf } from '../holidays.js';

const hash = (/** @type {number} */ n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const sm = (/** @type {number} */ u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const TAU = Math.PI * 2;
export const DOT = 0; export const PERSON = 1; export const BUST = 2; export const STAR = 3; export const BAR = 4; export const POOL = 5; export const RING = 6;
export const FOLK = Object.freeze({
  scale: Object.freeze({ high: 1, low: 0.7, lite: 0.4 }), shops: Object.freeze(['baker', 'east1', 'west1']), openStart: 3, openGap: 5, openSecs: 2.6, globeFrom: 45, globeSpan: 30, globeLast: 600, globeSecs: 14,
  sled: Object.freeze({ period: 26, slide: 0.34, dx: -1.6 }), soundGap: 9, hearNear: 30, waveNear: 5.5,
});
const MON = Object.freeze([10, 11, 0, 1, 2]); // the winter months: Nov to Mar (getMonth)
const SHOP_CELLS = 3; const TRAY = 3; const STEAM = 4; const KID = 5; const SHOV = 7; const POST = 6; const WREATH = 3; const TREE = 12; const BOARD = 7; const MENORAH = 9; const GLOBE = 36;

// ---- pure helpers ----------------------------------------------------------------------------------------------------------------------------------------
/** Which holiday the town wears: { christmas, hanukkah, winter, night } or null. The same rule as treehouseeve.js eveFestival (a chosen holiday not in its window falls back to Automatic; 'off' none). Pure: `now` is a Date. */
export function festOf(pick = 'auto', now = new Date()) {
  if (pick === 'off') return null;
  const on = activeHolidays(now);
  let christmas = on.includes('christmas'); let hanukkah = on.includes('hanukkah');
  if (pick === 'christmas' && christmas) hanukkah = false; else if (pick === 'hanukkah' && hanukkah) christmas = false;
  const winter = on.includes('winter');
  if (!christmas && !hanukkah && !winter) return null;
  return { christmas, hanukkah, winter, night: hanukkah ? nightOf(now) : 0 };
}
/** How much of the town is out by the hour h (0 .. 24): 0 at night, 1 from morning to the dusk. Pure. */
export const outAt = (/** @type {number} */ h) => sm((h - 6.5) / 1) * (1 - sm((h - 17.5) / 1.2));
/** The morning (the doors' opening scene) 0 .. 1: 1 from 06:00 to 09:30. Pure. */
export const morningOf = (/** @type {number} */ h) => sm((h - 5.8) / 0.4) * (1 - sm((h - 9.5) / 0.4));
export const doorsAt = (/** @type {number} */ h) => sm((h - 5.9) / 0.3) * (1 - sm((h - 17.5) / 0.6)); // shop doors open from early morning to the dusk
export const kidsAt = (/** @type {number} */ h) => sm((h - 9) / 0.7) * (1 - sm((h - 16.4) / 0.8));
export const shovelAt = (/** @type {number} */ h) => sm((h - 6.8) / 0.6) * (1 - sm((h - 12) / 0.8));
export const postAt = (/** @type {number} */ h) => sm((h - 9.4) / 0.6) * (1 - sm((h - 15.6) / 0.8));
export const trayAt = (/** @type {number} */ h) => sm((h - 5.5) / 0.6) * (1 - sm((h - 11.2) / 0.8));
/** The door's opening swell 0 .. 1 at walk time t for shop number i in a morning (opens at openStart + i * openGap); outside the morning, or in reduced motion, 1 (steady). Pure. */
export const openSwell = (/** @type {number} */ i, /** @type {number} */ t, /** @type {number} */ morning, motion = true) => (motion && morning > 0.5 ? sm((t - FOLK.openStart - i * FOLK.openGap) / FOLK.openSecs) : 1);
/** The kids' track: the sled run's corner points (snowvilledetailplan.js SLED_KEEP, a test holds them equal) shifted aside by sled.dx, with their running lengths. */
export const KEEP = Object.freeze([[22.4, -15.2], [26.2, -13.2], [27.6, -10.2], [26.0, -7.2], [27.0, -3.8], [24.6, -0.6], [22.2, 1.4]]);
const TRACK = KEEP.map(([x, z]) => [x + FOLK.sled.dx, z]); const TLEN = [0]; for (let i = 1; i < TRACK.length; i++) TLEN.push(TLEN[i - 1] + Math.hypot(TRACK[i][0] - TRACK[i - 1][0], TRACK[i][1] - TRACK[i - 1][1]));
/** A point on the kids' track at u (0 top .. 1 foot): { x, z, hx, hz } (the heading downhill). Pure. */
export function trackAt(/** @type {number} */ u, out = { x: 0, z: 0, hx: 0, hz: 1 }) {
  const d = Math.min(1, Math.max(0, u)) * TLEN[TLEN.length - 1]; let i = 1; while (i < TLEN.length - 1 && TLEN[i] < d) i++;
  const a = TRACK[i - 1]; const b = TRACK[i]; const k = (d - TLEN[i - 1]) / (TLEN[i] - TLEN[i - 1] || 1); const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  out.x = a[0] + (b[0] - a[0]) * k; out.z = a[1] + (b[1] - a[1]) * k; out.hx = (b[0] - a[0]) / l; out.hz = (b[1] - a[1]) / l; return out;
}
/** A kid's phase in the loop at time T (kid 0 or 1, half a loop apart): { u (0 .. 1 along the track), sliding (down) or walking back up, cycle (which run) }. Pure. */
export function kidAt(/** @type {number} */ who, /** @type {number} */ T) {
  const S = FOLK.sled; const c = T / S.period + who * 0.5; const n = Math.floor(c); const f = c - n;
  if (f < S.slide) { const v = f / S.slide; return { u: v * v * (1.6 - 0.6 * v) * 0.999, sliding: true, cycle: n }; }
  const v = (f - S.slide) / (1 - S.slide); return { u: 1 - v, sliding: false, cycle: n };
}
const doorFront = (/** @type {string} */ id, back = 1.3) => { const c = P.COTTAGES.find((k) => k.id === id); return [/** @type {NonNullable<typeof c>} */ (c).x + Math.sin(/** @type {NonNullable<typeof c>} */ (c).yaw) * (/** @type {NonNullable<typeof c>} */ (c).d / 2 + back), /** @type {NonNullable<typeof c>} */ (c).z + Math.cos(/** @type {NonNullable<typeof c>} */ (c).yaw) * (/** @type {NonNullable<typeof c>} */ (c).d / 2 + back)]; };
const ROUTE = [doorFront('east1'), [3.2, 8], doorFront('baker'), [3.2, 8]]; const SEG = ROUTE.map((p, i) => { const q = ROUTE[(i + 1) % ROUTE.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); });
const PAUSE = 4; const SPEED = 1.5; const LOOP = SEG.reduce((a, b) => a + b / SPEED, 0) + 2 * PAUSE;
/** The postman at time T on his round: { x, z, hx, hz, walking, stop (index of the door he stands at, or -1) }. East door, the square, the baker's door, the square, again. Pure. */
export function postmanAt(/** @type {number} */ T, out = { x: 0, z: 0, hx: 0, hz: 1, walking: true, stop: -1 }) {
  let u = ((T % LOOP) + LOOP) % LOOP;
  for (let i = 0; i < ROUTE.length; i++) {
    const p = ROUTE[i]; const q = ROUTE[(i + 1) % ROUTE.length]; const pause = i === 0 || i === 2 ? PAUSE : 0;
    if (u < pause) { out.x = p[0]; out.z = p[1]; out.walking = false; out.stop = i; return out; }
    u -= pause; const w = SEG[i] / SPEED;
    if (u < w) { const k = u / w; out.x = p[0] + (q[0] - p[0]) * k; out.z = p[1] + (q[1] - p[1]) * k; const l = SEG[i] || 1; out.hx = (q[0] - p[0]) / l; out.hz = (q[1] - p[1]) / l; out.walking = true; out.stop = -1; return out; }
    u -= w;
  }
  out.x = ROUTE[0][0]; out.z = ROUTE[0][1]; out.walking = false; out.stop = 0; return out;
}
/** The snow-globe moment at walk time t: 0 before and after, a swell between (globeSecs long). Pure. */
export const globeAt = (/** @type {number} */ u) => (u < 0 || u > FOLK.globeSecs ? 0 : sm(u / 2) * sm((FOLK.globeSecs - u) / 3));
/** Is this a globe evening? A winter month, the evening, and the date's own draw (about one evening in three, four in five on festival evenings). Pure. */
export function globeEvening(/** @type {Date} */ now, /** @type {number} */ eve, /** @type {boolean} */ rich) {
  if (!MON.includes(now.getMonth()) || eve < 0.5) return false;
  const key = now.getFullYear() * 400 + now.getMonth() * 31 + now.getDate(); return hash(key + 7) < (rich ? 0.8 : 0.33);
}
/** How many slots the folk plan takes for a rung and the town's holiday dress (null: none). */
export function folkCount(rung = 'high', fest = /** @type {{ christmas?: boolean, hanukkah?: boolean, winter?: boolean, night: number } | null} */ (null)) {
  const K = FOLK.scale[/** @type {keyof typeof FOLK.scale} */ (rung)]; const n = (/** @type {number} */ v) => Math.max(1, Math.round(v * K)); const cots = K < 0.5 ? 3 : K < 1 ? 5 : P.COTTAGES.length;
  return FOLK.shops.length * SHOP_CELLS + TRAY + STEAM + 2 * KID + SHOV + POST + (fest ? cots * WREATH + (fest.christmas ? n(TREE) : 0) + n(BOARD) + (fest.hanukkah ? MENORAH : 0) : 0) + n(GLOBE);
}

// ---- colours (linear: darker and bluer than they look, since the layer blends normally over bright snow) ------------------------------------------------------
const GLOW = [1, 0.7, 0.32]; const SPILL = [1, 0.58, 0.2]; const COAT_S = [0.1, 0.24, 0.12]; const COAT_P = [0.1, 0.16, 0.42]; const SACK = [0.42, 0.28, 0.14]; const HATC = [0.07, 0.07, 0.12]; const SKIN = [0.95, 0.74, 0.58]; const WOOD = [0.38, 0.22, 0.1];
const COATS = [[0.62, 0.16, 0.2], [0.12, 0.45, 0.5]]; const SLED = [0.7, 0.14, 0.12]; const LOAF = [0.7, 0.42, 0.14]; const STEAMC = [0.7, 0.74, 0.86]; const POWDER = [0.55, 0.68, 0.95];
const GREENW = [0.08, 0.36, 0.14]; const BOWS = [[0.82, 0.08, 0.1], [0.9, 0.62, 0.12], [0.1, 0.55, 0.3], [0.9, 0.9, 0.95]]; const BLUEW = [0.18, 0.4, 0.85]; const SILVER = [0.8, 0.86, 0.96]; const GOLDW = [0.9, 0.7, 0.22];
const TREEC = [[0.9, 0.12, 0.12], [0.95, 0.7, 0.15], [0.15, 0.7, 0.3], [0.95, 0.92, 0.8], [0.2, 0.45, 0.95]]; const FLAME = [1, 0.8, 0.35]; const GLOBEC = [[0.86, 0.6, 0.12], [0.3, 0.55, 0.95], [0.95, 0.85, 0.5], [0.6, 0.8, 1]];
const TREE_AT = Object.freeze({ x: 0.5, z: 13, s: 1.5 }); // (the decor's tree: holidayspots.js SNOWVILLE.tree, a test holds them equal)
const BOARD_AT = Object.freeze({ x: -9.5, z: 11, yaw: 0.5, y: 2.42, half: 1.1 });
const SQUARE = Object.freeze({ x: -2, z: 9.5, r: 9 }); // the square the globe fills

const lerp3 = (/** @type {number[]} */ out, /** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number} */ k) => { out[0] = a[0] + (b[0] - a[0]) * k; out[1] = a[1] + (b[1] - a[1]) * k; out[2] = a[2] + (b[2] - a[2]) * k; return out; };

/** The folk of one walk. `put(i, cell, x, y, z, rgb, a, size)` writes one slot of the night Points (i counted from this plan's own start); `n` is folkCount's value for the same rung and dress. */
/** @param {{ put: (i: number, cell: number, x: number, y: number, z: number, rgb: number[], a: number, size: number) => void, audio?: unknown, rung?: string, motion?: boolean, fest?: { christmas?: boolean, hanukkah?: boolean, winter?: boolean, night: number } | null, now?: Date | null, rich?: boolean, people?: import('./snowvillepeople.js').VillagerSink | null }} opts */
export function createFolk({ put, audio = null, rung = 'high', motion = true, fest = /** @type {{ christmas?: boolean, hanukkah?: boolean, winter?: boolean, night: number } | null} */ (null), now = null, rich = false, people = /** @type {import('./snowvillepeople.js').VillagerSink | null} */ (null) }) {
  const K = FOLK.scale[/** @type {keyof typeof FOLK.scale} */ (rung)]; const n = (/** @type {number} */ v) => Math.max(1, Math.round(v * K)); const date = now ?? new Date();
  const cots = K < 0.5 ? P.COTTAGES.slice(0, 3) : K < 1 ? P.COTTAGES.slice(0, 5) : P.COTTAGES.slice(); const nTree = fest?.christmas ? n(TREE) : 0; const nBoard = fest ? n(BOARD) : 0; const nMen = fest?.hanukkah ? MENORAH : 0;
  const o = /** @type {Record<string, number>} */ ({}); let N = 0; const take = (/** @type {string} */ k, /** @type {number} */ c) => { o[k] = N; N += c; };
  take('shop', FOLK.shops.length * SHOP_CELLS); take('tray', TRAY + STEAM); take('kid', 2 * KID); take('shov', SHOV); take('post', POST); take('wreath', fest ? cots.length * WREATH : 0); take('tree', nTree); take('board', nBoard); take('men', nMen); take('globe', n(GLOBE));
  const st = { globeAt: -1, globeDone: false, globes: 0, nextSound: 6, sounds: 0, opened: [false, false, false], bells: 0, squeals: 0, lastRun: [-99, -99], waved: /** @type {Record<number, boolean>} */ ({}), waves: 0, count: N, globe: 0, door: [0, 0, 0], shown: { kids: 0, shov: 0, post: 0, tray: 0, doors: 0 } };
  const tr = { x: 0, z: 0, hx: 0, hz: 1 }; const pm = { x: 0, z: 0, hx: 0, hz: 1, walking: true, stop: -1 }; const tmp = [0, 0, 0]; const tmp2 = [0, 0, 0];
  const shops = FOLK.shops.map((id) => { const c = P.COTTAGES.find((k) => k.id === id); const s = Math.sin(/** @type {NonNullable<typeof c>} */ (c).yaw); const co = Math.cos(/** @type {NonNullable<typeof c>} */ (c).yaw); const f = (/** @type {number} */ lx, /** @type {number} */ lz) => [/** @type {NonNullable<typeof c>} */ (c).x + lx * co + lz * s, /** @type {NonNullable<typeof c>} */ (c).z - lx * s + lz * co]; const door = f(0, /** @type {NonNullable<typeof c>} */ (c).d / 2 + 0.12); const spill = f(0, /** @type {NonNullable<typeof c>} */ (c).d / 2 + 1.5); return { c, door, spill, y: P.snowY(/** @type {NonNullable<typeof c>} */ (c).x, /** @type {NonNullable<typeof c>} */ (c).z) }; });
  const baker = shops[0];
  const sound = (/** @type {number} */ t, /** @type {{ x: number, z: number }} */ cat, /** @type {number} */ x, /** @type {number} */ z, /** @type {string} */ kind, /** @type {number} */ k) => { // ONE soft sound at a time: this layer's own gap, and only near her
    if (!motion || t < st.nextSound || Math.hypot(cat.x - x, cat.z - z) > FOLK.hearNear) return false;
    let ok = false; try { ok = kind === 'bell' ? villageBell(audio, 12 + k, 0.22) : kind === 'squeal' ? squeal(audio, k, 1) : iceChime(audio, 30 + k, 0.7); } catch { /* optional */ }
    if (ok) { st.nextSound = t + FOLK.soundGap; st.sounds++; }
    return ok;
  };
  const person = (/** @type {number} */ k, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ H, /** @type {number[]} */ rgb, /** @type {number} */ a, extra = 0) => { const S = H / 0.86; put(k, PERSON, x, y + 0.45 * S + extra, z, rgb, a * flat(), S); return S; };
  const flat = () => (people?.on ? 0 : 1); // (with the jointed villagers about, the sprite figure and the dots on it stay out)

  /** @param {{ t: number, cat: { x: number, z: number }, h: number, eve: number, night: number, fwd?: { x: number, z: number } | null, busy?: boolean }} a */
  function step({ t, cat, h, eve, night, fwd, busy = false }) {
    const T = motion ? t : 0; const rxv = fwd ? -fwd.z : 1; const rzv = fwd ? fwd.x : 0; const rl = Math.hypot(rxv, rzv) || 1; const rx = rxv / rl; const rz = rzv / rl; // (the camera's right)
    const morn = morningOf(h); const openD = doorsAt(h); const day = 1 - night; const dayK = rich ? 1 : 0.85;
    // ---- shop doors: a warm spill on the snow, the lit doorway, and (in the morning) a puff of warm light when it opens, with one soft bell
    let doorsOn = 0;
    for (let i = 0; i < shops.length; i++) {
      const s = shops[i]; const k = o.shop + i * SHOP_CELLS; const sw = openSwell(i, T, morn, motion); const a = openD * sw; doorsOn += a; st.door[i] = a;
      if (motion && morn > 0.5 && !st.opened[i] && t >= FOLK.openStart + i * FOLK.openGap) { st.opened[i] = true; st.bells++; sound(t, cat, s.door[0], s.door[1], 'bell', i); }
      const puff = motion && morn > 0.5 ? Math.sin(Math.min(1, Math.max(0, (T - FOLK.openStart - i * FOLK.openGap) / 4.5)) * Math.PI) : 0;
      put(k, POOL, s.spill[0], s.y + 0.07, s.spill[1], SPILL, 0.72 * a * (0.6 + 0.4 * day), 4.6); // (pass 15: a deeper amber, wider and stronger, so the morning's warm light reads at the play camera; normal blending cannot blow the snow out)
      put(k + 1, DOT, s.door[0], s.y + 0.95, s.door[1], GLOW, 0.95 * a * (0.6 + 0.4 * day), 2.1);
      put(k + 2, DOT, s.door[0], s.y + 1.2 + 0.5 * puff, s.door[1], [1, 0.8, 0.46], 0.9 * puff * a, 0.9 + 1.0 * puff);
    }
    st.shown.doors = doorsOn;
    // ---- the baker's tray (three loaves on the window sill) and its steam
    { const tY = trayAt(h); st.shown.tray = tY; const c = baker.c; const s = Math.sin(/** @type {NonNullable<typeof c>} */ (c).yaw); const co = Math.cos(/** @type {NonNullable<typeof c>} */ (c).yaw); const lx = -/** @type {NonNullable<typeof c>} */ (c).w * 0.32; const lz = /** @type {NonNullable<typeof c>} */ (c).d / 2 + 0.3; const wx = /** @type {NonNullable<typeof c>} */ (c).x + lx * co + lz * s; const wz = /** @type {NonNullable<typeof c>} */ (c).z - lx * s + lz * co; const wy = baker.y + /** @type {NonNullable<typeof c>} */ (c).h * 0.55 - 0.2;
      for (let j = 0; j < TRAY; j++) put(o.tray + j, DOT, wx + rx * (j - 1) * 0.2, wy + 0.04, wz + rz * (j - 1) * 0.2, LOAF, 0.95 * tY, 0.17);
      for (let j = 0; j < STEAM; j++) { const u = ((T * 0.22 + j / STEAM) % 1 + 1) % 1; put(o.tray + TRAY + j, DOT, wx + rx * (j - 1.5) * 0.15 + 0.15 * Math.sin(u * 7 + j), wy + 0.2 + 0.9 * u, wz + rz * (j - 1.5) * 0.15, STEAMC, 0.5 * tY * Math.min(1, u / 0.15) * (1 - u) * (motion ? 1 : 0.6), 0.3 + 0.5 * u); } }
    // ---- two kids on the hill's track
    const kA = kidsAt(h); st.shown.kids = kA;
    for (let who = 0; who < 2; who++) {
      const k = o.kid + who * KID; const ph = motion ? kidAt(who, t) : { u: 0.02 + 0.03 * who, sliding: false, cycle: 0 }; trackAt(ph.u, tr); const y = P.snowY(tr.x, tr.z) + 0.04;
      const hasSled = ph.sliding || !motion; const lean = ph.sliding ? 0.12 : 0;
      const S = person(k, tr.x, y, tr.z, who ? 0.78 : 0.9, COATS[who], kA, hasSled ? 0.12 : 0);
      put(k + 1, DOT, tr.x - tr.hx * 0.1, y + 0.1, tr.z - tr.hz * 0.1, SLED, kA * 0.95 * flat(), 0.5 + lean); // the sled under her (or dragged behind on the walk up)
      const up = motion && !ph.sliding ? -1 : 1; people?.show(who ? 'kid1' : 'kid0', { x: tr.x, y: y + (ph.sliding ? 0.1 : -0.04), z: tr.z, hx: tr.hx * up, hz: tr.hz * up, vis: kA, act: ph.sliding ? 'sit' : 'idle' });
      for (let j = 0; j < 3; j++) { const q = ph.sliding ? ((T * 3 + j / 3) % 1) : 1; put(k + 2 + j, STAR, tr.x - tr.hx * (0.5 + 0.7 * q) + (j - 1) * 0.15, y + 0.1 + 0.3 * q * (1 - q), tr.z - tr.hz * (0.5 + 0.7 * q), POWDER, ph.sliding && motion ? kA * 0.7 * (1 - q) : 0, 0.34); }
      if (motion && ph.sliding && ph.u > 0.02 && ph.u < 0.3 && st.lastRun[who] !== ph.cycle && kA > 0.5 && sound(t, cat, tr.x, tr.z, 'squeal', ph.cycle * 2 + who)) { st.squeals++; st.lastRun[who] = ph.cycle; }
      void S;
    }
    // ---- the snow-shoveller, working along the path's edge (a push, a flick of snow to the side), and the wave when she passes
    { const sA = shovelAt(h); st.shown.shov = sA; const k = o.shov; const z = motion ? 18 + 4 * Math.sin(T * 0.045) : 18; const x = 5.5; const y = P.snowY(x, z); // (5.5: clear of the snowman at 4, 18, whom the shoveller used to work inside)
     
      const push = motion ? (T / 3.2) % 1 : 0.3; const S = person(k, x, y, z, 1.5, COAT_S, sA, motion ? 0.025 * Math.sin(T * 2) : 0);
      put(k + 1, DOT, x - rx * 0.28 + 0.0, y + 0.18 + 0.1 * Math.sin(push * Math.PI), z - rz * 0.28 - 0.1 - 0.25 * push, WOOD, sA * 0.95 * flat(), 0.24);
      people?.show('shoveller', { x, y: y - 0.02, z, hx: -0.25, hz: 1, vis: sA, act: motion ? 'shovel' : 'idle', k: push });
      for (let j = 0; j < 3; j++) { const q = motion ? Math.min(1, Math.max(0, (push - 0.5) / 0.5)) : 0; const arc = q * (0.6 + 0.2 * j); put(k + 2 + j, STAR, x - rx * (0.3 + 0.5 * arc), y + 0.25 + 0.5 * Math.sin(q * Math.PI) * (0.6 + 0.2 * j), z - 0.1 - 0.5 * arc * 0.3, POWDER, motion ? sA * 0.8 * Math.sin(q * Math.PI) : 0, 0.26); }
      put(k + 6, DOT, x, y + 0.45 * S + 0.3 * S, z, SKIN, sA * flat(), 0.2 * S); wave(k + 5, x, y, z, S, sA, cat, T, rx, rz); }
    // ---- the postman on his round
    { const pA = postAt(h); st.shown.post = pA; const k = o.post; if (motion) postmanAt(t, pm); else { pm.x = ROUTE[0][0]; pm.z = ROUTE[0][1]; pm.walking = false; pm.stop = 0; pm.hx = 0; pm.hz = 1; } const y = P.snowY(pm.x, pm.z);
      const bob = motion && pm.walking ? 0.03 * Math.abs(Math.sin(T * 6)) : 0; const S = person(k, pm.x, y, pm.z, 1.62, COAT_P, pA, bob);
      put(k + 1, DOT, pm.x - rx * 0.26, y + 0.45 * S + 0.02 + bob, pm.z - rz * 0.26, SACK, pA * 0.95 * flat(), 0.4); put(k + 2, DOT, pm.x, y + 0.45 * S + 0.36 * S + bob, pm.z, HATC, pA * flat(), 0.3);
      people?.show('postman', { x: pm.x, y: y - 0.02, z: pm.z, hx: pm.hx, hz: pm.hz, vis: pA });
      put(k + 3, DOT, pm.x + rx * 0.24, y + 0.45 * S - 0.1 + bob, pm.z + rz * 0.24, [0.95, 0.94, 0.86], pm.stop >= 0 ? pA * 0.95 * flat() : 0, 0.14); // the letter in his hand while he stands at a door
      put(k + 5, DOT, pm.x, y + 0.45 * S + 0.28 * S + bob, pm.z, SKIN, pA * flat(), 0.2 * S); wave(k + 4, pm.x, y, pm.z, S, pA, cat, T, rx, rz); }
    // ---- the holiday: wreaths on the doors, the town tree, the board's string, the menorah (only when the game's own calendar and the Settings choice say so)
    if (fest) {
      const lamp = 0.3 + 0.7 * night * (rich ? 1.15 : 1); const ten = fest.hanukkah && !fest.christmas ? BLUEW : fest.winter && !fest.christmas && !fest.hanukkah ? GOLDW : GREENW;
      for (let i = 0; i < cots.length; i++) {
        const c = cots[i]; const s = Math.sin(c.yaw); const co = Math.cos(c.yaw); const x = c.x + 0 * co + (c.d / 2 + 0.1) * s; const z = c.z + (c.d / 2 + 0.1) * co; const y = P.snowY(c.x, c.z) + 1.5; const k = o.wreath + i * WREATH; const bow = fest.christmas ? BOWS[i % 3] : fest.hanukkah ? SILVER : [0.95, 0.95, 1]; const ring = fest.christmas ? GREENW : ten;
        put(k, RING, x, y, z, ring, 0.95 * dayK, 0.62); put(k + 1, DOT, x, y - 0.3, z, bow, 0.95, 0.22 + (fest.christmas ? 0.04 * (i % 2) : 0));
        put(k + 2, DOT, x, y, z, fest.hanukkah && !fest.christmas ? [0.5, 0.7, 1] : GLOW, 0.4 * lamp * (motion ? 1 + 0.12 * Math.sin(T * 1.8 + i * 2) : 1), 0.95);
      }
      if (nTree) {
        const ty = P.snowY(TREE_AT.x, TREE_AT.z); const s = TREE_AT.s;
        for (let i = 0; i < nTree - 1; i++) {
          const u = (i + 0.5) / (nTree - 1); const cy = 0.45 + u * 1.15; const rad = (0.62 * (1 - (cy - 0.3) / 1.6) + 0.04) * s * 1.12; const a = i * 2.4; const tw = motion ? 0.65 + 0.35 * Math.sin(T * (1.2 + 0.5 * (i % 3)) + i * 2.1) : 0.85; const c = rich ? TREEC[i % TREEC.length] : lerp3(tmp, GLOW, TREEC[i % TREEC.length], 0.35);
          put(o.tree + i, DOT, TREE_AT.x + Math.cos(a) * rad, ty + cy * s, TREE_AT.z + Math.sin(a) * rad, c, (0.5 + 0.5 * night) * tw, 0.24);
        }
        put(o.tree + nTree - 1, STAR, TREE_AT.x, ty + 1.9 * s + 0.12, TREE_AT.z, [0.95, 0.8, 0.3], (0.55 + 0.45 * night) * (motion ? 0.8 + 0.2 * Math.sin(T * 2.3) : 1), 0.8);
      }
      if (nBoard) {
        const B = BOARD_AT; const co = Math.cos(B.yaw); const si = Math.sin(B.yaw);
        for (let i = 0; i < nBoard; i++) {
          const lx = -B.half + (2 * B.half * (i + 0.5)) / nBoard; const x = B.x + lx * co + 0.22 * si; const z = B.z - lx * si + 0.22 * co; const c = fest.christmas ? TREEC[i % TREEC.length] : fest.hanukkah ? (i % 2 ? SILVER : BLUEW) : (i % 2 ? GOLDW : SILVER);
          put(o.board + i, DOT, x, B.y + 0.04 - 0.1, z, c, (0.3 + 0.55 * night) * (motion ? 0.8 + 0.2 * Math.sin(T * 1.6 + i * 1.7) : 1), 0.34);
        }
      }
      if (nMen) {
        const b = shops[0].c; const s = Math.sin(/** @type {NonNullable<typeof b>} */ (b).yaw); const co = Math.cos(/** @type {NonNullable<typeof b>} */ (b).yaw); const bx = /** @type {NonNullable<typeof b>} */ (b).x + /** @type {NonNullable<typeof b>} */ (b).w * 0.32 * co + (/** @type {NonNullable<typeof b>} */ (b).d / 2 + 0.2) * s; const bz = /** @type {NonNullable<typeof b>} */ (b).z - /** @type {NonNullable<typeof b>} */ (b).w * 0.32 * s + (/** @type {NonNullable<typeof b>} */ (b).d / 2 + 0.2) * co; const by = baker.y + /** @type {NonNullable<typeof b>} */ (b).h * 0.55 - 0.34 + 0.04 + 0.22;
        for (let i = 0; i < MENORAH; i++) { const slot = i === 0 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2); const lit = slot === 0 || Math.abs(slot) <= fest.night ? 1 : 0; const f = motion ? 0.85 + 0.15 * Math.sin(T * 6 + i * 2.7) : 1;
          put(o.men + i, DOT, bx + rx * slot * 0.04, by + (slot === 0 ? 0.08 : 0), bz + rz * slot * 0.04, FLAME, lit * (0.55 + 0.4 * night) * f, 0.12); }
      }
    }
    // ---- the snow-globe moment
    let gl = 0;
    if (motion) {
      if (st.globeAt < 0 && !st.globeDone && t >= FOLK.globeFrom + FOLK.globeSpan * hash(date.getDate() + 3) && !busy && globeEvening(date, eve, rich)) { st.globeAt = t; st.globes++; sound(t, cat, SQUARE.x, SQUARE.z, 'chime', st.globes); }
      else if (st.globeAt < 0 && t > FOLK.globeLast) st.globeDone = true;
      if (st.globeAt >= 0) { const u = t - st.globeAt; gl = globeAt(u); if (u > FOLK.globeSecs) { st.globeAt = -1; st.globeDone = true; gl = 0; } }
    }
    st.globe = gl; const ng = n(GLOBE);
    for (let i = 0; i < ng; i++) {
      const k = o.globe + i; const a = hash(i + 200) * TAU; const r = SQUARE.r * Math.sqrt(hash(i + 201)); const x = SQUARE.x + Math.cos(a) * r; const z = SQUARE.z + Math.sin(a) * r; const u = motion && st.globeAt >= 0 ? t - st.globeAt : 0;
      const life = 8; const age = (u * 1 + 3 * hash(i + 202)) % life; const top = 6.5; const y = P.snowY(x, z) + top * (1 - age / life) + 0.1;
      const tw = 0.6 + 0.4 * Math.sin(u * 3 + i * 1.9); const c = GLOBEC[i % GLOBEC.length];
      put(k, i % 5 === 0 ? POOL : STAR, x + 0.35 * Math.sin(u * 0.8 + i), i % 5 === 0 ? P.snowY(x, z) + 0.06 : y, z + 0.35 * Math.cos(u * 0.7 + i), c, gl * tw * sm(age / 0.8) * 0.85 * (i % 5 === 0 ? 0.5 : 1), i % 5 === 0 ? 1.6 : 0.34 + 0.26 * hash(i + 203));
    }
    return gl * 0.4 + doorsOn * 0.03 * (rich ? 1 : 0.7) + (fest ? 0.05 : 0);
  }
  // her wave: the villager's mitten lifts and swings when she is near (a small hand beside the figure; nothing else moves)
  /** @param {number} k @param {number} x @param {number} y @param {number} z @param {number} S @param {number} vis @param {{ x: number, z: number }} cat @param {number} T @param {number} rx @param {number} rz */
  function wave(k, x, y, z, S, vis, cat, T, rx, rz) {
    const d = Math.hypot(cat.x - x, cat.z - z); const w = sm((FOLK.waveNear - d) / 2.5) * vis; if (w > 0.5 && !st.waved[k]) { st.waved[k] = true; st.waves++; } else if (w < 0.1 && st.waved[k]) st.waved[k] = false;
    const sw = motion ? Math.sin(T * 7) : 0; put(k, DOT, x + rx * (0.3 * S + 0.12 * sw * w), y + 0.45 * S + (0.1 + 0.5 * w) * S * 0.6, z + rz * (0.3 * S + 0.12 * sw * w), SKIN, w * flat(), 0.12);
  }
  return { step, state: st, count: N, offsets: o };
}
