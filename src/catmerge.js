// "Log in to my cat", milestone 2: the three-way merge of two saves of one cat.
//
// A cat played on two devices comes back together here. Inputs are this
// device's save (local), the cloud's (cloud) and the last state both agreed on
// (base, a trimmed copy kept by the device; null when there is none). The rule
// is generous, never strict: nothing a child earned or owns is lost. Counters
// that only ever grow become base + both gains (and never less than either
// side); sets are unions; fields that are a choice (what she wears, which map
// way up) follow the side that changed them, or the side saved later when both
// did. Every field of a fresh save has a rule (MERGE_RULES), and a test fails
// when a new field is added without one.
//
// Pure and DOM-free. It is a lazy chunk: nothing at start-up imports it.
// The result goes through sanitizeSave, so the caps of every field hold.

// What the merge needs from the rest of the game (the item catalogue, the save
// cleaner, the colony, usage, marks, outfits and custom-cat helpers) is handed
// in by the caller (cloudsync.js), not imported: this file is a lazy chunk, and
// a lazy chunk that imports several start-up modules makes the bundler split
// the start-up code into more files (about 1 kB gzipped more to download).
/** @typedef {{ CATALOG: typeof import('./progression.js').CATALOG, sanitizeSave: typeof import('./progression.js').sanitizeSave, mergeColony: typeof import('./colony.js').mergeColony, mergeUsage: typeof import('./usage.js').mergeUsage, sanitizeMarks: typeof import('./marks.js').sanitizeMarks, MARK_AREAS: typeof import('./marks.js').MARK_AREAS, CUSTOM_IDS: typeof import('./customcats.js').CUSTOM_IDS, CUSTOM_BASE: typeof import('./customcats.js').CUSTOM_BASE, CUSTOM_MAX: typeof import('./customcats.js').CUSTOM_MAX, OUTFIT_IDS: typeof import('./outfits.js').OUTFIT_IDS, sameWear: typeof import('./outfits.js').sameWear, mergeJobs: typeof import('./jobs/jobsave.js').mergeJobs }} SaveTools */
// The one import: skills.js is a zero-import leaf the start-up code already holds, so it adds no start-up file.
import { grandfatheredTrialSkills } from './skills.js';
import { mergeDenWishes, wishRefund } from './denwishrules.js'; // a zero-import leaf too: the den cats' wishes
import { mergeRecords, mergeSince, isBlank } from './catstats/save.js'; // (also held by start-up)
import { startingRanks, withRank } from './catranks.js'; // (held by start-up too)
import { cleanRoles, isDefaultRoles, withRoles, foldCatRoles } from './catroles.js'; // (held by start-up too)
import { PICK_ROLES } from './catrole.js';
import { mergeGarden, sanitizeGarden } from './gardenseeds.js'; import { mergeMonthly, sanitizeMonthly } from './monthlysave.js'; import { DEN_ITEMS } from './den.js'; import { MORE_SLOTS_PRICE } from './customcats.js'; import { FIGHT_MOVES } from './fightmoves.js'; // (prices: held by start-up)
import { mergePlaceStories } from './placestory/merge.js'; // (this chunk's own; its one import is held by start-up)
let T = /** @type {SaveTools} */ (/** @type {unknown} */ (null)); // null until useSaveTools, which runs before any merge
export function useSaveTools(t) { T = t; }
const CATALOG = /** @type {SaveTools['CATALOG']} */ (new Proxy({}, { get: (_t, k) => T.CATALOG[k] }));
const sanitizeSave = (v) => T.sanitizeSave(v);
const sameWear = (a, b) => T.sameWear(a, b);
const mergeJobs = (a, b) => T.mergeJobs(a, b);

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const num = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Equal as sets: a list of plain values is compared in sorted order (a union's order is not a change).
const sortLists = (_k, v) => (Array.isArray(v) && v.every((x) => typeof x === 'string') ? [...v].sort() : v);
const sameSet = (a, b) => JSON.stringify(a, sortLists) === JSON.stringify(b, sortLists);
const union = (a, b) => [...new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])])];
const own = (o, k) => (isObj(o) && Object.hasOwn(o, k) ? o[k] : undefined);
const SLEEPING_MAX = 8;
const content = (c) => JSON.stringify([c.name, c.personality, c.look]);
const heldByOldRule = (s) => (s.trialRule === 1 ? [] : grandfatheredTrialSkills(s));

// A counter that only grows: base + what each side gained, never less than
// either side. With no base, the larger of the two (so history is not counted twice).
function counter(l, c, b) {
  const x = num(l); const y = num(c);
  return typeof b === 'number' && Number.isFinite(b) ? Math.max(x, y, x + y - b) : Math.max(x, y);
}

