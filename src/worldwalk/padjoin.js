// The game pads on the world map as one: every standard pad plugged in (both players', and one plugged in while the map is open)
// drives it, a button held on any of them is held, and each stick's strongest push wins. A pad the browser cannot read the
// standard way (no 'standard' mapping) is not used; the map says so in one friendly line rather than ignoring it in silence.
import { phrase, addPhrases } from '../clanphrases.js';

/** The line's words: here, not in words.js, so the map's own chunk does not carry them before a pad is seen. */
export const PAD_LINES = Object.freeze({ 'wwm.hint.padodd': 'This browser cannot read your controller here. Try another browser, or use the keys.' });
addPhrases(PAD_LINES);

/** @typedef {{ connected?: boolean, mapping?: string, buttons: ArrayLike<{ pressed?: boolean, value?: number }>, axes: ArrayLike<number> }} PadLike */

/** The pads plugged in now. @returns {PadLike[]} */
function padsNow() {
  try { return /** @type {PadLike[]} */ ([...(globalThis.navigator?.getGamepads?.() ?? [])].filter((p) => p?.connected)); } catch { return []; }
}

/** Several pads as one: a button pressed on any, the furthest-pushed value of each stick axis. */
export function joinPads(/** @type {PadLike[]} */ pads) {
  if (pads.length < 2) return pads[0] ?? null;
  const nb = Math.max(...pads.map((p) => p.buttons.length)), na = Math.max(...pads.map((p) => p.axes.length));
  const buttons = Array.from({ length: nb }, (_, i) => ({ pressed: pads.some((p) => !!p.buttons[i]?.pressed), value: Math.max(0, ...pads.map((p) => p.buttons[i]?.value ?? 0)) }));
  const axes = Array.from({ length: na }, (_, i) => pads.map((p) => p.axes[i] ?? 0).reduce((a, v) => (Math.abs(v) > Math.abs(a) ? v : a), 0));
  return { connected: true, mapping: 'standard', buttons, axes };
}

/** Every standard pad as one, or null; `odd` is true when a pad is plugged in that the map cannot read. */
export function standardPads() {
  const all = padsNow(), std = all.filter((p) => p.mapping === 'standard');
  return { pad: /** @type {Gamepad | null} */ (/** @type {unknown} */ (joinPads(std))), odd: !std.length && all.length > 0 };
}

/** The hint line while an unreadable pad is all there is (and back to the map's own words when it goes). */
export function oddPadLine(/** @type {Element | null | undefined} */ hint, /** @type {boolean} */ odd) {
  if (!hint) return;
  const was = before.get(hint);
  if (odd && was === undefined) { before.set(hint, hint.textContent ?? ''); hint.textContent = phrase('wwm.hint.padodd'); }
  else if (!odd && was !== undefined) { before.delete(hint); hint.textContent = was; }
}
/** @type {WeakMap<Element, string>} */
const before = new WeakMap();
