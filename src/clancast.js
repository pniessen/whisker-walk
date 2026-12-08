// The clan cast: who lives in each territory's camp. Pure data, DERIVED and
// never stored; it draws from no shared stream (walkRng, the strays' stream),
// only from its own seeds, `${clanId}|cast|${slot}` for the name and
// `${clanId}|coat|${slot}` for the coat, so every device computes the same cast.
//
// The slot order is fixed: slots 0-8 are the core clan (the LOW cast), 9-15 make
// the camp busier on HIGH, so a device shows a prefix and two devices on
// different tiers agree on every cat both show. Part 2's raiders are slots 4-6
// of a neighbour clan (RAIDER_SLOTS), present on every tier. Do not reorder.
//
// Imports are leaves only (structural test): nothing from progression, colony,
// discoveries, enemies or net, so a clan cat can never be fed, tamed or grudged.
import { isClanId, clanName, TRUCE_AREAS } from './clanhomes.js';
import { DISCS } from './rivalclans.js';
import { words, wordRule, rankWord, RANK_KEYS } from './wordset.js';
import { seedFromCode, mulberry32 } from './rng.js';
import { phrase } from './clanphrases.js';

/** @typedef {import('./types/clancast').CastMember} CastMember */
const K = RANK_KEYS;
export const CAST_RANKS = Object.freeze([
  K.leader, K.elder, K.kit, K.kit, K.warrior, K.warrior, K.warrior, K.apprentice, K.apprentice,
  K.deputy, K.elder, K.kit, K.kit, K.warrior, K.warrior, K.apprentice,
]);
export const CAST_CORE = 9;
export const CAST_HIGH = 16;
export const INTRUDER_SLOTS = 1;
export const MIN_LONERS_HIGH = 5;
export const RAIDER_SLOTS = Object.freeze([4, 5, 6]);

export const RANK_SCALE = Object.freeze({
  [K.leader]: 0.95, [K.deputy]: 0.9, [K.elder]: 0.85, [K.warrior]: 0.85, [K.apprentice]: 0.72, [K.kit]: 0.5,
});

// Camp-marker colours, one per clan, readable on the map's land colours.
// CliffClan's is brick (part 4 K8): unlike the other four's greens, purple
// and blue.
export const CLAN_COLOURS = Object.freeze({
  woods: '#3f7d3a', moor: '#9a6aa8', river: '#2f7fa8', pines: '#35584a', gorge: '#9c3b22',
});

