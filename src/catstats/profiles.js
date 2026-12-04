// Starting profiles (spec 4 and 15.6): six stats in stars, every cat 12.5 in all. Pure.
import { STAT_IDS, STAR_MIN, total } from './stats.js';

// Pace (src/game/walk.js: 2.2 + breed speed x 0.8) as a smooth curve of Speed stars: 1 star is a breed speed of 1.2,
// 3 stars is 2.8, so a preset's day-one pace is exactly today's (test/catstats/profiles.test.js pins every one).
const SPEED_AT_1 = 1.2;
const SPEED_PER_STAR = 0.8;
/** @param {number} stars @returns {number} the old breed `speed` value */
export const breedSpeedOf = (stars) => SPEED_AT_1 + (stars - 1) * SPEED_PER_STAR;
/** @param {number} breedSpeed @returns {number} */
export const speedStarsOf = (breedSpeed) => 1 + (breedSpeed - SPEED_AT_1) / SPEED_PER_STAR;
/** @param {number} stars @returns {number} the walking pace Speed stars give */
export const paceOf = (stars) => 2.2 + breedSpeedOf(stars) * 0.8;

/** @param {number[]} v @returns {Readonly<Record<string, number>>} */
const prof = (v) => Object.freeze(Object.fromEntries(STAT_IDS.map((s, i) => [s, v[i]])));

// [speed, agility, stealth, senses, courage, heart]. Shop breeds follow spec 4's table; the half star of looks-gift
// (15.6) sits on the strongest stat that is not Speed (Speed is pinned by pace). Courage 3 or more is the dog and
// stray-swat immunity the Fearless and Steady breeds have today (15.3).
/** @type {Readonly<Record<string, Readonly<Record<string, number>>>>} */
export const PRESET_PROFILES = Object.freeze({
  siamese: prof([3, 3.5, 1, 2, 2, 1]),
  persian: prof([1, 1, 3.5, 2, 2, 3]),
  mainecoon: prof([1.75, 1.5, 1, 1.75, 3.5, 3]),
  black: prof([2, 2, 3, 1, 3.5, 1]),
  calico: prof([2.375, 3.5, 1, 3, 1, 1.625]),
  tabby: prof([2, 2, 2, 3.5, 2, 1]),
  // DRAFT: owner checks. Written to suit each cat's pace, sense of smell and perk in src/cat/brain.js.
  zeetoo: prof([2.125, 1.5, 2, 4, 1.875, 1]), // DRAFT: owner checks (a tabby's nose, sniff range 9: the keenest)
  robbie: prof([2.5, 3.5, 1, 2.5, 1, 2]), // DRAFT: owner checks (a pouncer, quick and distracted)
  d2: prof([1.875, 1.5, 1.5, 1.625, 3.5, 2.5]), // DRAFT: owner checks (steady: dog-proof, kind)
  ribbonkit: prof([2.75, 3.5, 1, 3, 1, 1.25]), // DRAFT: owner checks (the calico kitten: quick, curious)
  digit: prof([2.875, 3.5, 1, 1.625, 2.5, 1]), // DRAFT: owner checks (a chaser: the fastest family cat)
  hagrid: prof([2, 2, 2, 2, 2, 2.5]), // DRAFT: owner checks (even, the one with the hens: a little heart)
});

// ---- made cats (spec 15.6) ------------------------------------------------
const PERSONALITY_STAT = Object.freeze({ chaser: 'speed', pouncer: 'agility', napper: 'stealth', keenNose: 'senses', fearless: 'courage', steady: 'heart' });
const OPPOSITE = Object.freeze({ speed: 'stealth', stealth: 'speed', agility: 'heart', heart: 'agility', senses: 'courage', courage: 'senses' });
export const SMALL_SIZE = 0.95;
export const LARGE_SIZE = 1.05;
const START_MAX = 4;
export const GIFT = 0.5;
export const TOTAL = 12.5;

