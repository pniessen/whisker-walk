// The shared colony's rules: which strays you have fed, how tame each is, and
// who gets to feed next. Pure — no THREE, no DOM, no network. It imports only
// the name list, the base greet ladder and the FNV hash, so the same functions
// run on both devices and in tests.
//
// The model, in one paragraph. A colony is a list of CATS (each fixed in one
// spot, found by whoever fed it first) and a list of FEEDS (one per player per
// cat per walk). Taming is ONE bar per cat: `TAME_FEEDS` fills it, and greets
// from before this walk give a head start on that same bar (see headStartFor).
// There is deliberately no second track for "already knew this cat".
//
// Why `tamedBy`/`tamedWalk` are STORED rather than derived from the feed count:
// taming must never regress (spec §9.2). Derived, a cat could un-tame when a
// sibling pairs up later (the shy rule below starts to apply) or when a merge
// momentarily lacks a feed. Stored, whichever client fills the bar writes the
// verdict once and nothing ever clears it.
//
// Why feedCat is PURE (returns a new colony, never mutates): the caller can
// keep the old colony to diff against, a refused feed is guaranteed to leave
// everything untouched, and the sync merge in later tasks can run it on copies.
//
// The second half of this file (sanitizeColony and below) is where the
// ADD-ONLY rule is enforced: the save key's hostile-input sanitizer, the merge
// with the server's snapshot, trades and the cosmetic rewards. progression.js
// is still the only thing that writes the save; it calls these.
import { isStrayName, isKittypetName } from './straynames.js';
import { isPlainObject } from './plainobject.js';
import { friendRungs } from './skills.js';
import { seedFromCode } from './rng.js';
import { words } from './wordset.js';
import { phrase } from './clanphrases.js';
// Pure data (no imports of its own), so colony.js stays free of THREE and DOM.
import { DEN_SPOTS, DEN_HOMES } from './den.js';
// DOM-free: net.js imports only chat.js. One definition of a valid pet name.
import { safeRemoteName } from './net.js';
import { CODE_ALPHABET } from './codealphabet.js';
/** @typedef {import('./types/save.js').Colony} Colony */
/** @typedef {import('./types/save.js').TradeStatus} TradeStatus */
/** @typedef {import('./types/save.js').ColonyCat} ColonyCat */
/** @typedef {import('./types/save.js').ColonyFeed} ColonyFeed */
/** @typedef {import('./types/save.js').ColonyTrade} ColonyTrade */
/** @typedef {import('./types/save.js').ColonyPartner} ColonyPartner */
/** @typedef {import('./types/save.js').ColonyOpts} ColonyOpts */
/** @typedef {import('./types/save.js').KnownItemsOpts} KnownItemsOpts */
/** @typedef {import('./types/save.js').TamingProgress} TamingProgress */
/** @typedef {import('./types/save.js').CanFeedResult} CanFeedResult */
/** @typedef {import('./types/save.js').ColonySnapshot} ColonySnapshot */
/** @typedef {import('./types/save.js').ColonyNews} ColonyNews */

export const TAME_FEEDS = 6;        // feeds that fill the bar from nothing
export const HEAD_START_MAX = 3;    // most a past friendship can pre-fill
// Cats in total, in progress plus tamed (= DEN_HOMES.length). 24, so that two
// siblings who each filled a 12-cat colony solo, before the owner ran the
// colony SQL, still fit when they pair (final review C1). Tamed cats are never
// trimmed by it: see sanitizeColony.
export const COLONY_MAX = 24;
// ...but a child alone holds at most SOLO_MAX: 12 each alone, 24 together, so
// two colonies filled solo before pairing always fit in one (re-review N1).
// It only stops NEW cats (canFeed's 'full'); nothing is ever trimmed for it,
// so a lone member left with more after the owner unpairs keeps every cat and
// can go on feeding them.
export const SOLO_MAX = 12;
// colonyCap(members) -> how many cats the colony may hold before a new one is
// refused: COLONY_MAX for a pair, SOLO_MAX for anyone alone.
export const colonyCap = (/** @type {number} */ members) => (members >= 2 ? COLONY_MAX : SOLO_MAX);
// Cap for a stored/synced feed list (used by the sanitizers): room for both
// siblings to fill every bar alone (24 cats x 2 x TAME_FEEDS = 288).
export const FEEDS_MAX = 320;
export const COLONY_AREAS = ['neighborhood', 'park', 'seaside', 'docks', 'woods', 'river', 'moor', 'pines', 'gorge'];
// The fixed territory ids (clan spec section 3). The colony feeds in the
// built ones; a save may hold a cat from any of them, so a load must not
// drop it.
export const TERRITORY_AREAS = Object.freeze(['woods', 'moor', 'river', 'pines', 'island', 'gorge']);
// True where a stray can be fed into the colony.
export const feedsHere = (/** @type {string} */ areaId) => COLONY_AREAS.includes(areaId);
// The shy rule needs a partner who still plays: it holds only while the other
// member has fed some colony cat within this many days (final review I1).
export const SHY_PARTNER_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

const PLAYER_ID = /^[A-Za-z0-9-]{8,64}$/;
const WALK_STAMP = /^walk-\d{1,16}$/;
const COLONY_ID = /^[A-Za-z0-9-]{1,64}$/;
const YMD = /^\d{4}-\d{2}-\d{2}$/;
const SPOT_MAX = 200;              // metres; a cat's fixed spot is clamped to ±SPOT_MAX
const TRADES_MAX = 20;             // newest trades kept, by id
const TRADES_APPLIED_MAX = 50;     // most recent applied trade ids kept
const WARDROBE_MAX = 40;           // partner wardrobe entries kept
const TRADE_STATUSES = new Set(['offered', 'accepted', 'declined', 'cancelled']);

export const isPlayerId = (/** @type {unknown} */ v) => typeof v === 'string' && PLAYER_ID.test(v);
// A usable colony id, the one rule sanitizeColony applies. Exported so
// progression.mergeColonySnapshot can refuse a snapshot without one.
export const isColonyId = (/** @type {unknown} */ v) => typeof v === 'string' && COLONY_ID.test(v);
const isWalkStamp = (/** @type {unknown} */ v) => typeof v === 'string' && WALK_STAMP.test(v);

