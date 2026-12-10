// The home screen's moments part (split out of createHomeBase in src/ui/homebase.js; pure move). It shares the screen's state through `S`
// (src/ui/homebasestate.js), the options and fixed helpers through `P`, and its functions with the other parts through `H`.
import { CATALOG, asFiniteNonNeg } from '../progression.js';
import { activeCat } from '../customcats.js';
import { PICK_ATTR, MOMENT_SEEN_KEY, clanPickerModel, clanMomentDue, renderClanMomentHtml } from './clanpicker.js';
import { isMilestone, welcomeLine } from '../visits.js';
import { createVisitCelebration } from './visitcelebration.js';
import { note, track } from '../diagnostics.js';


// How long the welcome line stays before it is removed (its CSS fade ends
// just before this).
const WELCOME_MS = 4600;


// The once-per-device card for a player whose save came from Legacy Edition (retired 2026-11-28, docs/superpowers/specs/2026-11-28-legacy-retirement-design.md).
// Plain words, no series word in it, so it reads the same in both word sets. The owner approves the text.
const MOVED_TITLE = 'Legacy Edition has moved on';

const MOVED_TEXT = 'Nothing is lost. Your cat, your paws, your outfits and every place you opened are all still yours. There are new places to find on the map, and more golden mice to look for, so your count may look bigger. Have fun!';

