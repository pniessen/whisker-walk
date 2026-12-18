// The home screen's delegated click handler (split out of createHomeBase in src/ui/homebase.js): the first group of branches here, the rest in
// src/ui/hometogetherclick.js and src/ui/homesettingsclick.js. Each reads the screen's state through `S` (one object, shared with homebase.js)
// and everything else through `ctx`.
import { PICK_ATTR, MOMENT_ATTR } from './clanpicker.js';
import { sanitizeInviteCode, confirmClickAllowed } from './colonypanel.js';
import { spendAsk } from './confirmcard.js';
import { moveById } from '../fightmoves.js';
import { note, track } from '../diagnostics.js';
import { createTogetherClicks } from './hometogetherclick.js';
import { createSettingsClicks } from './homesettingsclick.js';
import { CONTINUE } from './homeclicksig.js';

export function createHomeHandlers(ctx) {
  const { progression, album, onStartWalk, sync, cloud, colonySync, reload, S, root, bringHere, kitNow, openFresh, switchPlayerTo, runPairing, runTrade, showNotice, confirmCard, needName, showClanMoment, openDen, haveCat, setSheet, sheetBack, render, ownTap, dropStoryCard, pickClan, back, onMapSound } = ctx;

  const { clickTogether } = createTogetherClicks(ctx);
  const settingsClicks = createSettingsClicks(ctx);
  const { clickSettings } = settingsClicks;

  /** @param {Event} ev */
  async function onClick(ev) {
    const e = /** @type {import('../types/domevent.js').TargetEvent<PointerEvent>} */ (ev);
    // Three groups, in the order the branches always ran; a group that handles the tap returns (a promise, when it has to wait), CONTINUE means try the next.
    const a = clickHome(e); if (a !== CONTINUE) return a;
    const b = clickTogether(e); if (b !== CONTINUE) return b;
    return clickSettings(e);
  }

  /** @param {import('../types/domevent.js').TargetEvent<PointerEvent>} e */
  function clickHome(e) {
    // The dressing room's own controls (portraits, slots, picker, places,
    // the wardrobe, the sheet doors and tiles) go to its controller first.
    if (ownTap(e)) return; // the story line, My cats
    if (S.dressing && S.dressing.handleClick(e)) return;
    if (e.target.closest?.('#hb-back')) {
      sheetBack();
      return;
    }
    if (e.target.closest?.('#hb-home')) {
      setSheet(null);
      return;
    }
    // Change place's clan line (Choose, or Change once picked): the cards again.
    if (e.target.closest?.(`[${MOMENT_ATTR}]`)) {
      showClanMoment({ force: true });
      return;
    }
    const buyMoveBtn = e.target.closest?.('[data-buy-move]');
    if (buyMoveBtn) {
      // Learn now only asks; Yes is the same buyMove as before.
      const id = buyMoveBtn.dataset.buyMove;
      const m = progression.canBuyMove(id) ? moveById(id) : null;
      if (!m) return;
      const q = String(id).replace(/["\\]/g, '');
      confirmCard.ask({
        ...spendAsk({ kind: 'move', name: m.name, price: /** @type {number} */ (m.price), points: progression.state.points }),
        returnFocus: () => root.querySelector(`[data-buy-move="${q}"]`)?.focus?.({ preventScroll: true }),
        onYes: () => {
          progression.buyMove(id); // refused (and nothing spent) if she can no longer afford it
          render();
          // its button is gone once learned: the sheet's way back
          if (!root.querySelector(`[data-buy-move="${q}"]`)) root.querySelector('#hb-back, #hb-home')?.focus?.({ preventScroll: true });
        },
      });
      return;
    }
    const clanCard = e.target.closest?.(`[${PICK_ATTR}]`);
    if (clanCard) {
      track('clan-pick', { at: 'pill', id: clanCard.dataset.clanPick }); pickClan(clanCard.dataset.clanPick);
      return;
    }
    // Colony, no walking name yet: its button leads to the name box.
    if (e.target.id === 'colony-pair-name') {
      needName('colony');
      return;
    }
    if (e.target.id === 'colony-pair-open') {
      return (async () => {
        await runPairing(() => colonySync.pairing.open());
        return;
      })();
    }
    if (e.target.id === 'colony-pair-join') {
      return (async () => {
        const input = root.querySelector('#colony-pair-code');
        S.pairCode = sanitizeInviteCode(input ? input.value : S.pairCode);
        await runPairing(() => colonySync.pairing.join(S.pairCode), () => { S.pairCode = ''; });
        return;
      })();
    }
    if (e.target.id === 'colony-pair-yes' || e.target.id === 'colony-pair-no') {
      return (async () => {
        const accept = e.target.id === 'colony-pair-yes';
        await runPairing(() => colonySync.pairing.answer(accept));
        return;
      })();
    }
    // Trading. Every button carries data-trade-action. "accept" (the Swap!
    // button) only asks "are you sure?": it must NOT answer. The swap is final,
    // so the answer goes out only from "confirm" (Yes — swap forever).
    const tradeBtn = e.target.closest('[data-trade-action]');
    if (tradeBtn && colonySync) {
      return (async () => {
        const action = tradeBtn.dataset.tradeAction;
        const id = Number(tradeBtn.dataset.tradeId);
        const hasId = Number.isSafeInteger(id) && id > 0;
        if (S.tradeBusy) return;
        if (action === 'offer') {
          const give = root.querySelector('[data-trade-give]');
          const want = root.querySelector('[data-trade-want]');
          if (!give || !want) return;
          S.tradeGive = give.value;
          S.tradeWant = want.value;
          await runTrade(() => colonySync.trade.offer(S.tradeGive, S.tradeWant));
        } else if (action === 'cancel' && hasId) {
          await runTrade(() => colonySync.trade.cancel(id));
        } else if (action === 'decline' && hasId) {
          await runTrade(() => colonySync.trade.answer(id, false));
        } else if (action === 'accept' && hasId) {
          S.tradeConfirmId = id;
          S.tradeConfirmShownAt = Date.now();
          S.tradeError = null;
          render();
        } else if (action === 'back') {
          S.tradeConfirmId = null;
          render();
        } else if (action === 'confirm' && hasId) {
          // The swap is final: only a deliberate second click counts, never the tail of a double-tap on Swap! (see confirmClickAllowed).
          if (!confirmClickAllowed({ confirmId: S.tradeConfirmId, id, shownAt: S.tradeConfirmShownAt, now: Date.now(), detail: e.detail })) return;
          await runTrade(() => colonySync.trade.answer(id, true));
        }
        return;
      })();
    }
    const cTile = e.target.closest?.('[data-colony-open],[data-colony-close]'); if (cTile) { S.colonyOpenCat = cTile.dataset.colonyOpen || null; render(); return; }
    // Watch again (the journal, cut scenes slice 2): a solo walk to the scene's place, which plays that scene once. The chime is the reaction
    // at the press; the walk's own load is the rest. The button is drawn only where she can walk to the place (journalpage.js reach).
    const watch = e.target.closest?.('[data-scene-watch]');
    if (watch) { onMapSound?.('chime'); onStartWalk({ duskMode: false, watch: String(watch.dataset.sceneWatch) }); return; }
    if (e.target.id === 'btn-start') {
      if (S.dressing && !S.dressing.startAllowed({ detail: e.detail })) return; // the tail of a double-tap on Done
      const dusk = root.querySelector('#dusk-toggle');
      // A previewed cat or a tried-on accessory is never walked: the walk
      // reads the save's equipped cat and accessories (Review Focus 1).
      // Start is never beside the dusk switch now (it is in Change place, which
      // has no dock), so the choice made there stands (while the Glow Collar
      // that allows it is still on).
      const duskMode = dusk ? !!dusk.checked : !!(S.duskWanted && progression.state.equipped.collar === 'glow');
      S.dressing?.clearPreview();
      dropStoryCard();
      // Redraw without the preview, so "(trying)" can't linger if this start
      // doesn't leave home (a room start that fails).
      render();
      onStartWalk({ duskMode });
      return;
    }
    if (e.target.closest?.('#btn-have-cat')) {
      haveCat();
      return;
    }
    if (e.target.closest?.('#btn-visit-den') || e.target.closest?.('#btn-my-den')) {
      openDen();
      return;
    }
    // Start over asks first, in the page (window.confirm is a silent "no" in
    // the iOS app). Progression keeps a copy of what it erases, which Cloud
    // save can bring back; the album's photos are not kept.
    // "Play the first walk again": the next solo walk on the street is the
    // guided first walk (no second gift: progression gives it once a save).
    if (e.target.id === 'set-replay-first' || e.target.closest?.('#set-replay-first')) { // the tap may land on its icon or words
      progression.setTutorialFirst?.(null);
      S.replayNote = true;
      render();
      return;
    }
    if (e.target.id === 'btn-fresh' || e.target.id === 'btn-fresh-back') {
      openFresh(e.target.id === 'btn-fresh-back');
      return;
    }
    const swBtn = e.target.closest?.('[data-switch-player]');
    if (swBtn && !swBtn.disabled) { switchPlayerTo(swBtn.getAttribute('data-switch-player')); return; }
    if (e.target.id === 'btn-reset') {
      confirmCard.ask({
        text: 'Erase all progress and start over?',
        note: sync && sync.available ? 'A copy is kept, so Cloud save ☁️ can bring it back. Photos are not kept.' : '',
        yes: 'Yes, start over',
        danger: true,
        returnFocus: () => root.querySelector('#btn-reset')?.focus?.({ preventScroll: true }),
        onYes: () => {
          progression.reset();
          album.clear();
          S.backupMsg = null;
          S.dressing?.clearPreview(); // a preview of the old save means nothing now
          S.openSheet = null; // back to the (fresh) cat
          render();
          root.scrollTop = 0;
        },
      });
      return;
    }
    // Cloud save's kept copies: put one back, after asking.
    const restoreBtn = e.target.closest?.('[data-backup-restore]');
    if (restoreBtn) {
      const kind = /** @type {string} */ (restoreBtn.getAttribute('data-backup-restore'));
      if (!Object.hasOwn(kitNow().BACKUP_ASK, kind)) return;
      confirmCard.ask({
        ...kitNow().BACKUP_ASK[kind],
        returnFocus: () => root.querySelector(`[data-backup-restore="${kind}"]`)?.focus?.({ preventScroll: true }),
        onYes: () => {
          let ok = false;
          try { ok = progression.restoreBackup(kind); } catch (err) { console.warn('Whisker Walk: restore failed', err); note('save', err); }
          if (ok) S.dressing?.clearPreview();
          S.backupMsg = ok ? 'Done! Your earlier progress is back.' : 'That didn’t work, so nothing was changed.';
          // an Undo that put an earlier cat's key back needs the same one reload
          if (ok && progression.takeKeyChanged?.()) { bringHere(); return; }
          render();
          // a copy from before Rosa's retirement says her farewell, as a cloud load does
          if (ok) {
            const farewell = progression.takeFarewell();
            if (farewell) showNotice(farewell);
          }
        },
      });
      return;
    }
    // A picked star name goes through the same validated path as the text
    // field: the chosen name IS state.petName (no new field, spec §6.1).
    return CONTINUE;
  }

  return { onClick, onSubmit: settingsClicks.onSubmit, onInput: settingsClicks.onInput, onChange: settingsClicks.onChange };
}
