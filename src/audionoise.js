// Swimming (Task 6): waterSplash(kind)'s three sounds. dur in seconds; the
// bandpass sweeps from → to; flutter steps the gain on and off that many times.
const WATER_SPLASHES = Object.freeze({
  wade: Object.freeze({ dur: 0.12, from: 1400, to: 700, gain: 0.03 }),
  paddle: Object.freeze({ dur: 0.16, from: 600, to: 350, gain: 0.025 }),
  shake: Object.freeze({ dur: 0.5, from: 1800, to: 1800, gain: 0.035, flutter: 8 }),
});

// The noise-based one-shots (purr, hiss, whooshes, splashes, the crowd), split out of audio.js (review F).
/** @typedef {ReturnType<typeof import('./audiovoices.js').createVoices>} Voices */

/**
 * @param {{ ensure: () => AudioContext, getMaster: () => GainNode, isMuted: () => boolean, loopedNoiseSource: (sec: number) => AudioBufferSourceNode }} deps
 */
export function createNoiseSounds({ ensure, getMaster, isMuted, loopedNoiseSource }) {
  // One burst of white noise as long as the longest splash, built on the first
  // splash and shared by every one after it (Polish 3): each splash plays the start
  // of it and stops at its own length, so no splash allocates a buffer.
  let splashBuffer = /** @type {AudioBuffer | null} */ (null);
  function splashNoise(ac) {
    if (splashBuffer) return splashBuffer;
    let longest = 0;
    for (const k of Object.keys(WATER_SPLASHES)) longest = Math.max(longest, WATER_SPLASHES[k].dur);
    const size = Math.ceil(ac.sampleRate * longest);
    splashBuffer = /** @type {AudioBuffer} */ (ac.createBuffer(1, size, ac.sampleRate));
    const data = splashBuffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
    return splashBuffer;
  }
  return {
    purr(duration = 1.2) {
      if (isMuted()) return;
      const ac = ensure();
      const t0 = ac.currentTime;
      // low rumble: filtered noise + a low sine, both amplitude-wobbled at ~25Hz
      const size = Math.floor(ac.sampleRate * duration);
      const buffer = ac.createBuffer(1, size, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
      const src = ac.createBufferSource();
      src.buffer = buffer;
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 220;
      const rumble = ac.createOscillator();
      rumble.type = 'sine'; rumble.frequency.value = 52;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.11, t0 + 0.15);
      g.gain.setValueAtTime(0.11, t0 + duration - 0.25);
      g.gain.linearRampToValueAtTime(0.0001, t0 + duration);
      const lfo = ac.createOscillator();
      const lfoGain = ac.createGain();
      lfo.frequency.value = 25;
      lfoGain.gain.value = 0.05;
      lfo.connect(lfoGain).connect(g.gain);
      src.connect(lp).connect(g).connect(getMaster());
      rumble.connect(g);
      src.start(t0); rumble.start(t0); lfo.start(t0);
      src.stop(t0 + duration); rumble.stop(t0 + duration); lfo.stop(t0 + duration);
    },
    // A crowd's murmur: a swell of band-passed noise, low and short.
    crowdMurmur(volume = 1) {
      const v = Math.max(0, Math.min(1, Number(volume) || 0));
      if (v <= 0 || isMuted()) return;
      const ac = ensure();
      const src = ac.createBufferSource();
      src.buffer = splashNoise(ac);
      const f = ac.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 520 + Math.random() * 260;
      f.Q.value = 0.9;
      const g = ac.createGain();
      const t0 = ac.currentTime;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.014 * v, t0 + 0.7);
      g.gain.exponentialRampToValueAtTime(0.0005, t0 + 1.6);
      src.connect(f).connect(g).connect(getMaster());
      src.start(t0); src.stop(t0 + 1.7);
    },
    // v20 "Ruffled Fur" — a cross cat's hiss.
    //
    // Pure noise, no oscillator. A hiss is turbulent air, not a pitched
    // voice: bark() and meow() both start from an oscillator and would give
    // this a note, which is exactly what makes a cartoon "grrr" instead of a
    // cat. So it reuses loopedNoiseSource (the module's one noise generator,
    // already the source of the rain wash's hiss) and shapes it with filters,
    // the same way rainLayer does — band-limited white noise IS the sound.
    // `loop` is switched off because this is a one-shot; the source is stopped
    // at `dur` regardless, but leaving loop on would be a lie about intent.
    //
    // WHY IT IS NOT FRIGHTENING — this is a cosy game for ten-to-twelve-year-
    // olds, and a cross cat has to land as "back off" rather than as a jump
    // scare. Four deliberate choices, all of them costing tension on purpose:
    //
    //   * NO LOW END. The highpass at 1.6kHz strips everything a growl lives
    //     in. Low frequencies are what make an animal sound big and close;
    //     without them this reads as air, not as threat. It is the single
    //     most important number here.
    //   * SOFT ATTACK. 60ms of ramp-in rather than an instant transient. A
    //     sharp onset is what makes a sound startle; a swell cannot.
    //   * SHORT. 0.36s, in the same range as pounceWhoosh (0.18) and zoomWind
    //     (0.25) — over before it can build dread, and short enough to be
    //     retriggered by the scuffle without turning into a drone.
    //   * QUIET. The gain reads 0.11, but loopedNoiseSource pre-scales its
    //     buffer to +/-0.3, so the effective peak is ~0.033 — between
    //     zoomWind (0.02) and pounceWhoosh (0.04), and a third of bark()'s
    //     0.09. The dog stays the loud hostile sound in this game.
    //
    // The bandpass falls 3.4kHz → 2.3kHz across the sound, which is simply
    // what breath running out does; a rising sweep would read as a kettle.
    //
    // `volume` matches the cluck/meow signature (0..1, default 1 = full) so
    // a caller can scale a distant cat's hiss down. Muted and setVolume are
    // both honoured for free: the early return covers mute, and the whole
    // graph terminates at the shared master bus like every other sound.
    hiss(volume = 1) {
      if (isMuted()) return;
      const ac = ensure();
      const dur = 0.36;
      const src = loopedNoiseSource(dur);
      src.loop = false;
      const hp = ac.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1600;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      // A broad Q: a narrow one whistles, and a whistling cat is a kettle.
      bp.Q.value = 0.8;
      const t0 = ac.currentTime;
      bp.frequency.setValueAtTime(3400, t0);
      bp.frequency.linearRampToValueAtTime(2300, t0 + dur);
      const g = ac.createGain();
      // Linear ramps throughout (not exponential): the gentle swell in and
      // the fade out are the whole point, and exponential curves would put
      // the energy at the edges where a startle lives.
      const amp = 0.11 * Math.min(1, Math.max(0, volume));
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(amp, t0 + 0.06);
      g.gain.setValueAtTime(amp, t0 + dur * 0.45);
      g.gain.linearRampToValueAtTime(0.0001, t0 + dur);
      src.connect(hp).connect(bp).connect(g).connect(getMaster());
      src.start(t0);
      src.stop(t0 + dur);
    },
    // Soft wind whoosh fired once on the transition into zoomies: a short
    // noise burst narrowed to a mid-band "shhh" by the bandpass, quiet enough
    // to sit under everything else (gain 0.02, vs. e.g. bell's 0.045).
    zoomWind() {
      if (isMuted()) return;
      const ac = ensure();
      const dur = 0.25;
      const size = Math.floor(ac.sampleRate * dur);
      const buffer = ac.createBuffer(1, size, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
      const src = ac.createBufferSource();
      src.buffer = buffer;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 900;
      bp.Q.value = 1;
      const g = ac.createGain();
      g.gain.value = 0.02;
      src.connect(bp).connect(g).connect(getMaster());
      const t0 = ac.currentTime;
      src.start(t0);
      src.stop(t0 + dur);
    },
    // Short noise burst swept through a narrowing bandpass (700→300Hz) —
    // the "whoosh" of a pounce launch. Quiet (gain 0.04) so it sits under
    // the meow/trill that often follows.
    pounceWhoosh() {
      if (isMuted()) return;
      const ac = ensure();
      const dur = 0.18;
      const size = Math.floor(ac.sampleRate * dur);
      const buffer = ac.createBuffer(1, size, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
      const src = ac.createBufferSource();
      src.buffer = buffer;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      const t0 = ac.currentTime;
      bp.frequency.setValueAtTime(700, t0);
      bp.frequency.linearRampToValueAtTime(300, t0 + dur);
      const g = ac.createGain();
      g.gain.value = 0.04;
      src.connect(bp).connect(g).connect(getMaster());
      src.start(t0);
      src.stop(t0 + dur);
    },
    // Swimming (Task 6): soft water sounds, each a short noise burst through
    // a bandpass into the master bus. 'wade' is a stride in the shallows,
    // 'paddle' a deep-water stroke (lower, slower), and 'shake' the shake-dry
    // on climbing out: a brighter hiss fluttered on and off 8 times (16 Hz),
    // so it reads as droplets flung off rather than one long splash. An
    // unknown kind does nothing.
    waterSplash(kind) {
      const spec = Object.hasOwn(WATER_SPLASHES, kind) ? WATER_SPLASHES[kind] : null;
      if (!spec || isMuted()) return;
      const ac = ensure();
      const { dur } = spec;
      const src = ac.createBufferSource();
      src.buffer = splashNoise(ac);
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      const t0 = ac.currentTime;
      bp.frequency.setValueAtTime(spec.from, t0);
      if (spec.to !== spec.from) bp.frequency.linearRampToValueAtTime(spec.to, t0 + dur);
      const g = ac.createGain();
      if (spec.flutter) {
        const step = dur / spec.flutter;
        g.gain.setValueAtTime(0, t0);
        for (let i = 0; i < spec.flutter; i++) {
          g.gain.setValueAtTime(spec.gain, t0 + i * step);
          g.gain.setValueAtTime(0, t0 + (i + 0.5) * step);
        }
      } else {
        g.gain.value = spec.gain;
      }
      src.connect(bp).connect(g).connect(getMaster());
      src.start(t0);
      src.stop(t0 + dur);
    },
  };
}