// The side that changed it; both changed (or no base): the side saved later,
// this device on a tie.
function newer(l, c, b, ctx) {
  if (b !== undefined) {
    if (same(l, b)) return c;
    if (same(c, b)) return l;
  }
  return ctx.cloudNewer ? c : l;
}

const perKey = (l, c, f) => {
  const out = {};
  for (const k of union(Object.keys(isObj(l) ? l : {}), Object.keys(isObj(c) ? c : {}))) {
    out[k] = f(own(l, k), own(c, k), k);
  }
  return out;
};

// Every paid thing a save keeps, one line per kind: the save key it lives under (the base must hold that key, or
// nothing of the kind is refunded: an old base cannot tell when it was bought), the ids a save owns, an id's price, and
// (where a thing can also be had free) whether a side paid for it. A new purchase kind gets its line here
// (test/catmerge.paws.test.js finds every `points -=` in src/).
/** @type {ReadonlyArray<{ key: string, owned: (s: Record<string, unknown>) => unknown, price: (id: string) => unknown, paid?: (s: Record<string, unknown>, id: string) => boolean }>} */
/** Get price for a den item, checking pack items if main ones don't have it */
function denItemPrice(id) {
  const item = own(DEN_ITEMS, id);
  if (item) return item.price;
  // Check den pack items (lazy load, but only when needed for merge)
  if (typeof __dirname !== 'undefined') { // Node environment only
    try {
      const pack = require('./denpacksdata.js');
      return own(pack.DENPACK_ITEMS, id)?.price;
    } catch {}
  }
  return undefined;
}

const PAID = Object.freeze([
  .../** @type {const} */ (['accessories', 'cats', 'areas']).map((list) => ({ key: 'unlocked', owned: (/** @type {Record<string, unknown>} */ s) => own(s.unlocked, list), price: (/** @type {string} */ id) => own(CATALOG[list], id)?.price })),
  { key: 'den', owned: (s) => own(s.den, 'owned'), price: denItemPrice }, // furniture, cart pieces, den packs, the Upstairs
  { key: 'moreCatSlots', owned: (s) => (s.moreCatSlots === true ? ['slots'] : []), price: () => MORE_SLOTS_PRICE },
  // a move is earned free at its earnAt fights won: only one a side holds below that was bought there
  { key: 'fightMoves', owned: (s) => s.fightMoves, price: (id) => FIGHT_MOVES.find((m) => m.id === id)?.price, paid: (s, id) => num(s.fightsWon) < (FIGHT_MOVES.find((m) => m.id === id)?.earnAt ?? 0) },
]);
const ids = (/** @type {unknown} */ v) => (Array.isArray(v) ? v : []);

// Paws: base + both changes (spending is a negative change), the price of a
// thing both devices bought since base given back once, never below zero.
function balance(L, C, B) {
  if (!B || typeof B.points !== 'number') return Math.max(num(L.points), num(C.points));
  let p = num(L.points) + num(C.points) - num(B.points);
  for (const { key, owned, price, paid = () => true } of PAID) {
    if (!Object.hasOwn(B, key)) continue;
    const had = new Set(ids(owned(B)));
    const theirs = new Set(ids(owned(C)));
    for (const id of new Set(ids(owned(L)))) {
      const cost = had.has(id) || !theirs.has(id) || !paid(L, id) || !paid(C, id) ? 0 : price(id);
      if (typeof cost === 'number' && cost > 0) p += cost;
    }
  }
  p += wishRefund(B.denWishes, L.denWishes, C.denWishes); // a wish or feast both devices paid for is charged once (counts, not ids)
  return Math.max(0, p);
}

// ---- her own cats and saved outfits: slot by slot ---------------------------

