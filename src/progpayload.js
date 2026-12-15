/** @typedef {import('./types/save.js').Untrusted} Untrusted */
/** @typedef {import('./types/save.js').State} State */
/** @typedef {import('./types/save.js').Equipped} Equipped */
/** @typedef {import('./types/save.js').TutorialFirst} TutorialFirst */
/** @typedef {import('./types/save.js').CustomCat} CustomCat */
/** @typedef {import('./types/save.js').CatLook} CatLook */
/** @typedef {import('./types/save.js').Friend} Friend */
/** @typedef {import('./types/save.js').Streak} Streak */
/** @typedef {import('./types/save.js').Race} Race */
/** @typedef {import('./types/save.js').MoonState} MoonState */
/** @typedef {import('./types/save.js').ReefState} ReefState */
/** @typedef {import('./types/save.js').CrystalState} CrystalState */
/** @typedef {import('./types/save.js').SnowvilleState} SnowvilleState */
/** @typedef {import('./types/save.js').TreehouseState} TreehouseState */
/** @typedef {import('./types/save.js').JungleState} JungleState */
/** @typedef {import('./types/save.js').DenState} DenState */
/** @typedef {import('./types/save.js').Gift} Gift */
/** @typedef {import('./types/save.js').ClanName} ClanName */
/** @typedef {import('./types/save.js').ClanPick} ClanPick */
/** @typedef {import('./types/save.js').ClanRoles} ClanRoles */
/** @typedef {import('./types/save.js').Tutorial} Tutorial */
/** @typedef {import('./types/save.js').TutorialFacts} TutorialFacts */
/** @typedef {import('./types/save.js').Rank} Rank */
/** @typedef {import('./types/save.js').RankInfo} RankInfo */
/** @typedef {import('./types/save.js').SavePreview} SavePreview */
/** @typedef {import('./types/save.js').LoadedState} LoadedState */
/** @typedef {import('./types/save.js').SaveBackup} SaveBackup */
/** @typedef {import('./types/save.js').BackupInfo} BackupInfo */
/** @typedef {import('./types/save.js').SaveStorage} SaveStorage */
/** @typedef {import('./types/save.js').WalkOpts} WalkOpts */
/** @typedef {import('./types/save.js').CustomCatInput} CustomCatInput */
/** @typedef {import('./types/save.js').RedeemReward} RedeemReward */
/** @typedef {import('./types/save.js').RedeemResult} RedeemResult */
/** @typedef {import('./types/save.js').VisitResult} VisitResult */
/** @typedef {import('./types/save.js').FriendLevel} FriendLevel */
/** @typedef {import('./types/save.js').HolidayFindResult} HolidayFindResult */
/** @typedef {import('./types/save.js').FairWinResult} FairWinResult */
/** @typedef {import('./types/save.js').ColonyFeedResult} ColonyFeedResult */
/** @typedef {import('./types/save.js').ColonyShown} ColonyShown */
/** @typedef {import('./types/save.js').Colony} Colony */
/** @typedef {import('./types/save.js').Mark} Mark */
/** @typedef {import('./types/save.js').Scar} Scar */
/** @typedef {import('./types/save.js').FedCat} FedCat */
/** @typedef {import('./types/save.js').ColonyLink} ColonyLink */
/** @typedef {import('./types/save.js').ScarSite} ScarSite */
/** @typedef {import('./types/save.js').RenderedScar} RenderedScar */
/** @typedef {import('./types/save.js').ProgCtx} ProgCtx */
import { isPlainObject } from './plainobject.js';
import { note } from './diagnostics.js';
import { useCatKeyBackup, dropCatKeyBackup, applyKeyState, forgetSyncBase, keepsFirstPair, catKeyBackupAt, linkedCode, keptCatCode, unlinkCatKey } from './catkey.js';
import { mergeUsage } from './usage.js';
import { FIGHT_MOVE_IDS, earnedMoves } from './fightmoves.js';
import { prizesWonBy } from './visits.js';
import { mergeHolidays, holidayPiecesOwned, mergeHolidayFinds } from './foundwear/holidaywear.js'; import { mergeMonthly } from './monthlysave.js'; // monthly events
import { sanitizeEvents, eventWear } from './giftevents.js';
import { SAVE_KEY, HOLIDAY_AREAS } from './progcatalogue.js';
import { summarizeSaveForPreview, sanitizeFoundWear } from './progsanitize.js';
import { BACKUP_KEYS, parseOrNull, readableSave, newerSave, readBackup, writeBackup, removeBackup, readRaw, loadState } from './progbackups.js';