// A STYLE row plus `eyes`, the preset breed whose eye colour it borrows.
const coat = (/** @type {string} */ eyes, /** @type {number} */ base, /** @type {number} */ belly, /** @type {number} */ accent, extra = {}) => Object.freeze({ eyes, base, belly, accent, scale: 1, ...extra });
/** @param {ReturnType<typeof coat>[]} r */
const rows = (...r) => Object.freeze(r);
export const CLAN_COATS = Object.freeze({
  // StormClan: browns and tabbies.
  woods: rows(
    coat('tabby', 0x8a6a45, 0xd2b98e, 0x5a4129, { stripes: true, headStripes: true }),
    coat('tabby', 0x6b4f33, 0xb99a72, 0x3e2c1c, { stripes: true }),
    coat('tabby', 0xa0703f, 0xe0c49a, 0x6d4622, { stripes: true, headStripes: true }),
    coat('tabby', 0x7a5b3a, 0xf2efe8, 0x4a3522, { stripes: true, whiteLegs: true }),
    coat('tabby', 0x7b4a2a, 0xc79a70, 0x55311b, { chin: true }),
  ),
  // GaleClan: light greys and creams.
  moor: rows(
    coat('tabby', 0xc8c4bc, 0xeeeceb, 0x9a968e),
    coat('tabby', 0xe6d6b4, 0xf6efdc, 0xc8b58e),
    coat('tabby', 0xc4bcac, 0xebe6dc, 0x8a8274, { stripes: true }),
    coat('tabby', 0xdcc49a, 0xf4ead2, 0xb39468, { stripes: true }),
    coat('tabby', 0xbcb6aa, 0xf5f5f2, 0x8e887c, { whiteLegs: true, chin: true }),
  ),
  // BrookClan: a blue-grey, a pale silver tabby, a dark slate, a grey-and-white
  // (socks and chin), and a pale smoky fluffy.
  river: rows(
    coat('siamese', 0x6f7d8c, 0xb7c0ca, 0x4e5966),
    coat('siamese', 0xb4c6e0, 0xeef1f4, 0x3a4452, { stripes: true, headStripes: true }),
    coat('siamese', 0x445268, 0x6a7a90, 0x2a3446),
    coat('siamese', 0x7a8ca4, 0xf8fafc, 0x55667c, { socks: true, chin: true }),
    coat('siamese', 0xc8dcf6, 0xf0f5fb, 0x7c8ea8, { fluffy: true }),
  ),
  // DuskClan: blacks and dark tortoiseshells.
  pines: rows(
    coat('black', 0x26262c, 0x34343c, 0x18181c),
    coat('black', 0x2e2622, 0x4a3a30, 0x9c5a2c, { patch2: 0x1a1410, patches: true }),
    coat('black', 0x33333a, 0x4a4a52, 0x202026, { fluffy: true }),
    coat('black', 0x3a2c24, 0x54443a, 0xb0682e, { patch2: 0x241a14, patches: true }),
    coat('black', 0x222228, 0x3a3a42, 0x141418, { socks: true }),
  ),
  // CliffClan: gingers, russets and white (part 4 K7). The Gorge's rock, its
  // ledges and its floor are all dull (HSL saturation 0.35 or less), so every
  // base here is bright (saturation 0.45 or more) or near white (lightness
  // 0.85 or more), and a CliffClan cat reads against the cliff.
  gorge: rows(
    coat('tabby', 0xc8682a, 0xf0d2b0, 0x8a3e16, { stripes: true, headStripes: true }),
    coat('tabby', 0xb5532a, 0xf4ece4, 0x7a3014, { whiteLegs: true, chin: true }),
    coat('tabby', 0xd9925a, 0xf6e6d0, 0xa4602c, { stripes: true }),
    coat('calico', 0xf2ece6, 0xfaf8f4, 0xc8682a, { patch2: 0x5a3a2a, patches: true }),
    coat('tabby', 0xc0401e, 0xe8c0a0, 0x7a2410, { fluffy: true }),
  ),
});

const hasCast = (/** @type {string} */ id) => isClanId(id) && Object.hasOwn(words().CLAN_CAT_PREFIXES, id) && Object.hasOwn(CLAN_COATS, id);

// A warrior-rung name: the suffix is hashed, then stepped past a doubled letter
// at the join (Peat + tail) or a book name (Mint + fur).
function warriorName(/** @type {string} */ prefix, /** @type {string} */ clanId, /** @type {number} */ slot) {
  const { WARRIOR_SUFFIXES, DENIED_NAMES } = words();
  const n = WARRIOR_SUFFIXES.length;
  let i = seedFromCode(`${clanId}|cast|${slot}`) % n;
  for (let tries = 0; tries < n; tries++, i = (i + 1) % n) {
    const suffix = WARRIOR_SUFFIXES[i];
    if (/** @type {string} */ (prefix.at(-1)).toLowerCase() === suffix[0]) continue;
    if (DENIED_NAMES.has(prefix + suffix)) continue;
    return prefix + suffix;
  }
  return prefix + WARRIOR_SUFFIXES[0]; // unreachable with the shipped words (a test pins it)
}

function nameFor(/** @type {string} */ clanId, /** @type {number} */ slot, /** @type {string} */ rank) {
  const { CLAN_CAT_PREFIXES, RANK_SUFFIX } = words();
  const prefix = /** @type {Record<string, readonly string[]>} */ (CLAN_CAT_PREFIXES)[clanId][slot];
  // A set whose cats keep one name for life: the seat's word IS the name.
  if (wordRule('storedNames')) return prefix;
  if (rank === K.kit) return prefix + RANK_SUFFIX.kit;
  if (rank === K.apprentice) return prefix + RANK_SUFFIX.apprentice;
  if (rank === K.leader) return prefix + RANK_SUFFIX.leader;
  return warriorName(prefix, clanId, slot);
}

