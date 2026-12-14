// The cat key: the pair (player id, player secret) that names one cat to the
// online database, plus the cloud link beside it. "Log in to my cat" (design
// 2026-11-22, milestone 1) made a loaded cat bring its key to the device; since
// 2026-12-09 it does not (owner's decision): a save code shares the cat's save,
// never the player id or secret, so a load changes only the link.
//
// Four storage values belong together: the player id, the player secret, the
// cloud code and the cloud row secret. They change together or not at all
// (applyKeyState puts the old ones back if any write fails), and the old four
// are kept beside the save's own before-cloud copy so Undo restores all of them.
//
// Pure and tiny on purpose: it sits in the start-up chunk (main.js reads the
// id through it) so it imports nothing but the player-id test.
import { isPlayerId } from './colony.js';
import { newUuid } from './uuid.js';

export const PLAYER_KEY = 'whisker-walk-player';
export const SECRET_KEY = 'whisker-walk-secret';
export const LINK_CODE_KEY = 'whisker-walk-cloudcode';
export const LINK_SECRET_KEY = 'whisker-walk-cloudsecret';
export const KEY_BACKUP_KEY = 'whisker-walk-key.before-cloud';
// The catch-up's base (src/game/catsync.js): the cloud revision and the copy of the save both sides last
// agreed on. It belongs to one link and one save, so it is forgotten whenever either is replaced (a new
// link, an unlink, a Load from cloud, a restored backup). Kept, it would make the next merge count the
// gains since it twice, or take paws away. Forgotten, the next merge takes the larger of each counter.
export const SYNCBASE_KEY = 'whisker-walk-syncbase';
export function forgetSyncBase(storage) {
  try { storage.removeItem(SYNCBASE_KEY); } catch { /* storage is gone: the base cannot be read either */ }
}
// Has this device synced with a cloud save: both halves of the link (game/cloudsync.js) and the base?
/** @param {{ getItem(k: string): string | null }} storage @returns {boolean} */
export function hasSyncedLink(storage) {
  try { return [LINK_CODE_KEY, LINK_SECRET_KEY, SYNCBASE_KEY].every((k) => !!storage.getItem(k)); } catch { return false; }
}
const FIELDS = [['id', PLAYER_KEY], ['secret', SECRET_KEY], ['code', LINK_CODE_KEY], ['linkSecret', LINK_SECRET_KEY]];

const str = (v) => (typeof v === 'string' && v.length > 0 ? v : null);

// This device's cat id (made and kept on first use), and its secret if one
// exists (never made here: getOrCreateSecret in cloud.js does that). Never
// throws: with no usable storage the id lasts this session only.
export function readCatKey(storage) {
  try {
    let id = storage.getItem(PLAYER_KEY);
    if (!id) {
      id = newUuid();
      storage.setItem(PLAYER_KEY, id);
    }
    return { id, secret: str(storage.getItem(SECRET_KEY)) };
  } catch {
    return { id: newUuid(), secret: null };
  }
}

// The four values as they are now ({ id, secret, code, linkSecret }, each a
// string or null). Throws if storage cannot be read.
export function snapshotKeyState(storage) {
  const out = {};
  for (const [name, key] of FIELDS) out[name] = str(storage.getItem(key));
  return out;
}

// Make the four values equal `state` (a null removes the value). All or
// nothing: if any write fails, the values that were there before are put back
// and false is returned.
export function applyKeyState(storage, state) {
  let before;
  try { before = snapshotKeyState(storage); } catch { return false; }
  try {
    for (const [name, key] of FIELDS) {
      const v = str(state?.[name]);
      if (v === null) storage.removeItem(key); else storage.setItem(key, v);
    }
    if (str(state?.code) !== before.code || str(state?.linkSecret) !== before.linkSecret) forgetSyncBase(storage);
    return true;
  } catch {
    try {
      for (const [name, key] of FIELDS) {
        if (before[name] === null) storage.removeItem(key); else storage.setItem(key, before[name]);
      }
    } catch { /* storage is gone; nothing more can be done */ }
    return false;
  }
}