/** @returns {Colony} */
export function emptyColony() {
  return {
    id: null,
    partner: null,
    cats: [],
    feeds: [],
    trades: [],
    tradesApplied: [],
    rewarded: [],
    seen: { feedKeys: [], tamed: [], trades: [], day: null },
  };
}

// Greets from BEFORE this walk -> starting offset on the taming bar. Uses the
// base (non-Charmer) friendRungs ladder 1/3/6, so a Charmer's quicker rungs
// don't change how fast a colony cat tames: 1 greet -> 1, 3 -> 2, 6+ -> 3.
// Anything that isn't a non-negative number reads as a stranger.
export function headStartFor(/** @type {unknown} */ priorGreets) {
  if (typeof priorGreets !== 'number' || !(priorGreets >= 0)) return 0;
  const r = friendRungs(false);
  const n = priorGreets >= r.best ? 3 : priorGreets >= r.friend ? 2 : priorGreets >= r.met ? 1 : 0;
  return Math.min(HEAD_START_MAX, n);
}

// About one name in four is shy. Derived from the name with rng.js's FNV (not
// game/util.js's hashName, which collides on anagrams — see straycats.js). Of
// the 48 shipped names this marks 12, inside the 8..16 the tests pin.
export function isShy(/** @type {unknown} */ name) {
  return typeof name === 'string' && seedFromCode(name) % 4 === 0;
}

