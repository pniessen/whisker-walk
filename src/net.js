// Net transport for Whisker Walk co-walks.
//
// createNet(transport) holds ALL shared logic: message validation, roster
// sorting, host election (smallest playerId), echo suppression, and
// malformed/oversized-message dropping. Transports are intentionally dumb —
// they only need to implement `{ join(code, profile, handlers), updateProfile(profile),
// send(kind, payload), leave() }` (updateProfile is optional). This keeps createSupabaseTransport thin enough that
// it doesn't need its own unit tests (it's exercised against a live project
// in Task 6); all the logic that *can* be unit tested lives in createNet and
// is tested here against createFakeHub.

import { isValidChatMsg } from './chat.js';
import { PERSONALITIES } from './cat/brain.js';
import { CODE_ALPHABET } from './codealphabet.js';
import { note } from './diagnostics.js';
import { IS_FAMILY } from './familyflag.js';

/** @typedef {import('./types/net.js').PresenceProfile} PresenceProfile */
/** @typedef {import('./types/net.js').Transport} Transport */
/** @typedef {import('./types/net.js').Net} Net */
/** @typedef {import('./types/net.js').NetOptions} NetOptions */
/** @typedef {import('./types/net.js').TokenBucket} TokenBucket */
/** @typedef {import('./types/net.js').RateLimit} RateLimit */
/** @typedef {import('./types/net.js').RateLimits} RateLimits */
/** @typedef {import('./types/net.js').FakeHub} FakeHub */

const ROOM_CODE_ALPHABET = CODE_ALPHABET; // no I/O/0/1
const MAX_MESSAGE_BYTES = 2048;

// A co-walk is for up to 4 cats (the v5 multiplayer spec). Presence beyond
// that is ignored, so a flood of fake joiners cannot build unlimited cat
// meshes or name tags on a child's screen.
export const MAX_ROOM_CATS = 4;

// Per-sender token buckets for incoming room messages: { burst, perSec }.
// Sized well above what the game itself sends, so ordinary play never loses a
// message to them (a dropped world event could leave two co-walkers' worlds
// different); only a flood is cut. Legitimate rates, from the senders:
//   state  8 Hz exactly (main.js's netSendAccum), so 16/s is double that;
//          the burst covers ~3 s of states queued behind a stalled socket.
//   meow   one per V press or Meow tap (no key repeat); a child mashing
//          manages ~6/s for a moment, a stranger's script 100s.
//   event  every other event is one per deliberate action (E, a pounce, a
//          pick-up, a dig) or a fixed pair (border-cross resend); a few a
//          second at the very most.
//   chat   the sender's own 1.5 s cooldown (walk.js sendGate): under 1/s.
/** @type {RateLimits} */
export const RATE_LIMITS = {
  state: { burst: 24, perSec: 16 },
  meow: { burst: 12, perSec: 6 },
  event: { burst: 40, perSec: 20 },
  chat: { burst: 6, perSec: 2 },
};

// Minimal, lowercase-substring-matched blocklist. Intentionally short —
// this is a basic profanity gate, not a moderation system.
const NAME_BLOCKLIST = [
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'nigger',
  'faggot',
  'cunt',
  'whore',
  'slut',
  'nazi',
];

