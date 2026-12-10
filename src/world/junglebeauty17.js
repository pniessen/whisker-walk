// =============================================================================
// THE JUNGLE LODGE: BEAUTY PASS 17 (2026-11-28), more small living things and a rare morpho. Lives in the lazy story stage (junglestagestory.js); nothing here is in the start-up chunk.
// No mesh, no triangle, no caster, no collider, no word, no gameplay effect. The drawing is more slots of pass 13's one pooled normal-blend Points (`jungle:visitors`; junglebeauty13.js hands the slots in)
// and three more sprites on its one CanvasTexture (a ninth atlas row); the sound is the walk's own audio object only. Nothing is allocated per frame and nothing grows. Clocks arrive as arguments (the
// walk's seconds `t`); nothing here reads the real clock or the date, so every test passes at any hour and in any month.
//   (a) A GECKO on the lodge's east wall: it rests, flicks across a little way, rests again; a tiny chirp when she is near.
//   (b) A FISH that leaps in the river by the log bridge every so often, with a ripple where it lands; a small plip when she is near.
//   (c) A LINE OF LEAF-CUTTER ANTS' LEAVES: green scraps march along a little trail on the grass by the steps.
//   (d) A RARE MORPHO (about one morning in six, from the walk's seed): one big blue butterfly drifts along the river, wings flashing.
//   (e) POLISH of pass 16 (done in junglebeauty16.js): the web, its dew, the snail and the dragonfly are drawn bigger.
// Reduced motion: the gecko and the ants stand still; the fish does not leap and the morpho does not fly (both are motion); the sounds still play (sound is not motion). Lower rungs draw fewer slots;
// the bare rung hides every Points in one place (render/baregate.js). No random draw at run time, no clock read.
// =============================================================================
import * as P from './jungleplan.js';
import { hash, sst } from './junglebeauty14.js';
import { note, soundKit } from './junglebeauty15.js';

/** @type {(v: number) => number} */
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/** @type {(rung: string) => number} */
const RI = (rung) => (rung === 'high' ? 0 : rung === 'low' ? 1 : 2);
const L = P.LODGE;

export const CELL17 = Object.freeze({ gecko: 31, morpho: 32, fish: 33 });
export const V17 = Object.freeze({
  gecko: Object.freeze([1, 1, 1]), fish: Object.freeze([2, 2, 1]), ants: Object.freeze([4, 3, 1]), morpho: Object.freeze([1, 1, 0]),
  geckoEvery: 9, leapEvery: 13, leapLen: 0.9, morphoRare: 0.17, antSpan: 22, ear: 8, fishEar: 14,
});
/** How many slots pass 17 takes on a rung. Pure. */
export const count17 = (/** @type {string} */ rung) => { const r = RI(rung); return V17.gecko[r] + V17.fish[r] + V17.ants[r] + V17.morpho[r]; };

export const SPOT17 = Object.freeze({
  gecko: Object.freeze({ x: L.x1 + 0.14, z0: L.z0 + 1.6, z1: L.wallZ - 1.0, y0: L.deck + 1.1, y1: L.deck + 2.0 }), // the lodge's east wall, seen from the yard
  river: Object.freeze({ x: P.LOG_BRIDGE.x + 0.5, z: P.LOG_BRIDGE.z }),
  ants: Object.freeze({ x0: -3.8, z0: 21.2, x1: -1.0, z1: 22.8 }),
});

