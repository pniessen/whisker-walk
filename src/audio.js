import { createVoices } from './audiovoices.js';
import { createAmbientLayers, buildAmbient } from './audioambient.js';
import { createSounds } from './audiosounds.js';
import { createNoiseSounds } from './audionoise.js';

// The meow's shape, pure (so it is testable and never needs a context). kind:
// 'meow' (the standard), 'call' (long), 'chirp' (short), 'mew' (soft).
// pitch/rate/gain are the cat's voice (a kitten is higher and quicker, an
// older cat lower and slower); a smaller throat also lifts the vowel peaks
// (formants follow pitch at the 0.6 power, so a kitten is smaller, not just
// shifted). f is the pitch contour Hz [start, peak, end], peakAt where in the
// note the peak falls, f1/f2 the two vowel bands' sweeps ('ee' high to 'ow'
// low), breath the share of the amplitude in the noise puff.
const MEOW_KINDS = Object.freeze({
  meow: { dur: 0.5, f: [300, 520, 240], peakAt: 0.35, f1: [420, 700], f2: [2300, 1000], vib: 6.5, vd: 0.03, breath: 0.12, amp: 1 },
  call: { dur: 0.85, f: [280, 470, 210], peakAt: 0.3, f1: [380, 640], f2: [2200, 900], vib: 5.5, vd: 0.04, breath: 0.1, amp: 1 },
  chirp: { dur: 0.2, f: [420, 640, 560], peakAt: 0.55, f1: [420, 520], f2: [2500, 2100], vib: 12, vd: 0.015, breath: 0.06, amp: 0.8 },
  mew: { dur: 0.45, f: [520, 650, 450], peakAt: 0.4, f1: [400, 560], f2: [2400, 1500], vib: 7.5, vd: 0.02, breath: 0.22, amp: 0.6 },
});
/** @typedef {import('./types/net.js').AudioApi} AudioApi */
/** @typedef {import('./types/net.js').AudioOptions} AudioOptions */
/** @typedef {import('./types/net.js').MeowParams} MeowParams */
/** @typedef {import('./types/net.js').MeowParamOptions} MeowParamOptions */

// The crow's notes: [f0, f1, f2, filter0, dur, delay, gain]. Pure data, so a
// test can bound the whole call (the last note ends by delay + dur).
export const CROW_NOTES = [
  [520, 640, 600, 1500, 0.14, 0, 0.06],
  [560, 700, 640, 1600, 0.14, 0.17, 0.06],
  [600, 800, 760, 1700, 0.2, 0.34, 0.07],
  [760, 900, 520, 1500, 0.55, 0.58, 0.08],
];
/**
 * @param {string} [kind]
 * @param {MeowParamOptions} [opts]
 * @returns {MeowParams}
 */
export function meowParams(kind = 'meow', { volume = 1, pitch = 1, rate = 1, gain = 1 } = /** @type {MeowParamOptions} */ ({})) {
  const k = MEOW_KINDS[kind] ?? MEOW_KINDS.meow;
  const sf = (x) => (Number.isFinite(x) && x > 0 ? x : 1);
  const p = sf(pitch), r = sf(rate), formant = Math.pow(p, 0.6);
  return {
    dur: k.dur / r,
    f: k.f.map((x) => x * p),
    peakAt: k.peakAt,
    f1: k.f1.map((x) => x * formant),
    f2: k.f2.map((x) => x * formant),
    vib: k.vib, vd: k.vd, breath: k.breath,
    amp: Math.max(0.0001, 0.16 * (Number.isFinite(volume) ? volume : 1) * sf(gain) * k.amp),
  };
}

/**
 * @param {AudioOptions} [opts]
 * @returns {AudioApi}
 */
