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
import { isPlainObject } from './plainobject.js';
import { note } from './diagnostics.js';
import { nextUnreadable } from './savebackupring.js';
import { SAVE_KEY, SAVE_VERSION, RETIRED_CATS } from './progcatalogue.js';
import { asFiniteNonNeg, asStringArray, defaultState, sanitizeState, migrateV3ToV4, retireCats } from './progsanitize.js';
import { saveIsNewer } from './saveformat.js';
import { linkedCode } from './catkey.js';
// ---- Save backups ---------------------------------------------------------
// Copies of the raw save string, each kind under its own key beside the save:
// never inside the save, so they never reach the cloud payload. At most one
// of each kind. A wrapper { at, raw } says when; `raw` is kept byte for byte
// (it may not even be JSON). Read back, a backup is untrusted outside data:
// its numbers go through summarizeSaveForPreview, and a restore goes through
// loadState like any boot. `code` is the cat the copy belongs to (the cloud code
// linked when it was kept, null when none): a restore onto another cat takes the
// link off first (progpayload.js; review 2026-12-10, finding 2).
export const BACKUP_KEYS = Object.freeze({
  unreadable: `${SAVE_KEY}.bak`, // a save this build could not read
  cloud: `${SAVE_KEY}.before-cloud`, // what the first Load from cloud replaced (kept until used or 30 days old)
  reset: `${SAVE_KEY}.before-reset`, // what the last Start over erased
  restore: `${SAVE_KEY}.before-restore`, // what the last restore replaced
  merge: `${SAVE_KEY}.before-merge`, // what the first catch-up of the day replaced
});

/** @param {string | null} raw @returns {Untrusted} */
export function parseOrNull(raw) {
  try { return JSON.parse(/** @type {string} */ (raw)); } catch { return null; }
}
// A save this build's loadState can read (v2 and v3 migrate).
/** @param {Untrusted} parsed @returns {boolean} */
export function readableSave(parsed) {
  return isPlainObject(parsed) && [2, 3, SAVE_VERSION].includes(parsed.version);
}
/** @param {Untrusted} parsed @returns {boolean} */
export function newerSave(parsed) {
  return isPlainObject(parsed) && typeof parsed.version === 'number' && parsed.version > SAVE_VERSION;
}

/** @param {SaveStorage} storage @param {string} kind @returns {SaveBackup | null} */
export function readBackup(storage, kind) {
  try {
    const w = parseOrNull(storage.getItem(/** @type {Record<string, string>} */ (BACKUP_KEYS)[kind]));
    if (!isPlainObject(w) || typeof w.raw !== 'string' || !w.raw) return null;
    return { at: asFiniteNonNeg(w.at, null), raw: w.raw, code: typeof w.code === 'string' && w.code ? w.code : null };
  } catch (err) {
    console.warn('Whisker Walk: could not read save backup', err);
    note('save', err);
    return null;
  }
}
// Never throws: a failed backup must not stop the game loading or playing.
/** @param {SaveStorage} storage @param {string} kind @param {string} raw @param {string | null} [code] the cat the copy belongs to (default: the cat linked now) @returns {boolean} */
export function writeBackup(storage, kind, raw, code = linkedCode(storage)) {
  try {
    storage.setItem(/** @type {Record<string, string>} */ (BACKUP_KEYS)[kind], JSON.stringify({ at: Date.now(), raw, code }));
    return true;
  } catch (err) {
    console.warn('Whisker Walk: could not write save backup', err);
    note('save', err);
    return false;
  }
}
/** @param {SaveStorage} storage @param {string} kind @returns {void} */
export function removeBackup(storage, kind) {
  try { storage.removeItem?.(/** @type {Record<string, string>} */ (BACKUP_KEYS)[kind]); } catch (err) { console.warn('Whisker Walk: could not clear save backup', err); note('save', err); }
}
// The first unreadable save stays main; later ones wait beside it as `more` (savebackupring.js).
/** @param {SaveStorage} storage @param {string} raw @returns {void} */
export function backUpUnreadable(storage, raw) {
  const kept = readBackup(storage, 'unreadable'), w = kept ? parseOrNull(storage.getItem(BACKUP_KEYS.unreadable)) : null, more = (isPlainObject(w) && Array.isArray(w.more) ? w.more : []).filter((/** @type {{ at?: number, raw?: string }} */ m) => isPlainObject(m) && typeof m.raw === 'string' && m.raw).map((/** @type {{ at?: number, raw?: string }} */ m) => ({ at: asFiniteNonNeg(m.at, null), raw: m.raw }));
  const next = nextUnreadable(kept, more, raw, Date.now(), (r) => isPlainObject(parseOrNull(r)), linkedCode(storage));
  if (next) try { storage.setItem(BACKUP_KEYS.unreadable, JSON.stringify(next)); } catch (err) { console.warn('Whisker Walk: could not write save backup', err); note('save', err); }
}
// The current raw save, or null (absent, or storage refused).
/** @param {SaveStorage} storage @returns {string | null} */
export function readRaw(storage) {
  try { return storage.getItem(SAVE_KEY); } catch { return null; }
}

