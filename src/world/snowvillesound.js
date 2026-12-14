// =============================================================================
// SNOWVILLE: THE SOUND BED (beauty pass 2). Three soft sounds on top of the soft bells and the crunch of snowvillecritters.js, all made from oscillators and filtered noise (no assets): the WIND swelling with
// each gust the flakes feel (gustAt in snowvillelight.js, so the ear and the eye agree), a cluster of SLEIGH BELLS jingling now and then, and a distant CAROL-like chime phrase (a few pentatonic notes, very quiet).
// Silent when muted: no audio context is asked for (the caller's audio.isMuted()). Every schedule runs on the walk's own time and hashed gaps (no random number, no clock); nothing is made per frame.
// =============================================================================

/** @typedef {import('../types/snowvillesound.js').SoundAudio} SoundAudio */
const hash01 = (/** @type {number} */ n, /** @type {number} */ s) => { let h = (Math.imul(n | 0, 0x9e3779b1) ^ Math.imul((s | 0) + 0x7f4a7c15, 0x85ebca6b)) | 0; h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; };

export const WIND = Object.freeze({ trigger: 0.25, gap: 6 }); // a gust above this starts a swell of wind; at least this many seconds apart
export const SLEIGH_GAP = Object.freeze({ first: 31, min: 48, span: 40 });
export const CAROL_GAP = Object.freeze({ first: 53, min: 70, span: 50 });
// a few little phrases in a pentatonic (so any of them sits well on the soft bells): note indices into CAROL_SCALE and their gaps in seconds
export const CAROL_SCALE = Object.freeze([392, 440, 523.3, 587.3, 659.3, 784]);
export const CAROL_PHRASES = Object.freeze([[2, 3, 4, 3, 2, 1], [4, 3, 2, 3, 4, 4, 4], [0, 2, 3, 4, 3, 2], [5, 4, 3, 2, 3]].map((p) => Object.freeze(p)));

// Pass 10: at most VOICE_CAP chime voices (sleigh cluster, carol phrase, village bell) sound at once; a newcomer waits its turn (is dropped), the ones ringing are never cut.
export const VOICE_CAP = 4;
const rung = /** @type {WeakMap<AudioContext, number[]>} */ (new WeakMap());
export function takeVoice(/** @type {AudioContext} */ ac, /** @type {number} */ dur) {
  const now = ac.currentTime || 0; const a = (rung.get(ac) ?? []).filter((e) => e > now);
  rung.set(ac, a);
  if (a.length >= VOICE_CAP) return false;
  a.push(now + dur); return true;
}
export function soundCtx(/** @type {unknown} */ audio) {
  if (!audio || typeof /** @type {SoundAudio} */ (audio).getContext !== 'function' || /** @type {SoundAudio} */ (audio).isMuted?.()) return null;
  return /** @type {Required<SoundAudio>} */ (audio).getContext() ?? null;
}
const noiseOf = /** @type {WeakMap<AudioContext, AudioBuffer>} */ (new WeakMap());
export function noiseBuffer(/** @type {AudioContext} */ ac) {
  let buf = noiseOf.get(ac);
  if (!buf) {
    buf = ac.createBuffer(1, Math.max(8, Math.floor(ac.sampleRate * 2)), ac.sampleRate);
    const d = buf.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < d.length; i++) { lp += 0.08 * ((hash01(i, 77) * 2 - 1) - lp); d[i] = lp * 3; } // low-passed noise: a hush, not a hiss
    noiseOf.set(ac, buf);
  }
  return buf;
}

// A gust of wind: a hush of filtered noise that swells over about a second and a half and falls away over two more, its pitch rising a little with the swell. `k` (0..1) is the gust's strength.
export function windGust(/** @type {unknown} */ audio, k = 0.5) {
  const ac = soundCtx(audio);
  if (!ac) return false;
  const now = ac.currentTime; const dur = 3.6;
  const src = ac.createBufferSource(); const flt = ac.createBiquadFilter(); const g = ac.createGain();
  src.buffer = noiseBuffer(ac); src.loop = true;
  flt.type = 'bandpass'; flt.Q.value = 0.6;
  flt.frequency.setValueAtTime(380, now); flt.frequency.linearRampToValueAtTime(620 + 300 * k, now + 1.6); flt.frequency.linearRampToValueAtTime(420, now + dur);
  g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.012 + 0.018 * k, now + 1.5); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  src.connect(flt); flt.connect(g); g.connect(/** @type {SoundAudio} */ (audio).getMaster?.() ?? ac.destination);
  src.start(now); src.stop(now + dur + 0.1);
  return true;
}

