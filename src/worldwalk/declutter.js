// Place names that would cover each other (the whole map on a phone held upright): the most important keep their names and
// the rest show only their small marker, still a button. Pure: rectangles in, the ids to quiet out.

/** How much a place's name matters: where she is, then where to go next, then the open places, then the shut ones. */
export const labelRank = (/** @type {{ selected?: boolean, next?: boolean, open?: boolean }} */ s) => (s.selected ? 4 : s.next ? 3 : s.open ? 2 : 1);

/**
 * @param {{ id: string, x: number, y: number, w: number, h: number, rank: number }[]} items centres and sizes, in px
 * @param {number} [gap] px kept clear between two names
 * @returns {Set<string>} the ids whose names give way
 */
export function declutter(items, gap = 3) {
  /** @type {typeof items} */ const kept = [];
  const quiet = new Set();
  for (const it of [...items].sort((a, b) => b.rank - a.rank)) {
    const hit = kept.some((k) => Math.abs(k.x - it.x) * 2 < k.w + it.w + gap * 2 && Math.abs(k.y - it.y) * 2 < k.h + it.h + gap * 2);
    if (hit) quiet.add(it.id); else kept.push(it);
  }
  return quiet;
}

/** @type {WeakMap<Element, { w: number, h: number, dy: number }>} */
const sizes = new WeakMap(); // a name's box while it showed (a quiet one keeps the box it would take): its size, and its middle below the button's

/** @typedef {{ x: number, y: number, w: number, h: number }} Box a centre and a size, in px */

/**
 * The upright screen's stricter pass: an item is all its boxes (the name card and the marker over it), none of which may
 * touch a box of a more important one.
 * @param {{ id: string, rank: number, boxes: Box[] }[]} items @param {number} [gap]
 * @returns {Set<string>} the ids whose names give way
 */
export function declutterBoxes(items, gap = 2) {
  /** @type {Box[]} */ const kept = [];
  const quiet = new Set();
  for (const it of [...items].sort((a, b) => b.rank - a.rank)) {
    const hit = it.boxes.some((b) => kept.some((k) => Math.abs(k.x - b.x) * 2 < k.w + b.w + gap * 2 && Math.abs(k.y - b.y) * 2 < k.h + b.h + gap * 2));
    if (hit) quiet.add(it.id); else kept.push(...it.boxes);
  }
  return quiet;
}

/** How far to slide a name sideways so it stays whole on a view `viewW` px wide (a place off the screen keeps its own). */
export const nudgeIn = (/** @type {number} */ x, /** @type {number} */ w, /** @type {number} */ viewW, edge = 2) => (x < 0 || x > viewW ? 0 : Math.max(edge + w / 2 - x, 0) + Math.min(viewW - edge - w / 2 - x, 0));

/**
 * The same on an upright screen: every name measured while it shows, slid in from the edges, marker and card both kept
 * clear, and the names that stay drawn over the small markers of those that gave way (the `top` class).
 * @param {Parameters<typeof quietCrowded>[0]} list @param {{ w: number }} view
 */
function quietTall(list, view) {
  for (const { el } of list) el.classList.remove('quiet');
  const items = list.map(({ el, s, x, y }) => {
    /** @type {Box[]} */ const boxes = [];
    let name = /** @type {HTMLElement | null} */ (null), dx = 0;
    for (const part of /** @type {NodeListOf<HTMLElement>} */ (el.querySelectorAll('.wwm-pin, .wwm-name'))) {
      const w = part.offsetWidth, h = part.offsetHeight;
      if (!w) continue;
      const box = { x: x + part.offsetLeft + w / 2 - el.offsetWidth / 2, y: y + part.offsetTop + h / 2 - el.offsetHeight / 2, w, h };
      if (part.classList.contains('wwm-name')) { name = part; dx = nudgeIn(box.x, w, view.w); box.x += dx; }
      boxes.push(box);
    }
    return { id: s.id, rank: labelRank(s), boxes, name, dx };
  });
  const quiet = declutterBoxes(items);
  items.forEach((it) => { if (it.name) it.name.style.transform = it.dx ? `translateX(${Math.round(it.dx)}px)` : ''; });
  for (const { el, s } of list) { el.classList.toggle('quiet', quiet.has(s.id)); el.classList.toggle('top', !quiet.has(s.id)); }
}

/**
 * Quiet the crowded names among these buttons (positioned at x, y: their centres) by toggling their `quiet` class.
 * @param {{ el: HTMLElement, s: { id: string, selected?: boolean, next?: boolean, open?: boolean }, x: number, y: number }[]} list
 * @param {{ w: number } | null} [tall] the view, when it is taller than wide: the stricter pass
 */
export function quietCrowded(list, tall = null) {
  if (tall) { quietTall(list, tall); return; }
  for (const { el } of list) { // (after an upright screen turned to its side)
    el.classList.remove('top');
    const n = /** @type {HTMLElement | null} */ (el.querySelector('.wwm-name'));
    if (n?.style?.transform) n.style.transform = '';
  }
  const items = list.map(({ el, s, x, y }) => {
    const name = /** @type {HTMLElement | null} */ (el.querySelector('.wwm-name'));
    if (name && !el.classList.contains('quiet') && name.offsetWidth) sizes.set(el, { w: name.offsetWidth, h: name.offsetHeight, dy: name.offsetTop + name.offsetHeight / 2 - el.offsetHeight / 2 });
    const z = sizes.get(el) ?? { w: 0, h: 0, dy: 0 };
    return { id: s.id, x, y: y + z.dy, w: z.w, h: z.h, rank: labelRank(s) };
  });
  const quiet = declutter(items);
  for (const { el, s } of list) el.classList.toggle('quiet', quiet.has(s.id));
}