export function createHomeMoments(/** @type {import('../types/ui-home.js').HomeCtx} */ ctx) {
  const { P, H } = ctx;
  const S = /** @type {ReturnType<typeof import('./homebasestate.js').createHomeState>} */ (ctx.S);
  const { getIsTouch, homeVisible, onCardsClosed, onCelebrate, progression, root, settings } = P;
  const momentStore = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };
  let dismissedAt = /** @type {number | null} */ (null); // her walk count at "Not yet": offered again once she has walked since
  function momentSeen() {
    try { const v = momentStore()?.getItem?.(MOMENT_SEEN_KEY); if (dismissedAt === null && v != null) dismissedAt = Number(v) || 0; } catch { /* no storage */ }
    return dismissedAt !== null && walkCount(progression.state) <= dismissedAt;
  }
  function markMomentSeen() {
    try { momentStore()?.setItem?.(MOMENT_SEEN_KEY, String(dismissedAt = walkCount(progression.state))); } catch { dismissedAt = walkCount(progression.state); /* private window: this session only */ }
  }
  function closeClanMoment(/** @type {boolean} */ seen) {
    if (!S.momentEl) return;
    S.momentEl.remove();
    S.momentEl = null;
    if (!seen) return; // a walk is starting: nothing more goes up now
    markMomentSeen();
    try { root.querySelector('#btn-start')?.focus?.({ preventScroll: true }); } catch { /* a nicety */ }
    // the news card gave way to the moment: it may show now
    try { onCardsClosed?.(); } catch (err) { console.warn('Whisker Walk: cards-closed hook failed', err); note('ui', err); }
    H.syncNearbyCard();
  }
  // A save that came from Legacy Edition (state.movedFromLegacy, never stored): the notice waits here until this device has shown it (the
  // device setting legacyMoveWalks holds her walk count then, or null), and the pick-your-crew card waits for her NEXT walk after it.
  const walkCount = (/** @type {import('../types/save.js').State} */ s) => Object.values(s.walks ?? {}).reduce((n, v) => n + (Number.isFinite(v) ? v : 0), 0);
  const movedHold = (/** @type {import('../types/save.js').State & { movedFromLegacy?: boolean }} */ s) => {
    if (!s.movedFromLegacy || !settings) return false;
    const at = settings.get('legacyMoveWalks');
    return at === null || walkCount(s) <= at;
  };
  function showMovedNotice() {
    const s = /** @type {import('../types/save.js').State & { movedFromLegacy?: boolean }} */ (progression.state);
    if (!settings || !s.movedFromLegacy || settings.get('legacyMoveWalks') !== null) return false;
    if (!S.shown || !S.greeted || !homeVisible() || S.openSheet || S.dressing?.ui?.builder || S.momentEl || S.newsEl || S.noticeEl || visitOpen() || H.confirmCard.isOpen()) return false;
    return H.showNotice(MOVED_TEXT, { title: MOVED_TITLE, ok: 'OK', onClose: () => settings.set('legacyMoveWalks', walkCount(progression.state)) });
  }
  // force: Change place's clan line (shown even after "Not yet", and with a
  // clan already picked, to change it: that line is the only way to).
  function showClanMoment({ force = false } = {}) {
    if (!S.shown || S.momentEl || S.newsEl || S.noticeEl || visitOpen() || H.confirmCard.isOpen() || !homeVisible() || S.dressing?.ui?.builder) return false;
    // home, or Change place (a border crossing lands there); never over another sheet
    if (!force && S.openSheet && S.openSheet !== 'places') return false;
    const s = /** @type {import('../types/save.js').State & { movedFromLegacy?: boolean }} */ (progression.state);
    const due = clanMomentDue(s, CATALOG) || (force && !!clanPickerModel(s).mine);
    if (!due || (!force && (momentSeen() || movedHold(s)))) return false;
    closeWelcome();
    const partner = s.colony?.partner?.petName;
    S.momentEl = document.createElement('div');
    S.momentEl.id = 'clan-moment'; track('clan-pick', { at: 'shown' });
    S.momentEl.className = 'colony-news join-moment';
    S.momentEl.setAttribute?.('data-pad-layer', '');
    S.momentEl.innerHTML = renderClanMomentHtml(clanPickerModel(s), typeof partner === 'string' && partner ? partner : 'your partner', { touch: !!getIsTouch() });
    S.momentEl.addEventListener('click', (ev) => { const e = /** @type {import('../types/domevent.js').TargetEvent<PointerEvent>} */ (ev);
      const card = e.target.closest?.(`[${PICK_ATTR}]`);
      if (card) {
        track('clan-pick', { at: 'card', id: card.getAttribute(PICK_ATTR) }); H.pickClan(/** @type {string} */ (card.getAttribute(PICK_ATTR))); // renders home under the card first,
        closeClanMoment(true); // so focus lands on the new Start
        return;
      }
      if (e.target.closest?.('.join-moment-later')) { track('clan-pick', { at: 'not-yet' }); closeClanMoment(true); }
    });
    S.momentEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { closeClanMoment(true); return; }
      // aria-modal: Tab stays inside the card
      if (e.key !== 'Tab') return;
      const btns = [...(/** @type {HTMLDivElement} */ (S.momentEl).querySelectorAll?.('button:not([aria-disabled="true"])') ?? [])];
      if (!btns.length) return;
      const i = btns.indexOf(/** @type {HTMLElement} */ (document.activeElement));
      const next = e.shiftKey ? (i <= 0 ? btns.length - 1 : i - 1) : (i === -1 || i === btns.length - 1 ? 0 : i + 1);
      e.preventDefault();
      btns[next].focus?.();
    });
    root.after(S.momentEl);
    if (!clanPickerModel(s).mine) { const mel = S.momentEl; import('./pickhelp.js').then((m) => { if (S.momentEl === mel) m.mountPickHelp(mel, clanPickerModel(progression.state)); }).catch((err) => note('ui', err)); } // help choosing: a lazy chunk
    H.syncNearbyCard(); // the nearby card steps aside
    // The card itself takes focus, not a clan: an Enter still held from the
    // button that brought her here must never pick one.
    S.momentEl.querySelector('.join-moment-card')?.focus?.({ preventScroll: true });
    return true;
  }

  // ---- Visit milestones ----------------------------------------------------
  // The celebration is mounted on document.body, outside #homebase, like the
  // news card, so render() can't wipe it. It never touches the save itself:
  // wearing happens here, and only through wearPendingVisitPrize() (a no-op
  // when nothing is pending, so a cycle-back's outfit is never changed) or the
  // explicit "Wear it" button. Every wear re-renders, so the hero cat shows the
  // prize (that is style C's reveal).
  let visitClosed = /** @type {((reason?: string) => void) | null} */ (null); // the caller's onClosed for the celebration that is up
  const celebration = createVisitCelebration(document.body, {
    onOpen: () => {
      H.confirmCard.close(); // never under the celebration: the question goes unanswered
      try { onCelebrate?.(); } catch (err) { console.warn('Whisker Walk: celebration sound failed', err); note('audio', err); }
      progression.wearPendingVisitPrize();
      H.render();
    },
    onWear: (/** @type {string} */ id) => {
      progression.equipAccessory(id);
      H.render();
    },
    onClose: (/** @type {string} */ reason) => {
      progression.wearPendingVisitPrize(); // a mid-celebration Start still wears it
      H.render();
      const cb = visitClosed;
      visitClosed = null;
      cb?.(reason);
      if (reason !== 'walk') showClanMoment(); // after the farewell and news, which go first
    },
  });
  function visitOpen() { return celebration.isOpen(); }
  // The celebration floats on document.body, so a sheet, the wardrobe or the
  // builder would sit under it: it is put away while one is open, and back
  // (still unopened, nothing marked) when home returns.
  function syncCelebration() {
    celebration.setAway(!!(S.openSheet || S.dressing?.ui?.builder || S.dressing?.ui?.choosing || S.dressing?.ui?.wardrobe));
  }
  const heroStage = () => root.querySelector('#dr-stage');

  // The welcome line: a small line over the hero stage that fades by itself
  // and never takes a click (pointer-events: none in style.css).
  let welcomeEl = /** @type {HTMLDivElement | null} */ (null);
  let welcomeTimer = /** @type {ReturnType<typeof setTimeout> | null} */ (null);
  let welcomeArmTimer = /** @type {ReturnType<typeof setTimeout> | null} */ (null);
  let welcomeArmed = false;
  // The bubble is position: fixed beside the cat's head; if the page scrolls
  // (a tap on "Where to" does) it would float over other buttons, so any
  // scroll closes it. Scrolls in the first moments (the render that put the
  // bubble up) are ignored.
  function onWelcomeScroll() { if (welcomeArmed) closeWelcome(); }
  function closeWelcome() {
    if (welcomeTimer !== null) clearTimeout(welcomeTimer);
    if (welcomeArmTimer !== null) clearTimeout(welcomeArmTimer);
    welcomeTimer = null;
    welcomeArmTimer = null;
    welcomeArmed = false;
    document.removeEventListener?.('scroll', onWelcomeScroll, { capture: true });
    welcomeEl?.remove();
    welcomeEl = null;
  }
  /** @param {string} text */
  function showWelcome(/** @type {string | null} */ text) {
    closeWelcome();
    if (!text || !homeVisible() || S.openSheet || S.dressing?.ui?.builder || S.dressing?.ui?.choosing) return;
    welcomeEl = document.createElement('div');
    welcomeEl.className = 'visit-welcome';
    welcomeEl.setAttribute('role', 'status');
    welcomeEl.textContent = text;
    let rect = /** @type {DOMRect | null} */ (null);
    try { rect = heroStage()?.getBoundingClientRect?.() ?? null; } catch { rect = null; }
    // A speech bubble that stays off the cat's face: in the stage's top-left
    // corner (the cat rests at a three-quarter turn, so that corner is empty);
    // on a narrow stage it runs along the top edge instead, above the head.
    welcomeEl.setAttribute('data-side', 'corner');
    if (rect && rect.width > 0) {
      const narrow = rect.width < 480;
      if (narrow) welcomeEl.style.fontSize = '0.8rem';
      welcomeEl.style.top = `${Math.round(rect.top + 10)}px`;
      welcomeEl.style.left = `${Math.round(rect.left + 12)}px`;
      welcomeEl.style.maxWidth = `${Math.round(narrow ? rect.width - 120 : Math.min(190, rect.width * 0.3))}px`;
    }
    document.body.appendChild(welcomeEl);
    document.addEventListener?.('scroll', onWelcomeScroll, { capture: true, passive: true });
    welcomeArmTimer = setTimeout(() => { welcomeArmTimer = null; welcomeArmed = true; }, 60);
    welcomeTimer = setTimeout(closeWelcome, WELCOME_MS);
  }

  // showVisit(result, { onClosed }): result is progression.recordVisit()'s.
  // A milestone shows the celebration and returns true; onClosed(reason) runs
  // once when it closes ('done', or 'walk' when a walk started over it).
  // Otherwise the welcome line shows, it returns false, and onClosed is not called.
  /** @param {{ milestone?: { prize?: { id: string } }, visits?: unknown } | null | undefined} result @param {{ onClosed?: ((reason?: string) => void) | null }} [opts] */
  function showVisit(result, { onClosed } = {}) {
    S.greeted = true;
    // The birthday: confetti on every open while it is on, and the song armed.
    if (H.partyOn() && homeVisible()) { H.party.burst(); H.armSong(); }
    // Hidden: a walk already started (a room partner pressed Start during the
    // splash). Nothing goes up over the walk, but the prize is still worn.
    if (!homeVisible()) {
      progression.wearPendingVisitPrize();
      return false;
    }
    const milestone = result && result.milestone;
    if (milestone && !visitOpen()) {
      visitClosed = typeof onClosed === 'function' ? onClosed : null;
      const shownOk = celebration.show(/** @type {Parameters<typeof celebration.show>[0]} */ (milestone), {
        petName: activeCat(progression.state).name || '',
        anchor: () => heroStage()?.getBoundingClientRect?.(),
        thumb: /** @type {Record<string, string> | undefined} */ (S.thumbs?.accessories)?.[/** @type {string} */ (milestone.prize?.id)],
      });
      if (shownOk) {
        // The "next thing" line now says there is a present to open.
        if (celebration.hasPresent()) H.render();
        // The badge pops once now that the greeting is in view (not on the
        // first render, which the splash covers).
        try { root.querySelector('.dr-visit')?.classList.add('pop'); } catch { /* a nicety */ }
        H.syncNearbyCard(); // the nearby card steps aside
        return true;
      }
      visitClosed = null;
    }
    const n = Math.floor(asFiniteNonNeg(result && result.visits, 0));
    // The cat speaks only on a first or milestone visit (one voice on Home).
    if (isMilestone(n)) showWelcome(welcomeLine(n));
    if (!showMovedNotice() && !showClanMoment()) H.showRoleStep();
    H.syncNearbyCard(); // the greeting has run: a room found meanwhile may ask now
    return false;
  }
  Object.assign(H, { momentStore, closeClanMoment, showMovedNotice, showClanMoment, celebration, visitOpen, syncCelebration, heroStage, closeWelcome, showVisit });
}
