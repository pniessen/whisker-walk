// Theme song on the start screen (the first tap plays it; behind ?theme=1). Slice 1: boot shim.
// Resumes audio context on first gesture, loads music2live, and queues the theme cue 250 ms later.
// A walk starting cancels the pending cue if it has not fired yet.
import { note } from '../diagnostics.js';
import { themeCue } from '../music.js';

let themeTimer = /** @type {ReturnType<typeof setTimeout> | null} */ (null);

export function setupThemeStart(/** @type {{ audio: ReturnType<typeof import('../audio.js').createAudio> }} */ { audio }) {
  const onFirstGesture = async () => {
    document.removeEventListener('pointerdown', onFirstGesture);
    document.removeEventListener('keydown', onFirstGesture);
    document.removeEventListener('gamepaddown', onFirstGesture);

    const ctx = audio.getContext();
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume?.();
      } catch (err) {
        note('audio', err);
        return;
      }
    }

    try {
      await import('../music2live.js');
      themeTimer = setTimeout(() => {
        themeTimer = null;
        themeCue('menu');
      }, 250);
    } catch (err) {
      note('audio', err);
    }
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('pointerdown', onFirstGesture, true);
    document.addEventListener('keydown', onFirstGesture, true);
    document.addEventListener('gamepaddown', onFirstGesture, true);
  }
}

export function cancelThemeCue() {
  if (themeTimer) {
    clearTimeout(themeTimer);
    themeTimer = null;
  }
}