// The cloud keeps a slot both sides filled with different cats; this device's
// cat moves to a free slot, or sleeps. Returns this device's save with its cats
// re-slotted (scars and the worn custom cat follow), and the cats to merge.
// A cat the base had, unchanged, that one side no longer has was removed there
// (Dress up's "Remove other cats"): the other side lets it go instead of handing
// it back. `live` is false for a cloud with no cats list (empty or wiped), so a
// cleared cloud never empties a device.
// A cat's record and rank go with her when she sleeps (cat.stats, cat.rank) and come back when she wakes into a slot.
const withStats = (cat, rec) => (rec && !isBlank(rec) ? { ...cat, stats: rec } : cat);
// A save's per-cat map under the new slot names (a cat that went to sleep has none: hers rides on her).
const reslot = (map, rename) => {
  const out = {};
  for (const [k, v] of Object.entries(map)) {
    const to = Object.hasOwn(rename, k) ? rename[k] : k;
    if (to) out[to] = v;
  }
  return out;
};
function relocateCustom(L, C, B, live = true) {
  const cloudBy = new Map(C.customCats.map((x) => [x.id, x]));
  const baseBy = new Map((Array.isArray(B?.customCats) ? B.customCats : []).map((x) => [x.id, x]));
  const slots = T.CUSTOM_IDS.slice(0, L.moreCatSlots || C.moreCatSlots ? T.CUSTOM_MAX : T.CUSTOM_BASE);
  const taken = new Map(); // slot -> cat
  const localHas = (cc) => L.customCats.some((x) => x.id === cc.id || content(x) === content(cc));
  for (const cc of C.customCats) {
    const bc = baseBy.get(cc.id);
    if (live && bc && same(bc, cc) && !localHas(cc)) continue; // removed on this device
    taken.set(cc.id, cc);
  }
  const movers = [];
  for (const lc of L.customCats) {
    const cc = cloudBy.get(lc.id);
    const bc = baseBy.get(lc.id);
    if (!cc) { if (!(live && bc && same(bc, lc))) taken.set(lc.id, lc); } // (base had it, the cloud lost it: removed there)
    else if (same(cc, lc)) continue;
    else if (bc && same(bc, lc)) continue; // this device never changed it: the cloud's edit is the cat
    else if (bc && same(bc, cc)) taken.set(lc.id, lc); // only this device changed it
    else if (C.customCats.some((x) => content(x) === content(lc))) continue; // the cloud has her already, in another slot
    else movers.push(lc);
  }
  const rename = {};
  const sleepers = [];
  for (const m of movers) {
    const free = slots.find((id) => !taken.has(id));
    if (free) { taken.set(free, { ...m, id: free }); rename[m.id] = free; } else { sleepers.push(withRoles(withRank(withStats(m, L.catStats[m.id]), L.catRanks[m.id]), L.catRoles[m.id])); rename[m.id] = null; }
  }
  const scars = reslot(L.scars, rename);
  const catStats = reslot(L.catStats, rename);
  const catRanks = reslot(L.catRanks, rename);
  const catRoles = reslot(L.catRoles, rename);
  const custom = L.equipped.custom;
  const equipped = { ...L.equipped, custom: custom && Object.hasOwn(rename, custom) ? rename[custom] : custom };
  return { L: { ...L, scars, catStats, catRanks, catRoles, equipped }, taken, sleepers };
}

function mergeOutfits(L, C) {
  const out = [...C.outfits];
  for (const o of L.outfits) {
    if (out.some((x) => sameWear(x.wear, o.wear))) continue;
    const id = out.some((x) => x.id === o.id) ? T.OUTFIT_IDS.find((i) => !out.some((x) => x.id === i)) : o.id;
    if (id) out.push({ ...o, id });
  }
  return out.sort((a, b) => T.OUTFIT_IDS.indexOf(a.id) - T.OUTFIT_IDS.indexOf(b.id));
}

// A cat's role (catrole.js catRole): when both sides hold the same cat in a slot, her role is one
// choice (pick and stem together: the side that changed it, else the later save), her first walk
// total is the smaller (nothing she earned is lost) and the card shown is the larger.
// Read through plain keys (no import: this is a lazy chunk), and cleaned by sanitizeSave after.
const roleOf = (c) => (isObj(c) && isObj(c.catRole) ? c.catRole : null);
function withMergedRole(r, id, cat) {
  const l = r.L.customCats.find((x) => x.id === id);
  const c = r.C.customCats.find((x) => x.id === id);
  if (!l || !c || content(l) !== content(c)) return cat;
  const lr = roleOf(l); const cr = roleOf(c);
  if (!lr && !cr) return cat;
  const none = { born: 0, pick: null, stem: null, seen: 0 };
  const a = lr ?? none; const b = cr ?? none;
  const baseCat = Array.isArray(r.B?.customCats) ? r.B.customCats.find((x) => x.id === id) : undefined;
  const br = roleOf(baseCat) ?? none;
  const choice = newer({ pick: a.pick ?? null, stem: a.stem ?? null }, { pick: b.pick ?? null, stem: b.stem ?? null }, baseCat ? { pick: br.pick ?? null, stem: br.stem ?? null } : undefined, r.ctx);
  const merged = { born: Math.min(num(a.born), num(b.born)), pick: choice.pick ?? null, stem: choice.stem ?? null, seen: Math.max(num(a.seen), num(b.seen)) };
  return { ...cat, catRole: merged };
}

