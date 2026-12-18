// =============================================================================
// THE JUNGLE LODGE: BEAUTY PASS 16 (2026-11-28), small living things and a rare crossing. Lives in the lazy story stage (junglestagestory.js); nothing here is in the start-up chunk.
// No mesh, no triangle, no caster, no collider, no word, no gameplay effect. The drawing is more slots of pass 13's one pooled normal-blend Points (`jungle:visitors`; junglebeauty13.js hands the slots in)
// and three more sprites on its one CanvasTexture; the sound is the walk's own audio object only. Nothing is allocated per frame and nothing grows. Clocks arrive as arguments (the walk's seconds `t`);
// nothing here reads the real clock or the date, so every test passes at any hour and in any month.
//   (a) A SPIDER'S WEB at the veranda's east eave that stirs in the lodge's draught; at dawn, and a little in a shower, the dew on it twinkles.
//   (b) A SNAIL that creeps along the grass near the way in over a minute and a half, and is a little bolder in the rain.
//   (c) A DRAGONFLY over the river by the log bridge: it hovers, darts, hovers again; with a soft wing-buzz when she is near.
//   (d) A RARE CROSSING (about one afternoon in five, from the walk's seed): two scarlet macaws swoop across the clearing in front of her, over the cat's head, calling once.
//   (e) POLISH of pass 15 (done in junglebeauty15.js): the clock, pendulum, journal, kettle steam, sloth and its sleepy Z, and the parade's lanterns are drawn bigger.
//   (f) THE RAIN GATE of pass 15's parade and sloth is relaxed: a shower only dims them (they show at more than half strength in the heaviest rain); the rain itself is unchanged.
// Reduced motion: the web, snail and dragonfly stand still (the dew only shines, no twinkle); the macaws do not cross at all (a crossing is motion); the sounds still play (sound is not motion). Lower rungs
// draw fewer slots; the bare rung hides every Points in one place (render/baregate.js). No random draw at run time, no clock read.
// =============================================================================
import * as P from './jungleplan.js';
import { hash, sst } from './junglebeauty14.js';
import { draughtAt, note, soundKit } from './junglebeauty15.js';

/** @typedef {import('./junglebeauty15.js').Day} Day @typedef {import('./junglebeauty15.js').AudioHost} AudioHost @typedef {Parameters<typeof import('./junglebeauty15.js').drawRoomCells>[0]} CellHelpers @typedef {Omit<Parameters<typeof import('./junglebeauty15.js').createRoomSlots>[2], 'sloth'>} SlotHelpers */ const TAU = Math.PI * 2;
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const RI = (/** @type {string} */ rung) => (rung === 'high' ? 0 : rung === 'low' ? 1 : 2);
const L = P.LODGE;

export const CELL16 = Object.freeze({ web: 28, snail: 29, dragonfly: 30 });
export const ROWS16 = 8; // the atlas is four cells wide and eight tall now
export const V16 = Object.freeze({
  glint: Object.freeze([2, 1, 0]), dragon: Object.freeze([2, 1, 1]), macaw: Object.freeze([2, 2, 1]),
  snailSpan: 90, dartEvery: 2.4, macawRare: 0.2, cross: 24, ear: 16,
});
/** How many slots pass 16 takes on a rung (the web and the snail are one each). Pure. */
export const count16 = (/** @type {string} */ rung) => { const r = RI(rung); return 1 + V16.glint[r] + 1 + V16.dragon[r] + V16.macaw[r]; };

// ---- where things are --------------------------------------------------------------------------------------------------------------------------------------------
export const SPOT = Object.freeze({
  web: Object.freeze({ x: L.x1 - 0.9, z: L.z1 - 0.2, y: L.deck + 2.05 }),
  snail: Object.freeze({ x0: 3.2, z0: 27.4, x1: 6.9, z1: 28.6 }),
  river: Object.freeze({ x: P.LOG_BRIDGE.x - 1, z: P.LOG_BRIDGE.z }),
});

