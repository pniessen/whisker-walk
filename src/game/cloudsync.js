// Cloud save wiring, lifted out of main.js's init() closure.
//
// Two things live here that used to sit at main.js module scope:
//   * the lazy capability handles (getPsecret / getCloud) every cloud-touching
//     call site goes through, and
//   * the `sync` object the home base's Sync ☁️ panel drives.
//
// Both are created by one factory so the "created lazily, only when MP" rule
// is enforced in exactly one place — see the comments on each below.

import { createLiveCloud, normalizeSaveCode, getOrCreateSecret } from '../cloud.js';
import { summarizeSaveForPreview, sanitizeSave, CATALOG } from '../progression.js';
import { saveIsNewer, updateLine } from '../saveformat.js';
import { note, track } from '../diagnostics.js';
import { toastLifeMs } from '../ui/toastlife.js';
import { snapshotKeyState, applyKeyState, forgetSyncBase } from '../catkey.js';
import { composePayload, applyCloudLoad, nameThisCat, movedThisCat } from './cloudpayload.js';
import { phrase } from '../clanphrases.js';
import { mergeColony } from '../colony.js';
import { mergeUsage } from '../usage.js';
import { sanitizeMarks, MARK_AREAS } from '../marks.js';
import { CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX } from '../customcats.js';
import { OUTFIT_IDS, sameWear } from '../outfits.js';
import { mergeJobs } from '../jobs/jobsave.js';
import { newUuid } from '../uuid.js';

// A toast surface that stays visible on the home base screen (unlike
// #hud, which is display:none whenever no walk is in progress) — cloud
// sync results (stale/denied) need to reach the player there too. It stays
// as long as its words need (toastLifeMs); a tap holds it for a fresh spell,
// a second tap lets it go. The container is a polite live region (index.html).
export const CLOUD_TOAST_FADE_MS = 800;
// The same words while they are already up are not stacked a second time (a
// repeat tap that fails the same way says the same line once).
export function createCloudToast(container) {
  const up = new Set();
  return function cloudToast(text) {
    if (up.has(text)) return;
    up.add(text);
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    container.appendChild(el);
    let fadeTimer = /** @type {number | null} */ (null);
    let held = false;
    const go = () => {
      clearTimeout(/** @type {number} */ (fadeTimer));
      el.classList.add('fade');
      setTimeout(() => { el.remove(); up.delete(text); }, CLOUD_TOAST_FADE_MS);
    };
    const live = () => { clearTimeout(/** @type {number} */ (fadeTimer)); fadeTimer = setTimeout(go, toastLifeMs(text)); };
    el.addEventListener?.('click', () => { if (held) go(); else { held = true; live(); } });
    live();
  };
}

// ── Cloud save sync ────────────────────────────────────────────────
// A linked device stores its save-code + that ROW's secret locally.
// The row secret is NOT the player secret (psecret): psecret only ever
// authorizes profile/friendship/colony writes, and a new row gets a fresh
// secret of its own (2026-12-09: rows made before then share psecret). The
// row's secret (from create or a later load) is what future writes use.
const CLOUD_CODE_KEY = 'whisker-walk-cloudcode';
const CLOUD_SECRET_KEY = 'whisker-walk-cloudsecret';

// What the player reads when the cloud won't take a save. 'too-big' and
// 'busy' come from the v8 upsert_save (docs/supabase-v8-hardening.sql);
// 'too-big' is also what cloud.saveToCloud answers on its own when the save
// is over the limit, so this works before the owner runs that SQL. The save
// itself is always still on the device.
const TOO_BIG_MESSAGE = "This save is too big for the cloud. It's still safe on this device.";
const BUSY_MESSAGE = 'The cloud is busy right now — try again later.';
const NEWER_SAVE_MESSAGE = 'This save is from a newer Whisker Walk. Update the game on this device, then try again.';
const UNSTORED_MESSAGE = 'This device is too full to store the save from the cloud. Free up some space, then press Sync now again.';
const MOVED_MESSAGE = 'The cat on this device changed while it was syncing. Press Sync now again.';
const HELD_MESSAGE = 'This device is not sending its save to the cloud right now. Open the game again, then try again.';

