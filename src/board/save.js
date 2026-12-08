// The Board console's own save store (Board.save) as a second home for the game's local storage. On the console the
// WebView's localStorage is wiped by every reinstall, which would lose the children's cats; Board.save is kept by the
// OS for the app (scoped by the appId in board.config.json). Loaded only by src/board/boot.js, on the console.
//
// What is kept: every whisker-walk-* key, copied as it is (the cats, the player list, photos, settings): the save
// format is not touched. The device's own logs stay out. When: a few seconds after the game writes, and on Quit.
// Restore: an install with no MIRROR_MARK (a fresh one) takes the newest Board save, writes it back and reloads once.
// Nothing is written to Board before that check is done, so a fresh install never overwrites the good save.

/** Set on this install once it has been checked against Board.save: without it, the install is fresh. Kept by a fresh cat. */
export const MIRROR_MARK = 'whisker-walk-board-mirror';
export const SAVE_NAME = 'Whisker Walk';
export const FORMAT = 1;
export const QUIET_MS = 5000; // a write is mirrored once the game has been quiet this long
// The device's diagnostics: about this console, not the cat, and the biggest keys after the photos.
// Also this device's moment: the half-finished walk's resume note (a per-player key, so `.p2` copies too), what its graphics
// learned, and the Mochi log. A fresh install must not be sent back into a walk, or into another console's graphics settings.
const DEVICE_ONLY = Object.freeze(['whisker-walk-perf-log', 'whisker-walk-perf-upload', 'whisker-walk-crash-log', 'whisker-walk-job-log', 'whisker-walk-gl-reload', 'whisker-walk-resume', 'whisker-walk-adapt', 'whisker-walk-mochi-log', 'whisker-walk-nearby-opted', 'whisker-walk-telemetry']);
/** The photo album, per player (`whisker-walk-album`, `whisker-walk-album.p2`): the biggest thing, and the first to go when the save is too big. */
/** @param {string} key */
export const isAlbum = (key) => /^whisker-walk-album(\.[a-z0-9]+)?$/.test(key);
export const LIMIT_FRACTION = 0.9; // a blob over this share of the console's per-save limit is trimmed before it is written
export const RETRY_MS = [5000, 15000, 60000, 300000]; // after a failed write: the waits before the next tries; the last repeats
export const GIVE_UP_AFTER = 8; // failures in a row after which the mirror stops trying on its own (a later game write or Quit still tries)

const PREFIX = 'whisker-walk-'; // every game key starts so (a prefix, not a key: NOT_KEYS in src/savekeys.js)
/** @typedef {{ format: unknown, keys: Record<string, string> }} Snapshot */
/** @typedef {{ id: string, description?: string, updatedAt: number, playedTime: number }} SaveRec */
/** @typedef {{ list(): Promise<SaveRec[]>, load(id: string): Promise<Uint8Array>, update(id: string, name: string, bytes: Uint8Array, played: number, version: string): Promise<unknown>, create(name: string, bytes: Uint8Array, played: number, version: string): Promise<SaveRec>, getMaxDataSize?(): number, getMaxAppStorageSize?(): number }} BoardSave */

/** Whether a storage key travels with the Board save. @param {unknown} key */
export const isMirrored = (key) => typeof key === 'string' && key.startsWith(PREFIX) && key !== MIRROR_MARK && !DEVICE_ONLY.some((d) => key === d || key.startsWith(`${d}.`));

/** { format, keys } of every mirrored key in `storage` (`albums: false` leaves the photos out: the cats are never left out). */
/** @param {Storage} storage @param {{ albums?: boolean }} [opts] @returns {Snapshot} */
export function snapshot(storage, { albums = true } = {}) {
  /** @type {Record<string, string>} */ const keys = {};
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k != null && isMirrored(k) && (albums || !isAlbum(k))) keys[k] = /** @type {string} */ (storage.getItem(k));
  }
  return { format: FORMAT, keys };
}

/** Writes a snapshot's keys back. Returns how many, or -1 for something that is not a snapshot of this format. */
/** @param {Storage} storage @param {Snapshot | null | undefined} snap */
export function restoreInto(storage, snap) {
  if (!snap || snap.format !== FORMAT || typeof snap.keys !== 'object' || !snap.keys) return -1;
  let n = 0;
  for (const [k, v] of Object.entries(snap.keys)) {
    if (!isMirrored(k) || typeof v !== 'string') continue;
    storage.setItem(k, v);
    n++;
  }
  return n;
}

/**
 * The bytes to write, within `limit` bytes if that is possible without losing a cat: everything first, then without the
 * photos. -> { bytes, trimmed, over } (over: even the cats alone do not fit, so nothing should be written).
 */
/** @param {Storage} storage @param {number} limit */
export function fit(storage, limit) {
  const full = encode(snapshot(storage));
  if (!(limit > 0) || full.length <= limit * LIMIT_FRACTION) return { bytes: full, trimmed: false, over: false };
  const lean = encode(snapshot(storage, { albums: false }));
  return { bytes: lean, trimmed: true, over: lean.length > limit };
}

/** @param {Snapshot} snap */
export const encode = (snap) => new TextEncoder().encode(JSON.stringify(snap));
/** @param {Uint8Array} bytes @returns {Snapshot | null} */
export function decode(bytes) {
  try { return JSON.parse(new TextDecoder().decode(bytes)); } catch { return null; }
}