/** @param {ProgCtx} ctx */
export function payloadApi(ctx) {
  const { save, adopt, settleRoles, storage } = ctx;
  return {
    // replaceFromPayload(rawSaveObject) — used by cloud "Load from cloud":
    // writes the raw object straight to storage under the save key, then
    // reloads live state through the SAME loadState() the constructor uses,
    // so a v2-format cloud payload migrates exactly like a normal v2 save
    // would on next boot instead of needing its own migration logic here.
    //
    // Visits are the exception to "replace": the count and visitPrizesSeen
    // keep the larger of local and loaded, so an older cloud save never makes
    // the count go down, and every prize the kept visitPrizesSeen has won is
    // owned again (sanitizeState rebuilt only the loaded value's).
    //
    // Found outfits are the same: foundWear keeps every outfit either side
    // found, this device's first, and each is owned again.
    /** @param {Untrusted} rawSaveObject @returns {boolean} */
    replaceFromPayload(rawSaveObject) {
      const localFound = ctx.state.foundWear;
      const localEvents = ctx.state.events;
      const localHolidays = ctx.state.holidays;
      const localHolidayFinds = ctx.state.holidayFinds, localMonthly = ctx.state.monthly;
      const localVisits = ctx.state.visits;
      const localSeen = ctx.state.visitPrizesSeen;
      const localCustomCats = ctx.state.customCats, localMoreSlots = ctx.state.moreCatSlots;
      const localOutfits = ctx.state.outfits, localUsage = ctx.state.usage, localFights = ctx.state.fightsWon, localMoves = ctx.state.fightMoves;
      // A save this build cannot read (a newer build's, or not a save) is refused before anything is written.
      if (!readableSave(rawSaveObject)) return false;
      // What this device had is kept first, so the load can be undone: no copy, no load (as restoreBackup).
      const before = readRaw(storage);
      // The first load's copy stays, with its key copy, until used or 30 days old (keepsFirstPair, catkey.js).
      const first = readBackup(storage, 'cloud'), keep = !!first && readableSave(parseOrNull(first.raw)) && keepsFirstPair(catKeyBackupAt(storage), first.at, Date.now());
      // The link is already the new cat's here: the copy is the old cat's, as the kept key copy says (catkey.js).
      if (before && !keep && !writeBackup(storage, 'cloud', before, keptCatCode(storage))) return false;
      try {
        storage.setItem(SAVE_KEY, JSON.stringify(rawSaveObject));
      } catch (err) {
        console.warn('Whisker Walk: could not write cloud save', err);
        note('cloud', err);
        return false; // the save on this device is as it was
      }
      const loaded = loadState(storage);
      if (loaded.failed) { try { if (before) storage.setItem(SAVE_KEY, before); else storage.removeItem?.(SAVE_KEY); } catch (err) { note('save', err); } return false; }
      adopt(loaded);
      ctx.state.visits = Math.max(localVisits, ctx.state.visits);
      ctx.state.visitPrizesSeen = Math.max(localSeen, ctx.state.visitPrizesSeen);
      // A payload from an older build has no customCats key: keep this phone's.
      if (!(isPlainObject(rawSaveObject) && Object.hasOwn(rawSaveObject, 'customCats'))) {
        ctx.state.customCats = localCustomCats;
        ctx.state.equipped.custom = null;
      }
      // Slots she paid for stay paid for, whichever side bought them.
      ctx.state.moreCatSlots = localMoreSlots || ctx.state.moreCatSlots;
      // The same for saved outfits: an older build's payload has none to give.
      if (!(isPlainObject(rawSaveObject) && Object.hasOwn(rawSaveObject, 'outfits'))) ctx.state.outfits = localOutfits;
      // Usage counts never go down: the larger of this device's and the save's.
      ctx.state.usage = mergeUsage(localUsage, ctx.state.usage);
      for (const id of prizesWonBy(ctx.state.visitPrizesSeen)) {
        if (!ctx.state.unlocked.accessories.includes(id)) ctx.state.unlocked.accessories.push(id);
      }
      ctx.state.foundWear = sanitizeFoundWear([...localFound, ...ctx.state.foundWear]);
      for (const id of ctx.state.foundWear) {
        if (!ctx.state.unlocked.accessories.includes(id)) ctx.state.unlocked.accessories.push(id);
      }
      // Gift events likewise: this device's are kept, and their outfits owned.
      ctx.state.events = sanitizeEvents([...localEvents, ...ctx.state.events]);
      for (const ev of ctx.state.events) {
        for (const id of eventWear(ev)) if (!ctx.state.unlocked.accessories.includes(id)) ctx.state.unlocked.accessories.push(id);
      }
      // Holiday pieces likewise: either side's earned bits are kept, and their pieces owned.
      ctx.state.holidays = mergeHolidays(localHolidays, ctx.state.holidays);
      ctx.state.holidayFinds = mergeHolidayFinds(localHolidayFinds, ctx.state.holidayFinds, HOLIDAY_AREAS); ctx.state.monthly = mergeMonthly(localMonthly, ctx.state.monthly); // a monthly find kept on either side stays
      for (const id of holidayPiecesOwned(ctx.state.holidays)) {
        if (!ctx.state.unlocked.accessories.includes(id)) ctx.state.unlocked.accessories.push(id);
      }
      // R3: fights won never go down and moves are never taken away.
      ctx.state.fightsWon = Math.max(localFights, ctx.state.fightsWon);
      const earned = earnedMoves(ctx.state.fightsWon);
      ctx.state.fightMoves = FIGHT_MOVE_IDS.filter((id) => localMoves.includes(id) || ctx.state.fightMoves.includes(id) || earned.includes(id));
      // A move this phone already had is not new to her.
      ctx.pendingMoves = ctx.pendingMoves.filter((id) => !localMoves.includes(id));
      // A cat that has walked or earned is not a new player, whatever its save says about the guide
      // (cat login M5.3): no guide cat meets a loaded cat on its next walk.
      if (ctx.state.tutorial.first === null && (Object.values(ctx.state.walks).some((n) => n > 0) || ctx.state.lifetimePoints > 0 || ctx.state.points > 0)) ctx.state.tutorial.first = 'old';
      save();
      return true;
    },
    // applyMerged(mergedSave) — a linked device's catch-up (src/catmerge.js):
    // the merged save replaces this one, through the same loadState a boot
    // uses. What was here is kept first as the 'merge' copy, once a day (the
    // first catch-up of a day keeps the save the day started with). Nothing is
    // applied over a newer version's save. Returns whether the save changed.
    /** @param {Untrusted} merged @returns {boolean} */
    applyMerged(merged) {
      if (ctx.keepMain || !isPlainObject(merged)) return false;
      const before = readRaw(storage);
      if (before) {
        const kept = readBackup(storage, 'merge');
        const day = (/** @type {number} */ ms) => new Date(ms).toISOString().slice(0, 10);
        if ((!kept || kept.at === null || day(kept.at) !== day(Date.now())) && !writeBackup(storage, 'merge', before)) return false; // no copy, no merge (as Load from cloud)
      }
      try {
        storage.setItem(SAVE_KEY, JSON.stringify(merged));
      } catch (err) {
        console.warn('Whisker Walk: could not write merged save', err);
        note('cloud', err);
        return false;
      }
      const loaded = loadState(storage);
      if (loaded.failed) {
        try { if (before) storage.setItem(SAVE_KEY, before); } catch (err) { note('save', err); }
        return false;
      }
      adopt(loaded);
      settleRoles(ctx.state.colony);
      save();
      return true;
    },
    // The backups that exist, for the Cloud save sheet: [{ kind, at, newer,
    // restorable, points, lifetimePoints }]. `at` is ms or null; the numbers
    // are null when the copy is not a save at all.
    /** @returns {BackupInfo[]} */
    backupInfo() {
      const out = [];
      for (const kind of Object.keys(BACKUP_KEYS)) {
        const b = readBackup(storage, kind);
        if (!b) continue;
        const parsed = parseOrNull(b.raw);
        const s = isPlainObject(parsed) ? summarizeSaveForPreview(parsed) : null;
        out.push({
          kind, at: b.at, newer: newerSave(parsed), restorable: readableSave(parsed),
          points: s ? s.points : null, lifetimePoints: s ? s.lifetimePoints : null,
        });
      }
      return out;
    },
    // Put one backup back as the save, through the same loadState a boot
    // uses. The save it replaces is kept as the 'restore' copy first (so a
    // restore can be undone); if that copy cannot be kept, nothing changes.
    // A used copy is cleared; restoring 'restore' itself swaps the two.
    // Returns whether the save was replaced.
    /** @param {string} kind @returns {boolean} */
    restoreBackup(kind) {
      if (!Object.hasOwn(BACKUP_KEYS, kind)) return false;
      const b = readBackup(storage, kind);
      if (!b || !readableSave(parseOrNull(b.raw))) return false;
      const before = readRaw(storage);
      if (before && before !== b.raw && !writeBackup(storage, 'restore', before)) return false;
      // Undoing a Load from cloud puts the cat key and the cloud link back with
      // the save, or none of them (catkey.js). Other kinds leave the key alone.
      const key = kind === 'cloud' ? useCatKeyBackup(storage) : { ok: true, changed: false, undo: null };
      if (!key.ok) return false;
      /** @type {Record<'id' | 'secret' | 'code' | 'linkSecret', string | null> | null} */
      let unlinked = null; // the link as it was before the link came off below
      const putKeyBack = () => { if (unlinked) applyKeyState(storage, unlinked); if (key.undo) applyKeyState(storage, key.undo); };
      // A copy of another cat, or of no cat (an older copy records none), must never write into this device's cloud
      // row: the link comes off first, so the restored save is unlinked and the next sync has nothing to push. A copy
      // of the same cat keeps the link. (Review 2026-12-10, finding 2.)
      const here = linkedCode(storage);
      if (here && b.code !== here) {
        unlinked = unlinkCatKey(storage);
        if (!unlinked) { putKeyBack(); return false; }
      }
      try {
        storage.setItem(SAVE_KEY, b.raw);
      } catch (err) {
        console.warn('Whisker Walk: could not restore save backup', err);
        note('save', err);
        putKeyBack();
        return false;
      }
      const loaded = loadState(storage);
      if (loaded.failed) {
        try {
          if (before) storage.setItem(SAVE_KEY, before); else storage.removeItem?.(SAVE_KEY);
        } catch (err) {
          console.warn('Whisker Walk: could not put the save back', err);
          note('save', err);
        }
        putKeyBack();
        return false;
      }
      if (kind !== 'restore') removeBackup(storage, kind);
      if (kind === 'cloud') dropCatKeyBackup(storage);
      if (key.changed) ctx.keyChanged = true; forgetSyncBase(storage); // the catch-up's base was this save's, not the restored one's
      adopt(loaded);
      return true;
    },
  };
}
