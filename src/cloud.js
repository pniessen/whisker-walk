// Cloud RPC client for Whisker Walk's "always online" save sync, pet
// profiles, and cross-walk friendships.
//
// The client/server contract is FIXED and already live — see
// docs/supabase-setup.sql for the `saves`/`profiles`/`friendships` tables
// and the `upsert_save`/`load_save`/`upsert_profile`/`record_friend_greet`
// RPCs. The colony RPCs (colony_invite_*, colony_sync, colony_feed,
// colony_dress, colony_trade_*) are defined in docs/supabase-colony.sql.
// Every RPC arg name below (the `p_`-prefixed keys) must match its SQL
// exactly: docs/supabase-setup.sql for the save/profile/friend RPCs and
// docs/supabase-colony.sql for the colony ones. The v8 read RPCs
// (profiles_by_ids, find_by_friend_code, friendships_of) and the v8 checks
// on the write RPCs are in docs/supabase-v8-hardening.sql, and the two
// delete RPCs (delete_save, delete_player) in docs/supabase-v9-delete.sql.
//
// createCloud({rpc}) takes an injectable adapter so unit tests can
// exercise the arg-mapping/result-passthrough logic with fakes, with no
// network and no @supabase/supabase-js import. createLiveCloud(url, key)
// wires up the real adapters against the shared Supabase client from
// net.js (see getSupabaseClient there).

import { getSupabaseClient } from './net.js';
import { note } from './diagnostics.js';
import { IS_FAMILY } from './familyflag.js';
import { newUuid } from './uuid.js';

// The server refuses a save bigger than 2 MiB of jsonb text (upsert_save in
// docs/supabase-v8-hardening.sql, which has the arithmetic). The client
// stops a little earlier, at 1.75 MiB of JSON, because Postgres's text form
// adds a space after every ':' and ',' — and so a too-big save is caught
// here even before the owner has run the v8 SQL.
export const CLOUD_SAVE_MAX_BYTES = 2 * 1024 * 1024;
export const CLOUD_SAVE_SEND_MAX_BYTES = 1.75 * 1024 * 1024;

/** payloadBytes(payload) -> the UTF-8 size of its JSON, or Infinity if it can't be serialised. */
export function payloadBytes(/** @type {unknown} */ payload) {
  try {
    return new TextEncoder().encode(JSON.stringify(payload)).length;
  } catch (err) {
    note('cloud', err);
    return Infinity;
  }
}

/** normalizeSaveCode(input) -> trimmed/uppercased/hyphen-normalized code, or '' for junk input. */
export function normalizeSaveCode(/** @type {unknown} */ input) {
  if (typeof input !== 'string') return '';
  return input
    .trim()
    .toUpperCase()
    .replace(/[\s_]+/g, '-') // spaces/underscores -> hyphen
    .replace(/-+/g, '-') // collapse repeated hyphens
    .replace(/^-|-$/g, ''); // strip leading/trailing hyphens
}

const SECRET_KEY = 'whisker-walk-secret';

/**
 * getOrCreateSecret(storage) — the capability secret that authorizes
 * profile/friendship writes (`playerSecret` in the plan). Generated once
 * (two concatenated newUuid()s) and persisted beside the
 * player id; storage-guarded like main.js's pid generation so private
 * mode/quota errors degrade to a session-only secret instead of throwing.
 */
export function getOrCreateSecret(/** @type {Pick<Storage, 'getItem' | 'setItem'>} */ storage) {
  try {
    const existing = storage.getItem(SECRET_KEY);
    if (existing) return existing;
    const secret = newUuid() + newUuid();
    storage.setItem(SECRET_KEY, secret);
    return secret;
  } catch {
    return newUuid() + newUuid();
  }
}

/** @typedef {{ code?: unknown, message?: unknown }} RpcError */
/** @typedef {(name: string, args: Record<string, unknown>) => Promise<unknown>} Rpc */
/** @typedef {{ status?: unknown, topic?: unknown }} RpcAnswer */
// True when an RPC error means "this function isn't on the server yet"
// (PostgREST's PGRST202, or Postgres's undefined_function), i.e. the owner
// hasn't run docs/supabase-v8-hardening.sql. Anything else — offline, a
// timeout, a permission error — is a real failure and is not papered over.
export function isMissingRpc(/** @type {unknown} */ err) {
  if (!err || typeof err !== 'object') return false;
  if (/** @type {RpcError} */ (err).code === 'PGRST202' || /** @type {RpcError} */ (err).code === '42883') return true;
  return typeof /** @type {RpcError} */ (err).message === 'string' && /could not find the function/i.test(/** @type {string} */ (/** @type {RpcError} */ (err).message));
}

