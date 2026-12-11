// The mirrored edge tray: the walk's action buttons (pounce, meow, photo, zoom) again along the TOP edge of the glass,
// turned to face a child sitting across the table. On a 24-inch table the real buttons sit bottom right, an arm's
// length from a child on the far side, and upside down to them. Loaded only by src/board/boot.js.
//
// Each copy is a clone of the real button and hands every press to it, so the game has one set of controls and
// onAction (src/ui/touchui.js) never learns there are two. The copy keeps the real button's state (a climb badge, the
// Reef's float label, the first-walk words) by watching the real one. It is a child of .touch-ui, so it hides and
// shows with the walk's controls. board.css lays it out (.board-tray) and keeps it clear of Board's corner buttons.

const ATTRS = ['data-climb', 'data-kick', 'data-flow', 'aria-label', 'class']; // data-flow: the move a button is in a fight

/**
 * @param {{ wrap: HTMLElement, doc?: Document }} deps wrap is the walk's .touch-ui
 * @returns {{ el: HTMLElement, stop: () => void } | null} null when the walk's buttons are not there
 */
export function createEdgeTray({ wrap, doc = document }) {
  const reals = ['pounce', 'meow', 'camera'].map((a) => /** @type {HTMLElement | null} */ (wrap.querySelector(`.tui-btn[data-action="${a}"]`)));
  if (reals.some((r) => !r)) return null;
  const tray = doc.createElement('div');
  tray.className = 'board-tray';
  /** @type {Array<[HTMLElement, HTMLElement]>} */
  const pairs = [];
  /** @param {HTMLElement} real @param {string} extra */
  const copy = (real, extra) => {
    const el = /** @type {HTMLElement} */ (real.cloneNode(true));
    el.removeAttribute('id');
    el.classList.add('board-tray-btn', extra);
    const kicks = el.dataset.action === 'pounce';
    // The Reef's float is a held button: the real one listens for touchstart/touchend, so those are passed on.
    if (kicks) {
      el.addEventListener('touchstart', (e) => { if (real.dataset.kick === '1') { e.preventDefault(); real.dispatchEvent(new Event('touchstart', { cancelable: true })); } }, { passive: false });
      for (const t of ['touchend', 'touchcancel']) el.addEventListener(t, (e) => { if (real.dataset.kick === '1') { e.preventDefault(); real.dispatchEvent(new Event(t, { cancelable: true })); } }, { passive: false });
    }
    el.addEventListener('click', () => { if (!(kicks && real.dataset.kick === '1')) real.click(); });
    pairs.push([real, el]);
    return el;
  };
  const actions = doc.createElement('div');
  actions.className = 'board-tray-actions';
  for (const real of /** @type {HTMLElement[]} */ (reals)) actions.appendChild(copy(real, 'board-tray-act'));
  tray.appendChild(actions);
  const zoom = doc.createElement('div');
  zoom.className = 'board-tray-zoom';
  for (const real of /** @type {HTMLElement[]} */ (Array.from(wrap.querySelectorAll('.tui-zoom-btn')))) zoom.appendChild(copy(real, 'board-tray-z'));
  tray.appendChild(zoom);

  const sync = () => {
    for (const [real, el] of pairs) {
      for (const a of ATTRS.slice(0, -1)) {
        const v = real.getAttribute(a);
        if (v === null) el.removeAttribute(a); else el.setAttribute(a, v);
      }
      el.classList.toggle('tui-kicking', real.classList.contains('tui-kicking'));
      el.classList.toggle('tui-known', real.classList.contains('tui-known'));
      const rl = real.querySelector('.tui-label');
      const cl = el.querySelector('.tui-label');
      if (rl && cl && cl.textContent !== rl.textContent) cl.textContent = rl.textContent;
    }
  };
  const Obs = doc.defaultView?.MutationObserver;
  const mo = Obs ? new Obs(sync) : null;
  for (const [real] of pairs) mo?.observe(real, { attributes: true, attributeFilter: ATTRS, subtree: true, childList: true, characterData: true });
  const words = () => tray.classList.toggle('tui-labelled', wrap.classList.contains('tui-labelled'));
  const mo2 = Obs ? new Obs(words) : null;
  mo2?.observe(wrap, { attributes: true, attributeFilter: ['class'] });
  words();
  wrap.appendChild(tray);
  return { el: tray, stop: () => { mo?.disconnect(); mo2?.disconnect(); tray.remove(); } };
}
