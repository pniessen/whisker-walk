// =============================================================================
// THE JUNGLE LODGE: BEAUTY PASS 15 (2026-11-28), sound beds that follow her and the lodge's rooms alive. Lives in the lazy story stage (junglestagestory.js); nothing here is in the start-up chunk.
// No mesh, no triangle, no caster, no collider, no word, no gameplay effect. The drawing is more slots of pass 13's one pooled normal-blend Points (`jungle:visitors`; junglebeauty13.js hands the
// slots in) and eight more sprites on its one CanvasTexture; the sound is the walk's own audio object only. Nothing is allocated per frame and nothing grows. Clocks arrive as arguments (the
// walk's seconds `t`); nothing here reads the real clock or the date, so every test passes at any hour and in any month.
//   (a) SOUND BEDS that follow where she stands and cross-fade slowly (about three seconds) under one ceiling (capBeds): the river's small burbles, the canopy's insects, far parrots, a distant
//       waterfall's rumble (one soft continuous layer, from the river's far head) and the lodge's old timbers creaking; with the lodge's own small sounds close by (the clock, the kettle, a rustle).
//   (b) THE LODGE'S ROOMS: a hanging oil lamp swaying, a kettle steaming on the stove, a hammock cushion rocking, drying herbs rustling, a clock with its pendulum ticking, a field journal on
//       the kitchen table whose page turns in the draught. One gentle draught every thirteen seconds moves the lamp, the herbs and the page together.
//   (c) A GENTLE SURPRISE: on rare dusks (about one in five, from the walk's seed) a parade of firefly lanterns drifts slowly across her view; and on some days a sleepy sloth slowly climbs down a
//       trunk over a minute and rests low.
// Reduced motion: every lamp, puff, herb, pendulum and lantern stands still (the sloth rests half way down); the sounds still play (sound is not motion). Lower rungs draw fewer slots; the bare
// rung hides every Points in one place (render/baregate.js). No random draw at run time, no clock read.
// =============================================================================
import * as P from './jungleplan.js';
import { zoneWeights } from './junglebeauty5.js';
import { DAY } from './junglereact.js';
import { hash, sst, eveningOf, note, soundCtx } from './junglebeauty14.js';

/** @typedef {{ getContext?: () => AudioContext | null, isMuted?: () => boolean, getMaster?: () => AudioNode | null } | null | undefined} AudioHost */
/** @typedef {{ noon: number, dusk: number, dawn: number, night: number, p: number }} Day */
/** @typedef {(audio: AudioHost, k: number, lv: number) => boolean} SoundFn */
const TAU = Math.PI * 2;
const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);

export const CELL15 = Object.freeze({ lamp: 20, stove: 21, bundle: 22, herbs: 23, clock: 24, pend: 25, page: 26, sloth: 27 });
export const ROWS = 11; // the atlas is four cells wide and eleven tall now (pass 22 drew the eleventh row; pass 19 the tenth)
const RI = (/** @type {string} */ rung) => (rung === 'high' ? 0 : rung === 'low' ? 1 : 2);
export const V15 = Object.freeze({
  lamp: Object.freeze([2, 2, 1]), steam: Object.freeze([3, 2, 1]), herbs: Object.freeze([1, 1, 0]), pend: Object.freeze([1, 1, 0]), page: Object.freeze([2, 2, 0]), parade: Object.freeze([8, 5, 3]), sz: Object.freeze([2, 1, 0]),
  draught: 13, tick: 1, bubble: 2.3, parade_rare: 0.22, sloth_rare: 0.34, descent: 60, ceiling: 1, fade: 0.33,
});
/** Pass 16's relaxed rain gate for the parade and the sloth: 1 when dry, still 0.55 in the heaviest shower (it was 0 there, so the surprises were rarer than their nominal chance). Pure. */
export const lightRainGate = (/** @type {number} */ rain) => 1 - 0.45 * clamp01(rain);
/** How many slots the rooms and the surprises take on a rung (the stove, the bundle, the clock and the sloth are always one each). Pure. */
export const slotCount = (/** @type {string} */ rung) => { const r = RI(rung); return V15.lamp[r] + 1 + V15.steam[r] + 1 + V15.herbs[r] + 1 + V15.pend[r] + V15.page[r] + 2 * V15.parade[r] + 1 + V15.sz[r]; };