// Shared by createProgression's initial load AND replaceFromPayload below —
// a cloud-loaded (or otherwise externally supplied) save must go through
// the exact same parse/version-migration/sanitize path as a normal boot,
// so there's only one place that knows how to read whisker-walk-save.
// Returns { state, changed, farewell }: `changed` means retireCats rewrote the
// save, so the caller must persist it now (the marker only protects against a
// second refund once it is on disk); `farewell` is the retired cat id the
// player had equipped, if any.
//
// A save it cannot read is copied to the unreadable backup before anything
// can write over it, and `failed` is set. One from a newer version of the game
// also sets `keepMain`: this build plays fresh but must not write over it, so
// the newer build finds it untouched (a stale cached build is the likely way
// to get here).
/** @param {SaveStorage} storage @returns {LoadedState} */
export function loadState(storage) {
  let raw = /** @type {string | null} */ (null);
  try {
    raw = storage.getItem(SAVE_KEY);
    if (raw) {
      const first = JSON.parse(raw);
      const { parsed, farewell } = retireCats(first);
      const changed = isPlainObject(first) && parsed !== first
        && Object.keys(RETIRED_CATS).some((id) => !asStringArray(first.retired).includes(id));
      // A save newer only by its format (a newer build wrote it): played in memory, never written over, since
      // the sanitizer would drop the ids this build does not know (save guard, 2026-12-09; docs/save-format.md).
      if (parsed && parsed.version === SAVE_VERSION && saveIsNewer(parsed)) { note('save', 'save has a newer format'); return { state: sanitizeState(parsed), changed: false, farewell: null, keepMain: true }; }
      if (parsed && parsed.version === SAVE_VERSION) return { state: sanitizeState(parsed), changed, farewell };
      if (parsed && parsed.version === 3) {
        return { state: migrateV3ToV4(parsed), changed, farewell };
      }
      if (parsed && parsed.version === 2) {
        return { state: migrateV3ToV4({ ...parsed, version: 3, lifetimePoints: parsed.points, bestWalk: 0, friends: {}, petName: null }), changed, farewell };
      }
      backUpUnreadable(storage, raw);
      if (newerSave(first)) {
        console.warn('Whisker Walk: save is from a newer version, keeping it and starting fresh');
        note('save', 'save is from a newer version');
        return { state: defaultState(), changed: false, farewell: null, failed: true, keepMain: true };
      }
      console.warn('Whisker Walk: incompatible save, starting fresh');
      note('save', 'incompatible save');
      return { state: defaultState(), changed: false, farewell: null, failed: true };
    }
  } catch (err) {
    if (raw) backUpUnreadable(storage, raw);
    console.warn('Whisker Walk: could not read save, starting fresh', err);
    note('save', err);
    if (raw) return { state: defaultState(), changed: false, farewell: null, failed: true };
  }
  return { state: defaultState(), changed: false, farewell: null };
}