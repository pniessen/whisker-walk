// Positional cue sounds for place jobs: a kitten's mew from the left, a rattle
// in an alley, louder as the cat gets close. Lazy jobs chunk only: never import
// this from start-up code. Built on audio.getContext()/getMaster() so the
// game's master volume and mute apply. Voices are synthesized in the house
// style of src/audio.js (oscillators, filtered noise, gain envelopes), kept
// short (<= 0.8 s) and gentle: they are cues, not effects.
//
// Yaw convention (the game's camera yaw, see src/catcam.js): at yaw the view
// faces (-sin yaw, -cos yaw) in (x, z); the view's right is (cos yaw, -sin yaw).
// So a cue to the left of the screen has a negative pan.

export const CUE_VOICES = ['mew', 'rattle', 'gull', 'bubble', 'squeak', 'call', 'chime', 'thump', 'snore'];

/** @typedef {AudioNode & { stop?: () => void }} TNode */
/** @typedef {(n: TNode) => void} Track */
/** @typedef {{ x: number, z: number }} XZ */
/** @typedef {{ nodes: TNode[], end: number }} Shot */
/** @typedef {{ f0: number, f1: number, f2: number, filt0: number, filt1: number, dur: number, amp: number, q?: number }} VocalSpec */
/** @typedef {{ ac: AudioContext, voice: string, pitch: number, at: XZ, loop: boolean, every: number, volume: number, loud: number, pan: StereoPannerNode, gain: GainNode, shots: Shot[], nextAt: number, pending: boolean, dead: boolean }} Cue */

/** @param {number} v @param {number} lo @param {number} hi */
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// -1 hard left .. +1 hard right, 0 straight ahead or behind (or on top of us).
/** @param {XZ} listener @param {number} yaw @param {XZ} at */
export function panFor(listener, yaw, at) {
  const dx = at.x - listener.x;
  const dz = at.z - listener.z;
  const d = Math.hypot(dx, dz);
  if (d < 1e-6) return 0;
  const rx = Math.cos(yaw);
  const rz = -Math.sin(yaw);
  return clamp((dx * rx + dz * rz) / d, -1, 1);
}

// 1 inside `near`, 0 beyond `far`, a smooth fall between.
/** @param {number} dist @param {number} [near] @param {number} [far] */
export function gainFor(dist, near = 3, far = 45) {
  if (!(dist > near)) return 1;
  if (dist >= far) return 0;
  const t = (dist - near) / (far - near);
  return (1 - t) * (1 - t);
}

const VOICE_LEN = 0.8; // seconds, the longest any voice runs

// Each voice builder gets (ac, out, t0, track) and returns its length in seconds.
/** @param {AudioContext} ac @param {AudioNode} out @param {number} t0 @param {number} peak @param {number} dur @param {number} [attack] */
function env(ac, out, t0, peak, dur, attack = 0.02) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  g.connect(out);
  return g;
}

/** @param {AudioContext} ac @param {Track} track @param {OscillatorType} type @param {number} f0 @param {number | null} f1 @param {number} t0 @param {number} dur @param {AudioNode} dest */
function osc(ac, track, type, f0, f1, t0, dur, dest) {
  const o = ac.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t0);
  if (f1 != null && f1 !== f0) o.frequency.linearRampToValueAtTime(f1, t0 + dur);
  o.connect(dest);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
  track(o);
  return o;
}

/** @param {AudioContext} ac @param {Track} track @param {number} t0 @param {number} dur @param {AudioNode} dest */
function noise(ac, track, t0, dur, dest) {
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buf;
  src.connect(dest);
  src.start(t0);
  src.stop(t0 + dur + 0.05);
  track(src);
  return src;
}

/** @param {AudioContext} ac @param {Track} track @param {BiquadFilterType} type @param {number} freq @param {number} q @param {AudioNode} dest */
function band(ac, track, type, freq, q, dest) {
  const f = ac.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  f.connect(dest);
  track(f);
  return f;
}

// A vowel-ish animal note: saw -> bandpass -> envelope.
/** @param {AudioContext} ac @param {AudioNode} out @param {number} t0 @param {Track} track @param {VocalSpec} spec */
function vocal(ac, out, t0, track, { f0, f1, f2, filt0, filt1, dur, amp, q = 4 }) {
  const g = env(ac, out, t0, amp, dur, 0.04);
  track(g);
  const bp = band(ac, track, 'bandpass', filt0, q, g);
  bp.frequency.setValueAtTime(filt0, t0);
  bp.frequency.linearRampToValueAtTime(filt1, t0 + dur);
  const o = osc(ac, track, 'sawtooth', f0, null, t0, dur, bp);
  o.frequency.linearRampToValueAtTime(f1, t0 + dur * 0.35);
  o.frequency.linearRampToValueAtTime(f2, t0 + dur);
  return dur;
}

