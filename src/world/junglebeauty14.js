// =============================================================================
// THE JUNGLE LODGE: BEAUTY PASS 14 (2026-11-28), festive evenings, her voice and moves, a calm night chorus. Lives in the lazy story stage (junglestagestory.js); nothing here is in the start-up chunk.
// No mesh, no triangle, no caster, no collider, no word, no gameplay effect: this file is PURE numbers and sound; the drawing is more slots of pass 13's one pooled normal-blend Points (`jungle:visitors`,
// junglebeauty13.js hands the slots in), four more sprites on its one CanvasTexture. Nothing is allocated per frame and nothing grows. Clocks and dates arrive as arguments (the walk's seconds `t`, the date `now`).
//   (a) FESTIVE EVENINGS through the game's own holiday mechanism (holidays.js activeHolidays and nightOf, the Settings choice 'holidayDecor' the walk hands in as ctx.holidayDecor, `?holiday=` as
//       everywhere; 'off' shows none, harvest included; the same rule as marketfest.js and greenhousefeast.js festivalOf, a test holds it equal): CHRISTMAS strings of red, gold and green lanterns along the lodge's
//       front eave and ridge and a glowing star on the roof; HANUKKAH blue-white lanterns and a soft blue-white glow over the door; WINTER LIGHTS gold and ice lanterns and the star; AUTUMN (no holiday) harvest
//       garlands of turning leaves with a few amber lanterns. They glow brighter as the jungle's own evening comes (dayAt: dusk and night), and show as paper lanterns in the day.
//   (c) HER VOICE AND MOVES: a meow is answered in a short call and response (a parrot, a frog, the other parrot, the next frog), monkeys on the log bridge wave, the porch wind-chime rings;
//       a landing on the log bridge shakes a few leaves loose and knocks like a hollow log.
//   (d) ONE CALM SURPRISE: on rare nights (about one in four, from the walk's own seed) a gentle rain-forest chorus: a layer of crickets and a layer of frogs, and the glowing fungus pulses softly in time.
//       Silent in the rain, while she is near the frogs, and under the walk's voice caps.
// Reduced motion: the festive lights stand still; no fall, no wave, no ring, no pulse (the sounds still answer; sound is not motion). Lower rungs draw fewer slots; the bare rung hides every Points in one place.
// No random draw at run time, no clock read.
// =============================================================================
import * as P from './jungleplan.js';
import { activeHolidays, nightOf } from '../holidays.js';

