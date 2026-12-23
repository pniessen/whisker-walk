// LIVELY WORLDS: THE PLAYTHINGS' SOUNDS. Soft tones made in code on the game's own AudioContext, into its master (Skyreach's way, world/skyreachsound.js):
// nothing is made until a sound is due, silent while muted, a suspended or closed context plays nothing, and anything that throws silences the rest of the walk.
// Never two loud at once: a sound that starts while another is still ringing plays at a third of its loudness, and a third one on top is skipped.
// No sample, no randomness, no clock of its own.

/** @typedef {{ type?: OscillatorType, f: number, to?: number, at?: number, dur: number, gain: number, attack?: number }} Tone */
/** @typedef {{ getContext: () => AudioContext | null, getMaster: () => AudioNode, isMuted?: () => boolean }} AudioLike */

/** The notes a tuned thing plays, low to high (a major pentatonic: any two sound well together). */
export const SCALE = Object.freeze([392, 440, 523, 587, 659, 784, 880, 1047]);

const tri = /** @type {OscillatorType} */ ('triangle'), sine = /** @type {OscillatorType} */ ('sine');
const ring = (/** @type {number} */ f, /** @type {number} */ at, /** @type {number} */ gain) => /** @type {Tone[]} */ ([
  { f, at, dur: 1.4, gain, attack: 0.005 }, { f: f * 2, at, dur: 0.8, gain: gain * 0.4, attack: 0.005 }, { f: f * 2.67, at, dur: 0.35, gain: gain * 0.2, attack: 0.005 },
]);
const pluck = (/** @type {number} */ f, /** @type {number} */ at, gain = 0.035) => /** @type {Tone[]} */ ([{ f, at, dur: 0.6, gain, attack: 0.005 }, { f: f * 2, at, dur: 0.3, gain: gain * 0.35, attack: 0.005 }]);
const run = (/** @type {number[]} */ fs, /** @type {number} */ gap, /** @type {number} */ dur, /** @type {number} */ gain, type = tri) =>
  fs.map((f, i) => /** @type {Tone} */ ({ type, f, at: i * gap, dur, gain, attack: 0.01 }));

