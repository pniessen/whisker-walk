// =============================================================================
// THE MARKET'S SOUND NUMBERS (split out of marketsound.js, which re-exports the
// public ones): the tunes, the callers' hash numbers, the zone beds' settings and
// the small pure helpers. No audio is made here.
// =============================================================================
import { hash01 } from './warehouselook.js';

/** @typedef {{ x: number, y?: number, z: number }} Pt */
/** @typedef {Pt & { group?: { position: Pt }, pos?: Pt, flying?: boolean, fleeing?: boolean }} Pigeon */
/** @typedef {{ bees: Pt, gulls: Pt, bells: Pt, accordion?: Pt, till?: Pt }} ZoneSpots */
/** @typedef {{ getContext: () => AudioContext | null | undefined, getMaster: () => GainNode | null | undefined, isMuted?: () => boolean }} MarketAudio */
/** @typedef {{ osc: AudioScheduledSourceNode, g: GainNode, end: number }} Sounding */
/** @typedef {(typeof import('./roofssound.js').CALLS)[keyof typeof import('./roofssound.js').CALLS]} Call */

export const MARKET_SOUND_SALT = 131;

export const note = /** @param {number} f @param {number} at @param {number} dur */ (f, at, dur) => Object.freeze({ f, at, dur });
export const G4 = 392, A4 = 440, B4 = 493.88, D5 = 587.33, E5 = 659.25, FS5 = 739.99, G5 = 783.99;
// A happy little fiddle tune in G, 0.3 s a step.
export const MUSIC = Object.freeze({
  ear: 14,
  gain: 0.03,
  type: 'triangle',
  attack: 0.025,
  rest: 6,
  notes: Object.freeze([
    note(D5, 0, 0.26), note(B4, 0.3, 0.26), note(G4, 0.6, 0.26), note(B4, 0.9, 0.26),
    note(D5, 1.2, 0.26), note(G5, 1.5, 0.35), note(FS5, 2.1, 0.26), note(E5, 2.4, 0.26),
    note(D5, 2.7, 0.26), note(E5, 3.0, 0.26), note(D5, 3.3, 0.26), note(B4, 3.6, 0.26),
    note(A4, 3.9, 0.26), note(B4, 4.2, 0.26), note(A4, 4.5, 0.26), note(G4, 4.8, 0.35),
  ]),
});
export const TUNE_LEN = /** @type {{ at: number, dur: number }} */ (MUSIC.notes.at(-1)).at + /** @type {{ at: number, dur: number }} */ (MUSIC.notes.at(-1)).dur;
// The bicycle's bell: two strikes `gap` s apart, each a bright tone and its
// overtone dying away over `ring` s; a partner's ring is heard within `ear` m
export const BELL = Object.freeze({ gain: 0.04, gap: 0.16, ring: 0.45, f: 2350, over: 1.4, overGain: 0.5, ear: 14 });
// The murmur of the market: bursts of noise through a band-pass, low and soft
export const CHATTER = Object.freeze({
  ear: 9,
  gain: 0.012,
  every: Object.freeze([1.4, 3.6]),
  band: Object.freeze([380, 900]), // Hz: each burst's middle
  q: 1.4,
  len: Object.freeze([0.22, 0.5]), // s: each burst
});

