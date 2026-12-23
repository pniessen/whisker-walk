/** @typedef {import('./types/save.js').State} State */
/** @typedef {import('./types/save.js').ClanRoles} ClanRoles */
/** @typedef {import('./types/save.js').LoadedState} LoadedState */
/** @typedef {import('./types/save.js').SaveStorage} SaveStorage */
/** @typedef {import('./types/save.js').Colony} Colony */
/** @typedef {import('./types/save.js').ProgCtx} ProgCtx */
import { SAVE_KEY, ROSA_FAREWELL, CATALOG, HOLIDAY_AREAS } from './progcatalogue.js';
import { summarizeSaveForPreview, defaultState, ADDED_MOVES } from './progsanitize.js';
import { parseOrNull, readBackup, writeBackup, removeBackup, readRaw, loadState } from './progbackups.js';
import { note } from './diagnostics.js';
import { adoptCatRanks } from './catranks.js';
import { adoptCatStats } from './catstats/save.js';
import { adoptTrialRule, keepEarnedSkills } from './skillwrites.js';
import { tamedCats } from './colony.js';
import { medicineOrder, deputyOrder } from './clanroles.js';
import { RANK_KEYS } from './wordset.js';
import { holidayApi } from './foundwear/holidayapi.js';
import { createGardenApi } from './gardenseeds.js';
import { createChangeStamp } from './saveformat.js';
import { payloadApi } from './progpayload.js';
import { colonyApi } from './progcolony.js';
import { giftsApi } from './proggifts.js';
import { catsApi } from './progcats.js';
import { shopApi } from './progshop.js';
import { fightsApi } from './progfights.js';
import { choicesApi } from './progchoices.js';
import { recordsApi } from './progrecords.js';
import { forgetSyncBase, hasSyncedLink } from './catkey.js';
export { SAVE_KEY, SAVE_VERSION, JOURNAL_TYPES, RANKS, rankFor, ROSA_FAREWELL, BASE_ACCESSORY_IDS, accessoriesWithFound, CATALOG, STARTER_ACCESSORIES, isPrizeAccessory, isTradeableAccessory } from './progcatalogue.js';
export { summarizeSaveForPreview, asFiniteNonNeg, REDEEMED_MAX, FOUND_WEAR_MAX, freshStateKeys, TUTORIAL_FIRST, sanitizeTutorial, TUTORIAL_GIFT, sanitizeClanPick, sanitizeClan, sanitizeClanRoles, moonRelay, reefLab, reefWreck, sanitizeSave } from './progsanitize.js';
export { BACKUP_KEYS } from './progbackups.js';


