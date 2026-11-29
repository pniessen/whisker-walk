// Treehouse beauty pass 17 adds glowNote (two soft pings when she comes close to the glowing mushrooms).
// Treehouse beauty pass 16: four small optional sounds (a woodpecker's tapping, an acorn's tok, leaves in a gust, a rope's creak). Each is silent when the walk's audio is absent or muted, takes one of the
// shared transient voices (treehousecaps.takeVoice, at most four at once) and is quiet. Nothing is made until one is asked for.
import { takeVoice } from './treehousecaps.js';

const ctxOf = (audio) => (!audio || typeof audio.getContext !== 'function' || audio.isMuted?.() ? null : audio.getContext() ?? null);
const out = (audio, ac) => audio.getMaster?.() ?? ac.destination;
const env = (g, at, peak, up, dur) => { g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + up); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); };

/** a woodpecker's burst: n dry quick knocks */
export function tapNote(audio, k = 0, n = 6) {
  const ac = ctxOf(audio); if (!ac || !ac.createOscillator || !takeVoice(ac.currentTime, 0.7)) return false;
  for (let i = 0; i < n; i++) {
    const at = ac.currentTime + i * 0.065; const o = ac.createOscillator(); const f = ac.createBiquadFilter(); const g = ac.createGain();
    o.type = 'square'; o.frequency.setValueAtTime(1500 + 70 * (k % 3), at); f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 3; env(g, at, 0.011, 0.004, 0.035);
    o.connect(f); f.connect(g); g.connect(out(audio, ac)); o.start(at); o.stop(at + 0.045);
  }
  return true;
}
/** an acorn on a plank: one small wooden tok, and a smaller one */
export function tokNote(audio, k = 0) {
  const ac = ctxOf(audio); if (!ac || !ac.createOscillator || !takeVoice(ac.currentTime, 0.5)) return false;
  for (let i = 0; i < 2; i++) {
    const at = ac.currentTime + i * 0.26; const o = ac.createOscillator(); const g = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime((560 + 30 * (k % 3)) * (1 - 0.15 * i), at); o.frequency.exponentialRampToValueAtTime(300, at + 0.07); env(g, at, 0.03 * (1 - 0.5 * i), 0.004, 0.09);
    o.connect(g); g.connect(out(audio, ac)); o.start(at); o.stop(at + 0.11);
  }
  return true;
}
/** leaves in a gust: a soft band of hush that swells and passes */
export function rustleNote(audio) {
  const ac = ctxOf(audio); if (!ac || !ac.createBuffer || !ac.createBufferSource || !takeVoice(ac.currentTime, 1.6)) return false;
  const len = Math.floor(ac.sampleRate * 1.5); const buf = ac.createBuffer(1, len, ac.sampleRate); const d = buf.getChannelData(0); let s = 1; for (let i = 0; i < len; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823 - 1; }
  const src = ac.createBufferSource(); const f = ac.createBiquadFilter(); const g = ac.createGain(); src.buffer = buf; f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 0.8;
  const at = ac.currentTime; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.012, at + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, at + 1.5);
  src.connect(f); f.connect(g); g.connect(out(audio, ac)); src.start(at); src.stop(at + 1.5);
  return true;
}
/** a rope bridge easing under her: a low slow creak that wanders */
export function ropeNote(audio, k = 0) {
  const ac = ctxOf(audio); if (!ac || !ac.createOscillator || !takeVoice(ac.currentTime, 0.9)) return false;
  const at = ac.currentTime; const o = ac.createOscillator(); const f = ac.createBiquadFilter(); const g = ac.createGain(); const b = k % 2 ? 176 : 205;
  o.type = 'sawtooth'; o.frequency.setValueAtTime(b, at); o.frequency.linearRampToValueAtTime(b * 1.18, at + 0.3); o.frequency.linearRampToValueAtTime(b * 0.9, at + 0.75);
  f.type = 'lowpass'; f.frequency.value = 380; f.Q.value = 4; env(g, at, 0.007, 0.12, 0.8);
  o.connect(f); f.connect(g); g.connect(out(audio, ac)); o.start(at); o.stop(at + 0.85);
  return true;
}
/** the glowing mushrooms notice her: two small soft pings, a third apart */
export function glowNote(audio, k = 0) {
  const ac = ctxOf(audio); if (!ac || !ac.createOscillator || !takeVoice(ac.currentTime, 0.7)) return false;
  for (let i = 0; i < 2; i++) {
    const at = ac.currentTime + i * 0.16; const o = ac.createOscillator(); const g = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime((i ? 1318 : 988) * (1 + 0.03 * (k % 3)), at); env(g, at, 0.008, 0.01, 0.3);
    o.connect(g); g.connect(out(audio, ac)); o.start(at); o.stop(at + 0.34);
  }
  return true;
}