// ---- where things are (the veranda is under the roof; heights come from the plan's deck) -----------------------------------------------------------------------------
const L = P.LODGE; const WALL = P.LODGE_WALL;
export const ROOM = Object.freeze({
  lamp: Object.freeze({ x: -3.4, z: 16.0, top: WALL.top - 0.08, drop: 0.78 }), stove: Object.freeze({ x: -3.0, z: L.wallZ + 0.42, y: L.deck + 0.55 }),
  clock: Object.freeze({ x: -8.5, z: L.wallZ + 0.4, y: L.deck + 1.95 }), herbs: Object.freeze({ x: -7.7, z: 15.5, top: WALL.top - 0.1 }),
  page: Object.freeze({ x: P.KITCHEN_TABLE.x + 0.3, z: P.KITCHEN_TABLE.z + 0.15, y: L.deck + 0.82 }),
  hammock: Object.freeze({ x: 3.4, z: 14.5 }), hear: Object.freeze({ x: -6, z: (L.wallZ + L.z1) / 2 }),
});
export const FALLS = Object.freeze({ x: P.RIVER_PATH[0][0], z: P.RIVER_PATH[0][1] }); // the river's far head, where the water comes down

// ---- the rooms' pure motions -------------------------------------------------------------------------------------------------------------------------------------
/** The draught: a gentle breath through the veranda every V15.draught seconds, 0..1 (0 always when `still`). Pure. */
export const draughtAt = (/** @type {number} */ t, still = false) => { if (still) return 0; const s = ((t % V15.draught) + V15.draught) % V15.draught; return Math.sin(Math.PI * clamp01((s - 2) / 3.5)); };
/** The cycle number of the draught (changes once as each breath begins). Pure. */
export const draughtKey = (/** @type {number} */ t) => Math.floor((t - 2) / V15.draught);
/** The lamp's sway (x, metres) on its cord. Pure. */
export const lampSway = (/** @type {number} */ t, /** @type {boolean} */ still) => (still ? 0 : (0.035 + 0.07 * draughtAt(t)) * Math.sin(t * 1.05));
/** The pendulum's swing (x, metres): one tick each second, so a full swing takes two. Pure. */
export const pendulumAt = (/** @type {number} */ t, /** @type {boolean} */ still) => (still ? 0 : 0.095 * Math.sin(Math.PI * t * V15.tick));
/** The hammock cushion's rock: [x along the cloth, lift]. Pure. */
export const rockAt = (/** @type {number} */ t, /** @type {boolean} */ still) => (still ? [0, 0] : [0.09 * Math.sin(t * 0.8), 0.015 * Math.sin(t * 1.6 + 1)]);
/** One steam puff of a kettle: u 0..1 is its life, ph its phase; [dx, dy, size, alpha]. Pure. */
export const puffAt = (/** @type {number} */ t, /** @type {number} */ ph, /** @type {boolean} */ still) => { const u = still ? (ph * 0.37 + 0.15) % 1 : (t * 0.28 + ph) % 1; return [0.05 * Math.sin(u * 6 + ph * 9) + 0.12 * u, 0.12 + 0.95 * u, 0.3 + 0.62 * u, 0.42 * Math.sin(Math.PI * Math.min(1, u * 1.1)) * (1 - 0.3 * u)]; };
/** The page's turn: u 0..1 over the draught's start (x offset, lift, apparent size, alpha); alpha 0 when it rests. Pure. */
export function pageTurn(/** @type {number} */ t, /** @type {boolean} */ still) {
  if (still) return [0, 0, 0.3, 0];
  const s = (((t % V15.draught) + V15.draught) % V15.draught) - 2.3; const u = s / 2.4;
  if (u <= 0 || u >= 1) return [0, 0, 0.3, 0];
  return [0.17 - 0.34 * u, 0.04 + 0.16 * Math.sin(Math.PI * u), 0.18 + 0.26 * Math.abs(Math.cos(Math.PI * u)), Math.sin(Math.PI * u) ** 0.5];
}

