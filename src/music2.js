// Music and sound, step 1 (a listening demo, behind ?music2=1; nothing in the game loads this yet).
// Everything is synthesised with Web Audio into a destination node the caller hands in, so the same code plays
// live (a real AudioContext) and renders offline (an OfflineAudioContext, tools/verify/music-demo.html).
// It is meant to be loaded lazily (dynamic import) so start-up adds nothing.
//   THEME_SONG / playTheme        a 14-bar theme for the launch and home screens (about 36 s).
//   AREAS / TIMES / playArea      composed music per area (eight areas: Neighborhood, Woods, Seaside, Old House, Park, Docks, Farm, Reef) in
//                                 day, dusk and night variants (night is a lullaby).
//   FX_NAMES / playFx             seven richer sound effects, each with small random variations.
// Pure data plus schedulers: every function takes (ctx, dest, startTime, ...) and never reads the clock.
import { mulberry32 } from './rng.js';
import { meowParams } from './audio.js';

const semis = (/** @type {number} */ n) => Math.pow(2, n / 12);
const clamp = (/** @type {number} */ x, /** @type {number} */ a, /** @type {number} */ b) => Math.min(b, Math.max(a, x));

/** @typedef {{ p: [number, number, number, OscillatorType?][], atk: number, dec: number, lp: number, g: number, vib?: number[] }} Voice */
/** @typedef {{ kind?: string, pitch?: number, rate?: number, gain?: number, dur?: number }} FxOpts */

// ---- tiny voices -------------------------------------------------------------------------------------------
// A voice is a stack of sine/triangle partials [ratio, gain, decayShare, type?], each with its own decay, into
// one lowpass. atk seconds, dec seconds (scaled by the note length), lp Hz, g gain, vib [hz, depth] optional.
export const VOICES = Object.freeze({
  musicbox: { p: [[1, 1, 1], [4, 0.26, 0.45], [6, 0.09, 0.25]], atk: 0.002, dec: 1.7, lp: 7000, g: 0.15 },
  celesta: { p: [[1, 1, 1], [2.76, 0.2, 0.35], [5.4, 0.07, 0.2]], atk: 0.002, dec: 1.9, lp: 8000, g: 0.14 },
  rhodes: { p: [[1, 1, 1], [2, 0.32, 0.6], [7, 0.08, 0.12]], atk: 0.004, dec: 1.1, lp: 3600, g: 0.15 },
  uke: { p: [[1, 1, 1, 'triangle'], [2, 0.24, 0.4], [3, 0.08, 0.2]], atk: 0.003, dec: 0.5, lp: 3200, g: 0.16 },
  harp: { p: [[1, 1, 1, 'triangle'], [2, 0.3, 0.5], [3, 0.1, 0.3]], atk: 0.003, dec: 1.3, lp: 3400, g: 0.13 },
  flute: { p: [[1, 1, 1], [2, 0.1, 1], [3, 0.04, 1]], atk: 0.07, dec: 0.9, lp: 2600, g: 0.14, vib: [5.2, 0.008] },
  pluck: { p: [[1, 1, 1, 'triangle']], atk: 0.005, dec: 0.5, lp: 1800, g: 0.14 },
  bass: { p: [[1, 1, 1], [2, 0.18, 0.5]], atk: 0.012, dec: 1.4, lp: 600, g: 0.2 },
  marimba: { p: [[1, 1, 1], [4, 0.3, 0.15], [9.2, 0.08, 0.06]], atk: 0.002, dec: 0.7, lp: 4500, g: 0.17 },
  accordion: { p: [[1, 1, 1, 'sawtooth'], [1.006, 0.7, 1, 'sawtooth']], atk: 0.05, dec: 1.1, lp: 1500, g: 0.05, vib: [4.5, 0.004] },
  banjo: { p: [[1, 1, 1, 'triangle'], [2, 0.5, 0.25], [3, 0.25, 0.15], [4, 0.1, 0.1]], atk: 0.002, dec: 0.45, lp: 3800, g: 0.15 },
  glass: { p: [[1, 1, 1], [3, 0.14, 0.25], [5.1, 0.05, 0.12]], atk: 0.01, dec: 2.2, lp: 5000, g: 0.14 },
});

