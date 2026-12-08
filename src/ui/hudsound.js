// The HUD's speaker button (top-left, beside the paw pill): mutes or unmutes all game audio, the same stored setting the M key flips
// (game/walkkeys.js toggleMuted). Inline SVG, no player text, no inline handler. The look is in hudtop.css; a pad has M and Settings.
import './hudtop.css';

const SPEAKER = '<path d="M3 9v6h4l5 4V5L7 9z" fill="currentColor"/>';
const SVG = (/** @type {string} */ inner) => `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">${SPEAKER}<path d="${inner}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
const ON = SVG('M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12'); // waves
const OFF = SVG('M16 9l5 6M21 9l-5 6'); // a slash

export const soundButtonHtml = () => `<button type="button" class="hud-sound" id="hud-sound" aria-pressed="true" aria-label="Sound on">${ON}</button>`;

/** Wires the button inside `root`. set(on): the sound is on (settings 'muted' turned round); onTap(fn): what a tap does (main.js hands it the M key's flip). */
export function bindSoundButton(/** @type {HTMLElement} */ root) {
  const el = /** @type {HTMLElement} */ (root.querySelector('#hud-sound'));
  let tap = /** @type {(() => void) | null} */ (null);
  el.addEventListener('click', () => tap?.());
  return {
    set(/** @type {boolean} */ on) {
      el.innerHTML = on ? ON : OFF;
      el.setAttribute('aria-pressed', String(on));
      el.setAttribute('aria-label', on ? 'Sound on' : 'Sound off');
    },
    onTap(/** @type {() => void} */ fn) { tap = fn; },
  };
}