// ---- (c) the surprises ---------------------------------------------------------------------------------------------------------------------------------------------
/** The jungle day's number at walk time t (changes as the dawn comes up; the same `p` as junglereact.dayAt). Pure. */
export const dayKey = (/** @type {number} */ t) => Math.floor(t / DAY + 0.12);
export const paradeDay = (/** @type {number} */ k, seed = 0) => hash(k * 13 + (seed | 0) * 5 + 9) < V15.parade_rare;
export const slothDay = (/** @type {number} */ k, seed = 0) => hash(k * 7 + (seed | 0) * 3 + 4) < V15.sloth_rare;
/** The parade's window in the dusk's phase p: 0..1. Pure. */
export const paradeWindow = (/** @type {number} */ p) => sst((p - 0.77) / 0.03) * (1 - sst((p - 0.91) / 0.03));
/** How far along its way the parade is (0..1, from the window's start to its end). Pure. */
export const paradeProgress = (/** @type {number} */ p) => clamp01((p - 0.77) / 0.14);
const SLOTH_AT = 0.32;
/** The sloth's day: { on 0..1, u 0..1 (how far down it has come) } at the phase p. Pure. */
export function slothPlan(/** @type {number} */ p, still = false) {
  const spanP = V15.descent / DAY;
  const on = sst((p - (SLOTH_AT - 0.02)) / 0.02) * (1 - sst((p - (SLOTH_AT + spanP + 0.08)) / 0.03));
  const raw = clamp01((p - SLOTH_AT) / spanP);
  return { on, u: still ? 0.5 : raw - 0.012 * Math.sin(raw * TAU * 8) * (raw > 0 && raw < 1 ? 1 : 0) }; // a slow reach, a pause, a reach (always moving down)
}
const trees = () => P.scatterTrees().filter((k) => !k.rim && k.kind !== 'palm' && k.shape !== 'snag' && k.top >= 7);
/** The sloth's trunk: a tall tree near the way in, its face toward the spawn, away from `avoid` ([{ x, z }]). Pure. */
export function slothSite(avoid = /** @type {{ x: number, z: number }[]} */ ([])) {
  const want = { x: P.JUNGLE_SPAWN.x - 12, z: P.JUNGLE_SPAWN.z - 8 };
  const ok = trees().filter((k) => Math.hypot(k.x - P.JUNGLE_SPAWN.x, k.z - P.JUNGLE_SPAWN.z) > 8 && k.z < P.JUNGLE_SPAWN.z - 3 && avoid.every((a) => Math.hypot(k.x - a.x, k.z - a.z) > 3.5)).sort((a, b) => Math.hypot(a.x - want.x, a.z - want.z) - Math.hypot(b.x - want.x, b.z - want.z));
  const k = ok[0] ?? trees()[0];
  const ux = P.JUNGLE_SPAWN.x - k.x; const uz = P.JUNGLE_SPAWN.z - k.z; const ul = Math.hypot(ux, uz) || 1; const r = 0.36 * k.s + 0.32;
  return { x: k.x + (ux / ul) * r, z: k.z + (uz / ul) * r, hi: Math.min(6.4, k.top * 0.72), lo: 1.2, fx: ux / ul, fz: uz / ul };
}

// ---- (a) the sound beds ---------------------------------------------------------------------------------------------------------------------------------------------
export const BEDS = Object.freeze(['river', 'insects', 'parrots', 'falls', 'creaks', 'room']);
export const EVERY = Object.freeze({ river: [0.6, 1.5], insects: [2.2, 4.2], parrots: [6, 12], creaks: [7, 14] });
export const GAIN = Object.freeze({ river: 0.007, insects: 0.0028, parrots: 0.008, falls: 0.032, creaks: 0.009, room: 0.008 });
const near = (/** @type {number} */ d, /** @type {number} */ ear) => clamp01(1 - d / ear) ** 1.5;
/** The beds' ceiling: levels that add to more than `cap` are scaled down together, so two beds meeting is never louder than one. Pure. */
export function capBeds(/** @type {Record<string, number>} */ levels, cap = /** @type {number} */ (V15.ceiling)) {
  let sum = 0; for (const k of Object.keys(levels)) sum += Math.max(0, levels[k]);
  const f = sum > cap ? cap / sum : 1; const out = /** @type {Record<string, number>} */ ({});
  for (const k of Object.keys(levels)) out[k] = Math.max(0, levels[k]) * f;
  return out;
}
const _w = { porch: 0, garden: 1, river: 0, canopy: 0 };
/** Where each bed WANTS to be, 0..1, from her place, the jungle's hour (`day` is junglereact.dayAt) and the rain. Pure. */
export function bedTargets(/** @type {number} */ x, /** @type {number} */ z, /** @type {Day} */ day, rain = 0) {
  const w = zoneWeights(x, z, _w); const wet = clamp01(rain * 1.4); const dry = 1 - wet;
  const rd = Math.max(0, P.riverDist(x, z) - P.RIVER_W);
  const daylight = 1 - day.night;
  const dl = Math.hypot(Math.max(L.x0 - x, 0, x - L.x1), Math.max(L.z0 - z, 0, z - L.z1));
  return {
    river: near(rd, 12) * (0.8 + 0.4 * wet),
    insects: (0.3 + 0.7 * (w.canopy + 0.6 * w.garden + 0.3 * w.porch)) * (0.35 + 0.65 * Math.max(day.noon, day.dusk, 0.35 * day.dawn)) * (1 - 0.75 * day.night) * dry,
    parrots: (0.3 + 0.7 * w.canopy + 0.2 * w.garden) * clamp01(0.9 * day.dawn + 0.5 * day.noon + 0.7 * day.dusk) * daylight * dry,
    falls: near(Math.hypot(x - FALLS.x, z - FALLS.z), 78) * (0.7 + 0.5 * wet),
    creaks: near(dl, 7) * (0.4 + 0.6 * w.porch) * (1 - 0.3 * wet),
    room: near(Math.hypot(x - ROOM.hear.x, z - ROOM.hear.z), 9),
  };
}