// Undo after Load from cloud gives back what the device had BEFORE the first load, not just the last one:
// the first pair (this key copy and the save's before-cloud copy, written together) is kept until it is used
// or 30 days old. A pair is two copies at most PAIR_MS apart; one side alone, or a clock gone back, is no pair.
export const UNDO_KEEP_MS = 30 * 24 * 3600 * 1000;
const PAIR_MS = 60 * 1000;
/** @param {number | null} keyAt @param {number | null} saveAt @param {number} now @returns {boolean} */
export function keepsFirstPair(keyAt, saveAt, now) {
  if (typeof keyAt !== 'number' || typeof saveAt !== 'number' || !Number.isFinite(keyAt) || !Number.isFinite(saveAt)) return false;
  return Math.abs(keyAt - saveAt) <= PAIR_MS && Math.max(keyAt, saveAt) <= now && now - Math.min(keyAt, saveAt) < UNDO_KEEP_MS;
}
// When the kept key copy was written (ms), or null when there is no usable copy.
/** @param {Pick<Storage, 'getItem'>} storage @returns {number | null} */
export function catKeyBackupAt(storage) {
  try { const at = JSON.parse(storage.getItem(KEY_BACKUP_KEY) ?? 'null')?.at; return readKeyBackup(storage) && Number.isFinite(at) ? at : null; } catch { return null; }
}

// Keep the four current values beside the save's before-cloud copy, unless the copy there is
// the first pair's (saveAt: when the save's kept before-cloud copy was written, or null).
// Returns whether a copy is there.
/** @param {Pick<Storage, 'getItem' | 'setItem'>} storage @param {number | null} [saveAt] @param {number} [now] @returns {boolean} */
export function backUpCatKey(storage, saveAt = null, now = Date.now()) {
  if (keepsFirstPair(catKeyBackupAt(storage), saveAt, now)) return true;
  try {
    storage.setItem(KEY_BACKUP_KEY, JSON.stringify({ at: Date.now(), key: snapshotKeyState(storage) }));
    return true;
  } catch {
    return false;
  }
}

export function hasCatKeyBackup(storage) {
  return readKeyBackup(storage) !== null;
}

function readKeyBackup(storage) {
  try {
    const w = JSON.parse(storage.getItem(KEY_BACKUP_KEY));
    const k = w?.key;
    if (!k || typeof k !== 'object' || !isPlayerId(k.id)) return null;
    return { id: k.id, secret: str(k.secret), code: str(k.code), linkSecret: str(k.linkSecret) };
  } catch {
    return null;
  }
}

// Undo, key side, in two steps so the save and the key can change together:
// useCatKeyBackup puts the kept four back (keeping the copy) and says what it
// found; dropCatKeyBackup clears the copy once the save is back too. If the save
// cannot be restored, the caller puts `undo` back with applyKeyState.
// -> { ok, changed, undo }. ok false: nothing was changed. changed true: the
// device's id or secret is not what it was, so the page must reload. With no
// kept copy it is ok and unchanged.
export function useCatKeyBackup(storage) {
  const kept = readKeyBackup(storage);
  if (!kept) return { ok: true, changed: false, undo: null };
  let before;
  try { before = snapshotKeyState(storage); } catch { return { ok: false, changed: false, undo: null }; }
  if (!applyKeyState(storage, kept)) return { ok: false, changed: false, undo: null };
  return { ok: true, changed: before.id !== kept.id || before.secret !== kept.secret, undo: before };
}

export function dropCatKeyBackup(storage) {
  try { storage.removeItem(KEY_BACKUP_KEY); } catch { /* the copy is harmless left behind */ }
}

// The cat this device is linked to (its cloud code), or null when it is not linked. A kept copy records it, so a
// restore can tell whether the copy is this cat's (progbackups.js; review 2026-12-10, finding 2).
/** @param {Pick<Storage, 'getItem'>} storage @returns {string | null} */
export function linkedCode(storage) {
  try { return str(storage.getItem(LINK_CODE_KEY)); } catch { return null; }
}
// The cat the kept key copy was linked to: the link as it was just before the last Load from cloud.
/** @param {Pick<Storage, 'getItem'>} storage @returns {string | null} */
export function keptCatCode(storage) {
  return readKeyBackup(storage)?.code ?? null;
}
// Take the cloud link off and keep this device's own id and secret. -> the four values as they were, for an
// undo, or null when nothing could be changed (then nothing was).
/** @param {{ getItem(k: string): string | null, setItem(k: string, v: string): void, removeItem?(k: string): void }} storage @returns {Record<'id' | 'secret' | 'code' | 'linkSecret', string | null> | null} */
export function unlinkCatKey(storage) {
  let before;
  try { before = /** @type {Record<'id' | 'secret' | 'code' | 'linkSecret', string | null>} */ (snapshotKeyState(storage)); } catch { return null; }
  return applyKeyState(storage, { ...before, code: null, linkSecret: null }) ? before : null;
}