/** One note: voice name, frequency, start, ring seconds, velocity, stereo pan (-1..1). */
export function note(/** @type {BaseAudioContext} */ ctx, /** @type {AudioNode} */ dest, /** @type {number} */ freq, /** @type {number} */ when, /** @type {number} */ ring, /** @type {string} */ voice, vel = 1, pan = 0, lpMul = 1) {
  const v = /** @type {Voice} */ (/** @type {unknown} */ (VOICES[/** @type {keyof typeof VOICES} */ (voice)] ?? VOICES.pluck));
  const out = ctx.createGain();
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = Math.max(300, v.lp * lpMul);
  let tail = /** @type {AudioNode} */ (lp);
  if (ctx.createStereoPanner && pan) { const sp = ctx.createStereoPanner(); sp.pan.value = clamp(pan, -1, 1); lp.connect(sp); tail = sp; }
  tail.connect(out).connect(dest);
  out.gain.value = Math.max(0.0002, v.g * vel);
  const end = when + ring;
  for (const [ratio, g, share, type = 'sine'] of v.p) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq * ratio;
    const pg = ctx.createGain();
    const pd = Math.max(0.05, ring * share);
    pg.gain.setValueAtTime(0.0001, when);
    pg.gain.linearRampToValueAtTime(g, when + v.atk);
    pg.gain.exponentialRampToValueAtTime(0.0008, when + pd);
    o.connect(pg).connect(lp);
    if (v.vib && ratio === 1) {
      const l = ctx.createOscillator(); const lg = ctx.createGain();
      l.frequency.value = v.vib[0]; lg.gain.value = freq * v.vib[1];
      l.connect(lg).connect(o.frequency); l.start(when); l.stop(when + pd + 0.05);
    }
    o.start(when); o.stop(when + pd + 0.05);
  }
  return end;
}

/** A soft pad: the chord's tones doubled by two triangles detuned +-5 cents, swelling in and out over `len`. */
export function pad(/** @type {BaseAudioContext} */ ctx, /** @type {AudioNode} */ dest, /** @type {number[]} */ freqs, /** @type {number} */ when, /** @type {number} */ len, /** @type {number} */ g, lpHz = 900) {
  const out = ctx.createGain();
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = lpHz;
  lp.connect(out).connect(dest);
  out.gain.setValueAtTime(0.0001, when);
  out.gain.linearRampToValueAtTime(g, when + len * 0.4);
  out.gain.linearRampToValueAtTime(0.0001, when + len * 1.05);
  for (const f of freqs) {
    for (const d of [-5, 5]) {
      const o = ctx.createOscillator();
      o.type = 'triangle'; o.frequency.value = f; o.detune.value = d;
      o.connect(lp); o.start(when); o.stop(when + len * 1.1);
    }
  }
}

// ---- notation ----------------------------------------------------------------------------------------------
// A bar is a string with one character per slot (an eighth note, or a third of a waltz bar's six). A digit or
// letter is a scale index (0-9, a-c = 10-12, A-E = -1..-5), '-' holds the previous note, '.' is a rest.
const CHAR_IDX = (/** @type {string} */ c) => (c >= '0' && c <= '9' ? Number(c) : c >= 'a' && c <= 'c' ? c.charCodeAt(0) - 87 : c >= 'A' && c <= 'E' ? -(c.charCodeAt(0) - 64) : null);
const scaleSemi = (/** @type {number[]} */ scale, /** @type {number} */ idx) => scale[((idx % scale.length) + scale.length) % scale.length] + 12 * Math.floor(idx / scale.length);
/** parseBar('2-4-542-', MAJOR) -> [{ slot, semi, len }] (len in slots). */
export function parseBar(/** @type {string} */ str, /** @type {number[]} */ scale) {
  const out = [];
  for (let i = 0; i < str.length; i++) {
    const c = str[i];
    if (c === '.') continue;
    if (c === '-') { if (out.length && out[out.length - 1].slot + out[out.length - 1].len === i) out[out.length - 1].len += 1; continue; }
    const idx = CHAR_IDX(c);
    if (idx !== null) out.push({ slot: i, semi: scaleSemi(scale, idx), len: 1 });
  }
  return out;
}

const MIXO = [0, 2, 4, 5, 7, 9, 10], LYDIAN = [0, 2, 4, 6, 7, 9, 11], MAJOR = [0, 2, 4, 5, 7, 9, 11], DORIAN = [0, 2, 3, 5, 7, 9, 10], MINOR = [0, 2, 3, 5, 7, 8, 10];

// ---- the theme song ----------------------------------------------------------------------------------------
// "Whisker Walk": G major, 92 bpm, 14 bars of 4/4. Bars 1-8 are the tune (a rising-and-dipping hook, then its
// lifted answer), bars 9-14 climb an octave into a lydian-tinted shimmer and settle on G. Original melody.
const G4 = 392;
export const THEME_SONG = Object.freeze({
  base: G4, bpm: 92, slots: 8,
  mel: ['2-4-542-', '1-24-2..', '3-54-2--', '1-3-6-4-', '4-7-654-', '5-4-2-4-', '3-5-8-75', '6-4-1-..', '9-8-5-7-', 'a-8-7-5-', '9-b-9-7-', '8-6-8-9-', 'a-9-6-5-', '2-4-7---'],
  // per bar: bass semitone from G4 and the chord tones (G G Em C D | G Em C D | Em C G/B D C G)
  chords: [
    [-12, [0, 4, 7, 12]], [-15, [-3, 0, 4, 7]], [-19, [-7, -3, 0, 4]], [-17, [-5, -1, 2, 7]],
    [-12, [0, 4, 7, 12]], [-15, [-3, 0, 4, 7]], [-19, [-7, -3, 0, 4]], [-17, [-5, -1, 2, 7]],
    [-15, [-3, 0, 4, 7]], [-19, [-7, -3, 0, 4]], [-13, [-5, 0, 4, 7]], [-17, [-5, -1, 2, 7]],
    [-19, [-7, -3, 0, 6]], [-12, [0, 4, 7, 12]],
  ],
});
export const THEME_SECONDS = (THEME_SONG.mel.length * THEME_SONG.slots * 60) / THEME_SONG.bpm / 2;