// The cloud link (code and row secret) on this device. Lifted out of createCloudSync to keep it short.
/** @param {Storage} storage */
function readLink(storage) {
  try {
    const code = storage.getItem(CLOUD_CODE_KEY);
    const secret = storage.getItem(CLOUD_SECRET_KEY);
    return code && secret ? { code, secret } : null;
  } catch {
    return null;
  }
}
/** @param {Storage} storage @param {string} code @param {string} secret */
function writeLink(storage, code, secret) {
  try {
    storage.setItem(CLOUD_CODE_KEY, code);
    storage.setItem(CLOUD_SECRET_KEY, secret);
    forgetSyncBase(storage); // a new row: the old link's base would merge against it (catkey.js)
  } catch (err) {
    console.warn('Whisker Walk: could not persist cloud link', err);
    note('cloud', err);
  }
}
/** @param {Storage} storage */
function clearLink(storage) {
  try {
    storage.removeItem(CLOUD_CODE_KEY);
    storage.removeItem(CLOUD_SECRET_KEY);
    forgetSyncBase(storage); // the base belonged to the link
  } catch (err) {
    console.warn('Whisker Walk: could not clear cloud link', err);
    note('cloud', err);
  }
}

// Save guard (2026-12-09): why this page must not push its save, or null. A save of a higher format than this
// build's (it would arrive stripped), or a page that plays fresh or keeps a save it must not write (catsync.js).
/** @param {{ state: unknown, syncHeld?: boolean }} progression @returns {string | null} */
function heldMessage(progression) {
  let state = /** @type {unknown} */ (null);
  try { state = progression.state; } catch { /* no save to look at: nothing held */ }
  if (saveIsNewer(state)) return NEWER_SAVE_MESSAGE;
  return progression.syncHeld === true ? HELD_MESSAGE : null;
}

// What an answer says when its sync was dropped: the save, the link or the hold changed while it waited
// (catsync.js has the same rule for its own calls).
/** @param {{ state: unknown, syncHeld?: boolean }} progression */
const movedAnswer = (progression) => ({ ok: false, message: heldMessage(progression) ?? MOVED_MESSAGE });

// Sync now's answer for the catch-up's word (catsync.js).
/** @param {unknown} r @param {{ state: unknown, syncHeld?: boolean }} progression @param {() => string | null} savedName */
function syncNowAnswer(r, progression, savedName) {
  if (r === 'dropped' || r === 'held') return movedAnswer(progression);
  const ok = r === 'saved' || r === 'caught' || r === 'deferred'; // (the toast already said what came in)
  return { ok, message: ok ? 'Synced ✓' : r === 'signedout' ? phrase('catlogin.signedout', savedName()) : r === 'newer' ? NEWER_SAVE_MESSAGE : r === 'unstored' ? UNSTORED_MESSAGE : r === 'too-big' ? TOO_BIG_MESSAGE : r === 'busy' ? BUSY_MESSAGE : 'Could not reach the cloud — check your connection and try again.' };
}

// Has this device been deliberately put online? (2026-11-16) True once a
// walking name is saved in Play together (that is what publishes a cat
// profile, and Host, Join, friend codes and colony sharing all need it), or
// once the device is linked to a cloud save (Save to cloud, or Load from
// cloud confirmed). Both are things somebody tapped; nothing sets either on
// its own. Until then the game stays off the network: see onlineAllowed in
// createCloudSync, the only place this is asked.
//
// The name test is "any saved name", the same test rooms.pushProfileNow has
// always used, so no device that publishes a profile today reads as offline.
export function onlineOptedIn({ petName = null, cloudLinked = false } = /** @type {any} */ ({})) {
  return cloudLinked === true || walkingNameSaved({ petName });
}

// The narrower question (2026-11-17): is a walking name saved? Everything
// that is about other players needs one: the friends lookup, cat profiles,
// greets, friend codes, the colony, rooms. A device that is only linked to a
// cloud save has no walking name, so it talks to the database about its save
// and about nothing else. See togetherAllowed in createCloudSync.
export function walkingNameSaved({ petName = null } = /** @type {any} */ ({})) {
  return typeof petName === 'string' && petName.length > 0;
}