/** @typedef {{ size?: unknown, fur?: unknown, scar?: unknown, eyes?: unknown, coat?: unknown, pattern?: unknown }} LookLike */
/** @param {LookLike | null | undefined} look @returns {[string, string]} [stat gained, stat lost] */
function bodyOf(look) {
  const size = typeof look?.size === 'number' ? look.size : 1;
  if (size <= SMALL_SIZE) return ['agility', 'courage'];
  if (size >= LARGE_SIZE) return ['courage', 'agility'];
  return look?.fur === 'short' ? ['speed', 'heart'] : ['heart', 'speed'];
}

// The one +half star: the first match wins (a scar, eyes, coat, patches); no match goes to Heart.
/** @param {LookLike | null | undefined} look @returns {string} */
export function giftStat(look) {
  if (look?.scar) return 'courage';
  const eyes = look?.eyes;
  if (eyes === 'gold' || eyes === 'copper') return 'courage';
  if (eyes === 'green') return 'senses';
  if (eyes === 'blue') return 'stealth';
  if (look?.coat === 'ginger') return 'courage';
  if (look?.coat === 'black') return 'stealth';
  if (look?.pattern === 'patches') return 'senses';
  return 'heart';
}

// A made cat's starting profile from her personality choice (chaser, pouncer, ...) and her look. Everyone starts
// at 2, personality and body each give +1 and take 1, then 1-4 clamps; a point made or lost by clamping is taken from the strongest or
// given to the weakest untouched stat so the total stays 12; the looks gift adds the half.
/** @param {unknown} personality @param {LookLike | null | undefined} look @returns {Record<string, number>} */
export function madeCatProfile(personality, look) {
  /** @type {Record<string, number>} */
  const p = Object.fromEntries(STAT_IDS.map((s) => [s, 2]));
  const main = typeof personality === 'string' && Object.hasOwn(PERSONALITY_STAT, personality) ? PERSONALITY_STAT[/** @type {keyof typeof PERSONALITY_STAT} */ (personality)] : 'senses';
  p[main] += 1; p[OPPOSITE[/** @type {keyof typeof OPPOSITE} */ (main)]] -= 1;
  const [up, down] = bodyOf(look);
  p[up] += 1; p[down] -= 1;
  const touched = new Set([main, OPPOSITE[/** @type {keyof typeof OPPOSITE} */ (main)], up, down]); // (the rest are the 'spread evenly' stats)
  for (const s of STAT_IDS) {
    if (p[s] < STAR_MIN) p[s] = STAR_MIN;
    if (p[s] > START_MAX) p[s] = START_MAX;
  }
  while (total(p) > 12 + 1e-9) { // a stat lifted to 1 made a point out of nothing: the strongest takes it back
    const pool = STAT_IDS.filter((s) => !touched.has(s) && p[s] > STAR_MIN);
    const high = pool.reduce((a, s) => (p[s] > p[a] ? s : a), pool[0]);
    p[high] -= 1;
  }
  while (total(p) < 12 - 1e-9) { // a stat pulled down to 4 lost one: the lowest gets it
    const pool = STAT_IDS.filter((s) => !touched.has(s) && p[s] < START_MAX);
    const low = pool.reduce((a, s) => (p[s] < p[a] ? s : a), pool[0]);
    p[low] += 1;
  }
  p[giftStat(look)] += GIFT;
  return p;
}

// The starting profile of a cat by id: a preset's own, or a made cat's from her personality and look. Null when
// the id is neither.
/** @param {string} id @param {ReadonlyArray<{ id: string, personality: string, look: LookLike }>} [customCats] @returns {Record<string, number> | null} */
export function startProfile(id, customCats = []) {
  const mine = customCats.find((c) => c.id === id);
  if (mine) return madeCatProfile(mine.personality, mine.look);
  return typeof id === 'string' && Object.hasOwn(PRESET_PROFILES, id) ? { ...PRESET_PROFILES[id] } : null;
}
