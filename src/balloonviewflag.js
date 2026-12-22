// DEFAULT: OFF; ?balloonview=1 turns on the World Tour's balloon view (src/tour/view/: the cat looks out of the basket as the 3-D land
// drifts by below, then lands in the stop's own world). ?balloonview=2 is the same, but never hands over to today's drawing when
// 3-D draws slowly (pictures on a machine with no graphics chip). Read by the tour's lazy chunk only: nothing at start-up.
// UNDO: nothing to undo while it is off. Without an address bar (node tests) it stays off unless forced (setBalloonView).
/** @type {0 | 1 | 2 | null} */
let forced = null;

/** 0 off, 1 on, 2 on and never handed over to the drawing. @returns {0 | 1 | 2} */
export function balloonViewMode() {
  if (forced !== null) return forced;
  try {
    const v = new URLSearchParams(globalThis.location?.search ?? '').get('balloonview');
    return v === '1' ? 1 : v === '2' ? 2 : 0;
  } catch {
    return 0;
  }
}

export function setBalloonView(/** @type {0 | 1 | 2 | null} */ mode) { forced = mode; }
