// WHERE THINGS MAY SIT AT THE TOP OF A WALK, one rule: what stands there already (the top row, the corner map and its caption, the goals, a job's box, the badges, the
// tip bubble, the race counter) changes height and comes and goes, so a floating line (a written guide's direction line, a job's opening caption, the Reef's soft line)
// takes its place from the stylesheet and then stands just below whatever is in it, and goes back when that has gone. Messages anchored at the top (a phone's toasts)
// stand below the line in turn. DOM only, asked a few times a second. Never saved, never sent.

const IN_THE_WAY = '.hud-points, .hud-rank, #hud-area, #hud-goals:not(.hidden), .hud-job:not(.hidden), #hud-badges:not(.hidden), #hud-map:not(.hidden), #hud-hint:not(.hidden), #hud-objective:not(.hidden)';
const TOASTS_UNDER = '[data-guide-line], #hud-job-caption, #hud-badges:not(.hidden)';
const GAP = 6;
const home = new WeakMap(); // element -> { css: its own `top`, set: the px string put there since }

const boxes = (/** @type {Document | undefined} */ doc, /** @type {string} */ sel) => /** @type {DOMRect[]} */ ([...(doc?.querySelectorAll?.(sel) ?? [])].map((e) => e.getBoundingClientRect?.()).filter((r) => r?.height > 0));
const beside = (/** @type {DOMRect} */ r, /** @type {DOMRect} */ own) => r.right <= own.left || r.left >= own.right;

// Put `el` below what stands in its own place. Returns the px top it was moved to (null: the stylesheet's place stands) and its own rect there (null: not on screen).
function stand(/** @type {HTMLElement} */ el, /** @type {Document} */ doc, /** @type {number} */ H, /** @type {string} */ sel) {
  let h = home.get(el);
  if (!h || el.style.top !== h.set) home.set(el, (h = { css: el.style.top, set: el.style.top })); // (a new layout wrote its place again)
  el.style.top = h.css;
  h.set = h.css;
  const own = el.getBoundingClientRect();
  if (!(own.height > 0) || !(H > 0)) return { moved: null, own: null };
  const others = sel ? boxes(doc, sel).filter((r) => r.top < H / 2 && !beside(r, own)).sort((a, b) => a.top - b.top) : [];
  let top = own.top;
  for (const r of others) if (r.top < top + own.height && r.bottom + GAP > top) top = r.bottom + GAP;
  let moved = /** @type {number | null} */ (null);
  if (top > own.top && top + own.height <= H / 2) { // (lower than half way it would lie on her: a short screen keeps its own place)
    moved = Math.round(top);
    el.style.top = h.set = `${moved}px`;
  }
  return { moved, own };
}

/** The walk's toasts, where the stylesheet has them at the top of the screen, stand under the line or caption there. Ask again once it has gone. */
export function clearToasts(/** @type {Document | undefined} */ doc, /** @type {{ innerHeight: number } | undefined} */ win, tv = false) {
  const t = /** @type {HTMLElement | null | undefined} */ (doc?.querySelector?.('#hud-toasts'));
  if (!t?.style) return;
  t.style.top = '';
  const own = t.getBoundingClientRect?.();
  const H = win?.innerHeight ?? 0;
  if (tv || !own || !(H > 0) || own.top >= H / 2) return; // (anchored at the bottom: nothing of ours is down there)
  let top = own.top;
  for (const r of boxes(doc, TOASTS_UNDER).sort((a, b) => a.top - b.top)) if (r.top < H / 2 && r.bottom + GAP > top) top = r.bottom + GAP; // (the empty stack has no width yet: a toast may be as wide as the screen)
  if (top > own.top && top < H / 2) t.style.top = `${Math.round(top)}px`;
}

/** A line that only stands below (it does not move the toasts): `also` names more things it must stand under. */
export function placeBelow(/** @type {HTMLElement} */ el, /** @type {Document} */ doc, /** @type {{ innerHeight: number } | undefined} */ win, also = '') {
  if (el && 'getBoundingClientRect' in el) stand(el, doc, win?.innerHeight ?? 0, also ? `${IN_THE_WAY}, ${also}` : IN_THE_WAY);
}

/**
 * @param {HTMLElement | null | undefined} line @param {Document} doc @param {{ innerHeight: number } | undefined} win @param {boolean} [tv] the couch layout keeps its own places @param {boolean} [chipOn] the guide's speech chip is up: on a phone the written line steps aside
 * @returns {number | null} the top it was moved to (px), or null where the stylesheet's place stands
 */
export function placeLine(line, doc, win, tv = false, chipOn = false) {
  if (!line?.getBoundingClientRect) return null;
  line.setAttribute?.('data-guide-line', '1'); // (ui/storycard.js stands under it)
  const { moved, own } = stand(line, doc, win?.innerHeight ?? 0, tv ? '' : IN_THE_WAY);
  clearToasts(doc, win, tv);
  if (!own) return null;
  const at = moved ?? own.top;
  const covered = boxes(doc, '.skill-unlock-inner').some((r) => !beside(r, own) && r.top < at + own.height && r.bottom > at); // "Your cat's stars" has the screen to itself
  line.style.visibility = covered || (chipOn && !!doc?.documentElement?.classList?.contains?.('phone')) ? 'hidden' : '';
  return moved;
}

/** The px y a guide's speech chip must not rise above: the foot of its line, or of a toast up there under it (0: nothing on screen). */
export function underLine(/** @type {HTMLElement | null | undefined} */ line, /** @type {Document | undefined} */ doc, /** @type {{ innerHeight: number } | undefined} */ win) {
  const r = line?.getBoundingClientRect?.();
  let low = r && r.height > 0 ? r.bottom + GAP : 0;
  for (const t of boxes(doc, '#hud-toasts > *')) if (t.top < (win?.innerHeight ?? 0) / 2) low = Math.max(low, t.bottom + GAP);
  return low;
}
