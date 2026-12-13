// The home screen's Settings, Cloud save and gift-code handlers: the last group of clicks, and the submit, input and change listeners (split out of src/ui/homebaseclick.js).
import { phrase } from '../clanphrases.js';
import { sanitizeInviteCode } from './colonypanel.js';
import { loadSheetKit } from './sheetseam.js';
import { note } from '../diagnostics.js';
import { BIRTHDAY_EVENT } from '../giftevents.js';
import { chooseSplash } from '../splash/store.js';
import { safeStorage } from '../safestorage.js';

/** @param {Record<string, any>} ctx */
export function createSettingsClicks(ctx) {
  const { progression, rooms, sync, onlineDelete, cloud, settings, onSettingsChange, onTvChange, colonySync, onAudioWake, getIsTouch, reload, family, onWordsChange, S, root, party, partyOn, playBirthdaySong, settingsAdv, cl, kitNow, roleUi, catApi, loadCatlogin, onlineDeleteBlocked, confirmCard, render, back } = ctx;

  /** @param {import('../types/domevent.js').TargetEvent<PointerEvent>} e */
  async function clickSettings(e) {
    // The My role card's taps are handled by its lazy chunk (src/ui/rolecard.js).
    if (S.openSheet === 'role' && S.rolecard?.click(e, { progression, state: progression.state, ui: roleUi, render: () => render(), changed: () => rooms?.retrackProfile?.() })) return;
    // The Cloud save sheet's own taps are handled by its lazy chunk (src/ui/catlogin.js).
    if (/^(sync|catlogin)-(?!delete)/.test(e.target.id) && await (await loadCatlogin())?.click(e, cl, catApi)) return;
    if (e.target.id === 'sync-delete-online') {
      if (!onlineDelete?.available || cl.busy || onlineDeleteBlocked()) return;
      confirmCard.ask({
        ...kitNow().onlineDeleteAsk(sync?.getCode?.() ?? null),
        returnFocus: () => root.querySelector('#sync-delete-online')?.focus?.({ preventScroll: true }),
        onYes: async () => {
          if (cl.busy) return;
          cl.busy = true; S.deleting = true; S.deleteMsg = null; cl.status = null; cl.error = null; render();
          let res;
          try {
            res = await onlineDelete.run();
          } catch (err) {
            note('cloud', err);
            res = { outcome: 'offline' };
          }
          cl.busy = false; S.deleting = false;
          S.deleteMsg = kitNow().onlineDeleteMessage(res, getIsTouch());
          render();
        },
      });
      return;
    }
    if (e.target.id === 'set-crash-upload' && settings) { settings.set('crashUpload', e.target.checked === true); onSettingsChange?.(); render(); return; }
    if (settingsAdv.owns(e)) { await settingsAdv.onClick(e); return; } // sync check first: the other handlers below must not wait a tick
    if (e.target.id === 'set-muted') {
      settings.set('muted', e.target.checked);
      onSettingsChange?.();
      render();
      return;
    }
    if (e.target.id === 'set-haptics') {
      settings.set('haptics', e.target.checked);
      onSettingsChange?.();
      render();
      return;
    }
    if (e.target.id === 'set-invert-y') {
      settings.set('invertY', e.target.checked);
      onSettingsChange?.();
      render();
      return;
    }
    if (e.target.id === 'set-zoom-buttons' || e.target.id === 'set-walk-map') {
      settings.set(e.target.id === 'set-walk-map' ? 'walkMap' : 'zoomButtons', e.target.checked);
      onSettingsChange?.();
      render();
      return;
    }
    if (e.target.id === 'set-left-handed') {
      settings.set('leftHanded', e.target.checked);
      onSettingsChange?.();
      render();
      return;
    }
    if (e.target.id === 'set-reduced-motion') {
      settings.set('reducedMotion', e.target.checked);
      onSettingsChange?.();
      render();
      return;
    }
    // "Show tips": the hint lines on a walk (src/hints.js). Read live by the
    // walk, so there is nothing to push.
    if (e.target.id === 'set-show-tips') {
      settings.set('showTips', e.target.checked);
      render();
      return;
    }
    if (e.target.id === 'set-split') { settings.set('splitScreen', e.target.checked); onSettingsChange?.(); return; } // two-player split screen: takes effect from the next walk
    if (e.target.id === 'set-hide-chat') {
      settings.set('hideChat', e.target.checked);
      onSettingsChange?.(); render();
      return;
    }
    // TV mode: the chunk loads (or leaves) live, no reload. A failed load puts
    // the switch back off through refresh() (main.js).
    if (e.target.id === 'set-tv-mode') {
      settings.set('tvMode', e.target.checked);
      onTvChange?.(!!e.target.checked);
      render();
      return;
    }
    if (e.target.id === 'set-perf-readout') {
      settings.set('perfReadout', e.target.checked);
      onSettingsChange?.();
      render();
      return;
    }
  }

  // The gift-code form (delegated: render() rebuilds it). While hashing the
  // box and button are disabled, so a second submit cannot return the first
  // result. A thrown error reads as the kind 'unsupported' line.
  /** @param {Event} ev */
  async function onSubmit(ev) { const e = /** @type {import('../types/domevent.js').TargetEvent<SubmitEvent>} */ (ev);
    if (!e.target.classList || !e.target.classList.contains('redeem-form')) return;
    e.preventDefault();
    if (S.redeemBusy) return;
    // The tap that may open a birthday: sound may start now, not after the hash.
    try { onAudioWake?.(); } catch { /* the song just stays quiet */ }
    const field = root.querySelector('#redeem-input');
    if (field) S.redeemText = field.value;
    S.redeemBusy = true;
    S.redeemResult = null;
    render();
    let res;
    try {
      res = await (S.redeemer ??= (await loadSheetKit()).createRedeemer({ progression, family })).redeem(S.redeemText);
    } catch {
      res = { kind: 'unsupported' };
    }
    S.redeemBusy = false;
    S.redeemResult = res;
    if (res.kind === 'gift' || res.kind === 'used') S.redeemText = '';
    if (res.kind === 'gift') sync?.autoSync?.();
    render();
    // The birthday's own code starts the party; the brother's throws confetti.
    if (res.kind === 'gift' && Array.isArray(res.events) && res.events.includes(BIRTHDAY_EVENT) && partyOn()) {
      party.burst();
      playBirthdaySong();
    } else if (res.kind === 'gift' && res.confetti) {
      party.burst(phrase('party.time'));
    }
    if (res.kind !== 'gift') root.querySelector('#redeem-input')?.focus();
  }

  // Volume slider: a dedicated 'input' listener (fires continuously while
  // dragging) rather than the delegated click handler above — applying live
  // + patching just the % label keeps the drag smooth. A full render() here
  // would tear down and recreate the <input type="range"> element on every
  // tick, which fights native drag handling.
  /** @param {Event} ev */
  function onInput(ev) { const e = /** @type {import('../types/domevent.js').TargetEvent<InputEvent>} */ (ev);
    if (S.dressing?.handleInput(e)) return;
    if (S.catlogin?.typing(e.target, cl, catApi)) return;
    if (e.target.id === 'redeem-input') {
      S.redeemText = e.target.value;
      return;
    }
    if (e.target.id === 'wt-join-code') {
      S.joinCodeDraft = String(e.target.value ?? '').slice(0, 12);
      return;
    }
    // The pairing code box: uppercase, invite characters only, 6 at most. The
    // draft is kept so a re-render does not lose it; the box is only written
    // to when cleaning changed something, to leave the cursor alone otherwise.
    if (e.target.id === 'colony-pair-code') {
      S.pairCode = sanitizeInviteCode(e.target.value);
      if (e.target.value !== S.pairCode) e.target.value = S.pairCode;
      return;
    }
    if (!settings) return;
    // Looks only: the pink fill under a Settings slider follows the thumb.
    if (e.target.classList?.contains('settings-range')) e.target.style.setProperty('--fill', `${e.target.value}%`);
    if (e.target.id === 'set-volume') {
      const vol = Number(e.target.value) / 100;
      settings.set('volume', vol);
      onSettingsChange?.();
      const label = root.querySelector('#set-volume-value');
      if (label) label.textContent = `${e.target.value}%`;
      return;
    }
    // Music slider: same dedicated-'input'-listener pattern as the volume
    // slider above (live updates + label patch, no full render() mid-drag).
    if (e.target.id === 'set-music-volume') {
      const vol = Number(e.target.value) / 100;
      settings.set('musicVolume', vol);
      onSettingsChange?.();
      const label = root.querySelector('#set-music-volume-value');
      if (label) label.textContent = `${e.target.value}%`;
    }
  }

  // Quality select: a dedicated 'change' listener (not the delegated click
  // handler above) since choosing a <select> option doesn't reliably fire a
  // click on the <select> itself in every browser. The tier is resolved from
  // this setting at walk start (Task 5), so this never applies live — just
  // persist it and re-render to reflect the chosen value.
  /** @param {Event} ev */
  function onChange(ev) { const e = /** @type {import('../types/domevent.js').TargetEvent<Event>} */ (ev);
    if (e.target.id === 'dusk-toggle') { S.duskWanted = /** @type {boolean} */ (e.target.checked); return; }
    if (e.target.id === 'set-quality' && settings) {
      settings.set('quality', e.target.value);
      onSettingsChange?.();
      render();
      return;
    }
    if (e.target.id === 'set-map-style' && settings) { settings.set('mapStyle', e.target.value); onSettingsChange?.(); render(); return; }
    if (e.target.id === 'set-fights') { settings.set('fightButtons', e.target.value === 'Buttons'); onSettingsChange?.(); return; } // read at the next walk's start
    if (e.target.id === 'set-couch') { settings.set('couchMode', e.target.value === 'On'); onSettingsChange?.(); return; }
    if (e.target.id === 'set-holiday' && settings) { settings.set('holidayDecor', e.target.value); onSettingsChange?.(); render(); return; }
    if (e.target.id === 'set-splash') { chooseSplash(safeStorage(), e.target.value); render(); return; } // the next launch's loading screen (the unscoped ww.splash record, never the save)
    if (e.target.id === 'set-map-mode') {
      progression.setMapMode(e.target.value);
      render();
      return;
    }
    if (e.target.id === 'set-family-words') {
      progression.setWordSet(e.target.checked ? 'on' : 'off');
      onWordsChange?.();
      render();
      return;
    }
    // Trade pickers: remember the choice so a re-render (a poll, a sync) keeps it.
    if (e.target.matches && e.target.matches('[data-trade-give]')) { S.tradeGive = e.target.value; return; }
    if (e.target.matches && e.target.matches('[data-trade-want]')) { S.tradeWant = e.target.value; return; }
    // Colony dressing: a finder gives one of their cats an accessory they own
    // ("" = nothing). colonySync.dress does the save and, when paired, the
    // push; its onChange re-renders the home base (main.js wires that to
    // refresh()), and a bad item is refused there, not here.
    const dressCat = e.target.dataset.colonyDress;
    if (dressCat) {
      Promise.resolve(colonySync?.dress(dressCat, e.target.value || null))
        .then((r) => { if (r && !r.ok) render(); }, () => render()); // a refusal puts the select back
    }
  }

  return { clickSettings, onSubmit, onInput, onChange };
}
