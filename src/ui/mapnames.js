// Keeps the world map's names inside the screen (Change place). A name whose middle is in view is nudged in from the side
// edge; one whose middle is off-screen is hidden, so none is ever cut in half. The words are measured once, in board units.
const PAD = 6;

/** How far to move a name box to sit inside a view, or null to hide it. @param {{ x: number, width: number }} box @param {{ x: number, w: number }} view */
export function nudge(box, view) {
  const mid = box.x + box.width / 2;
  if (mid < view.x || mid > view.x + view.w) return null;
  const lo = view.x + PAD - box.x;
  const hi = view.x + view.w - PAD - box.x - box.width;
  return lo > 0 ? lo : hi < 0 ? hi : 0;
}

// On a phone a map zoomed in past its floor keeps its words at the floor's size on screen (names about 17 px), so they
// do not grow into each other.
const PHONE_PX = 600;
export const wordScale = (/** @type {number} */ boxPx, /** @type {number} */ viewW, /** @type {number} */ minScale) =>
  (boxPx < PHONE_PX && minScale > 0 ? Math.min(1, (minScale * viewW) / boxPx) : 1);

/** @typedef {{ x: number, y: number, width: number, height: number }} Box */

/** @param {Element} svg @param {number} minScale @returns {(view: { x: number, w: number }, boxPx: number) => void} */
export function keepNamesIn(svg, minScale) {
  const found = /** @type {unknown} */ (svg.querySelectorAll?.('.wm-words'));
  const words = [...(/** @type {Iterable<SVGGElement> | undefined} */ (found) ?? [])];
  /** @type {(Box | undefined)[]} */
  const boxes = [];
  return (view, boxPx) => {
    const k = wordScale(boxPx, view.w, minScale);
    words.forEach((el, i) => {
      const box = (boxes[i] ??= measure(el));
      if (!box) return;
      // shrunk about its own middle (cx, cy), then nudged
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      const dx = nudge({ x: cx - (box.width * k) / 2, width: box.width * k }, view);
      el.setAttribute('visibility', dx === null ? 'hidden' : 'visible');
      el.setAttribute('transform', `translate(${r1(cx * (1 - k) + (dx ?? 0))} ${r1(cy * (1 - k))}) scale(${Math.round(k * 1000) / 1000})`);
    });
  };
}

const r1 = (/** @type {number} */ v) => Math.round(v * 10) / 10;

/** The words' box, or undefined while the map has no layout (asked again next time). @param {SVGGElement} el @returns {Box | undefined} */
function measure(el) {
  const b = el.getBBox?.();
  return b && b.width > 0 ? { x: b.x, y: b.y, width: b.width, height: b.height } : undefined;
}