// ---- the pure motions --------------------------------------------------------------------------------------------------------------------------------------------
/** The web's sway (x, metres) in the draught of pass 15; 0 when still. Pure. */
export const webSway = (/** @type {number} */ t, /** @type {boolean} */ still) => (still ? 0 : 0.022 * Math.sin(t * 0.9) + 0.045 * draughtAt(t));
/** How much dew shines on the web 0..1: at dawn, and a little in a shower. Pure. */
export const dewAt = (/** @type {Day} */ day, rain = 0) => clamp01(day.dawn * 1.1 + 0.5 * clamp01(rain * 1.4));
/** One dew glint's alpha: twinkles in turn; a steady half-light when `still`. Pure. */
export const glintAt = (/** @type {number} */ t, /** @type {number} */ j, /** @type {number} */ dew, /** @type {boolean} */ still) => dew * (still ? 0.6 : 0.25 + 0.75 * Math.max(0, Math.sin(t * 1.6 + j * 2.4)) ** 2);
/** The snail's way: { x, z, a } where a is how visible (fades in and out at the ends of its crawl). Pure. */
export function snailAt(/** @type {number} */ t, /** @type {boolean} */ still, seed = 0) {
  const u = still ? 0.5 : (((t / V16.snailSpan) + hash((seed | 0) * 3 + 11)) % 1 + 1) % 1; const S = SPOT.snail;
  return { x: S.x0 + (S.x1 - S.x0) * u, z: S.z0 + (S.z1 - S.z0) * u + 0.1 * Math.sin(u * 14), a: sst(u / 0.08) * sst((1 - u) / 0.08) };
}
/** The dragonfly's segment at t: it hovers for the first of each beat, then darts to the next place. { x, z, y, dir (-1|1), key (changes as a dart begins) }. Pure. */
export function dragonAt(/** @type {number} */ t, j = 0, still = false) {
  const D = V16.dartEvery; const tt = still ? 0 : t; const seg = Math.floor(tt / D) + j * 7; const f = still ? 0 : (tt / D) % 1;
  const spot = (/** @type {number} */ n) => ({ x: SPOT.river.x + 4.6 * (hash(n * 3 + 1) - 0.5) * 2, z: SPOT.river.z + 2.2 * (hash(n * 3 + 2) - 0.5) * 2, y: 0.9 + 0.7 * hash(n * 3 + 3) });
  const a = spot(seg); const b = spot(seg + 1); const e = sst((f - 0.55) / 0.3);
  return { x: a.x + (b.x - a.x) * e + (still ? 0 : 0.05 * Math.sin(tt * 3.1 + j)), z: a.z + (b.z - a.z) * e, y: a.y + (b.y - a.y) * e + (still ? 0 : 0.06 * Math.sin(tt * 2.3 + j * 2)), dir: b.x >= a.x ? 1 : -1, key: seg * 2 + (f > 0.55 ? 1 : 0) };
}
/** How visible a dragonfly is at this hour (by day, not in rain). Pure. */
export const dragonSeen = (/** @type {Day} */ day, rain = 0) => (0.25 + 0.75 * Math.max(day.noon, 0.5 * day.dawn, 0.4 * day.dusk)) * (1 - day.night) ** 2 * (1 - clamp01(rain * 1.4));
export const macawDay = (/** @type {number} */ k, seed = 0) => hash(k * 11 + (seed | 0) * 7 + 2) < V16.macawRare;
/** The crossing's window in the day's phase p: 0..1 (an afternoon moment). Pure. */
export const macawWindow = (/** @type {number} */ p) => sst((p - 0.585) / 0.01) * (1 - sst((p - 0.625) / 0.01));
export const macawProgress = (/** @type {number} */ p) => clamp01((p - 0.585) / 0.04);

