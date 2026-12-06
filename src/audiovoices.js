// The synth voices behind every sound: tone(), vocal() and the layered meow. Split out of
// audio.js (review F); the bus (ensure, master, mute) is handed in, so nothing here owns state
// except the shared breath buffer.

/**
 * @param {{ ensure: () => AudioContext, getMaster: () => GainNode, isMuted: () => boolean }} bus
 */
/** @typedef {ReturnType<typeof createVoices>} Voices */
export function createVoices({ ensure, getMaster, isMuted }) {
  let breathBuffer = /** @type {AudioBuffer | null} */ (null);
  // `attack` (seconds) ramps the gain up from silence instead of starting at
  // full gain; 0 (every caller but the cave drips) is the old hard start.
  function tone(freq, dur, { type = 'sine', gain = 0.12, slideTo = null, delay = 0, attack = 0 } = /** @type {{ type?: OscillatorType, gain?: number, slideTo?: number | null, delay?: number, attack?: number }} */ ({})) {
    if (isMuted()) return;
    const ac = ensure();
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    const t0 = ac.currentTime + delay;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.linearRampToValueAtTime(slideTo, t0 + dur);
    if (attack > 0) {
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(gain, t0 + attack);
    } else {
      g.gain.setValueAtTime(gain, t0);
    }
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g).connect(getMaster());
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // A "vocal" note: sawtooth source → swept bandpass (the vowel) → gain
  // envelope, with a gentle vibrato LFO on the source pitch. This is what
  // makes it read as an animal instead of a slide whistle.
  function vocal({ f0, f1, f2, filt0, filt1, dur, gain, delay = 0, vibrato = 6.5 }) {
    if (isMuted()) return;
    const ac = ensure();
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f0, t0);
    osc.frequency.linearRampToValueAtTime(f1, t0 + dur * 0.35); // rise: "mee"
    osc.frequency.linearRampToValueAtTime(f2, t0 + dur);        // fall: "ow"
    const vib = ac.createOscillator();
    const vibGain = ac.createGain();
    vib.frequency.value = vibrato;
    vibGain.gain.value = f0 * 0.035;
    vib.connect(vibGain).connect(osc.frequency);
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 4;
    bp.frequency.setValueAtTime(filt0, t0);
    bp.frequency.linearRampToValueAtTime(filt1, t0 + dur);
    const g = ac.createGain();
    // exponentialRampToValueAtTime throws a synchronous RangeError on a
    // non-positive target — clamp away from zero since `gain` here is
    // caller/data-driven (volume * voice.gain), unlike tone()'s constants.
    const amp = Math.max(gain, 0.0001);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(amp, t0 + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(bp).connect(g).connect(getMaster());
    osc.start(t0); vib.start(t0);
    osc.stop(t0 + dur + 0.05); vib.stop(t0 + dur + 0.05);
  }

  // The layered meow: a sawtooth with an octave and a twelfth over it, all on
  // one pitch contour and vibrato, through two vowel bands (F1 + F2) that sweep
  // from 'ee' to 'ow', plus a short breath of filtered noise.
  function meowVoice(P) {
    if (isMuted()) return;
    const ac = ensure();
    const t0 = ac.currentTime;
    const { dur } = P;
    const [a, b, c] = P.f;
    const mix = ac.createGain();
    const amp = P.amp;
    mix.gain.setValueAtTime(0.0001, t0);
    mix.gain.exponentialRampToValueAtTime(amp, t0 + 0.035);
    mix.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    mix.connect(getMaster());
    const vib = ac.createOscillator();
    vib.frequency.value = P.vib;
    const stops = [vib];
    // two vowel bands in parallel; F2 quieter
    const bands = [[P.f1, 4, 1], [P.f2, 5, 0.45]].map(([sw, q, lvl]) => {
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = q;
      bp.frequency.setValueAtTime(sw[0], t0);
      bp.frequency.linearRampToValueAtTime(sw[1], t0 + dur);
      const bg = ac.createGain();
      bg.gain.value = lvl;
      bp.connect(bg).connect(mix);
      return bp;
    });
    /** @type {[OscillatorType, number, number][]} */ ([['sawtooth', 1, 1], ['sawtooth', 2, 0.3], ['sine', 3, 0.12]]).forEach(([type, mul, lvl]) => {
      const o = ac.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(a * mul, t0);
      o.frequency.linearRampToValueAtTime(b * mul, t0 + dur * P.peakAt);
      o.frequency.linearRampToValueAtTime(c * mul, t0 + dur);
      const vg = ac.createGain();
      vg.gain.value = a * mul * P.vd;
      vib.connect(vg).connect(o.frequency);
      const lg = ac.createGain();
      lg.gain.value = lvl * 0.8;
      o.connect(lg);
      for (const bp of bands) lg.connect(bp);
      o.start(t0); o.stop(t0 + dur + 0.05);
    });
    vib.start(t0); vib.stop(t0 + dur + 0.05);
    // the breath: a short puff of high noise at the start and a little at the tail
    if (!breathBuffer) {
      const n = Math.floor(ac.sampleRate * 0.5);
      const bb = ac.createBuffer(1, n, ac.sampleRate);
      breathBuffer = bb;
      const d = bb.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    const ns = ac.createBufferSource();
    ns.buffer = breathBuffer;
    const nf = ac.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.value = Math.max(1500, P.f2[0]);
    nf.Q.value = 0.8;
    const ng = ac.createGain();
    const bl = amp * P.breath;
    ng.gain.setValueAtTime(0.0001, t0);
    ng.gain.exponentialRampToValueAtTime(bl, t0 + 0.03);
    ng.gain.exponentialRampToValueAtTime(0.0005, t0 + Math.min(dur, 0.18));
    ns.connect(nf).connect(ng).connect(mix);
    ns.start(t0); ns.stop(t0 + Math.min(dur, 0.5));
  }
  return { tone, vocal, meowVoice };
}
