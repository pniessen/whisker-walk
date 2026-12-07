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
const DEVICE_ONLY = Object.freeze(['whisker-walk-perf-log', 'whisker-walk-perf-upload', 'whisker-walk-crash-log', 'whisker-walk-job-log', 'whisker-walk-gl-reload']);

const PREFIX = 'whisker-walk-'; // every game key starts so (a prefix, not a key: NOT_KEYS in src/savekeys.js)
/** @typedef {{ format: unknown, keys: Record<string, string> }} Snapshot */
/** @typedef {{ id: string, description?: string, updatedAt: number, playedTime: number }} SaveRec */
/** @typedef {{ list(): Promise<SaveRec[]>, load(id: string): Promise<Uint8Array>, update(id: string, name: string, bytes: Uint8Array, played: number, version: string): Promise<unknown>, create(name: string, bytes: Uint8Array, played: number, version: string): Promise<SaveRec> }} BoardSave */

/** Whether a storage key travels with the Board save. @param {unknown} key */
export const isMirrored = (key) => typeof key === 'string' && key.startsWith(PREFIX) && key !== MIRROR_MARK && !DEVICE_ONLY.includes(key);

/** { format, keys } of every mirrored key in `storage`. */
/** @param {Storage} storage @returns {Snapshot} */
export function snapshot(storage) {
  /** @type {Record<string, string>} */ const keys = {};
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k != null && isMirrored(k)) keys[k] = /** @type {string} */ (storage.getItem(k));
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
/** @param {{ save: BoardSave, ready: () => boolean, storage: Storage, log: (...a: string[]) => void, reload: () => void, version?: string, clock?: () => number, wait?: (ms: number) => Promise<unknown> }} deps */
export async function startBoardSaves({ save, ready, storage, log, reload, version = '', clock = () => Date.now(), wait = (/** @type {number} */ ms) => new Promise((r) => setTimeout(r, ms)) }) {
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
  const flush = () => (busy = busy.then(async () => {
    if (!isDirty) return;
    isDirty = false;
    const bytes = encode(snapshot(storage));
    const played = before + (clock() - started);
    try {
      if (current) await save.update(current.id, SAVE_NAME, bytes, played, version);
      else { current = await save.create(SAVE_NAME, bytes, played, version); storage.setItem(MIRROR_MARK, current.id); }
      log(`saves: kept on the Board (${Math.round(bytes.length / 1024)} kB)`);
    } catch (err) {
      isDirty = true;
      log('saves: Board save failed', String(err));
      if (current) current = newest(await save.list().catch(() => [])); // the OS may have removed it: find or create again
    }
  }));
  log(`saves: mirroring to ${current ? `the Board save of ${new Date(current.updatedAt).toISOString()}` : 'a new Board save'}`);
  return { flush, dirty: () => { isDirty = true; } };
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