// Beauty pass 3: the part of the day (0 morning .. 1 evening, setPart) shapes the square's sounds, and the
// stalls' hanging lanterns chime as she brushes past one. No new assets.
//   * MORNING BIRDS: sparrows (roofssound.js CALLS.sparrow) chirp from the stalls' awnings, every `every` s
//     while the part is below `until`, the gap longer toward it, heard within `ear`;
//   * EVENING: the stalls' murmur is louder (x up to 1 + `murmur`) and more often (gap / (1 + `quick`));
//   * THE CHIME: two quiet high tones when she comes within `near` of a stall's middle, at most once in `gap` s.
export const DAYPART = Object.freeze({ every: Object.freeze([2.2, 5]), until: 0.45, ear: 11, murmur: 0.8, quick: 0.5 });
// Beauty pass 10: the market day's crowd (marketrhythm.js, crowd(k), -1 lunchtime lull .. 1 afternoon rush): the stalls' murmur is
// louder (x 1 + gain k, down to a hush at lunch) and more often in the rush; and the fiddler's few bars when she sits to listen
export const CROWD = Object.freeze({ gain: 0.7, quick: 0.5 });
export const FIDDLE = Object.freeze({ gain: 0.03, ear: 7, notes: Object.freeze([[659.25, 0, 0.3], [783.99, 0.32, 0.3], [880, 0.64, 0.3], [783.99, 0.96, 0.3], [659.25, 1.28, 0.3], [587.33, 1.6, 0.3], [659.25, 1.92, 0.6]]) });
// beauty pass 11: the music box's few bell notes (a lullaby in C), soft and high
export const MUSICBOX = Object.freeze({ gain: 0.022, ear: 5, notes: Object.freeze([[1046.5, 0, 0.7], [1318.5, 0.5, 0.7], [1568, 1, 0.7], [1318.5, 1.5, 0.7], [1174.7, 2, 0.7], [1046.5, 2.5, 1.2]]) });
export const CHIME = Object.freeze({ near: 2.3, gap: 7, gain: 0.014, f: Object.freeze([1760, 2637]), ring: 0.5 });
// Beauty pass 5: the sound beds, one per zone, that cross-fade as she walks (the fountain's water, the flower stall's
// bees, the fish stall's gulls, the bakery's bells), each a gain that eases toward her nearness to its spot
// (ZONES.ease s), and the greeting chime the first time she comes up to a stall.
export const ZONES = Object.freeze({
  ease: 0.45, water: Object.freeze({ at: Object.freeze({ x: 0, z: 0 }), ear: 11, gain: 0.014 }),
  bees: Object.freeze({ id: 'flowers', ear: 6, gain: 0.0045 }),
  gulls: Object.freeze({ id: 'fish', ear: 13, gain: 0.02, every: Object.freeze([3.5, 7]) }),
  bells: Object.freeze({ id: 'baker', ear: 11, gain: 0.014, every: Object.freeze([8, 15]) }),
  // beauty pass 13: more beds that follow where she stands: the fountain's bubbling, the fish stall's banter, an accordion drifting from the
  // cafe, and a till's coins now and then; all share one ceiling (capBeds), so a busy corner never piles them up
  burble: Object.freeze({ ear: 8, gain: 0.006 }), banter: Object.freeze({ ear: 9, gain: 0.008 }),
  accordion: Object.freeze({ ear: 10, gain: 0.0065, every: 9, chords: Object.freeze([[220, 277.2, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7], [164.8, 207.7, 246.9]]) }),
  till: Object.freeze({ ear: 7, gain: 0.011, every: Object.freeze([5, 11]) }),
  greet: Object.freeze({ near: 2.6, f: Object.freeze([523.25, 659.25, 783.99]), gain: 0.02 }),
});
// beauty pass 12: [from Hz, to Hz, start s, length s] for each little sound (marketvoice.js asks for them through voice())
export const VOICE = Object.freeze({
  coo: Object.freeze({ type: 'sine', ear: 9, gain: 0.012, attack: 0.04, notes: Object.freeze([[420, 360, 0.1, 0.22], [450, 380, 0.4, 0.26], [420, 340, 0.8, 0.3]]) }),
  fiddle: Object.freeze({ type: 'triangle', ear: 11, gain: 0.02, attack: 0.03, notes: Object.freeze([[659.25, 659.25, 0.9, 0.3], [783.99, 783.99, 1.25, 0.55]]) }),
  knock: Object.freeze({ type: 'sine', ear: 7, gain: 0.03, attack: 0.004, notes: Object.freeze([[190, 130, 0, 0.09], [310, 220, 0.015, 0.06]]) }),
  // beauty pass 13: the church bell far off tolls once (a bell's partials, the 5th number of a note its share of the gain), and a neighbour's 'psst'
  toll: Object.freeze({ type: 'sine', ear: 60, gain: 0.02, attack: 0.012, notes: Object.freeze([[196, 196, 0, 3.4], [196 * 2.4, 196 * 2.4, 0, 2.2, 0.45], [196 * 4.1, 196 * 4.1, 0, 1.4, 0.2]]) }),
  psst: Object.freeze({ type: 'triangle', ear: 8, gain: 0.008, attack: 0.01, notes: Object.freeze([[3100, 2700, 0, 0.14], [3300, 2800, 0.2, 0.12]]) }),
  tink: Object.freeze({ type: 'sine', ear: 10, gain: 0.014, attack: 0.004, notes: Object.freeze([[3136, 3136, 0, 0.35], [3136, 3136, 0.28, 0.25, 0.6]]) }),
  bike: Object.freeze({ type: 'sine', ear: 15, gain: 0.02, attack: 0.004, notes: Object.freeze([[2093, 2093, 0, 0.7], [4186, 4186, 0, 0.4], [2093, 2093, 0.22, 0.7], [4186, 4186, 0.22, 0.4]]) }),
});
// beauty pass 13: capBeds(g, max) scales every bed's gain by one factor when their sum is over max (the Treehouse's pass 14 pattern)
export const BED_MAX = 0.04;
/** @param {Record<string, number>} g @param {number} [max] */
export function capBeds(g, max = BED_MAX) { let s = 0; for (const k in g) s += g[k]; if (s <= max || s <= 0) return g; const f = max / s; for (const k in g) g[k] *= f; return g; }
export const MAX_SOUNDING = 16; // a transient sound may start only while fewer than this are sounding
export const BIRD_N = 40;
export const LOOKAHEAD = 0.1; // s: a note is made this far ahead of its time
export const LATE = 0.2; // s: a note this late (a long frame) is skipped, not played
export const NOISE_S = 0.6; // s of noise in the chatter's one buffer
export const QUIET = 0.0003; // a sound quieter than this (before the master) is not made
export const FLOOR = 0.0001; // the envelope's silence (an exponential ramp needs > 0)
export const HUSH = 0.02; // s a sound still sounding takes to fall silent when hushed
// the callers' numbers in the schedule's hash
export const MUSIC_N = 0;
export const STALL_N = 10;
export const PIGEON_N = 20;

export const posOf = /** @param {Pigeon} p */ (p) => p?.group?.position ?? p?.pos ?? p;
export const dist = /** @param {Pt} a @param {Pt} b */ (a, b) => Math.hypot(a.x - b.x, (a.y ?? 0) - (b.y ?? 0), a.z - b.z);
/** @param {number} n @param {number} k @param {readonly number[]} every */
export const gapOf = (n, k, every) => every[0] + (every[1] - every[0]) * hash01(n, k, MARKET_SOUND_SALT);