// ---- earned roles (catroles.js) ----------------------------------------------
// One cat's two records merged: held is a union (a role earned on either device is kept), deeds are OR-ed bits (dropped for a
// role now held), the worn role and the open quest are choices (the side that changed it, else the later save; each then
// checked against the merged held). `b` = the base's record, undefined when there is no base to tell who changed what.
function mergeRoles(l, c, b, ctx) {
  const x = cleanRoles(l); const y = cleanRoles(c);
  const held = PICK_ROLES.filter((id) => x.held.includes(id) || y.held.includes(id));
  const deeds = {};
  for (const id of PICK_ROLES) {
    const bits = (x.deeds[id] ?? 0) | (y.deeds[id] ?? 0);
    if (bits && !held.includes(id)) deeds[id] = bits;
  }
  // (with no base, a side that has no record has made no choice: the other's stands)
  const choose = (k) => (b === undefined && isDefaultRoles(x) ? y[k] : b === undefined && isDefaultRoles(y) ? x[k] : newer(x[k], y[k], b?.[k], ctx));
  const on = choose('on');
  const quest = choose('quest');
  return cleanRoles({ held, on: held.includes(on) ? on : null, quest: held.includes(quest) ? null : quest, deeds });
}
// The base's record for a cat: the default when the base has none, undefined when it has no catRoles at all.
const baseRoles = (B, id) => (isObj(B?.catRoles) ? cleanRoles(own(B.catRoles, id)) : undefined);

// ---- ranks (catranks.js) -----------------------------------------------------
// A side that has not had the starting ranks, merged with one that has (an older build wrote it, or it is from before the
// story): it gets them first, except for a ready-made cat the converted side already owns, when that side has been played.
// There the converted side's word stands: a cat bought after its conversion stays a kit.
function ranked(side, other) {
  if (side.catRanksSince || !other.catRanksSince) return side;
  const start = startingRanks(side);
  const played = other.lifetimePoints > 0 || Object.values(other.walks).some((n) => n > 0);
  if (played) {
    for (const id of other.unlocked.cats) {
      if (side.catRanks[id]) start.catRanks[id] = side.catRanks[id]; else delete start.catRanks[id];
    }
  }
  return { ...side, ...start };
}

// ---- the rules ---------------------------------------------------------------
// One rule per top-level key of a fresh save. `r` is the merge's working set:
// L, C (cleaned saves, L re-slotted), B (base or null), ctx.
const settled = (a, b, f) => (a === null || a === undefined ? b : b === null || b === undefined ? a : f(a, b));
const FIRST_RANK = ['done', 'old', 'skipped', 'part'];
const laterDate = (a, b) => (a >= b ? a : b);

