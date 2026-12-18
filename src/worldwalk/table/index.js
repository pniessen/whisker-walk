// The Board's table map: straight down like a board on a table, the names turned to whoever pressed last (seat.js), the other
// children's cats as tokens (tokens.js), and Go held for a moment (hold.js). Its own lazy chunk, fetched on the Board console
// builds (or ?table=1). It adds no triangles: the tokens and the ring are page elements.
// The elevation buttons: the table starts flat and may be tilted down to TABLE_LOW (a low look at the board) and back. The
// whole table is framed again at each new angle, so its far edge stays in view.
import { addPhrases, phrase } from '../../clanphrases.js';
import { RAW_STORAGE } from '../../playerboot.js';
import { CATALOG, SAVE_KEY } from '../../progression.js';
import { TILT_MAX, TILT_MIN } from '../camera.js';
import { seatAt, turnNames } from './seat.js';
import { otherPlayers, drawTokens, clearTokens } from './tokens.js';
import { createHoldToGo } from './hold.js';
import { TABLE_LINES } from './words.js';
import './table.css';

addPhrases(TABLE_LINES);

/** Presses on these say nothing about the seat: they stand where the seat put them (or where they always are). */
const SEAT_DEAF = '.wwm-card, .wwm-list, .wwm-bar, .wwm-ctl';
export const TABLE_LOW = (50 * Math.PI) / 180; // the lowest look at the table (the elevation buttons grey out there)

/**
 * @param {import('../features.js').FeatureCtx} ctx
 * @param {{ raw?: Pick<Storage, 'getItem'> | null, saveKey?: string, now?: () => number }} [o] (the tests' own storage and clock)
 * @returns {import('../features.js').Feature}
 */
export function createTable(ctx, { raw = RAW_STORAGE, saveKey = SAVE_KEY, now } = {}) {
  const { root, stopsEl, scene } = ctx;
  const doc = root.ownerDocument, win = doc.defaultView;
  let seat = /** @type {import('./seat.js').Seat} */ ('bottom');
  let pending = /** @type {import('./seat.js').Seat | null} */ (null);
  const hold = createHoldToGo({ root, reduced: ctx.reduced, sound: ctx.sound, now });

  function sit(/** @type {import('./seat.js').Seat} */ next) {
    root.classList.remove(`wwm-seat-${seat}`);
    seat = next;
    root.classList.add(`wwm-seat-${seat}`);
    turnNames(stopsEl, seat);
  }
  function note(/** @type {Event} */ ev, /** @type {{ clientX: number, clientY: number } | undefined} */ at) {
    if (!at || /** @type {Element | null} */ (ev.target)?.closest?.(SEAT_DEAF)) return;
    pending = seatAt(at.clientX, at.clientY, win?.innerWidth ?? 0, win?.innerHeight ?? 0, doc.documentElement.classList.contains('flipped'));
  }
  const onPointer = (/** @type {Event} */ ev) => note(ev, /** @type {PointerEvent} */ (ev));
  const onTouch = (/** @type {Event} */ ev) => note(ev, /** @type {TouchEvent} */ (ev).changedTouches?.[0]); // (the Board's replayed fingers send no pointer events)
  // The names turn when the finger lifts, so nothing moves from under it while it is down.
  const onLift = () => { if (!pending) return; const next = pending; pending = null; if (next !== seat) sit(next); };
  /** @type {[EventTarget, string, (ev: Event) => void][]} */
  const on = [
    [root, 'pointerdown', onPointer], [root, 'touchstart', onTouch],
    [doc, 'pointerup', onLift], [doc, 'pointercancel', onLift], [doc, 'touchend', onLift], [doc, 'touchcancel', onLift],
  ];
  for (const [at, type, fn] of on) at.addEventListener(type, fn, true);

  const hint = () => { const el = root.querySelector('.wwm-hint'); if (el) el.textContent = phrase('wwm.table.hint'); };
  root.classList.add('wwm-table', `wwm-seat-${seat}`);
  scene.cam.setTilting({ floor: TABLE_LOW, free: true, start: TILT_MAX }); // straight down to begin with
  scene.refit();
  hint();
  let framed = scene.cam.wantTilt; // the angle the whole table was last framed at

  return {
    /** A new angle (a button or a hand): the whole table is framed again at it, once. */
    tick() {
      const t = scene.cam.wantTilt;
      if (Math.abs(t - framed) < 1e-6) return false;
      framed = t;
      scene.refit();
      return true;
    },
    update() { drawTokens(stopsEl, otherPlayers(raw, { saveKey, nameOf: (id) => CATALOG.cats[/** @type {keyof typeof CATALOG.cats} */ (id)]?.name ?? null })); },
    placed() { turnNames(stopsEl, seat); },
    attach: hint,
    detach() { pending = null; hold.cancel(); },
    dispose() {
      for (const [at, type, fn] of on) at.removeEventListener(type, fn, true);
      hold.dispose();
      clearTokens(stopsEl);
      sit('bottom');
      root.classList.remove('wwm-table', 'wwm-seat-bottom');
      scene.cam.setTilting({ floor: TILT_MIN, free: false });
      scene.refit();
    },
  };
}