// A typed room's code: 6 characters, each one of CODE_ALPHABET's 31 (no look-alikes). The code is only
// a way to ASK for the room (the server hands the private channel's name to a caller who knows it).
export const ROOM_CODE_LENGTH = 6;
const ROOM_CODE_RE = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`);
export const isTypedRoomCode = (/** @type {unknown} */ code) => typeof code === 'string' && ROOM_CODE_RE.test(code);

// n random bytes from the browser's crypto. There is no fallback to Math.random: a code that can be
// predicted is the bug this replaced, so a device without crypto cannot host (generateRoomCode throws).
function cryptoBytes(/** @type {number} */ n) {
  return crypto.getRandomValues(new Uint8Array(n));
}

// A fresh code from crypto.getRandomValues. A byte at or above 248 (the largest multiple of 31 that fits
// in a byte) is thrown away, so every character is equally likely. `randomBytes(n)` is injectable for tests.
export function generateRoomCode(randomBytes = cryptoBytes) {
  const limit = 256 - (256 % ROOM_CODE_ALPHABET.length);
  let code = '';
  while (code.length < ROOM_CODE_LENGTH) {
    for (const b of randomBytes(ROOM_CODE_LENGTH * 2)) {
      if (b < limit && code.length < ROOM_CODE_LENGTH) code += ROOM_CODE_ALPHABET[b % ROOM_CODE_ALPHABET.length];
    }
  }
  return code;
}

// What a child typed, made into a code: capitals, and any spaces, dashes or other marks dropped
// ("abc def" and "abc-def" are ABCDEF). Not checked here: isTypedRoomCode says whether it is a code.
export function normalizeRoomCode(/** @type {unknown} */ text) {
  return typeof text === 'string' ? text.toUpperCase().replace(/[^A-Z0-9]/g, '') : '';
}

export function validPetName(/** @type {unknown} */ name) {
  if (typeof name !== 'string') return false;
  if (!/^[A-Za-z][A-Za-z -]{1,15}$/.test(name)) return false;
  const lower = name.toLowerCase();
  return !NAME_BLOCKLIST.some((bad) => lower.includes(bad));
}

// More words a NEW name may not contain, and that a remote name is not shown
// with. Kept out of validPetName on purpose: a cat already named with one of
// them keeps working online (Host, Join, nearby, pairing all check
// validPetName), so no child is locked out by this list; only her friends see
// "Mystery Cat". Substring-matched like NAME_BLOCKLIST, so every word here was
// checked against ordinary names: left out are words hiding inside real ones
// (Thorny, Booboo, Swanky, Grape, Torpedo, Essex, Peacock, Dickens).
// test/namesafety.test.js runs every built-in name through it.
const NEW_NAME_BLOCKLIST = [
  'piss',
  'penis',
  'vagina',
  'porn',
  'dildo',
  'jizz',
  'bollock',
  'twat',
  'retard',
  'hitler',
  'kkk',
  // a way to reach someone, spelled out in letters (a URL or a handle cannot
  // get past validPetName's letters-only rule, but these words can)
  'http',
  'www',
  'snapchat',
  'discord',
  'instagram',
  'whatsapp',
  'tiktok',
];

// A name a child may pick for her own cat now: validPetName and none of the
// words above.
export function goodNewPetName(/** @type {unknown} */ name) {
  if (!validPetName(name)) return false;
  const lower = (/** @type {string} */ (name)).toLowerCase();
  return !NEW_NAME_BLOCKLIST.some((bad) => lower.includes(bad));
}

// The name shown for a cat whose name came from somewhere else.
export const REMOTE_NAME_FALLBACK = 'Mystery Cat';

// The one thing to call before a name that arrived from another device (room
// presence, a profiles row, a friend code, an event) reaches the screen: a
// toast, a chip, a name tag, an aria-label. The server does not check these,
// so anything that is not a good pet name (markup, a URL, a phone number,
// emoji, an RTL override, 500 characters, a rude word) is shown as the
// fallback. Letters, spaces and hyphens only, so it is also safe as text.
export function safeRemoteName(/** @type {unknown} */ raw, fallback = REMOTE_NAME_FALLBACK) {
  return goodNewPetName(raw) ? /** @type {string} */ (raw) : fallback;
}

// A remote breed is shown only when it is one of the game's own breed keys.
export function safeRemoteBreed(/** @type {unknown} */ raw, fallback = 'cat') {
  return typeof raw === 'string' && Object.hasOwn(PERSONALITIES, raw) ? raw : fallback;
}

// createTokenBucket({ burst, perSec }, now) -> { take(key) → boolean }
// One bucket per key (a sender's id): it starts full and refills at perSec.
// take() spends a token, false when empty. forget(key) drops a key's bucket.
/**
 * @param {RateLimit} limit
 * @param {() => number} [now]
 * @returns {TokenBucket}
 */
export function createTokenBucket({ burst, perSec }, now = defaultClock) {
  const buckets = new Map(); // key -> { tokens, at }
  return {
    take(key) {
      const t = now();
      let b = buckets.get(key);
      if (!b) {
        b = { tokens: burst, at: t };
        buckets.set(key, b);
      } else {
        b.tokens = Math.min(burst, b.tokens + Math.max(0, t - b.at) * perSec);
        b.at = t;
      }
      if (b.tokens < 1) return false;
      b.tokens -= 1;
      return true;
    },
    forget(key) {
      buckets.delete(key);
    },
  };
}

function defaultClock() {
  return (globalThis.performance?.now?.() ?? Date.now()) / 1000;
}

// capRoster(list, selfId) -> the roster every client agrees on.
// Sorted by playerId and cut to the MAX_ROOM_CATS smallest ids, so any two
// devices that see the same presence keep the same cats, in whatever order
// presence arrived (the smallest id is also the host). Entries without a
// string id and repeat ids are dropped. If I am not among them I am still
// listed for myself (my own cat is never hidden from me), but nobody else's
// device counts me.
/**
 * @param {PresenceProfile[]} list
 * @param {string | null} [selfId]
 * @returns {PresenceProfile[]}
 */
export function capRoster(list, selfId) {
  const seen = new Set();
  const clean = [];
  for (const p of Array.isArray(list) ? list : []) {
    if (!p || typeof p !== 'object' || typeof p.playerId !== 'string' || p.playerId === '') continue;
    if (seen.has(p.playerId)) continue;
    seen.add(p.playerId);
    clean.push(p);
  }
  const sorted = sortRoster(clean);
  const kept = sorted.slice(0, MAX_ROOM_CATS);
  if (selfId != null && !kept.some((p) => p.playerId === selfId)) {
    const me = sorted.find((p) => p.playerId === selfId);
    if (me) kept.push(me);
  }
  return kept;
}

function messageSizeOk(/** @type {unknown} */ msg) {
  try {
    return JSON.stringify(msg).length <= MAX_MESSAGE_BYTES;
  } catch (err) {
    note('room', err);
    return false;
  }
}

/** @param {Partial<import('./types/net.js').StateMsg> | null | undefined} msg @returns {msg is import('./types/net.js').StateMsg} */
function isValidStateMsg(msg) {
  return (
    !!msg &&
    typeof msg === 'object' &&
    msg.v === 1 &&
    typeof msg.id === 'string' &&
    Array.isArray(msg.pos) &&
    msg.pos.length === 2 &&
    Number.isFinite(msg.pos[0]) &&
    Number.isFinite(msg.pos[1]) &&
    Number.isFinite(msg.yaw) &&
    typeof msg.pose === 'string' &&
    Number.isFinite(msg.speed) &&
    // area: which place the sender is in. Optional; when present it must be a
    // short string (h and seat are read leniently by remotecats.js instead).
    (msg.area === undefined || (typeof msg.area === 'string' && msg.area.length <= 32)) &&
    messageSizeOk(msg)
  );
}

/** @param {Partial<import('./types/net.js').EventMsg> | null | undefined} msg @returns {msg is import('./types/net.js').EventMsg} */
function isValidEventMsg(msg) {
  return (
    !!msg &&
    typeof msg === 'object' &&
    msg.v === 1 &&
    typeof msg.id === 'string' &&
    typeof msg.type === 'string' &&
    messageSizeOk(msg)
  );
}

function sortRoster(/** @type {import('./types/net.js').PresenceProfile[]} */ list) {
  return [...list].sort((a, b) => (a.playerId < b.playerId ? -1 : a.playerId > b.playerId ? 1 : 0));
}

/**
 * createNet(transport) -> net
 *
 * transport is a `{ join(code, profile, handlers), updateProfile?(profile), send(kind, payload), leave() }`
 * implementation — either createSupabaseTransport(url, key) or a
 * createFakeHub().transport() endpoint.
 *
 * `handlers` passed into transport.join() is `{ onRoster(list), onBroadcast(kind, payload) }`.
 * Transports are expected to include the local player in the roster they
 * report and are free to loop broadcasts back to their own sender — createNet
 * de-dupes/filters everything itself so a transport doesn't need to be smart.
 */
//
// Who sent a message. A Supabase broadcast carries no sender identity: the
// `id` inside it is whatever the sender wrote, and presence keys are chosen by
// the client too (presence: { key: profile.playerId }). So the true sender is
// NOT knowable here; anyone holding the public key and the room code can
// claim any id. What can be checked, and is: a message is believed only if
// its id is in the capped roster (a cat this device is showing), and each id
// gets its own rate limit. Both are computed from shared presence, so every
// device drops the same messages.
/**
 * @param {Transport} transport
 * @param {NetOptions} [opts]
 * @returns {Net}
 */
export function createNet(transport, { now = defaultClock } = /** @type {NetOptions} */ ({})) {
  let /** @type {string | null} */ selfId = null;
  let /** @type {import('./types/net.js').PresenceProfile[]} */ roster = [];
  let members = new Set(); // ids in the capped roster
  const /** @type {((msg: import('./types/net.js').StateMsg) => void)[]} */ stateHandlers = [];
  const /** @type {((msg: import('./types/net.js').EventMsg) => void)[]} */ eventHandlers = [];
  const /** @type {((msg: import('./types/net.js').ChatMsg) => void)[]} */ chatHandlers = [];
  const /** @type {((roster: import('./types/net.js').PresenceProfile[]) => void)[]} */ rosterHandlers = [];
  const /** @type {(() => void)[]} */ sameCatHandlers = [];
  const /** @type {(() => void)[]} */ removedHandlers = [];
  let sameCatTold = false; // told once per stretch of "my cat is here twice"
  const limits = {
    state: createTokenBucket(RATE_LIMITS.state, now),
    meow: createTokenBucket(RATE_LIMITS.meow, now),
    event: createTokenBucket(RATE_LIMITS.event, now),
    chat: createTokenBucket(RATE_LIMITS.chat, now),
  };

  // The same cat on two devices (cat login M4): presence keys carry a device tag, so both show up.
  // The roster below keeps one (capRoster); the device is told once, so it can say so.
  function noteSameCat(/** @type {import('./types/net.js').PresenceProfile[]} */ list) {
    const twice = selfId != null && Array.isArray(list) && list.filter((p) => p && p.playerId === selfId).length > 1;
    if (twice && !sameCatTold) for (const fn of [...sameCatHandlers]) fn();
    sameCatTold = twice;
  }

  function setRoster(/** @type {import('./types/net.js').PresenceProfile[]} */ list) {
    noteSameCat(list);
    roster = capRoster(list, selfId);
    const next = new Set(roster.map((p) => p.playerId));
    for (const id of members) {
      if (!next.has(id)) for (const b of Object.values(limits)) b.forget(id);
    }
    members = next;
    for (const fn of [...rosterHandlers]) fn(roster);
  }

  // A message from someone this device is not showing, or past its sender's
  // rate, is dropped silently.
  function admit(/** @type {keyof typeof limits} */ bucket, /** @type {string} */ id) {
    return members.has(id) && limits[bucket].take(id);
  }

  function handleBroadcast(/** @type {string} */ kind, /** @type {import('./types/net.js').BroadcastPayload} */ payload) {
    if (kind === 'state') {
      if (!isValidStateMsg(payload)) return;
      if (payload.id === selfId) return; // echo suppression
      if (!admit('state', payload.id)) return;
      for (const fn of [...stateHandlers]) fn(payload);
    } else if (kind === 'event') {
      if (!isValidEventMsg(payload)) return;
      if (payload.id === selfId) return; // echo suppression
      if (!admit(payload.type === 'meow' ? 'meow' : 'event', payload.id)) return;
      for (const fn of [...eventHandlers]) fn(payload);
    } else if (kind === 'chat') {
      if (!isValidChatMsg(payload)) return;
      if (payload.id === selfId) return; // echo suppression
      if (!admit('chat', payload.id)) return;
      for (const fn of [...chatHandlers]) fn(/** @type {import('./types/net.js').ChatMsg} */ (payload));
    }
  }

  async function join(/** @type {string} */ roomCode, /** @type {import('./types/net.js').PresenceProfile} */ profile) {
    selfId = profile.playerId;
    const result = await transport.join(roomCode, profile, {
      onRoster: setRoster,
      onBroadcast: handleBroadcast,
      onRemoved: () => { for (const fn of [...removedHandlers]) fn(); },
    });
    if (result && Array.isArray(result.roster)) setRoster(result.roster);
    return { ok: true, roster };
  }

  async function leave() {
    await transport.leave();
    selfId = null;
    sameCatTold = false;
    setRoster([]);
  }

  // Re-publish this player's profile to the room (a cat or outfit changed).
  async function updateProfile(/** @type {import('./types/net.js').PresenceProfile} */ profile) {
    if (selfId == null) return;
    await transport.updateProfile?.(profile);
  }

  // The host sends a cat away (transport.kick: the server bans it and everyone else moves to a new
  // private channel). True when it went through. A transport with no rooms to guard does nothing.
  async function kick(/** @type {unknown} */ targetId) {
    if (selfId == null || typeof targetId !== 'string' || !transport.kick) return false;
    return transport.kick(targetId);
  }

  function sendState(/** @type {import('./types/net.js').StateMsg} */ state) {
    if (!isValidStateMsg(state)) return;
    transport.send('state', state);
  }

  function sendEvent(/** @type {import('./types/net.js').EventMsg} */ event) {
    if (!isValidEventMsg(event)) return;
    transport.send('event', event);
  }

  function sendChat(/** @type {import('./types/net.js').ChatMsg} */ msg) {
    if (!isValidChatMsg(msg)) return;
    transport.send('chat', msg);
  }

  // Adds fn and returns a remover for that one handler (by identity); calling
  // it again does nothing.
/** @template F @param {F[]} list @param {F} fn */
  function addHandler(list, fn) {
    list.push(fn);
    return () => {
      const i = list.indexOf(fn);
      if (i >= 0) list.splice(i, 1);
    };
  }

  function onState(/** @type {(msg: import('./types/net.js').StateMsg) => void} */ fn) {
    return addHandler(stateHandlers, fn);
  }

  function onEvent(/** @type {(msg: import('./types/net.js').EventMsg) => void} */ fn) {
    return addHandler(eventHandlers, fn);
  }

  function onChat(/** @type {(msg: import('./types/net.js').ChatMsg) => void} */ fn) {
    return addHandler(chatHandlers, fn);
  }

  // Replay-to-late-subscriber: a caller that wires up onRoster() after the
  // roster has already settled (e.g. main.js's walk-scoped subscription,
  // registered after the lobby's host()/join() already resolved) would
  // otherwise never see the current membership — Supabase presence 'sync'
  // only fires on a *change*, so there may be no future notification coming
  // at all. Firing immediately with the current roster (when non-empty)
  // makes onRoster safe to call at any time, not just before the roster
  // first populates.
  // Like onRoster, safe to call late: a handler added while the cat is already here twice hears it at once
  // (the join itself may have seen the other device before the caller got to register).
  function onSameCat(/** @type {() => void} */ fn) {
    const off = addHandler(sameCatHandlers, fn);
    if (sameCatTold) fn();
    return off;
  }

  // This device was sent away by the host (told once; the room is gone from under it).
  function onRemoved(/** @type {() => void} */ fn) {
    return addHandler(removedHandlers, fn);
  }

  function onRoster(/** @type {(roster: import('./types/net.js').PresenceProfile[]) => void} */ fn) {
    const off = addHandler(rosterHandlers, fn);
    if (roster.length > 0) fn(roster);
    return off;
  }

  function isHost() {
    return roster.length > 0 && selfId != null && roster[0].playerId === selfId;
  }

  return { join, leave, updateProfile, kick, sendState, sendEvent, sendChat, onState, onEvent, onChat, onRoster, onSameCat, onRemoved, isHost };
}

/**
 * createFakeHub() — in-memory rooms shared by transport endpoints, for tests
 * and local dev without a network. hub.transport() mints a new endpoint
 * implementing the transport interface createNet expects.
 *
 * The fake hub deliberately does NOT suppress echoes or validate messages —
 * that's createNet's job, and testing through the fake hub is what proves
 * createNet does it without relying on transport cooperation.
 */
/** @returns {FakeHub} */
export function createFakeHub() {
  const /** @type {Map<string, import('./types/nia15c.js').HubRoom>} */ rooms = new Map(); // code -> Map(playerId -> { profile, handlers })

  function rosterFor(/** @type {import('./types/nia15c.js').HubRoom} */ room) {
    return Array.from(room.values()).map((entry) => entry.profile);
  }

  function broadcastRoster(/** @type {import('./types/nia15c.js').HubRoom} */ room) {
    const roster = rosterFor(room);
    for (const entry of room.values()) entry.handlers.onRoster(roster);
  }

  let endpoints = 0;
  function transport() {
    /** @type {string | null} */ let code = null;
    /** @type {string | null} */ let playerId = null; // the room's key for this endpoint: the cat id and the endpoint (two devices, one cat)
    let joined = false;
    const device = ++endpoints;

    return {
      async join(/** @type {string} */ roomCode, /** @type {import('./types/net.js').PresenceProfile} */ profile, /** @type {import('./types/net.js').TransportHandlers} */ handlers) {
        code = roomCode;
        playerId = presenceKey(profile.playerId, String(device));
        if (!rooms.has(code)) rooms.set(code, new Map());
        const room = /** @type {import('./types/nia15c.js').HubRoom} */ (rooms.get(code));
        room.set(playerId, { profile, handlers });
        joined = true;
        broadcastRoster(room);
        return { ok: true, roster: rosterFor(room) };
      },

      async updateProfile(/** @type {import('./types/net.js').PresenceProfile} */ profile) {
        if (!joined) return;
        const room = rooms.get(/** @type {string} */ (code));
        const entry = room?.get(/** @type {string} */ (playerId));
        if (!entry) return;
        entry.profile = profile;
        broadcastRoster(/** @type {import('./types/nia15c.js').HubRoom} */ (room));
      },

      send(/** @type {string} */ kind, /** @type {unknown} */ payload) {
        if (!joined) return;
        const room = rooms.get(/** @type {string} */ (code));
        if (!room) return;
        for (const entry of room.values()) entry.handlers.onBroadcast(kind, payload);
      },

      // The host sends a cat away: its endpoint(s) drop out of the room and are told. (The real transport
      // asks the server, which bans the cat; the fake has no server.)
      async kick(/** @type {string} */ targetId) {
        if (!joined) return false;
        const room = rooms.get(/** @type {string} */ (code));
        if (!room) return false;
        let any = false;
        for (const [key, entry] of [...room]) {
          if (entry.profile.playerId !== targetId || key === playerId) continue;
          room.delete(key);
          any = true;
          entry.handlers.onRemoved?.();
        }
        if (any) broadcastRoster(room);
        return any;
      },

      async leave() {
        if (!joined) return;
        const room = rooms.get(/** @type {string} */ (code));
        if (room) {
          room.delete(/** @type {string} */ (playerId));
          broadcastRoster(room);
        }
        joined = false;
      },
    };
  }

  return { transport };
}

// The presence key: the cat id and a short tag for the device, so one cat on two devices has two
// keys (cat login M4). The id the roster and the messages use stays the cat id (it is in the profile).
export const presenceKey = (/** @type {string} */ playerId, /** @type {string} */ tag) => `${playerId}:${tag}`;
function deviceTag() {
  const a = CODE_ALPHABET;
  let bytes;
  try { bytes = crypto.getRandomValues(new Uint8Array(4)); } catch { bytes = Array.from({ length: 4 }, () => Math.floor(Math.random() * 256)); }
  return Array.from(bytes, (b) => a[b % a.length]).join('');
}

function flattenPresenceState(/** @type {Record<string, (import('./types/net.js').PresenceProfile & { presence_ref?: unknown })[]>} */ state) {
  const roster = [];
  for (const key in state) {
    const presences = state[key];
    if (presences && presences.length > 0) {
      // eslint-disable-next-line no-unused-vars
      const { presence_ref, ...profile } = presences[0];
      roster.push(profile);
    }
  }
  return roster;
}

// getSupabaseClient(url, key) — the single shared Supabase client factory.
// @supabase/supabase-js is dynamically imported here (and only here) so
// solo (no-multiplayer) bundles never pay for it. The client is memoized per
// url+key pair so the realtime transport and the cloud RPC client (src/cloud.js)
// share one underlying connection instead of each creating their own.
const clientCache = new Map();

export async function getSupabaseClient(/** @type {string} */ url, /** @type {string} */ /** @type {string} */ key) {
  if (IS_FAMILY) return null; // the private family build never creates a client
  const cacheKey = url + '|' + key;
  if (!clientCache.has(cacheKey)) {
    const { createClient } = await import('@supabase/supabase-js');
    clientCache.set(cacheKey, createClient(url, key));
  }
  return clientCache.get(cacheKey);
}

/**
 * createSupabaseTransport(url, key, roomApi) — real transport backed by a Supabase
 * Realtime channel: presence for the roster, broadcast for state/event
 * messages. Uses the shared getSupabaseClient() so solo (no-multiplayer)
 * bundles never pay for @supabase/supabase-js until it's actually needed.
 *
 * A typed room (isTypedRoomCode) is a PRIVATE channel: its name is a long random topic the server
 * hands out through roomApi.join(code) (src/cloud.js coop_room_join) to a caller who knows the code,
 * and Realtime authorization lets the public key into it only while that topic is live. Any other
 * code (a pair room, 'P' + 16 hex the server never publishes) is the public channel 'room:' + code.
 * When the host sends a cat away the topic changes: the host says so on the old channel ('ctl'),
 * and every member asks the server again (a recheck): a cat that was banned is told it was removed,
 * the rest move to the new topic.
 *
 * This path is intentionally thin — no validation, no host logic, no roster
 * sorting — all of that lives in createNet. It is exercised against a live
 * Supabase project, not by unit tests here.
 */
/**
 * @param {string} url
 * @param {string} key
 * @param {import('./types/net.js').RoomApi | null} [roomApi]
 * @returns {Transport}
 */
export function createSupabaseTransport(url, key, roomApi = null) {
  /** @type {Awaited<ReturnType<typeof getSupabaseClient>> | null} */ let client = null;
  /** @type {ReturnType<NonNullable<typeof client>['channel']> | null} */ let channel = null;
  /** @type {PresenceProfile | null} */ let current = null; // the profile to (re)track: join's, then any updateProfile
  /** @type {string | null} */ let roomCode = null;
  /** @type {string | null} */ let topic = null; // the private channel's name, or null on a public one
  /** @type {import('./types/net.js').TransportHandlers | null} */ let handlers = null;
  const retired = new WeakSet(); // channels this transport has moved off: they say nothing more
  let lastRecheck = 0;
  let rechecking = false;
  const tag = deviceTag(); // this device's short tag, kept for this transport's life (a reconnect keeps its key)

  // Open and subscribe one channel; resolves with its roster once SUBSCRIBED, and makes it the live one.
  /** @param {string} name @param {boolean} isPrivate @param {import('./types/net.js').PresenceProfile} profile @param {import('./types/net.js').TransportHandlers} h */
  function openChannel(name, isPrivate, profile, h) {
    const ch = client.channel(name, {
      config: {
        ...(isPrivate ? { private: true } : {}),
        broadcast: { self: false },
        presence: { key: presenceKey(profile.playerId, tag) },
      },
    });
    const live = () => !retired.has(ch);
    // This subscription list MUST include every broadcast kind createNet's
    // handleBroadcast() handles (state/event/chat) — a kind missing here is
    // silently never delivered to peers, even though createNet is fully
    // wired to route it. Add a new `ch.on('broadcast', ...)` line
    // whenever a new kind is added to handleBroadcast.
    ch.on('broadcast', { event: 'state' }, (/** @type {{ payload?: unknown }} */ { payload }) => { if (live()) h.onBroadcast('state', payload); });
    ch.on('broadcast', { event: 'event' }, (/** @type {{ payload?: unknown }} */ { payload }) => { if (live()) h.onBroadcast('event', payload); });
    ch.on('broadcast', { event: 'chat' }, (/** @type {{ payload?: unknown }} */ { payload }) => { if (live()) h.onBroadcast('chat', payload); });
    // 'ctl' is this transport's own: "the host changed who is in the room, ask the server again".
    ch.on('broadcast', { event: 'ctl' }, () => { if (live() && isPrivate) recheck(); });
    ch.on('presence', { event: 'sync' }, () => { if (live()) h.onRoster(flattenPresenceState(ch.presenceState())); });

    return new Promise((resolve, reject) => {
      // This status callback persists for the channel's whole lifetime,
      // not just for the initial subscribe attempt — a normal leave()
      // (untrack + removeChannel) itself drives the channel through
      // 'CLOSED', and a transient CHANNEL_ERROR can also land mid-walk
      // long after we've already resolved. `settled` distinguishes "this
      // status change is the outcome of the join() call we're inside of"
      // from "this is a later lifecycle event on an already-joined
      // channel" — only the former should reject the join promise or
      // tear down the channel; leave() owns teardown from that point on.
      let settled = false;
      ch.subscribe(async (/** @type {string} */ status) => {
        if (status === 'SUBSCRIBED') {
          settled = true;
          channel = ch;
          await ch.track(current ?? profile); // the latest profile, so a reconnect keeps a retrack
          resolve({ ok: true, roster: flattenPresenceState(ch.presenceState()) });
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          if (!settled) {
            // the join itself failed — don't leak a subscribed-but-
            // unusable channel, since the caller has no `net` to call
            // leave() on (join() rejected before returning one).
            settled = true;
            retired.add(ch);
            client.removeChannel(ch);
            reject(new Error('supabase channel ' + status));
          }
          // else: a post-join status change (e.g. our own leave()
          // closing the channel, or a transient error) — not our call to
          // tear down or null the channel here.
        }
      });
    });
  }

  // Move to the room's new topic: the new channel first, so a failure keeps the old one.
  async function switchTo(/** @type {string} */ newTopic) {
    const old = channel;
    await openChannel(newTopic, true, /** @type {PresenceProfile} */ (current), /** @type {import('./types/net.js').TransportHandlers} */ (handlers));
    topic = newTopic;
    if (old) {
      retired.add(old);
      try { await old.untrack(); } catch { /* it is closing anyway */ }
      try { await client.removeChannel(old); } catch { /* same */ }
    }
  }

  // Ask the server who the room's members are now. At most once in 3 s, so a flood of 'ctl' from a
  // member costs one question, not one per message.
  async function recheck() {
    if (!roomApi || topic === null || rechecking || Date.now() - lastRecheck < 3000) return;
    lastRecheck = Date.now();
    rechecking = true;
    try {
      const r = await roomApi.join(/** @type {string} */ (roomCode));
      if (r.status === 'removed') handlers?.onRemoved?.();
      else if (r.ok && r.topic && r.topic !== topic) await switchTo(r.topic);
    } catch (err) {
      note('room', err);
    } finally {
      rechecking = false;
    }
  }

  return {
    async join(code, profile, h) {
      current = profile;
      handlers = h;
      roomCode = code;
      client = await getSupabaseClient(url, key);
      if (isTypedRoomCode(code)) {
        if (!roomApi) throw new Error('no private room service');
        const r = await roomApi.join(code);
        if (!r.ok || !r.topic) throw new Error('room ' + r.status);
        topic = r.topic;
        return openChannel(topic, true, profile, h);
      }
      topic = null;
      return openChannel('room:' + code, false, profile, h);
    },

    // The host registers a room's code with the server before joining it (typed rooms only).
    async open(code) {
      if (!roomApi || !isTypedRoomCode(code)) return { ok: false, status: 'bad-code' };
      return roomApi.open(code);
    },

    async updateProfile(profile) {
      current = profile;
      if (channel) await channel.track(current);
    },

    send(kind, payload) {
      if (!channel) return;
      channel.send({ type: 'broadcast', event: kind, payload });
    },

    // The host sends a cat away (private rooms only): the server bans it and gives the new topic, the
    // old channel is told to recheck, and the host moves over.
    async kick(targetId) {
      if (!roomApi || topic === null || !channel) return false;
      const r = await roomApi.kick(/** @type {string} */ (roomCode), targetId);
      if (!r.ok || !r.topic) return false;
      try { await channel.send({ type: 'broadcast', event: 'ctl', payload: { type: 'recheck' } }); } catch { /* they may miss it; the next walk-in asks anyway */ }
      await switchTo(r.topic);
      return true;
    },

    async leave() {
      if (topic !== null && roomApi && roomCode) Promise.resolve(roomApi.leave(roomCode)).catch(() => {});
      if (channel) {
        const ch = channel;
        retired.add(ch);
        channel = null;
        await ch.untrack();
        await client.removeChannel(ch);
        client = null;
      }
    },
  };
}