/** The gecko's place at t: it rests, then flicks to the next resting place. { z, y, dir, key (changes as a dart begins), moving }. Pure. */
/** @param {number} t */
export function geckoAt(t, still = false) {
  const D = V17.geckoEvery; const S = SPOT17.gecko; const tt = still ? 0 : t; const seg = Math.floor(tt / D); const f = still ? 0 : (tt / D) % 1;
  const spot = (/** @type {number} */ n) => ({ z: S.z0 + (S.z1 - S.z0) * hash(n * 3 + 41), y: S.y0 + (S.y1 - S.y0) * hash(n * 3 + 42) });
  const a = spot(seg); const b = spot(seg + 1); const e = sst((f - 0.86) / 0.07);
  return { z: a.z + (b.z - a.z) * e, y: a.y + (b.y - a.y) * e, dir: b.z >= a.z ? 1 : -1, key: seg * 2 + (f > 0.86 ? 1 : 0), moving: e > 0 && e < 1 };
}
/** The fish's leap at t: { u (0..1 through the leap, -1 when under), x, z, key (changes at each leap) }. Pure. */
/** @param {number} t */
export function leapAt(t, seed = 0) {
  const D = V17.leapEvery; const off = hash((seed | 0) * 5 + 17) * D; const q = (t + off) / D; const seg = Math.floor(q); const f = (q - seg) * D;
  const u = f < V17.leapLen ? f / V17.leapLen : -1; const R = SPOT17.river;
  return { u, f, x: R.x + 4 * (hash(seg * 3 + 51) - 0.5) * 2, z: R.z + 1.4 * (hash(seg * 3 + 52) - 0.5) * 2, key: seg, dir: hash(seg * 3 + 53) < 0.5 ? 1 : -1 };
}
/** How visible the fish is at this hour: all day, dimmer at night. Pure. */
export const fishSeen = (/** @type {{ night: number }} */ day) => 1 - 0.7 * day.night;
/** A leaf scrap j of n on the ants' trail at t: { x, z, a }. Pure. */
/** @param {number} t @param {number} j @param {number} n */
export function antLeafAt(t, j, n, still = false) {
  const A = SPOT17.ants; const u = still ? (j + 0.5) / n : (((t / V17.antSpan) + j / n) % 1 + 1) % 1;
  return { x: A.x0 + (A.x1 - A.x0) * u, z: A.z0 + (A.z1 - A.z0) * u + 0.18 * Math.sin(u * 11 + j), a: sst(u / 0.1) * sst((1 - u) / 0.1) };
}
export const morphoDay = (/** @type {number} */ k, seed = 0) => hash(k * 13 + (seed | 0) * 7 + 5) < V17.morphoRare;
/** The morpho's morning flight in the day's phase p: 0..1 through, or -1 when it is not flying. Pure. */
export const morphoProgress = (/** @type {number} */ p) => (p < 0.33 || p > 0.5 ? -1 : (p - 0.33) / 0.17);
/** @param {number} u @param {number} t */
export function morphoAt(u, t) { return { x: -16 + 36 * u, z: P.LOG_BRIDGE.z - 1.5 + 1.6 * Math.sin(u * 9), y: 1.2 + 0.4 * Math.sin(u * 13) + 0.12 * Math.sin(t * 2.1), a: sst(u / 0.08) * sst((1 - u) / 0.08) }; }

// ---- the sprite cells (drawn once on the atlas by junglebeauty13.js) -------------------------------------------------------------------------------------------
/** @param {{ at: (cell: number, draw: () => void) => void, ell: (x: number, y: number, rx: number, ry: number, color: string, rot?: number) => void, poly: (pts: number[][], color: string) => void, blob?: (cx: number, cy: number, r: number, col: string, a: number) => void, line: (a: number[], b: number[], color: string, width?: number) => void, x: CanvasRenderingContext2D }} h */
export function drawCells17(h) {
  const { at, ell, poly, line, x } = h;
  at(CELL17.gecko, () => {
    ell(30, 36, 14, 6, '#8a9a58'); ell(46, 34, 6.5, 5, '#98a864'); ell(50, 32.5, 1.6, 1.6, '#f8f0c0'); ell(50.4, 32.5, 0.8, 0.8, '#181810');
    for (const [px, py, qx, qy] of [[40, 40, 44, 49], [20, 40, 15, 49], [40, 31, 45, 23], [20, 31, 15, 23]]) { line([px, py], [qx, qy], '#7a8a4a', 2.2); ell(qx, qy, 2.6, 1.6, '#7a8a4a'); }
    x.strokeStyle = '#8a9a58'; x.lineWidth = 3.4; x.lineCap = 'round'; x.beginPath(); x.moveTo(17, 36); x.bezierCurveTo(8, 36, 6, 28, 12, 22); x.stroke();
   
  });
  at(CELL17.morpho, () => {
    ell(18, 24, 14, 17, '#1f64d6', -0.5); ell(46, 24, 14, 17, '#1f64d6', 0.5); ell(21, 43, 9.5, 10, '#2a78e8', 0.5); ell(43, 43, 9.5, 10, '#2a78e8', -0.5);
    ell(19, 25, 9, 11, '#5cb8ff', -0.5); ell(45, 25, 9, 11, '#5cb8ff', 0.5); ell(21, 41, 5, 6, '#9adcff', 0.5); ell(43, 41, 5, 6, '#9adcff', -0.5);
    line([32, 22], [32, 50], '#2a1a14', 3); ell(32, 20, 3, 3.4, '#2a1a14'); line([31, 18], [26, 8], '#2a1a14', 1); line([33, 18], [38, 8], '#2a1a14', 1);
  });
  at(CELL17.fish, () => {
    x.fillStyle = '#9ab4c4'; x.beginPath(); x.moveTo(8, 38); x.bezierCurveTo(20, 18, 44, 16, 56, 30); x.bezierCurveTo(44, 42, 20, 46, 8, 38); x.fill();
    poly([[8, 38], [0, 26], [3, 36], [0, 48]], '#7a98ac'); ell(34, 28, 16, 3.6, 'rgba(255,255,255,0.6)', -0.2); ell(46, 27, 2, 2, '#f8f8f8'); ell(46.4, 27, 1, 1, '#101820');
    poly([[26, 20], [34, 15], [38, 22]], '#6a8aa0'); line([30, 36], [38, 40], '#e0b0a0', 1.4);
  });
}

