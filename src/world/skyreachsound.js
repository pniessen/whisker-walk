// Skyreach's sounds (slice 3): a few soft tones on the game's own AudioContext into its master, the Moon's way (world/moonsound.js): nothing is made and the context is
// never asked for until a call is due, silent while muted, a suspended or closed context plays nothing, and anything that throws silences the rest of the walk.
// No sample, no randomness, no clock of its own.

/** @typedef {{ type?: OscillatorType, f: number, to?: number, at?: number, dur: number, gain: number, attack?: number }} Tone */

const chord = (/** @type {number[]} */ fs, /** @type {number} */ gap, /** @type {number} */ dur, /** @type {number} */ gain) =>
  fs.map((f, i) => /** @type {Tone} */ ({ type: 'triangle', f, at: i * gap, dur, gain, attack: 0.03 }));

/** Each call's tones. A flower's chime climbs with how many she has. */
export const SKY_SOUNDS = Object.freeze({
  flower1: chord([523, 659], 0.1, 0.45, 0.045),
  flower2: chord([587, 740], 0.1, 0.45, 0.045),
  flower3: chord([659, 831, 988], 0.1, 0.6, 0.045),
  hello: [{ type: /** @type {OscillatorType} */ ('sine'), f: 700, to: 1050, dur: 0.18, gain: 0.04 }, { type: /** @type {OscillatorType} */ ('sine'), f: 900, to: 780, at: 0.2, dur: 0.2, gain: 0.035 }],
  bell: [{ f: 784, dur: 1.6, gain: 0.06, attack: 0.005 }, { f: 1568, dur: 0.9, gain: 0.025, attack: 0.005 }, { f: 2093, dur: 0.4, gain: 0.012, attack: 0.005 }],
  rainbow: chord([523, 659, 784, 1047, 1319, 1568], 0.18, 0.9, 0.035),
  whoosh: [{ type: /** @type {OscillatorType} */ ('sine'), f: 220, to: 520, dur: 1.6, gain: 0.04, attack: 0.5 }, { type: /** @type {OscillatorType} */ ('triangle'), f: 330, to: 660, at: 0.3, dur: 1.4, gain: 0.02, attack: 0.5 }],
  land: chord([659, 523], 0.12, 0.4, 0.04),
  purr: [{ type: /** @type {OscillatorType} */ ('triangle'), f: 90, to: 80, dur: 0.9, gain: 0.05, attack: 0.2 }],
});

/** @param {{ getContext: () => AudioContext | null, getMaster: () => AudioNode, isMuted?: () => boolean } | null | undefined} audio */
export function createSkySound(audio) {
  let dead = false;
  const live = new Set();

  /** @param {keyof typeof SKY_SOUNDS} name */
  function play(name) {
    if (dead || !audio || audio.isMuted?.() !== false) return false;
    try {
      const c = audio.getContext();
      if (!c || c.state === 'suspended' || c.state === 'closed') return false;
      const master = audio.getMaster();
      for (const { type = 'sine', f, to = f, at = 0, dur, gain, attack = 0.02 } of /** @type {Tone[]} */ (SKY_SOUNDS[name])) {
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
