// The pause card's Sound / Music switches and View chips (moved out of walk.js, which may only shrink; walk.js re-exports the names).
import { settingsSwitchHtml } from '../ui/screencards.js';

// The switches' state from settings: Sound is "Mute all sound" turned round,
// Music is on while the music volume is above 0; `zoom` is the camera's step.
// null (no switches) without a settings store.
/** @param {Pick<ReturnType<typeof import('../settings.js').createSettings>, 'get'> | null | undefined} settings */
export function pauseSoundOf(settings) {
  if (typeof settings?.get !== 'function') return null;
  return { sound: !settings.get('muted'), music: settings.get('musicVolume') > 0, zoom: settings.get('cameraZoom') };
}
export const PAUSE_SOUND_ID = 'pause-sound';
export const PAUSE_MUSIC_ID = 'pause-music';
// The View chips: one button a step, close to far (camzoom.js ZOOM_STEPS).
export const VIEW_WORDS = Object.freeze(['Close', 'Middle', 'Far', 'Farther']);
export const PAUSE_VIEW_CLASS = 'pause-view-chip';
/** @param {{ sound: unknown, music: unknown }} sound @param {{ step: number, max: number } | null | undefined} view */
export function pauseSoundHtml(sound, view) {
  return `
      <div class="pause-sound">${settingsSwitchHtml(PAUSE_SOUND_ID, !!sound.sound, '🔊 Sound')}${settingsSwitchHtml(PAUSE_MUSIC_ID, !!sound.music, '🎵 Music')}</div>${view ? pauseViewHtml(view) : ''}`;
}
/** @param {{ step: number, max: number }} view */
export function pauseViewHtml({ step, max }) {
  const chips = VIEW_WORDS.map((w, i) => `<button type="button" class="${PAUSE_VIEW_CLASS}" data-view-step="${i}" aria-pressed="${i === step}"${i > max ? ' disabled' : ''}>${w}</button>`).join('');
  return `
      <div class="pause-view" role="group" aria-label="View"><span class="pause-view-label">👀 View</span><div class="pause-view-chips">${chips}</div></div>`;
}
