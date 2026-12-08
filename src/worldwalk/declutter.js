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

/**
 * Quiet the crowded names among these buttons (positioned at x, y: their centres) by toggling their `quiet` class.
 * @param {{ el: HTMLElement, s: { id: string, selected?: boolean, next?: boolean, open?: boolean }, x: number, y: number }[]} list
 */
export function quietCrowded(list) {
  const items = list.map(({ el, s, x, y }) => {
    const name = /** @type {HTMLElement | null} */ (el.querySelector('.wwm-name'));
    if (name && !el.classList.contains('quiet') && name.offsetWidth) sizes.set(el, { w: name.offsetWidth, h: name.offsetHeight, dy: name.offsetTop + name.offsetHeight / 2 - el.offsetHeight / 2 });
    const z = sizes.get(el) ?? { w: 0, h: 0, dy: 0 };
    return { id: s.id, x, y: y + z.dy, w: z.w, h: z.h, rank: labelRank(s) };
  });
  const quiet = declutter(items);
  for (const { el, s } of list) el.classList.toggle('quiet', quiet.has(s.id));
}
