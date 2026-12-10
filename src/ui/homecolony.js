// The home screen's colony part (split out of createHomeBase in src/ui/homebase.js; pure move). It shares the screen's state through `S`
// (src/ui/homebasestate.js), the options and fixed helpers through `P`, and its functions with the other parts through `H`.
import { escapeHtml } from '../game/util.js';
import { safeRemoteName, safeRemoteBreed } from '../net.js';
import { metOnly } from '../metplayers.js';
import { phrase } from '../clanphrases.js';
import { shouldPollPairing, pairingPending, pairingErrorLine, PAIRING_POLL_MS, theySaidNo, PAIR_DECLINED_LINE, tradeErrorLine } from './colonypanel.js';
import { sheets } from './sheetseam.js';
import { createSettingsAdvanced } from './settingsadvanced.js';
import { PAW } from './pawicon.js';
import { note } from '../diagnostics.js';


// last_seen (profiles) / a fetch timestamp rendered as a short relative
// string ("2h ago"). Anything not a valid date collapses to '' rather than
// "NaNh ago".
/** @param {string} iso */
function relativeTime(/** @type {string} */ iso) {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}


// same 1/3/6 ladder as LEVEL_ICON above, applied to a friendships row's
// greets count instead of a local friend's.
/** @param {number} greets */
function heartFor(/** @type {number} */ greets) {
  if (greets >= 6) return '💕';
  if (greets >= 3) return '♥';
  return '♡';
}

