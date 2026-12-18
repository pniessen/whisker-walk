// The three touch buttons' words while she rides a skateboard: jump, kickflip and spin, by word and by screen-reader name. boardlive.js sends
// them on the bus as 'skate:buttons' when she gets on, and null when she gets off (or the walk ends or a fight takes her off). Null puts the
// walk's own words back (pounce, meow, photo, and the paw's climb or float name). The words are set as text here, never put in the markup.
import { bus } from '../events.js';

/** @typedef {Record<'pounce' | 'meow' | 'camera', { label: string, name: string }>} RideWords */

// [label, name] of the two buttons on foot (the paw's own name comes from walkName).
const WALK = Object.freeze({ meow: ['meow', 'Meow'], camera: ['photo', 'Photo'] });

/**
 * @param {{ wrap: HTMLElement, paw: HTMLElement, walkName: () => string, floatOn: () => boolean }} o
 *   wrap: the touch UI's own element; paw: the pounce button; walkName: the paw's name on foot (climb or pounce); floatOn: the Reef's float is held on.
 */
export function createRideButtons({ wrap, paw, walkName, floatOn }) {
  const slots = { meow: /** @type {HTMLElement} */ (wrap.querySelector('.tui-btn[data-action="meow"]')), camera: /** @type {HTMLElement} */ (wrap.querySelector('.tui-btn[data-action="camera"]')) };
  const pawLabel = /** @type {HTMLElement} */ (paw.querySelector('.tui-label'));
  let ride = /** @type {RideWords | null} */ (null);
  let walk = /** @type {boolean | Record<string, boolean> | null} */ (null); // setLabels' last value: which walk words still show

  /** The paw's word and name: the skateboard's while she rides, else the Reef's float, else the climb or pounce it was. */
  function paintPaw() {
    const r = ride?.pounce;
    paw.setAttribute('aria-label', r ? r.name : floatOn() ? 'Float (hold to float up)' : walkName());
    pawLabel.textContent = r ? r.label : floatOn() ? 'float' : 'pounce';
  }

  /** The "labelled" class and the "known" flags: the walk's unless she rides, when the skateboard's show and never hide. */
  function paintFlags() {
    const each = !!walk && typeof walk === 'object';
    wrap.classList.toggle('tui-labelled', !!(ride || walk));
    for (const btn of wrap.querySelectorAll('.tui-btn')) {
      btn.classList.toggle('tui-known', !ride && each && /** @type {Record<string, boolean>} */ (walk)[/** @type {string} */ (btn.dataset.action)] === false);
    }
  }

  /** The words and names of all three buttons, the skateboard's or the walk's. Only when she gets on or off: a walk's own setLabels does not touch them. */
  function paintWords() {
    paintPaw();
    for (const action of /** @type {const} */ (['meow', 'camera'])) {
      const [text, name] = ride ? [ride[action].label, ride[action].name] : WALK[action];
      /** @type {HTMLElement} */ (slots[action].querySelector('.tui-label')).textContent = text;
      slots[action].setAttribute('aria-label', name);
    }
  }

  const api = {
    /** The skateboard's words (RideWords) on, or null for the walk's back. Nothing to undo: nothing changes. */
    setRide(/** @type {RideWords | null} */ on) {
      const next = on && typeof on === 'object' ? on : null;
      if (!next && !ride) return;
      ride = next;
      paintWords();
      paintFlags();
    },
    /** setLabels' value: true, false, or which of the three walk words still show. */
    setLabels(/** @type {boolean | Record<string, boolean> | null} */ on) {
      walk = on;
      paintFlags();
    },
    paintPaw,
  };
  bus.on('skate:buttons', (/** @type {RideWords | null} */ on) => api.setRide(on));
  return api;
}
