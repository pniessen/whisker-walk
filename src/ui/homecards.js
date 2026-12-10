// The home screen's cards part (split out of createHomeBase in src/ui/homebase.js; pure move). It shares the screen's state through `S`
// (src/ui/homebasestate.js), the options and fixed helpers through `P`, and its functions with the other parts through `H`.
import { createConfirmCard } from './confirmcard.js';
import { note } from '../diagnostics.js';

export function createHomeCards(/** @type {import('../types/ui-home.js').HomeCtx} */ ctx) {
  const { P, H } = ctx;
  const S = /** @type {ReturnType<typeof import('./homebasestate.js').createHomeState>} */ (ctx.S);
  const { homeVisible, onCardsClosed, progression, root } = P;

  // ---- "While you were out" (Task 10) ---------------------------------------
  // The card lives OUTSIDE #homebase: render() rebuilds root.innerHTML on every
  // roster change and sync, which would wipe a card mounted inside it.
  const utcToday = () => new Date().toISOString().slice(0, 10);
  let newsShown = /** @type {object | null} */ (null); // what the card displayed, for markColonySeen on dismiss

  /** @param {boolean} markSeen */
  function closeNews(/** @type {boolean} */ markSeen) {
    if (!S.newsEl) return;
    S.newsEl.remove();
    S.newsEl = null;
    const seen = newsShown;
    newsShown = null;
    // Dismissing is what marks it read; closing because a walk began is not.
    // Only what the card showed is marked, not what merged while it was up.
    if (markSeen) {
      try { progression.markColonySeen(utcToday(), seen || undefined); } catch (err) { console.warn('Whisker Walk: could not mark news seen', err); note('save', err); }
      H.showClanMoment(); // it waited for this card
    }
    H.syncNearbyCard();
  }

  // showNews(html, seen): put the card over the home base. html is renderNewsHtml's
  // output (already escaped); '' or a card already up shows nothing. `seen` is
  // colonyNews's snapshot of what the card shows, marked read on dismiss. Returns
  // whether it was shown.
  /** @param {string} html @param {object | null} [seen] */
  function showNews(/** @type {unknown} */ html, /** @type {object | null | undefined} */ seen) {
    if (typeof html !== 'string' || !html || S.newsEl || S.noticeEl || S.momentEl || H.visitOpen() || confirmCard.isOpen() || !homeVisible()) return false;
    newsShown = seen && typeof seen === 'object' ? seen : null;
    S.newsEl = document.createElement('div');
    S.newsEl.id = 'colony-news';
    S.newsEl.className = 'colony-news';
    S.newsEl.setAttribute?.('data-pad-layer', '');
    S.newsEl.innerHTML = html;
    S.newsEl.addEventListener('click', (ev) => { const e = /** @type {import('../types/domevent.js').TargetEvent<PointerEvent>} */ (ev);
      if (e.target.id === 'colony-news-ok') closeNews(true);
    });
    S.newsEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeNews(true);
    });
    root.after(S.newsEl);
    H.syncNearbyCard(); // the nearby card steps aside
    S.newsEl.querySelector('#colony-news-ok')?.focus();
    return true;
  }

  let noticeClosed = /** @type {(() => void) | null} */ (null); // the open card's own "it was seen" hook (a step card), or null
  function closeNotice(seen = true) {
    if (!S.noticeEl) return;
    S.noticeEl.remove();
    S.noticeEl = null;
    const done = noticeClosed;
    noticeClosed = null;
    if (seen !== false) { try { done?.(); } catch (err) { note('ui', err); } }
    if (!H.showMovedNotice() && !H.showClanMoment()) H.showRoleStep(); // it waited for this card
    H.syncNearbyCard();
  }

  // opts (a step card): title (a heading above the line), ok (the button's words), celebrate (a gentle
  // sparkle; left off for reduced motion), onClose (runs once when she closes it, not when a walk starts).
  /** @param {string} text @param {{ title?: string, ok?: string, celebrate?: boolean, onClose?: (() => void) | null }} [opts] */
  function showNotice(/** @type {unknown} */ text, /** @type {import('../types/ui-home.js').NoticeOpts} */ opts = {}) {
    if (typeof text !== 'string' || !text || S.noticeEl || S.momentEl || H.visitOpen() || confirmCard.isOpen() || !homeVisible()) return false;
    S.noticeEl = document.createElement('div');
    S.noticeEl.id = 'home-notice';
    S.noticeEl.className = 'colony-news';
    S.noticeEl.setAttribute?.('data-pad-layer', '');
    const card = document.createElement('div');
    card.className = 'colony-news-card';
    if (typeof opts.title === 'string' && opts.title) {
      const h = document.createElement('h2');
      h.className = `role-up-title${opts.celebrate ? ' celebrate' : ''}`;
      h.textContent = opts.title;
      card.append(h);
    }
    const line = document.createElement('p');
    line.className = 'colony-notice-line';
    line.textContent = text;
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'colony-news-btn';
    ok.textContent = typeof opts.ok === 'string' && opts.ok ? opts.ok : 'OK';
    ok.addEventListener('click', /** @type {any} */ (closeNotice));
    S.noticeEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeNotice();
    });
    card.append(line, ok);
    S.noticeEl.append(card);
    noticeClosed = typeof opts.onClose === 'function' ? opts.onClose : null;
    root.after(S.noticeEl);
    H.syncNearbyCard(); // the nearby card steps aside
    ok.focus();
    return true;
  }

  // "Are you sure?" (confirmcard.js), for Start over and putting a kept copy
  // back. It goes up only when no other card is, and they wait for it.
  const confirmCard = createConfirmCard({
    mount: (/** @type {HTMLElement} */ el) => {
      root.after(el);
      H.syncNearbyCard(); // the nearby card steps aside
    },
    // A celebration put away under a sheet does not hold up that sheet's own
    // question (Start over, Unlink…).
    blocked: () => !homeVisible() || !!(S.newsEl || S.noticeEl || S.momentEl || H.celebration.isShowing()),
    onClosed: () => {
      // the cards that waited behind this one may go up now
      if (!H.showClanMoment()) { try { onCardsClosed?.(); } catch (err) { console.warn('Whisker Walk: cards-closed hook failed', err); note('ui', err); } }
      H.syncNearbyCard();
    },
  });
  Object.assign(H, { utcToday, closeNews, showNews, closeNotice, showNotice, confirmCard });
}