// makeCloud is injectable for tests; the game always uses createLiveCloud.
// pid, met and blocked are optional (cat login, milestone 1): this device's cat
// id and its two lists of other players' ids. Without them the payload is as it
// was before and a load keeps whatever cat key the device has.
// atHome, onCatStatus and onApplied are optional (cat login, milestone 2): whether the
// home screen is up (a catch-up never changes the save in a walk), and what to
// do when the catch-up's state changes or its merge was applied.
/** @param {any} opts */
export function createCloudSync({ MP, supabaseUrl, supabaseAnonKey, storage, progression, album, cloudToast, makeCloud = createLiveCloud, pid = null, met = null, blocked = null, atHome = () => true, onCatStatus = () => {}, onApplied = () => {}, loadCatSync = () => import('./catsync.js') }) {
  // the capability secret that authorizes profile/friendship writes (never a
  // save row's secret: those are made fresh, see saveToCloud) —
  // memoized lazily via getPsecret() below, on first actual use, rather than
  // at module scope: every call site that needs it is already downstream of
  // an MP check (getCloud() returns null when !MP), so an unconfigured (solo)
  // deploy should never generate-and-persist a secret it will never use.
  let psecretCache = null;
  function getPsecret() {
    if (!MP) return null;
    if (!psecretCache) psecretCache = getOrCreateSecret(storage);
    return psecretCache;
  }

  // cloud RPC client — created lazily (only once actually needed, and only
  // when MP) rather than at module scope, so an unconfigured deploy never
  // even attempts the dynamic supabase-js import.
  //
  // openCloud() is the UNGATED handle. It is only for a tap that is itself
  // the choice to go online or to clean up online: Save to cloud, Load from
  // cloud (both below) and Delete my online data (game/onlinedelete.js).
  // Everything else asks getCloud().
  let cloudInstance = /** @type {ReturnType<typeof makeCloud> | null} */ (null);
  function openCloud() {
    if (!MP) return null;
    if (!cloudInstance) {
      // getPsecret lets friendship reads go through the v8 friendships_of RPC
      cloudInstance = makeCloud(supabaseUrl, supabaseAnonKey, { getSecret: getPsecret });
    }
    return cloudInstance;
  }

  // The one answer to "may this device talk to the online database at all,
  // or look for players nearby, without being asked to right now?"
  // (2026-11-16). See onlineOptedIn above for the rule. Read from the save
  // and the cloud link every time, so saving a walking name or linking a save
  // turns it on at once, and Delete my online data (which clears the name and
  // the link) turns it off again.
  function savedName() {
    try { return progression.state.petName; } catch { return null; }
  }
  function onlineAllowed() {
    if (!MP) return false;
    return onlineOptedIn({ petName: savedName(), cloudLinked: readCloudLink() !== null });
  }

  // The narrower answer (2026-11-17): "may this device do the things that are
  // about other players?" Only with a walking name saved; a linked cloud save
  // alone is not enough. Rooms and the Player pets list ask this directly.
  function togetherAllowed() {
    if (!MP) return false;
    return walkingNameSaved({ petName: savedName() });
  }

  // The GATED handle every background path outside this file uses (the
  // walk-start friends lookup, the Player pets list, profile pushes, greets,
  // friend codes, the colony): null, so no client and no request, until
  // togetherAllowed(). All of those are about other players, so all of them
  // wait for a walking name.
  function getCloud() {
    return togetherAllowed() ? openCloud() : null;
  }

  // The handle for this device's own cloud save, used only inside this file
  // (the auto-save after a walk, Sync now, deleting the linked save): there
  // once the device is online at all. Each caller has already checked the
  // link, so on a device with no walking name this is reached only with one.
  function saveCloud() {
    return onlineAllowed() ? openCloud() : null;
  }

  const readCloudLink = () => readLink(storage);
  const writeCloudLink = (code, secret) => writeLink(storage, code, secret);
  const clearCloudLink = () => clearLink(storage);
  const parts = { storage, progression, album, pid, met, blocked }; // what cloudpayload.js reads and writes
  /** @param {{ album?: boolean }} [opts] */
  const composeCloudPayload = (opts) => composePayload(parts, opts);
  // 'denied' means this code/secret pair no longer authorizes writes
  // (e.g. re-linked elsewhere) — surfaced once per link, not on every
  // subsequent auto-sync, so it doesn't spam a toast after every walk.
  let deniedNotified = false;
  let newShapeRefused = false; // the server took no 4-word code: v11 step 2 has not run

  // The catch-up (src/game/catsync.js): a lazy chunk, fetched only by a device
  // that has a cloud link, and only when a catch-up is asked for.
  let catState = null; // 'catching' | 'saved' | 'caught' | 'offline' | 'signedout' | 'newer' | 'unstored' | null
  let catLoad = /** @type {Promise<ReturnType<Awaited<ReturnType<typeof loadCatSync>>['createCatSync']>> | null} */ (null);
  function runCat(kind) {
    catLoad ??= loadCatSync().then((m) => m.createCatSync({
      tools: { CATALOG, sanitizeSave, note, mergeColony, mergeUsage, sanitizeMarks, MARK_AREAS, CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, OUTFIT_IDS, sameWear, mergeJobs, saveIsNewer, updateLine }, storage, getCloud: saveCloud, readLink: readCloudLink, progression,
      compose: composeCloudPayload, atHome, toast: cloudToast, onApplied,
      setStatus: (s) => { catState = s; try { onCatStatus(s); } catch { /* the sheet is only a view */ } },
    }));
    return /** @type {NonNullable<typeof catLoad>} */ (catLoad).then((cs) => cs[kind]());
  }

  async function runSync(retried = false) {
    const link = readCloudLink();
    if (!link) return { ok: false, message: 'Not linked to a cloud save.' };
    const cloud = saveCloud();
    if (!cloud) return { ok: false, message: 'Cloud sync is not available.' };
    const held = heldMessage(progression); if (held) return { ok: false, message: held }; // the save guard
    try {
      const payload = composeCloudPayload(), state = progression.state;
      const result = await cloud.saveToCloud(link.code, link.secret, payload, payload.save.lifetimePoints ?? 0);
      if (progression.state !== state || readCloudLink()?.code !== link.code || progression.syncHeld === true) return movedAnswer(progression);
      if (result === 'created' || result === 'updated') {
        deniedNotified = false;
        if (catLoad) catLoad.then((cs) => cs.pushed(payload)).catch(() => {}); // the catch-up's base moves with it
        return { ok: true, message: 'Synced ✓' };
      }
      if (result === 'stale') {
        // Another device saved first: fetch it, merge, and send once more.
        if (!retried) { track('warn', 'save-retry'); // (counted for the reports: docs/telemetry.md)
          const pulled = await runCat('pull').catch(() => null);
          if (pulled === 'dropped' || pulled === 'held') return movedAnswer(progression);
          if (pulled && pulled.legacy && pulled.push) return runSync(true);
          if (pulled && pulled.legacy && pulled.push === false) return { ok: true, message: 'Synced ✓' };
          if (pulled === 'newer' || pulled === 'unstored') return { ok: false, message: pulled === 'newer' ? NEWER_SAVE_MESSAGE : UNSTORED_MESSAGE };
        }
        cloudToast('The cloud has newer progress. Open Cloud save.');
        return { ok: false, message: 'Cloud has newer progress than this device — use Load from cloud to pull it down.' };
      }
      if (result === 'denied') {
        if (!deniedNotified) {
          cloudToast('Cloud save didn’t work. Open Cloud save.');
          deniedNotified = true;
        }
        return { ok: false, message: 'Sync denied — this code may be linked elsewhere. Unlink and save a new code.' };
      }
      if (result === 'too-big') return { ok: false, message: TOO_BIG_MESSAGE };
      if (result === 'busy') return { ok: false, message: BUSY_MESSAGE };
      return { ok: false, message: 'Unexpected sync result.' };
    } catch (err) {
      console.warn('Whisker Walk: cloud sync failed', err);
      note('cloud', err);
      return { ok: false, message: 'Could not reach the cloud — check your connection and try again.' };
    }
  }

  const sync = {
    available: MP,
    getCode() {
      return readCloudLink()?.code ?? null;
    },
    // unlinked "Save to cloud": a fresh code and a fresh row secret of its own, as changeCode makes
    // (2026-12-09). Never psecret: load_save hands the row secret to anyone with the code, and a
    // shared code must not hand over the profile, friends, colony or delete_player too.
    async saveToCloud() {
      const cloud = openCloud(); // the tap that opts in
      if (!cloud) return { ok: false, error: 'Cloud sync is not available.' };
      try {
        // the word lists are their own files, fetched by this tap: the new 4-word code
        // (src/catcodes.js) first, and the old shape (src/savecode.js) when the server has
        // not had the v11 step 2 yet and answers 'bad' (asked once; then not again this session)
        let code = newShapeRefused ? (await import('../savecode.js')).generateSaveCode() : (await import('../catcodes.js')).generateCatCode();
        const payload = composeCloudPayload();
        const secret = newUuid() + newUuid();
        let result = await cloud.saveToCloud(code, secret, payload, payload.save.lifetimePoints ?? 0);
        if (result === 'bad' && !newShapeRefused) {
          newShapeRefused = true;
          code = (await import('../savecode.js')).generateSaveCode();
          result = await cloud.saveToCloud(code, secret, payload, payload.save.lifetimePoints ?? 0);
        }
        if (result === 'too-big') return { ok: false, error: TOO_BIG_MESSAGE };
        if (result === 'busy') return { ok: false, error: BUSY_MESSAGE };
        if (result !== 'created') {
          return { ok: false, error: 'That code was already taken — please try again.' };
        }
        writeCloudLink(code, secret);
        deniedNotified = false;
        return { ok: true, code };
      } catch (err) {
        console.warn('Whisker Walk: saveToCloud failed', err);
        note('cloud', err);
        return { ok: false, error: 'Could not reach the cloud — check your connection and try again.' };
      }
    },
    // "Load from cloud" step 1: fetch + build a local-vs-cloud comparison
    // for the confirm-overwrite card. Nothing is written yet.
    async previewLoad(rawCode) {
      const cloud = openCloud(); // a typed code and a tap: deliberate
      if (!cloud) return { ok: false, error: 'Cloud sync is not available.' };
      const code = normalizeSaveCode(rawCode);
      if (!code) return { ok: false, error: 'Enter a save code first.' };
      try {
        const data = await cloud.loadFromCloud(code);
        if (!data || !data.payload || !data.payload.save) {
          return { ok: false, error: 'No save found for that code.' };
        }
        // A newer build's save (a higher version or format): this one would lose some of it, so it says so before the confirm card.
        if (saveIsNewer(data.payload.save)) return { ok: false, error: NEWER_SAVE_MESSAGE };
        const localSave = progression.state;
        const cloudSave = data.payload.save;
        // cloudSave is untrusted (read straight back from the `saves` table
        // with no server-side shape check) — summarizeSaveForPreview coerces
        // every numeric field before it ever reaches the preview card.
        return {
          ok: true,
          preview: {
            code, secret: data.secret, payload: data.payload,
            local: summarizeSaveForPreview(localSave), cloud: summarizeSaveForPreview(cloudSave),
          },
        };
      } catch (err) {
        console.warn('Whisker Walk: loadFromCloud failed', err);
        note('cloud', err);
        return { ok: false, error: 'Could not reach the cloud — check your connection and try again.' };
      }
    },
    // "Load from cloud" step 2, after the confirm card (cloudpayload.js writes it).
    async confirmLoad(preview) {
      const result = applyCloudLoad(preview, parts);
      if (result.ok) {
        psecretCache = null; // read again from storage if it changed
        deniedNotified = false;
      }
      return result;
    },
    async syncNow() {
      if (!readCloudLink()) return runSync();
      const r = await runCat('push').catch(() => null);
      if (r === null || r.legacy) return runSync();
      return syncNowAnswer(r, progression, savedName);
    },
    // "Change my cat code" (v11 step 2): a new code and secret in one call, then link and cat key change together
    // (all four, or none). -> { ok, code, notKept? } or { ok: false, error }. The device secret follows only when
    // it was the row secret (a row made before 2026-12-09) AND the server moved this cat's profile with it.
    async changeCode() {
      const link = readCloudLink();
      const cloud = saveCloud();
      if (!link || !cloud) return { ok: false, error: phrase('catlogin.err.changed') };
      let before;
      try { before = snapshotKeyState(storage); } catch { return { ok: false, error: phrase('catlogin.err.changed') }; }
      const named = await nameThisCat(cloud, link.code, pid, () => sync.syncNow()); // (cloudpayload.js says why)
      if (named !== 'ok') return { ok: false, error: phrase(named === 'offline' ? 'catlogin.err.offline' : 'catlogin.err.changed') };
      const code = (await import('../catcodes.js')).generateCatCode();
      const secret = newUuid() + newUuid();
      const answer = await cloud.rotateCatCode(link.code, link.secret, code, secret);
      if (answer !== 'ok') {
        const error = { busy: phrase('catlogin.err.busy'), unavailable: phrase('catlogin.err.notready'), offline: phrase('catlogin.err.offline') }[answer] ?? phrase('catlogin.err.changed');
        return { ok: false, error };
      }
      const next = { ...before, code, linkSecret: secret };
      if (before.secret === link.secret && await movedThisCat(cloud, code, pid)) next.secret = secret;
      const kept = applyKeyState(storage, next);
      psecretCache = null; // read again from storage
      deniedNotified = false;
      return kept ? { ok: true, code } : { ok: true, code, notKept: true };
    },
    // Add a device with a hop code (src/game/hop.js, lazy): the two ends are handed the cloud on a tap.
    // The device that has the cat: the cloud with the link's code and secret, or null when not linked.
    hopHost() {
      const link = readCloudLink();
      const cloud = link ? saveCloud() : null;
      return cloud ? { cloud, code: /** @type {{ code: string, secret: string }} */ (link).code, secret: /** @type {{ code: string, secret: string }} */ (link).secret } : null;
    },
    // The device that wants the cat: the cloud (the tap that opts in, as Load from cloud is).
    hopCloud() {
      return openCloud();
    },
    // How the cat's catch-up stands, for the sheet: { state, name } or null before it has run.
    catStatus() {
      return catState ? { state: catState, name: savedName(), line: catState === 'newer' ? updateLine(savedName()) : '' } : null;
    },
    // Once, after the home screen is up: a linked device asks the cloud whether
    // another device saved, and merges if so. Nothing at all for a device that
    // never linked, and nothing when it is offline.
    catchUp() {
      if (!MP || !readCloudLink() || !onlineAllowed()) return Promise.resolve('none');
      return runCat('open').then((r) => {
        if (r && r.legacy && r.push) return runSync().then(() => 'saved');
        return r;
      }).catch(() => 'offline');
    },
    unlink() {
      clearCloudLink();
      deniedNotified = false;
    },
    // "Delete my online data" (game/onlinedelete.js): ask the server to
    // delete the linked save row, with the row secret kept beside the code.
    // -> 'not-linked', or deleteSave's one word. Changes nothing on the
    // device: the caller unlinks once the row is gone.
    async deleteCloudSave() {
      const link = readCloudLink();
      if (!link) return 'not-linked';
      const cloud = saveCloud();
      if (!cloud) return 'unavailable';
      return cloud.deleteSave(link.code, link.secret);
    },
    // fire-and-forget auto-sync (after the walk summary and after shop
    // buys) — never awaited by callers, never throws.
    autoSync() {
      if (!MP || !readCloudLink()) return;
      runCat('push').then((r) => (r && r.legacy ? runSync() : r)).catch(() => runSync()).catch(() => {});
    },
  };

  return { getPsecret, getCloud, openCloud, onlineAllowed, togetherAllowed, sync };
}
