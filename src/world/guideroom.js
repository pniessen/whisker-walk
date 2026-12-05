// ROOM FOR THE DIRECTION LINE: the written guides (the Moon, the Reef, the Crystal Cave, the Greenhouse) give their line a place from the stylesheet, but what stands at
// the top of a walk changes height and comes and goes. The line stands just below whatever is already where it wants to be, and goes back when that has gone.
// DOM only, asked a few times a second by each guide. Never saved, never sent.

const IN_THE_WAY = '#hud-goals:not(.hidden), .hud-job:not(.hidden), #hud-badges:not(.hidden), #hud-map:not(.hidden), #hud-hint:not(.hidden), #hud-objective:not(.hidden)';
const GAP = 6;
const home = new WeakMap(); // line -> { css: its own `top`, set: the px string put there since }

/**
 * @param {HTMLElement | null | undefined} line @param {Document} doc @param {{ innerHeight: number } | undefined} win @param {boolean} [tv] the couch layout keeps its own places
 * @returns {number | null} the top it was moved to (px), or null where the stylesheet's place stands
 */
export function placeLine(line, doc, win, tv = false) {
  if (!line?.getBoundingClientRect) return null;
  line.setAttribute?.('data-guide-line', '1'); // (ui/storycard.js stands under it)
  let h = home.get(line);
  if (!h || line.style.top !== h.set) home.set(line, (h = { css: line.style.top, set: line.style.top })); // (a new layout wrote its place again)
  line.style.top = h.css;
  h.set = h.css;
  const own = line.getBoundingClientRect();
  const H = win?.innerHeight ?? 0;
  if (!(own.height > 0) || !(H > 0)) return null;
  const seen = (/** @type {string} */ sel) => [...(doc?.querySelectorAll?.(sel) ?? [])].map((e) => e.getBoundingClientRect?.()).filter((r) => r?.height > 0);
  const beside = (/** @type {DOMRect} */ r) => r.right <= own.left || r.left >= own.right;
  const others = tv ? [] : seen(IN_THE_WAY).filter((r) => r.top < H / 2 && !beside(r)).sort((a, b) => a.top - b.top);
  let top = own.top;
  for (const r of others) if (r.top < top + own.height && r.bottom + GAP > top) top = r.bottom + GAP;
  let moved = /** @type {number | null} */ (null);
  if (top > own.top && top + own.height <= H / 2) { // (lower than half way it would lie on her: a short screen keeps its own place)
    moved = Math.round(top);
    line.style.top = h.set = `${moved}px`;
  }
  const at = moved ?? own.top;
  const covered = seen('.skill-unlock-inner').some((r) => !beside(r) && r.top < at + own.height && r.bottom > at); // "Your cat's stars" has the screen to itself
  line.style.visibility = covered ? 'hidden' : '';
  return moved;
}
