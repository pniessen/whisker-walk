// The den shop's "Use it" / "Put away" for a style's paper or floor (den style packs). A style is one of the two pseudo-spots of
// den.placed (src/denpacks.js); the piece stays hers either way, and the running den is repapered at once (areaData.restyle).
import { DEN_ITEMS } from '../den.js';
import { STYLE_SPOT } from '../denpacks.js';

const q = (/** @type {unknown} */ v) => String(v).replace(/["\\]/g, '');

/** @param {{ progression: { placeDenItem: (spot: string, id: string | null) => boolean, state: { den: { placed: Record<string, string> } } }, getSession: () => { areaData?: { restyle?: (placed: Record<string, string>) => unknown } } | null | undefined, render: () => void, sheet: { querySelector?: (sel: string) => { focus?: () => void } | null }, setNote: (s: string) => void }} ctx */
export function createStyleAction({ progression, getSession, render, sheet, setNote }) {
  /** @param {string | null} on the row to put on @param {string | null} off the row to take off */
  return function useStyle(on, off) {
    const id = /** @type {string} */ (on ?? off);
    const surface = DEN_ITEMS[id]?.surface;
    if (!surface || !progression.placeDenItem(STYLE_SPOT[surface], on ? id : null)) return;
    getSession()?.areaData?.restyle?.(progression.state.den.placed);
    setNote('');
    render();
    sheet.querySelector?.(`[data-den-style-${on ? 'off' : 'on'}="${q(id)}"]`)?.focus?.();
  };
}