/** Lays the whole theme down from `when`. Returns its length in seconds (the last note's ring is extra). */
export function playTheme(/** @type {BaseAudioContext} */ ctx, /** @type {AudioNode} */ dest, /** @type {number} */ when, { seed = 7, bars = /** @type {number[] | null} */ (null) } = {}) {
  const T = THEME_SONG, rng = mulberry32(seed >>> 0), slot = 60 / T.bpm / 2, bar = slot * T.slots;
  T.mel.forEach((str, b) => {
    const order = bars ? bars.indexOf(b) : b; // `bars`: only these bars, in this order (the short hook)
    if (order < 0) return;
    const t0 = when + order * bar, last = b === T.mel.length - 1, high = b >= 8;
    const [bass, tones] = /** @type {[number, number[]]} */ (T.chords[b]);
    // the tune: a music box, doubled by a quiet celesta an octave up in the lifted bars
    for (const n of parseBar(str, MAJOR)) {
      const t = t0 + n.slot * slot + (rng() - 0.5) * 0.012, f = T.base * semis(n.semi);
      const ring = Math.min(3.2, n.len * slot * (last ? 3.4 : 1.55) + 0.5);
      note(ctx, dest, f, t, ring, 'musicbox', (0.9 + rng() * 0.2) * (n.slot % 4 === 0 ? 1 : 0.85), (rng() - 0.5) * 0.4);
      if (high) note(ctx, dest, f * 2, t + 0.01, ring * 0.6, 'celesta', 0.3, (rng() - 0.5) * 0.8);
    }
    // a harp arpeggio under it (it steps aside for the last bar), a warm bass on beats 1 and 3, a pad per bar
    if (!last) {
      const pat = [1, 3, 5, 7];
      pat.forEach((s, k) => note(ctx, dest, T.base * semis(tones[(k + 1) % tones.length]), t0 + s * slot + (rng() - 0.5) * 0.01, 1.1, 'harp', 0.5 + rng() * 0.12, -0.3 + k * 0.2));
    }
    note(ctx, dest, T.base * semis(bass), t0, bar * (last ? 3 : 0.9), 'bass', 1);
    if (!last) note(ctx, dest, T.base * semis(bass), t0 + 4 * slot, bar * 0.45, 'bass', 0.7);
    pad(ctx, dest, tones.map((s) => T.base * semis(s - 12)), t0, bar * (last ? 3 : 1), 0.014 + (high ? 0.006 : 0), 1000);
    // a little sparkle now and then, higher in the second half
    if (rng() < (high ? 0.7 : 0.35)) note(ctx, dest, T.base * semis(scaleSemi(MAJOR, 9 + Math.floor(rng() * 4))), t0 + (1 + Math.floor(rng() * 6)) * slot, 1.6, 'celesta', 0.35, (rng() - 0.5) * 1.4);
  });
  return bars ? bars.length * bar : THEME_SECONDS;
}

