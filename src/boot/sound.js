// Sound at start-up: the generative music and the sampled pet voices, lifted out of init() in main.js.
// Pure move, same order and same calls.

import { createMusic, hooks } from '../music.js';
import { createSamples } from '../samples.js';
import { note } from '../diagnostics.js';

/** @typedef {ReturnType<typeof import('../audio.js').createAudio>} Audio */
/** @param {{ audio: Audio, initialMusicVolume?: number, initialMuted?: boolean }} d */
export function createSound(d) {
  const { audio, initialMusicVolume, initialMuted } = d;
  // Generative lofi music (Task 7.3): its own gain node, connected to the
  // shared master bus via audio.getMaster() — that bus covers volume
  // scaling for free (audio.setVolume() writes master.gain.value), but NOT
  // mute (audio.setMuted() only gates its own tone()/vocal() calls, it never
  // touches master.gain) — so applySettings() below also pushes
  // music.setMuted() to silence the generative music. See music.js's
  // file-header comment for the full story.
  const music = createMusic(() => audio.getContext(), () => audio.getMaster());
  audio.setVoiceHook?.(() => music.duck()); if (/[?&]music2=1/.test(location.search) || /[?&]theme=1/.test(location.search)) import('../music2live.js').then((m) => m.install({ audio: /** @type {never} */ (audio), music, getCtx: () => audio.getContext(), getMaster: () => audio.getMaster(), hooks, vol: initialMusicVolume ?? 1, mute: initialMuted ?? false }), (err) => { note('audio', err); return undefined; });
  // Sampled pet voices: created AFTER audio so its decode hook can reach
  // audio.getContext(). Loads public/sounds/manifest.json and lazily
  // decodes every listed file; decodeAudioData works without a user gesture
  // in modern browsers (only starting playback needs one), so kicking this
  // off immediately at boot — while the AudioContext may still be
  // suspended — is safe. Until a family recording decodes successfully,
  // samples.has() stays false and catVoice/applyRemoteEvent fall through to
  // the synth voice, so an empty manifest is behavior-identical to no
  // samples module at all.
  const samples = createSamples(import.meta.env.BASE_URL, {
    decode: (/** @type {ArrayBuffer} */ arrayBuf) => audio.getContext().decodeAudioData(arrayBuf),
    playBuffer: (/** @type {Parameters<Audio['playBuffer']>[0]} */ buf, /** @type {Parameters<Audio['playBuffer']>[1]} */ opts) => audio.playBuffer(buf, opts),
  });
  return { music, samples };
}
