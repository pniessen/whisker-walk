// The round buttons on the world map: zoom in and out, look from higher or lower, and back to the cat. Each press is the same
// intent the keys send (gestures.js keyIntent), one step; held, it repeats. A button greys out (aria-disabled) at the
// camera's limit; the tilt pair goes away where the style locks the tilt (the board). They stand inside the map's own box and
// keep every pointer to themselves, so a press never walks the cat or taps the map. A touch answers too (the Board's replayed
// fingers send touch events, not pointer events), and `sound` (the Board's table) clicks on each step that moves.
import { escapeHtml } from '../escapehtml.js';
import { addPhrases, phrase } from '../clanphrases.js';
import { LINES } from './words.js';
import { keyIntent } from './gestures.js';
import './controls.css';

addPhrases(LINES); // the button labels' words join the table with the module that shows them (not only via views.js)

export const HOLD_MS = 350; // held this long, it begins to repeat
export const REPEAT_MS = 165; // about 6 steps a second

const BUTTONS = Object.freeze([
  { name: 'back', key: 'Home', label: () => phrase('wwm.back') },
  { name: 'in', key: '+', label: () => phrase('wwm.zoomin') },
  { name: 'out', key: '-', label: () => phrase('wwm.zoomout') },
  { name: 'higher', key: 'PageUp', label: () => phrase('wwm.higher') },
  { name: 'lower', key: 'PageDown', label: () => phrase('wwm.lower') },
]);

/** A little picture of the ground: flat from above (a paper map), or running away to a horizon (low, over the cat). */
const picture = (/** @type {Element} */ b, /** @type {string} */ name) => {
  const flat = 'M4 4h16v16H4zM12 4v16M4 12h16', low = 'M3 20L8 9h8l5 11zM12 9v11M5.5 15h13';
  if (name === 'higher' || name === 'lower') {
    const ns = 'http://www.w3.org/2000/svg', doc = b.ownerDocument;
    if (!doc?.createElementNS) return;
    const svg = doc.createElementNS(ns, 'svg'), path = doc.createElementNS(ns, 'path');
    for (const [k, v] of [['viewBox', '0 0 24 24'], ['width', '24'], ['height', '24'], ['aria-hidden', 'true'], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '2'], ['stroke-linejoin', 'round'], ['stroke-linecap', 'round']]) svg.setAttribute(k, v);
    path.setAttribute('d', name === 'higher' ? flat : low);
    svg.append(path);
    b.replaceChildren(svg);
  } else b.textContent = name === 'in' ? '+' : name === 'out' ? '−' : '🐈';
};

/** The buttons' HTML (their faces are drawn into them after). */
export function controlsHtml() {
  return BUTTONS.map((b) => `<button type="button" class="wwm-round" style="grid-area:${escapeHtml(b.name)}" data-wwm-ctl="${escapeHtml(b.name)}" aria-label="${escapeHtml(b.label())}" title="${escapeHtml(b.label())}"></button>`).join('');
}

/**
 * @param {{ el: HTMLElement, getCam: () => Partial<ReturnType<typeof import('./camera.js').createCameraRig>> | null,
 *   act: (it: import('./gestures.js').Intent) => void, sound?: ((kind: string) => void) | null }} o `getCam`: null hides the buttons
 *   (no picture, or the list is up); `sound`: a press that moves the view plays `click`
 */