// ---- areas by time of day ----------------------------------------------------------------------------------
// Each area: base Hz of scale index 0, scale, slots per bar, seconds per slot at day, swing, an 8-bar melody over
// a 4-chord loop [bass semitone, chord tones], the arpeggio pattern [slot, toneIndex], and a lead voice per time.
export const AREAS = Object.freeze({
  // home: the theme's own first eight bars, lofi-ised (A major, swung, electric-piano)
  neighborhood: {
    base: 440, scale: MAJOR, slots: 8, slot: 0.395, swing: 0.16, padG: 0.016,
    mel: THEME_SONG.mel.slice(0, 8),
    chords: [[-24, [-12, -8, -5, -1]], [-27, [-15, -12, -8, -5]], [-31, [-19, -15, -12, -8]], [-29, [-17, -12, -10, -7]]],
    arp: [[1, 1], [2, 2], [3, 3], [5, 1], [6, 2], [7, 3]], lead: { day: 'rhodes', dusk: 'rhodes', night: 'musicbox' }, arpVoice: 'rhodes',
  },
  woods: {
    base: 293.66, scale: DORIAN, slots: 8, slot: 0.56, swing: 0, padG: 0.013,
    mel: ['4---3-1-', '2---0---', '1-3-4---', '7---4-3-', '4-6-7---', '9-7-4---', '8-6-4-3-', '1---0---'],
    chords: [[-24, [-12, -9, -5, -2]], [-16, [-4, 0, 3, 7]], [-14, [-2, 2, 5, 12]], [-24, [-12, -9, -5, 0]]],
    arp: [[2, 1], [4, 2], [6, 3]], lead: { day: 'flute', dusk: 'flute', night: 'musicbox' }, arpVoice: 'pluck',
  },
  seaside: {
    base: 261.63, scale: MAJOR, slots: 8, slot: 0.5, swing: 0.28, padG: 0.018, swell: true,
    mel: ['4-2-4-5-', '7-5-4-2-', '3-5-7-5-', '4-6-8-4-', '9-7-4-7-', '5-7-9-7-', '8-7-5-3-', '4-1-2-4-'],
    chords: [[-12, [0, 4, 7, 11]], [-15, [-3, 0, 4, 7]], [-19, [-7, -3, 0, 4]], [-17, [-5, -1, 2, 5]]],
    arp: [[1, 1], [3, 2], [5, 3], [7, 2]], lead: { day: 'uke', dusk: 'harp', night: 'celesta' }, arpVoice: 'uke',
  },
  // a waltz: six slots to the bar, three beats of two
  house: {
    base: 440, scale: MINOR, slots: 6, slot: 0.46, swing: 0, padG: 0.015,
    mel: ['4-2-0-', '5-3-2-', '4-2-4-', '4-3-1-', '7-4-2-', '7-5-3-', '4-6-4-', '3-1-4-'],
    chords: [[-24, [-12, -9, -5]], [-28, [-16, -12, -9]], [-21, [-9, -5, -2]], [-29, [-17, -13, -10]]],
    arp: [[2, 1], [4, 2]], lead: { day: 'musicbox', dusk: 'musicbox', night: 'celesta' }, arpVoice: 'harp',
  },
  // the Park: a bouncy marimba tune in F (F, Dm, Bb, C) that skips up the chord and tumbles back down
  park: {
    base: 349.23, scale: MAJOR, slots: 8, slot: 0.33, swing: 0.1, padG: 0.013,
    mel: ['0-2-4-2-', '5-4-2-0-', '3-5-7-5-', '4-6-8-6-', '7-4-2-4-', '5-7-9-7-', '8-7-5-3-', '4-2-4---'],
    chords: [[-24, [0, 4, 7, 12]], [-27, [-3, 0, 4, 9]], [-19, [-7, -3, 0, 5]], [-17, [-5, -1, 2, 7]]],
    arp: [[1, 1], [2, 2], [3, 3], [5, 2], [6, 1], [7, 2]], lead: { day: 'marimba', dusk: 'musicbox', night: 'celesta' }, arpVoice: 'pluck',
  },
  // the Docks: a rolling sea-shanty in D mixolydian (D, C, G, A7), two beats of three to the bar, on a squeezebox
  docks: {
    base: 293.66, scale: MIXO, slots: 6, slot: 0.3, swing: 0, padG: 0.014,
    mel: ['0-2-4-', '6-3-1-', '3-5-7-', '4-2-1-', '7-5-4-', '6-4-3-', '5-7-8-', '4-1-4-'],
    chords: [[-24, [0, 4, 7, 12]], [-26, [-2, 2, 5, 10]], [-19, [-7, -3, 0, 5]], [-17, [-5, -1, 2, 5]]],
    arp: [[1, 1], [2, 2], [4, 1], [5, 2]], lead: { day: 'accordion', dusk: 'harp', night: 'celesta' }, arpVoice: 'uke',
  },
  // the Farm: a slow folk tune in E-flat (Eb, Ab, Bb7, Eb) on a banjo, oom-pah bass
  farm: {
    base: 311.13, scale: MAJOR, slots: 8, slot: 0.52, swing: 0.12, padG: 0.012,
    mel: ['4---2-0-', '3---5-3-', '4-6-4-1-', '2---0---', '4-4-5-4-', '3-3-5-7-', '8-6-4-1-', '2-0-----'],
    chords: [[-24, [0, 4, 7, 12]], [-19, [-7, -3, 0, 5]], [-17, [-5, -1, 2, 5]], [-24, [0, 4, 7, 12]]],
    arp: [[2, 1], [3, 2], [6, 1], [7, 2]], lead: { day: 'banjo', dusk: 'harp', night: 'musicbox' }, arpVoice: 'pluck',
  },
  // the Reef: slow and floating, E lydian (Emaj7, F#7, Amaj7, B) on glass, with a harp that never stops flowing
  reef: {
    base: 329.63, scale: LYDIAN, slots: 8, slot: 0.62, swing: 0, padG: 0.022, swell: true,
    mel: ['4---2-1-', '3---1---', '5-4-2---', '4-6-7---', '7---9-8-', '8---6-3-', '5-7-8-7-', '6---4---'],
    chords: [[-24, [0, 4, 7, 11]], [-22, [2, 6, 9, 12]], [-19, [-7, -3, 0, 4]], [-17, [-5, -1, 2, 6]]],
    arp: [[1, 1], [2, 2], [3, 3], [4, 2], [5, 1], [6, 2], [7, 3]], lead: { day: 'glass', dusk: 'celesta', night: 'musicbox' }, arpVoice: 'harp',
  },
});