// Sleigh bells: a dozen tiny high tinkles in quick, uneven succession, drifting off. `k` varies the pitch of the cluster.
export function sleighBells(/** @type {unknown} */ audio, k = 0, gain = 1) {
  const ac = soundCtx(audio);
  if (!ac || !takeVoice(ac, 1.6)) return false;
  const now = ac.currentTime;
  const out = /** @type {SoundAudio} */ (audio).getMaster?.() ?? ac.destination;
  const base = 2600 + 500 * hash01(k, 61);
  let at = 0;
  for (let i = 0; i < 12; i++) {
    at += 0.05 + 0.09 * hash01(k * 16 + i, 62);
    const f = base * (1 + 0.38 * hash01(k * 16 + i, 63));
    const o = ac.createOscillator(); const g = ac.createGain();
    o.type = 'sine'; o.frequency.value = f;
    const peak = 0.007 * gain * (1 - i / 16);
    g.gain.setValueAtTime(0.0001, now + at); g.gain.exponentialRampToValueAtTime(peak, now + at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, now + at + 0.35);
    o.connect(g); g.connect(out); o.start(now + at); o.stop(now + at + 0.4);
  }
  return true;
}

// Snow slipping off a bough (beauty pass 3): a short soft hush of filtered noise, falling in pitch, as she brushes a fir.
export function snowWhump(/** @type {unknown} */ audio, k = 0) {
  const ac = soundCtx(audio);
  if (!ac) return false;
  const now = ac.currentTime;
  const src = ac.createBufferSource(); const flt = ac.createBiquadFilter(); const g = ac.createGain();
  src.buffer = noiseBuffer(ac); src.loop = true;
  flt.type = 'lowpass'; flt.Q.value = 0.5;
  flt.frequency.setValueAtTime(900 + 200 * hash01(k, 67), now); flt.frequency.exponentialRampToValueAtTime(260, now + 0.6);
  g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.03, now + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
  src.connect(flt); flt.connect(g); g.connect(/** @type {SoundAudio} */ (audio).getMaster?.() ?? ac.destination);
  src.start(now); src.stop(now + 0.8);
  return true;
}

// A distant carol-like chime phrase: bell-like notes (a sine and a soft partial) a third of a second apart, very quiet.
// The phrase carolChime(audio, k) plays (beauty pass 4: the chorus of bells flashes along the lights note for note).
export const chimeClock = { t: -99 }; // when the carol last sounded (the warm lights pulse with it)
export const carolPhrase = (k = 0) => CAROL_PHRASES[Math.floor(hash01(k, 64) * CAROL_PHRASES.length)];
export function carolChime(/** @type {unknown} */ audio, k = 0) {
  const ac = soundCtx(audio);
  if (!ac) return false;
  const phrase = carolPhrase(k);
  if (!takeVoice(ac, phrase.length * 0.46 + 2.2)) return false;
  const now = ac.currentTime;
  const out = /** @type {SoundAudio} */ (audio).getMaster?.() ?? ac.destination;
  phrase.forEach((n, i) => {
    const at = now + i * 0.46 + (i === phrase.length - 1 ? 0.2 : 0);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.011, at + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, at + 1.9);
    g.connect(out);
    for (const [m, v] of [[1, 1], [2, 0.18], [3.01, 0.06]]) {
      const o = ac.createOscillator(); const og = ac.createGain();
      o.type = 'sine'; o.frequency.value = CAROL_SCALE[n] * m; og.gain.value = v;
      o.connect(og); og.connect(g); o.start(at); o.stop(at + 2);
    }
  });
  return true;
}

// The schedule: asked once a frame with the walk's time; plays at most one thing per call, on hashed gaps. Returns a small state object so a test can walk it.
export function createSoundBed(/** @type {unknown} */ audio, /** @type {(t: number) => number} */ gust) {
  const st = { nextSleigh: /** @type {number} */ (SLEIGH_GAP.first), nextCarol: /** @type {number} */ (CAROL_GAP.first), sleighs: 0, carols: 0, winds: 0, lastWind: -99, up: false };
  return {
    state: st,
    update(/** @type {number} */ t) {
      const g = gust(t);
      if (g > WIND.trigger && !st.up && t - st.lastWind > WIND.gap) { st.up = true; st.lastWind = t; st.winds++; windGust(audio, g); }
      else if (g <= WIND.trigger) st.up = false;
      if (t >= st.nextSleigh) { sleighBells(audio, st.sleighs); st.sleighs++; st.nextSleigh = t + SLEIGH_GAP.min + SLEIGH_GAP.span * hash01(st.sleighs, 65); } // (the schedule runs on while muted: no catching up)
      if (t >= st.nextCarol) { chimeClock.t = t; carolChime(audio, st.carols); st.carols++; st.nextCarol = t + CAROL_GAP.min + CAROL_GAP.span * hash01(st.carols, 66); }
    },
  };
}