// ---- the slots (written into pass 13's pooled Points) ------------------------------------------------------------------------------------------------------------
/** Pass 17's slots, from `i0` on (count17(rung) of them). `h` = { put, hide, tint, cell (13's CELL), still, seed }. update(t, day, rain) writes every slot for this frame. */
/** @param {number} i0 @param {string} rung @param {{ put: (i: number, x: number, y: number, z: number, size: number, alpha: number, cell: number, dir?: number) => void, hide: (i: number) => void, tint: (i: number, color: number) => void, cell: { ring: number, carry: number }, still?: boolean, seed?: number }} h */
export function createSlots17(i0, rung, h) {
  const r = RI(rung); const { put, hide, tint, cell } = h; const mo = h.still ? 0 : 1;
  let i = i0; const take = (/** @type {number} */ n) => { const a = i; i += n; return a; };
  const iGe = take(V17.gecko[r]); const iFi = take(V17.fish[r]); const nAnt = V17.ants[r]; const iAn = take(nAnt); const iMo = take(V17.morpho[r]);
  if (V17.gecko[r]) tint(iGe, 0xffffff);
  if (V17.fish[r]) tint(iFi, 0xffffff);
  if (V17.fish[r] > 1) tint(iFi + 1, 0xdff4ff);
  for (let j = 0; j < nAnt; j++) tint(iAn + j, 0x4fae2c);
  if (V17.morpho[r]) tint(iMo, 0xffffff);
  const g = (/** @type {number} */ x, /** @type {number} */ z) => P.jungleY(x, z);
  return {
    count: i - i0,
    update(/** @type {number} */ t, /** @type {{ night: number, p: number }} */ day, /** @type {number} */ rain) {
      const base = 0.7 + 0.3 * (1 - day.night);
      if (V17.gecko[r]) { const ge = geckoAt(t, !mo); put(iGe, SPOT17.gecko.x, ge.y, ge.z, 0.8 * (ge.moving ? 0.94 : 1), 0.95 * base, CELL17.gecko, ge.dir); }
      if (V17.fish[r]) {
        const lp = leapAt(t, h.seed); const seen = fishSeen(day);
        if (mo && lp.u >= 0) {
          const water = g(lp.x, lp.z) + P.RIVER_DEPTH; const arc = 4 * lp.u * (1 - lp.u); const a = seen * sst(lp.u / 0.1) * sst((1 - lp.u) / 0.12);
          put(iFi, lp.x + 0.5 * (lp.u - 0.5) * lp.dir, water + 0.1 + 0.9 * arc, lp.z, 1.0, a, CELL17.fish, lp.dir);
          if (V17.fish[r] > 1) { const w = sst((lp.u - 0.85) / 0.15); put(iFi + 1, lp.x + 0.25 * lp.dir, water + 0.03, lp.z, 0.5 + 1.2 * w, 0.5 * w * seen, cell.ring); }
        } else if (mo && lp.u < 0 && V17.fish[r] > 1) {
          const w = clamp01((lp.f - V17.leapLen) / 1.6); hide(iFi);
          if (w < 1) put(iFi + 1, lp.x + 0.25 * lp.dir, g(lp.x, lp.z) + P.RIVER_DEPTH + 0.03, lp.z, 0.8 + 1.4 * w, 0.5 * (1 - w) * (1 - w) * seen, cell.ring); else hide(iFi + 1);
        } else { hide(iFi); if (V17.fish[r] > 1) hide(iFi + 1); }
      }
      for (let j = 0; j < nAnt; j++) { const an = antLeafAt(t, j, nAnt, !mo); const a = an.a * base * (1 - 0.5 * clamp01(rain)); if (a > 0.03) put(iAn + j, an.x, g(an.x, an.z) + 0.1 + (mo ? 0.015 * Math.sin(t * 6 + j * 2) : 0), an.z, 1.7, a, cell.carry, 1); else hide(iAn + j); }
      if (V17.morpho[r]) {
        const p = day.p; const k = Math.floor(t / 420 + 0.12); const u = mo && morphoDay(k, h.seed) ? morphoProgress(p) : -1; const dry = 1 - clamp01(rain * 1.4);
        if (u < 0 || dry < 0.05 || day.night > 0.5) hide(iMo);
        else { const m = morphoAt(u, t); const flap = 0.5 + 0.5 * Math.abs(Math.sin(t * 6.5)); put(iMo, m.x, g(m.x, m.z) + m.y, m.z, 0.5 + 0.7 * flap, m.a * dry * 0.95, CELL17.morpho, hash(k * 3 + 61) < 0.5 ? 1 : -1); }
      }
    },
  };
}

