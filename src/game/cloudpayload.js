// What goes up to the cloud and what a confirmed Load from cloud writes, lifted out of createCloudSync (cloudsync.js).
import { snapshotKeyState, applyKeyState, backUpCatKey, catKeyFromPayload, forgetSyncBase } from '../catkey.js';
import { isPlayerId } from '../colony.js';
import { note } from '../diagnostics.js';

/** @typedef {{ all?(): string[], has(id: string): boolean, add(id: string): void }} IdList */
/** @typedef {ReturnType<typeof import('../progression.js').createProgression>} Progression */
/** @typedef {ReturnType<typeof import('../album.js').createAlbum>} Album */
/** @typedef {Record<'id' | 'secret' | 'code' | 'linkSecret', string | null>} KeyState the four values catkey.js keeps */
/** @typedef {{ save: unknown, savedAt: number, album?: unknown, cat?: { id: string | null }, social?: { met: string[], blocked: string[] } }} Payload */

const SOCIAL_MAX = 500; // ids per list; the same cap the met list keeps
/** @param {IdList | null} [list] @returns {string[]} */
function idList(list) {
  try { return (list?.all?.() ?? []).filter(isPlayerId).slice(0, SOCIAL_MAX); } catch { return []; }
}
/** @param {IdList | null} list @param {unknown} ids */
function addIds(list, ids) {
  if (!list || !Array.isArray(ids)) return;
  try {
    let n = idList(list).length;
    for (const id of ids) {
      if (n >= SOCIAL_MAX) break;
      if (isPlayerId(id) && !list.has(id)) { list.add(id); n += 1; }
    }
  } catch { /* a list that cannot be written to just stays as it is */ }
}

// deep-cloned snapshot: composed once per RPC call so an in-flight
// fire-and-forget send can't pick up a further mutation mid-flight.
/** @param {{ progression: Progression, album: Album, pid: string | null, met: IdList | null, blocked: IdList | null }} from @param {{ album?: boolean }} [opts] */
export function composePayload({ progression, album, pid, met, blocked }, { album: withAlbum = true } = {}) {
  // savedAt says which side was saved later, for a choice both devices changed.
  // The photos go up with a plain save; a catch-up leaves them where they are.
  /** @type {Payload} */
  const payload = { save: progression.state, savedAt: Date.now() };
  if (withAlbum) payload.album = album.serialize();
  // Which cat this is, so a device that loads the save can become that cat
  // (src/catkey.js). Ids only, never the secret: that comes with the row.
  if (isPlayerId(pid)) payload.cat = { id: pid };
  if (met || blocked) payload.social = { met: idList(met), blocked: idList(blocked) };
  return JSON.parse(JSON.stringify(payload));
}

// "Load from cloud" step 2 (after user confirms the overwrite): the
// returned row secret — NOT psecret — is what future saveToCloud
// calls from this device must use. -> { ok, error?, keptKey?, reload? }; on
// ok the caller drops its cached secret and its denied notice.
/** @param {{ code: string, secret: string, payload: { save: unknown, album?: unknown, social?: { met?: unknown, blocked?: unknown } } } | null | undefined} preview @param {{ storage: Storage, progression: Progression, album: Album, met: IdList | null, blocked: IdList | null }} to */
export function applyCloudLoad(preview, { storage, progression, album, met, blocked }) {
  if (!preview) return { ok: false, error: 'Nothing to load.' };
  const FAILED = { ok: false, error: 'That didn’t work, so nothing was changed.' };
  // The cat that comes with the save (src/catkey.js): its id and the row
  // secret become this device's key, so the profile, friends, colony and
  // group name are the same cat here. Null: an older save, which keeps this
  // device's own key as before.
  const newKey = catKeyFromPayload(preview.payload, preview.secret);
  /** @type {KeyState} */
  let before;
  try { before = /** @type {KeyState} */ (snapshotKeyState(storage)); } catch { return FAILED; }
  // Order: the old key is kept first (with the save's own before-cloud copy,
  // which replaceFromPayload writes), then the key and link change together,
  // then the save. If any step fails the old four are put back.
  const first = progression.backupInfo?.().find((b) => b.kind === 'cloud'); // the first pair stays (catkey.js)
  if (!backUpCatKey(storage, first?.restorable ? first.at : null)) return FAILED;
  /** @type {KeyState} */
  const next = { ...before, code: preview.code, linkSecret: preview.secret };
  if (newKey) { next.id = newKey.id; next.secret = newKey.secret; }
  if (!applyKeyState(storage, next)) return FAILED;
  let replaced = false;
  try { replaced = progression.replaceFromPayload(preview.payload.save) !== false; } catch (err) { note('cloud', err); }
  if (!replaced) {
    applyKeyState(storage, before);
    return FAILED;
  }
  // The same code can come back newer than the base this device kept: forget it, so the next
  // catch-up does not count what came in twice (a changed code already forgot it, in applyKeyState).
  forgetSyncBase(storage);
  album.replaceFromPayload(preview.payload.album ?? { version: 1, photos: [] });
  // The friends the cat had met, and the visitors it hid, join this device's.
  addIds(met, preview.payload.social?.met);
  addIds(blocked, preview.payload.social?.blocked);
  if (!newKey) return { ok: true, keptKey: true };
  // The page reads the id once, at boot: a different cat needs a reload.
  return newKey.id !== before.id || newKey.secret !== before.secret ? { ok: true, reload: true } : { ok: true };
}
