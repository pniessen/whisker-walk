// Colony sync — the orchestrator between the save (progression.js) and the
// colony RPCs (cloud.js, docs/supabase-colony.sql).
//
// The rule everything here serves: SOLO PLAY NEVER DEPENDS ON THE NETWORK.
// Feeding, taming and dressing always happen in the local save first; this
// module only catches the server up and folds the partner's side back in.
// Without Supabase keys (MP off), offline, or before the owner has run the
// colony SQL, every call resolves quietly and the colony keeps working as a
// local single-player colony. There is no outbox: each pull re-pushes any of
// my feeds the server lacks (colony.unsyncedFeeds), so an offline feed is
// never lost.
//
// Same discipline as cloudsync.js: the cloud handle and the secret are reached
// only through getCloud()/getPsecret(), and never at all when !MP, so a solo
// deploy never creates a client or persists a secret. Nothing here throws into
// a caller, toasts, or touches the DOM/HUD: results come back as return
// values, and `onChange` tells the home base to re-render.
//
// Trades: an accepted trade is applied by the pull (progression.
// applyColonyTrades, once per trade id, ever), and that pull reports it to the
// optional `onTradesApplied(trades)` hook — the one place a swap can be
// announced exactly once, whoever called pull() (the home base, a room join,
// a poll, the end of a walk, or an action's own closing pull). The hook is
// the caller's to turn into a toast; nothing here touches the HUD.
//
// Merging always goes through progression.mergeColonySnapshot (it carries the
// known-accessory list and refuses a snapshot without a valid colony id), and
// the inbound snapshot always goes through colony.sanitizeSnapshot first.
import { sanitizeSnapshot } from '../colony.js';
import { validPetName } from '../net.js';
import { clanTitleFor } from '../clannames.js';
import { note } from '../diagnostics.js';
import { KNOWN_ITEMS, errorMode, isTradeable } from './colonywords.js';
import { createColonyPush, FEED_PUSH_MAX } from './colonypush.js';
import { createPartnerPick, PICK_FETCH_MS, PICK_RETRY_MS } from './colonypick.js';
import { createColonyActions } from './colonyactions.js';

// A kept pending join (see trouble()) has no expiry of its own; give it the
// invite's window so an offline player isn't polled at forever.
export const JOIN_KEEP_MS = 20 * 60 * 1000;
export { PICK_FETCH_MS, PICK_RETRY_MS, FEED_PUSH_MAX };
const WARDROBE_MAX = 40;             // colony_sync stores at most 40 items
const NO_RESULT = () => ({ appliedTrades: [], rewards: [], settled: [] });