/** @typedef {{ getContext?: () => AudioContext | null | undefined, isMuted?: () => boolean, getMaster?: () => AudioNode | null | undefined }} JungleAudio the walk's audio object, as these sounds use it */
const TAU = Math.PI * 2;
export const hash = (/** @type {number} */ n) => { let h = (n * 374761393 + 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const sst = (/** @type {number} */ u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };

export const V14 = Object.freeze({
  lanterns: Object.freeze({ high: 14, low: 9, lite: 5 }), // the string; two more slots are the star and its halo
  react: Object.freeze({ high: 13, low: 9, lite: 5 }), // two parrots, two arms, three chime glints, four leaves, two knock rings
  fungus: Object.freeze({ high: 8, low: 5, lite: 3 }),
  gap: 1.5, answer: Object.freeze({ parrot1: 0.45, frog: 1.05, parrot2: 1.75, step: 0.55 }), wave: 2.4, rare: 0.27, beat: 2.4,
});

// ---- (a) the festival ---------------------------------------------------------------------------------------------------------------------------------------------
/** the festival the lodge wears: { kind: 'christmas'|'hanukkah'|'both'|'winter'|'harvest', christmas, hanukkah, night } or null. Same rule as marketfest.js. Pure. */
export function festivalOf(pick = 'auto', now = /** @type {Date | undefined} */ (undefined), season = /** @type {string | null} */ (null)) {
  if (pick === 'off') return null;
  const on = activeHolidays(now);
  let christmas = on.includes('christmas'); let hanukkah = on.includes('hanukkah');
  if (pick === 'christmas' && christmas) hanukkah = false;
  else if (pick === 'hanukkah' && hanukkah) christmas = false;
  if (christmas || hanukkah) return { kind: christmas && hanukkah ? 'both' : christmas ? 'christmas' : 'hanukkah', christmas, hanukkah, night: hanukkah ? nightOf(now) : 0 };
  if (on.includes('winter')) return { kind: 'winter', christmas: false, hanukkah: false, night: 0 };
  if (season === 'autumn') return { kind: 'harvest', christmas: false, hanukkah: false, night: 0 };
  return null;
}

const COLS = Object.freeze({
  christmas: [0xff1208, 0xffa800, 0x12d83a], hanukkah: [0x2a62ff, 0xeef4ff, 0x58a4ff], winter: [0xffb838, 0xa8d4ff, 0xffe080], harvest: [0xff7010, 0xd82c10, 0xffb000, 0x78a818],
});
const R = P.LODGE_ROOF; const RIDGE = R.base + R.rise + 0.1; const RCX = (R.x0 + R.x1) / 2; const RCZ = (R.z0 + R.z1) / 2;
/** The festive slots of a lodge with `n` lanterns: [{ x, y, z, size, cell: 'lantern'|'leaf'|'star'|'glow', hex, ph }] (the last two are the star and its halo). Pure. */
/** @param {ReturnType<typeof festivalOf>} fest @param {number} n */
export function festPlan(fest, n) {
  if (!fest) return [];
  const pal = COLS[/** @type {keyof typeof COLS} */ (fest.kind === 'both' ? 'christmas' : fest.kind)]; const out = [];
  const nFront = Math.ceil(n * 0.58); const nRidge = n - nFront; const harvest = fest.kind === 'harvest';
  for (let i = 0; i < nFront; i++) { // the swag along the front eave, sagging between hanging points
    const u = nFront > 1 ? i / (nFront - 1) : 0.5; const k = n < 9 ? 2 : 4; const f = (u * k) % 1;
    out.push({ x: R.x0 + 0.5 + u * (R.x1 - R.x0 - 1), y: R.base - 0.2 - 0.34 * Math.sin(Math.PI * f), z: R.z1 + 0.14, size: harvest ? 1.5 : 1.25, cell: harvest && i % 4 !== 3 ? 'leaf' : 'lantern', hex: pal[i % pal.length], ph: i * 0.9 });
  }
  for (let i = 0; i < nRidge; i++) { // the string along the ridge beam, just above it
    const u = nRidge > 1 ? i / (nRidge - 1) : 0.5;
    out.push({ x: R.x0 + 0.9 + u * (R.x1 - R.x0 - 1.8), y: RIDGE + 0.22 - 0.14 * Math.sin(Math.PI * ((u * 3) % 1)), z: RCZ + 0.2, size: harvest ? 1.5 : 1.25, cell: harvest && i % 4 !== 3 ? 'leaf' : 'lantern', hex: pal[(i + 1) % pal.length], ph: i * 1.3 + 2 });
  }
  const night = fest.kind === 'hanukkah' || fest.kind === 'both';
  if (harvest) { out.push({ x: RCX, y: RIDGE + 0.9, z: RCZ + 0.2, size: 2.0, cell: 'lantern', hex: 0xffb040, ph: 0 }, { x: RCX, y: RIDGE + 0.9, z: RCZ + 0.2, size: 5, cell: 'glow', hex: 0xff9a30, ph: 0 }); }
  else if (night) { out.push({ x: P.LODGE.x0 + 5.5, y: P.LODGE.deck + 2.9, z: P.LODGE.z1 + 0.5, size: 5.5, cell: 'glow', hex: 0xaed0ff, ph: 0 }); } // a blue-white glow over the lodge's door
  else { const sz = RCZ + 0.5 * (R.z1 - RCZ); const sy = RIDGE - 0.5 * R.rise * 0.9; out.push({ x: RCX, y: sy, z: sz + 0.2, size: 2.4, cell: 'star', hex: 0xffe070, ph: 0 }, { x: RCX, y: sy, z: sz + 0.1, size: 5.5, cell: 'glow', hex: 0xffc850, ph: 0 }); } // the star stands on the front slope of the thatch, where the play camera sees it
  return out;
}
/** How lit the festive lights are: dim and still by day, brighter through the dusk, full at night (0.4..1). Pure. */
export const eveningOf = (/** @type {{ dusk: number, night: number }} */ day) => 0.4 + 0.6 * Math.min(1, day.dusk + day.night * 1.2);
/** One light's alpha at walk time t (twinkling in sequence along the string; steady when `still`). Pure. */
export const twinkle = (/** @type {number} */ i, /** @type {number} */ t, /** @type {boolean} */ still, /** @type {number} */ ev) => (still ? 0.9 : 0.78 + 0.22 * Math.max(0, Math.sin(t * 1.9 - i * 0.9)) ** 2) * (0.62 + 0.38 * ev);

// ---- (d) the night chorus ----------------------------------------------------------------------------------------------------------------------------------------
/** Is the night of jungle day k a chorus night (about one in four, from the walk's seed)? Pure. */
export const chorusNight = (/** @type {number} */ k, seed = 0) => hash(k * 11 + (seed | 0) * 7 + 3) < V14.rare;
/** The chorus's strength at the jungle's hour `day` on day number k: 0 by day, up through the night on a chorus night. Pure. */
export const chorusAt = (/** @type {{ night: number }} */ day, /** @type {number} */ k, seed = 0) => (chorusNight(k, seed) ? sst((day.night - 0.35) / 0.3) : 0);
/** The fungus's glow at time t: it breathes with the beat (the chorus's pulse). Steady when `still`. Pure. */
export const fungusPulse = (/** @type {number} */ t, /** @type {number} */ i, /** @type {boolean} */ still) => (still ? 0.6 : 0.3 + 0.7 * Math.max(0, Math.sin((t / V14.beat) * TAU - i * 0.35)) ** 2);

// ---- the sounds (the walk's own audio object only; silent when muted; optional-safe) ----------------------------------------------------------------------
/** @param {JungleAudio | null | undefined} audio @returns {AudioContext | null} */
export function soundCtx(audio) {
  if (!audio || typeof audio.getContext !== 'function' || audio.isMuted?.()) return null;
  return audio.getContext() ?? null;
}
/** @param {JungleAudio | null | undefined} audio @param {AudioContext} ac @param {OscillatorType} type @param {number} f @param {number} to @param {number} at @param {number} dur @param {number} amp */
export function note(audio, ac, type, f, to, at, dur, amp, rise = 0.01, fdur = dur) { // one soft oscillator note; the pitch glides to `to` over `fdur`
  const t0 = ac.currentTime + at; const o = ac.createOscillator(); const g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, t0 + fdur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, amp), t0 + rise); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(/** @type {JungleAudio} */ (audio).getMaster?.() ?? ac.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
/** A hollow knock on a log: two short low thumps with a woody ring. Quiet. */
/** @param {JungleAudio | null | undefined} audio */
export function knockRaw(audio, k = 0) {
  const ac = soundCtx(audio); if (!ac) return false;
  for (let n = 0; n < 2; n++) { const f = 150 + 22 * hash(k * 3 + n) + 26 * n; note(audio, ac, 'triangle', f * 1.6, f, n * 0.11, 0.16, 0.02 * (n ? 0.7 : 1), 0.008, 0.05); }
  return true;
}
/** One beat of the night chorus. layer 0 the crickets (a run of tiny high pulses), layer 1 the frogs (two soft low croaks). Very quiet. */
/** @param {JungleAudio | null | undefined} audio */
export function chorusRaw(audio, layer = 0, k = 0) {
  const ac = soundCtx(audio); if (!ac) return false;
  if (layer === 0) { const f = 3500 + 800 * hash(k * 3 + 1); for (let n = 0; n < 4; n++) note(audio, ac, 'sine', f, f, n * 0.085, 0.06, 0.0026, 0.012); }
  else for (let n = 0; n < 2; n++) { const f = 190 + 40 * hash(k * 5 + n); note(audio, ac, 'sine', f, f * 1.5, n * 0.18, 0.16, 0.006, 0.03, 0.08); }
  return true;
}

// ---- where things are (pure, from the plan) -----------------------------------------------------------------------------------------------------------------------
/** The porch wind-chime's place (the veranda's east front corner, under the eave). */
export const CHIME_AT = Object.freeze({ x: P.LODGE.x1 - 1.4, y: P.LODGE.deck + 2.2, z: P.LODGE.z1 - 0.5 });
/** Is (x, z) on the log bridge's planks? Pure. */
export const onBridge = (/** @type {number} */ x, /** @type {number} */ z) => Math.abs(x - P.LOG_BRIDGE.x) < P.LOG_BRIDGE.w / 2 + 0.5 && Math.abs(z - P.LOG_BRIDGE.z) < P.LOG_BRIDGE.len / 2;