// ---- the sounds (the walk's own audio object only; silent when muted; optional-safe) ------------------------------------------------------------------------
export { note };
/** The small sounds' shared gates (passes 16 and 17): play(fn) through the voice's ambient gate, live() the audio context or null, room() the share left under the beds' one ceiling. */
export function soundKit(/** @type {AudioHost} */ audio, /** @type {{ ambient?: (fn: () => void) => void } | null | undefined} */ voice, /** @type {{ levels?: Record<string, number> } | null | undefined} */ beds, /** @type {() => boolean} */ stopped) {
  const play = (/** @type {() => void} */ fn) => { try { if (voice?.ambient) voice.ambient(fn); else fn(); } catch { /* the walk's audio only, and optional */ } };
  const live = () => { try { return !stopped() && audio && typeof audio.getContext === 'function' && !audio.isMuted?.() ? audio.getContext() : null; } catch { return null; } };
  const room = () => { if (!beds?.levels) return 1; const s = capBeds(beds.levels); let sum = 0; for (const k of Object.keys(s)) sum += s[k]; return 1 - 0.5 * clamp01(sum); };
  return { play, live, room };
}
/** The sounds a bed (or the lodge) makes once; lv is the bed's share (0..1). Each returns whether it sounded. */
export const SOUNDS = Object.freeze({
  river(/** @type {AudioHost} */ audio, /** @type {number} */ k, /** @type {number} */ lv) { const ac = soundCtx(audio); if (!ac) return false; const f = 760 + 700 * hash(k * 3 + 1); note(audio, ac, 'sine', f, f * 0.5, 0, 0.11, GAIN.river * lv); if (hash(k * 5 + 2) > 0.5) note(audio, ac, 'sine', f * 0.8, f * 0.42, 0.2, 0.12, GAIN.river * lv * 0.5); return true; },
  insects(/** @type {AudioHost} */ audio, /** @type {number} */ k, /** @type {number} */ lv) { const ac = soundCtx(audio); if (!ac) return false; const f = 4700 + 600 * hash(k * 3 + 1); for (let n = 0; n < 6; n++) note(audio, ac, 'sine', f, f, n * 0.07, 0.05, GAIN.insects * lv, 0.01); return true; },
  parrots(/** @type {AudioHost} */ audio, /** @type {number} */ k, /** @type {number} */ lv) { const ac = soundCtx(audio); if (!ac) return false; const f = 900 + 200 * hash(k * 3 + 1); note(audio, ac, 'triangle', f, f * 1.6, 0, 0.14, GAIN.parrots * lv, 0.02); note(audio, ac, 'triangle', f * 1.1, f * 1.8, 0.2, 0.16, GAIN.parrots * lv * 0.8, 0.02); return true; },
  creaks(/** @type {AudioHost} */ audio, /** @type {number} */ k, /** @type {number} */ lv) { const ac = soundCtx(audio); if (!ac) return false; const f = 95 + 25 * hash(k * 3 + 1); note(audio, ac, 'triangle', f, f * 0.7, 0, 0.9, GAIN.creaks * lv, 0.25); note(audio, ac, 'sine', f * 1.5, f * 1.05, 0.1, 0.7, GAIN.creaks * lv * 0.4, 0.25); return true; },
  tick(/** @type {AudioHost} */ audio, /** @type {number} */ k, /** @type {number} */ lv) { const ac = soundCtx(audio); if (!ac) return false; const f = k % 2 ? 1500 : 1900; note(audio, ac, 'sine', f, f * 0.8, 0, 0.035, GAIN.room * lv * 0.7, 0.003); return true; },
  bubble(/** @type {AudioHost} */ audio, /** @type {number} */ k, /** @type {number} */ lv) { const ac = soundCtx(audio); if (!ac) return false; for (let n = 0; n < 3; n++) { const f = 240 + 120 * hash(k * 5 + n); note(audio, ac, 'sine', f, f * 1.7, n * 0.09, 0.08, GAIN.room * lv * 0.6, 0.01); } return true; },
  rustle(/** @type {AudioHost} */ audio, /** @type {number} */ k, /** @type {number} */ lv) { const ac = soundCtx(audio); if (!ac) return false; for (let n = 0; n < 6; n++) { const f = 2600 + 1400 * hash(k * 7 + n); note(audio, ac, 'triangle', f, f * 0.8, n * 0.06, 0.04, GAIN.room * lv * 0.35, 0.005); } return true; },
});
const noiseBuf = (/** @type {AudioContext} */ ac) => { const n = Math.floor(ac.sampleRate * 2); const b = ac.createBuffer(1, n, ac.sampleRate); const d = b.getChannelData(0); let last = 0; for (let i = 0; i < n; i++) { last = (last + 0.05 * (hash(i + 191) * 2 - 1)) / 1.05; d[i] = last * 6; } return b; };