export function createHomeColony(/** @type {import('../types/ui-home.js').HomeCtx} */ ctx) {
  const { P, H } = ctx;
  const S = /** @type {ReturnType<typeof import('./homebasestate.js').createHomeState>} */ (ctx.S);
  const { cloud, colonySync, getIsTouch, homeVisible, met, myId, nearby, progression, rooms, root, toast } = P;
  let pairingWasPending = false; // a pairing was waiting when we last looked
  let lastPairStatus = /** @type {import('../types/net.js').PairingStatus | null} */ (null);     // the status noteColonyPairing last saw (for "they said no")
  let pairTimer = /** @type {ReturnType<typeof setInterval> | null} */ (null);          // THE single poll handle; null when not polling

  // Colony trading (Task 11). Kept here for the same reason as the draft code:
  // render() rebuilds the panel, which would reset the two selects and, worse,
  // forget that "Swap!" was clicked once and is waiting for its second click.
  const settingsAdv = createSettingsAdvanced({ toast: (m) => toast?.(m), render: () => H.render() });
 // colonyOpenCat: the stray card open on the strays sheet          // the selected items, remembered across renders
     // the incoming offer whose first click was made
   // when its confirm step appeared (ms): a double-tap must not reach "Yes"

  // Player pets 🐾🐾 (Task 3) — render() is synchronous and re-runs its
  // entire innerHTML on nearly every interaction (buy/equip/room changes),
  // so this section can't hold fetched data as component state the way
  // the Cloud sheet's state (cl) above: render() always emits a fresh "loading…"
  // placeholder with a stable id, and a separate async function fills it
  // in afterward. `playerPetsToken` guards re-entrancy — if render() (and
  // therefore loadPlayerPets()) runs again before an in-flight fetch
  // resolves, the stale fetch's token no longer matches and it no-ops
  // instead of writing fetched-for-the-old-DOM data into the new one.
  let playerPetsToken = 0;
  const playerPetNames = new Map(); // playerId -> safe name, from the last roster fetch
  let playerPetsShown = /** @type {{ roster: string, hidden: string } | 'failed' | null} */ (null);
 // the result line after putting a kept copy back
 // the result line after "Delete my online data"
 // that delete is on its way (cl.busy is set too)

  // The cats in the room this child can see: a hidden visitor (src/blocklist.js)
  // is not listed or named.
  const roomCats = (/** @type {import('../types/ui-home.js').RosterEntry[]} */ roster) => roster.filter((p) => !cloud?.isBlocked?.(p?.playerId));

  // "<Name> joined" for each cat that comes into the room after this child,
  // so she always knows who is there. Whoever was already in it when she
  // arrived is in the list she sees, so is not toasted.
  let arrivalsRoom = /** @type {{ code: string, ids: Set<string | undefined> } | null} */ (null); // { code, ids }
  function noteRoomArrivals() {
    const st = rooms.getState();
    if (!st) { arrivalsRoom = null; return; }
    const cats = roomCats(st.roster).filter((p) => p?.playerId !== myId);
    if (!arrivalsRoom || arrivalsRoom.code !== st.code) {
      arrivalsRoom = { code: st.code, ids: new Set(cats.map((p) => p.playerId)) };
      return;
    }
    for (const p of cats) {
      if (arrivalsRoom.ids.has(p.playerId)) continue;
      arrivalsRoom.ids.add(p.playerId);
      if (!homeVisible()) continue; // in a walk, game/walk.js says it
      try { toast?.(`${safeRemoteName(p.petName)} joined 🐾`); } catch { /* a toast is never worth a crash */ }
    }
  }

  const kitNow = () => /** @type {NonNullable<typeof sheets.kit>} */ (sheets.kit); // only called once a sheet has checked the kit is here
  const togetherCtx = () => ({ rooms, nearby, progression: /** @type {import('./togethersheet.js').TogetherProgression} */ (progression), colonySync, cloud, joinOpen: S.joinOpen, joinCodeDraft: S.joinCodeDraft, joinError: S.joinError, editingName: S.editingName, myId, roomCats, nearbyRowsHtml, petNameError: S.petNameError, nameNeeded: S.nameNeeded, getIsTouch, friendCodeBusy: S.friendCodeBusy, friendCodeError: S.friendCodeError, friendCodeSuccess: S.friendCodeSuccess, friendCodeCandidate: S.friendCodeCandidate, playerPetsShown });
  const renderWalkTogether = () => kitNow().renderWalkTogetherHtml(togetherCtx());


  // One row per room the app found nearby, each with its own Join. No row
  // when there is none: nothing says "searching", because most of the time
  // nobody is hosting and that is not a fault. The Join is never disabled:
  // with no cat name yet it leads to the name box instead (joinNearby).
  // Anyone near enough can put any cat's name on the air, so each row and
  // the card show the room code too, to check against the host's screen.
  /** @param {string} code */
  const nearbyCodeLine = (/** @type {string} */ code) => `Room ${code}: check it's the code on their screen`;
  function nearbyRowsHtml() {
    return /** @type {NonNullable<typeof nearby>} */ (nearby).rooms().map((r) => `<div class="wt-nearby-row">`
      + `<span class="wt-nearby-who">${PAW} <b>${escapeHtml(safeRemoteName(r.name))}</b> is exploring nearby</span>`
      + `<span class="wt-nearby-code">${escapeHtml(nearbyCodeLine(r.code))}</span>`
      + `<button class="primary wt-nearby-join" data-nearby-code="${escapeHtml(r.code)}">Join</button></div>`).join('');
  }

  const renderFriendCode = () => kitNow().renderFriendCodeHtml(togetherCtx());

  const renderPlayerPets = () => kitNow().renderPlayerPetsHtml(togetherCtx());

  const renderStrayFriends = () => kitNow().renderStrayFriendsHtml(togetherCtx());

  // Fetches this device's cross-walk friendships + the other players'
  // public profiles, then fills the "#player-pets-roster" placeholder that
  // render() just emitted. Must be called AFTER root.innerHTML is set (the
  // placeholder has to already exist in the DOM). Errors omit the whole
  // subsection quietly rather than leaving a stuck "loading…" — profiles
  // of players you've walked with are a nice-to-have, not core UI.
  // On the way into My clan: the next render fetches the roster afresh (the
  // last visit's rows show meanwhile, so nothing flickers).
  function wantPlayerPets() {
    S.playerPetsDue = true;
    if (playerPetsShown === 'failed') playerPetsShown = null;
  }
  async function loadPlayerPets() {
    const token = ++playerPetsToken;
    try {
      const rows = await cloud.fetchFriendships(cloud.myId);
      // Only players this device booped or added by code (src/metplayers.js):
      // anyone can write a friendships row naming this child.
      const shown = new Set(metOnly(met(), [...new Set(rows.map((/** @type {import('../types/ui-home.js').FriendshipRow} */ r) => (r.a_id === cloud.myId ? r.b_id : r.a_id)))]));
      const otherIds = [...shown];
      const profiles = otherIds.length ? await cloud.fetchProfiles(otherIds) : [];
      if (token !== playerPetsToken) return; // a newer loadPlayerPets() superseded this fetch
      const profileById = new Map(profiles.map((/** @type {import('../types/ui-home.js').ProfileRow} */ p) => [p.player_id, p]));
      playerPetNames.clear();
      for (const p of profiles) playerPetNames.set(p.player_id, safeRemoteName(p.pet_name));
      // petName/breed/last_seen all arrive from OTHER players' pushProfile
      // calls — untrusted, same class as walk-together roster names —
      // escapeHtml every one of them before interpolating. A blocked
      // playerId (Task 3 — unilateral-friendship mitigation, see
      // src/blocklist.js) is dropped from the roster entirely: greets can
      // still land on this pair server-side, but the player no longer has
      // to look at them here.
      const rowsHtml = rows
        .map((/** @type {import('../types/ui-home.js').FriendshipRow} */ r) => {
          const otherId = r.a_id === cloud.myId ? r.b_id : r.a_id;
          if (!shown.has(otherId) || cloud.isBlocked?.(otherId)) return '';
          const p = profileById.get(otherId);
          if (!p) return '';
          return `<div class="friend-row" data-player-id="${escapeHtml(otherId)}">
            <span class="friend-icon">${heartFor(r.greets)}</span>
            <span class="friend-name">${escapeHtml(safeRemoteName(p.pet_name))}</span> — ${escapeHtml(safeRemoteBreed(p.breed))}, ${escapeHtml(relativeTime(p.last_seen))}
            <button class="friend-hide" data-action="hide-player" data-player-id="${escapeHtml(otherId)}"
              aria-label="Hide ${escapeHtml(safeRemoteName(p.pet_name))}">Hide</button>
          </div>`;
        })
        .filter(Boolean)
        .join('');
      const roster = rowsHtml
        ? `<div id="player-pets-roster" class="friends-list">${rowsHtml}</div>`
        : `<div id="player-pets-roster" class="tag">No player pets yet — explore together and touch noses!</div>`;
      // The cats she hid, each with a way back. Only ids are kept on this
      // device: a name shows only when that cat came back in this fetch
      // (a cat she met); otherwise "A hidden cat". Nobody is looked up.
      const hidden = cloud.blockedPlayers?.() ?? [];
      const hiddenHtml = hidden.length
        ? `<p class="player-pets-hidden-count">Hidden cats: ${hidden.length}</p>`
          + hidden.map((/** @type {string} */ id) => {
            const name = playerPetNames.get(id);
            return `<div class="friend-row friend-row-hidden"><span class="friend-name">${name ? escapeHtml(name) : 'A hidden cat'}</span>`
              + `<button class="friend-hide" data-action="unhide-player" data-player-id="${escapeHtml(id)}"${name ? ` aria-label="Show ${escapeHtml(name)} again"` : ''}>Show again</button></div>`;
          }).join('')
        : '';
      playerPetsShown = { roster, hidden: hiddenHtml }; // kept for the renders until the sheet is opened again
      const el = root.querySelector('#player-pets-roster');
      if (el) el.outerHTML = roster; // not there when the sheet was re-rendered away (or cloud went unavailable)
      const hiddenEl = root.querySelector('#player-pets-hidden');
      if (hiddenEl) hiddenEl.innerHTML = hiddenHtml;
    } catch (err) {
      note('cloud', err);
      if (token !== playerPetsToken) return;
      playerPetsShown = 'failed';
      root.querySelector('#player-pets-section')?.remove();
    }
  }

  // Exactly one interval: started only when shouldPollPairing says so and none
  // is running, cleared the moment it no longer holds. Called after every
  // render, tab change, show and hide, so the timer can never outlive its
  // reasons (and never doubles).
  function syncPairingPoll() {
    const status = colonySync ? colonySync.status() : null;
    const want = shouldPollPairing(status, { tab: S.openSheet, visible: homeVisible() });
    if (want && pairTimer === null) {
      pairTimer = setInterval(() => {
        // Re-check on every tick: a tick must never run on stale reasons.
        if (!shouldPollPairing(/** @type {NonNullable<typeof colonySync>} */ (colonySync).status(), { tab: S.openSheet, visible: homeVisible() })) {
          syncPairingPoll();
          return;
        }
        /** @type {NonNullable<typeof colonySync>} */ (colonySync).pull(); // single-flight, never rejects; onChange re-renders on news
      }, PAIRING_POLL_MS);
    } else if (!want && pairTimer !== null) {
      clearInterval(pairTimer);
      pairTimer = null;
    }
  }

  // Toast once when a pending pairing turns into a shared colony, whichever
  // way it got there: my accept, or my join answered on a poll. The flag is
  // cleared the moment it fires, so a second render cannot repeat it.
  function noteColonyPairing(/** @type {import('../types/net.js').PairingStatus} */ status) {
    if (!colonySync) return;
    // My typed code's join vanished on a good sync and I'm still unpaired: the
    // inviter said No. Set once, here, on the transition; the next pairing
    // step clears it (runPairing).
    if (theySaidNo(lastPairStatus, status)) S.pairError = PAIR_DECLINED_LINE;
    lastPairStatus = status;
    if (status.mode === 'paired' && pairingWasPending) {
      pairingWasPending = false;
      const partner = progression.state.colony && progression.state.colony.partner;
      const name = partner && partner.petName ? String(partner.petName) : 'your partner';
      try { toast?.(phrase('mycats.nowSharing', name)); } catch { /* a toast is never worth a crash */ }
      // Deferred one tick: this runs inside render(), which runs inside the
      // in-flight pull's onChange, so a pull() right now is single-flight and
      // would just return the running promise. After the tick the inviter
      // really fetches the joiner's cats. It cannot loop: onChange re-renders
      // only on a real change.
      setTimeout(() => colonySync.pull(), 0); // uploads both players' earlier local cats (Task 5's catch-up)
    } else {
      pairingWasPending = pairingPending(status);
    }
  }

  // One pairing step: show busy, run it, show the plain-English outcome.
  /** @param {() => Promise<{ ok?: boolean, status?: string } | undefined>} step */
  /** @param {() => Promise<import('../types/ui-home.js').StepResult>} step @param {(res: import('../types/ui-home.js').StepResult) => void} [afterOk] */ async function runPairing(step, afterOk) {
    if (!colonySync || S.pairBusy) return;
    S.pairBusy = true;
    S.pairError = null;
    H.render();
    let res;
    try {
      res = await step();
    } catch (err) {
      note('cloud', err);
      res = { ok: false, status: 'error' };
    }
    S.pairBusy = false;
    S.pairError = pairingErrorLine(res && res.ok ? 'ok' : res && res.status);
    if (res && res.ok) afterOk?.(res);
    H.render();
  }

  // One trade step: show busy, run it, show the plain-English outcome. The
  // "Swapped! You got …" toast is NOT raised here: colonySync reports each
  // applied trade once (onTradesApplied, wired in main.js), whichever pull
  // applied it.
  /** @param {() => Promise<{ ok?: boolean, status?: string } | undefined>} step */
  async function runTrade(/** @type {() => Promise<import('../types/ui-home.js').StepResult>} */ step) {
    if (!colonySync || S.tradeBusy) return;
    S.tradeBusy = true;
    S.tradeError = null;
    H.render();
    let res;
    try {
      res = await step();
    } catch (err) {
      note('cloud', err);
      res = { ok: false, status: 'error' };
    }
    S.tradeBusy = false;
    S.tradeConfirmId = null; // whatever happened, the next accept starts from its first click
    S.tradeError = tradeErrorLine(res && res.ok ? 'ok' : res && res.status);
    H.render();
  }
  Object.assign(H, { settingsAdv, playerPetNames, noteRoomArrivals, kitNow, renderWalkTogether, nearbyCodeLine, nearbyRowsHtml, renderFriendCode, renderPlayerPets, renderStrayFriends, wantPlayerPets, loadPlayerPets, syncPairingPoll, noteColonyPairing, runPairing, runTrade });
}