// day: full texture. dusk: slower, softer, darker, half the accompaniment, a warmer pad. night: a lullaby: much
// slower, only the strong notes of the tune, a rocking bass instead of an arpeggio, a hushed pad, a few stars.
export const TIMES = Object.freeze({
  day: { tempo: 1, keep: 'all', arp: 1, bass: 2, pad: 1, lp: 1, gain: 1, stars: 0.3, rock: false, ring: 1 },
  dusk: { tempo: 1.22, keep: 'all', arp: 0.5, bass: 1, pad: 1.35, lp: 0.62, gain: 0.85, stars: 0.25, rock: false, ring: 1.3 },
  night: { tempo: 1.7, keep: 'strong', arp: 0, bass: 1, pad: 0.8, lp: 0.42, gain: 0.72, stars: 0.55, rock: true, ring: 1.8 },
});
export const AREA_IDS = Object.keys(AREAS);

/** Lays `seconds` of an area's music (at a time of day) down from `when`. Same seed, same music. */
export function playArea(/** @type {BaseAudioContext} */ ctx, /** @type {AudioNode} */ dest, /** @type {number} */ when, /** @type {number} */ seconds, /** @type {string} */ areaId, time = 'day', { seed = 1 } = {}) {
  const A = AREAS[/** @type {keyof typeof AREAS} */ (areaId)], T = TIMES[/** @type {keyof typeof TIMES} */ (time)];
  if (!A || !T) throw new Error(`music2: unknown area/time ${areaId}/${time}`);
  const rng = mulberry32((seed * 9973 + areaId.length * 131 + time.length) >>> 0);
  const bar = A.slot * T.tempo * A.slots;
  const out = ctx.createGain();
  out.gain.value = T.gain * 0.7; // 0.7: the day mix sits at today's loudness
  out.connect(dest);
  for (let b = 0; b * bar < seconds; b++) areaBar(ctx, out, when + b * bar, b, areaId, time, rng);
}

/** One bar of an area's music, bar number `b`, starting at `t0`, into `out`. A live scheduler lays these down a bar at a time. */
export function areaBar(/** @type {BaseAudioContext} */ ctx, /** @type {AudioNode} */ out, /** @type {number} */ t0, /** @type {number} */ b, /** @type {string} */ areaId, /** @type {string} */ time, /** @type {() => number} */ rng) {
  const A = AREAS[/** @type {keyof typeof AREAS} */ (areaId)], T = TIMES[/** @type {keyof typeof TIMES} */ (time)];
  const slot = A.slot * T.tempo, bar = slot * A.slots, lead = A.lead[/** @type {keyof typeof TIMES} */ (time)], half = A.slots / 2;
  {
    const [bass, tones] = /** @type {[number, number[]]} */ (A.chords[b % A.chords.length]);
    const base = A.base;
    // the tune; at night only the notes that fall on the strong slots, each held a bar-half longer
    for (const n of parseBar(A.mel[b % A.mel.length], A.scale)) {
      if (T.keep === 'strong' && n.slot % half !== 0) continue;
      const late = n.slot % 2 === 1 ? A.swing * slot * (time === 'day' ? 1 : 0.5) : 0;
      const t = t0 + n.slot * slot + late + (rng() - 0.5) * 0.014;
      const len = T.keep === 'strong' ? half : n.len;
      note(ctx, out, base * semis(n.semi), t, Math.min(4.5, len * slot * T.ring + 0.45), lead, (0.88 + rng() * 0.24) * (n.slot % 4 === 0 ? 1 : 0.84), (rng() - 0.5) * 0.5, T.lp);
    }
    // the accompaniment: the arpeggio (all of it by day, every other plucked note at dusk, none at night)
    A.arp.forEach(([s, ti], k) => {
      if (T.arp === 0 || (T.arp < 1 && k % 2 === 1)) return;
      const late = s % 2 === 1 ? A.swing * slot * 0.8 : 0;
      note(ctx, out, base * semis(tones[ti % tones.length]), t0 + s * slot + late + (rng() - 0.5) * 0.01, 1.2 * T.ring, A.arpVoice, 0.5 + rng() * 0.12, -0.5 + ((k * 0.37) % 1), T.lp);
    });
    // bass: once or twice a bar; at night a slow rock between the root and its fifth
    note(ctx, out, base * semis(bass), t0, bar * 0.92, 'bass', 1);
    if (T.bass === 2) note(ctx, out, base * semis(bass), t0 + half * slot, bar * 0.45, 'bass', 0.65);
    if (T.rock) for (let r = 0; r < 4; r++) note(ctx, out, base * semis(bass + (r % 2 ? 19 : 12)), t0 + r * (bar / 4), bar / 4 * 1.4, 'bass', 0.32, r % 2 ? 0.25 : -0.25);
    pad(ctx, out, tones.map((s) => base * semis(s - 12)), t0, bar * (/** @type {{ swell?: boolean }} */ (A).swell ? 1.1 : 1), A.padG * T.pad, 1000 * T.lp + 300);
    // sparkle by day, stars at night: a high note from the scale
    if (rng() < T.stars) note(ctx, out, base * 2 * semis(scaleSemi(A.scale, 2 + Math.floor(rng() * 5))), t0 + (1 + Math.floor(rng() * (A.slots - 2))) * slot, 2.2, time === 'night' ? 'celesta' : 'musicbox', time === 'night' ? 0.5 : 0.3, (rng() - 0.5) * 1.6, 1);
  }
}