/** The walk's sound beds and the lodge's small sounds. update(dt, t, catPos, rain); dispose() at the walk's end. `voice.ambient(fn)` is the jungle's own voice gate (optional). */
export function createRoomBeds(/** @type {AudioHost} */ audio, { voice = null, dayAt = null } = /** @type {{ voice?: { ambient?: (fn: () => void) => void } | null, dayAt?: ((t: number) => Day) | null }} */ ({})) {
  const lv = /** @type {Record<string, number>} */ ({ river: 0, insects: 0, parrots: 0, falls: 0, creaks: 0, room: 0 });
  const count = /** @type {Record<string, number>} */ ({ river: 0, insects: 0, parrots: 0, creaks: 0 }); const due = /** @type {Record<string, number>} */ ({});
  let walk = 0; let node = /** @type {{ ac: AudioContext, src: AudioBufferSourceNode, g: GainNode } | null} */ (null); let broken = false; let disposed = false; let lastSec = -1; let lastBub = -1; let lastDr = -99; let first = true; let ticks = 0; let bubs = 0; let rus = 0;
  const gap = (/** @type {string} */ k) => { const [a, b] = /** @type {Record<string, number[]>} */ (EVERY)[k]; return a + (b - a) * hash(count[k] * 3 + 1 + k.length); };
  for (const k of Object.keys(count)) due[k] = gap(k) * hash(k.length * 17 + 5);
  const play = (/** @type {() => void} */ fn) => { try { if (voice?.ambient) voice.ambient(fn); else fn(); } catch { /* the walk's audio only, and optional */ } };
  const live = () => { try { return !broken && !disposed && audio && typeof audio.getContext === 'function' && !audio.isMuted?.() ? audio.getContext() : null; } catch { broken = true; return null; } };
  const to = (/** @type {AudioParam} */ param, /** @type {number} */ v, /** @type {number} */ now, /** @type {number} */ k) => { if (param.setTargetAtTime) param.setTargetAtTime(v, now, k); else param.value = v; };
  function falls(/** @type {AudioContext} */ ac, /** @type {number} */ level) {
    if (!node) {
      try {
        const src = ac.createBufferSource(); src.buffer = noiseBuf(ac); src.loop = true; const flt = ac.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 170; flt.Q.value = 0.7;
        const g = ac.createGain(); g.gain.value = 0; src.connect(flt); flt.connect(g); g.connect(audio?.getMaster?.() ?? ac.destination); src.start(); node = { ac, src, g };
      } catch { broken = true; node = null; return; }
    }
    to(node.g.gain, GAIN.falls * level, ac.currentTime, 1.5);
  }
  return {
    levels: lv, get on() { return !!node; },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ catPos, rain = 0) {
      if (disposed || !catPos) return;
      const step = dt > 0 ? dt : 0; walk += step;
      const day = dayAt ? dayAt(t) : /** @type {Day} */ ({ noon: 0.5, dusk: 0, dawn: 0, night: 0 });
      const want = /** @type {Record<string, number>} */ (bedTargets(catPos.x, catPos.z, day, rain));
      const k = first ? 1 : Math.min(1, step * V15.fade); first = false; // the slow cross-fade (about three seconds across)
      for (const id of BEDS) lv[id] += (want[id] - lv[id]) * k;
      const share = capBeds(lv); const ac = live();
      if (!ac) { if (node) { try { to(node.g.gain, 0, node.ac.currentTime, 0.3); } catch { /* gone */ } } } else falls(ac, share.falls);
      for (const id of Object.keys(count)) {
        if (walk < due[id]) continue;
        if (ac && share[id] > 0.05 && !(id === 'creaks' && rain > 0.5)) play(() => /** @type {Record<string, SoundFn>} */ (SOUNDS)[id](audio, count[id], share[id]));
        count[id]++; due[id] = walk + gap(id);
      }
      // the lodge's own small sounds, locked to the picture: the clock's tick, the kettle's bubble, the rustle as the draught comes
      const sec = Math.floor(t / V15.tick); if (sec !== lastSec) { lastSec = sec; if (ac && share.room > 0.08) play(() => SOUNDS.tick(audio, ticks, share.room)); ticks++; }
      const bub = Math.floor(t / V15.bubble); if (bub !== lastBub) { lastBub = bub; if (ac && share.room > 0.1) play(() => SOUNDS.bubble(audio, bubs, share.room)); bubs++; }
      const dk = draughtKey(t); if (dk !== lastDr) { lastDr = dk; if (ac && share.room > 0.1) play(() => SOUNDS.rustle(audio, rus, share.room)); rus++; }
    },
    dispose() { disposed = true; if (node) { try { node.src.stop(); node.g.disconnect(); } catch { /* already stopped */ } node = null; } },
  };
}