/** @type {Record<string, (ac: AudioContext, out: AudioNode, t0: number, track: Track, p?: number) => number>} */
const VOICES = {
  // a small kitten: high and thin, short
  mew: (ac, out, t0, track) => vocal(ac, out, t0, track, { f0: 760, f1: 1250, f2: 900, filt0: 1500, filt1: 2800, dur: 0.38, amp: 0.2, q: 5 }),
  // an adult cat calling: lower, longer
  call: (ac, out, t0, track) => vocal(ac, out, t0, track, { f0: 380, f1: 560, f2: 330, filt0: 800, filt1: 1500, dur: 0.7, amp: 0.22 }),
  // a tin rattle: a quick burst of bright filtered noise, three shakes
  rattle: (ac, out, t0, track) => {
    for (let i = 0; i < 4; i++) {
      const s = t0 + i * 0.09;
      const g = env(ac, out, s, 0.16, 0.07, 0.005);
      track(g);
      const hp = band(ac, track, 'highpass', 3200, 1, g);
      noise(ac, track, s, 0.07, hp);
    }
    return 0.4;
  },
  // a gull: a rising then falling harsh cry, twice
  gull: (ac, out, t0, track) => {
    for (let i = 0; i < 2; i++) {
      vocal(ac, out, t0 + i * 0.3, track, { f0: 900, f1: 1500, f2: 1000, filt0: 1800, filt1: 2600, dur: 0.26, amp: 0.13, q: 2 });
    }
    return 0.6;
  },
  // an underwater bubble-chime: soft sine blips swooping up
  bubble: (ac, out, t0, track) => {
    [0, 0.14, 0.28].forEach((d, i) => {
      const dur = 0.16;
      const g = env(ac, out, t0 + d, 0.12, dur, 0.01);
      track(g);
      osc(ac, track, 'sine', 500 + i * 160, 900 + i * 260, t0 + d, dur, g);
    });
    return 0.5;
  },
  // a mouse squeak: very high, very short, twice
  squeak: (ac, out, t0, track) => {
    [0, 0.16].forEach((d) => {
      const dur = 0.09;
      const g = env(ac, out, t0 + d, 0.1, dur, 0.01);
      track(g);
      osc(ac, track, 'sine', 2600, 3600, t0 + d, dur, g);
    });
    return 0.3;
  },
  // a sleeping animal's slow breath: a soft low swell of breathy noise over a faint rumble, one breath
  snore: (ac, out, t0, track) => {
    const dur = 0.78;
    const g = env(ac, out, t0, 0.2, dur, 0.3);
    track(g);
    noise(ac, track, t0, dur, band(ac, track, 'lowpass', 380, 0.7, g));
    const g2 = env(ac, out, t0, 0.08, dur, 0.3);
    track(g2);
    osc(ac, track, 'sawtooth', 64, 52, t0, dur, band(ac, track, 'lowpass', 220, 0.7, g2));
    return dur;
  },
  // a tail thump: two soft low taps on a rug (a dog's tail, half asleep)
  thump: (ac, out, t0, track) => {
    [0, 0.2].forEach((d) => {
      const dur = 0.12;
      const g = env(ac, out, t0 + d, 0.16, dur, 0.008);
      track(g);
      osc(ac, track, 'sine', 120, 70, t0 + d, dur, g);
    });
    return 0.35;
  },
  // a soft bell: a sine with a quiet octave-and-a-bit over it, long decay
  chime: (ac, out, t0, track, p = 1) => {
    const dur = 0.75;
    const g = env(ac, out, t0, 0.14, dur, 0.008);
    track(g);
    osc(ac, track, 'sine', 880 * p, null, t0, dur, g);
    const g2 = env(ac, out, t0, 0.04, dur * 0.6, 0.008);
    track(g2);
    osc(ac, track, 'sine', 2350 * p, null, t0, dur * 0.6, g2);
    return dur;
  },
};

const NOOP_HANDLE = Object.freeze({ stop() {}, setLoud() {} });
const SMOOTH = 0.05; // seconds, time constant for pan/gain changes

/** @param {AudioNode} n */
function disconnectQuietly(n) {
  try { n.disconnect(); } catch { /* already gone */ }
}

