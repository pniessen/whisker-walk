// The whole map on a phone held upright is far too small for fifteen names. There only her open places, the where-next one and
// the one she points at are named; the rest are small icons. The named ones are laid out so none covers another or a flag:
// under (or over) its flag if there is room, else out on the open sea with a thin line back to the flag. It comes with the
// card's lazy chunk (card.js), so until that has arrived the names are as they were.

/** @typedef {{ x: number, y: number, w: number, h: number }} Box a centre and a size, in px */
/** @typedef {{ el: HTMLElement, s: { id: string, open?: boolean, next?: boolean, selected?: boolean }, x: number, y: number }} Flag a place's button and where it is */

export const PHONE_W = 600; // the view's width under which an upright screen counts as a phone
export const tallPhone = (/** @type {{ w: number, h: number }} */ view) => view.w > 0 && view.w < PHONE_W && view.h > view.w;

/** Which name goes down first: the one she points at, where she is, where to go next, then the open places. */
export const nameRank = (/** @type {Flag['s']} */ s, pointed = false) => (pointed ? 4 : s.selected ? 3 : s.next ? 2 : 1);
export const isNamed = (/** @type {Flag['s']} */ s, pointed = false) => pointed || !!(s.open || s.next || s.selected);

const hits = (/** @type {Box} */ a, /** @type {Box} */ b, gap = 2) => Math.abs(a.x - b.x) * 2 < a.w + b.w + gap * 2 && Math.abs(a.y - b.y) * 2 < a.h + b.h + gap * 2;

/**
 * Where each name goes. Tried in turn: just under its flag, just over it, then rows ever further above and below, over the
 * flag or slid to either side, the nearest first. A name with no free spot at all is left out (null).
 * @param {{ id: string, rank: number, w: number, h: number, x: number, below: number, above: number }[]} items
 *   x: the flag's middle; below/above: the name's middle when it sits against the flag
 * @param {Box[]} taken what must stay uncovered (every flag) @param {{ w: number, h: number }} view
 * @returns {Map<string, { x: number, y: number } | null>} each name's middle
 */
export function placeNames(items, taken, view) {
  const used = [...taken];
  const out = /** @type {Map<string, { x: number, y: number } | null>} */ (new Map());
  for (const it of [...items].sort((a, b) => b.rank - a.rank)) {
    const left = it.w / 2 + 2, right = view.w - it.w / 2 - 2;
    const clampX = (/** @type {number} */ x) => Math.max(left, Math.min(right, x));
    const spots = [{ x: clampX(it.x), y: it.below, cost: 0 }, { x: clampX(it.x), y: it.above, cost: 1 }];
    for (let row = 1; row <= 12; row++) {
      for (const [y, side] of [[it.below + row * (it.h + 4), 0], [it.above - row * (it.h + 4), 1]]) {
        for (const x of [it.x, it.x - it.w * 0.75, it.x + it.w * 0.75, left, right]) {
          spots.push({ x: clampX(x), y, cost: 2 + row * (it.h + 4) + Math.abs(clampX(x) - it.x) * 0.6 + side });
        }
      }
    }
    spots.sort((a, b) => a.cost - b.cost);
    const spot = spots.find((p) => p.y - it.h / 2 >= 2 && p.y + it.h / 2 <= view.h - 2 && !used.some((u) => hits(u, { x: p.x, y: p.y, w: it.w, h: it.h })));
    out.set(it.id, spot ? { x: spot.x, y: spot.y } : null);
    if (spot) used.push({ x: spot.x, y: spot.y, w: it.w, h: it.h });
  }
  return out;
}

const part = (/** @type {HTMLElement} */ el, /** @type {string} */ sel) => /** @type {HTMLElement | null} */ (el.querySelector(sel));
const reset = (/** @type {HTMLElement} */ el) => {
  const name = part(el, '.wwm-name');
  if (name?.style.transform) name.style.transform = '';
  el.classList.remove('lined');
};

/**
 * Lay out the names of these flags (already positioned: x, y is where each button's anchor landed). `own`: a style that
 * keeps its names clear itself (the board), which then only needs to know which places go without one.
 * @param {Flag[]} flags @param {{ view: { w: number, h: number }, whole: boolean, pointed: string | null, own?: boolean }} o
 */
export function layNames(flags, { view, whole, pointed, own = false }) {
  const on = whole && tallPhone(view);
  for (const { el, s } of flags) {
    el.classList.toggle('iconic', on && !isNamed(s, s.id === pointed));
    el.classList.toggle('pointed', s.id === pointed);
    if (!own) { reset(el); el.classList.remove('unnamed'); }
  }
  if (!on || own) return;
  /** @type {Box[]} */ const taken = [];
  const items = [], names = new Map();
  for (const { el, s, x, y } of flags) {
    const pin = part(el, '.wwm-pin'), name = part(el, '.wwm-name');
    if (!pin?.offsetWidth) continue;
    // the button's top left on the view: centred on its spot, or standing on it (hers, lifted over the cat)
    const left = x - el.offsetWidth / 2, top = y - el.offsetHeight / (el.classList.contains('over-cat') ? 1 : 2);
    const box = { x: left + pin.offsetLeft + pin.offsetWidth / 2, y: top + pin.offsetTop + pin.offsetHeight / 2, w: pin.offsetWidth, h: pin.offsetHeight };
    const small = el.classList.contains('iconic') ? 0.5 : 0.85; // (a flag's picture is smaller than its box)
    taken.push({ ...box, w: box.w * small, h: box.h * small });
    if (!name?.offsetWidth) continue;
    const w = name.offsetWidth, h = name.offsetHeight;
    const at = { x: left + name.offsetLeft + w / 2, y: top + name.offsetTop + h / 2 }; // where it is with no move
    items.push({ id: s.id, rank: nameRank(s, s.id === pointed), w, h, x: box.x, below: box.y + box.h / 2 + h / 2, above: box.y - box.h / 2 - h / 2 });
    names.set(s.id, { el, name, at, pin: box, left, top });
  }
  const spots = placeNames(items, taken, view);
  for (const [id, { el, name, at, pin, left, top }] of names) {
    const to = spots.get(id);
    el.classList.toggle('unnamed', !to);
    if (!to) continue;
    name.style.transform = `translate(${Math.round(to.x - at.x)}px, ${Math.round(to.y - at.y)}px)`;
    const dx = to.x - pin.x, dy = to.y - pin.y, len = Math.hypot(dx, dy);
    if (len < pin.h + name.offsetHeight) continue; // (against its flag: no line needed)
    el.classList.add('lined');
    el.style.setProperty('--wwm-line-x', `${Math.round(pin.x - left)}px`);
    el.style.setProperty('--wwm-line-y', `${Math.round(pin.y - top)}px`);
    el.style.setProperty('--wwm-line-len', `${Math.round(len)}px`);
    el.style.setProperty('--wwm-line-turn', `${Math.atan2(dy, dx).toFixed(3)}rad`);
  }
}
