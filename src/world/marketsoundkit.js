// =============================================================================
// THE MARKET'S SOUND KIT (split out of marketsound.js): the game's context and
// master asked for once, one tone, the noise buffer, the chatter's murmur, the
// coo and the chirp, and the list of what is sounding. createSoundKit(audio)
// holds that state; createMarketSound (marketsound.js) schedules with it.
// =============================================================================
import { hash01 } from './warehouselook.js';
import { CALLS } from './roofssound.js';
import { MARKET_SOUND_SALT, CHATTER, STALL_N, NOISE_S, QUIET, FLOOR, HUSH } from './marketsoundconfig.js';

/** @typedef {import('./marketsoundconfig.js').MarketAudio} MarketAudio */
/** @typedef {import('./marketsoundconfig.js').Sounding} Sounding */
/** @typedef {import('./marketsoundconfig.js').Call} Call */

/** @param {MarketAudio} audio */
export function createSoundKit(audio) {
  let ac = /** @type {AudioContext | null} */ (null);
  let master = /** @type {GainNode | null} */ (null);
  let noise = /** @type {AudioBuffer | null} */ (null);
  let broken = false;
  const sounding = /** @type {Sounding[]} */ ([]); // { osc, g, end } in the context's time (osc: an oscillator or a buffer source)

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

  return { sounding, muted, hush, bus, tone, withBus, noiseBuffer, letGo, murmur, coo, chirp, getMaster: () => master };
}