/** @typedef {{ isMuted?: () => boolean, getContext?: () => AudioContext | null, getMaster?: () => AudioNode | null }} AudioLike */
/** @param {unknown} audioArg */
export function createCueSounds(audioArg) {
  const audio = /** @type {AudioLike | null | undefined} */ (audioArg);
  /** @type {Set<Cue>} */
  const cues = new Set();
  let last = /** @type {{ pos: { x: number, z: number }, yaw: number } | null} */ (null); // { pos, yaw } from the latest update()
  let disposed = false;

  function usable() {
    if (disposed || !audio) return null;
    if (audio.isMuted && audio.isMuted()) return null;
    const ac = audio.getContext && audio.getContext();
    const master = audio.getMaster && audio.getMaster();
    if (!ac || !master || typeof ac.createStereoPanner !== 'function') return null;
    return { ac, master };
  }

  /** @param {Cue} cue @param {boolean} instant */
  function aim(cue, instant) {
    if (!last) return;
    const { ac } = cue;
    const dx = cue.at.x - last.pos.x;
    const dz = cue.at.z - last.pos.z;
    const pan = panFor(last.pos, last.yaw, cue.at);
    const muted = audio && audio.isMuted && audio.isMuted();
    const gain = muted ? 0 : cue.volume * cue.loud * gainFor(Math.hypot(dx, dz));
    if (instant) {
      cue.pan.pan.value = pan;
      cue.gain.gain.value = gain;
    } else {
      cue.pan.pan.setTargetAtTime(pan, ac.currentTime, SMOOTH);
      cue.gain.gain.setTargetAtTime(gain, ac.currentTime, SMOOTH);
    }
  }

  /** @param {Cue} cue */
  function trigger(cue) {
    const t0 = cue.ac.currentTime;
    /** @type {TNode[]} */
    const nodes = [];
    /** @type {Track} */
    const track = (n) => { nodes.push(n); };
    const len = Math.min(VOICES[cue.voice](cue.ac, cue.gain, t0, track, cue.pitch), VOICE_LEN);
    cue.shots.push({ nodes, end: t0 + len + 0.1 });
  }

  /** @param {Cue} cue @param {number} now @param {boolean} all */
  function reap(cue, now, all) {
    cue.shots = cue.shots.filter((s) => {
      if (!all && s.end > now) return true;
      s.nodes.forEach((n) => {
        if (all && typeof n.stop === 'function') { try { n.stop(); } catch { /* not started */ } }
        disconnectQuietly(n);
      });
      return false;
    });
  }

  /** @param {Cue} cue */
  function kill(cue) {
    if (cue.dead) return;
    cue.dead = true;
    reap(cue, 0, true);
    disconnectQuietly(cue.gain);
    disconnectQuietly(cue.pan);
    cues.delete(cue);
  }

  return {
    /** @param {string} voice @param {object} atArg @param {{ loop?: boolean, every?: number, volume?: number, pitch?: number }} [opts] */
    play(voice, atArg, { loop = false, every = 2.5, volume = 1, pitch = 1 } = {}) { // pitch: only the chime has one
      const at = /** @type {XZ} */ (atArg);
      if (!VOICES[voice] || !at) return NOOP_HANDLE;
      const u = usable();
      if (!u) return NOOP_HANDLE;
      const { ac, master } = u;
      const pan = ac.createStereoPanner();
      const gain = ac.createGain();
      gain.gain.value = 0;
      gain.connect(pan);
      pan.connect(master);
      const cue = { ac, voice, pitch, at: { x: at.x, z: at.z }, loop, every: Math.max(0.2, every), volume, loud: 1, pan, gain, shots: [], nextAt: 0, pending: false, dead: false };
      cues.add(cue);
      if (last) {
        aim(cue, true);
        trigger(cue);
        cue.nextAt = ac.currentTime + cue.every;
      } else {
        cue.pending = true; // no listener yet: start on the first update(), correctly panned
      }
      return {
        stop() { kill(cue); },
        /** @param {number} k */
        setLoud(k) { cue.loud = Math.max(0, Number(k) || 0); aim(cue, false); },
      };
    },

    /** @param {XZ} listenerPos @param {number} yaw */
    update(listenerPos, yaw) {
      if (disposed || !listenerPos) return;
      last = { pos: { x: listenerPos.x, z: listenerPos.z }, yaw: yaw || 0 };
      const muted = audio && audio.isMuted && audio.isMuted();
      for (const cue of [...cues]) {
        const now = cue.ac.currentTime;
        if (cue.pending) {
          cue.pending = false;
          aim(cue, true);
          trigger(cue);
          cue.nextAt = now + cue.every;
          continue;
        }
        aim(cue, false);
        reap(cue, now, false);
        if (cue.loop && !muted && now >= cue.nextAt) {
          trigger(cue);
          cue.nextAt = now + cue.every; // a long pause gives one repeat, not a burst
        } else if (!cue.loop && cue.shots.length === 0) {
          kill(cue); // a one-shot is done
        }
      }
    },

    dispose() {
      disposed = true;
      for (const cue of [...cues]) kill(cue);
    },
  };
}