export const MERGE_RULES = Object.freeze({
  version: (r) => Math.max(num(r.L.version), num(r.C.version)),
  format: (r) => Math.max(num(r.L.format), num(r.C.format)),
  changedAt: (r) => Math.max(num(r.L.changedAt), num(r.C.changedAt)), // the later change on either side
  points: (r) => balance(r.L, r.C, r.B),
  walks: (r) => perKey(r.L.walks, r.C.walks, (l, c, k) => counter(l, c, own(r.B?.walks, k))),
  unlocked: (r) => ({
    cats: union(r.L.unlocked.cats, r.C.unlocked.cats),
    accessories: union(r.L.unlocked.accessories, r.C.unlocked.accessories),
    areas: union(r.L.unlocked.areas, r.C.unlocked.areas),
  }),
  equipped: (r) => newer(r.L.equipped, r.C.equipped, r.B?.equipped, r.ctx),
  customCats: (r) => T.CUSTOM_IDS.filter((id) => r.cats.has(id)).map((id) => withMergedRole(r, id, r.cats.get(id))),
  moreCatSlots: (r) => r.L.moreCatSlots || r.C.moreCatSlots,
  outfits: (r) => mergeOutfits(r.L, r.C),
  usage: (r) => T.mergeUsage(r.L.usage, r.C.usage),
  area: (r) => newer(r.L.area, r.C.area, r.B?.area, r.ctx),
  lifetimePoints: (r) => counter(r.L.lifetimePoints, r.C.lifetimePoints, r.B?.lifetimePoints),
  bestWalk: (r) => Math.max(num(r.L.bestWalk), num(r.C.bestWalk)),
  friends: (r) => perKey(r.L.friends, r.C.friends, (l, c) => settled(l, c, (x, y) => {
    const win = y.greets > x.greets ? y : x;
    return { breed: win.breed, greets: Math.max(x.greets, y.greets), lastWalk: settled(x.lastWalk, y.lastWalk, laterDate) };
  })),
  petName: (r) => settled(r.L.petName, r.C.petName, (l, c) => (l === c ? l : newer(l, c, r.B?.petName, r.ctx))),
  journal: (r) => perKey(r.L.journal, r.C.journal, (l, c) => Math.max(num(l), num(c))),
  golden: (r) => union(r.L.golden, r.C.golden),
  streak: (r) => {
    const l = r.L.streak; const c = r.C.streak;
    if (l.last !== c.last) return (l.last ?? '') > (c.last ?? '') ? l : c;
    return l.count >= c.count ? l : c;
  },
  kitten: (r) => ({ stage: Math.max(num(r.L.kitten.stage), num(r.C.kitten.stage)) }),
  race: (r) => {
    const l = r.L.race; const c = r.C.race;
    if (l.date !== c.date) return (l.date ?? '') > (c.date ?? '') ? l : c;
    if (l.bestMs === null || c.bestMs === null) return l.bestMs === null ? c : l;
    return l.bestMs <= c.bestMs ? l : c;
  },
  // The Moon: the story only moves on (step max), cells and star pictures are unions of bits, the stamp is the side that
  // changed it (a set one beats none), each cat's best jump is the longer one.
  moon: (r) => {
    const l = r.L.moon; const c = r.C.moon;
    return {
      step: Math.max(l.step, c.step), cells: l.cells | c.cells, scope: l.scope | c.scope,
      stamp: l.stamp < 0 || l.stamp === c.stamp ? c.stamp : c.stamp < 0 ? l.stamp : newer(l.stamp, c.stamp, r.B?.moon?.stamp, r.ctx),
      jump: perKey(l.jump, c.jump, (x, y) => Math.max(num(x), num(y))), relay: l.relay | c.relay, // (the sanitiser fills the bits the station's rules imply)
    };
  },
  // The Reef: the story only moves on (step max), shells and album postcards are unions of bits (the sanitiser then makes the shells
  // at least what the step implies).
  // The Sealab and galleon bitmasks (lab, wreck) are OR-ed too; the sanitiser then fills the bits their rules imply.
  reef: (r) => ({
    step: Math.max(r.L.reef.step, r.C.reef.step), shells: r.L.reef.shells | r.C.reef.shells, album: r.L.reef.album | r.C.reef.album,
    lab: r.L.reef.lab | r.C.reef.lab, wreck: r.L.reef.wreck | r.C.reef.wreck,
  }),
  // Place jobs: the last job a place did is the local one, counts only go up (max per job), postcards are unions of bits.
  jobs: (r) => mergeJobs(r.L.jobs, r.C.jobs),
  // The new place stories: nothing earned is lost; each record's place-marker follows the side further along (src/placestory/merge.js).
  // The den cats' wishes: per cat the larger count (never lost), feasts a union; the paws of one both sides paid for are given back once (balance).
  denWishes: (r) => mergeDenWishes(r.L.denWishes, r.C.denWishes),
  placeStories: (r) => mergePlaceStories(r.L.placeStories, r.C.placeStories, r.B?.placeStories, r.ctx.cloudNewer),
  // The Crystal Cave: the story only moves on (step max), spark stones, rubbings, forge ingredients and tunes are unions of bits (the sanitiser fills the bits the circlet implies).
  crystal: (r) => ({
    step: Math.max(r.L.crystal.step, r.C.crystal.step), sparks: r.L.crystal.sparks | r.C.crystal.sparks, album: r.L.crystal.album | r.C.crystal.album,
    forge: r.L.crystal.forge | r.C.crystal.forge, songs: r.L.crystal.songs | r.C.crystal.songs, deep: r.L.crystal.deep | r.C.crystal.deep, chimes: r.L.crystal.chimes | r.C.crystal.chimes,
  }),
  // Snowville: the story only moves on (step max), the candles and the album are unions of bits (the sanitiser fills the candles the step implies).
  snowville: (r) => ({ step: Math.max(r.L.snowville.step, r.C.snowville.step), candles: r.L.snowville.candles | r.C.snowville.candles, album: r.L.snowville.album | r.C.snowville.album }),
  // The Treehouse: the story only moves on (step max), the letters and the album are unions of bits (the sanitiser fills the letters the step implies).
  treehouse: (r) => ({ step: Math.max(r.L.treehouse.step, r.C.treehouse.step), letters: r.L.treehouse.letters | r.C.treehouse.letters, album: r.L.treehouse.album | r.C.treehouse.album }),
  // The Jungle: the story only moves on (step max), the fruit and the album are unions of bits (the sanitiser fills the fruit the step implies).
  jungle: (r) => ({ step: Math.max(r.L.jungle.step, r.C.jungle.step), fruit: r.L.jungle.fruit | r.C.jungle.fruit, album: r.L.jungle.album | r.C.jungle.album }),
  den: (r) => ({
    owned: union(r.L.den.owned, r.C.den.owned),
    placed: newer(r.L.den.placed, r.C.den.placed, r.B?.den?.placed, r.ctx),
  }),
  // A side from before the trial rule (no trialRule) held each trial skill its own counter met: it stays held
  // (skill trials §6.2: err toward granting, never take a skill away). A migrated side's counter only makes a trial ready.
  skills: (r) => union(union(r.L.skills, r.C.skills), [...heldByOldRule(r.L), ...heldByOldRule(r.C)]),
  feats: (r) => perKey(r.L.feats, r.C.feats, (l, c) => Math.max(num(l), num(c))),
  duskWalks: (r) => counter(r.L.duskWalks, r.C.duskWalks, r.B?.duskWalks),
  gifts: (r) => {
    const out = [...r.L.gifts];
    for (const g of r.C.gifts) if (!out.some((x) => x.area === g.area && x.spot === g.spot)) out.push(g);
    return out;
  },
  grudges: (r) => union(r.L.grudges, r.C.grudges),
  colony: (r) => {
    const known = new Set(Object.keys(CATALOG.accessories));
    const m = T.mergeColony(r.L.colony, r.C.colony, { knownItems: known });
    return {
      ...m,
      id: r.L.colony.id ?? m.id,
      partner: r.L.colony.partner ?? m.partner,
      tradesApplied: union(r.L.colony.tradesApplied, r.C.colony.tradesApplied),
      rewarded: union(r.L.colony.rewarded, r.C.colony.rewarded),
    };
  },
  // A role moves only to a strictly earlier pick: applyMerged settles them
  // against the merged colony. Here a set verdict is kept, this device's first.
  clanRoles: (r) => perKey(r.L.clanRoles, r.C.clanRoles, (l, c) => l ?? c ?? null),
  clan: (r) => {
    const l = r.L.clan; const c = r.C.clan;
    const pick = l.name === null ? c : c.name === null || l.name === c.name ? l : newer(l, c, r.B?.clan, r.ctx);
    return { ...pick, adopted: pick.name !== null && (l.adopted || c.adopted) && (l.name === c.name || pick.adopted) };
  },
  marks: (r) => {
    const out = {};
    for (const a of T.MARK_AREAS) out[a] = [...(r.C.marks[a] ?? []), ...(r.L.marks[a] ?? [])];
    return T.sanitizeMarks(out);
  },
  retired: (r) => union(r.L.retired, r.C.retired),
  redeemed: (r) => union(r.L.redeemed, r.C.redeemed), // a union, so a gift code cannot be used twice
  visits: (r) => counter(r.L.visits, r.C.visits, r.B?.visits),
  visitPrizesSeen: (r) => Math.max(num(r.L.visitPrizesSeen), num(r.C.visitPrizesSeen)), // which prizes were shown, not a running count: both sides showing the same ones is once
  visitPrizePending: (r) => settled(r.L.visitPrizePending, r.C.visitPrizePending, (l, c) => (l === c ? l : newer(l, c, r.B?.visitPrizePending, r.ctx))),
  mapMode: (r) => newer(r.L.mapMode, r.C.mapMode, r.B?.mapMode, r.ctx),
  edition: (r) => (r.L.editionStored || r.C.editionStored ? 'legacy' : newer(r.L.edition, r.C.edition, r.B?.edition, r.ctx)), // stage 1: a Legacy side stays written as it was (progression.js)
  wordSet: (r) => newer(r.L.wordSet, r.C.wordSet, r.B?.wordSet, r.ctx),
  clanPick: (r) => {
    const l = r.L.clanPick; const c = r.C.clanPick;
    const pair = l.partnerId && c.partnerId && l.partnerId !== c.partnerId ? newer(l, c, r.B?.clanPick, r.ctx) : (l.partnerId ? l : c.partnerId ? c : l);
    return {
      mine: settled(l.mine, c.mine, (x, y) => (x === y ? x : newer(x, y, r.B?.clanPick?.mine, r.ctx))),
      partner: pair.partner, partnerId: pair.partnerId,
    };
  },
  keptOffers: (r) => union(r.L.keptOffers, r.C.keptOffers),
  tutorial: (r) => {
    const l = r.L.tutorial; const c = r.C.tutorial;
    const rank = (v) => (v === null || v === undefined ? 99 : FIRST_RANK.indexOf(v));
    const out = {
      first: rank(l.first) <= rank(c.first) ? l.first : c.first,
      camp: l.camp || c.camp,
      hints: perKey(l.hints, c.hints, (x, y) => Math.max(num(x), num(y))),
      told: num(l.told.visits) >= num(c.told.visits) ? l.told : c.told,
    };
    const guide = l.guide ?? c.guide;
    if (guide) out.guide = guide;
    if (l.gift || c.gift) out.gift = true;
    return out;
  },
  fightsWon: (r) => counter(r.L.fightsWon, r.C.fightsWon, r.B?.fightsWon),
  fightMoves: (r) => union(r.L.fightMoves, r.C.fightMoves),
  scars: (r) => perKey(r.L.scars, r.C.scars, (l, c) => {
    const x = l ?? []; const y = c ?? [];
    const sum = (a) => a.reduce((n, s) => n + s.left, 0);
    return x.length !== y.length ? (x.length > y.length ? x : y) : (sum(x) >= sum(y) ? x : y);
  }),
  scarredIntruders: (r) => union(r.L.scarredIntruders, r.C.scarredIntruders),
  // Cat stats: per cat, the larger of each growth number and the union of skills; a cat that woke from sleep brings hers.
  catStats: (r) => {
    const out = perKey(r.L.catStats, r.C.catStats, (l, c) => mergeRecords(l, c));
    for (const [id, cat] of r.cats) if (cat.stats) out[id] = mergeRecords(out[id], cat.stats);
    return out;
  },
  catStatsSince: (r) => mergeSince(r.L.catStatsSince, r.C.catStatsSince),
  // Cat ranks: per cat, the larger; a cat that woke from sleep, or sleeps on the other side, brings hers.
  catRanks: (r) => {
    const out = perKey(r.L.catRanks, r.C.catRanks, (l, c) => Math.max(num(l), num(c)));
    for (const [id, cat] of r.cats) {
      const n = Math.max(num(cat.rank), num(r.asleep.get(content(cat))));
      if (n) out[id] = Math.max(num(out[id]), n);
    }
    return out;
  },
  // Earned roles: per cat, held is a union, deeds are OR-ed, the worn role and the open quest follow the side that changed them
  // (mergeRoles); a cat that woke from sleep, or sleeps on the other side, brings hers.
  catRoles: (r) => {
    const out = {};
    for (const id of union(Object.keys(r.L.catRoles), Object.keys(r.C.catRoles))) out[id] = mergeRoles(own(r.L.catRoles, id), own(r.C.catRoles, id), baseRoles(r.B, id), r.ctx);
    for (const [id, cat] of r.cats) {
      const slept = mergeRoles(cat.roles, r.asleepRoles.get(content(cat)), undefined, r.ctx);
      if (!isDefaultRoles(slept)) out[id] = mergeRoles(out[id], slept, baseRoles(r.B, id), r.ctx);
    }
    return out;
  },
  // Either side converted is converted (ranked() gave the other its starting ranks): the earlier day.
  catRanksSince: (r) => [r.L.catRanksSince, r.C.catRanksSince].filter(Boolean).sort()[0] ?? null,
  foundWear: (r) => union(r.L.foundWear, r.C.foundWear),
  events: (r) => union(r.L.events, r.C.events),
  // Holiday pieces earned: each key's bitmask is the OR of both sides', so nothing earned on either device is lost.
  holidays: (r) => perKey(r.L.holidays, r.C.holidays, (l, c) => num(l) | num(c)),
  // The holiday errand's counter: the larger count of each key, so a find kept on either device is never lost.
  // (Winter Lights holds a map { areaId: lit thirds }: the larger of each place's, then the sanitiser caps it.)
  holidayFinds: (r) => perKey(r.L.holidayFinds, r.C.holidayFinds, (l, c) => (isObj(l) || isObj(c) ? perKey(l, c, (x, y) => Math.max(num(x), num(y))) : Math.max(num(l), num(c)))),
  sleepingCats: (r) => r.sleeping,
  // The Secret Garden: three-way against the base (a plant or gather on one side wins), the larger growth span per bed; gardenseeds.js.
  garden: (r) => mergeGarden(r.L.garden, r.C.garden, r.B && r.B.garden ? sanitizeGarden(r.B.garden) : null),
  // The monthly errand's finds (format 6): the same month is the union of both sides' finds, else the later month; monthlysave.js.
  monthly: (/** @type {{ L: Record<string, unknown>, C: Record<string, unknown> }} */ r) => mergeMonthly(sanitizeMonthly(r.L.monthly), sanitizeMonthly(r.C.monthly)),
  trialRule: (r) => Math.max(num(r.L.trialRule), num(r.C.trialRule)), // the migration marker: once run on either side, run
});

