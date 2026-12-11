// =============================================================================
// THE MARKET'S SOUNDS (Market step 3, V9). Part of the Market chunk: made per
// walk by the square's life (marketlife.js) when the walk hands it the game's
// audio; update(dt, catPos, t) every frame, bell() when she lands in the
// bicycle's basket (Task 6), dispose() at the walk's end.
//
// SYNTHESISED HERE, as the Rooftops' birds are (roofssound.js, whose pigeon
// coo and loudness this borrows). Every sound is a few short tones or noise
// bursts made on the game's own AudioContext (audio.getContext()), each
// through its own gain envelope into the game's master (audio.getMaster()),
// so the volume setting is the master's. No samples, nothing downloaded. No
// node is made, and the context is never asked for, until the first sound
// she would hear is due. The fountain's water and the town's hum are not
// here: they are audio.js's 'market' ambience.
//
// MUTED. While audio.isMuted?.() is anything but false, nothing plays and the
// context is never asked for: an audio without isMuted (a stub, a test's) is
// silent. Muted mid-walk, the next frame stops whatever is still sounding
// (eased to silence over HUSH s, so it does not click). The clocks run on
// while muted, so unmuting brings no burst of everything missed. A context
// that is suspended (iOS before her first tap) or closed plays nothing; one
// that throws silences the rest of the walk.
//
// THE SOUNDS, each one's gain x loudness(d, ear), d her distance from it:
//   * THE TUNE (MUSIC): the street musician's fiddle, 16 soft triangle notes
//     (none longer than 0.35 s), then a rest of MUSIC.rest s, then again,
//     heard within MUSIC.ear. Each note is scheduled a moment ahead of its
//     time (LOOKAHEAD), at her distance then, so walking off fades it.
//   * THE PIGEONS: each coos (roofssound.js CALLS.pigeon) every 6 to 12 s,
//     within EAR.pigeon, unless it is flying or fleeing.
//   * THE CHATTER (CHATTER): by each of the four treat stalls, a murmur of two
//     or three short bursts of softly filtered noise every 1.4 to 3.6 s, heard
//     within CHATTER.ear: a busy, calm market, never words.
//   * THE BELL (BELL): bell(level) rings the bicycle's bell twice, at once:
//     at its full gain when she lands in its basket (level 1), at
//     loudness(d, BELL.ear) when her partner does, d her distance from it
//     (marketlife.js); level 0 rings nothing.
//
// THE SCHEDULE. Each caller keeps its clock in walk seconds (the sum of the dt
// it is given): the tune's first play starts MUSIC.rest x hash01(0, 0, salt)
// in; a pigeon's or a stall's next sound is due its gap after its last, the
// gap from hash01(caller, its count, MARKET_SOUND_SALT), as is the shape of
// each murmur. The chatter's noise is one short buffer painted once from
// hash01. A sound due while she is out of earshot (or muted) is skipped and
// counted, so the schedule is the same whatever she does. No randomness, no
// clock: the same walk makes the same sounds.
// =============================================================================
import { hash01 } from './warehouselook.js';
import { CALLS, EAR, loudness } from './roofssound.js';

/** @typedef {{ x: number, y?: number, z: number }} Pt */
/** @typedef {Pt & { group?: { position: Pt }, pos?: Pt, flying?: boolean, fleeing?: boolean }} Pigeon */
/** @typedef {{ bees: Pt, gulls: Pt, bells: Pt, accordion?: Pt, till?: Pt }} ZoneSpots */
/** @typedef {{ getContext: () => AudioContext | null | undefined, getMaster: () => GainNode | null | undefined, isMuted?: () => boolean }} MarketAudio */
/** @typedef {{ osc: AudioScheduledSourceNode, g: GainNode, end: number }} Sounding */
/** @typedef {(typeof CALLS)[keyof typeof CALLS]} Call */

export const MARKET_SOUND_SALT = 131;

const note = /** @param {number} f @param {number} at @param {number} dur */ (f, at, dur) => Object.freeze({ f, at, dur });
const G4 = 392, A4 = 440, B4 = 493.88, D5 = 587.33, E5 = 659.25, FS5 = 739.99, G5 = 783.99;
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
const TUNE_LEN = /** @type {{ at: number, dur: number }} */ (MUSIC.notes.at(-1)).at + /** @type {{ at: number, dur: number }} */ (MUSIC.notes.at(-1)).dur;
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
const MAX_SOUNDING = 16; // a transient sound may start only while fewer than this are sounding
const BIRD_N = 40;
const LOOKAHEAD = 0.1; // s: a note is made this far ahead of its time
const LATE = 0.2; // s: a note this late (a long frame) is skipped, not played
const NOISE_S = 0.6; // s of noise in the chatter's one buffer
const QUIET = 0.0003; // a sound quieter than this (before the master) is not made
const FLOOR = 0.0001; // the envelope's silence (an exponential ramp needs > 0)
const HUSH = 0.02; // s a sound still sounding takes to fall silent when hushed
// the callers' numbers in the schedule's hash
const MUSIC_N = 0;
const STALL_N = 10;
const PIGEON_N = 20;

