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
/** @typedef {import('../types/jobs.js').JobPoint} JobPoint */
/** @typedef {import('../types/jobs.js').JobKit} JobKit */

export const CUE_VOICES = ['mew', 'rattle', 'gull', 'bubble', 'squeak', 'call', 'chime', 'thump', 'snore', 'quack'];

/** @typedef {(node: AudioNode) => void} Track */
/** @typedef {{ ac: AudioContext, voice: string, pitch: number, at: { x: number, z: number }, loop: boolean, every: number, volume: number, loud: number, pan: StereoPannerNode, gain: GainNode, shots: { nodes: AudioNode[], end: number }[], nextAt: number, pending: boolean, dead: boolean }} Cue */
const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(hi, Math.max(lo, v));

// -1 hard left .. +1 hard right, 0 straight ahead or behind (or on top of us).
export function panFor(/** @type {{ x: number, z: number }} */ listener, /** @type {number} */ yaw, /** @type {JobPoint} */ at) {
  const dx = at.x - listener.x;
  const dz = at.z - listener.z;
  const d = Math.hypot(dx, dz);
  if (d < 1e-6) return 0;
  const rx = Math.cos(yaw);
  const rz = -Math.sin(yaw);
  return clamp((dx * rx + dz * rz) / d, -1, 1);
}

// 1 inside `near`, 0 beyond `far`, a smooth fall between.
export function gainFor(/** @type {number} */ dist, near = 3, far = 45) {
  if (!(dist > near)) return 1;
  if (dist >= far) return 0;
  const t = (dist - near) / (far - near);
  return (1 - t) * (1 - t);
}

const VOICE_LEN = 0.8; // seconds, the longest any voice runs

// Each voice builder gets (ac, out, t0, track) and returns its length in seconds.
function env(/** @type {AudioContext} */ ac, /** @type {AudioNode} */ out, /** @type {number} */ t0, /** @type {number} */ peak, /** @type {number} */ dur, attack = 0.02) {
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  g.connect(out);
  return g;
}