/** Each sound's tones. The bell's are Skyreach's bell, a little softer; the rest are short and low in gain (0.012 to 0.05). */
export const PLAY_SOUNDS = Object.freeze({
  bell: ring(784, 0, 0.05),
  bell2: [...ring(784, 0, 0.045), ...ring(988, 0.35, 0.04)],
  bell3: [...ring(659, 0, 0.04), ...ring(784, 0.3, 0.04), ...ring(1047, 0.6, 0.04)],
  chimes: run([1319, 1568, 1175, 1760, 1397], 0.09, 0.9, 0.022, sine),
  chimes2: run([1568, 1319, 1760, 1175, 1568, 2093, 1397], 0.06, 1.1, 0.02, sine),
  tinkle: run([2093], 0, 1.2, 0.02, sine),
  thump: [{ type: sine, f: 110, to: 55, dur: 0.35, gain: 0.06, attack: 0.004 }, { type: tri, f: 220, to: 120, dur: 0.12, gain: 0.02, attack: 0.002 }],
  thump2: [{ type: sine, f: 110, to: 55, dur: 0.3, gain: 0.055, attack: 0.004 }, { type: sine, f: 150, to: 70, at: 0.18, dur: 0.3, gain: 0.05, attack: 0.004 }],
  roll: run([120, 130, 120, 140, 125, 150], 0.07, 0.18, 0.04, sine),
  splash: [{ type: sine, f: 900, to: 300, dur: 0.25, gain: 0.03, attack: 0.01 }, { type: sine, f: 1300, to: 500, at: 0.08, dur: 0.22, gain: 0.02, attack: 0.01 }, { type: sine, f: 700, to: 260, at: 0.16, dur: 0.3, gain: 0.025, attack: 0.01 }],
  gurgle: run([300, 420, 360, 480], 0.08, 0.14, 0.025, sine),
  whirr: [{ type: tri, f: 180, to: 420, dur: 1.2, gain: 0.025, attack: 0.3 }],
  creak: [{ type: tri, f: 260, to: 200, dur: 0.4, gain: 0.025, attack: 0.05 }, { type: tri, f: 230, to: 300, at: 0.45, dur: 0.35, gain: 0.02, attack: 0.05 }],
  boing: [{ type: sine, f: 200, to: 520, dur: 0.25, gain: 0.045, attack: 0.005 }, { type: sine, f: 520, to: 300, at: 0.22, dur: 0.3, gain: 0.03, attack: 0.01 }],
  rustle: run([2400, 2900, 2200, 3100, 2600, 2000], 0.035, 0.08, 0.012, tri),
  pop: [{ type: sine, f: 500, to: 1200, dur: 0.12, gain: 0.04, attack: 0.005 }, ...run([1047, 1319, 1568], 0.08, 0.4, 0.03)],
  thunk: [{ type: sine, f: 160, to: 90, dur: 0.18, gain: 0.04, attack: 0.004 }],
  glow: [{ type: sine, f: 330, to: 660, dur: 0.9, gain: 0.03, attack: 0.3 }, { type: tri, f: 990, at: 0.5, dur: 0.8, gain: 0.015, attack: 0.1 }],
  dim: [{ type: sine, f: 660, to: 330, dur: 0.6, gain: 0.025, attack: 0.05 }],
  whoosh: [{ type: sine, f: 250, to: 600, dur: 0.9, gain: 0.03, attack: 0.3 }],
  swoop: [{ type: sine, f: 700, to: 260, dur: 0.6, gain: 0.03, attack: 0.1 }, { type: sine, f: 260, to: 800, at: 0.6, dur: 0.6, gain: 0.03, attack: 0.1 }],
  look: run([523, 784], 0.15, 0.5, 0.03),
  lift: run([392, 440, 523, 587], 0.15, 0.25, 0.025),
  lower: run([587, 523, 440, 392], 0.15, 0.25, 0.025),
  seesaw: run([523, 392, 523, 392], 0.3, 0.35, 0.03),
  duet: run([523, 659, 784, 1047], 0.12, 0.9, 0.025),
  ...Object.fromEntries(SCALE.map((f, i) => [`note${i}`, pluck(f, 0)])),
});

/** A tune as one sound (so the never-three-at-once rule counts it once): SCALE's notes by index, `gap` seconds apart (0 for a chord). */
export const tune = (/** @type {number[]} */ notes, /** @type {number} */ gap) => notes.flatMap((n, i) => pluck(SCALE[Math.max(0, Math.min(SCALE.length - 1, n))], i * gap, gap ? 0.035 : 0.022));

/** @typedef {keyof typeof PLAY_SOUNDS} SoundName */

/** One player for a world's playthings. `play(name)` gives true when it sounded. */
export function createPlaySound(/** @type {AudioLike | null | undefined} */ audio) {
  let dead = false;
  let busyUntil = 0; // the context's time when the last full-loudness sound stops ringing
  let softUntil = 0; // and when the quieter one on top of it stops
  const live = new Set();

  function play(/** @type {SoundName | string | Tone[]} */ name) {
    const tones = Array.isArray(name) ? name : /** @type {Tone[] | undefined} */ (/** @type {Record<string, Tone[]>} */ (PLAY_SOUNDS)[name]);
    if (dead || !tones || !audio || audio.isMuted?.() !== false) return false;
    try {
      const c = audio.getContext();
      if (!c || c.state === 'suspended' || c.state === 'closed') return false;
      const now = c.currentTime;
      if (now < busyUntil && now < softUntil) return false; // two already ringing: never a third
      const quiet = now < busyUntil ? 1 / 3 : 1;
      const end = now + Math.max(...tones.map((t) => (t.at ?? 0) + t.dur)) * 0.6; // the loud part of a sound is its first 60%
      if (quiet < 1) softUntil = end; else busyUntil = end;
      const master = audio.getMaster();
      for (const { type = 'sine', f, to = f, at = 0, dur, gain, attack = 0.02 } of tones) {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = type;
        const t0 = now + at;
        osc.frequency.setValueAtTime(f, t0);
        if (to !== f) osc.frequency.linearRampToValueAtTime(to, t0 + dur);
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime(gain * quiet, t0 + attack);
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