export function createMapControls({ el, getCam, act, sound = null }) {
  el.innerHTML = controlsHtml();
  let timer = /** @type {ReturnType<typeof setTimeout> | 0} */ (0);
  let held = /** @type {string | null} */ (null); // the button a finger or a key is holding
  let pressedAt = -Infinity; // when a pointer or a touch last pressed a button: its click (that follows) must not step again
  let was = -1;
  const buttons = new Map(BUTTONS.map((b) => [b.name, /** @type {HTMLButtonElement | null} */ (el.querySelector(`[data-wwm-ctl="${b.name}"]`))]));
  for (const [name, b] of buttons) if (b) picture(b, name);
  const nameOf = (/** @type {Event} */ ev) => (/** @type {Element | null} */ (ev.target))?.closest?.('[data-wwm-ctl]')?.getAttribute('data-wwm-ctl') ?? null;
  const off = (/** @type {string} */ name) => buttons.get(name)?.getAttribute?.('aria-disabled') === 'true';

  /** Match the buttons to the camera. Cheap enough for every frame: nothing is touched unless something changed. */
  function sync() {
    const cam = getCam();
    const now = !cam ? 0 : 1 | (cam.atNear ? 2 : 0) | (cam.atFar ? 4 : 0) | (cam.atHigh ? 8 : 0) | (cam.atLow ? 16 : 0) | (cam.tiltLocked ? 32 : 0) | (cam.panned ? 64 : 0);
    if (now === was) return;
    was = now;
    el.hidden = !now;
    for (const [name, bit] of /** @type {[string, number][]} */ ([['in', 2], ['out', 4], ['higher', 8], ['lower', 16]])) buttons.get(name)?.setAttribute?.('aria-disabled', String(!!(now & bit)));
    for (const name of ['higher', 'lower']) { const b = buttons.get(name); if (b) b.hidden = !!(now & 32); }
    const back = buttons.get('back');
    if (back) {
      const hadFocus = !(now & 64) && back.ownerDocument?.activeElement === back;
      back.hidden = !(now & 64);
      if (hadFocus) buttons.get('in')?.focus({ preventScroll: true }); // (it goes away under a keyboard or a pad)
    }
    if (held && off(held)) release();
  }
  function step(/** @type {string} */ name) {
    const b = BUTTONS.find((x) => x.name === name), it = b && keyIntent(b.key);
    if (!it || off(name)) return;
    act(it);
    sound?.('click');
    sync();
  }
  function release() { clearTimeout(timer); timer = 0; held = null; }
  /** One step now, and more while it is held. */
  function hold(/** @type {string} */ name) {
    if (held === name) return; // (a touch's own events after its pointer's: already held)
    release();
    held = name;
    const again = (/** @type {number} */ ms) => { timer = setTimeout(() => { step(name); if (held === name) again(REPEAT_MS); }, ms); };
    step(name);
    if (held === name && name !== 'back' && !off(name)) again(HOLD_MS);
  }

  el.addEventListener('pointerdown', (ev) => {
    ev.stopPropagation(); // never the map's own hand
    const name = nameOf(ev);
    if (!name || ev.button > 0) return;
    ev.preventDefault(); // (no focus from a press, so Space still grabs the map)
    pressedAt = Date.now();
    hold(name);
  });
  // A finger on the Board: the browser's own touch events, or the Board's replay of them (which have no pointer events).
  el.addEventListener('touchstart', (ev) => {
    ev.stopPropagation();
    const name = nameOf(ev);
    if (!name) return;
    ev.preventDefault(); // (no mouse copy, and no click of the browser's: the step is here)
    pressedAt = Date.now();
    hold(name);
  }, { passive: false });
  for (const type of ['pointerup', 'pointercancel', 'pointerout', 'lostpointercapture', 'touchend', 'touchcancel']) el.addEventListener(type, () => release());
  el.addEventListener('click', (ev) => {
    const name = nameOf(ev);
    const done = Date.now() - pressedAt < 1000; // (a press just now has stepped already; a pad's or a screen reader's click has not pressed)
    pressedAt = -Infinity;
    if (name && !done) step(name);
  });
  el.addEventListener('keydown', (ev) => {
    const e = /** @type {KeyboardEvent} */ (ev), name = nameOf(ev);
    if (!name || (e.key !== 'Enter' && e.key !== ' ')) return;
    ev.preventDefault(); // (our own repeat, not the keyboard's clicks)
    ev.stopPropagation();
    if (!e.repeat) hold(name);
  });
  el.addEventListener('keyup', () => release());
  el.addEventListener('focusout', () => release());
  globalThis.addEventListener?.('blur', release);

  return {
    sync,
    release,
    dispose() { release(); globalThis.removeEventListener?.('blur', release); },
  };
}
