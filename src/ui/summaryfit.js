// The end-of-walk card's words scroll in their own box (.summary-body) with Continue under it (owner, 2026-12-10: the
// button must never cover a line). This says when there is more below ("▼ more" in the button's own row) and lets the
// arrow keys scroll the words, which focus on Continue would otherwise not. In the walk's lazy chunk.
import './summarycard.css';

const STEPS = /** @type {Readonly<Record<string, number>>} */ ({ ArrowDown: 48, ArrowUp: -48, PageDown: 240, PageUp: -240 });

/** @param {ParentNode} root the overlay holding the card @param {{ ResizeObserver?: typeof ResizeObserver, requestAnimationFrame?: typeof requestAnimationFrame }} [win] */
export function watchSummaryCard(root, win = globalThis) {
  const panel = /** @type {HTMLElement | null} */ (root.querySelector?.('.summary-panel') ?? null);
  const body = /** @type {HTMLElement | null} */ (panel?.querySelector('.summary-body') ?? null);
  if (!panel || !body) return;
  const check = () => {
    const below = body.scrollHeight - body.clientHeight - body.scrollTop;
    if (below > 2) panel.classList.add('scrolls'); // kept: the hint's line stays, so the words do not jump at the end
    panel.classList.toggle('more', below > 2);
  };
  body.addEventListener('scroll', check, { passive: true });
  panel.addEventListener('keydown', (e) => {
    const top = STEPS[e.key];
    if (!top || body.scrollHeight <= body.clientHeight) return;
    e.preventDefault();
    body.scrollBy({ top });
  });
  // A turned phone, a late web font. Next frame: the hint's own line resizes the box, which inside the observer is a "loop" error.
  const later = () => (win.requestAnimationFrame ? win.requestAnimationFrame(check) : check());
  if (win.ResizeObserver) new win.ResizeObserver(later).observe(body);
  check();
}
