// The save always fits. When a write of a whisker-walk-* key hits the browser's storage quota, the least important
// whisker-walk data is dropped first, the write is retried after each step, and only then does the error go on:
//   1. the device's logs (performance, crash, job, Mochi, telemetry): numbers about the device, never the cat
//   2. the save's safety copies (`whisker-walk-save.bak` and `.before-*`): a copy of a save, never the save itself
//   3. photos, oldest first, from the biggest album (halving until a few are left, then all); when the key being written
//      is itself an album, its own oldest photos go from the value
//   4. the rollback slot of "fresh cat"
// The save, the settings, the player list and the cat key are never removed. No save format changes: values are not rewritten
// except to drop whole photos from an album's own list. Installed once on Storage.prototype by safeStorage (src/safestorage.js).
// A fake storage with a small quota proves it in test/quotaguard.test.js.

const PREFIX = 'whisker-walk-';
const LOG_KEYS = ['whisker-walk-perf-log', 'whisker-walk-crash-log', 'whisker-walk-job-log', 'whisker-walk-mochi-log', 'whisker-walk-telemetry', 'whisker-walk-perf-upload'];
const COPY_RE = /^whisker-walk-(family-)?save(\.[a-z0-9]+)?\.(bak|before-[a-z-]+)(\.[a-z0-9]+)?$/;
const ALBUM_RE = /^whisker-walk-album(\.[a-z0-9]+)?$/;
const ROLLBACK_KEY = 'whisker-walk-fresh-backup';
/** Photos an album keeps while other things can still go. */
const KEEP_PHOTOS = 4;

/** @param {unknown} e */
export const isQuotaError = (e) => {
  const x = /** @type {{ name?: string, code?: number, message?: string }} */ (e || {});
  return x.name === 'QuotaExceededError' || x.name === 'NS_ERROR_DOM_QUOTA_REACHED' || x.code === 22 || x.code === 1014 || /quota/i.test(String(x.message || ''));
};

/** The whisker-walk-* keys of a storage. */
function ours(s) {
  const out = [];
  try { for (let i = 0; i < s.length; i++) { const k = s.key(i); if (typeof k === 'string' && k.startsWith(PREFIX)) out.push(k); } } catch { /* unlistable */ }
  return out;
}

/** Drops the oldest photos of an album JSON text: -> the smaller text, or null when there is nothing left to drop. */
export function thinAlbum(raw, keep = KEEP_PHOTOS) {
  try {
    const a = JSON.parse(raw);
    if (!a || !Array.isArray(a.photos) || !a.photos.length) return null;
    const n = a.photos.length > keep * 2 ? Math.floor(a.photos.length / 2) : a.photos.length > keep ? keep : 0;
    return JSON.stringify({ ...a, photos: a.photos.slice(a.photos.length - n) });
  } catch { return null; }
}

/**
 * The steps, cheapest loss first. Each takes (the storage's raw setItem and removeItem, storage, the key being written)
 * and returns whether it freed anything.
 */
function steps(set, s, writing) {
  const drop = (keys) => { let any = false; for (const k of keys) { if (k === writing) continue; try { if (s.getItem(k) !== null) { s.removeItem(k); any = true; } } catch { /* skip */ } } return any; };
  return [
    () => drop(LOG_KEYS),
    () => drop(ours(s).filter((k) => COPY_RE.test(k))),
    () => {
      // the biggest album other than the one being written (that one is handled by the caller from its own value)
      const albums = ours(s).filter((k) => ALBUM_RE.test(k) && k !== writing).map((k) => [k, s.getItem(k) || '']).sort((a, b) => b[1].length - a[1].length);
      for (const [k, raw] of albums) { const thin = thinAlbum(raw); if (thin !== null && thin.length < raw.length) { set.call(s, k, thin); return true; } }
      return false;
    },
    () => drop([ROLLBACK_KEY]),
  ];
}

/**
 * Wraps one setItem. `orig` is the real one. Exposed for the test; installQuotaGuard puts it on a prototype.
 * @param {(this: Storage, k: string, v: string) => void} orig
 */
export function guardedSetItem(orig) {
  return /** @this {Storage} */ function setItem(key, value) {
    try { return orig.call(this, key, value); } catch (first) {
      if (!isQuotaError(first) || typeof key !== 'string' || !key.startsWith(PREFIX)) throw first;
      const list = steps(orig, this, key);
      let v = String(value);
      for (let i = 0; i < list.length; i++) {
        // a step may free several things over several rounds (an album halves each time): go on while it helps
        for (let guard = 0; guard < 64; guard++) {
          if (!list[i]()) break;
          try { return orig.call(this, key, v); } catch (e) { if (!isQuotaError(e)) throw e; }
        }
        // writing an album: its own oldest photos are the last resort before the rollback slot
        if (i === 2 && ALBUM_RE.test(key)) {
          for (let guard = 0; guard < 16; guard++) {
            const thin = thinAlbum(v);
            if (thin === null || thin === v) break;
            v = thin;
            try { return orig.call(this, key, v); } catch (e) { if (!isQuotaError(e)) throw e; }
          }
        }
      }
      throw first;
    }
  };
}

const GUARDED = Symbol('quotaGuard');
/** Puts the guard on a real storage's prototype, once. A plain object (the in-memory stand-in) has no quota and is left alone. */
export function installQuotaGuard(storage) {
  try {
    const proto = Object.getPrototypeOf(storage);
    if (!proto || proto === Object.prototype || proto[GUARDED]) return;
    const orig = proto.setItem;
    if (typeof orig !== 'function') return;
    Object.defineProperty(proto, GUARDED, { value: true });
    proto.setItem = guardedSetItem(orig);
  } catch { /* a locked prototype: writes are as they were */ }
}