// One cast per group PER WORD SET: the names are built from the set's words,
// so a cast made under one set is never handed out under another.
const CAST_CACHES = new WeakMap();
function castCache() {
  const set = words();
  let cache = CAST_CACHES.get(set);
  if (!cache) CAST_CACHES.set(set, cache = new Map());
  return cache;
}
const NONE = Object.freeze(/** @type {never[]} */ ([]));

export function clanCast(/** @type {string} */ clanId) {
  if (!hasCast(clanId)) return NONE;
  const cache = castCache();
  let cast = cache.get(clanId);
  if (!cast) {
    const palette = CLAN_COATS[/** @type {keyof typeof CLAN_COATS} */ (clanId)];
    cast = Object.freeze(CAST_RANKS.map((rank, slot) => {
      const style = palette[seedFromCode(`${clanId}|coat|${slot}`) % palette.length];
      const name = nameFor(clanId, slot, rank); // never a stray's name (a test pins it)
      return Object.freeze({ id: `${clanId}-${slot}`, clan: clanId, slot, rank, name, breed: style.eyes, style });
    }));
    cache.set(clanId, cast);
  }
  return cast;
}

// The cast of the camp in this territory: all sixteen, or none (old areas, the
// island, a clan with no camp disc yet). The walk shows a prefix (clanCountFor).
export function castFor(/** @type {string} */ areaId) {
  if (!isClanId(areaId) || TRUCE_AREAS.includes(areaId) || !Object.hasOwn(DISCS, areaId)) return NONE;
  return clanCast(areaId);
}

// How many of the cast the walk shows: the core nine on LOW; sixteen on HIGH,
// giving the extra slots back one for one to fed colony cats beyond five.
export function clanCountFor(/** @type {number} */ tierStrays, fedHere = 0) {
  if (!(tierStrays >= CAST_HIGH + INTRUDER_SLOTS + MIN_LONERS_HIGH)) return CAST_CORE;
  const fed = Number.isFinite(fedHere) ? fedHere : 0;
  return Math.min(CAST_HIGH, Math.max(CAST_CORE, CAST_HIGH - Math.max(0, fed - MIN_LONERS_HIGH)));
}

// Ordinary strays left after the clan and the intruder slot: tierStrays itself
// where the area has no camp, so the old areas and the den are unchanged.
export function lonersFor(/** @type {string} */ areaId, /** @type {number} */ tierStrays, fedHere = 0) {
  if (castFor(areaId).length === 0) return tierStrays;
  return Math.max(0, tierStrays - clanCountFor(tierStrays, fedHere) - INTRUDER_SLOTS);
}

// Border patrol fight (2026-11-04, ruling B1): the warrior of `clanId` out on
// border patrol this walk, one of its RAIDER_SLOTS, by `key` (walk.js passes
// the room seed on a co-walk, so both screens name the same cat, else a hash
// of the walk stamp). Null for anything without a cast.
export function borderWarriorFor(/** @type {string} */ clanId, /** @type {unknown} */ key) {
  const cast = clanCast(clanId);
  if (cast.length === 0) return null;
  const k = Number.isFinite(key) ? /** @type {number} */ (key) >>> 0 : 0;
  return cast[RAIDER_SLOTS[seedFromCode(`${clanId}|border|${k}`) % RAIDER_SLOTS.length]] ?? null;
}

// At home: the territory's clan is your pick or your sibling's. (`edition` is kept as the middle argument for the callers; not read.)
export function clanHomeFor(/** @type {string} */ areaId, /** @type {unknown} */ edition, /** @type {unknown} */ picks) {
  return castFor(areaId).length > 0 && Array.isArray(picks) && picks.includes(areaId);
}

export function tagSubFor(/** @type {Pick<CastMember, 'rank' | 'clan'>} */ member) {
  return phrase('tag.rankOfGroup', rankWord(member.rank), clanName(member.clan));
}

// The options makeNameTag takes for a cast cat: the second line, and whether
// this is the one tag that goes on top of the others (the leader's). `top` is
// decided from the rank ID, never from the displayed word, so a change of
// words cannot move it.
export function tagOptsFor(/** @type {Pick<CastMember, 'rank' | 'clan'>} */ member) {
  return { sub: tagSubFor(member), top: member.rank === RANK_KEYS.leader };
}