// ---- BEAUTY PASS 5: the village bell and the zones' own sounds, cross-faded by where she stands --------------------------------------------------------------------------------------------------------
// The village bell: one low strike with its two inharmonic partials, ringing out. `k` varies the pitch a little, `gain` is the zone's weight.
export function villageBell(/** @type {unknown} */ audio, k = 0, gain = 1) {
  const ac = soundCtx(audio);
  if (!ac || !takeVoice(ac, 3.3)) return false;
  const now = ac.currentTime; const out = /** @type {SoundAudio} */ (audio).getMaster?.() ?? ac.destination; const f0 = 196 * (1 + 0.06 * hash01(k, 71));
  for (const [m, v, len] of [[1, 1, 3.2], [2.76, 0.4, 1.8], [5.4, 0.12, 0.9]]) {
    const o = ac.createOscillator(); const g = ac.createGain(); o.type = 'sine'; o.frequency.value = f0 * m;
    g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.02 * v * gain + 0.0001, now + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, now + len);
    o.connect(g); g.connect(out); o.start(now); o.stop(now + len + 0.1);
  }
  return true;
}
/** Pass 11: a small glassy ting for an icicle she passes (two high partials, short). Takes a voice under the cap; true if it sounded. */
export function iceChime(/** @type {unknown} */ audio, k = 0, gain = 1) {
  const ac = soundCtx(audio);
  if (!ac || !takeVoice(ac, 1.4)) return false;
  const now = ac.currentTime; const out = /** @type {SoundAudio} */ (audio).getMaster?.() ?? ac.destination; const f0 = CAROL_SCALE[Math.floor(hash01(k, 83) * CAROL_SCALE.length)] * 4;
  for (const [m, v, len] of [[1, 1, 1.2], [2.4, 0.35, 0.6]]) {
    const o = ac.createOscillator(); const g = ac.createGain(); o.type = 'sine'; o.frequency.value = f0 * m;
    g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.006 * v * gain + 0.0001, now + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, now + len);
    o.connect(g); g.connect(out); o.start(now); o.stop(now + len + 0.1);
  }
  return true;
}
/** Pass 12: an owl's two-note hoot from the dark firs: a soft low sine that sinks a little, twice. Takes a voice under the cap; true if it sounded. */
export function owlHoot(/** @type {unknown} */ audio, k = 0, gain = 1) {
  const ac = soundCtx(audio);
  if (!ac || !takeVoice(ac, 1.6)) return false;
  const now = ac.currentTime; const out = /** @type {SoundAudio} */ (audio).getMaster?.() ?? ac.destination; const f0 = 330 * (1 + 0.08 * hash01(k, 91));
  for (const [at, len, f] of [[0, 0.42, f0], [0.6, 0.55, f0 * 0.88]]) {
    const o = ac.createOscillator(); const g = ac.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(f, now + at); o.frequency.exponentialRampToValueAtTime(f * 0.9, now + at + len);
    g.gain.setValueAtTime(0.0001, now + at); g.gain.exponentialRampToValueAtTime(0.012 * gain + 0.0001, now + at + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, now + at + len);
    o.connect(g); g.connect(out); o.start(now + at); o.stop(now + at + len + 0.05);
  }
  return true;
}
/** Pass 14: a child's delighted squeal on the sled: one soft sine that glides up and eases down, with a small shake (a voice under the cap; true if it sounded). */
export function squeal(/** @type {unknown} */ audio, k = 0, gain = 1) {
  const ac = soundCtx(audio);
  if (!ac || !takeVoice(ac, 0.9)) return false;
  const now = ac.currentTime; const out = /** @type {SoundAudio} */ (audio).getMaster?.() ?? ac.destination; const f0 = 640 * (1 + 0.12 * hash01(k, 97));
  const o = ac.createOscillator(); const g = ac.createGain(); const lfo = ac.createOscillator(); const lg = ac.createGain(); o.type = 'sine'; lfo.type = 'sine'; lfo.frequency.value = 17; lg.gain.value = 22;
  o.frequency.setValueAtTime(f0, now); o.frequency.exponentialRampToValueAtTime(f0 * 2.1, now + 0.32); o.frequency.exponentialRampToValueAtTime(f0 * 1.6, now + 0.7);
  g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(0.0075 * gain + 0.0001, now + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);
  lfo.connect(lg); lg.connect(o.frequency); o.connect(g); g.connect(out); o.start(now); lfo.start(now); o.stop(now + 0.8); lfo.stop(now + 0.8);
  return true;
}
/** Pass 12: a far-off sleigh's bells, very quiet (the same cluster as the near ones, a fraction of the level). */
export const farSleigh = (/** @type {unknown} */ audio, k = 0) => sleighBells(audio, 40 + k, 0.16);
const smoothW = (/** @type {number} */ d, /** @type {number} */ r) => { const u = 1 - d / r; return u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u); };
// Where each sound lives: [x, z, radius]. The weights blend smoothly as she walks (never a switch).
export const ZONE_SOUNDS = Object.freeze({ ice: [-24, -10, 15], oven: [11, 1, 11], wood: [0, -26, 22], square: [-4, 8, 16] });
export const zoneWeights = (/** @type {number} */ x, /** @type {number} */ z, /** @type {Record<string, number>} */ out = {}) => { for (const k in ZONE_SOUNDS) { const Z = ZONE_SOUNDS[/** @type {keyof typeof ZONE_SOUNDS} */ (k)]; out[k] = smoothW(Math.hypot(x - Z[0], z - Z[1]), Z[2]); } return out; };
export function createZoneBed(/** @type {unknown} */ audio, /** @type {(t: number) => number} */ gust) {
  const st = { w: /** @type {Record<string, number>} */ ({}), next: { ice: 3, oven: 1, bell: 20 }, n: 0, wind: /** @type {{ src: AudioBufferSourceNode, g: GainNode } | null} */ (null) };
  const nx = (/** @type {'ice' | 'oven' | 'bell'} */ k, /** @type {number} */ t, /** @type {number} */ lo, /** @type {number} */ span) => { st.next[k] = t + lo + span * hash01(++st.n, 72); };
  const play = (/** @type {AudioContext} */ a, /** @type {number} */ kind, /** @type {number} */ w, /** @type {number} */ n) => { // a long low creak of the ice, or a few tiny ticks of the oven's crackle
    const out = /** @type {SoundAudio} */ (audio).getMaster?.() ?? a.destination; const f = a.createBiquadFilter(); const g = a.createGain(); f.connect(g); g.connect(out); f.type = kind ? 'highpass' : 'lowpass'; f.frequency.value = kind ? 1800 : 420;
    for (let i = 0; i < (kind ? 4 : 1); i++) {
      const o = kind ? a.createBufferSource() : a.createOscillator(); const at = a.currentTime + i * 0.07 + (kind ? 0.05 * hash01(n * 4 + i, 73) : 0);
      if (kind) /** @type {AudioBufferSourceNode} */ (o).buffer = noiseBuffer(a); else { const os = /** @type {OscillatorNode} */ (o); os.type = 'sawtooth'; os.frequency.setValueAtTime(140, at); os.frequency.exponentialRampToValueAtTime(60, at + 0.9); }
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime((kind ? 0.02 : 0.012) * w, at + (kind ? 0.002 : 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, at + (kind ? 0.04 : 1));
      o.connect(f); o.start(at); o.stop(at + 1.1);
    }
  };
  return {
    state: st,
    update(/** @type {number} */ t, /** @type {number} */ x, /** @type {number} */ z) {
      const w = zoneWeights(x, z, st.w); const ac = soundCtx(audio);
      if (ac && !st.wind) { // the fir wood's wind: one steady hush that swells with the gusts, its level set by how near the wood she is
        const src = ac.createBufferSource(); const flt = ac.createBiquadFilter(); const g = ac.createGain();
        src.buffer = noiseBuffer(ac); src.loop = true; flt.type = 'bandpass'; flt.frequency.value = 520; flt.Q.value = 0.5; g.gain.value = 0.0001;
        src.connect(flt); flt.connect(g); g.connect(/** @type {SoundAudio} */ (audio).getMaster?.() ?? ac.destination); src.start(); st.wind = { src, g };
      }
      st.wind?.g.gain.setTargetAtTime?.(ac ? 0.0001 + 0.016 * w.wood * (0.5 + gust(t)) : 0.0001, ac?.currentTime ?? 0, 0.6);
      if (t >= st.next.ice) { if (ac && w.ice > 0.05) play(ac, 0, w.ice, st.n); nx('ice', t, 5, 7); }
      if (t >= st.next.oven) { if (ac && w.oven > 0.05) play(ac, 1, w.oven, st.n); nx('oven', t, 1.2, 2.2); }
      if (t >= st.next.bell) { if (w.square > 0.1) villageBell(audio, st.n, w.square); nx('bell', t, 40, 30); }
    },
    dispose() { try { st.wind?.src.stop(); } catch (e) { /* already stopped */ } st.wind = null; },
  };
}
