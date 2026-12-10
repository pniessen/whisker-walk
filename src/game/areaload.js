// Loads area packs (src/world/areas.js) on demand: caches what has come,
// joins a load already in flight, forgets a failure so the next ask retries,
// and gives up on a load that takes too long (a pack that arrives after that
// is still kept, so the next ask is instant).
import { AREA_LOADERS } from '../world/areas.js';
import { note } from '../diagnostics.js';

export const AREA_LOAD_TIMEOUT_MS = 15000;

export class AreaLoadError extends Error {
  /** @param {string} areaId @param {'unknown' | 'failed' | 'timeout'} kind @param {unknown} [cause] */
  constructor(areaId, kind, cause) {
    super(`Area ${areaId}: ${kind}`);
    this.name = 'AreaLoadError';
    this.areaId = areaId;
    this.kind = kind; // 'unknown' | 'failed' | 'timeout'
    this.cause = cause;
  }
}

// Run fn when the browser says it is back online. Never throws.
const whenOnline = (/** @type {() => void} */ fn) => { try { globalThis.addEventListener?.('online', fn); } catch { /* no window: nothing to wait for */ } };

export function createAreaLoader({ loaders = AREA_LOADERS, timeoutMs = AREA_LOAD_TIMEOUT_MS, setTimer = setTimeout, clearTimer = clearTimeout, onOnline = whenOnline } = /** @type {any} */ ({})) {
  const packs = new Map();
  const inflight = new Map();
  // Prefetches that failed: fetched again, once each, when the connection comes back (review 2026-11-27, F6).
  const retry = new Set();
  let listening = false;

  function ensure(/** @type {string} */ id) {
    if (packs.has(id)) return Promise.resolve(packs.get(id));
    if (inflight.has(id)) return inflight.get(id);
    if (!Object.hasOwn(loaders, id)) return Promise.reject(new AreaLoadError(id, 'unknown'));
    let load;
    try { load = Promise.resolve(loaders[id]()); } catch (err) { load = Promise.reject(err); }
    // The pack is kept the moment it arrives, even after a timeout.
    const kept = load.then((pack) => { packs.set(id, pack); return pack; });
    /** @type {Promise<unknown>} */ let p;
    const drop = () => { if (inflight.get(id) === p) inflight.delete(id); };
    p = new Promise((resolve, reject) => {
      let done = false;
      const timer = setTimer(() => {
        if (done) return;
        done = true;
        drop();
        reject(new AreaLoadError(id, 'timeout'));
      }, timeoutMs);
      kept.then((pack) => {
        clearTimer(timer);
        drop();
        if (!done) { done = true; resolve(pack); }
      }, (err) => {
        clearTimer(timer);
        drop();
        if (!done) { done = true; reject(new AreaLoadError(id, 'failed', err)); }
      });
    });
    inflight.set(id, p);
    return p;
  }

  // A fetch ahead of need (src/bootprefetch.js). A failure is noted, and fetched again when back online.
  function prefetch(/** @type {string} */ id) {
    try {
      ensure(id).catch((/** @type {unknown} */ err) => {
        try { note('area', err); } catch { /* noting must not fail */ }
        retry.add(id);
        if (!listening) { listening = true; onOnline(retryFailed); }
      });
    } catch { /* never throws */ }
  }
  function retryFailed() {
    const ids = [...retry];
    retry.clear();
    for (const id of ids) ensure(id).catch(() => { /* quiet: the start itself tries again */ });
  }

  return {
    loaded: (/** @type {string} */ id) => packs.get(id) ?? null,
    ensure,
    prefetch,
    ensureAll: (ids = Object.keys(loaders)) => Promise.all(ids.map(ensure)),
  };
}