export function createAudio({ contextFactory = () => new (window.AudioContext || /** @type {any} */ (window).webkitAudioContext)() } = /** @type {AudioOptions} */ ({})) {
  let ctx = /** @type {AudioContext} */ (/** @type {unknown} */ (null));
  let muted = false;
  // Master volume factor (0..1), driven live by settings.volume — see
  // setVolume() below. Applied once at the master gain node (built by
  // ensure()) rather than multiplied into every individual sound's gain, so
  // a live setVolume() call takes effect immediately even on long-lived
  // nodes like the seaside ambient loop. Default 1 so a caller that never
  // wires up settings (e.g. a stray future test) still hears full volume
  // rather than silence.
  let volume = 1;
  let ambient = /** @type {import('./types/net.js').AmbientLayer[] | null} */ (null);
  let voiceHook = /** @type {(() => void) | null} */ (null); // music.duck(): a meow takes the music down a little
  // The last setAmbientMix(m), applied to every ambience started after it, so
  // a restarted ambience (a mute toggle) keeps the mix she is standing in.
  let ambientMix = /** @type {import('./types/net.js').AmbientMix | null} */ (null);

  // Master bus, built once on first sound: every node's audio ultimately
  // reaches `master`, then splits into a dry path (comp → destination) and a
  // wet reverb send (wet → reverb → comp), so all sounds share one
  // compressor (glues levels together, avoids clipping) and one generated
  // impulse-response reverb (a little shared space instead of dead-dry
  // beeps).
  let master = /** @type {GainNode} */ (/** @type {unknown} */ (null));
  let comp = /** @type {DynamicsCompressorNode} */ (/** @type {unknown} */ (null));
  let reverb = /** @type {ConvolverNode} */ (/** @type {unknown} */ (null));
  let wet = /** @type {GainNode} */ (/** @type {unknown} */ (null));


  function buildImpulse(ac) {
    const len = Math.floor(ac.sampleRate * 1.2);
    const buffer = ac.createBuffer(2, len, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
      }
    }
    return buffer;
  }

  function ensure() {
    if (!ctx) ctx = contextFactory();
    if (!master) {
      // Created FIRST so it's unambiguously the "first gain node" — tests
      // and any future debugging rely on that ordering to find the master.
      master = ctx.createGain();
      master.gain.value = volume;
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.knee.value = 20;
      comp.ratio.value = 4;
      comp.attack.value = 0.005;
      comp.release.value = 0.2;
      reverb = ctx.createConvolver();
      reverb.buffer = buildImpulse(ctx);
      wet = ctx.createGain();
      wet.gain.value = 0.16;
      master.connect(comp).connect(ctx.destination);
      master.connect(wet).connect(reverb).connect(comp);
    }
    return ctx;
  }

  const { tone, vocal, meowVoice } = createVoices({ ensure, getMaster: () => master, isMuted: () => muted });
  const layers = createAmbientLayers({ ensure, getMaster: () => master, isMuted: () => muted, tone, vocal });
  const sounds = createSounds({ ensure, tone, vocal, isMuted: () => muted });
  const noise = createNoiseSounds({ ensure, getMaster: () => master, isMuted: () => muted, loopedNoiseSource: layers.loopedNoiseSource });

  const api = {
    // Exposes the (lazily-built) AudioContext for src/samples.js's decode
    // hook: `audio.getContext().decodeAudioData(arrayBuffer)`. Calling this
    // builds the master bus via ensure() if it hasn't been already, same as
    // every other sound-producing call here — decoding doesn't need the bus,
    // but there's no separate "just the context" path and this keeps the one
    // ctx/master pair consistent no matter what triggers its creation first.
    getContext() {
      return ensure();
    },
    // Exposes the master gain node itself (built by ensure(), same lazy
    // trigger as getContext()) so a separate subsystem — src/music.js's
    // createMusic() — can connect its own gain node straight into the
    // shared bus. setVolume() writes master.gain.value directly, so it
    // automatically scales music along with every other sound routed through
    // here — no extra wiring needed for volume. setMuted() does NOT reach
    // music for free, though: it never touches master.gain, it only gates
    // this module's own tone()/vocal()/purr() calls (see setMuted() below).
    // main.js's applySettings() covers the gap by also calling
    // music.setMuted() directly.
    getMaster() {
      ensure();
      return master;
    },
    // Plays a pre-decoded sample buffer (a real recorded pet voice) through
    // the same master bus as every synth sound — so recorded and synth
    // voices share the compressor + reverb send and respond to the same
    // setVolume()/setMuted() controls. rate drives BufferSource.playbackRate
    // (main.js randomizes this slightly per-call so repeats don't sound
    // identical); volume is a 0..1 multiplier on top of a fixed ~0.5 "voice"
    // level, matched roughly to meow()'s amp so samples and synth don't jump
    // in loudness when a family recording is added later.
    playBuffer(audioBuffer, { rate = 1, volume = 1 } = /** @type {import('./types/net.js').PlayBufferOptions} */ ({})) {
      if (muted || !audioBuffer) return;
      const ac = ensure();
      const src = ac.createBufferSource();
      src.buffer = audioBuffer;
      src.playbackRate.value = rate;
      const g = ac.createGain();
      g.gain.value = 0.5 * volume;
      src.connect(g).connect(master);
      src.start();
    },
    // settings.muted is the single source of truth (main.js's M key and the
    // homebase mute checkbox both write settings then call this) — audio
    // itself no longer owns a toggle, it just applies what it's told. This
    // only gates THIS module's own tone()/vocal()/purr() calls and ambient
    // loops — it never touches master.gain, so it does nothing for
    // src/music.js's generative music. That has its own setMuted(), called
    // separately by main.js's applySettings().
    setMuted(v) {
      muted = !!v;
      if (muted) api.stopAmbient();
    },
    isMuted: () => muted,
    // 0..1 master factor applied live at the master gain node — affects
    // every currently-playing and future sound immediately, including
    // long-lived ambient loops.
    setVolume(v) {
      volume = typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : volume;
      if (master) master.gain.value = volume;
    },
    ...sounds,
    ...noise,
    // A rooster's crow, Hagrid's other call: "cuh-cuh-CUH-doooo", four notes
    // in about 1.1 s. Same square/vocal synth family as cluck; always bounded.
    crow(volume = 1, pitch = 1) {
      if (muted) return;
      for (const [f0, f1, f2, filt, dur, delay, g] of CROW_NOTES) {
        vocal({ f0: f0 * pitch, f1: f1 * pitch, f2: f2 * pitch, filt0: filt * pitch, filt1: filt * 1.3 * pitch, dur, gain: g * volume, delay, vibrato: 8 });
      }
    },
    // kind (optional): 'meow' (default), 'call', 'chirp' or 'mew'; see meowParams().
    meow(volume = 1, pitch = 1, voice = {}, kind = 'meow') {
      if (muted) return;
      meowVoice(meowParams(kind, { volume, pitch: pitch * (voice?.pitch ?? 1), rate: voice?.rate ?? 1, gain: voice?.gain ?? 1 }));
      try { voiceHook?.(); } catch { /* music is optional */ }
    },
    setVoiceHook(fn) { voiceHook = typeof fn === 'function' ? fn : null; },
    startAmbient(areaKey, { dusk = false, rain = false } = /** @type {import('./types/net.js').AmbientOptions} */ ({})) {
      api.stopAmbient();
      if (muted) return;
      const built = buildAmbient(areaKey, { dusk, rain }, layers);
      if (ambientMix) for (const layer of built) layer.mix?.(ambientMix);
      ambient = built;
    },
    // The live mix for the ambience now playing (the Gorge's { high, cave }): each
    // layer that has a mix(m) follows it; the rest ignore it.
    setAmbientMix(m) {
      ambientMix = m;
      for (const layer of ambient ?? []) layer.mix?.(m);
    },
    stopAmbient() {
      if (ambient) {
        for (const layer of ambient) layer.stop();
        ambient = null;
      }
    },
  };
  return api;
}