// ---- the sound (the walk's own audio object only; silent when muted; optional-safe) ---------------------------------------------------------------------------------
/** @typedef {{ getContext?: () => AudioContext | null }} Audio17 */
const SOUNDS17 = Object.freeze({
  gecko(/** @type {Audio17} */ audio, /** @type {number} */ k, /** @type {number} */ lv) { const ac = audio?.getContext?.(); if (!ac) return false; for (let n = 0; n < 3; n++) note(audio, ac, 'square', 2600 + 150 * hash(k * 5 + n), 1900, n * 0.09, 0.03, 0.0016 * lv, 0.004); return true; },
  fish(/** @type {Audio17} */ audio, /** @type {number} */ k, /** @type {number} */ lv) { const ac = audio?.getContext?.(); if (!ac) return false; note(audio, ac, 'sine', 640 + 80 * hash(k * 3 + 2), 260, 0.05, 0.09, 0.006 * lv, 0.008); return true; },
});
export { SOUNDS17 };
/** The small sounds of pass 17: the gecko's chirp as it flicks and the fish's plip as it lands, when she is near; under pass 15's one ceiling. update(dt, t, catPos, rain, day); dispose(). */
/** @param {Audio17} audio */
export function createSmallSounds17(audio, { voice = null, beds = null, seed = 0 } = /** @type {any} */ ({})) {
  let disposed = false; let lastGe = -1; let lastFish = -1; let chirps = 0; let plips = 0;
  const { play, live, room } = soundKit(audio, voice, beds, () => disposed);
  return {
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | null} */ catPos, /** @type {number} */ rain, /** @type {{ night: number } | null} */ day) {
      if (disposed || !catPos || !day) return;
      const ge = geckoAt(t, false);
      if (ge.key !== lastGe) { lastGe = ge.key; if (ge.key % 2 === 1 && Math.hypot(SPOT17.gecko.x - catPos.x, ge.z - catPos.z) < V17.ear && live()) play(() => SOUNDS17.gecko(audio, chirps, room())); chirps++; }
      const lp = leapAt(t, seed);
      if (lp.u >= 0.8 && lp.key !== lastFish) { lastFish = lp.key; if (Math.hypot(lp.x - catPos.x, lp.z - catPos.z) < V17.fishEar && fishSeen(day) > 0.4 && live()) play(() => SOUNDS17.fish(audio, plips, room())); plips++; }
    },
    dispose() { disposed = true; },
  };
}
