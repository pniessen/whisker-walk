// Which side of the table the child is at: the edge of the screen nearest the last press made near an edge. The place names turn to face that
// edge, and the card and the list turn round for the far side. Pure but for turnNames, which only rewrites a name's transform.
import { pagePoint } from '../../touchinput.js';

/** @typedef {'bottom' | 'left' | 'top' | 'right'} Seat */
/** How far a name turns to read right way up from each seat, in degrees (the screen's own way up is the bottom seat). */
export const SEAT_DEG = Object.freeze({ bottom: 0, left: 90, top: 180, right: -90 });

/**
 * How near an edge a press must be to say where she sits, as a part of the screen's shorter side. A press further in keeps the
 * seat: in the close view the cat's own place stands in the upper part of the screen, and tapping it must not turn the table
 * round. (0.5 would count every press.)
 */
export const SEAT_BAND = 0.22;

/**
 * The seat for a press at (x, y) on a screen w by h. `flipped`: the page is turned around (the Board's "Turn the screen
 * around", html.flipped), so the press is read in the page's own coordinates, where its elements are placed.
 * @returns {Seat | null} null: too far from every edge to say
 */
export function seatAt(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h, flipped = false) {
  const p = pagePoint(x, y, w, h, flipped);
  const near = [[h - p.y, 'bottom'], [p.y, 'top'], [p.x, 'left'], [w - p.x, 'right']];
  const [d, seat] = near.reduce((a, b) => (b[0] < a[0] ? b : a)); // (a tie stays with the earlier: the bottom)
  return Number(d) <= Math.min(w, h) * SEAT_BAND ? /** @type {Seat} */ (seat) : null;
}

/** Turn each place's name about its own middle (it is rewritten after the map has placed it; once, however often asked). */
export function turnNames(/** @type {HTMLElement} */ stopsEl, /** @type {Seat} */ seat) {
  const deg = SEAT_DEG[seat];
  for (const el of /** @type {HTMLCollectionOf<HTMLElement>} */ (stopsEl.children)) {
    const was = el.style.transform;
    const base = was.replace(/ ?rotate\([^)]*\)/, '');
    const now = deg ? `${base} rotate(${deg}deg)`.trim() : base;
    if (now !== was) el.style.transform = now;
  }
}