/** @typedef {import('../types/colonysync.js').ColonySyncDeps & { pushProfileNow?: () => Promise<unknown>, onChange?: () => void, onTradesApplied?: (trades: import('../types/save.js').ColonyTrade[]) => void }} SyncDeps */
/** @param {SyncDeps} deps */
export function createColonySync({ MP, pid, getCloud, getPsecret, pushProfileNow, progression, onChange, onTradesApplied }) {
  // What the last pull found: 'unpaired' | 'paired' | 'offline' | 'not-set-up',
  // or null before the first one (status() then reads the local link).
  let netMode = /** @type {string | null} */ (null);
  let invite = /** @type {{ code: string, expiresAt: string | null, joinerPetName: string | null } | null} */ (null);
  let joining = /** @type {{ inviterPetName: string } | null} */ (null);
  let joiningSince = /** @type {number | null} */ (null); // when a sync first reported the current pending join
  let lastError = /** @type {string | null} */ (null);
  let warned = /** @type {string | null} */ (null);      // the trouble last logged, so each change logs once
  let inflight = /** @type {ReturnType<typeof doPull> | null} */ (null);    // the single in-flight pull
  // The pet name the profile was last pushed for this session, or null when
  // a push is due. colony_authed needs the profile row, but pushing it on
  // every pull would upsert every 3 s under the pairing poll and log a
  // pushProfile failure per pull while offline. So: once per session, again
  // after a rename, and again after the server says 'denied'.
  let profileFor = /** @type {string | null} */ (null);

  const hasName = () => validPetName(progression.state.petName);
  const { feedArgs, pushUnsynced, pushTamed, repushWear, pushUndressed } = createColonyPush({ pid, getCloud, getPsecret, progression, warnOnce, paired: () => netMode === 'paired' });
  const partnerPick = createPartnerPick({ progression, warnOnce });

  function status() {
    let mode;
    if (!MP) mode = 'local';
    else if (!hasName()) mode = 'needs-name';
    else mode = netMode ?? (progression.colonyMembers() === 2 ? 'paired' : 'unpaired');
    return { mode, invite, joining, lastError };
  }

  function warnOnce(/** @type {string} */ key, /** @type {unknown} */ detail) {
    if (warned === key) return;
    warned = key;
    console.warn(`Whisker Walk: colony sync — ${key}`, detail);
    note('cloud', detail ?? key);
  }
  // A pull that couldn't sync. The local colony (and its link) is left alone.
  // One failed poll tick must not wipe the sibling's on-screen code and stop
  // the poll, so a pairing that can still be live is KEPT: an invite whose
  // expiresAt parses to a future time, and a pending join (it has no expiry,
  // so it stays until a successful sync says otherwise). The mode then stays
  // 'unpaired' so the pairing UI keeps showing and keeps polling; lastError
  // still says the sync failed. An expired (or undated) invite is dropped.
  function trouble(/** @type {string} */ mode, /** @type {string} */ reason, /** @type {unknown} */ detail) {
    const expires = invite && typeof invite.expiresAt === 'string' ? Date.parse(invite.expiresAt) : NaN;
    if (!(Number.isFinite(expires) && expires > Date.now())) invite = null;
    // A join has no expiry: keep it for the invite's window, counted from when
    // a successful sync first saw it, then drop it so an offline player does
    // not poll every 3 s forever.
    if (joining && !(joiningSince !== null && Date.now() - joiningSince < JOIN_KEEP_MS)) {
      joining = null;
      joiningSince = null;
    }
    netMode = netMode === 'unpaired' && (invite || joining) ? 'unpaired' : mode;
    lastError = reason;
    warnOnce(reason, detail);
  }

  // -> true when it pushed. pushProfileNow resolves even when it fails.
  async function ensureProfile() {
    const name = progression.state.petName;
    if (profileFor === name) return false;
    profileFor = name;
    await pushProfileNow?.();
    return true;
  }

  // Everything the home base renders from, so onChange fires only on a real
  // change: the pairing UI polls pull() every 3 s and must not be re-rendered
  // (losing a half-typed code) when nothing happened. Compared with what the
  // LAST onChange (or creation) saw, not with the start of a pull, so a change
  // made just before one (a local dress) or between pulls (a walk's feeds)
  // still notifies.
  function signature() {
    try {
      return JSON.stringify([status(), progression.state.colony, progression.state.unlocked.accessories,
        progression.state.clanPick]);
    } catch {
      return null;
    }
  }
  let notifiedSig = signature();
  function notifyIfChanged() {
    const now = signature();
    if (now !== null && now === notifiedSig) return;
    notifiedSig = now;
    try {
      onChange?.();
    } catch (err) {
      console.warn('Whisker Walk: colony onChange failed', err);
      note('cloud', err);
    }
  }

  // The tradeable wardrobe colony_sync publishes: owned, known, no starters.
  function wardrobe() {
    return [...new Set(progression.state.unlocked.accessories)].filter(isTradeable).slice(0, WARDROBE_MAX);
  }

  // -> the cat names settleColonyTaming tamed during this sync.
  async function syncWithCloud() {
    const cloud = getCloud();
    if (!cloud) throw new Error('cloud unavailable');
    // colony_authed checks the profile row's secret, so the row must exist.
    const pushed = await ensureProfile();
    const secret = getPsecret();
    const fetchSnap = async () => sanitizeSnapshot(await cloud.colonySync(pid, secret, wardrobe()),
      { me: pid, knownItems: KNOWN_ITEMS });
    let snap = await fetchSnap();
    if (snap.status === 'denied') {
      // Most likely the profile row isn't there (an earlier push failed).
      // Push it now and retry once, unless this pull already pushed it.
      profileFor = null;
      if (!pushed) {
        await ensureProfile();
        snap = await fetchSnap();
        if (snap.status === 'denied') profileFor = null;
      }
    }

    if (snap.status === 'denied' || snap.status === 'bad') {
      // Never unlink on these: only an explicit 'unpaired' does that.
      trouble('offline', snap.status, snap.status);
      return [];
    }
    lastError = null;
    warned = null;

    if (snap.status === 'unpaired') {
      // The owner removed a member (or we were never paired). Drop the link,
      // keep every cat and feed: they come back when a partner is accepted.
      const c = progression.state.colony;
      if (c.id !== null || c.partner !== null) progression.setColonyLink({ id: null, partner: null });
      netMode = 'unpaired';
      invite = snap.invite;
      joining = snap.joining;
      if (!joining) joiningSince = null;
      else if (joiningSince === null) joiningSince = Date.now();
      return [];
    }

    netMode = 'paired';
    invite = null;
    joining = null;
    joiningSince = null;
    const { remote } = snap;
    progression.setColonyLink({ id: remote.id, partner: remote.partner });
    // R23: one clan for the pair. Both devices adopt the name minted from the
    // SMALLER of the two player ids, so the device with the smaller id keeps
    // its own name (now adopted) and the other takes it. A rule over the two
    // ids, not over who invited: the inviter is unobservable (the server does
    // not tell the members apart), and a pair that existed before the clan
    // never sees a joining snapshot at all. Both ids are in every validated
    // paired snapshot, so both devices compute the same name on their first
    // successful paired pull, including a cold start. adoptClanName is a no-op
    // once adopted, so later pulls change nothing.
    progression.ensureClanName(pid);
    if (remote.partner) {
      const other = remote.partner.playerId;
      progression.adoptClanName(clanTitleFor(pid < other ? pid : other));
    }
    // The partner's pick is read alongside the colony's own catch-up and
    // merge (it never fails: colonypick.js swallows its errors), and is in
    // before the pull resolves.
    const picking = remote.partner ? partnerPick.fetch(cloud, remote.partner.playerId) : null;
    try {
      const tamedSent = await pushUnsynced(cloud, secret, remote);
      progression.mergeColonySnapshot(await repushWear(cloud, secret, remote));
      // The merge can join feeds that fill a bar neither side filled alone.
      const settled = progression.settleColonyTaming(pid);
      if (tamedSent) await pushTamed(cloud, secret, remote, tamedSent);
      return settled;
    } finally {
      await picking;
    }
  }

  async function doPull() {
    let settled = /** @type {ReturnType<typeof progression.settleColonyTaming>} */ ([]);
    if (MP && hasName()) {
      try {
        settled = await syncWithCloud();
      } catch (err) {
        const mode = errorMode(err);
        trouble(mode, mode, err);
      }
    }
    // Step 7's bookkeeping runs in every mode: trades only ever arrive from a
    // server snapshot and apply once, the milestone rewards are earned by a
    // solo colony just the same, and settling is local (a bar left full by
    // the owner's unpair is tamed here; the next paired pull tells the
    // server, through pushTamed). Settling goes first so rewards count it.
    let appliedTrades = /** @type {ReturnType<typeof progression.applyColonyTrades>} */ ([]);
    let rewards = /** @type {ReturnType<typeof progression.grantColonyRewards>} */ ([]);
    try {
      settled = [...settled, ...progression.settleColonyTaming(pid)];
      const wearBefore = new Map(progression.state.colony.cats.filter((/** @type {import('../types/save.js').ColonyCat} */ c) => c.finder === pid && c.wear).map((/** @type {import('../types/save.js').ColonyCat} */ c) => [c.name, c.wear]));
      appliedTrades = progression.applyColonyTrades(pid);
      rewards = progression.grantColonyRewards();
      if (appliedTrades.length > 0) {
        // A swap can take an item off a cat of mine: tell the server now, so my
        // partner doesn't see it wearing what I no longer own. (If this push
        // fails, the next paired pull's wear catch-up sends it.)
        const undressed = progression.state.colony.cats
          .filter((/** @type {import('../types/save.js').ColonyCat} */ c) => wearBefore.has(c.name) && c.wear === null).map((/** @type {import('../types/save.js').ColonyCat} */ c) => c.name);
        await pushUndressed(undressed);
      }
    } catch (err) {
      console.warn('Whisker Walk: colony bookkeeping failed', err);
      note('cloud', err);
    }
    if (appliedTrades.length > 0) {
      try {
        onTradesApplied?.(appliedTrades.map((/** @type {import('../types/save.js').ColonyTrade} */ t) => ({ ...t })));
      } catch (err) {
        console.warn('Whisker Walk: colony onTradesApplied failed', err);
        note('cloud', err);
      }
    }
    notifyIfChanged();
    return { appliedTrades, rewards, settled };
  }

  // Single-flight: a call while one is running gets the same promise.
  function pull(/** @type {{ freshPick?: boolean }} */ { freshPick = false } = {}) {
    // Cleared before the single-flight check, so it applies even when this
    // call joins a pull already in flight.
    if (freshPick) partnerPick.expire();
    if (!inflight) {
      inflight = doPull()
        .catch((err) => { note('cloud', err); return NO_RESULT(); })
        .finally(() => { inflight = null; });
    }
    return inflight;
  }

  const actions = createColonyActions({
    MP, pid, getCloud, getPsecret, progression, hasName, status, pull, notifyIfChanged, ensureProfile,
    forgetProfile: () => { profileFor = null; },
    running: () => inflight,
  });

  return {
    available: MP,
    status,
    pull,

    // My own pick changed: put it on my public profile row for my sibling.
    // -> false when the push failed (so the pick can be pushed again).
    async noteOwnPick() {
      return (await pushProfileNow?.()) !== false;
    },

    // Fire-and-forget, right after a successful local feed. Only when paired;
    // otherwise (and on any failure) the next pull's catch-up sends it.
    pushFeed(/** @type {Parameters<ReturnType<typeof createColonyPush>['feedArgs']>[0]} */ feed) {
      try {
        if (status().mode !== 'paired') return;
        const args = feedArgs(feed);
        if (!args) return;
        const cloud = getCloud();
        if (!cloud) return;
        Promise.resolve(cloud.colonyFeed(pid, getPsecret(), args)).catch((err) => warnOnce('feed push failed', err));
      } catch (err) {
        warnOnce('feed push failed', err);
      }
    },
    ...actions,
  };
}