// What delete_save / delete_player can answer (docs/supabase-v9-delete.sql).
const DELETE_ANSWERS = new Set(['ok', 'none', 'denied', 'busy']);
// What rotate_cat_code can answer (docs/supabase-v11-cat-login.sql, step 2).
const ROTATE_ANSWERS = new Set(['ok', 'denied', 'busy', 'bad']);
const V11_ANSWERS = new Set(['ok', 'merge', 'denied', 'busy', 'none', 'bad', 'too-big', 'wait']);

// profiles_by_ids takes at most this many ids per call (the SQL's cap).
const PROFILE_IDS_PER_CALL = 100;

/**
 * createCloud({rpc, getSecret?}) -> cloud
 *
 * `rpc(name, args) -> Promise<data>` is injectable: a fake in tests, the real
 * adapter (below) wrapping the Supabase client in production. It is expected
 * to already unwrap `{data, error}` and throw on error — createCloud itself
 * does little error handling, just arg mapping and result passthrough.
 * `getSecret()` returns this player's secret, which the friendships_of RPC needs.
 *
 * Profile and friendship READS go through the v8 RPCs only (profiles_by_ids,
 * find_by_friend_code, friendships_of). The old public table selects they
 * once fell back to can no longer succeed: supabase/migrations/0001 turns RLS
 * on for profiles and friendships with no policy and revokes every table
 * grant from anon (audit finding 5). A server without one of these RPCs now
 * fails the read, as the denied select did.
 */