// Where the roaming ranks live: eight homes, for slots 4-8 then 13-15 in that
// order, so the first five are the same whether or not the extras are shown.
// Candidates come from the area's own seed (`${areaId}|roam`), never a shared
// stream, inside the middle 70% of the bounds. A candidate is kept when it and
// eight points on a 2 m circle round it are walkable, it is r + 3 or more from
// the camp's centre, and 7 m or more from every home already kept; and, so the
// wander round it (Task 3, ROAM_RADIUS) mostly stays on good ground, 12 or more
// of 16 points on its 6 m roaming circle are walkable too (the Woods' river
// bank had a home at 10/16 without this). At most 600 candidates. `isWalkable(x, z)` is the caller's (walk.js passes the clan's
// ground, keep-out and all), so this module imports no world code and stays
// pure. Deterministic for a given built map: both devices agree.
//
// Level-aware (Gorge part 4, K5): when area.ground has height (not flat), a
// point on the 2 m ring or the 6 m circle counts only if it is on the home's
// own level (ground.sameLevel), so a home on a path leg can't count the floor
// a metre below as its ring. Flat ground (or none) skips the check, so the
// shipped camps' homes are exactly as before (a test pins them).
export const ROAM_SLOTS = Object.freeze([4, 5, 6, 7, 8, 13, 14, 15]);
const ROAM_TRIES = 600;
const ROAM_SPREAD = 0.7;
const ROAM_RING = 2;
const ROAM_RING_N = 8;
const ROAM_APART = 7;
const ROAM_CAMP_GAP = 3;
export const ROAM_RADIUS = 6;
const ROAM_CIRCLE_N = 16;
const ROAM_CIRCLE_MIN = 12;

// How many of n points on the circle of radius rad round (x, z) pass ok.
function circleCount(/** @type {(x: number, z: number) => unknown} */ ok, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ rad, /** @type {number} */ n) {
  let k = 0;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    if (ok(x + Math.cos(t) * rad, z + Math.sin(t) * rad)) k++;
  }
  return k;
}

export function roamHomes(/** @type {string} */ areaId, /** @type {{ core?: import('./types/nia15d').Box, bounds?: import('./types/nia15d').Box, ground?: { flat?: boolean, sameLevel(x: number, z: number, px: number, pz: number): boolean } | null } | null | undefined} */ area, /** @type {(x: number, z: number) => unknown} */ isWalkable) {
  if (castFor(areaId).length === 0) return [];
  const { cx, cz, r } = DISCS[/** @type {keyof typeof DISCS} */ (areaId)];
  // Bigger areas: the roam homes stay on the frozen core, where they were.
  const b = area?.core ?? area?.bounds ?? { minX: -50, maxX: 50, minZ: -50, maxZ: 50 };
  const mx = (b.minX + b.maxX) / 2, hx = ((b.maxX - b.minX) / 2) * ROAM_SPREAD;
  const mz = (b.minZ + b.maxZ) / 2, hz = ((b.maxZ - b.minZ) / 2) * ROAM_SPREAD;
  const rng = mulberry32(seedFromCode(`${areaId}|roam`));
  const ok = (/** @type {number} */ x, /** @type {number} */ z) => isWalkable(x, z) === true;
  const G = area?.ground && !area.ground.flat ? area.ground : null;
  const homes = /** @type {import('./types/nia15d').Spot[]} */ ([]);
  for (let i = 0; i < ROAM_TRIES && homes.length < ROAM_SLOTS.length; i++) {
    const x = mx + (rng() * 2 - 1) * hx;
    const z = mz + (rng() * 2 - 1) * hz;
    if (Math.hypot(x - cx, z - cz) < r + ROAM_CAMP_GAP) continue;
    if (homes.some((h) => Math.hypot(h.x - x, h.z - z) < ROAM_APART)) continue;
    if (!ok(x, z)) continue;
    const here = G ? (/** @type {number} */ px, /** @type {number} */ pz) => ok(px, pz) && G.sameLevel(x, z, px, pz) : ok;
    if (circleCount(here, x, z, ROAM_RING, ROAM_RING_N) < ROAM_RING_N) continue;
    if (circleCount(here, x, z, ROAM_RADIUS, ROAM_CIRCLE_N) < ROAM_CIRCLE_MIN) continue;
    homes.push({ x, z });
  }
  return homes;
}