// The saved keys the merge needs a base for: counters and choices.
// (Object keys, not strings: the word tests read string literals, and `clan` is a key here.)
const BASE_WANTED = {
  points: 1, walks: 1, unlocked: 1, equipped: 1, customCats: 1, area: 1, lifetimePoints: 1, petName: 1, den: 1,
  duskWalks: 1, catRoles: 1, moon: 1, reef: 1, jobs: 1, crystal: 1, snowville: 1, treehouse: 1, jungle: 1, clan: 1, visits: 1, visitPrizesSeen: 1, visitPrizePending: 1, mapMode: 1, edition: 1, wordSet: 1, clanPick: 1, fightsWon: 1, sleepingCats: 1, placeStories: 1, garden: 1, denWishes: 1, moreCatSlots: 1, fightMoves: 1,
};
export const BASE_KEYS = Object.freeze(Object.keys(BASE_WANTED));

/** trimBase(save) -> the small copy a device keeps of the save at its last sync. */
export function trimBase(save) {
  const out = {};
  const s = isObj(save) ? save : {};
  for (const k of BASE_KEYS) if (Object.hasOwn(s, k)) out[k] = JSON.parse(JSON.stringify(s[k]));
  return out;
}

// A sync base written before the roles update still carries legacy `catRole.pick`; local and cloud are folded, so fold the base's cats too
// (a copy: the caller's base is never changed), or relocateCustom's whole-cat comparison never matches.
const foldBase = (base) => {
  const cc = Array.isArray(base.customCats) ? base.customCats : null;
  const sl = Array.isArray(base.sleepingCats) ? base.sleepingCats : null;
  if (!cc && !sl) return base;
  const out = { ...base };
  if (cc) out.customCats = foldCatRoles({}, cc.filter(isObj), () => false).customCats;
  if (sl) out.sleepingCats = sl.map((x) => (isObj(x) ? withRoles(x, undefined) : x));
  return out;
};

