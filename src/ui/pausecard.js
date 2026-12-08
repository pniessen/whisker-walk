// Keyboard and screen-reader behaviour for the pause / Ready / Welcome-back card (docs/a11y-audit.md, finding 1).
//
// The card is drawn from several places (main.js, game/crossing.js, game/findcard.js), each by setting overlay.innerHTML,
// so this watches the overlay instead of patching every caller. While the card is up:
//   - focus moves onto its main button (Resume / Start exploring / Continue), so a keyboard player lands in it;
//   - the walk's HUD and touch buttons behind it are `inert`, so Tab cannot run out of the card into the game;
//   - when a card is redrawn (its Sound switch re-renders it) focus returns to the control she was on.
// When the card goes away the inert marks come off, and focus goes back to where it was (the Pause button on a phone).
// The card's own markup carries role="dialog" aria-modal="true" aria-labelledby (game/walk.js pauseCardHtml).
// DOM-light on purpose: everything goes through the overlay and document passed in, so test/pausecard.test.js drives it with fakes.

const PRIMARY = '#btn-resume, #btn-summary-continue';

/**
 * @param {{ overlay: HTMLElement | null, doc?: Document | null, inertSelectors?: string[], observe?: boolean }} opts
 * @returns {{ sync: () => void, start: () => void, isUp: () => boolean }}
 */
export function createPauseCardA11y({ overlay, doc = typeof document === 'undefined' ? null : document, inertSelectors = ['#hud', '.touch-ui'], observe = true }) {
  let was = false;
  let opener = /** @type {Element | null} */ (null);
  let lastId = '';

  const isUp = () => !!overlay && !overlay.classList.contains('hidden') && !!overlay.querySelector('.pause-card');
  const setInert = (/** @type {boolean} */ on) => {
    for (const sel of inertSelectors) {
      for (const el of /** @type {Document} */ (doc).querySelectorAll(sel)) {
        if (on) el.setAttribute('inert', '');
        else el.removeAttribute('inert');
      }
    }
  };
  const focus = (/** @type {(Element & { focus?: (o?: FocusOptions) => void }) | null} */ el) => { if (el && typeof el.focus === 'function') el.focus({ preventScroll: true }); };
  const insideOverlay = (/** @type {Element | null} */ el) => !!el && el !== /** @type {Document} */ (doc).body && typeof /** @type {HTMLElement} */ (overlay).contains === 'function' && /** @type {HTMLElement} */ (overlay).contains(el);

  function sync() {
    if (!doc || !overlay) return;
    const now = isUp();
    if (now && !was) {
      opener = doc.activeElement && doc.activeElement !== doc.body && !insideOverlay(doc.activeElement) ? doc.activeElement : null;
      lastId = '';
      setInert(true);
      focus(overlay.querySelector(PRIMARY) || overlay.querySelector('button'));
    } else if (now && was) {
      // the card was drawn afresh (a switch flipped): focus fell to the page, so put it back where she was
      const a = doc.activeElement;
      if (!a || a === doc.body || !insideOverlay(a)) {
        const same = lastId ? overlay.querySelector(`#${lastId}`) : null;
        focus(same || overlay.querySelector(PRIMARY) || overlay.querySelector('button'));
      }
    } else if (!now && was) {
      setInert(false);
      const a = doc.activeElement;
      // only move focus if it was left stranded by the card going away
      if (!a || a === doc.body || insideOverlay(a)) {
        const back = (opener && opener.isConnected !== false ? opener : null) || doc.querySelector('#tui-pause');
        focus(back);
      }
      opener = null;
    }
    was = now;
  }

  function start() {
    if (!overlay) return;
    overlay.addEventListener('focusin', (e) => { if (e.target && e.target.id) lastId = e.target.id; });
    if (observe && typeof MutationObserver !== 'undefined') {
      new MutationObserver(sync).observe(overlay, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    }
    sync();
  }

  return { sync, start, isUp };
}