// ---- the sprite cells (drawn once on the atlas by junglebeauty13.js) ---------------------------------------------------------------------------------------------
/** Draws the eight new cells. `h` = { at, ell, poly, line, blob, x } (13's helpers). */
export function drawRoomCells(/** @type {{ at: (cell: number, fn: () => void) => void, ell: (cx: number, cy: number, rx: number, ry: number, col: string, rot?: number) => void, poly: (pts: number[][], col: string) => void, line: (a: number[], b: number[], col: string, w: number) => void, blob: (cx: number, cy: number, r: number, col: string, a: number) => void, x: CanvasRenderingContext2D }} */ h) {
  const { at, ell, poly, line, blob, x } = h;
  at(CELL15.lamp, () => { line([32, 0], [32, 10], '#4a3220', 2); poly([[24, 10], [40, 10], [37, 16], [27, 16]], '#b08a3a'); ell(32, 34, 11, 16, 'rgba(255,236,170,0.55)'); ell(32, 35, 8, 12, 'rgba(255,214,120,0.9)'); ell(32, 37, 3.5, 6.5, '#fff6c8'); x.strokeStyle = '#7a5a28'; x.lineWidth = 1.6; x.beginPath(); x.ellipse(32, 34, 11, 16, 0, 0, TAU); x.stroke(); ell(32, 54, 9, 3, '#8a6a2a'); });
  at(CELL15.stove, () => { poly([[16, 36], [48, 36], [50, 58], [14, 58]], '#3a3a42'); poly([[14, 34], [50, 34], [48, 38], [16, 38]], '#555560'); ell(32, 49, 7, 5, '#ff9a30'); ell(32, 49, 3.5, 2.5, '#fff0a0'); poly([[40, 4], [45, 4], [45, 34], [40, 34]], '#4a4a52'); ell(27, 25, 11, 8, '#b4b8c4'); ell(27, 18, 6, 2.6, '#8a8e9a'); poly([[16, 22], [8, 14], [10, 12], [18, 18]], '#9a9eaa'); });
  at(CELL15.bundle, () => { ell(32, 40, 25, 11, '#e8a050'); for (let i = 0; i < 5; i++) line([12 + i * 10, 33], [14 + i * 10, 49], 'rgba(150,60,40,0.55)', 3); ell(18, 31, 10, 7.5, '#f4ecd8'); });
  at(CELL15.herbs, () => { line([32, 0], [32, 14], '#4a3220', 2); const g = ['#6a9a3a', '#8ab04a', '#4a7a30', '#7aa83c']; for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 1.5; ell(32 + Math.sin(a) * 15, 36 + Math.cos(a) * 3, 3.2, 17, g[i % 4], -a * 0.6); } ell(32, 17, 5, 3, '#c8a468'); });
  at(CELL15.clock, () => { poly([[22, 6], [42, 6], [46, 14], [18, 14]], '#5a3a20'); ell(32, 36, 22, 22, '#6a4424'); ell(32, 36, 18, 18, '#f6ecd0'); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; line([32 + Math.cos(a) * 14, 36 + Math.sin(a) * 14], [32 + Math.cos(a) * 16, 36 + Math.sin(a) * 16], '#5a3a20', 1.6); } line([32, 36], [32, 25], '#2a1a10', 2.2); line([32, 36], [40, 40], '#2a1a10', 1.8); ell(32, 36, 2, 2, '#2a1a10'); });
  at(CELL15.pend, () => { line([32, 2], [32, 42], '#c8a040', 2); ell(32, 48, 7, 7, '#d8b050'); });
  at(CELL15.page, () => { poly([[5, 20], [31, 24], [31, 52], [5, 47]], '#f4ecd2'); poly([[59, 20], [33, 24], [33, 52], [59, 47]], '#efe4c4'); line([32, 23], [32, 53], 'rgba(90,50,30,0.6)', 1.8); for (let i = 0; i < 4; i++) { line([9, 28 + i * 5], [28, 30 + i * 5], 'rgba(80,60,40,0.4)', 1.1); line([36, 30 + i * 5], [55, 28 + i * 5], 'rgba(80,60,40,0.4)', 1.1); } poly([[5, 47], [31, 52], [31, 55], [5, 50]], '#7a3a28'); poly([[59, 47], [33, 52], [33, 55], [59, 50]], '#7a3a28'); });
  at(CELL15.sloth, () => { line([22, 4], [24, 30], '#7a6648', 7); line([42, 4], [40, 30], '#7a6648', 7); ell(32, 40, 15, 19, '#9a8468'); ell(32, 44, 9, 12, '#b8a280'); ell(32, 25, 11, 10, '#cdbd9c'); ell(25, 25, 4.2, 3.2, '#4a3a2a', 0.3); ell(39, 25, 4.2, 3.2, '#4a3a2a', -0.3); x.strokeStyle = '#2a1e14'; x.lineWidth = 1.5; x.beginPath(); x.arc(25, 25, 2.2, 0.2, Math.PI - 0.2); x.stroke(); x.beginPath(); x.arc(39, 25, 2.2, 0.2, Math.PI - 0.2); x.stroke(); ell(32, 29, 2, 1.4, '#3a2a20'); x.beginPath(); x.arc(32, 29.5, 4, 0.3, Math.PI - 0.3); x.stroke(); });
}