/**
 * mergeSaves({ local, cloud, base, now, localAt, cloudAt }) -> { save, changed }
 *   changed.local  the merged save differs from this device's
 *   changed.cloud  the merged save differs from the cloud's (it must be pushed)
 * `localAt` / `cloudAt` (ms) say which side was saved later, for choices both
 * sides changed; `localAt` defaults to `now` and `cloudAt` to 0, so this device
 * wins a tie.
 */
export function mergeSaves({ local, cloud, base = null, now = Date.now(), localAt = now, cloudAt = 0 } = /** @type {any} */ ({})) {
  const L0 = sanitizeSave(local);
  const C0 = sanitizeSave(cloud);
  const C = ranked(C0, L0);
  const B = isObj(base) ? foldBase(base) : null;
  const live = isObj(cloud) && Array.isArray(cloud.customCats);
  const { L, taken, sleepers } = relocateCustom(ranked(L0, C0), C, B, live);
  const cats = taken;
  // sleeping cats: both sides', plus any that found no slot; one wakes into a free slot
  const slots = T.CUSTOM_IDS.slice(0, L.moreCatSlots || C.moreCatSlots ? T.CUSTOM_MAX : T.CUSTOM_BASE);
  const sleeping = [];
  // a sleeper the base had that this device no longer has was removed here
  const baseSleep = Array.isArray(B?.sleepingCats) ? B.sleepingCats : [];
  const cloudSleep = C.sleepingCats.filter((s) => !(live && baseSleep.some((b) => content(b) === content(s)) && !L.sleepingCats.some((x) => content(x) === content(s))));
  // the same sleeping cat on both sides keeps the larger rank
  const asleep = new Map();
  for (const s of [...L.sleepingCats, ...C.sleepingCats, ...sleepers]) if (s.rank) asleep.set(content(s), Math.max(s.rank, asleep.get(content(s)) ?? 0));
  // and her roles are merged the same way (no base for a sleeper: the later save decides the choices)
  const ctx = { cloudNewer: L0.changedAt > 0 && C0.changedAt > 0 ? C0.changedAt > L0.changedAt : (!B && C0.changedAt > L0.changedAt) || cloudAt > localAt }; // (no base, and only the cloud ever recorded a choice: a lost save's fresh defaults never beat it)
  const asleepRoles = new Map();
  for (const s of [...L.sleepingCats, ...C.sleepingCats, ...sleepers]) if (s.roles) asleepRoles.set(content(s), mergeRoles(asleepRoles.get(content(s)), s.roles, undefined, ctx));
  for (const s of [...L.sleepingCats, ...cloudSleep, ...sleepers].map((c) => withRoles(withRank(c, asleep.get(content(c))), asleepRoles.get(content(c))))) {
    if ([...cats.values()].some((c) => content(c) === content(s)) || sleeping.some((x) => content(x) === content(s))) continue;
    const free = slots.find((id) => !cats.has(id));
    if (free) cats.set(free, { ...s, id: free }); else sleeping.push(s);
  }
  // Which side changed a choice later: the two sides' own change times when both have one (changedAt), else the cloud's save time against now.
  const cloudNewer = ctx.cloudNewer;
  const r = { L, C, B, ctx: { cloudNewer }, cats, sleeping: sleeping.slice(0, SLEEPING_MAX), asleep, asleepRoles };
  const out = {};
  for (const key of Object.keys(MERGE_RULES)) out[key] = MERGE_RULES[key](r);
  // Keys neither side's rules know (a newer build's) are carried through untouched: the later side's value; the cleaner caps them.
  for (const [side, wins] of [[L0, true], [C0, cloudNewer]]) for (const k of Object.keys(side)) if (!Object.hasOwn(MERGE_RULES, k) && (wins || !Object.hasOwn(out, k))) out[k] = side[k];
  const save = sanitizeSave(out);
  return { save, changed: { local: !sameSet(save, L0), cloud: !sameSet(save, C0) } };
}