/** Seconds in one bar of an area at a time of day. */
export const areaBarSeconds = (/** @type {string} */ areaId, /** @type {string} */ time) => AREAS[/** @type {keyof typeof AREAS} */ (areaId)].slot * TIMES[/** @type {keyof typeof TIMES} */ (time)].tempo * AREAS[/** @type {keyof typeof AREAS} */ (areaId)].slots;

// ---- seven richer sound effects -----------------------------------------------------------------------------
// Each is built from several layers and takes a seed, so no two playings are the same: pitch, timing and level
// wander a little, and the shapes stay the same. All of them are short (under 2 s).
export const FX_NAMES = Object.freeze(['meow', 'purr', 'chime', 'discovery', 'jump', 'land', 'tap']);

const noiseBuf = (/** @type {BaseAudioContext} */ ctx, /** @type {number} */ secs, /** @type {() => number} */ rng) => {
  const n = Math.floor(ctx.sampleRate * secs), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = rng() * 2 - 1;
  return b;
};
const env = (/** @type {GainNode} */ g, /** @type {number} */ t, /** @type {number} */ peak, /** @type {number} */ atk, /** @type {number} */ end) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + atk); g.gain.exponentialRampToValueAtTime(0.0005, end); };
const noiseHit = (/** @type {BaseAudioContext} */ ctx, /** @type {AudioNode} */ dest, /** @type {() => number} */ rng, /** @type {number} */ t, /** @type {number} */ dur, /** @type {{ type?: BiquadFilterType, f0: number, f1: number, q?: number, g?: number, atk?: number }} */ { type = 'bandpass', f0, f1, q = 1, g = 0.05, atk = 0.01 }) => {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf(ctx, dur + 0.05, rng);
  const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const e = ctx.createGain(); env(e, t, g, atk, t + dur);
  s.connect(f).connect(e).connect(dest); s.start(t); s.stop(t + dur + 0.05);
};
const osc = (/** @type {BaseAudioContext} */ ctx, /** @type {AudioNode} */ dest, /** @type {OscillatorType} */ type, /** @type {number} */ f0, /** @type {number} */ f1, /** @type {number} */ t, /** @type {number} */ dur, /** @type {number} */ g, atk = 0.004, detune = 0) => {
  const o = ctx.createOscillator(), e = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  if (detune) o.detune.value = detune;
  env(e, t, g, atk, t + dur);
  o.connect(e).connect(dest); o.start(t); o.stop(t + dur + 0.05);
};

