// TRIAL ONLY (docs/trials/chick-hop.md): a voice for each of the chick's answers, so a reason can be heard as well as
// seen. Synth notes on the game's own audio bus; in this folder so that no build carries them.

// One note: [starts at s, from Hz, to Hz, lasts s, wave, gain]. Timed to gesturePose (chicksim.js).
/** @typedef {[number, number, number, number, OscillatorType, number]} Note */
export const SOUNDS = /** @type {{ here: Note[], gap: Note[], water: Note[], wood: Note[], lost: Note[] }} */ (Object.freeze({
  // bright: three rising chirps, one for each bounce
  here: [[0, 2400, 3600, 0.12, 'sine', 0.05], [0.45, 2600, 3900, 0.12, 'sine', 0.05], [0.9, 2800, 4200, 0.16, 'sine', 0.05]],
  // a whistle up as it runs, a quick wobble while it teeters, a slide down as it hops back
  gap: [[0.05, 700, 1800, 0.5, 'triangle', 0.05],
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => [0.62 + i * 0.12, i % 2 ? 1400 : 1900, i % 2 ? 1400 : 1900, 0.1, 'triangle', 0.045]),
    [1.62, 1700, 500, 0.4, 'triangle', 0.05]],
  // three drips as its beak touches, then a fast shiver while it shakes
  water: [[0.2, 300, 950, 0.09, 'sine', 0.09], [0.34, 340, 1100, 0.09, 'sine', 0.09], [0.48, 380, 1250, 0.09, 'sine', 0.09],
    ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => [1.05 + i * 0.09, 2200, 1900, 0.045, 'sine', 0.035])],
  // a hollow knock when it hits, then two cross low cheeps
  wood: [[0.5, 190, 80, 0.14, 'square', 0.12], [0.62, 150, 70, 0.1, 'square', 0.07], [1.75, 950, 600, 0.18, 'sawtooth', 0.035], [2.05, 950, 600, 0.18, 'sawtooth', 0.035]],
  // two long, sad, falling calls
  lost: [[0.15, 3000, 1400, 0.65, 'sine', 0.05], [1.35, 3000, 1200, 0.8, 'sine', 0.05]],
}));

// Plays one; returns a function that cuts it off. `audio` is the game's (src/audio.js): muted there is muted here.
export function playSound(audio, /** @type {string} */ kind) {
  const notes = SOUNDS[/** @type {keyof typeof SOUNDS} */ (kind)] ?? [];
  if (!audio || audio.isMuted()) return () => {};
  const ac = audio.getContext(), out = audio.getMaster(), t0 = ac.currentTime;
  const playing = notes.map(([at, from, to, len, wave, gain]) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(from, t0 + at);
    o.frequency.exponentialRampToValueAtTime(to, t0 + at + len);
    g.gain.setValueAtTime(0.0001, t0 + at);
    g.gain.exponentialRampToValueAtTime(gain, t0 + at + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len);
    o.connect(g).connect(out);
    o.start(t0 + at);
    o.stop(t0 + at + len + 0.02);
    return o;
  });
  return () => { for (const o of playing) try { o.stop(); } catch { /* already over */ } };
}
