// "Log in to my cat", milestone 2: a linked device catches up by itself.
//
// Loaded lazily by cloudsync.js, and only for a device that has a cloud link:
// a device that never linked never reaches this file. Two things happen here.
//
//   open  once after the home screen is up: ask the cloud what revision it is
//         at (a few bytes); if it moved, fetch the save, merge it with this
//         device's (src/catmerge.js) and apply the result at home.
//   push  after a walk or a buy: send this device's save with the revision it
//         was built on. If the cloud moved meanwhile the answer is 'merge':
//         the same merge runs and the result is pushed again, three times at
//         most, then it waits for the next open.
//
// A walk is never interrupted: nothing is applied unless the home screen is
// up. Offline, a timeout or any failure changes nothing and the save on the
// device is untouched. The server may not have the v11 functions yet (the
// owner runs docs/supabase-v11-cat-login.sql by hand): then cloud.peekSave /
// cloud.syncSave answer 'missing' and everything here steps aside ({ legacy:
// true }) so cloudsync.js pushes the way it always did, with at most a slow
// pull through load_save to merge what another device saved.
//
// A newer build's save: when the cloud's save has a higher format or version than this build knows
// (src/saveformat.js), this build never writes over it. It says one calm line ("update the game"),
// sets the status to 'newer' and does nothing more against the cloud until the page is loaded again.
// The check is on every answer that carries the cloud's save (a stale push is refused by the server
// before anything is stored, so nothing is overwritten while it looks).
//
// The base: whisker-walk-syncbase keeps the cloud's revision and a small copy
// of the save as it was when both sides last agreed (catmerge.js trimBase), so
// counters can be "base plus both gains". A broken or missing base is not an
// error: the merge then takes the larger of each counter.
//
// The base belongs to one link: it carries the link's code, and a base made for
// another code is no base (catkey.js forgets it whenever the link or the save is
// replaced). A push that timed out may still have reached the server: until an
// answer says so, the base keeps what was sent (`sent`: the revision it would
// make and the payload's signature). A 'merge' answer that is this device's own
// payload is taken as saved; one that might stand on it is merged with no base.
// Either way nothing is counted twice.
//
// A sync is for one link and one loaded save. If either was replaced while it waited for an answer (a cat
// loaded by its code, a restore, Start over, an unlink), or progression.syncHeld came on, the answer is
// dropped: nothing is applied, sent or written ('dropped' or 'held').
//
// The base on disk never goes ahead of the save on disk. If the save could not be written (a full device),
// storage gets a base that agrees on nothing, so the next load merges the cloud in instead of pushing the
// older save over it. The real base stays in memory, so this page goes on syncing.
import { mergeSaves, trimBase, useSaveTools } from '../catmerge.js';
import { phrase } from '../clanphrases.js';

// The same key as catkey.js's SYNCBASE_KEY (test/catsync.test.js holds them equal). Not imported from there:
// that import made the bundler split start-up into more chunks (about 1.4 kB more to load).
export const SYNCBASE_KEY = 'whisker-walk-syncbase';
export const CATCHUP_TIMEOUT_MS = 5000;
export const LEGACY_PULL_EVERY_MS = 6 * 60 * 60 * 1000;
const MAX_ROUNDS = 3;