const FX = {
  // the meow: three stacked, slightly detuned saw voices and an octave through two sweeping vowel bands, a
  // throaty low layer, a growing vibrato, and a breath of noise at both ends; each time a little different
  meow(/** @type {BaseAudioContext} */ ctx, /** @type {AudioNode} */ dest, /** @type {number} */ t, /** @type {() => number} */ rng, /** @type {FxOpts} */ o = {}) {
    const P = meowParams(o.kind ?? 'meow', { pitch: (0.94 + rng() * 0.14) * (o.pitch ?? 1), rate: (0.92 + rng() * 0.16) * (o.rate ?? 1), gain: o.gain ?? 1 });
    const mix = ctx.createGain(); env(mix, t, P.amp * 1.15, 0.03, t + P.dur + 0.1);
    const pan = ctx.createStereoPanner(); pan.pan.value = (rng() - 0.5) * 0.5; mix.connect(pan).connect(dest);
    const vib = ctx.createOscillator(); vib.frequency.value = P.vib * (0.9 + rng() * 0.2); vib.start(t); vib.stop(t + P.dur + 0.15);
    const bands = /** @type {[number[], number, number][]} */ ([[P.f1, 4, 1], [P.f2, 5, 0.45], [[P.f1[0] * 0.55, P.f1[1] * 0.6], 3, 0.5]]).map(([sw, q, lvl]) => {
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
      bp.frequency.setValueAtTime(sw[0], t); bp.frequency.linearRampToValueAtTime(sw[1], t + P.dur);
      const bg = ctx.createGain(); bg.gain.value = lvl; bp.connect(bg).connect(mix); return bp;
    });
    const [a, b, c] = P.f;
    /** @type {[OscillatorType, number, number, number][]} */ ([['sawtooth', 1, 1, -7], ['sawtooth', 1, 0.8, 6], ['sawtooth', 2, 0.28, 0], ['sine', 3, 0.1, 0], ['triangle', 0.5, 0.35, 0]]).forEach(([type, mul, lvl, det]) => {
      const o = ctx.createOscillator(); o.type = type; o.detune.value = det;
      o.frequency.setValueAtTime(a * mul, t); o.frequency.linearRampToValueAtTime(b * mul, t + P.dur * P.peakAt); o.frequency.linearRampToValueAtTime(c * mul * 0.96, t + P.dur);
      const vg = ctx.createGain(); vg.gain.setValueAtTime(a * mul * P.vd * 0.2, t); vg.gain.linearRampToValueAtTime(a * mul * P.vd * 1.3, t + P.dur * 0.7);
      vib.connect(vg).connect(o.frequency);
      const lg = ctx.createGain(); lg.gain.value = lvl * 0.5; o.connect(lg); for (const bp of bands) lg.connect(bp);
      o.start(t); o.stop(t + P.dur + 0.1);
    });
    noiseHit(ctx, dest, rng, t, 0.12, { f0: 3600, f1: 2400, q: 0.8, g: P.amp * 0.35, atk: 0.012 }); // the "m" onset
    noiseHit(ctx, dest, rng, t + P.dur * 0.78, 0.16, { f0: 3000, f1: 2000, q: 0.7, g: P.amp * 0.12, atk: 0.04 }); // trailing breath
  },
  // the purr: breathing in and out (a slow swell), a 25 Hz flutter on low noise and a low saw, plus a quiet
  // body of 50/100 Hz sines; the rate drifts a little so it never sounds like a drum machine
  purr(/** @type {BaseAudioContext} */ ctx, /** @type {AudioNode} */ dest, /** @type {number} */ t, /** @type {() => number} */ rng, /** @type {FxOpts} */ o = {}) {
    const dur = clamp(o.dur ?? 1.9, 0.4, 12), up = Math.min(0.35, dur * 0.35), down = Math.min(0.55, dur * 0.45), out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(0.16, t + up); out.gain.setValueAtTime(0.16, t + dur - down); out.gain.linearRampToValueAtTime(0.0001, t + dur);
    const pan = ctx.createStereoPanner(); pan.pan.value = (rng() - 0.5) * 0.3; out.connect(pan).connect(dest);
    const breath = ctx.createGain(); breath.gain.value = 0.78;
    const flutter = ctx.createGain(); flutter.gain.value = 0.5; breath.connect(flutter);
    const rate = 23 + rng() * 5, lfo = ctx.createOscillator(), lg = ctx.createGain();
    lfo.type = 'sine'; lfo.frequency.setValueAtTime(rate, t); lfo.frequency.linearRampToValueAtTime(rate * (0.93 + rng() * 0.14), t + dur);
    lg.gain.value = 0.5; lfo.connect(lg).connect(flutter.gain); lfo.start(t); lfo.stop(t + dur + 0.05);
    const br = ctx.createOscillator(), bg = ctx.createGain(); br.frequency.value = 0.85 + rng() * 0.3; bg.gain.value = 0.18; br.connect(bg).connect(breath.gain); br.start(t); br.stop(t + dur + 0.05);
    flutter.connect(out);
    const n = ctx.createBufferSource(); n.buffer = noiseBuf(ctx, dur, rng);
    const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 170; nf.Q.value = 0.9;
    const ng = ctx.createGain(); ng.gain.value = 0.9; n.connect(nf).connect(ng).connect(breath); n.start(t); n.stop(t + dur);
    const s = ctx.createOscillator(); s.type = 'sawtooth'; s.frequency.value = 47 + rng() * 6;
    const sf = ctx.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 260; const sg = ctx.createGain(); sg.gain.value = 0.5;
    s.connect(sf).connect(sg).connect(breath); s.start(t); s.stop(t + dur + 0.05);
    for (const [m, l] of [[1, 0.28], [2, 0.1]]) { const o = ctx.createOscillator(); o.frequency.value = 50 * m; const og = ctx.createGain(); og.gain.value = l; o.connect(og).connect(out); o.start(t); o.stop(t + dur + 0.05); }
  },
  // the paw-point chime: two bell strikes a fifth apart (each a fundamental with an inharmonic overtone and a
  // high shimmer) and a tick of sparkle; pitch drifts a little each time, always inside the same major pentatonic
  chime(/** @type {BaseAudioContext} */ ctx, /** @type {AudioNode} */ dest, /** @type {number} */ t, /** @type {() => number} */ rng) {
    const root = [880, 988, 1047][Math.floor(rng() * 3)] * (1 + (rng() - 0.5) * 0.01), pan = ctx.createStereoPanner(); pan.pan.value = (rng() - 0.5) * 0.6; pan.connect(dest);
    [[root, 0], [root * 1.5, 0.09 + rng() * 0.02]].forEach(([f, d], k) => {
      osc(ctx, pan, 'sine', f, f, t + d, 0.7, 0.07 - k * 0.012, 0.003);
      osc(ctx, pan, 'sine', f * 2.76, f * 2.76, t + d, 0.28, 0.022, 0.002);
      osc(ctx, pan, 'sine', f * 5.4, f * 5.4, t + d, 0.12, 0.008, 0.002);
    });
    noiseHit(ctx, pan, rng, t + 0.02, 0.18, { type: 'highpass', f0: 6000, f1: 9000, g: 0.012, atk: 0.004 });
  },
  // discovery: a rising pentatonic harp run into a held bell on the top note, with a swelling pad chord and a
  // shimmer of air; the run starts on one of three keys
  discovery(/** @type {BaseAudioContext} */ ctx, /** @type {AudioNode} */ dest, /** @type {number} */ t, /** @type {() => number} */ rng) {
    const key = [261.63, 293.66, 349.23][Math.floor(rng() * 3)], run = [0, 2, 4, 7, 9, 12], n = 5 + Math.floor(rng() * 2), step = 0.075 + rng() * 0.015;
    for (let i = 0; i < n; i++) note(ctx, dest, key * 2 * semis(run[i + (6 - n)]), t + i * step, 0.9, 'harp', 0.9, -0.4 + i * 0.15);
    const top = key * 2 * semis(run[5]);
    note(ctx, dest, top, t + n * step, 1.3, 'celesta', 1, 0.1); note(ctx, dest, top * 1.5, t + n * step + 0.05, 1.0, 'celesta', 0.5, -0.2);
    pad(ctx, dest, [key, key * semis(4), key * semis(7), key * semis(11)], t, 1.5, 0.04, 2200);
    noiseHit(ctx, dest, rng, t + n * step * 0.6, 0.9, { type: 'highpass', f0: 5000, f1: 8000, g: 0.016, atk: 0.3 });
  },
  // the jump: a soft airy whoosh with a small rising "boing"
  jump(/** @type {BaseAudioContext} */ ctx, /** @type {AudioNode} */ dest, /** @type {number} */ t, /** @type {() => number} */ rng) {
    const pitch = 0.9 + rng() * 0.2;
    noiseHit(ctx, dest, rng, t, 0.24, { f0: 500 * pitch, f1: 1900 * pitch, q: 1.3, g: 0.06, atk: 0.08 });
    osc(ctx, dest, 'sine', 330 * pitch, 560 * pitch, t, 0.14, 0.03, 0.02);
  },
  // the landing, played when the paws touch down: a low thump, a soft paw pad of lowpassed noise, and
  // sometimes (not always) the tiny ring of a collar bell
  land(/** @type {BaseAudioContext} */ ctx, /** @type {AudioNode} */ dest, /** @type {number} */ t, /** @type {() => number} */ rng) {
    const pitch = 0.9 + rng() * 0.2, l = t;
    osc(ctx, dest, 'sine', 120 * pitch, 48, l, 0.2, 0.15, 0.004);
    osc(ctx, dest, 'triangle', 220, 90, l, 0.06, 0.04, 0.002);
    noiseHit(ctx, dest, rng, l, 0.12, { type: 'lowpass', f0: 900, f1: 260, g: 0.07, atk: 0.003 });
    noiseHit(ctx, dest, rng, l + 0.05, 0.1, { type: 'bandpass', f0: 2200, f1: 1500, q: 0.9, g: 0.01, atk: 0.003 });
    if (rng() < 0.6) { osc(ctx, dest, 'sine', 3300, 3300, l + 0.03, 0.35, 0.012, 0.002); osc(ctx, dest, 'sine', 4900, 4900, l + 0.03, 0.18, 0.006, 0.002); }
  },
  // the button tap: a woody pop and a soft glassy tick, the pitch picked from a pentatonic set so a run of taps is musical
  tap(/** @type {BaseAudioContext} */ ctx, /** @type {AudioNode} */ dest, /** @type {number} */ t, /** @type {() => number} */ rng) {
    const f = [784, 880, 988, 1175, 1319][Math.floor(rng() * 5)], pan = ctx.createStereoPanner(); pan.pan.value = (rng() - 0.5) * 0.3; pan.connect(dest);
    osc(ctx, pan, 'sine', f * 1.2, f * 0.62, t, 0.07, 0.11, 0.002);
    osc(ctx, pan, 'triangle', f * 2, f * 2, t, 0.05, 0.03, 0.001);
    osc(ctx, pan, 'sine', f * 3.01, f * 3.01, t + 0.004, 0.16, 0.014, 0.001);
    noiseHit(ctx, pan, rng, t, 0.02, { type: 'highpass', f0: 5000, f1: 7000, g: 0.02, atk: 0.001 });
  },
};

// level trims so each effect is about as loud as today's version of it
const FX_LEVEL = { meow: 1.4, purr: 1.7, chime: 1, discovery: 0.4, jump: 0.7, land: 0.7, tap: 1 };

/** Plays one effect from `when`. Different seeds sound a little different. */
/** `opts` shapes a voice: { pitch, rate, gain, kind } for the meow, { dur } for the purr. */
export function playFx(/** @type {BaseAudioContext} */ ctx, /** @type {AudioNode} */ dest, /** @type {number} */ when, /** @type {string} */ name, seed = 1, opts = {}) {
  const fx = FX[/** @type {keyof typeof FX} */ (name)];
  if (!fx) throw new Error(`music2: unknown effect ${name}`);
  const g = ctx.createGain();
  g.gain.value = FX_LEVEL[/** @type {keyof typeof FX_LEVEL} */ (name)];
  g.connect(dest);
  fx(ctx, g, when, mulberry32((seed * 2654435761) >>> 0), opts);
}
