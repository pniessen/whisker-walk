// The words on the screen for the pads: which menu is up, the Ready card's line, the buttons strip, the join pill and the
// lost-pad card. Lifted out of start() (src/coop/index.js).
import { phrase } from '../clanphrases.js';
import { glyphify, plainify } from '../tv/glyphs.js';
/** @typedef {import('../types/coop.js').CoopKit} CoopKit */

export function createLines(/** @type {CoopKit} */ kit, /** @type {(toast: boolean) => void} */ leave) {
  const { ctx, state, w, hub, doc, cards, kinds, nameOne, nameTwo } = kit;

  function lostCard() {
    const slot = state.seats.findIndex((x) => x?.lost);
    if (!state.joined || slot < 0 || w.dismissed) { cards?.hideLost(); return; }
    cards?.showLost({
      title: phrase('coop.lost.title', slot === 0 ? nameOne() : nameTwo()),
      hint: phrase('coop.lost.hint'),
      wait: phrase('coop.lost.wait'),
      without: phrase('coop.lost.without'),
      onWait: () => { w.dismissed = true; cards.hideLost(); },
      onWithout: () => { if (slot === 1) leave(true); else hub.release(0); cards.hideLost(); },
    });
  }

  /** What is on the screen for the pads: 'walk', the Ready card ('ready'), the pause card ('pause'), the world map ('map'), a place card with a price on it ('buy'), or 'other' (home base, the dressing room, the shops). */
  function menuKind() {
    if (ctx.menuKind) return ctx.menuKind();
    if (ctx.player?.engaged) return 'walk';
    if (typeof doc?.querySelector !== 'function') return 'unknown'; // no page to look at: nothing is shared
    const q = (/** @type {string} */ x) => doc.querySelector(x);
    if (q('#btn-resume')) return w.cur && !w.cur.started ? 'ready' : 'pause';
    if (q('[data-sheet="places"]')) return q('.wm-card-buy') ? 'buy' : 'map';
    return 'other';
  }

  // The Ready card's own line about two players, put into the card each frame it is missing (the card is rewritten now and then).
  let readyEl = /** @type {HTMLElement | null} */ (null), readyHost = /** @type {Element | null} */ (null);
  function readyLine(/** @type {boolean} */ show) {
    const host = show ? (ctx.readyHost ? ctx.readyHost() : doc?.querySelector?.('.pause-card .screen-body')) : null;
    if (!host) { readyEl?.remove?.(); readyEl = null; readyHost = null; return; }
    if (!readyEl || readyEl.isConnected === false || readyHost !== host) {
      readyEl?.remove?.();
      readyEl = /** @type {HTMLElement} */ (/** @type {Document} */ (doc).createElement('p'));
      readyEl.className = 'coop-ready';
      readyEl.setAttribute('role', 'status');
      host.appendChild(readyEl);
      readyHost = host;
    }
    const text = state.joined ? `${phrase('coop.ready.in', nameOne(), nameTwo())} ${phrase('coop.ready.swap')}` : phrase('coop.ready.join');
    if (readyEl.dataset.text !== text) {
      readyEl.dataset.text = text;
      readyEl.innerHTML = glyphify(text, w.padKindNow);
      readyEl.setAttribute('aria-label', plainify(text, w.padKindNow));
    }
  }

  // The standing strip of each player's own buttons, in that player's own pad pictures, while two cats walk.
  function hintStrip(/** @type {boolean} */ show) {
    if (!cards) return;
    if (!show) { cards.showHints(null); return; }
    const t = [phrase('coop.hints.one', nameOne()), phrase('coop.hints.two', nameTwo())];
    cards.showHints(t.map((x, i) => glyphify(x, kinds[i])), t.map((x, i) => plainify(x, kinds[i])));
  }

  function joinPill(/** @type {import('../types/coop.js').PadSnapshot[]} */ pads, /** @type {boolean} */ engaged, /** @type {boolean} */ couch) {
    if (!cards) return;
    if (!couch || !w.cur || !engaged || state.joined || pads.length === 0) { cards.hideJoin(); return; }
    if (!state.ready) {
      if (pads.length >= 2) cards.showJoin(glyphify(phrase('coop.notready'), w.padKindNow), plainify(phrase('coop.notready'), w.padKindNow));
      else cards.hideJoin();
      return;
    }
    const text = phrase('coop.join');
    cards.showJoin(glyphify(text, w.padKindNow), plainify(text, w.padKindNow));
  }

  return { lostCard, menuKind, readyLine, hintStrip, joinPill };
}
