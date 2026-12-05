// Two tabs of the game on one device (engineering review 2026-12-05, #5). Each tab keeps the
// whole save in memory and writes all of it, so a tab left open would write its older copy over
// the walks played in the other one. When another tab writes this player's save, this tab stops
// writing (progression.standDown, and the walk note: holdResume) and shows one card: tap it and the page reloads with the newer
// save. The iOS app has one web view, so it never sees this. Lazy: loaded once after start-up.
//
// How "this player's save" is told: a storage event carries the raw key and value; the value is
// this tab's save exactly when reading the save through this tab's own storage (which may be a
// later player's scoped view, src/players.js) gives the same text. No key names are guessed.

import { holdResume } from './game/walkresume.js';

/**
 * @param {{ win: Window, storage: { getItem(k: string): string | null }, saveKey: string,
 *   progression: { standDown(): void }, doc?: Document }} opts
 * @returns {() => void} stops watching
 */
export function watchOtherTabs({ win, storage, saveKey, progression, doc = win.document }) {
  let shown = false;
  /** @param {StorageEvent} e */
  const onStorage = (e) => {
    if (shown || e.key === null || e.newValue === null) return;
    let mine = /** @type {string | null} */ (null);
    try { mine = storage.getItem(saveKey); } catch { return; }
    if (mine !== e.newValue) return; // another player's save, a setting, or nothing of this cat's
    shown = true;
    progression.standDown();
    holdResume(storage);
    showCard(win, doc);
  };
  win.addEventListener('storage', onStorage);
  return () => win.removeEventListener('storage', onStorage);
}

export const OTHER_TAB_LINE = 'Whisker Walk is open in another tab, and that one saved. Tap here to carry on in this one.';

/** @param {Window} win @param {Document} doc */
function showCard(win, doc) {
  const card = doc.createElement('button');
  card.type = 'button';
  card.className = 'other-tab-card';
  card.textContent = OTHER_TAB_LINE;
  card.style.cssText = 'position:fixed;inset:0;z-index:2147483647;width:100%;height:100%;border:0;padding:2rem;'
    + 'background:rgba(20,24,40,0.92);color:#fff;font:600 1.4rem/1.5 system-ui,sans-serif;text-align:center;cursor:pointer;';
  card.addEventListener('click', () => win.location.reload());
  doc.body.appendChild(card);
}
