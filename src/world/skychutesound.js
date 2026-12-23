// Skyreach's parachute and toy sounds (off with ?skychute=0): soft tones made in code on the game's own AudioContext into its master, Skyreach's own way
// (world/skyreachsound.js): nothing is made until a call is due, silent while muted, a suspended or closed context plays nothing, and anything that throws
// silences the rest of the walk. No sample, no randomness, no clock of its own. Every sound is soft and high: nothing sounds like a fall or a crash.

/** @typedef {{ type?: OscillatorType, f: number, to?: number, at?: number, dur: number, gain: number, attack?: number }} Tone */

const tri = /** @type {OscillatorType} */ ('triangle'), sine = /** @type {OscillatorType} */ ('sine');
const chord = (/** @type {number[]} */ fs, /** @type {number} */ gap, /** @type {number} */ dur, /** @type {number} */ gain) =>
  fs.map((f, i) => /** @type {Tone} */ ({ type: tri, f, at: i * gap, dur, gain, attack: 0.02 }));
// a pentatonic run, so any order of strings, drums or rings sounds friendly
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319];

/** Each call's tones. */
export const CHUTE_SOUNDS = Object.freeze({
  pop: [{ type: sine, f: 300, to: 640, dur: 0.16, gain: 0.06, attack: 0.01 }, { type: tri, f: 880, to: 990, at: 0.08, dur: 0.35, gain: 0.03 }],
  swoop: [{ type: sine, f: 520, to: 360, dur: 0.5, gain: 0.03, attack: 0.08 }],
  open: [{ type: sine, f: 420, to: 620, dur: 0.25, gain: 0.04, attack: 0.02 }],
  whoosh: [{ type: sine, f: 240, to: 560, dur: 1.8, gain: 0.035, attack: 0.5 }, { type: tri, f: 360, to: 720, at: 0.4, dur: 1.4, gain: 0.018, attack: 0.5 }],
  buckle: chord([659, 988], 0.07, 0.25, 0.04),
  land: chord([784, 659, 523], 0.1, 0.45, 0.04),
  puff: chord([523, 659, 784, 1047], 0.08, 0.7, 0.035),
  rings: chord([523, 659, 784, 1047, 1319, 1568], 0.12, 0.9, 0.03),
  bubble: [{ type: sine, f: 700, to: 1100, dur: 0.12, gain: 0.03 }, { type: sine, f: 900, to: 1400, at: 0.14, dur: 0.1, gain: 0.025 }],
  vane: [{ type: tri, f: 330, to: 392, dur: 0.4, gain: 0.03, attack: 0.05 }],
  whirr: [{ type: sine, f: 600, to: 760, dur: 0.3, gain: 0.015, attack: 0.08 }],
  ring: SCALE.slice(0, 6).map((f) => /** @type {Tone[]} */ ([{ type: tri, f, dur: 0.8, gain: 0.04, attack: 0.005 }, { type: sine, f: f * 2, dur: 0.5, gain: 0.012, attack: 0.005 }])),
  string: SCALE.map((f) => /** @type {Tone[]} */ ([{ type: tri, f, dur: 1.1, gain: 0.035, attack: 0.004 }])),
  drum: [392, 494, 587].map((f) => /** @type {Tone[]} */ ([{ type: sine, f: f * 0.5, to: f * 0.45, dur: 0.35, gain: 0.07, attack: 0.005 }, { type: tri, f, dur: 0.25, gain: 0.025, attack: 0.005 }])),
});

/** @typedef {'pop' | 'swoop' | 'open' | 'whoosh' | 'buckle' | 'land' | 'puff' | 'rings' | 'bubble' | 'vane' | 'whirr'} One */
/** @typedef {'ring' | 'string' | 'drum'} Many */

/** @param {{ getContext: () => AudioContext | null, getMaster: () => AudioNode, isMuted?: () => boolean } | null | undefined} audio */
export function createChuteSound(audio) {
  let dead = false;
  const live = new Set();

  /** @param {One | Many} name @param {number} [i] which ring, string or drum */
  function play(name, i = 0) {
    if (dead || !audio || audio.isMuted?.() !== false) return false;
    const set = CHUTE_SOUNDS[name];
    const tones = /** @type {Tone[]} */ (name === 'ring' || name === 'string' || name === 'drum' ? /** @type {Tone[][]} */ (set)[Math.max(0, Math.min(/** @type {Tone[][]} */ (set).length - 1, i | 0))] : set);
    try {
      const c = audio.getContext();
      if (!c || c.state === 'suspended' || c.state === 'closed') return false;
      const master = audio.getMaster();
      for (const { type = 'sine', f, to = f, at = 0, dur, gain, attack = 0.02 } of tones) {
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
      for (const o of live) { try { o.stop(); o.disconnect(); } catch { /* gone */ } }
      live.clear();
      dead = true;
    },
  };
}