// ---- the sprite cells (drawn once on the atlas by junglebeauty13.js) -------------------------------------------------------------------------------------------
/** Draws the three new cells. `h` = { at, ell, poly, line, blob, x } (13's helpers). */
export function drawCells16(/** @type {CellHelpers} */ h) {
  const { at, ell, poly, line, x } = h;
  at(CELL16.web, () => { const c = 'rgba(232,238,244,0.82)'; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; line([32, 32], [32 + Math.cos(a) * 28, 32 + Math.sin(a) * 28], c, 1.1); } x.strokeStyle = c; x.lineWidth = 1; for (const r of [7, 13, 19, 25]) { x.beginPath(); x.arc(32, 32, r, 0, TAU); x.stroke(); } ell(32, 40, 2.8, 3.6, '#2a2018'); ell(32, 36, 1.8, 1.8, '#3a2c20'); for (const s of [-1, 1]) { line([32, 39], [32 + s * 8, 34], '#2a2018', 1); line([32, 41], [32 + s * 9, 45], '#2a2018', 1); } });
  at(CELL16.snail, () => { ell(34, 48, 20, 5, '#d8c8a0'); ell(52, 44, 5, 4.5, '#d8c8a0'); line([53, 41], [57, 34], '#c8b890', 1.4); line([50, 41], [51, 33], '#c8b890', 1.4); ell(26, 34, 14, 14, '#c0883e'); ell(26, 34, 10, 10, '#d8a050'); x.strokeStyle = '#8a5a26'; x.lineWidth = 1.8; x.beginPath(); x.arc(26, 34, 3.5, 0, TAU * 0.8); x.stroke(); x.beginPath(); x.arc(26, 34, 8, 0.6, TAU * 0.95); x.stroke(); ell(21, 28, 4, 2.4, 'rgba(255,255,255,0.45)', -0.5); });
  at(CELL16.dragonfly, () => { const wing = (/** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ rot) => { ell(cx, cy, 14, 4, 'rgba(235,250,255,0.42)', rot); x.strokeStyle = 'rgba(120,170,200,0.7)'; x.lineWidth = 1.1; x.beginPath(); x.ellipse(cx, cy, 14, 4, rot, 0, TAU); x.stroke(); }; wing(22, 24, -0.25); wing(40, 24, 0.25); wing(22, 42, 0.25); wing(40, 42, -0.25); line([8, 33], [50, 33], '#1c78d0', 4); ell(53, 33, 4.6, 4.2, '#0e4a90'); ell(55.5, 31.5, 1.8, 1.8, '#f0f8ff'); poly([[8, 33], [2, 31.5], [2, 34.5]], '#1c78d0'); });
}

// ---- the slots (written into pass 13's pooled Points) ------------------------------------------------------------------------------------------------------------
/**
 * Pass 16's slots, from `i0` on (count16(rung) of them). `h` = { put, hide, tint, cell (13's CELL), still, seed, st (13's state: cat-facing floats) }.
 * update(t, day, rain, cx, cz) writes every slot for this frame.
 */
export function createSlots16(/** @type {number} */ i0, /** @type {string} */ rung, /** @type {SlotHelpers} */ h) {
  const r = RI(rung); const { put, hide, tint, cell, st } = h; const mo = h.still ? 0 : 1;
  let i = i0; const take = (/** @type {number} */ n) => { const a = i; i += n; return a; };
  const iWeb = take(1); const iGl = take(V16.glint[r]); const iSn = take(1); const iDr = take(V16.dragon[r]); const nMac = V16.macaw[r]; const iMac = take(nMac);
  tint(iWeb, 0xffffff); for (let j = 0; j < V16.glint[r]; j++) tint(iGl + j, 0xfff6dc); tint(iSn, 0xf0e8d8);
  for (let j = 0; j < V16.dragon[r]; j++) tint(iDr + j, j ? 0xb8ffb0 : 0xa8e8ff);
  for (let j = 0; j < nMac; j++) tint(iMac + j, j ? 0xffe0a0 : 0xffffff);
  const hang = { k: -1, x: 0, z: 0, rx: 1, rz: 0, fx: 0, fz: -1 };
  const g = (/** @type {number} */ x, /** @type {number} */ z) => P.jungleY(x, z);
  const W = SPOT.web;
  return {
    count: i - i0,
    update(/** @type {number} */ t, /** @type {Day} */ day, /** @type {number} */ rain, /** @type {number} */ cx, /** @type {number} */ cz) {
      const base = 0.6 + 0.4 * (1 - day.night); const sw = webSway(t, !mo);
      put(iWeb, W.x + sw, W.y, W.z, 1.65, base * (1 - 0.3 * day.night), CELL16.web);
      const dew = dewAt(day, rain);
      for (let j = 0; j < V16.glint[r]; j++) { const a = glintAt(t, j, dew, !mo); if (a > 0.03) put(iGl + j, W.x + sw + (j ? 0.16 : -0.14), W.y + (j ? -0.12 : 0.1), W.z + 0.02, 0.36 + 0.12 * (mo ? Math.sin(t * 3 + j) : 0), a, cell.spark); else hide(iGl + j); }
      const sn = snailAt(t, !mo, h.seed); const sa = sn.a * (1 - 0.8 * day.night) * (0.85 + 0.15 * clamp01(rain));
      if (sa > 0.02) put(iSn, sn.x, g(sn.x, sn.z) + 0.2, sn.z, 0.82, sa, CELL16.snail); else hide(iSn);
      const seen = dragonSeen(day, rain);
      for (let j = 0; j < V16.dragon[r]; j++) {
        if (seen < 0.03) { hide(iDr + j); continue; }
        const d = dragonAt(t, j, !mo); put(iDr + j, d.x, g(d.x, d.z) + d.y, d.z, 1.2, seen * 0.95, CELL16.dragonfly, d.dir);
      }
      // the rare crossing of two scarlet macaws, high over her view; the same dry gate as the parade's, and not under reduced motion
      const k = Math.floor(t / 420 + 0.12); const p = day.p; const w = mo && macawDay(k, h.seed) ? macawWindow(p) * (1 - clamp01(rain * 1.4)) : 0;
      if (w > 0.02 && hang.k !== k) { hang.k = k; hang.x = cx + st.fx * 8; hang.z = cz + st.fz * 8; hang.rx = st.rx; hang.rz = st.rz; }
      for (let j = 0; j < nMac; j++) {
        if (w < 0.02) { hide(iMac + j); continue; }
        const s = V16.cross * (1 - 2 * macawProgress(p)) + j * 2.4; const x = hang.x + hang.rx * s + 1.2 * j * hang.fx; const z = hang.z + hang.rz * s + 1.2 * j * hang.fz;
        const y = g(x, z) + 2.5 + 0.5 * j + 0.4 * Math.sin(s * 0.3);
        put(iMac + j, x, y, z, 2.1 * (0.9 + 0.12 * Math.sin(t * 8 + j * 2)), w * sst((V16.cross + 6 - Math.abs(s)) / 6) * 0.95, cell.parrot, -1);
      }
    },
  };
}

// ---- the sound (the walk's own audio object only; silent when muted; optional-safe) -------------------------------------------------------------------------
const SOUNDS16 = Object.freeze({
  macaw(/** @type {AudioHost} */ audio, /** @type {number} */ k, /** @type {number} */ lv) { const ac = audio?.getContext?.(); if (!ac) return false; const f = 980 + 160 * hash(k * 3 + 1); note(audio, ac, 'triangle', f, f * 1.7, 0, 0.16, 0.0075 * lv, 0.02); note(audio, ac, 'triangle', f * 1.12, f * 1.9, 0.24, 0.18, 0.006 * lv, 0.02); return true; },
  dragon(/** @type {AudioHost} */ audio, /** @type {number} */ k, /** @type {number} */ lv) { const ac = audio?.getContext?.(); if (!ac) return false; for (let n = 0; n < 4; n++) note(audio, ac, 'triangle', 2300 + 200 * hash(k * 5 + n), 2900, n * 0.035, 0.04, 0.0022 * lv, 0.005); return true; },
});
export { SOUNDS16 };
/**
 * The small sounds of pass 16: the macaws' call as they cross and a dragonfly's wing-buzz as it darts when she is near. Each is one soft accent, kept under the one ceiling: the more of the beds
 * (`beds.levels`, pass 15) are sounding, the quieter. update(dt, t, catPos, rain, day); dispose() at the walk's end.
 */
export function createSmallSounds(/** @type {AudioHost} */ audio, { voice = null, beds = null, seed = 0 } = /** @type {any} */ ({})) {
  let disposed = false; let lastMac = -1; let lastDart = -1; let calls = 0; let darts = 0;
  const { play, live, room } = soundKit(audio, voice, beds, () => disposed);
  return {
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ catPos, /** @type {number} */ rain, /** @type {Day | null | undefined} */ day) {
      if (disposed || !catPos || !day) return;
      const k = Math.floor(t / 420 + 0.12);
      const callNow = macawDay(k, seed) && day.p >= 0.585 + 0.012 && day.p < 0.585 + 0.03 && rain < 0.5;
      if (callNow && lastMac !== k) { lastMac = k; if (live()) play(() => SOUNDS16.macaw(audio, calls, room())); calls++; }
      const d = dragonAt(t, 0, false);
      if (d.key !== lastDart) { lastDart = d.key; if (d.key % 2 === 1 && dragonSeen(day, rain) > 0.3 && Math.hypot(d.x - catPos.x, d.z - catPos.z) < V16.ear && live()) play(() => SOUNDS16.dragon(audio, darts, room())); darts++; }
    },
    dispose() { disposed = true; },
  };
}