const posOf = /** @param {Pigeon} p */ (p) => p?.group?.position ?? p?.pos ?? p;
const dist = /** @param {Pt} a @param {Pt} b */ (a, b) => Math.hypot(a.x - b.x, (a.y ?? 0) - (b.y ?? 0), a.z - b.z);

// createMarketSound(audio, { pigeons, musician, stalls }) -> { update(dt, catPos, t), bell(), dispose() }.
// `audio` the game's (src/audio.js: getContext, getMaster, isMuted);
// `pigeons` a list read every frame: each a point { x, y?, z }, or a bird
// with `pos` or `group.position`, skipped while `flying` or `fleeing`;
// `musician` their pitch ({ x, z }) or null; `stalls` the four treat stalls'
// middles ({ x, z }). `t` (the walk's seconds) is not read: the clocks run on dt.
/** @param {MarketAudio} audio @param {{ pigeons?: Pigeon[] | null, musician?: Pt | null, stalls?: Pt[], chimes?: Pt[], zones?: ZoneSpots | null }} [opts] */
export function createMarketSound(audio, { pigeons = [], musician = null, stalls = [], chimes = [], zones = null } = {}) {
  let walk = 0;
  let ac = /** @type {AudioContext | null} */ (null);
  let master = /** @type {GainNode | null} */ (null);
  let noise = /** @type {AudioBuffer | null} */ (null);
  let broken = false;
  let gone = false;
  const sounding = /** @type {Sounding[]} */ ([]); // { osc, g, end } in the context's time (osc: an oscillator or a buffer source)

  // the tune
  let tuneAt = MUSIC.rest * hash01(MUSIC_N, 0, MARKET_SOUND_SALT);
  let noteI = 0;
  // the stalls' and the pigeons' clocks
  const stallCount = stalls.map(() => 0);
  const gapOf = /** @param {number} n @param {number} k @param {readonly number[]} every */ (n, k, every) => every[0] + (every[1] - every[0]) * hash01(n, k, MARKET_SOUND_SALT);
  const stallDue = stalls.map((_, j) => gapOf(STALL_N + j, 0, CHATTER.every));
  let part = 0.35;
  let crowd = 0;
  let birdCount = 0;
  let birdDue = gapOf(BIRD_N, 0, DAYPART.every);
  const chimeNext = chimes.map(() => 0);
  const chimeIn = chimes.map(() => false);
  const pigeonCount = /** @type {number[]} */ ([]);
  const pigeonDue = /** @type {number[]} */ ([]);

  const muted = () => audio?.isMuted?.() !== false;

  function hush() {
    if (!ac || sounding.length === 0) return;
    const now = ac.currentTime;
    for (const s of sounding) {
      try {
        const p = s.g.gain;
        if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(now);
        else p.cancelScheduledValues(now);
        p.setTargetAtTime(FLOOR, now, HUSH / 4);
        s.osc.stop(now + HUSH);
      } catch {
        // already stopped
      }
    }
    sounding.length = 0;
  }

  // The game's context and master, asked for once; null while there is none
  // to play on. A throw (no Web Audio at all) silences the rest of the walk.
  function bus() {
    if (broken) return null;
    if (!ac) {
      try {
        ac = audio.getContext() ?? null;
        master = ac ? audio.getMaster() ?? null : null;
      } catch {
        broken = true;
        ac = null;
        return null;
      }
    }
    if (!ac || !master) return null;
    if (ac.state === 'suspended' || ac.state === 'closed') return null;
    return ac;
  }

  const prune = /** @param {number} now */ (now) => {
    for (let i = sounding.length - 1; i >= 0; i--) if (sounding[i].end <= now) sounding.splice(i, 1);
  };
  // an ended node lets go of what it was joined to
  const letGo = /** @param {...{ disconnect: () => void }} nodes */ (...nodes) => () => {
    for (const n of nodes) {
      try {
        n.disconnect();
      } catch {
        // already let go
      }
    }
  };

  // one tone: `type` at f -> to Hz from t0 for dur s, rising over attack to amp
  /** @param {AudioContext} c @param {OscillatorType} type @param {number} f @param {number} to @param {number} t0 @param {number} dur @param {number} attack @param {number} amp */
  function tone(c, type, f, to, t0, dur, attack, amp) {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f, t0);
    osc.frequency.linearRampToValueAtTime(to, t0 + dur);
    g.gain.value = FLOOR;
    g.gain.setValueAtTime(FLOOR, t0);
    g.gain.linearRampToValueAtTime(Math.max(amp, FLOOR * 2), t0 + attack);
    g.gain.exponentialRampToValueAtTime(FLOOR, t0 + dur);
    osc.connect(g).connect(/** @type {GainNode} */ (master));
    osc.onended = letGo(osc, g);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
    sounding.push({ osc, g, end: t0 + dur + 0.05 });
  }

  // `fn(c, now)` with the context, if there is one to play on
  /** @param {(c: AudioContext, now: number) => void} fn */
  function withBus(fn) {
    const c = bus();
    if (!c) return;
    try {
      const now = c.currentTime;
      prune(now);
      fn(c, now);
    } catch {
      broken = true;
    }
  }

  /** @param {AudioContext} c */
  function noiseBuffer(c) {
    if (noise) return noise;
    const n = Math.max(1, Math.round(NOISE_S * (c.sampleRate || 44100)));
    noise = c.createBuffer(1, n, c.sampleRate || 44100);
    const d = /** @type {AudioBuffer} */ (noise).getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (hash01(i, 0.5, MARKET_SOUND_SALT) * 2 - 1) * 0.9;
    return noise;
  }

  // stall j's k-th murmur: two or three bursts, at loudness l
  /** @param {number} j @param {number} k @param {number} l */
  function murmur(j, k, l) {
    const n = STALL_N + j;
    const h = /** @param {number} s */ (s) => hash01(n, k * 16 + s, MARKET_SOUND_SALT);
    withBus((c, now) => {
      const buf = noiseBuffer(c);
      const bursts = 2 + (h(1) < 0.5 ? 0 : 1);
      for (let b = 0; b < bursts; b++) {
        const t0 = now + 0.02 + h(2 + b) * 0.5;
        const len = CHATTER.len[0] + (CHATTER.len[1] - CHATTER.len[0]) * h(5 + b);
        const amp = CHATTER.gain * l * (0.6 + 0.4 * h(8 + b));
        if (amp < QUIET) continue;
        const src = c.createBufferSource();
        src.buffer = buf;
        src.playbackRate.setValueAtTime(0.85 + 0.3 * h(11 + b), t0);
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(CHATTER.band[0] + (CHATTER.band[1] - CHATTER.band[0]) * h(14 + b), t0);
        bp.Q.value = CHATTER.q;
        const g = c.createGain();
        g.gain.value = FLOOR;
        g.gain.setValueAtTime(FLOOR, t0);
        g.gain.linearRampToValueAtTime(amp, t0 + 0.06);
        g.gain.exponentialRampToValueAtTime(FLOOR, t0 + len);
        src.connect(bp).connect(g).connect(/** @type {GainNode} */ (master));
        src.onended = letGo(src, bp, g);
        const offset = h(15 - b) * Math.max(0, NOISE_S - len - 0.05);
        src.start(t0, offset, len + 0.05);
        src.stop(t0 + len + 0.05);
        sounding.push({ osc: src, g, end: t0 + len + 0.05 });
      }
    });
  }

  /** @param {number} l */
  function coo(l) {
    const amp = CALLS.pigeon.gain * l;
    if (amp < QUIET) return;
    withBus((c, now) => {
      for (const n of CALLS.pigeon.notes) tone(c, n.type, n.f, n.to, now + n.at, n.dur, n.attack, amp * n.gain);
    });
  }

  /** @param {Call} call @param {number} l */
  function chirp(call, l) {
    const amp = call.gain * l;
    if (amp < QUIET) return;
    withBus((c, now) => {
      for (const n of call.notes) tone(c, n.type, n.f, n.to, now + n.at, n.dur, n.attack, amp * n.gain);
    });
  }

  /** @param {boolean} quiet @param {Pt | null} catPos */
  function stepTune(quiet, catPos) {
    const notes = MUSIC.notes;
    // a long frame (or a walk picked up a long way in): no backlog of plays
    if (tuneAt + TUNE_LEN < walk - LATE) {
      const plays = Math.ceil((walk - LATE - tuneAt - TUNE_LEN) / (TUNE_LEN + MUSIC.rest));
      tuneAt += Math.max(1, plays) * (TUNE_LEN + MUSIC.rest);
      noteI = 0;
    }
    for (;;) {
      const n = notes[noteI];
      const when = tuneAt + n.at;
      if (when > walk + LOOKAHEAD) break;
      if (!quiet && musician && when >= walk - LATE) {
        const amp = MUSIC.gain * loudness(dist(/** @type {Pt} */ (catPos), musician), MUSIC.ear);
        if (amp >= QUIET) withBus((c, now) => tone(c, MUSIC.type, n.f, n.f, now + Math.max(0, when - walk), n.dur, MUSIC.attack, amp));
      }
      noteI++;
      if (noteI === notes.length) {
        noteI = 0;
        tuneAt += TUNE_LEN + MUSIC.rest;
      }
    }
  }

  // The beds: two always-on voices (the water's hush, the bees' hum) whose gains ease toward her nearness, and two that
  // call now and then (a gull's cry, a bakery bell) at that loudness. All off while muted.
  let nightW = 0;
  const nightAt = { cricket: 0, box: 12, murmur: 0 };
  const bed = { air: /** @type {{ src: AudioBufferSourceNode, f: BiquadFilterNode, g: GainNode } | null} */ (null), made: false, extra: /** @type {{ burble: { kind: string, src: AudioBufferSourceNode | null, osc: OscillatorNode[], g: GainNode }, banter: { kind: string, src: AudioBufferSourceNode | null, osc: OscillatorNode[], g: GainNode }, accordion: { kind: string, src: AudioBufferSourceNode | null, osc: OscillatorNode[], g: GainNode } } | null} */ (null), tillDue: 6, tillN: 0, chord: -1, water: /** @type {{ src: AudioBufferSourceNode, g: GainNode } | null} */ (null), bees: /** @type {{ o: OscillatorNode, lfo: OscillatorNode, g: GainNode } | null} */ (null), wGain: 0, bGain: 0, gullDue: 0, bellDue: 0, gullN: 0, bellN: 0, greeted: false };
  /** @param {AudioContext} c */
  function makeBeds(c) {
    bed.made = true;
    try {
      const src = c.createBufferSource();
      src.buffer = noiseBuffer(c);
      src.loop = true;
      const lp = c.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.value = 1900;
      lp.Q.value = 0.45;
      const g = c.createGain();
      g.gain.value = 0;
      src.connect(lp).connect(g).connect(/** @type {GainNode} */ (master));
      src.start();
      bed.water = { src, g };
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = 190;
      const lfo = c.createOscillator();
      lfo.frequency.value = 23;
      const lg = c.createGain();
      lg.gain.value = 9;
      lfo.connect(lg).connect(o.frequency);
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 380;
      bp.Q.value = 3;
      const g2 = c.createGain();
      g2.gain.value = 0;
      o.connect(bp).connect(g2).connect(/** @type {GainNode} */ (master));
      o.start();
      lfo.start();
      bed.bees = { o, lfo, g: g2 };
      // beauty pass 13: the fountain's bubbling (noise through a narrow band that sweeps, chopped quickly), the fish stall's banter (a murmur
      // through a vowel-like band, chopped at a syllable's pace) and an accordion (three triangles in a chord that changes slowly, a little tremolo)
      const mk = /** @param {string} kind @param {number} band @param {number} q @param {[string, number, number][]} lfos */ (kind, band, q, lfos) => {
        const src = c.createBufferSource(); src.buffer = noiseBuffer(c); src.loop = true;
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = band; bp.Q.value = q;
        const am = c.createGain(); am.gain.value = 0.5;
        const g = c.createGain(); g.gain.value = 0;
        src.connect(bp).connect(am).connect(g).connect(/** @type {GainNode} */ (master));
        const osc = /** @type {OscillatorNode[]} */ ([]);
        for (const [to, f, depth] of lfos) { const l = c.createOscillator(); l.frequency.value = f; const lg = c.createGain(); lg.gain.value = depth; l.connect(lg).connect(to === 'f' ? bp.frequency : am.gain); l.start(); osc.push(l); }
        src.start();
        return { kind, src, osc, g };
      };
      const acc = c.createGain(); acc.gain.value = 0;
      const alp = c.createBiquadFilter(); alp.type = 'lowpass'; alp.frequency.value = 1500; alp.Q.value = 0.4;
      const am = c.createGain(); am.gain.value = 0.85; const trem = c.createOscillator(); trem.frequency.value = 5.2; const tg = c.createGain(); tg.gain.value = 0.15; trem.connect(tg).connect(am.gain);
      const voices = ZONES.accordion.chords[0].map((f, i) => { const o = c.createOscillator(); o.type = i === 1 ? 'sawtooth' : 'triangle'; o.frequency.value = f; o.connect(alp); o.start(); return o; });
      alp.connect(am).connect(acc).connect(/** @type {GainNode} */ (master));
      trem.start();
      bed.extra = { burble: mk('burble', 1100, 5, [['f', 3.1, 380], ['a', 6.3, 0.5]]), banter: mk('banter', 520, 1.4, [['f', 0.37, 140], ['a', 3.9, 0.5]]), accordion: { kind: 'accordion', src: null, osc: [...voices, trem], g: acc } };
    } catch {
      bed.water = bed.bees = bed.extra = null; // no beds on a context that cannot make them; the rest plays on
    }
  }
  const ease = /** @param {{ gain: AudioParam }} node @param {number} to @param {number} now */ (node, to, now) => {
    try {
      node.gain.setTargetAtTime(to, now, ZONES.ease);
    } catch {
      // an odd node: leave it
    }
  };

  return {
    update(/** @type {number} */ dt, /** @type {Pt | null} */ catPos) {
      if (gone) return;
      walk += Number.isFinite(dt) && dt > 0 ? dt : 0;
      const quiet = muted() || !catPos;
      if (quiet) hush();
      stepTune(quiet, catPos);
      // the stalls' chatter
      for (let j = 0; j < stalls.length; j++) {
        if (walk < stallDue[j]) continue;
        if (!quiet) {
          const l = loudness(dist(catPos, stalls[j]), CHATTER.ear);
          if (l > 0) murmur(j, stallCount[j], l * (1 + DAYPART.murmur * Math.max(0, part - 0.5) * 2) * (1 + CROWD.gain * crowd));
        }
        stallCount[j]++;
        stallDue[j] += gapOf(STALL_N + j, stallCount[j], CHATTER.every) / (1 + DAYPART.quick * Math.max(0, part - 0.5) * 2) / (1 + CROWD.quick * Math.max(0, crowd));
        if (stallDue[j] <= walk) stallDue[j] = walk + gapOf(STALL_N + j, stallCount[j], CHATTER.every);
      }
      // the morning's sparrows, and the lanterns' chime as she passes a stall
      if (walk >= birdDue) {
        if (!quiet && part < DAYPART.until) {
          const at = chimes.length ? chimes[birdCount % chimes.length] : null;
          const l = at ? loudness(dist(catPos, at), DAYPART.ear) * (1 - part / DAYPART.until) : 0;
          if (l > 0) chirp(CALLS.sparrow, l);
        }
        birdCount++;
        birdDue = walk + gapOf(BIRD_N, birdCount, DAYPART.every) * (1 + 2 * part);
      }
      for (let j = 0; j < chimes.length; j++) {
        const close = !quiet && dist(catPos, chimes[j]) < CHIME.near;
        if (close && !chimeIn[j] && walk >= chimeNext[j]) {
          chimeNext[j] = walk + CHIME.gap;
          withBus((c, now) => {
            for (let n = 0; n < CHIME.f.length; n++) tone(c, 'sine', CHIME.f[n], CHIME.f[n], now + n * 0.09, CHIME.ring, 0.004, CHIME.gain);
          });
        }
        chimeIn[j] = close;
      }
      // the pigeons' coos
      const list = pigeons ?? [];
      for (let i = 0; i < list.length; i++) {
        if (pigeonDue[i] === undefined) {
          pigeonCount[i] = 0;
          pigeonDue[i] = walk + gapOf(PIGEON_N + i, 0, CALLS.pigeon.every);
        }
        if (walk < pigeonDue[i]) continue;
        const p = list[i];
        if (!quiet && !p?.flying && !p?.fleeing) {
          const at = posOf(p);
          if (at) coo(loudness(dist(catPos, at), EAR.pigeon));
        }
        pigeonCount[i]++;
        pigeonDue[i] += gapOf(PIGEON_N + i, pigeonCount[i], CALLS.pigeon.every);
        if (pigeonDue[i] <= walk) pigeonDue[i] = walk + gapOf(PIGEON_N + i, pigeonCount[i], CALLS.pigeon.every);
      }
    },
    // The bicycle's bell, twice, at once: `level` 1 (she is in its basket) or
    // her partner's loudness at her distance (0 rings nothing)
    bell(level = 1) {
      const l = Math.min(1, Math.max(0, Number.isFinite(level) ? level : 0));
      if (gone || l <= 0 || muted()) return;
      withBus((c, now) => {
        for (let s = 0; s < 2; s++) {
          const t0 = now + s * BELL.gap;
          tone(c, 'sine', BELL.f, BELL.f, t0, BELL.ring, 0.004, BELL.gain * l);
          tone(c, 'sine', BELL.f * BELL.over, BELL.f * BELL.over, t0, BELL.ring * 0.7, 0.004, BELL.gain * BELL.overGain * l);
        }
      });
    },
    // beauty pass 4: the fountain's surprise burst (marketseason.js): the first bars of the musician's tune hummed softly
    // on sines, then three bright chimes; `level` 0..1 by her distance
    sparkle(level = 1) {
      const l = Math.min(1, Math.max(0, Number.isFinite(level) ? level : 0));
      if (gone || l <= 0 || muted()) return;
      withBus((c, now) => {
        for (const n of MUSIC.notes.slice(0, 6)) tone(c, 'sine', n.f / 2, n.f / 2, now + n.at * 0.9, n.dur * 1.2, 0.05, MUSIC.gain * 0.6 * l);
        [2093, 2637, 3136].forEach((f, i) => tone(c, 'sine', f, f, now + 0.1 + i * 0.16, 0.7, 0.006, 0.012 * l));
      });
    },
    // beauty pass 6 (marketweather.js): the weather's sounds, all soft and optional. thunder far off; the rain's hiss and the wind's
    // rush as one eased bed; the dawn's chirps; the festival's little street tune (the musician's notes, a fifth up, brighter)
    thunder(level = 1) {
      if (gone || muted() || !(level > 0)) return;
      withBus((c, now) => {
        const src = c.createBufferSource();
        src.buffer = noiseBuffer(c);
        src.loop = true;
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(220, now);
        lp.frequency.exponentialRampToValueAtTime(60, now + 2.6);
        const g = c.createGain();
        g.gain.value = FLOOR;
        g.gain.setValueAtTime(FLOOR, now);
        g.gain.linearRampToValueAtTime(0.05 * level, now + 0.5);
        g.gain.exponentialRampToValueAtTime(FLOOR, now + 2.8);
        src.connect(lp).connect(g).connect(/** @type {GainNode} */ (master));
        src.onended = letGo(src, lp, g);
        src.start(now);
        src.stop(now + 2.9);
        sounding.push({ osc: src, g, end: now + 2.9 });
      });
    },
    air(rain = 0, wind = 0) {
      if (gone) return;
      const c = bus();
      if (!c) return;
      try {
        if (!bed.air && (rain > 0.02 || wind > 0.02)) {
          const src = c.createBufferSource();
          src.buffer = noiseBuffer(c);
          src.loop = true;
          const f = c.createBiquadFilter();
          f.type = 'bandpass';
          f.Q.value = 0.5;
          const g = c.createGain();
          g.gain.value = 0;
          src.connect(f).connect(g).connect(/** @type {GainNode} */ (master));
          src.start();
          bed.air = { src, f, g };
        }
        if (!bed.air) return;
        const now = c.currentTime;
        const q = muted() ? 0 : 1;
        bed.air.f.frequency.setTargetAtTime(rain > wind ? 3800 : 650, now, 0.4);
        ease(bed.air.g, q * (0.011 * rain + 0.016 * wind), now);
      } catch {
        bed.air = null;
      }
    },
    dawn(level = 1) {
      if (gone || muted() || !(level > 0)) return;
      chirp(CALLS.sparrow, Math.min(1, level));
    },
    festive(level = 1) {
      if (gone || muted() || !(level > 0)) return;
      withBus((c, now) => {
        MUSIC.notes.slice(0, 10).forEach((n) => tone(c, 'triangle', n.f * 1.5, n.f * 1.5, now + n.at * 0.8, n.dur, 0.02, MUSIC.gain * 0.7 * level));
      });
    },
    // beauty pass 7: the golden moment at a vista: three soft rising bells that invite a photo
    vista() {
      if (gone || muted()) return;
      withBus((c, now) => {
        [1568, 1976, 2349].forEach((f, i) => tone(c, 'sine', f, f, now + i * 0.14, 1.2, 0.006, 0.012));
      });
    },
    // beauty pass 8: the night's owl, one soft two-note hoot
    hoot() {
      if (gone || muted()) return;
      withBus((c, now) => {
        tone(c, 'sine', 420, 380, now, 0.45, 0.05, 0.02);
        tone(c, 'sine', 400, 330, now + 0.6, 0.7, 0.05, 0.02);
      });
    },
    // beauty pass 8: the night's sound (marketlife.js through the weather, every frame): w 0..1; crickets, a music-box phrase far off,
    // a low murmur of the late market and the fountain louder (zones() reads nightW)
    night(/** @type {number} */ w, /** @type {number} */ t) {
      if (gone || muted() || !(w > 0.05)) { nightW = 0; return; }
      nightW = w;
      if (t >= nightAt.cricket) {
        nightAt.cricket = t + 1.1 + 0.5 * ((Math.floor(t) * 7) % 5) / 5;
        withBus((c, now) => [0, 0.09, 0.18].forEach((d) => tone(c, 'sine', 4300, 4300, now + d, 0.05, 0.004, 0.0035 * w)));
      }
      if (t >= nightAt.box) {
        nightAt.box = t + 38;
        withBus((c, now) => [784, 988, 880, 1175, 988, 784].forEach((f, i) => tone(c, 'sine', f, f, now + i * 0.55, 1.4, 0.006, 0.01 * w)));
      }
      if (t >= nightAt.murmur) {
        nightAt.murmur = t + 4.5;
        withBus((c, now) => { tone(c, 'sine', 140, 128, now, 3.2, 0.9, 0.006 * w); tone(c, 'sine', 196, 180, now + 0.4, 3.0, 0.9, 0.004 * w); });
      }
    },
    // beauty pass 10: the crowd, every frame (marketrhythm.js): -0.6 lunch lull .. 1 afternoon rush
    crowd(/** @type {number} */ k) {
      if (Number.isFinite(k)) crowd = Math.min(1, Math.max(-0.6, k));
    },
    // beauty pass 10: the fiddler plays a few bars for her (she sat still within earshot); d her distance
    fiddle(d = 0) {
      if (gone || muted()) return;
      const l = loudness(d, FIDDLE.ear);
      if (!(l > 0)) return;
      withBus((c, now) => FIDDLE.notes.forEach(([f, at, len]) => tone(c, MUSIC.type, f, f, now + at, len, MUSIC.attack, FIDDLE.gain * l)));
    },
    // beauty pass 11: the music box plays a few bells for her (she sat still beside it at dusk); d her distance
    musicBox(d = 0) {
      if (gone || muted()) return;
      const l = loudness(d, MUSICBOX.ear);
      if (!(l > 0)) return;
      withBus((c, now) => MUSICBOX.notes.forEach(([f, at, len]) => tone(c, 'sine', f, f, now + at, len, 0.01, MUSICBOX.gain * l)));
    },
    // beauty pass 12 (marketvoice.js): her voice and moves, each a soft little sound by her distance d: 'coo' (the pigeons answer a meow),
    // 'fiddle' (the fiddler's two answering notes), 'knock' (a landing on a crate), 'bike' (the delivery bicycle's bell, two dings), 'tink' (the parked bicycle's bell trembling as she passes)
    voice(/** @type {string} */ kind, d = 0) {
      if (gone || muted()) return;
      const spec = VOICE[/** @type {keyof typeof VOICE} */ (kind)];
      if (!spec) return;
      const l = loudness(d, spec.ear);
      if (!(l > 0)) return;
      if (kind === 'toll' && sounding.length >= MAX_SOUNDING) return;
      withBus((c, now) => spec.notes.forEach(([f, to, at, len, k = 1]) => tone(c, spec.type, f, to, now + at, len, spec.attack, spec.gain * l * k)));
    },
    // the part of the day: 0 morning .. 1 evening (marketlife.js)
    setPart(/** @type {number} */ p) {
      if (Number.isFinite(p)) part = Math.min(1, Math.max(0, p));
    },
    // beauty pass 5: the zone beds' gains for her spot this frame (marketlife.js, every frame)
    zones(/** @type {number} */ dt, /** @type {Pt | null} */ catPos) {
      if (gone || !zones) return;
      const quiet = muted() || !catPos;
      const c = bus();
      if (!c) return;
      try {
        if (!bed.made) makeBeds(c);
        const now = c.currentTime;
        const fd = Math.hypot(/** @type {Pt} */ (catPos).x - ZONES.water.at.x, /** @type {Pt} */ (catPos).z - ZONES.water.at.z);
        const gains = {
          water: quiet ? 0 : (1 + 0.6 * nightW) * ZONES.water.gain * loudness(fd, ZONES.water.ear),
          bees: quiet ? 0 : ZONES.bees.gain * loudness(dist(catPos, zones.bees), ZONES.bees.ear),
          burble: quiet ? 0 : ZONES.burble.gain * loudness(fd, ZONES.burble.ear),
          banter: quiet || !zones.gulls ? 0 : ZONES.banter.gain * (1 + 0.8 * crowd) * loudness(dist(catPos, zones.gulls), ZONES.banter.ear) * (1 - nightW),
          accordion: quiet || !zones.accordion ? 0 : ZONES.accordion.gain * loudness(dist(catPos, zones.accordion), ZONES.accordion.ear) * (1 - nightW),
        };
        capBeds(gains);
        if (bed.water) ease(bed.water.g, gains.water, now);
        if (bed.bees) ease(bed.bees.g, gains.bees, now);
        if (bed.extra) {
          ease(bed.extra.burble.g, gains.burble, now); ease(bed.extra.banter.g, gains.banter, now); ease(bed.extra.accordion.g, gains.accordion, now);
          const chord = Math.floor(walk / ZONES.accordion.every) % ZONES.accordion.chords.length;
          if (chord !== bed.chord) { bed.chord = chord; bed.extra.accordion.osc.slice(0, 3).forEach((o, i) => { try { o.frequency.setTargetAtTime(ZONES.accordion.chords[chord][i], now, 0.5); } catch { /* an odd node */ } }); }
        }
        if (quiet) return;
        if (zones.till && walk >= bed.tillDue) { // a till's coins now and then, near the milk stall
          const l = loudness(dist(catPos, zones.till), ZONES.till.ear);
          if (l > 0) withBus((cc, n0) => [[3400, 0], [4500, 0.07], [3400, 0.19]].forEach(([f, at]) => tone(cc, 'sine', f, f * 0.97, n0 + at, 0.16, 0.002, ZONES.till.gain * l)));
          bed.tillN++;
          bed.tillDue = walk + gapOf(80 + bed.tillN % 7, bed.tillN, ZONES.till.every);
        }
        if (walk >= bed.gullDue) {
          const l = loudness(dist(catPos, zones.gulls), ZONES.gulls.ear);
          if (l > 0) chirp(CALLS.gull, l * ZONES.gulls.gain / CALLS.gull.gain);
          bed.gullN++;
          bed.gullDue = walk + gapOf(60 + bed.gullN % 7, bed.gullN, ZONES.gulls.every);
        }
        if (walk >= bed.bellDue) {
          const l = loudness(dist(catPos, zones.bells), ZONES.bells.ear);
          if (l > 0) {
            withBus((cc, n0) => {
              tone(cc, 'sine', 1318, 1318, n0, 1.1, 0.004, ZONES.bells.gain * l);
              tone(cc, 'sine', 1760, 1760, n0 + 0.5, 1.0, 0.004, ZONES.bells.gain * l * 0.7);
            });
          }
          bed.bellN++;
          bed.bellDue = walk + gapOf(70 + bed.bellN % 7, bed.bellN, ZONES.bells.every);
        }
      } catch {
        bed.water = bed.bees = bed.extra = null;
      }
    },
    // the arrival: a soft flutter of wings (bright quick sines) as the pigeons go up
    arrive() {
      if (gone || muted()) return;
      withBus((c, now) => {
        for (let i = 0; i < 6; i++) tone(c, 'triangle', 300 + i * 40, 520 + i * 30, now + i * 0.06, 0.16, 0.01, 0.006);
      });
    },
    // the first stall she comes up to says hello with three rising notes; true once it has played
    greetNear(/** @type {Pt | null} */ catPos) {
      if (gone || muted() || !catPos || !zones) return false;
      const hit = chimes.some((q) => dist(catPos, q) < ZONES.greet.near);
      if (!hit) return false;
      withBus((c, now) => {
        ZONES.greet.f.forEach((f, i) => tone(c, 'sine', f, f, now + i * 0.11, 0.7, 0.006, ZONES.greet.gain));
      });
      return true;
    },
    dispose() {
      hush();
      gone = true;
      for (const v of /** @type {({ src?: AudioBufferSourceNode | null, o?: OscillatorNode, lfo?: OscillatorNode, osc?: OscillatorNode[], g: GainNode } | null)[]} */ ([bed.water, bed.bees, bed.air, ...(bed.extra ? Object.values(bed.extra) : [])])) {
        if (!v) continue;
        for (const n of [v.src, v.o, v.lfo, ...(v.osc ?? [])]) { try { n?.stop(); n?.disconnect(); } catch { /* done */ } }
        try { v.g.disconnect(); } catch { /* done */ }
      }
    },
    // How many sounds are sounding (or queued) now.
    get playing() {
      return sounding.length;
    },
  };
}