export function createCloud(/** @type {{ rpc: Rpc, getSecret?: () => string | null | undefined }} */ { rpc, getSecret }) {
  const missing = new Set(); // the v11 RPCs a server turned out not to have (v11 below)
  async function readRows(/** @type {string} */ name, /** @type {Record<string, unknown>} */ args) {
    const rows = await rpc(name, args);
    return Array.isArray(rows) ? rows : [];
  }

  // 'too-big' without a round trip: the same answer the v8 server gives, so
  // the caller has one path for it whichever side noticed.
  async function saveToCloud(/** @type {string} */ code, /** @type {string} */ secret, /** @type {unknown} */ payload, /** @type {unknown} */ lifetime) {
    if (payloadBytes(payload) > CLOUD_SAVE_SEND_MAX_BYTES) return 'too-big';
    return rpc('upsert_save', { p_code: code, p_secret: secret, p_payload: payload, p_lifetime: lifetime });
  }

  // The v11 pair (docs/supabase-v11-cat-login.sql, step 1): peek_save is the
  // cheap "what revision is the cloud at?", sync_save a write that says which
  // revision it was built on. Both answer one object with a `status`: 'ok',
  // 'merge' (the cloud moved: its payload comes back, nothing was written),
  // 'denied', 'busy', 'none', 'bad'. A server without them answers
  // { status: 'missing' } (asked once; then not again this session), and the
  // caller carries on exactly as it did before v11.
  async function v11(/** @type {string} */ name, /** @type {Record<string, unknown>} */ args) {
    if (missing.has(name)) return { status: 'missing' };
    try {
      const r = /** @type {{ status: string } & Record<string, unknown>} */ (await rpc(name, args));
      return r && typeof r === 'object' && V11_ANSWERS.has(r.status) ? r : { status: 'bad' };
    } catch (err) {
      if (!isMissingRpc(err)) throw err;
      missing.add(name);
      return { status: 'missing' };
    }
  }
  const peekSave = (/** @type {string} */ code, /** @type {string} */ secret) => v11('peek_save', { p_code: code, p_secret: secret });
  async function syncSave(/** @type {string} */ code, /** @type {string} */ secret, /** @type {unknown} */ baseRev, /** @type {unknown} */ payload, /** @type {unknown} */ lifetime) {
    if (payloadBytes(payload) > CLOUD_SAVE_SEND_MAX_BYTES) return { status: 'too-big' };
    return v11('sync_save', { p_code: code, p_secret: secret, p_base_rev: baseRev, p_payload: payload, p_lifetime: lifetime });
  }

  // load_save's p_secret param is accepted but not verified server-side —
  // the SQL comment is explicit that the code alone grants read access on a
  // new device, so there is nothing meaningful to pass here. (v8 makes a
  // flood of wrong codes answer "no save" for everyone for a few minutes;
  // that looks the same as a miss here.)
  async function loadFromCloud(/** @type {string} */ code) {
    const data = await rpc('load_save', { p_code: code, p_secret: '' });
    return data ?? null;
  }

  async function pushProfile(/** @type {{ playerId: string, secret: string, petName?: unknown, breed?: unknown, accessories?: unknown, rankTitle?: unknown }} */ profile) {
    return rpc('upsert_profile', {
      p_player_id: profile.playerId,
      p_secret: profile.secret,
      p_pet_name: profile.petName,
      p_breed: profile.breed,
      p_accessories: profile.accessories ?? {},
      p_rank_title: profile.rankTitle,
    });
  }

  async function recordGreet(/** @type {string} */ myId, /** @type {string} */ mySecret, /** @type {string} */ otherId, /** @type {string} */ walkStamp) {
    return rpc('record_friend_greet', { p_my_id: myId, p_my_secret: mySecret, p_other_id: otherId, p_walk: walkStamp });
  }

  async function fetchProfiles(/** @type {string[]} */ playerIds) {
    const out = [];
    for (let i = 0; i < playerIds.length; i += PROFILE_IDS_PER_CALL) {
      const ids = playerIds.slice(i, i + PROFILE_IDS_PER_CALL);
      out.push(...await readRows('profiles_by_ids', { p_ids: ids }));
    }
    return out;
  }

  // v8 matches the whole 8-character friend code exactly (no prefix search,
  // so the public key can't list every player).
  async function findByFriendCode(/** @type {string} */ prefix) {
    return readRows('find_by_friend_code', { p_code: prefix });
  }

  // Without a secret friendships_of answers nothing for anyone, so the read
  // fails here, without a round trip (the table select it replaces was denied).
  async function fetchFriendships(/** @type {string} */ myId) {
    const secret = getSecret?.();
    if (!secret) throw new Error('no player secret: friendships are read with it');
    return readRows('friendships_of', { p_player_id: myId, p_secret: secret });
  }

  // addFriendByCode(myId, mySecret, otherId) -> {status: 'self'|'already'|'added'|'failed'}
  //
  // The friend-code flow (Task 4) must be idempotent per pair, not per
  // click: home base's "confirm" button can legitimately fire more than
  // once (a double-tap, or a search→cancel→search→confirm sequence on the
  // same code), and record_friend_greet's dedupe key is the WALK STAMP the
  // caller supplies — so a naive `'friendcode-' + Date.now()` stamp on
  // every call defeats that dedupe entirely and lets repeated clicks farm
  // greets 0→6, unlocking best-friend/gift status without any real
  // interaction. Fixed here by (a) checking the already-fetched-for-the-
  // roster friendships list before ever calling recordGreet — any existing
  // row for this pair (any greets > 0) means "already met", so the call is
  // skipped entirely rather than re-sent — and (b) using a single STABLE
  // per-pair stamp ('friendcode', not a timestamp) for the one legitimate
  // first-ever call, so even a genuine race between two rapid first-adds
  // can only ever register once server-side. Net effect: a friend code can
  // raise a pair from nothing to 'met' exactly once, ever; deepening the
  // friendship past that still requires real co-walk/ghost greets.
  //
  // recordGreet returning -1 means record_friend_greet denied the call —
  // in this flow that's almost always because the CALLER (myId/mySecret)
  // has no profile row yet (e.g. they just typed a pet name but never
  // pushed a profile), not that anything about `otherId` was wrong. Before
  // this fix that -1 was silently discarded and swallowed into a false
  // 'added', so a caller with no profile could believe the friend was
  // added when nothing was ever recorded server-side.
  async function addFriendByCode(/** @type {string} */ myId, /** @type {string} */ mySecret, /** @type {string} */ otherId) {
    if (otherId === myId) return { status: 'self' }; // belt-and-suspenders — callers should already exclude self
    const rows = await fetchFriendships(myId);
    const already = rows.some((r) => r.a_id === otherId || r.b_id === otherId);
    if (already) return { status: 'already' };
    const greets = await recordGreet(myId, mySecret, otherId, 'friendcode');
    if (greets === -1) return { status: 'failed' };
    return { status: 'added' };
  }

  // Private co-walk rooms (docs/supabase-v14-private-rooms.sql). Each answers { status, topic? }: the
  // status is a short word ('ok', 'bad-code', 'removed', 'busy', 'denied', 'taken', 'full'...), and the
  // topic is believed only if it has the shape the server makes (it becomes a channel name). Never throws
  // on a bad answer: a server without the functions, or an offline one, is { status: 'offline' }.
  async function coopCall(/** @type {string} */ name, /** @type {Record<string, unknown>} */ args) {
    let r;
    try { r = /** @type {RpcAnswer} */ (await rpc(name, args)); } catch { return { status: 'offline' }; }
    if (!r || typeof r !== 'object') return { status: 'offline' };
    const status = typeof r.status === 'string' && /^[a-z-]{2,16}$/.test(r.status) ? r.status : 'bad';
    const topic = typeof r.topic === 'string' && /^coop:[0-9a-f]{64}$/.test(r.topic) ? r.topic : undefined;
    return topic ? { status, topic } : { status };
  }
  const coopRoomOpen = (/** @type {string} */ id, /** @type {string} */ secret, /** @type {string} */ code) => coopCall('coop_room_open', { p_player_id: id, p_secret: secret, p_code: code });
  const coopRoomJoin = (/** @type {string} */ id, /** @type {string} */ secret, /** @type {string} */ code) => coopCall('coop_room_join', { p_player_id: id, p_secret: secret, p_code: code });
  const coopRoomKick = (/** @type {string} */ id, /** @type {string} */ secret, /** @type {string} */ code, /** @type {string} */ target) => coopCall('coop_room_kick', { p_player_id: id, p_secret: secret, p_code: code, p_target: target });
  const coopRoomLeave = (/** @type {string} */ id, /** @type {string} */ secret, /** @type {string} */ code) => coopCall('coop_room_leave', { p_player_id: id, p_secret: secret, p_code: code });

  // Colony RPCs (docs/supabase-colony.sql). Pure arg mapping, results passed
  // through unchanged: colonySync's snapshot is untrusted and goes through
  // colony.js's sanitizeSnapshot before the game looks at it.
  async function colonyInviteOpen(/** @type {string} */ id, /** @type {string} */ secret) {
    return rpc('colony_invite_open', { p_player_id: id, p_secret: secret });
  }
  async function colonyInviteJoin(/** @type {string} */ id, /** @type {string} */ secret, /** @type {string} */ code) {
    return rpc('colony_invite_join', { p_player_id: id, p_secret: secret, p_code: code });
  }
  async function colonyInviteAnswer(/** @type {string} */ id, /** @type {string} */ secret, /** @type {unknown} */ accept) {
    return rpc('colony_invite_answer', { p_player_id: id, p_secret: secret, p_accept: accept });
  }
  async function colonySync(/** @type {string} */ id, /** @type {string} */ secret, /** @type {unknown} */ wardrobe) {
    return rpc('colony_sync', { p_player_id: id, p_secret: secret, p_wardrobe: wardrobe });
  }
  async function colonyFeed(/** @type {string} */ id, /** @type {string} */ secret, /** @type {{ cat?: unknown, walk?: unknown, area?: unknown, x?: unknown, z?: unknown, head?: unknown, tamed?: unknown }} */ { cat, walk, area, x, z, head, tamed }) {
    return rpc('colony_feed', {
      p_player_id: id, p_secret: secret, p_cat: cat, p_walk: walk, p_area: area, p_x: x, p_z: z, p_head: head, p_tamed: tamed,
    });
  }
  async function colonyDress(/** @type {string} */ id, /** @type {string} */ secret, /** @type {string} */ cat, /** @type {string | null | undefined} */ item) {
    return rpc('colony_dress', { p_player_id: id, p_secret: secret, p_cat: cat, p_item: item });
  }
  async function colonyTradeOffer(/** @type {string} */ id, /** @type {string} */ secret, /** @type {unknown} */ give, /** @type {unknown} */ want) {
    return rpc('colony_trade_offer', { p_player_id: id, p_secret: secret, p_give: give, p_want: want });
  }
  async function colonyTradeAnswer(/** @type {string} */ id, /** @type {string} */ secret, /** @type {unknown} */ tradeId, /** @type {unknown} */ accept) {
    return rpc('colony_trade_answer', { p_player_id: id, p_secret: secret, p_trade_id: tradeId, p_accept: accept });
  }
  async function colonyTradeCancel(/** @type {string} */ id, /** @type {string} */ secret, /** @type {unknown} */ tradeId) {
    return rpc('colony_trade_cancel', { p_player_id: id, p_secret: secret, p_trade_id: tradeId });
  }

  // "Delete my online data" (docs/supabase-v9-delete.sql). Unlike the calls
  // above these never throw: the answer is one word, so the caller can never
  // mistake a failure for a delete. 'ok' | 'none' (nothing there: done too) |
  // 'denied' | 'busy' are the server's; 'unavailable' means the functions
  // aren't on the server yet (the owner hasn't run the file), 'offline' that
  // the call didn't get an answer, and 'bad' an answer that isn't one of these.
  async function deleteCall(/** @type {string} */ name, /** @type {Record<string, unknown>} */ args) {
    try {
      const r = /** @type {string} */ (await rpc(name, args));
      return DELETE_ANSWERS.has(r) ? r : 'bad';
    } catch (err) {
      if (isMissingRpc(err)) return 'unavailable';
      note('cloud', err);
      return 'offline';
    }
  }
  async function deleteSave(/** @type {string} */ code, /** @type {string} */ secret) {
    return deleteCall('delete_save', { p_code: code, p_secret: secret });
  }
  async function deletePlayer(/** @type {string} */ id, /** @type {string} */ secret) {
    return deleteCall('delete_player', { p_player_id: id, p_secret: secret });
  }

  // "Change my cat code" (v11 step 2): moves the cat to a new code and a new secret. Never throws:
  // 'ok' | 'denied' | 'busy' | 'bad' are the server's; 'unavailable' means the function is not on the
  // server yet (the owner has not run step 2), 'offline' that there was no answer.
  async function rotateCatCode(/** @type {string} */ code, /** @type {string} */ secret, /** @type {string} */ newCode, /** @type {string} */ newSecret) {
    try {
      const r = /** @type {string} */ (await rpc('rotate_cat_code', { p_code: code, p_secret: secret, p_new_code: newCode, p_new_secret: newSecret }));
      return ROTATE_ANSWERS.has(r) ? r : 'bad';
    } catch (err) {
      if (isMissingRpc(err)) return 'unavailable';
      note('cloud', err);
      return 'offline';
    }
  }

  // Hop codes (v11 step 3, docs/supabase-v11-cat-login.sql): add a device. Each answers one object
  // { status } ('ok' | 'wait' | 'denied' | 'busy' | 'none' | 'bad'), plus 'unavailable' when the server
  // does not have the function yet (asked once) and 'offline' when there was no answer. Never throws.
  async function hopCall(/** @type {string} */ name, /** @type {Record<string, unknown>} */ args) {
    try {
      const r = await v11(name, args);
      return r.status === 'missing' ? { status: 'unavailable' } : r;
    } catch (err) {
      note('cloud', err);
      return { status: 'offline' };
    }
  }
  const hopOpen = (/** @type {string} */ code, /** @type {string} */ secret) => hopCall('hop_open', { p_code: code, p_secret: secret });
  const hopJoin = (/** @type {string} */ hop) => hopCall('hop_join', { p_hop: hop });
  const hopPoll = (/** @type {string} */ ticket) => hopCall('hop_poll', { p_ticket: ticket });
  // The first device's answer; the server's one word ('ok' | 'none' | 'denied' | 'busy' | 'bad').
  async function hopAnswer(/** @type {string} */ code, /** @type {string} */ secret, /** @type {unknown} */ accept) {
    try {
      const r = /** @type {string} */ (await rpc('hop_answer', { p_code: code, p_secret: secret, p_accept: !!accept }));
      return ROTATE_ANSWERS.has(r) || r === 'none' ? r : 'bad';
    } catch (err) {
      if (isMissingRpc(err)) return 'unavailable';
      note('cloud', err);
      return 'offline';
    }
  }

  return {
    saveToCloud, loadFromCloud, peekSave, syncSave, rotateCatCode, hopOpen, hopJoin, hopPoll, hopAnswer, pushProfile, recordGreet, fetchProfiles, findByFriendCode, fetchFriendships,
    addFriendByCode,
    colonyInviteOpen, colonyInviteJoin, colonyInviteAnswer, colonySync, colonyFeed, colonyDress,
    colonyTradeOffer, colonyTradeAnswer, colonyTradeCancel,
    deleteSave, deletePlayer,
    coopRoomOpen, coopRoomJoin, coopRoomKick, coopRoomLeave,
  };
}

async function realRpc(/** @type {Awaited<ReturnType<typeof getSupabaseClient>>} */ client, /** @type {string} */ name, /** @type {Record<string, unknown>} */ args) {
  const { data, error } = await client.rpc(name, args);
  if (error) throw error;
  return data;
}

/**
 * createLiveCloud(url, key, {getSecret}?) — real createCloud() wired to the
 * shared Supabase client (getSupabaseClient in net.js), so the RPC client and
 * the realtime co-walk transport reuse one connection instead of each
 * creating their own.
 */
export function createLiveCloud(/** @type {string} */ url, /** @type {string} */ key, { getSecret } = /** @type {any} */ ({})) {
  // The private family build never goes online: no client is made, every call answers as an empty server.
  if (IS_FAMILY) return createCloud({ rpc: async () => null, getSecret });
  return createCloud({
    rpc: async (/** @type {string} */ name, /** @type {Record<string, unknown>} */ args) => realRpc(await getSupabaseClient(url, key), name, args),
    getSecret,
  });
}