function osc(/** @type {AudioContext} */ ac, /** @type {Track} */ track, /** @type {OscillatorType} */ type, /** @type {number} */ f0, /** @type {number | null} */ f1, /** @type {number} */ t0, /** @type {number} */ dur, /** @type {AudioNode} */ dest) {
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

function noise(/** @type {AudioContext} */ ac, /** @type {Track} */ track, /** @type {number} */ t0, /** @type {number} */ dur, /** @type {AudioNode} */ dest) {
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

function band(/** @type {AudioContext} */ ac, /** @type {Track} */ track, /** @type {BiquadFilterType} */ type, /** @type {number} */ freq, /** @type {number} */ q, /** @type {AudioNode} */ dest) {
  const f = ac.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  f.connect(dest);
  track(f);
  return f;
}

// A vowel-ish animal note: saw -> bandpass -> envelope.
function vocal(/** @type {AudioContext} */ ac, /** @type {AudioNode} */ out, /** @type {number} */ t0, /** @type {Track} */ track, /** @type {{ f0: number, f1: number, f2: number, filt0: number, filt1: number, dur: number, amp: number, q?: number }} */ { f0, f1, f2, filt0, filt1, dur, amp, q = 4 }) {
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

/** @type {Record<string, (ac: AudioContext, out: AudioNode, t0: number, track: Track, pitch?: number) => number>} */
const VOICES = {
  // a small kitten: high and thin, short
  mew: (/** @type {AudioContext} */ ac, /** @type {AudioNode} */ out, /** @type {number} */ t0, /** @type {Track} */ track) => vocal(ac, out, t0, track, { f0: 760, f1: 1250, f2: 900, filt0: 1500, filt1: 2800, dur: 0.38, amp: 0.2, q: 5 }),
  // an adult cat calling: lower, longer
  call: (/** @type {AudioContext} */ ac, /** @type {AudioNode} */ out, /** @type {number} */ t0, /** @type {Track} */ track) => vocal(ac, out, t0, track, { f0: 380, f1: 560, f2: 330, filt0: 800, filt1: 1500, dur: 0.7, amp: 0.22 }),
  // a tin rattle: a quick burst of bright filtered noise, three shakes
  rattle: (/** @type {AudioContext} */ ac, /** @type {AudioNode} */ out, /** @type {number} */ t0, /** @type {Track} */ track) => {
    for (let i = 0; i < 4; i++) {
      const s = t0 + i * 0.09;
      const g = env(ac, out, s, 0.16, 0.07, 0.005);
      track(g);
      const hp = band(ac, track, 'highpass', 3200, 1, g);
      noise(ac, track, s, 0.07, hp);
    }
    return 0.4;
  },
  // a duck: two short nasal quacks, each falling
  quack: (/** @type {AudioContext} */ ac, /** @type {AudioNode} */ out, /** @type {number} */ t0, /** @type {Track} */ track) => {
    for (let i = 0; i < 2; i++) {
      vocal(ac, out, t0 + i * 0.22, track, { f0: 330, f1: 300, f2: 190, filt0: 1300, filt1: 850, dur: 0.17, amp: 0.24, q: 3 });
    }
    return 0.42;
  },
  // a gull: a rising then falling harsh cry, twice
  gull: (/** @type {AudioContext} */ ac, /** @type {AudioNode} */ out, /** @type {number} */ t0, /** @type {Track} */ track) => {
    for (let i = 0; i < 2; i++) {
      vocal(ac, out, t0 + i * 0.3, track, { f0: 900, f1: 1500, f2: 1000, filt0: 1800, filt1: 2600, dur: 0.26, amp: 0.13, q: 2 });
    }
    return 0.6;
  },
  // an underwater bubble-chime: soft sine blips swooping up
  bubble: (/** @type {AudioContext} */ ac, /** @type {AudioNode} */ out, /** @type {number} */ t0, /** @type {Track} */ track) => {
    [0, 0.14, 0.28].forEach((d, i) => {
      const dur = 0.16;
      const g = env(ac, out, t0 + d, 0.12, dur, 0.01);
      track(g);
      osc(ac, track, 'sine', 500 + i * 160, 900 + i * 260, t0 + d, dur, g);
    });
    return 0.5;
  },
  // a mouse squeak: very high, very short, twice
  squeak: (/** @type {AudioContext} */ ac, /** @type {AudioNode} */ out, /** @type {number} */ t0, /** @type {Track} */ track) => {
    [0, 0.16].forEach((d) => {
      const dur = 0.09;
      const g = env(ac, out, t0 + d, 0.1, dur, 0.01);
      track(g);
      osc(ac, track, 'sine', 2600, 3600, t0 + d, dur, g);
    });
    return 0.3;
  },
  // a sleeping animal's slow breath: a soft low swell of breathy noise over a faint rumble, one breath
  snore: (/** @type {AudioContext} */ ac, /** @type {AudioNode} */ out, /** @type {number} */ t0, /** @type {Track} */ track) => {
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
  thump: (/** @type {AudioContext} */ ac, /** @type {AudioNode} */ out, /** @type {number} */ t0, /** @type {Track} */ track) => {
    [0, 0.2].forEach((d) => {
      const dur = 0.12;
      const g = env(ac, out, t0 + d, 0.16, dur, 0.008);
      track(g);
      osc(ac, track, 'sine', 120, 70, t0 + d, dur, g);
    });
    return 0.35;
  },
  // a soft bell: a sine with a quiet octave-and-a-bit over it, long decay
  chime: (/** @type {AudioContext} */ ac, /** @type {AudioNode} */ out, /** @type {number} */ t0, /** @type {Track} */ track, p = 1) => {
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

function disconnectQuietly(/** @type {AudioNode} */ n) {
  try { n.disconnect(); } catch { /* already gone */ }
}

export function createCueSounds(/** @type {{ getContext?: () => AudioContext | null, getMaster?: () => AudioNode | null, isMuted?: () => boolean } | null | undefined} */ audio) {
  /** @type {Set<Cue>} */ const cues = new Set();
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

  function aim(/** @type {Cue} */ cue, /** @type {boolean} */ instant) {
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

  function trigger(/** @type {Cue} */ cue) {
    const t0 = cue.ac.currentTime;
    /** @type {AudioNode[]} */ const nodes = [];
    const track = (/** @type {AudioNode} */ n) => { nodes.push(n); };
    const len = Math.min(VOICES[cue.voice](cue.ac, cue.gain, t0, track, cue.pitch), VOICE_LEN);
    cue.shots.push({ nodes, end: t0 + len + 0.1 });
    /** @type {{ __ptHear?: (voice: string, pan: number, gain: number) => void }} */ (globalThis).__ptHear?.(cue.voice, last ? panFor(last.pos, last.yaw, cue.at) : 0, cue.volume * cue.loud * (last ? gainFor(Math.hypot(cue.at.x - last.pos.x, cue.at.z - last.pos.z)) : 1)); // the play-test harness's captions (src/playtestseam.js)
  }

  function reap(/** @type {Cue} */ cue, /** @type {number} */ now, /** @type {boolean} */ all) {
    cue.shots = cue.shots.filter((s) => {
      if (!all && s.end > now) return true;
      s.nodes.forEach((/** @type {AudioNode & { stop?: () => void }} */ n) => {
        if (all && typeof n.stop === 'function') { try { n.stop(); } catch { /* not started */ } }
        disconnectQuietly(n);
      });
      return false;
    });
  }

  function kill(/** @type {Cue} */ cue) {
    if (cue.dead) return;
    cue.dead = true;
    reap(cue, 0, true);
    disconnectQuietly(cue.gain);
    disconnectQuietly(cue.pan);
    cues.delete(cue);
  }

  return {
    play(/** @type {string} */ voice, /** @type {JobPoint} */ at, { loop = false, every = 2.5, volume = 1, pitch = 1 } = {}) { // pitch: only the chime has one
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
        setLoud(/** @type {number} */ k) { cue.loud = Math.max(0, Number(k) || 0); aim(cue, false); },
      };
    },

    update(/** @type {{ x: number, z: number }} */ listenerPos, /** @type {number} */ yaw) {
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