// ---- the slots (written into pass 13's pooled Points) ------------------------------------------------------------------------------------------------------------
/**
 * The rooms' and surprises' slots, from `i0` on (slotCount(rung) of them). `h` = { put, hide, tint, cell (13's CELL), still, seed, st (13's state: cat-facing floats), sloth (slothSite) }.
 * update(t, day, rain, cx, cz) writes every slot for this frame.
 */
export function createRoomSlots(/** @type {number} */ i0, /** @type {string} */ rung, /** @type {{ put: (...a: number[]) => void, hide: (i: number) => void, tint: (i: number, c: number) => void, cell: Record<string, number>, still: boolean, seed: number, st: { fx: number, fz: number, rx: number, rz: number }, sloth: ReturnType<typeof slothSite> | null }} */ h) {
  const r = RI(rung); const { put, hide, tint, cell, st } = h; const mo = h.still ? 0 : 1; const S = h.sloth;
  let i = i0; const take = (/** @type {number} */ n) => { const a = i; i += n; return a; };
  const iLamp = take(V15.lamp[r]); const iStove = take(1); const iSteam = take(V15.steam[r]); const iBun = take(1); const iHerb = take(V15.herbs[r]); const iClock = take(1); const iPend = take(V15.pend[r]); const iPage = take(V15.page[r]);
  const nPar = V15.parade[r]; const iLan = take(nPar); const iGlow = take(nPar); const iSl = take(1); const iZ = take(V15.sz[r]);
  for (let j = 0; j < V15.lamp[r]; j++) tint(iLamp + j, j ? 0xffc060 : 0xffffff);
  tint(iStove, 0xe8e4e0); tint(iBun, 0xf0e0d0); for (let j = 0; j < V15.steam[r]; j++) tint(iSteam + j, 0xf4f8ff);
  if (V15.herbs[r]) tint(iHerb, 0xe0f0d0); tint(iClock, 0xf0e8e0); if (V15.pend[r]) tint(iPend, 0xf0e8d0);
  if (V15.page[r]) { tint(iPage, 0xf0ecdc); tint(iPage + 1, 0xfff4d8); }
  for (let j = 0; j < nPar; j++) { tint(iLan + j, [0xf4ffa0, 0xffe880, 0xd8ffa0][j % 3]); tint(iGlow + j, [0xfff070, 0xd0ff60][j % 2]); }
  tint(iSl, 0xe8e0d0); for (let j = 0; j < V15.sz[r]; j++) tint(iZ + j, 0xdce8ff);
  const hang = { k: -1, x: 0, z: 0, rx: 1, rz: 0 }; // the parade's latch: where she was looking when it began
  const g = (/** @type {number} */ x, /** @type {number} */ z) => P.jungleY(x, z);
  return {
    count: i - i0,
    update(/** @type {number} */ t, /** @type {Day} */ day, /** @type {number} */ rain, /** @type {number} */ cx, /** @type {number} */ cz) {
      const ev = eveningOf(day); const lit = 0.5 + 0.5 * ev; const base = 0.6 + 0.4 * (1 - day.night);
      // the lodge's rooms
      const L0 = ROOM.lamp; const sw = lampSway(t, !mo);
      put(iLamp, L0.x + sw, L0.top - L0.drop, L0.z, 1.15, 0.95, CELL15.lamp);
      if (V15.lamp[r] > 1) put(iLamp + 1, L0.x + sw, L0.top - L0.drop - 0.05, L0.z + 0.02, 2.6, 0.22 + 0.26 * ev * (mo ? 0.92 + 0.08 * Math.sin(t * 2.3) : 1), cell.soft);
      const s0 = ROOM.stove; put(iStove, s0.x, s0.y + 0.65, s0.z, 1.3, base, CELL15.stove);
      for (let j = 0; j < V15.steam[r]; j++) { const [dx, dy, sz, a] = puffAt(t, j / V15.steam[r], !mo); put(iSteam + j, s0.x - 0.26 + dx, s0.y + 0.98 + dy, s0.z + 0.05, sz, a * base, cell.soft); }
      const [bx, bl] = rockAt(t, !mo); const hy = g(ROOM.hammock.x, ROOM.hammock.z);
      put(iBun, ROOM.hammock.x, hy + 1.2 + bl, ROOM.hammock.z + bx, 1.15, 0.92, CELL15.bundle, 1);
      const dr = draughtAt(t, !mo);
      if (V15.herbs[r]) put(iHerb, ROOM.herbs.x + (mo ? (0.02 + 0.07 * dr) * Math.sin(t * 2.1 + 1) : 0), ROOM.herbs.top - 0.6, ROOM.herbs.z, 1.2, base, CELL15.herbs);
      const C0 = ROOM.clock; put(iClock, C0.x, C0.y, C0.z, 1.1, base, CELL15.clock);
      if (V15.pend[r]) put(iPend, C0.x + pendulumAt(t, !mo), C0.y - 0.74, C0.z + 0.01, 0.8, base, CELL15.pend);
      if (V15.page[r]) { const Pg = ROOM.page; put(iPage, Pg.x, Pg.y, Pg.z, 0.92, base, CELL15.page); const [px, pl, ps, pa] = pageTurn(t, !mo); if (pa > 0.02) put(iPage + 1, Pg.x + px, Pg.y + 0.06 + pl, Pg.z, ps, pa * base, cell.leaf); else hide(iPage + 1); }
      void lit;
      // the firefly lantern parade on a rare dusk: a line of little lanterns, each carried by a glow, drifts slowly across her view
      const k = dayKey(t); const p = day.p; const w = paradeDay(k, h.seed) ? paradeWindow(p) * lightRainGate(rain) : 0;
      if (w > 0.02 && hang.k !== k) { hang.k = k; hang.x = cx + st.fx * 4.6; hang.z = cz + st.fz * 4.6; hang.rx = st.rx; hang.rz = st.rz; }
      for (let j = 0; j < nPar; j++) {
        if (w < 0.02) { hide(iLan + j); hide(iGlow + j); continue; }
        const run = 18 + (nPar - 1) * 1.3; const lead = -9 + (mo ? paradeProgress(p) : 0.5) * run; const s = lead - j * 1.3;
        const edge = sst((s + 9) / 2.5) * sst((9 - s) / 2.5); const a = w * edge;
        const x = hang.x + hang.rx * s + 0.7 * Math.sin(s * 0.5 + j) + st.fx * 0.9 * Math.sin(j * 1.7); const z = hang.z + hang.rz * s + 0.7 * Math.cos(s * 0.4 + j) + st.fz * 0.9 * Math.sin(j * 1.7);
        const y = g(x, z) + 1.2 + 0.3 * Math.sin(j * 1.9) + (mo ? 0.18 * Math.sin(t * 0.9 + j * 1.3) : 0);
        put(iLan + j, x, y, z, 1.6, a * 0.95, cell.lantern); put(iGlow + j, x, y + 0.05, z, 3.6 + 0.2 * (mo ? Math.sin(t * 1.7 + j) : 0), a * 0.7, cell.glow);
      }
      // the sleepy sloth, some days: down a trunk over a minute, then it rests low
      const sp = slothDay(k, h.seed) ? slothPlan(p, !mo) : { on: 0, u: 0 };
      if (sp.on * lightRainGate(rain) < 0.02 || !S) { hide(iSl); for (let j = 0; j < V15.sz[r]; j++) hide(iZ + j); }
      else {
        const y = P.jungleY(S.x, S.z) + S.hi - (S.hi - S.lo) * sp.u; const side = S.fx > 0 ? 1 : -1;
        put(iSl, S.x, y, S.z, 2.4, sp.on * lightRainGate(rain), CELL15.sloth, side);
        for (let j = 0; j < V15.sz[r]; j++) { const u = mo ? (((t * 0.2 + j / V15.sz[r]) % 1)) : -1; if (u < 0) { hide(iZ + j); continue; } put(iZ + j, S.x + 0.3 + 0.3 * u, y + 0.7 + 0.7 * u, S.z + S.fz * 0.1, 0.36 + 0.28 * u, Math.sin(u * Math.PI) * 0.8 * sp.on * lightRainGate(rain), cell.z); }
      }
    },
  };
}