const isObj = (/** @type {unknown} */ v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const finite = (/** @type {unknown} */ v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

const MAX_SENT = 4;
const sentList = (/** @type {unknown} */ v) => (Array.isArray(v) ? v.filter((e) => isObj(e) && Number.isInteger(e.rev) && typeof e.sig === 'string').slice(-MAX_SENT) : []);

// `code`: the link the caller holds. A base kept for another link reads as empty
// (but still pending: this device's save has not been sent under the new link). A
// base from before bases carried a code is taken as this link's.
export function readBase(/** @type {import('../types/gamenet.js').SaveStore} */ storage, code = /** @type {string | null} */ (null)) {
  const empty = { rev: null, pending: false, sig: null, base: null, at: 0, pulledAt: 0, code, sent: /** @type {Array<{ rev: number, sig: string }>} */ ([]) };
  try {
    const b = JSON.parse(/** @type {string} */ (storage.getItem(SYNCBASE_KEY)));
    if (!isObj(b)) return empty;
    const own = typeof b.code === 'string' ? b.code : null;
    if (code !== null && own !== null && own !== code) return { ...empty, pending: true };
    return {
      rev: Number.isInteger(b.rev) && b.rev >= 0 ? b.rev : null,
      pending: b.pending === true,
      sig: typeof b.sig === 'string' ? b.sig : null,
      base: isObj(b.base) ? b.base : null,
      at: finite(b.at),
      pulledAt: finite(b.pulledAt),
      code: own ?? code,
      sent: sentList(b.sent),
    };
  } catch {
    return empty;
  }
}

function writeBase(/** @type {import('../types/gamenet.js').SaveStore} */ storage, /** @type {import('../types/gamenet.js').SyncBase} */ b) {
  try { storage.setItem(SYNCBASE_KEY, JSON.stringify(b)); } catch { /* a full device: the next catch-up starts from no base */ }
}

// What identifies a cloud payload without a revision (a server before v11).
const sigOf = (/** @type {import('../types/gamenet.js').CloudRead} */ payload) => JSON.stringify([finite(payload?.savedAt), finite(payload?.save?.lifetimePoints), finite(payload?.save?.points)]);

// A 'merge' answer against the pushes that went unanswered: 'mine' when the cloud
// holds one of them, 'unknown' when one may have landed under what the cloud holds
// now (it is past that push's revision), else 'none' (none of them was stored).
function landedAs(/** @type {import('../types/gamenet.js').SentPush[]} */ sent, /** @type {{ rev: number, payload?: import('../types/gamenet.js').CloudRead }} */ res) {
  if (!sent.length || !Number.isInteger(res.rev)) return 'none';
  const sig = sigOf(res.payload);
  if (sent.some((e) => e.rev === res.rev && e.sig === sig)) return 'mine';
  return sent.some((e) => e.rev < res.rev) ? 'unknown' : 'none';
}

const TIMEOUT = 'timeout';
const timeoutAfter = (/** @type {number} */ ms) => /** @type {Promise<never>} */ (new Promise((_, reject) => setTimeout(() => reject(new Error(TIMEOUT)), ms)));
/** @template T @param {Promise<T>} p @param {number} ms */
const withTimeout = (p, ms) => Promise.race([p, timeoutAfter(ms)]);

/**
 * createCatSync({ tools, storage, getCloud, readLink, progression, compose, atHome,
 *                 toast, onApplied, setStatus, now, timeoutMs })
 *   tools           { CATALOG, sanitizeSave, note } from the start-up code (see catmerge.js for why they are handed in)
 *   getCloud()      the cloud handle for this device's own save, or null
 *   readLink()      { code, secret } or null
 *   compose(opts)   the payload to send; { album: false } leaves the photos out
 *   atHome()        true on the home screen (never in a walk)
 *   toast(text)     the one line said after a catch-up that changed the save
 *   onApplied()     the caller re-draws what shows the save
 *   setStatus(s)    'catching' | 'saved' | 'caught' | 'offline' | 'signedout' | 'newer' | 'unstored'
 * -> { open(), push(), pull() }, each -> a word: 'none' | 'saved' | 'caught' | 'offline' |
 *    'signedout' | 'newer' | 'deferred' | 'unstored' | 'busy' | 'too-big' | 'held' | 'dropped' | { legacy: true, push?: true }
 */
export function createCatSync(/** @type {import('../types/gamenet.js').CatSyncDeps} */ { tools, storage, getCloud, readLink, progression, compose, atHome = () => true, toast = /** @type {(line: string) => void} */ (() => {}), onApplied = () => {}, setStatus = /** @type {(word: string) => void} */ (() => {}), now = Date.now, timeoutMs = CATCHUP_TIMEOUT_MS }) {
  useSaveTools(tools);
  const { sanitizeSave, note } = tools;
  let running = /** @type {Promise<void> | null} */ (null);
  let deniedShown = false;
  let newerSeen = false; // the cloud holds a save from a newer build: no more pushes this session

  // The real base while the save is not on disk. It stands only as long as storage holds what this page
  // left there (`mark`): catkey.js may forget the base when the link or the save is replaced.
  let unwritten = /** @type {{ b: import('../types/gamenet.js').SyncBase, mark: string | null } | null} */ (null);
  const loadBase = (/** @type {string | null} */ code) => (unwritten && unwritten.b.code === code && storage.getItem(SYNCBASE_KEY) === unwritten.mark ? unwritten.b : readBase(storage, code));
  const keepBase = (/** @type {import('../types/gamenet.js').SyncBase} */ b) => {
    if (progression.saveWriteFailed !== true) { unwritten = null; writeBase(storage, b); return; }
    writeBase(storage, { rev: null, pending: true, sig: null, base: null, at: b.at, pulledAt: 0, code: b.code, sent: [] });
    unwritten = { b, mark: storage.getItem(SYNCBASE_KEY) };
  };

  const nameNow = () => {
    try { const n = progression.state.petName; return typeof n === 'string' && n ? n : null; } catch { return null; }
  };
  const done = (/** @type {string} */ word) => {
    if (word === 'saved' || word === 'caught' || word === 'offline' || word === 'signedout' || word === 'newer' || word === 'unstored') setStatus(word);
    return word;
  };
  const signedOut = () => {
    if (!deniedShown) { deniedShown = true; try { toast(phrase('catlogin.signedout', nameNow())); } catch (err) { note('cloud', err); } }
    return done('signedout');
  };

  // The cloud's save is from a newer build: say so once, and stop pushing.
  const holdForUpdate = () => {
    if (!newerSeen) { newerSeen = true; try { toast(tools.updateLine(nameNow())); } catch (err) { note('cloud', err); } }
    return done('newer');
  };
  const isNewer = (/** @type {import('../types/gamenet.js').CloudRead} */ payload) => { try { return tools.saveIsNewer(isObj(payload) ? payload.save : null) === true; } catch { return false; } };

  // What a sync is for: this link and this loaded save. gone() -> why an answer must be dropped, or null.
  // A replaced save is a new state object; took() follows the one our own merge made.
  function watch(/** @type {import('../types/gamenet.js').CloudLink} */ link) {
    let state = progression.state;
    const gone = () => {
      const l = readLink();
      if (l?.code !== link.code || l.secret !== link.secret || progression.state !== state) return 'dropped';
      return progression.syncHeld === true ? 'held' : null;
    };
    return { gone, took: () => { state = progression.state; } };
  }
  // The status goes back to none: it was about the save that was being synced.
  const drop = (/** @type {string} */ why) => { setStatus(''); return why; };

  // Merge a cloud payload into this device's save and apply it at home.
  // -> { ok, changed } ; ok false means nothing was applied (not at home, or the write failed: `refused`).
  function mergeIn(/** @type {import('../types/gamenet.js').CloudRead} */ cloudPayload, /** @type {import('../types/gamenet.js').SyncBase} */ base) {
    const cloudSave = isObj(cloudPayload) && isObj(cloudPayload.save) ? cloudPayload.save : {};
    const merged = mergeSaves({
      local: progression.state, cloud: cloudSave, base: base.base, now: now(), localAt: now(), cloudAt: finite(cloudPayload?.savedAt),
    });
    if (merged.changed.local) {
      if (!atHome()) return { ok: false, changed: merged.changed };
      if (!progression.applyMerged(merged.save)) return { ok: false, refused: true, changed: merged.changed };
      try { onApplied(); } catch (err) { note('cloud', err); }
    }
    return { ok: true, changed: merged.changed, cloudSave: sanitizeSave(cloudSave) };
  }

  // The word for a merge that was not applied. 'deferred' is only for a walk (merged at home, later).
  // At home the device refused it: its save guard ('held'), or it could not store the save ('unstored').
  const notApplied = (/** @type {boolean | undefined} */ refused) => (!refused ? 'deferred' : done(progression.syncHeld === true ? 'held' : 'unstored'));

  // The one line said after a catch-up that changed the save (once per catch-up).
  const tell = () => { try { toast(phrase('catlogin.caughtup', nameNow())); } catch (err) { note('cloud', err); } };

  async function rounds(/** @type {import('../types/gamenet.js').CloudLink} */ link, /** @type {import('../types/gamenet.js').Cloud} */ cloud, /** @type {import('../types/gamenet.js').CatReason} */ reason, /** @type {ReturnType<typeof watch>} */ { gone, took }) {
    let b = loadBase(link.code);
    if (reason === 'push' && !b.pending) { b = { ...b, pending: true }; keepBase(b); }
    let applied = false;
    const finish = (/** @type {string} */ word) => {
      if (applied) tell();
      return done(applied && word === 'saved' ? 'caught' : word);
    };
    for (let round = 0; round < MAX_ROUNDS; round++) {
      const payload = compose({ album: false });
      const baseRev = b.rev === null ? -1 : b.rev;
      // Kept before it goes: if no answer comes, the server may still store it (see the top).
      b = { ...b, sent: [...b.sent, { rev: baseRev + 1, sig: sigOf(payload) }].slice(-MAX_SENT) };
      keepBase(b);
      let res;
      try {
        res = await withTimeout(cloud.syncSave(link.code, link.secret, baseRev, payload, finite(payload?.save?.lifetimePoints)), timeoutMs);
      } catch (err) {
        const moved = gone(); if (moved) return drop(moved);
        // No answer in time: it may still be stored, so it stays in `sent`. A failure
        // that came back (offline) means it was not: it is taken off again.
        if (!(err instanceof Error && err.message === TIMEOUT)) keepBase(b = { ...b, sent: b.sent.slice(0, -1) });
        throw err;
      }
      const why = gone(); if (why) return drop(why);
      b = { ...b, sent: b.sent.slice(0, -1) }; // answered: settled by the answer itself
      keepBase(b);
      switch (res.status) {
        case 'missing': return { legacy: true, push: true };
        case 'denied': return signedOut();
        case 'busy': return finish('offline');
        case 'too-big': return 'too-big';
        case 'ok':
          keepBase({ rev: finite(res.rev), pending: false, sig: null, base: trimBase(payload.save), at: now(), pulledAt: now(), code: link.code, sent: [] });
          return finish('saved');
        case 'merge': {
          if (isNewer(res.payload)) return holdForUpdate();
          const landed = landedAs(b.sent, res);
          if (landed === 'mine') {
            // An earlier push did reach the server: that payload is the common ground. Push what came since.
            b = { rev: res.rev, pending: true, sig: null, base: trimBase(sanitizeSave(res.payload.save)), at: now(), pulledAt: now(), code: link.code, sent: [] };
            keepBase(b);
            break;
          }
          const m = mergeIn(res.payload, landed === 'unknown' ? { ...b, base: null } : b);
          if (!m.ok) {
            if (applied && !m.refused) return finish('saved'); // in a walk: the rest is merged at home, later
            if (applied) tell(); // an earlier round's merge did land
            return notApplied(m.refused);
          }
          if (m.changed.local) { applied = true; took(); }
          // From here the cloud's save is the common ground: what the merge added
          // is this device's own change until the push lands.
          b = { rev: Number.isInteger(res.rev) ? res.rev : null, pending: m.changed.cloud, sig: null, base: trimBase(m.cloudSave), at: now(), pulledAt: now(), code: link.code, sent: [] };
          keepBase(b);
          if (!m.changed.cloud) return finish('saved');
          break; // push the merged save against the revision just seen
        }
        default: return finish('offline');
      }
    }
    return finish('saved'); // still racing: the next open or walk end goes on
  }

  // A server before v11: no revisions. Pull what another device saved, at most
  // every six hours, merge it, and say whether the merged save must go up.
  async function legacyPull(/** @type {import('../types/gamenet.js').CloudLink} */ link, /** @type {import('../types/gamenet.js').Cloud} */ cloud, /** @type {ReturnType<typeof watch>} */ { gone }, force = false) {
    let b = loadBase(link.code);
    if (typeof cloud.loadFromCloud !== 'function') return { legacy: true, push: b.pending };
    if (!force && !b.pending && now() - b.pulledAt < LEGACY_PULL_EVERY_MS) return { legacy: true, push: false };
    const data = await withTimeout(cloud.loadFromCloud(link.code), timeoutMs);
    const why = gone(); if (why) return drop(why);
    const payload = data?.payload;
    b = { ...b, pulledAt: now() };
    if (!isObj(payload) || !isObj(payload.save)) { keepBase(b); return { legacy: true, push: b.pending }; }
    if (isNewer(payload)) { keepBase(b); return holdForUpdate(); }
    const sig = sigOf(payload);
    if (!force && sig === b.sig && !b.pending) { keepBase(b); done('saved'); return { legacy: true, push: false }; }
    const m = mergeIn(payload, b);
    if (!m.ok) return notApplied(m.refused);
    keepBase({ rev: null, pending: m.changed.cloud, sig, base: trimBase(m.cloudSave), at: now(), pulledAt: now(), code: link.code, sent: [] });
    if (m.changed.local) tell();
    done(m.changed.local ? 'caught' : 'saved');
    return { legacy: true, push: m.changed.cloud };
  }

  async function run(/** @type {import('../types/gamenet.js').CatReason} */ reason) {
    const link = readLink();
    const cloud = getCloud();
    if (!link || !cloud) return 'none';
    if (newerSeen) return done('newer');
    // Save guard (2026-12-09): a page playing fresh, or keeping a save it must not write, neither catches up
    // nor pushes (progression.syncHeld); a save of a higher format than this build's is never sent.
    if (isNewer({ save: progression.state })) return holdForUpdate();
    if (progression.syncHeld === true) return 'held';
    setStatus('catching');
    const w = watch(link);
    try {
      // 'pull' is a legacy push that was refused as stale: fetch, merge, say whether to push again
      if (reason === 'pull') return await legacyPull(link, cloud, w, true);
      if (typeof cloud.peekSave !== 'function' || typeof cloud.syncSave !== 'function') return reason === 'open' ? await legacyPull(link, cloud, w) : { legacy: true, push: true };
      if (reason === 'open') {
        const peek = await withTimeout(cloud.peekSave(link.code, link.secret), timeoutMs);
        const why = w.gone(); if (why) return drop(why);
        if (peek.status === 'missing') return await legacyPull(link, cloud, w);
        if (peek.status === 'denied') return signedOut();
        if (peek.status !== 'ok') return done('offline');
        const b = loadBase(link.code);
        if (peek.rev === b.rev && !b.pending) return done('saved');
      }
      return await rounds(link, cloud, reason, w);
    } catch (err) {
      note('cloud', err);
      const why = w.gone(); return why ? drop(why) : done('offline');
    }
  }

  // One at a time: a push asked for while one is on its way is run after it.
  function single(/** @type {import('../types/gamenet.js').CatReason} */ reason) {
    const next = (running ?? Promise.resolve()).then(() => run(reason), () => run(reason));
    const mine = next.then(() => {}, () => {});
    running = mine;
    mine.then(() => { if (running === mine) running = null; });
    return next;
  }

  // The old upsert took this payload: it is now what both sides agree on.
  function pushed(/** @type {import('../types/gamenet.js').CloudRead} */ payload) {
    if (!isObj(payload) || !isObj(payload.save)) return;
    const code = readLink()?.code ?? null;
    const b = loadBase(code);
    keepBase({ ...b, pending: false, sig: sigOf(payload), base: trimBase(payload.save), at: now(), code });
  }

  return { open: () => single('open'), push: () => single('push'), pull: () => single('pull'), pushed };
}
