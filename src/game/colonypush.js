// Colony sync's push side: catching the server up with my feeds, my tamings and the wear of my finds. Lifted out of
// colonysync.js, which owns the pull; `warnOnce` is its one-log-per-trouble, and `paired()` says whether this session is.
import { unsyncedFeeds, COLONY_MAX } from '../colony.js';
import { statusWord } from './colonywords.js';
/** @typedef {import('../types/colonysync.js').ColonyCloud} ColonyCloud */
/** @typedef {import('../types/colonysync.js').ColonySyncDeps} Deps */
/** @typedef {import('../types/save.js').ColonyRemote} Remote */
/** @typedef {import('../types/save.js').ColonyCat} Cat */
/** @typedef {{ cat?: string, by?: string, walk?: string }} FeedRef */

export const FEED_PUSH_MAX = 40;     // most catch-up feeds pushed by one pull

export function createColonyPush(/** @type {Pick<Deps, 'pid' | 'getCloud' | 'getPsecret' | 'progression'> & { warnOnce: (key: string, detail: unknown) => void, paired: () => boolean }} */ { pid, getCloud, getPsecret, progression, warnOnce, paired }) {
  // Cats the server answered 'full' to this session (it had no room for a new
  // cat). Their feeds are not offered again until a reload, so a refused cat
  // isn't re-sent on every pull. The cat itself stays in the save: 'full' is
  // never a reason to drop anything locally.
  const refusedFull = new Set();

  // colony_feed's arguments for one of MY saved feeds, read from the save (the
  // cat's area and fixed spot, the feed's head start). `tamed` is set on the
  // feed that filled the bar. null when the save doesn't hold that feed.
  function feedArgs(/** @type {FeedRef | null | undefined} */ feed) {
    if (!feed || typeof feed !== 'object' || (feed.by !== undefined && feed.by !== pid)) return null;
    const c = progression.state.colony;
    const f = c.feeds.find((x) => x.cat === feed.cat && x.by === pid && x.walk === feed.walk);
    const cat = f && c.cats.find((k) => k.name === f.cat);
    if (!cat) return null;
    return {
      cat: f.cat, walk: f.walk, area: cat.area, x: cat.x, z: cat.z, head: f.head,
      tamed: cat.tamedBy === pid && cat.tamedWalk === f.walk,
    };
  }

  // Step 6a: re-push my feeds the server lacks, oldest first, at most
  // FEED_PUSH_MAX per pull. A throw stops this pull's catch-up (the next pull
  // retries); a refusal ('unpaired'/'denied') stops it too. A cat the server
  // doesn't have yet is skipped while the server is full: when its snapshot
  // already holds COLONY_MAX cats, or when it answered 'full' for that cat
  // earlier this session (refusedFull). Returns the names of cats whose
  // taming went up with its feed.
  async function pushUnsynced(/** @type {ColonyCloud} */ cloud, /** @type {string} */ secret, /** @type {Remote} */ remote) {
    const tamedSent = new Set();
    const onServer = new Set(remote.cats.map((c) => c.name));
    const serverFull = remote.cats.length >= COLONY_MAX;
    let n = 0;
    for (const f of unsyncedFeeds(progression.state.colony, remote, pid)) {
      if (n >= FEED_PUSH_MAX) break;
      if (!onServer.has(f.cat) && (serverFull || refusedFull.has(f.cat))) continue;
      const args = feedArgs(f);
      if (!args) continue;
      n++;
      let r;
      try {
        r = statusWord(await cloud.colonyFeed(pid, secret, args));
      } catch (err) {
        warnOnce('feed push failed', err);
        return null;
      }
      if (r === 'unpaired' || r === 'denied') return null;
      if (r === 'full') refusedFull.add(args.cat);
      if (args.tamed && r === 'ok') tamedSent.add(args.cat);
    }
    return tamedSent;
  }

  // Cats I tamed (by a feed, or by settleColonyTaming) that the server still
  // shows untamed: re-send my taming feed with tamed: true. colony_feed's
  // insert is a no-op for a feed it has, and it sets tamed_by only where it is
  // still null, so this is safe to repeat and can't overwrite the partner.
  // Falls back to my latest feed when the taming feed itself is gone (the
  // cap-trimmed extra feed, see colony.canFeed).
  async function pushTamed(/** @type {ColonyCloud} */ cloud, /** @type {string} */ secret, /** @type {Remote} */ remote, /** @type {Set<string>} */ skip) {
    const remoteUntamed = new Set(remote.cats.filter((c) => c.tamedBy === null).map((c) => c.name));
    const c = progression.state.colony;
    for (const cat of c.cats) {
      if (cat.tamedBy !== pid || !remoteUntamed.has(cat.name) || skip.has(cat.name)) continue;
      let f = c.feeds.find((x) => x.cat === cat.name && x.by === pid && x.walk === cat.tamedWalk);
      if (!f) {
        for (const x of c.feeds) {
          if (x.cat === cat.name && x.by === pid && (!f || Number(x.walk.slice(5)) > Number(f.walk.slice(5)))) f = x;
        }
      }
      const args = f && feedArgs(f);
      if (!args) continue;
      try {
        const r = statusWord(await cloud.colonyFeed(pid, secret, { ...args, tamed: true }));
        if (r === 'unpaired' || r === 'denied') return;
      } catch (err) {
        warnOnce('feed push failed', err);
        return;
      }
    }
  }

  // Step 6b: the finder is the only one who can dress a cat, so for MY finds
  // the local wear is the truth: re-push it where the server differs (dressed
  // offline). Returns the remote with my wear patched in when the push went
  // through, or could not get through at all, so the merge (where the remote's
  // wear wins) doesn't undo it. A push the server answers and refuses is not.
  async function repushWear(/** @type {ColonyCloud} */ cloud, /** @type {string} */ secret, /** @type {Remote} */ remote) {
    const mine = new Map(progression.state.colony.cats.filter((c) => c.finder === pid).map((c) => [c.name, c.wear]));
    const cats = [];
    for (const rc of remote.cats) {
      const wear = mine.get(rc.name);
      if (rc.finder === pid && mine.has(rc.name) && wear !== rc.wear) {
        try {
          if (statusWord(await cloud.colonyDress(pid, secret, rc.name, wear)) === 'ok') {
            cats.push({ ...rc, wear });
            continue;
          }
          // The server answered and refused: its value stands.
        } catch (err) {
          warnOnce('dress push failed', err);
          // The push never got through (offline, a 5xx): my local wear is
          // still the truth for my finds, so keep it for this merge. Otherwise
          // the server's stale value would win it back, e.g. putting a
          // traded-away item back on the cat. The next pull retries.
          cats.push({ ...rc, wear });
          continue;
        }
      }
      cats.push(rc);
    }
    return { ...remote, cats };
  }

  // Take `names` (cats of mine whose accessory just left the wardrobe) off on
  // the server. Only when this session is paired; any failure is left to the
  // wear catch-up (repushWear) on a later pull.
  async function pushUndressed(/** @type {string[]} */ names) {
    if (names.length === 0 || !paired()) return;
    const cloud = getCloud();
    if (!cloud) return;
    const secret = getPsecret();
    for (const name of names) {
      try {
        await cloud.colonyDress(pid, secret, name, null);
      } catch (err) {
        warnOnce('dress push failed', err);
        return;
      }
    }
  }

  return { feedArgs, pushUnsynced, pushTamed, repushWear, pushUndressed };
}
