// The home screen's nearby part (split out of createHomeBase in src/ui/homebase.js; pure move). It shares the screen's state through `S`
// (src/ui/homebasestate.js), the options and fixed helpers through `P`, and its functions with the other parts through `H`.
import { validPetName, safeRemoteName } from '../net.js';
import { note } from '../diagnostics.js';

export function createHomeNearby(/** @type {import('../types/ui-home.js').HomeCtx} */ ctx) {
  const { P, H } = ctx;
  const S = /** @type {ReturnType<typeof import('./homebasestate.js').createHomeState>} */ (ctx.S);
  const { homeVisible, nearby, onCardsClosed, progression, rooms, root } = P;
  let nearbyShown = /** @type {ReturnType<typeof nearbyCardDue>} */ (null); // the room the card is for
  let nearbyBusy = false; // a Join from the card is on its way

  function removeNearbyCard() {
    if (!S.nearbyEl) return;
    S.nearbyEl.remove();
    S.nearbyEl = null;
    nearbyShown = null;
    S.nearbyNotNow = null;
  }

  function nearbyCardDue() {
    if (!nearby?.available || nearbyBusy || !S.shown || !S.greeted || !homeVisible()) return null;
    if (S.openSheet || S.dressing?.ui?.builder || S.newsEl || S.noticeEl || S.momentEl || H.visitOpen() || H.confirmCard.isOpen()) return null;
    return nearby.cardRoom(); // null while a room is pending
  }

  function syncNearbyCard() {
    if (!nearby?.available) return;
    const due = nearbyCardDue();
    if (S.nearbyEl && (!due || due.code !== /** @type {NonNullable<typeof nearbyShown>} */ (nearbyShown).code)) removeNearbyCard();
    if (!due || S.nearbyEl) return;
    nearbyShown = due;
    S.nearbyEl = document.createElement('div');
    S.nearbyEl.id = 'nearby-card';
    S.nearbyEl.className = 'colony-news nearby-card';
    S.nearbyEl.setAttribute?.('data-pad-layer', '');
    const card = document.createElement('div');
    card.className = 'colony-news-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-label', 'A friend exploring nearby');
    card.setAttribute('tabindex', '-1');
    const line = document.createElement('p');
    line.className = 'colony-notice-line';
    line.textContent = `${safeRemoteName(due.name)} is exploring nearby. Join?`; // text, never markup
    const codeLine = document.createElement('p');
    codeLine.className = 'nearby-card-code';
    codeLine.textContent = H.nearbyCodeLine(due.code);
    const btns = document.createElement('div');
    btns.className = 'nearby-card-btns';
    const join = document.createElement('button');
    join.type = 'button';
    join.className = 'colony-news-btn';
    join.textContent = 'Join';
    join.addEventListener('click', () => joinNearby(due.code, null));
    const later = document.createElement('button');
    later.type = 'button';
    later.className = 'nearby-card-later';
    later.textContent = 'Not now';
    const notNow = () => {
      nearby.dismiss(due.code); // its change comes back here and takes the card down
      removeNearbyCard();
      // the cards that waited behind this one may go up now
      if (!H.showClanMoment()) { try { onCardsClosed?.(); } catch (err) { console.warn('Whisker Walk: cards-closed hook failed', err); note('ui', err); } }
    };
    later.addEventListener('click', notNow);
    S.nearbyNotNow = notNow;
    S.nearbyEl.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') notNow();
    });
    btns.append(join, later);
    card.append(line, codeLine, btns);
    S.nearbyEl.append(card);
    root.after(S.nearbyEl);
    // The card takes focus, not Join: it arrives by itself, and an Enter
    // already on its way to Start must never join a room.
    try { card.focus?.({ preventScroll: true }); } catch { /* a nicety */ }
  }

  // Join a room found nearby, from a row's button (btn) or from the card
  // (btn null). The join itself is the typed code's: rooms.join(code), which
  // checks the code's shape again. Without a cat name there is nobody to
  // join as, so she is taken to the name box and told why.
  // No friend name yet: Play together says so above the name box (why:
  // 'walk' or 'colony'), and the box takes focus.
  function needName(why = 'walk') {
    S.nameNeeded = why;
    if (S.openSheet === 'together') H.render(); else H.setSheet('together');
    // The box sits under Friends, below the choices, the code box and the
    // rooms nearby, so it may be off the screen: the reason line and the box
    // are brought into view, then she is put in the box.
    try {
      root.querySelector('.wt-name-needed')?.scrollIntoView?.({ block: 'nearest' });
      const box = root.querySelector('#wt-petname-input');
      box?.scrollIntoView?.({ block: 'nearest' });
      box?.focus?.({ preventScroll: true });
    } catch { /* a nicety */ }
  }

  /** @param {string} code */
  async function joinNearby(/** @type {string} */ code, /** @type {(HTMLElement & { disabled?: boolean }) | null} */ btn) {
    if (nearbyBusy) return;
    const fromCard = !btn;
    if (!validPetName(progression.state.petName ?? '')) {
      removeNearbyCard();
      needName();
      return;
    }
    S.joinError = null;
    if (btn) btn.disabled = true;
    nearbyBusy = true;
    removeNearbyCard();
    let res;
    try { res = await rooms.join(code); } catch { res = { ok: false }; } finally { nearbyBusy = false; }
    if (!res || !res.ok) {
      S.joinError = 'Could not join that room — try again, or type the room code.';
      S.joinOpen = true; // the room-code box is open, for the code the line asks for
      if (fromCard) /** @type {NonNullable<typeof nearby>} */ (nearby).dismiss(code); // the card does not ask again; the row stays
    }
    if (!homeVisible()) return; // a walk began meanwhile
    // From the card she lands in the room: who is in it, and Start.
    if (fromCard && S.openSheet !== 'together') H.setSheet('together'); else H.render();
  }

  // Tells game/nearby.js what is showing (it decides what the app may do on
  // the local network from that), and counts opening Play together as the
  // first use. Called wherever the pairing poll is synced: after every
  // render, and on show and hide.
  function syncNearby() {
    if (!nearby?.available) return;
    const visible = homeVisible();
    if (visible && S.openSheet === 'together') nearby.noteOptIn();
    nearby.setScreen(!visible ? 'hidden' : !S.openSheet ? 'home' : S.openSheet === 'together' ? 'together' : 'other');
    // Whether the device is online by choice can change with no change of
    // screen (a walking name saved, a cloud save linked, online data
    // deleted): game/nearby.js asks again here. It only tells the app when
    // the answer is different.
    nearby.refresh();
    syncNearbyCard();
  }
  Object.assign(H, { removeNearbyCard, syncNearbyCard, needName, joinNearby, syncNearby });
}