/** The newest of this game's saves, or null. */
/** @param {SaveRec[] | null | undefined} list */
export const newest = (list) => [...(list || [])].filter((s) => s && String(s.description).startsWith(SAVE_NAME)).sort((a, b) => b.updatedAt - a.updatedAt)[0] ?? null;

/**
 * Starts the mirror. deps: save (Board.save), ready() (services connected), storage, log, reload, version, clock, wait.
 * Resolves to { flush(), dirty() } once running, or null when it restored (and reloaded) or Board's saves never came up.
 */
/** @param {{ save: BoardSave, ready: () => boolean, storage: Storage, log: (...a: string[]) => void, reload: () => void, version?: string, clock?: () => number, wait?: (ms: number) => Promise<unknown>, later?: (fn: () => void, ms: number) => unknown }} deps */
export async function startBoardSaves({ save, ready, storage, log, reload, version = '', clock = () => Date.now(), wait = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms)), later = (/** @type {() => void} */ fn, /** @type {number} */ ms) => setTimeout(fn, ms) }) {
  for (let i = 0; i < 60 && !ready(); i++) await wait(250);
  if (!ready()) { log('saves: Board save service never came up; not mirroring'); return null; }
  /** @type {SaveRec | null} */
  let current = newest(await save.list());
  if (!storage.getItem(MIRROR_MARK) && current) {
    const n = restoreInto(storage, decode(await save.load(current.id)));
    storage.setItem(MIRROR_MARK, current.id);
    log(`saves: fresh install, brought back ${n} key(s) from the Board save of ${new Date(current.updatedAt).toISOString()}; reloading`);
    reload();
    return null;
  }
  storage.setItem(MIRROR_MARK, current ? current.id : 'new');
  let isDirty = !current; // a first install with no Board save yet writes one straight away
  let busy = Promise.resolve();
  const started = clock();
  const before = current ? current.playedTime : 0;
  let failures = 0; // writes that failed in a row
  let notBefore = 0; // the next try of a timed flush waits until then
  let sayTrim = true; // log the photo trimming once, not at every write
  const limit = () => { try { return Math.min(.../** @type {number[]} */ ([save.getMaxDataSize?.(), save.getMaxAppStorageSize?.()].filter((n) => Number.isFinite(n) && /** @type {number} */ (n) > 0))); } catch { return Infinity; } };
  const flush = (force = false) => (busy = busy.then(async () => {
    if (!isDirty) return;
    if (!force && (clock() < notBefore || failures >= GIVE_UP_AFTER)) return; // backing off; Quit and leaving the page still try
    isDirty = false;
    const { bytes, trimmed, over } = fit(storage, limit());
    if (trimmed && sayTrim) { sayTrim = false; log(`saves: too big for the Board (limit ${Math.round(limit() / 1024)} kB): the photos stay on this console only, the cats are kept${over ? '; even the cats do not fit' : ''}`); }
    if (over) return; // nothing that fits: leave the last good Board save alone rather than fail again and again
    const played = before + (clock() - started);
    try {
      if (current) await save.update(current.id, SAVE_NAME, bytes, played, version);
      else { current = await save.create(SAVE_NAME, bytes, played, version); storage.setItem(MIRROR_MARK, current.id); }
      failures = 0;
      log(`saves: kept on the Board (${Math.round(bytes.length / 1024)} kB)`);
    } catch (err) {
      isDirty = true;
      failures++;
      const wait = RETRY_MS[Math.min(failures - 1, RETRY_MS.length - 1)];
      notBefore = clock() + wait;
      if (failures === 1 || failures === GIVE_UP_AFTER) log(failures >= GIVE_UP_AFTER ? `saves: Board save failed ${failures} times; giving up until the game writes again or the game is left` : 'saves: Board save failed', String(err));
      if (failures < GIVE_UP_AFTER) later(() => { flush(); }, wait);
      if (current) current = newest(await save.list().catch(() => [])); // the OS may have removed it: find or create again
    }
  }));
  log(`saves: mirroring to ${current ? `the Board save of ${new Date(current.updatedAt).toISOString()}` : 'a new Board save'}`);
  return { flush, dirty: () => { isDirty = true; failures = Math.min(failures, GIVE_UP_AFTER - 1); } };
}

/** Marks the mirror dirty whenever the game writes or removes a mirrored key in `storage`, then flushes once quiet. */
/** @param {Storage} storage @param {{ dirty(): void, flush(): unknown }} mirror @param {{ quietMs?: number }} [opts] */
export function watchWrites(storage, mirror, { quietMs = QUIET_MS } = {}) {
  const proto = Object.getPrototypeOf(storage);
  if (!proto || proto === Object.prototype) return; // a plain in-memory stand-in: nothing to watch, and never patch Object
  /** @type {ReturnType<typeof setTimeout> | null} */ let timer = null;
  const touched = () => {
    mirror.dirty();
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { timer = null; mirror.flush(); }, quietMs);
  };
  for (const name of ['setItem', 'removeItem']) {
    const orig = proto[name];
    proto[name] = function (/** @type {string} */ key, /** @type {unknown[]} */ ...rest) {
      const out = orig.call(this, key, ...rest);
      if (this === storage && isMirrored(key)) touched();
      return out;
    };
  }
  const clear = proto.clear;
  proto.clear = function () { const out = clear.call(this); if (this === storage) touched(); return out; };
}