/** @param {SaveStorage} storage */
export function createProgression(storage) {
  /** @type {State} */
  let state;
  // The farewell line waits here until the UI asks for it (takeFarewell).
  let pendingFarewell = /** @type {string | null} */ (null);
  let keyChanged = false; // an Undo changed the cat key: see takeKeyChanged
  // Moves the sanitiser added on load wait here for takeNewMoves (R18).
  /** @type {string[]} */
  let pendingMoves = [];
  // A newer version's save is on the main key: leave it be (see loadState).
  // Only an explicit Start over, cloud load or restore writes over it, and
  // each of those keeps its own copy first.
  let keepMain = false; const changes = createChangeStamp(); let apiMade = false; // a write during the load (below) comes before `api` exists
  // Whether the last write threw (a full device): Game settings tells a
  // grown-up. A keepMain skip is not a write and leaves it as it was.
  let lastWriteFailed = false;
  let loadFailed = false; // the save on the device could not be read, or a linked device's is gone: this page plays fresh (see syncHeld)

  /** @returns {void} */
  const save = () => {
    if (keepMain) return; changes.stamp(state); // a choice that changed moves changedAt (src/saveformat.js)
    try {
      storage.setItem(SAVE_KEY, JSON.stringify(state));
      lastWriteFailed = false;
      if (apiMade) api.onSaved?.(state); // the loading screen keeps her cat's colours (src/splash/coatof.js)
    } catch (err) {
      lastWriteFailed = true;
      console.warn('Whisker Walk: could not write save', err);
      note('save', err);
    }
  }; const garden = createGardenApi(() => state.garden, () => save());

  // One place for every load path: adopt the loaded state, persist at once if
  // retirement or the trial rule rewrote it, and queue the farewell if the equipped cat was retired.
  // One write either way (Polish 3: the farewell path used to write twice).
  /** @param {LoadedState} loaded @returns {void} */
  const adopt = (loaded) => {
    state = loaded.state;
    keepMain = !!loaded.keepMain; loadFailed = !!loaded.failed || (!readRaw(storage) && hasSyncedLink(storage)); changes.reset(state);
    const granted = adoptTrialRule(state); // the trial rule's one-time grant, written at once (src/skillwrites.js)
    adoptCatStats(state); adoptCatRanks(state, !!loaded.failed || !readRaw(storage)); keepEarnedSkills(state); // the one-time per-cat conversions (each marker rides along with the next write); step 0 keeps each cat's star-earned skills, in memory now and on disk with the next write (skillwrites.js)
    for (const id of ADDED_MOVES.get(state) ?? []) if (!pendingMoves.includes(id)) pendingMoves.push(id);
    if (loaded.farewell) {
      // The line names the preset that takes over, so it must be the one walked.
      state.equipped.custom = null;
      pendingFarewell = ROSA_FAREWELL(CATALOG.cats[state.equipped.cat].name);
    }
    if (loaded.changed || loaded.farewell || granted) save();
  };
  {
    const raw = readRaw(storage);
    const loaded = loadState(storage);
    adopt(loaded);
    if (loadFailed) forgetSyncBase(storage); // the base was the lost save's: the next catch-up merges the cloud in, with no base
    if (loadFailed && !raw) save(); // a linked device's save is gone: write the fresh one, so the next load is not held, played or not
    // The kept unreadable copy is the very save this build just read (a
    // newer version's, now that the game caught up): it is in use again.
    if (raw && !loaded.failed && readBackup(storage, 'unreadable')?.raw === raw) removeBackup(storage, 'unreadable');
  }

  // Settle each verdict from `colony`; true when something was written.
  // A stored verdict is kept unless the new pick is STRICTLY earlier than it,
  // by the same ordering pickMedicineCat / pickDeputy use (taming stamp, or
  // two-feeder completion stamp; ties by name). A newly tamed cat USUALLY
  // sorts later, but not always: when the partner's feeds fill a bar,
  // settleTaming stamps it with this device's last feed on that cat, which can
  // predate the incumbent, so the role can move once at that taming (final
  // review N1, accepted: both devices still agree, so it never diverges).
  // A verdict otherwise moves only when earlier history first arrives,
  // which is the partner's solo history in the window after pairing: the
  // first device to merge has not seen it yet. So both devices end on the same
  // global-earliest cat, and a verdict can only ever move earlier, never back.
  // This also closes R14's deputy race. A stored verdict the colony cannot
  // rank (not in the order) is kept. A null pick writes nothing. The caller
  // saves, so the mutators persist once, with the colony change that
  // triggered this. Where settling happens is R12a′ (see the callers). A
  // deputy verdict may name a cat that is not yet tamed: two feeders is the
  // whole qualification.
  /** @param {Colony} colony @returns {boolean} */
  const settleRoles = (colony) => {
    let changed = false;
    const roles = state.clanRoles;
    for (const [key, order] of /** @type {[keyof ClanRoles, string[]][]} */ ([[RANK_KEYS.medicine, medicineOrder(tamedCats(colony))],
      [RANK_KEYS.deputy, deputyOrder(colony.feeds)]])) {
      if (order.length === 0) continue;
      const stored = roles[key];
      // indexOf > 0: the stored cat is ranked, and order[0] is strictly earlier.
      if (stored === null || order.indexOf(stored) > 0) { roles[key] = order[0]; changed = true; }
    }
    return changed;
  };

  /** @type {ProgCtx} */
  const ctx = {
    storage, save, adopt, settleRoles,
    get state() { return state; },
    get pendingMoves() { return pendingMoves; }, set pendingMoves(v) { pendingMoves = v; },
    get keepMain() { return keepMain; }, set keepMain(v) { keepMain = v; },
    get keyChanged() { return keyChanged; }, set keyChanged(v) { keyChanged = v; },
    get api() { return api; },
  };

  const api = {
    /** @type {((s: State) => void) | null} */ onSaved: null,
    get state() {
      return state;
    },
    get saveWriteFailed() {
      return lastWriteFailed;
    },
    // True while this page must not catch up with or push to the cloud: it plays fresh (the save failed to
    // load, or is gone from a linked device), or it keeps a save it must not write (a newer build's, or another tab took over). Save guard, 2026-12-09.
    get syncHeld() {
      return keepMain || loadFailed;
    },
    /** @param {number} n @returns {void} */
    addPoints(n) {
      state.points += n;
      state.lifetimePoints += n;
      save();
    },
    ...shopApi(ctx),
    ...fightsApi(ctx),
    ...catsApi(ctx),
    ...choicesApi(ctx),
    ...recordsApi(ctx, garden),
    ...garden, // the Secret Garden: found (a packet from a walk), takeSeedFind, gardenAct (gardenseeds.js)
    // Start over keeps a copy of what it erases. A save with no lifetime
    // points (a second Start over in a row) never replaces a kept copy.
    /** @returns {void} */
    reset() {
      const raw = readRaw(storage);
      if (raw && !(readBackup(storage, 'reset') && summarizeSaveForPreview(parseOrNull(raw)).lifetimePoints === 0)) {
        writeBackup(storage, 'reset', raw);
      }
      keepMain = false;
      state = defaultState(); adoptCatStats(state); adoptCatRanks(state, true);
      save();
    },
    /** @param {string | null} name @returns {void} */
    setPetName(name) {
      state.petName = name;
      save();
    },
    ...holidayApi(() => state, () => save(), HOLIDAY_AREAS, CATALOG.accessories), // earnHolidayPiece, recordHolidayFind, recordWinterSparks (src/foundwear/holidayapi.js)
    ...giftsApi(ctx),
    ...colonyApi(ctx),
    ...payloadApi(ctx),

    standDown() { keepMain = true; }, // another tab saved this cat (src/othertab.js): this one writes nothing more
    // True once after an Undo that changed this device's cat id or secret: the
    // page reads both at boot, so the caller reloads. Then false.
    /** @returns {boolean} */
    takeKeyChanged() {
      const was = keyChanged;
      keyChanged = false;
      return was;
    },
    // The one-time gentle line after a retired cat was equipped, then null.
    /** @returns {string | null} */
    takeFarewell() {
      const line = pendingFarewell;
      pendingFarewell = null;
      return line;
    },
  };
  apiMade = true;
  return api;
}
