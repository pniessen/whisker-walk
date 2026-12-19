// The Great Wall's sounds (slice 2): a few soft tones on the game's own AudioContext into its master, Skyreach's way (world/skyreachsound.js): nothing is made and the context is never asked
// for until a call is due, silent while muted, a suspended or closed context plays nothing, and anything that throws silences the rest of the walk. No sample, no randomness, no clock.

/** @typedef {{ type?: OscillatorType, f: number, to?: number, at?: number, dur: number, gain: number, attack?: number }} Tone */

const chord = (/** @type {number[]} */ fs, /** @type {number} */ gap, /** @type {number} */ dur, /** @type {number} */ gain) =>
  fs.map((f, i) => /** @type {Tone} */ ({ type: 'triangle', f, at: i * gap, dur, gain, attack: 0.03 }));
const tri = /** @type {OscillatorType} */ ('triangle');
const sine = /** @type {OscillatorType} */ ('sine');

/** Each call's tones. The beacon whooshes up and crackles; a lamp is a soft pluck that climbs with its place; the finale's bell is low and long, once. */
export const WALL_SOUNDS = Object.freeze({
  beacon: [{ type: sine, f: 180, to: 520, dur: 0.9, gain: 0.05, attack: 0.25 }, { type: tri, f: 392, at: 0.3, dur: 0.8, gain: 0.04, attack: 0.05 }, { type: tri, f: 587, at: 0.5, dur: 0.8, gain: 0.03, attack: 0.05 }],
  lamp0: [{ type: tri, f: 659, dur: 0.35, gain: 0.02, attack: 0.01 }],
  lamp1: [{ type: tri, f: 740, dur: 0.35, gain: 0.02, attack: 0.01 }],
  lamp2: [{ type: tri, f: 831, dur: 0.35, gain: 0.02, attack: 0.01 }],
  bell: [{ f: 262, dur: 3.2, gain: 0.07, attack: 0.005 }, { f: 523, dur: 2.2, gain: 0.03, attack: 0.005 }, { f: 785, dur: 1.4, gain: 0.014, attack: 0.005 }, { f: 1046, dur: 0.8, gain: 0.008, attack: 0.005 }],
  scroll: chord([440, 587], 0.07, 0.25, 0.03),
  put: [{ type: tri, f: 220, to: 160, dur: 0.18, gain: 0.05, attack: 0.005 }, { type: tri, f: 330, at: 0.09, dur: 0.2, gain: 0.03, attack: 0.005 }],
  delivered: chord([523, 659, 784, 1047], 0.12, 0.7, 0.04),
  gate: [{ type: tri, f: 196, dur: 0.22, gain: 0.05, attack: 0.01 }, { type: tri, f: 147, at: 0.16, dur: 0.3, gain: 0.05, attack: 0.01 }],
  gateup: [{ type: sine, f: 130, to: 260, dur: 0.9, gain: 0.04, attack: 0.2 }, { type: tri, f: 392, at: 0.6, dur: 0.4, gain: 0.03, attack: 0.02 }],
  hello: [{ type: sine, f: 1200, to: 1700, dur: 0.07, gain: 0.03 }, { type: sine, f: 1500, to: 1100, at: 0.09, dur: 0.08, gain: 0.03 }, { type: sine, f: 1300, to: 1800, at: 0.2, dur: 0.07, gain: 0.025 }],
  chimes: chord([1047, 1319, 1568, 1976, 1760], 0.16, 1.1, 0.02),
  wind: [{ type: sine, f: 150, to: 240, dur: 2.4, gain: 0.014, attack: 1.0 }, { type: sine, f: 190, to: 130, at: 0.5, dur: 2.4, gain: 0.01, attack: 1.0 }],
});

/** @param {{ getContext: () => AudioContext | null, getMaster: () => AudioNode, isMuted?: () => boolean } | null | undefined} audio */
export function createWallSound(audio) {
  let dead = false;
  const live = new Set();

  /** @param {keyof typeof WALL_SOUNDS} name */
  function play(name) {
    if (dead || !audio || audio.isMuted?.() !== false) return false;
    try {
      const c = audio.getContext();
      if (!c || c.state === 'suspended' || c.state === 'closed') return false;
      const master = audio.getMaster();
      for (const { type = 'sine', f, to = f, at = 0, dur, gain, attack = 0.02 } of /** @type {Tone[]} */ (WALL_SOUNDS[name])) {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = type;
        const t0 = c.currentTime + at;
        osc.frequency.setValueAtTime(f, t0);
        if (to !== f) osc.frequency.linearRampToValueAtTime(to, t0 + dur);
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime(gain, t0 + attack);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
        osc.connect(g).connect(master);
        osc.start(t0);
        osc.stop(t0 + dur + 0.05);
        live.add(osc);
        osc.onended = () => { live.delete(osc); try { osc.disconnect(); g.disconnect(); } catch { /* gone */ } };
      }
      return true;
    } catch {
      dead = true;
      return false;
    }
  }

  return {
    play,
    dispose() {
      dead = true;
      for (const n of live) { try { n.stop?.(); n.disconnect?.(); } catch { /* already gone */ } }
      live.clear();
    },
  };
}