const byName = (/** @type {{ name: string }} */ a, /** @type {{ name: string }} */ b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
const walkMs = (/** @type {unknown} */ stamp) => (typeof stamp === 'string' && WALK_STAMP.test(stamp) ? Number(stamp.slice(5)) : 0);
const round1 = (/** @type {number} */ v) => Math.round(v * 10) / 10;
// A fixed spot: rounded to 0.1 m, then clamped to ±SPOT_MAX. `|| 0` turns a
// -0 into 0 so a value survives a JSON round trip unchanged.
const spotOf = (/** @type {number} */ v) => Math.max(-SPOT_MAX, Math.min(SPOT_MAX, round1(v))) || 0;
const headOf = (/** @type {number} */ v) => (Number.isInteger(v) ? Math.max(0, Math.min(HEAD_START_MAX, v)) : 0);
export const feedKey = (/** @type {{ cat?: unknown, by?: unknown, walk?: unknown }} */ f) => `${f.cat}|${f.by}|${f.walk}`;

// Has anyone other than `feeder` fed any colony cat in the SHY_PARTNER_DAYS
// before `now` (epoch ms)? A walk stamp is 'walk-<epoch ms>' (game/walk.js).
// Read defensively, so nothing can hold a shy cat hostage: a stamp that
// doesn't parse reads as long ago, one from the future (a hostile value, or a
// clock that runs ahead) as not recent, and without a finite `now` nobody is.
function partnerPlaying(/** @type {Colony} */ colony, /** @type {string} */ feeder, /** @type {number} */ now) {
  if (!Number.isFinite(now)) return false;
  for (const f of colony.feeds) {
    if (f.by === feeder) continue;
    const t = walkMs(f.walk);
    if (t > 0 && t <= now && now - t <= SHY_PARTNER_DAYS * DAY_MS) return true;
  }
  return false;
}

// Where a cat stands: the bar, who has fed, and whether it is tamed.
//   have               headStart + feeds, capped at need
//   headStart          the largest head offset recorded on any of its feeds, so
//                      it can only grow
//   byPlayer           [{ by, n }] in first-feed order
//   needsSecondFeeder  a shy cat with a full bar, in a 2-member colony, that
//                      only one player has fed, while the OTHER member is
//                      still playing (has fed any colony cat in the last
//                      SHY_PARTNER_DAYS before `now`; see partnerPlaying).
//                      Never true once tamed, so pairing later cannot un-tame
//                      a cat, and never true for a partner who stopped
//                      playing, so they cannot strand it either.
// `now` is epoch ms (callers pass Date.now()); it is a parameter so this stays
// pure. Without it the shy rule never holds.
/** @param {Colony} colony @param {string} name @param {ColonyOpts} [opts] @returns {TamingProgress} */
export function tamingProgress(colony, name, { members = 1, now } = /** @type {ColonyOpts} */ ({})) {
  const need = TAME_FEEDS;
  const cat = colony.cats.find((c) => c.name === name);
  const feeds = colony.feeds.filter((f) => f.cat === name);
  let headStart = 0;
  const counts = new Map();
  for (const f of feeds) {
    if (f.head > headStart) headStart = f.head;
    counts.set(f.by, (counts.get(f.by) || 0) + 1);
  }
  headStart = Math.min(HEAD_START_MAX, headStart);
  const byPlayer = [...counts].map(([by, n]) => ({ by, n }));
  const feeders = byPlayer.length;
  const have = Math.min(need, headStart + feeds.length);
  const tamed = !!cat && cat.tamedBy != null;
  const needsSecondFeeder = !tamed && have >= need && isShy(name) && members >= 2 && feeders === 1
    && partnerPlaying(colony, byPlayer[0].by, /** @type {number} */ (now));
  return { have, need, headStart, byPlayer, feeders, tamed, needsSecondFeeder };
}

// May `by` feed `name` on walk `walk`?
//   'bad'           malformed input: not a stray name, not a player id, or not
//                   a walk stamp. Checked first, so canFeed and feedCat always
//                   give the same answer for the same input.
//   'tamed'         already tamed — nothing left to do
//   'fed-this-walk' this player already fed it this walk (wins over ok/waiting)
//   'waiting'       this player has fed a shy cat whose bar is full; it needs a
//                   DIFFERENT member, who is still playing (tamingProgress's
//                   needsSecondFeeder, under `now`). A member who hasn't fed
//                   it gets 'ok'.
//   'full'          can't add it: the colony already holds colonyCap(members)
//                   cats (SOLO_MAX alone, COLONY_MAX as a pair)
//   'ok'
/** @param {Colony} colony @param {string} name @param {string} by @param {string} walk @param {ColonyOpts} [opts] @returns {CanFeedResult} */
export function canFeed(colony, name, by, walk, { members = 1, now } = /** @type {ColonyOpts} */ ({})) {
  if (!isStrayName(name) || !isPlayerId(by) || !isWalkStamp(walk)) return 'bad';
  const cat = colony.cats.find((c) => c.name === name);
  if (!cat) return colony.cats.length >= colonyCap(members) ? 'full' : 'ok';
  if (cat.tamedBy != null) return 'tamed';
  let mine = 0;
  for (const f of colony.feeds) {
    if (f.cat !== name || f.by !== by) continue;
    if (f.walk === walk) return 'fed-this-walk';
    mine++;
  }
  const { needsSecondFeeder } = tamingProgress(colony, name, { members, now });
  if (needsSecondFeeder && mine > 0) return 'waiting';
  // No cap on MY feeds here. Once I have TAME_FEEDS feeds the bar is full, so
  // the cat is either waiting for a second feeder (answered just above) or
  // ready to tame, and this feed is the one that tames it. That second case
  // is real: a shy cat I filled alone while paired is left full and untamed
  // when the owner unpairs us or my partner stops playing for
  // SHY_PARTNER_DAYS, and answering 'tamed' here would lock it out
  // for good (Review Focus 3). The extra feed is the only one past the cap,
  // and the sanitizer's TAME_FEEDS-per-(cat, by) rule trims it on the next
  // load or merge (the server likewise stores at most six), while the stored
  // tamedBy/tamedWalk stays.
  return 'ok';
}

// Record one feed. Returns { colony, result, tamedNow, progress }. `result` is
// canFeed's answer ('bad' too for an unknown area or a non-finite spot);
// anything but 'ok' returns the colony untouched. The first feed of a cat
// creates it: that player is the finder and the spot (rounded to 0.1 m and
// clamped to ±200 m) is fixed for good — later feeds never move it. The area
// and spot are checked on every feed, not just the first, so a malformed call
// is refused the same way whether or not the cat already exists.
export function feedCat(/** @type {Colony} */ colony, /** @type {import('./types/save.js').Untrusted} */ { name, by, walk, area, x, z, head }, { members = 1, now } = /** @type {ColonyOpts} */ ({})) {
  const ctx = { members, now };
  const refuse = (/** @type {CanFeedResult} */ result) => ({ colony, result, tamedNow: false, progress: tamingProgress(colony, name, ctx) });
  if (!COLONY_AREAS.includes(area) || !Number.isFinite(x) || !Number.isFinite(z)) return refuse('bad');
  const result = canFeed(colony, name, by, walk, ctx);
  if (result !== 'ok') return refuse(result);

  let cats = colony.cats;
  if (!cats.some((c) => c.name === name)) {
    cats = [...cats, { name, finder: by, area, x: spotOf(x), z: spotOf(z), wear: null, tamedBy: null, tamedWalk: null }];
  }
  const feeds = [...colony.feeds, { cat: name, by, walk, head: headOf(head) }];
  let next = { ...colony, cats, feeds };

  let progress = tamingProgress(next, name, ctx);
  let tamedNow = false;
  if (!progress.tamed && progress.have >= progress.need && !progress.needsSecondFeeder) {
    next = { ...next, cats: next.cats.map((c) => (c.name === name ? { ...c, tamedBy: by, tamedWalk: walk } : c)) };
    progress = tamingProgress(next, name, ctx);
    tamedNow = true;
  }
  return { colony: next, result: 'ok', tamedNow, progress };
}

// settleTaming(colony, me, { members, now }) -> { colony, settled: [{ name, walk }] }.
// Tames every cat whose bar is full, that isn't tamed, isn't waiting for a
// second feeder under `members` and `now`, and that `me` has fed at least
// once. It is tamed by `me` at my latest feed (by walk stamp). Three ways a
// bar ends up like that: the owner unpaired us after I filled a shy cat's bar
// alone (the shy rule then no longer applies), my partner stopped playing for
// SHY_PARTNER_DAYS while it waited for them (likewise), or a merge joined
// feeds both siblings made offline, neither of which filled the bar alone. If both siblings settle the
// same cat, the server keeps whichever tamed_by lands first and the merge
// adopts it. Pure: `colony` is untouched, and with nothing to settle it is
// returned as is.
/** @param {Colony} colony @param {string} me @param {ColonyOpts} [opts] @returns {{ colony: Colony, settled: { name: string, walk: string }[] }} */
export function settleTaming(colony, me, { members = 1, now } = /** @type {ColonyOpts} */ ({})) {
  if (!isPlayerId(me)) return { colony, settled: [] };
  const settled = [];
  for (const cat of colony.cats) {
    if (cat.tamedBy != null) continue;
    const p = tamingProgress(colony, cat.name, { members, now });
    if (p.have < p.need || p.needsSecondFeeder) continue;
    /** @type {ColonyFeed | null} */ let last = null;
    for (const f of colony.feeds) {
      if (f.cat === cat.name && f.by === me && (!last || walkMs(f.walk) > walkMs(last.walk))) last = f;
    }
    if (last) settled.push({ name: cat.name, walk: last.walk });
  }
  if (settled.length === 0) return { colony, settled };
  const walkOf = new Map(settled.map((s) => [s.name, s.walk]));
  const cats = colony.cats.map((c) => (walkOf.has(c.name) ? { ...c, tamedBy: me, tamedWalk: /** @type {string} */ (walkOf.get(c.name)) } : c));
  return { colony: { ...colony, cats }, settled };
}

// Untamed cats standing in an area, sorted by name.
/** @param {Colony} colony @param {string} area @returns {ColonyCat[]} */
export function catsInArea(colony, area) {
  return colony.cats.filter((c) => c.area === area && c.tamedBy == null).sort(byName);
}

// colonyWear(id, accessories) → { slot, id } | null. A cat's `wear` is stored
// as a bare accessory id; the cat model wants it by slot. `accessories` is
// CATALOG.accessories, passed in because this module must not import
// progression.js. The ONE lookup for it: the area strays (game/walk.js) and
// the den's tamed cats both use it, so they cannot disagree about what a cat
// is wearing. null for no item, for an id this build does not know (a newer
// client's accessory synced from the partner draws as none rather than
// throwing), for an inherited key like '__proto__' (own-property check) and
// for an entry without a string slot.
export function colonyWear(/** @type {unknown} */ id, /** @type {Record<string, { slot?: string }> | null | undefined} */ accessories) {
  if (typeof id !== 'string' || !accessories || typeof accessories !== 'object') return null;
  if (!Object.hasOwn(accessories, id)) return null;
  const slot = accessories[id]?.slot;
  return typeof slot === 'string' ? { slot, id } : null;
}

// Tamed cats in the order they were tamed (walk stamp, which is a millisecond
// clock), ties by name. This order fixes each cat's den home, so it must be
// stable across devices.
/** @param {Colony} colony @returns {ColonyCat[]} */
export function tamedCats(colony) {
  return colony.cats
    .filter((c) => c.tamedBy != null)
    .sort((a, b) => walkMs(a.tamedWalk) - walkMs(b.tamedWalk) || byName(a, b));
}

// A tamed cat's den home: its index in taming order, which is also its index
// into DEN_HOMES. null for a cat that is not tamed, and for a tamed cat past
// the last home: tamed cats are never trimmed, so a colony can hold more of
// them than COLONY_MAX (= DEN_HOMES.length), and the den then leaves the extra
// ones out rather than doubling them up. Nobody can move it: the order is
// fixed by the walk stamps, and tamedBy/tamedWalk are never cleared.
export function denHome(/** @type {Colony} */ colony, /** @type {string} */ name) {
  const i = tamedCats(colony).findIndex((c) => c.name === name);
  return i >= 0 && i < DEN_HOMES.length ? i : null;
}

// denResidents(colony) -> [{ cat, home }]: the tamed cats that live in the den,
// in taming order, each with its DEN_HOMES entry ({ id, x, z }). A tamed cat
// past the last home is left out (see denHome), so the den never doubles two
// cats up on one home and never reads past the list.
export function denResidents(/** @type {Colony} */ colony) {
  return tamedCats(colony).slice(0, DEN_HOMES.length).map((cat, i) => ({ cat, home: DEN_HOMES[i] }));
}

// What a tamed cat is up to in the den today. Same all day, different from day
// to day, the same on both devices: it is a pure function of the name and the
// UTC date (`ymd`, 'YYYY-MM-DD'). Presentation only, never progress (spec §9.3).
//   nap, groom   at its own home spot ('home')
//   window       by the window ('window', a DEN_SPOTS id)
//   box, knocked at a spot the hash picks (a DEN_SPOTS id)
const DEN_ACTS = ['nap', 'box', 'knocked', 'window', 'groom'];
export function denMoment(/** @type {string} */ name, /** @type {string} */ ymd) {
  const seed = seedFromCode(`${name}|${ymd}`);
  const act = DEN_ACTS[seed % DEN_ACTS.length];
  // A different slice of the hash than the act, so the spot is not tied to it.
  const hashed = DEN_SPOTS[(seed >>> 8) % DEN_SPOTS.length].id;
  const spot = act === 'window' ? 'window' : act === 'box' || act === 'knocked' ? hashed : 'home';
  return { act, spot };
}

// ---------------------------------------------------------------------------
// The save key, the merge, trades and rewards.
// ---------------------------------------------------------------------------

// Colony milestones (decisions.md, "Rewards"): reaching `tamed` tamed cats
// unlocks the FIRST item of `items` that you don't already own. Cosmetic only,
// never points. Every item is a CATALOG.accessories id (progression.test.js
// would notice otherwise: grantColonyRewards only adds known accessories).
export const COLONY_REWARDS = [
  { id: 'tamed-1', tamed: 1, items: ['heart', 'bowtie', 'socks'] },
  { id: 'tamed-3', tamed: 3, items: ['crown', 'wizard', 'tophat'] },
  { id: 'tamed-6', tamed: 6, items: ['wings', 'cape', 'jetpack'] },
  { id: 'tamed-12', tamed: 12, items: ['monocle', 'balloon', 'raincoat'] },
];
const REWARD_IDS = new Set(COLONY_REWARDS.map((r) => r.id));

const asArray = (/** @type {import('./types/save.js').Untrusted} */ v) => (Array.isArray(v) ? v : []);
const isTradeId = (/** @type {unknown} */ v) => Number.isSafeInteger(v) && /** @type {number} */ (v) > 0;
const isFeedKey = (/** @type {unknown} */ v) => {
  if (typeof v !== 'string' || v.length > 160) return false;
  const [cat, by, walk, extra] = v.split('|');
  return extra === undefined && isStrayName(cat) && isPlayerId(by) && isWalkStamp(walk);
};

// Validated, deduped (first occurrence wins), keeping the LAST `max`: for
// lists that only ever grow by pushing (tradesApplied, seen.*), the newest
// entries are the ones that matter.
function lastDistinct(/** @type {import('./types/save.js').Untrusted} */ v, /** @type {(x: import('./types/save.js').Untrusted) => unknown} */ ok, /** @type {number} */ max) {
  const out = [];
  const seen = new Set();
  for (const x of asArray(v)) {
    if (!ok(x) || seen.has(x)) continue;
    seen.add(x);
    out.push(x);
  }
  return out.slice(Math.max(0, out.length - max));
}

/** @param {import('./types/save.js').Untrusted} c @param {Set<string>} knownItems @returns {ColonyCat | null} */
function sanitizeCat(c, knownItems) {
  if (!isPlainObject(c)) return null;
  const { name, finder, area } = c;
  // A cat from a territory this build can't feed in yet is kept, and still lives
  // in the den once tamed. Once the Woods is walkable catsInArea can place an
  // untamed 'woods' cat in a Woods walk; it just can't be fed there until colony
  // feeding is enabled for that territory. Refusing it here would let a
  // build that doesn't know a territory drop a tamed cat. 'den' and junk stay out.
  const knownArea = COLONY_AREAS.includes(area) || TERRITORY_AREAS.includes(area);
  if (!isStrayName(name) || !isPlayerId(finder) || !knownArea) return null;
  const tamedBy = isPlayerId(c.tamedBy) ? c.tamedBy : null;
  return {
    name, finder, area,
    // Non-finite (or non-number) coordinates read as 0, then the usual spot rule.
    x: spotOf(Number.isFinite(c.x) ? c.x : 0),
    z: spotOf(Number.isFinite(c.z) ? c.z : 0),
    wear: typeof c.wear === 'string' && knownItems.has(c.wear) ? c.wear : null,
    tamedBy,
    tamedWalk: tamedBy !== null && isWalkStamp(c.tamedWalk) ? c.tamedWalk : null,
  };
}

/** @param {import('./types/save.js').Untrusted} t @param {Set<string>} knownItems @returns {ColonyTrade | null} */
function sanitizeTrade(t, knownItems) {
  if (!isPlainObject(t)) return null;
  const { id, from, to, give, want, status } = t;
  if (!isTradeId(id) || !isPlayerId(from) || !isPlayerId(to) || from === to) return null;
  if (typeof give !== 'string' || !knownItems.has(give) || typeof want !== 'string' || !knownItems.has(want)) return null;
  if (typeof status !== 'string' || !TRADE_STATUSES.has(status)) return null;
  return { id, from, to, give, want, status: /** @type {TradeStatus} */ (status) };
}

/** @param {import('./types/save.js').Untrusted} v @param {Set<string>} knownItems @returns {ColonyPartner | null} */
function sanitizePartner(v, knownItems) {
  if (!isPlainObject(v) || !isPlayerId(v.playerId)) return null;
  const wardrobe = /** @type {string[]} */ ([]);
  for (const item of asArray(v.wardrobe)) {
    if (wardrobe.length >= WARDROBE_MAX) break;
    if (typeof item === 'string' && knownItems.has(item) && !wardrobe.includes(item)) wardrobe.push(item);
  }
  return { playerId: v.playerId, petName: /** @type {string} */ (safeRemoteName(v.petName, 'your partner')), wardrobe };
}

// sanitizeColony(v, { knownItems }) -> Colony. Every cloud (or corrupted
// local) value passes through here; it never throws. Same discipline as
// progression.js's sanitizeGifts/sanitizeGrudges: validate each ENTRY, build
// fresh objects with literal fields, never use a payload value as an object
// key (dedupe uses Sets), and dedupe while capping.
//   cats          first valid entry wins by name. Every TAMED cat is kept,
//                 always (taming never regresses); untamed cats fill what is
//                 left of COLONY_MAX in list order, so the untamed cats at the
//                 END of the list are the ones trimmed. Kept cats stay in
//                 list order.
//   feeds         only for a surviving cat, deduped by key, at most
//                 TAME_FEEDS per (cat, by) and FEEDS_MAX in total
//   trades        well-formed, deduped by id (first wins), the 20 newest,
//                 returned in id order
//   tradesApplied the last 50 distinct ids
//   rewarded      COLONY_REWARDS ids only
//   seen          well-formed feed keys (last FEEDS_MAX), tamed names, trade
//                 ids, and a YYYY-MM-DD day or null
//   wear / wardrobe items must be in `knownItems`. Without it every item is
//                 dropped: it fails closed.
/** @param {import('./types/save.js').Untrusted} v @param {KnownItemsOpts} [opts] @returns {Colony} */
export function sanitizeColony(v, { knownItems } = /** @type {KnownItemsOpts} */ ({})) {
  try {
    return sanitizeColonyUnsafe(v, knownItems instanceof Set ? knownItems : new Set());
  } catch {
    return emptyColony();
  }
}

/** @param {import('./types/save.js').Untrusted} v @param {Set<string>} knownItems @returns {Colony} */
function sanitizeColonyUnsafe(v, knownItems) {
  if (!isPlainObject(v)) return emptyColony();

  // Bounded without a break: names are unique stray names, so at most
  // CAT_NAMES.length cats get past the dedupe.
  const valid = [];
  const seenNames = new Set();
  let tamed = 0;
  for (const raw of asArray(v.cats)) {
    const c = sanitizeCat(raw, knownItems);
    if (!c || seenNames.has(c.name)) continue;
    seenNames.add(c.name);
    valid.push(c);
    if (c.tamedBy !== null) tamed++;
  }
  let untamedRoom = Math.max(0, COLONY_MAX - tamed);
  const cats = [];
  const names = new Set();
  for (const c of valid) {
    if (c.tamedBy === null) {
      if (untamedRoom === 0) continue;
      untamedRoom--;
    }
    names.add(c.name);
    cats.push(c);
  }

  const feeds = [];
  const keys = new Set();
  const perFeeder = new Map();
  for (const f of asArray(v.feeds)) {
    if (feeds.length >= FEEDS_MAX) break;
    if (!isPlainObject(f)) continue;
    const { cat, by, walk } = f;
    if (!names.has(cat) || !isPlayerId(by) || !isWalkStamp(walk)) continue;
    const key = feedKey({ cat, by, walk });
    if (keys.has(key)) continue;
    const pair = `${cat}|${by}`;
    const n = perFeeder.get(pair) || 0;
    if (n >= TAME_FEEDS) continue;
    keys.add(key);
    perFeeder.set(pair, n + 1);
    feeds.push({ cat, by, walk, head: headOf(f.head) });
  }

  const byId = new Map();
  for (const raw of asArray(v.trades)) {
    const t = sanitizeTrade(raw, knownItems);
    if (t && !byId.has(t.id)) byId.set(t.id, t);
  }
  const trades = [...byId.values()].sort((a, b) => a.id - b.id).slice(-TRADES_MAX);

  const s = isPlainObject(v.seen) ? v.seen : {};
  return {
    id: isColonyId(v.id) ? v.id : null,
    partner: sanitizePartner(v.partner, knownItems),
    cats,
    feeds,
    trades,
    tradesApplied: lastDistinct(v.tradesApplied, isTradeId, TRADES_APPLIED_MAX),
    rewarded: lastDistinct(v.rewarded, (x) => typeof x === 'string' && REWARD_IDS.has(x), REWARD_IDS.size),
    seen: {
      feedKeys: lastDistinct(s.feedKeys, isFeedKey, FEEDS_MAX),
      tamed: lastDistinct(s.tamed, isStrayName, COLONY_MAX * 4),
      trades: lastDistinct(s.trades, isTradeId, TRADES_APPLIED_MAX),
      day: typeof s.day === 'string' && YMD.test(s.day) ? s.day : null,
    },
  };
}

// sanitizeSnapshot(raw, { me, knownItems }) -> { status, remote?, invite?, joining? }
// The inbound side of colony_sync (docs/supabase-colony.sql). `raw` is the
// server's JSON, snake_case, and is untrusted. Never throws. status is
//   'denied'   the server refused our id/secret
//   'unpaired' no colony yet (or a lone member): `invite` is our open sharing
//              code or null, `joining` is the invite we answered or null
//   'paired'   `remote` = { id, partner, cats, feeds, trades } in client shape
//   'bad'      anything else, including a paired snapshot with no usable
//              colony id or no partner other than `me`, and any snapshot at
//              all when `me` is not a valid player id
// A paired snapshot is mapped to the shared field names (finder_id -> finder,
// by_id -> by, from_id -> from, ...) and run through sanitizeColony, so the
// per-entry rules, caps and the knownItems filter are the one set in this file.
const INVITE_CODE = new RegExp(`^[${CODE_ALPHABET}]{6}$`);
const SAFE_PET_NAME = 'your partner';

const mapEach = (/** @type {import('./types/save.js').Untrusted} */ list, /** @type {(x: import('./types/save.js').Untrusted) => object} */ f) => asArray(list).map((x) => (isPlainObject(x) ? f(x) : x));

/** @param {import('./types/save.js').Untrusted} raw @param {{ me?: string, knownItems?: Set<string> }} [opts] @returns {ColonySnapshot} */
export function sanitizeSnapshot(raw, { me, knownItems } = /** @type {{ me?: string, knownItems?: Set<string> }} */ ({})) {
  try {
    return sanitizeSnapshotUnsafe(raw, me, knownItems instanceof Set ? knownItems : new Set());
  } catch {
    return { status: 'bad' };
  }
}

/** @param {import('./types/save.js').Untrusted} raw @param {string | undefined} me @param {Set<string>} knownItems @returns {ColonySnapshot} */
function sanitizeSnapshotUnsafe(raw, me, knownItems) {
  // Without a valid `me` the partner can't be told apart from me, so fail
  // closed rather than guess.
  if (!isPlayerId(me) || !isPlainObject(raw)) return { status: 'bad' };
  if (raw.status === 'denied') return { status: 'denied' };

  if (raw.status === 'unpaired') {
    const inv = raw.invite;
    const joi = raw.joining;
    const invite = isPlainObject(inv) && typeof inv.code === 'string' && INVITE_CODE.test(inv.code)
      ? {
          code: inv.code,
          expiresAt: typeof inv.expires_at === 'string' ? inv.expires_at : null,
          joinerPetName: typeof inv.joiner_pet_name === 'string' ? /** @type {string} */ (safeRemoteName(inv.joiner_pet_name, SAFE_PET_NAME))
            : null, // another child's name: the blocklisted words are shown as the fallback too (audit F3)
        }
      : null;
    const joining = isPlainObject(joi)
      ? { inviterPetName: /** @type {string} */ (safeRemoteName(joi.inviter_pet_name, SAFE_PET_NAME)) }
      : null;
    return { status: 'unpaired', invite, joining };
  }

  if (raw.status !== 'paired') return { status: 'bad' };
  if (!isColonyId(raw.colony_id)) return { status: 'bad' };

  // The partner is the first member who is not me and has a usable player id.
  const member = asArray(raw.members).find((m) => isPlainObject(m) && isPlayerId(m.player_id) && m.player_id !== me);
  if (!member) return { status: 'bad' };

  const c = sanitizeColony({
    id: raw.colony_id,
    partner: { playerId: member.player_id, petName: member.pet_name, wardrobe: member.wardrobe },
    cats: mapEach(raw.cats, (x) => ({
      name: x.name, finder: x.finder_id, area: x.area, x: x.x, z: x.z,
      wear: x.wear, tamedBy: x.tamed_by, tamedWalk: x.tamed_walk,
    })),
    feeds: mapEach(raw.feeds, (x) => ({ cat: x.cat, by: x.by_id, walk: x.walk, head: x.head })),
    trades: mapEach(raw.trades, (x) => ({ id: x.id, from: x.from_id, to: x.to_id, give: x.give, want: x.want, status: x.status })),
  }, { knownItems });
  if (!c.partner || c.id === null) return { status: 'bad' };
  return { status: 'paired', remote: { id: c.id, partner: c.partner, cats: c.cats, feeds: c.feeds, trades: c.trades } };
}

// mergeColony(local, remote, { knownItems }) -> Colony. `remote` is the
// server's snapshot, { id, partner, cats, feeds, trades }, in client shape.
// The conflict policy (spec Stream 2 decision 1), which is what keeps the
// colony ADD-ONLY:
//   * id, partner and trades come from remote; tradesApplied, rewarded and
//     seen come from local (they are this device's bookkeeping).
//   * cats are a union by name. When both have a cat, remote wins
//     finder/area/x/z/wear (the server's first insert is the truth), and
//     tamedBy = remote.tamedBy ?? local.tamedBy with tamedWalk paired to
//     whichever side supplied tamedBy. So tamed is an OR and is never cleared.
//   * feeds are a union by key.
// Both sides are sanitized first and the result is sanitized again, so the
// caps hold and a hostile remote can add at most valid things. Remote entries
// go first, local-only ones after; that order is also what makes the merge
// idempotent. Past COLONY_MAX the cap never takes a tamed cat (on either
// side): it trims untamed cats from the end, so local-only untamed cats go
// before remote untamed ones (final review C1).
/** @param {import('./types/save.js').Untrusted} local @param {import('./types/save.js').Untrusted} remote @param {KnownItemsOpts} [opts] @returns {Colony} */
export function mergeColony(local, remote, { knownItems } = /** @type {KnownItemsOpts} */ ({})) {
  const opts = { knownItems };
  const l = sanitizeColony(local, opts);
  const r = sanitizeColony(isPlainObject(remote)
    ? { id: remote.id, partner: remote.partner, cats: remote.cats, feeds: remote.feeds, trades: remote.trades }
    : null, opts);

  const localByName = new Map(l.cats.map((c) => [c.name, c]));
  const remoteNames = new Set(r.cats.map((c) => c.name));
  const cats = r.cats.map((rc) => {
    const lc = localByName.get(rc.name);
    if (!lc || rc.tamedBy !== null) return rc;
    return { ...rc, tamedBy: lc.tamedBy, tamedWalk: lc.tamedWalk };
  });
  for (const lc of l.cats) if (!remoteNames.has(lc.name)) cats.push(lc);

  const remoteKeys = new Set(r.feeds.map(feedKey));
  const feeds = [...r.feeds, ...l.feeds.filter((f) => !remoteKeys.has(feedKey(f)))];

  return sanitizeColony({
    id: r.id, partner: r.partner, cats, feeds, trades: r.trades,
    tradesApplied: l.tradesApplied, rewarded: l.rewarded, seen: l.seen,
  }, opts);
}

// unsyncedFeeds(local, remote, me) -> Feed[]: my feeds whose key the remote
// lacks — what the next pull re-pushes, so an offline feed is never lost and
// no outbox is needed. Fresh copies.
export function unsyncedFeeds(/** @type {import('./types/save.js').Untrusted} */ local, /** @type {import('./types/save.js').Untrusted} */ remote, /** @type {string} */ me) {
  const remoteKeys = new Set();
  for (const f of asArray(isPlainObject(remote) ? remote.feeds : null)) {
    if (isPlainObject(f)) remoteKeys.add(feedKey(f));
  }
  return asArray(local?.feeds)
    .filter((f) => isPlainObject(f) && f.by === me && !remoteKeys.has(feedKey(f)))
    .map((f) => ({ cat: f.cat, by: f.by, walk: f.walk, head: f.head }));
}

// tradeEffect(trade, me) -> { remove, add } | null. Only an ACCEPTED trade
// that names me on one side has an effect: the offerer (`from`) gives `give`
// and gets `want`; the other side the reverse.
export function tradeEffect(/** @type {import('./types/save.js').Untrusted} */ trade, /** @type {string} */ me) {
  if (!isPlainObject(trade) || trade.status !== 'accepted' || !isPlayerId(me)) return null;
  if (trade.from === me) return { remove: trade.give, add: trade.want };
  if (trade.to === me) return { remove: trade.want, add: trade.give };
  return null;
}

// rewardsDue(colony, owned) -> Array<{ id, item }>: every milestone reached
// (by tamed-cat count) and not yet in `colony.rewarded`, each with the first
// of its items not in `owned` — or null when all are owned. The caller records
// a null milestone too, so it never fires again.
export function rewardsDue(/** @type {import('./types/save.js').Untrusted} */ colony, /** @type {import('./types/save.js').Untrusted} */ owned) {
  const have = new Set(asArray(owned));
  const done = new Set(asArray(colony?.rewarded));
  const tamed = asArray(colony?.cats).filter((c) => c && c.tamedBy != null).length;
  const out = [];
  for (const r of COLONY_REWARDS) {
    if (tamed < r.tamed || done.has(r.id)) continue;
    const item = r.items.find((i) => !have.has(i)) ?? null;
    if (item) have.add(item);
    out.push({ id: r.id, item });
  }
  return out;
}

// ---------------------------------------------------------------------------
// "While you were out" (Task 10): what the card shows on open.
// ---------------------------------------------------------------------------

const DEN_NEWS = {
  box: 'is stuck in a box',
  knocked: 'knocked something over',
  window: 'is napping on the windowsill',
  groom: 'is having a wash',
  nap: 'is curled up asleep',
};
const DEN_NEWS_MAX = 3;
export const NEWS_LINES_MAX = 8;   // the card never shows more than this many lines

// colonyNews(colony, { me, ymd, rewards = [], accessories })
//   -> { lines, any, seen }
// Plain text only; the renderer escapes it. What counts as "since last time"
// is `colony.seen` (progression.markColonySeen records it when the card is
// dismissed). ONE line per cat for the partner's doings, the biggest first,
// because a young reader will not read eleven lines:
//   1  cats the PARTNER tamed since last seen: "X came home to the den! 🏠".
//      A cat I tamed myself is excluded (I was there; the walk celebrated it).
//   2  the partner's new cats (found by them, none of its feeds seen yet),
//      with the feed count merged in: "R found a new cat: X (fed ×3 🐟)".
//      A cat that is both new and came home shows only the came-home line.
//   3  the partner's feeds on cats that are not new: "R fed X 🐟 ×3".
//      My own feeds are never news to me.
//   4  an open swap offer to me that I have not seen
//   5  one line per reward granted by THIS pull. `rewards` are accessory ids;
//      `accessories` is CATALOG.accessories (passed in: this module must not
//      import progression.js). An id the catalog does not know is skipped.
//   6  when the day has changed and a cat is tamed, up to three den moments,
//      drawn per day (a different trio tomorrow) from the tamed cats.
// Past NEWS_LINES_MAX the first seven are kept and the last line says how many
// more there are.
//
// `seen` is the snapshot of what the card actually SHOWED, in the shape of
// colony.seen ({ feedKeys, tamed, trades, day }), for markColonySeen to merge
// on dismiss: anything that arrived while the card sat open, or fell under
// "…and k more", stays unread. Cats I tamed are included (they are excluded
// by rule, not hidden). Never throws: bad input reads as nothing to say.
/** @param {import('./types/save.js').Untrusted} colony @returns {ColonyNews} */
export function colonyNews(colony, { me, ymd, rewards = [], accessories } = /** @type {{ me?: string, ymd?: string, rewards?: string[], accessories?: Record<string, { name?: string, slot?: string }> }} */ ({})) {
  const nothing = () => ({ lines: [], any: false, seen: { feedKeys: [], tamed: [], trades: [], day: null } });
  try {
    const cats = asArray(colony?.cats).filter(isPlainObject);
    const feeds = asArray(colony?.feeds).filter(isPlainObject);
    const trades = asArray(colony?.trades).filter(isPlainObject);
    const s = isPlainObject(colony?.seen) ? colony.seen : {};
    const seenKeys = new Set(asArray(s.feedKeys));
    const seenTamed = new Set(asArray(s.tamed));
    const seenTrades = new Set(asArray(s.trades));
    const partner = isPlainObject(colony?.partner) ? colony.partner : null;
    const pid = partner && isPlayerId(partner.playerId) && partner.playerId !== me ? partner.playerId : null;
    const pname = partner && typeof partner.petName === 'string' && partner.petName ? partner.petName : 'your partner';

    // Each entry is one line plus what showing it marks as read.
    const entries = /** @type {{ line: string, feedKeys: string[], tamed: string[], trades: number[], den: boolean }[]} */ ([]);
    const add = (/** @type {string} */ line, marks = {}) => entries.push({ line, feedKeys: [], tamed: [], trades: [], den: false, ...marks });

    // The partner's unseen feeds, per cat: count and keys.
    const fedBy = new Map();
    if (pid) {
      for (const f of feeds) {
        if (f.by !== pid) continue;
        const k = feedKey(f);
        if (seenKeys.has(k)) continue;
        const e = fedBy.get(f.cat) || { n: 0, keys: [] };
        e.n++;
        e.keys.push(k);
        fedBy.set(f.cat, e);
      }
    }
    const mineTamed = me ? cats.filter((c) => c.tamedBy === me && !seenTamed.has(c.name)).map((c) => c.name) : [];

    const handled = new Set();   // cats already given their one line
    if (pid) {
      for (const c of cats) {
        if (c.tamedBy !== pid || seenTamed.has(c.name)) continue;
        handled.add(c.name);
        add(`${c.name} came home to the den! 🏠`, { tamed: [c.name], feedKeys: fedBy.get(c.name)?.keys || [] });
      }
      for (const c of cats) {
        if (handled.has(c.name) || c.finder !== pid || seenTamed.has(c.name)) continue;
        if (feeds.some((f) => f.cat === c.name && seenKeys.has(feedKey(f)))) continue;
        handled.add(c.name);
        const fe = fedBy.get(c.name);
        const fed = !fe ? '' : fe.n > 1 ? ` (fed ×${fe.n} 🐟)` : ' (fed 🐟)';
        add(`${pname} found a new cat: ${c.name}${fed}`, { feedKeys: fe?.keys || [] });
      }
      for (const [name, fe] of fedBy) {
        if (handled.has(name)) continue;
        add(`${pname} fed ${name} 🐟${fe.n > 1 ? ` ×${fe.n}` : ''}`, { feedKeys: fe.keys });
      }
      for (const t of trades) {
        if (t.status === 'offered' && t.to === me && t.from === pid && !seenTrades.has(t.id)) {
          add(`${pname} wants to swap — have a look in Play together`, { trades: [t.id] });
        }
      }
    }

    for (const id of asArray(rewards)) {
      if (typeof id !== 'string' || !isPlainObject(accessories) || !Object.hasOwn(/** @type {object} */ (accessories), id)) continue;
      const name = /** @type {NonNullable<typeof accessories>} */ (accessories)[id]?.name;
      if (typeof name === 'string' && name) add(`🎁 New for your wardrobe: ${name}`);
    }

    const dayDue = typeof ymd === 'string' && YMD.test(ymd) && s.day !== ymd;
    if (dayDue) {
      const homed = cats.filter((c) => c.tamedBy != null && isStrayName(c.name));
      homed.sort((a, b) => seedFromCode(`news|${a.name}|${ymd}`) - seedFromCode(`news|${b.name}|${ymd}`) || byName(a, b));
      for (const c of homed.slice(0, DEN_NEWS_MAX)) {
        add(`In the den: ${c.name} ${DEN_NEWS[/** @type {keyof typeof DEN_NEWS} */ (denMoment(c.name, ymd).act)]}`, { den: true });
      }
    }

    // Cap: keep the first seven and say how many more.
    let shown = entries;
    let more = 0;
    if (entries.length > NEWS_LINES_MAX) {
      shown = entries.slice(0, NEWS_LINES_MAX - 1);
      more = entries.length - shown.length;
    }
    const lines = shown.map((e) => e.line);
    // the Menu door's own name, read now (My clan / My cats)
    if (more > 0) lines.push(`…and ${more} more — have a look in ${phrase('menu.myCats')}`);

    const denDropped = entries.slice(shown.length).some((e) => e.den);
    const seen = {
      feedKeys: shown.flatMap((e) => e.feedKeys),
      tamed: [...shown.flatMap((e) => e.tamed), ...mineTamed],
      trades: shown.flatMap((e) => e.trades),
      day: dayDue && !denDropped ? ymd : (typeof s.day === 'string' ? s.day : null),
    };
    return { lines, any: lines.length > 0, seen };
  } catch {
    return nothing();
  }
}

// Display only. The phrase that calls a stray an outsider ('loner' / 'rogue'),
// or '' when the cat is in the player's colony: a colony cat has a clan rank
// on its Colony card and must never read as an outsider. `make` shapes the
// phrase around the word; the default is ' the loner'. A non-string name
// claims nothing, so it gets ''. A kittypet name reads as the kittypet ('met'
// becomes 'house') and never as a rogue ('grudge' is ''). Never throws.
export function outsideTag(/** @type {import('./types/save.js').Untrusted} */ colony, /** @type {unknown} */ name, /** @type {string} */ key, make = (/** @type {string} */ w) => phrase('outside.the', w)) {
  if (typeof name !== 'string') return '';
  const cats = Array.isArray(colony?.cats) ? colony.cats : [];
  if (cats.some((/** @type {{ name?: unknown }} */ c) => c && c.name === name)) return '';
  if (isKittypetName(name)) {
    if (key === 'grudge') return '';
    if (key === 'met') key = 'house';
  }
  // A set may leave a word empty (its player's cat has no label): no word, no phrase.
  const word = words().OUTSIDE_WORDS[/** @type {keyof ReturnType<typeof words>['OUTSIDE_WORDS']} */ (key)];
  return typeof word === 'string' && word !== '' ? make(word) : '';
}
