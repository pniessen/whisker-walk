// The Secret Garden's save entry and its rules (PR 2: plant, water and grow). Pure and DOM-free; progression.js
// sanitises with it, catmerge.js merges with it, the garden's life (world/garden.js) acts through it.
//
// state.garden = { seeds: { <kind>: count }, beds: [ null | { kind, planted: 'YYYY-MM-DD', watered: 'YYYY-MM-DD' } x4 ] }
//
// Growth is by calendar days and never punishing: a bed grows on the days it has been watered, a bed left dry just WAITS
// where it was (it never wilts, shrinks or dies), and watering it again carries on from there. The dry days are forgiven
// by moving `planted` forward when she waters (see waterBed), so the stage is a pure function of the two dates and today.
// Seeds are found on outdoor walks (rollSeed): about one walk in three, a packet of one of four kinds.

export const SEED_KINDS = Object.freeze(['sunflower', 'foxglove', 'rose', 'moonbloom']);
export const SEED_NAMES = Object.freeze({ sunflower: 'sunflower', foxglove: 'foxglove', rose: 'rose', moonbloom: 'moonbloom' });
// Days of watering from seed to bloom, per kind (days, not minutes).
export const GROW_DAYS = Object.freeze({ sunflower: 4, foxglove: 5, rose: 6, moonbloom: 5 });
export const BED_COUNT = 4;
export const SEEDS_MAX = 99;
// The places a packet can turn up: the outdoor ones (not the den, the house, the garden, the sea or the stars).
export const SEED_PLACES = Object.freeze(['neighborhood', 'park', 'seaside', 'docks', 'woods', 'river', 'moor', 'pines', 'gorge', 'farm', 'fair', 'treehouse', 'lighthouse', 'greenhouse', 'jungle', 'snowville']);

const YMD = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 86400000;
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
/** @param {unknown} s */
const validDay = (s) => typeof s === 'string' && YMD.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
export const dayNumber = (/** @type {string} */ s) => Math.round(Date.parse(`${s}T00:00:00Z`) / DAY);
export const dayAdd = (/** @type {string} */ s, /** @type {number} */ n) => new Date((dayNumber(s) + n) * DAY).toISOString().slice(0, 10);

/** @typedef {{ kind: string, planted: string, watered: string }} Bed */
/** @typedef {{ seeds: Record<string, number>, beds: (Bed | null)[] }} Garden */

/** @returns {Garden} */
export const emptyGarden = () => ({ seeds: {}, beds: Array.from({ length: BED_COUNT }, () => null) });

/** @param {unknown} v @param {string} limit the latest day a date may hold (tomorrow, for a clock a little ahead) @returns {Bed | null} */
function cleanBed(v, limit) {
  if (!isObj(v)) return null;
  const o = /** @type {Record<string, unknown>} */ (v);
  if (typeof o.kind !== 'string' || !SEED_KINDS.includes(o.kind) || !validDay(o.planted)) return null;
  // A date far ahead (bad cloud data, a clock set forward) is held at the limit, so the bed is kept and cannot stick.
  const cap = (/** @type {string} */ d) => (dayNumber(d) > dayNumber(limit) ? limit : d);
  const planted = cap(/** @type {string} */ (o.planted));
  const watered = validDay(o.watered) && dayNumber(/** @type {string} */ (o.watered)) >= dayNumber(planted) ? cap(/** @type {string} */ (o.watered)) : planted;
  return { kind: o.kind, planted, watered };
}

/** Repairs anything read from a save or the wire. @param {unknown} v @param {string} [today] the device's day (tests pass one) @returns {Garden} */
export function sanitizeGarden(v, today = new Date().toISOString().slice(0, 10)) {
  const limit = dayAdd(today, 1);
  const out = emptyGarden();
  if (!isObj(v)) return out;
  const o = /** @type {Record<string, unknown>} */ (v);
  if (isObj(o.seeds)) {
    const s = /** @type {Record<string, unknown>} */ (o.seeds);
    for (const k of SEED_KINDS) {
      const n = s[k];
      if (typeof n === 'number' && Number.isFinite(n) && n >= 1) out.seeds[k] = Math.min(SEEDS_MAX, Math.floor(n));
    }
  }
  if (Array.isArray(o.beds)) for (let i = 0; i < BED_COUNT; i++) out.beds[i] = cleanBed(o.beds[i], limit);
  return out;
}

const sameBed = (/** @type {Bed | null | undefined} */ x, /** @type {Bed | null | undefined} */ y) => (!x || !y ? !x && !y : x.kind === y.kind && x.planted === y.planted && x.watered === y.watered);
/** The same bed grown on two devices: the earlier planting and the later watering, so it is never behind either side (the larger growth span; it may be a little generous, never short). @param {Bed} a @param {Bed} b @returns {Bed} */
function mergeGrown(a, b) {
  return { kind: a.kind, planted: a.planted <= b.planted ? a.planted : b.planted, watered: a.watered >= b.watered ? a.watered : b.watered };
}
/**
 * One bed's two sides, with the bed as it was at the last sync (`base`: undefined when there is no base, null when it was empty).
 * Returns the bed and the kind of a seed to give back (planted on both devices, only one bed kept), or null.
 * @param {Bed | null} a @param {Bed | null} b @param {Bed | null | undefined} base @returns {[Bed | null, string | null]}
 */
function mergeBed(a, b, base) {
  if (sameBed(a, b)) return [a, a && base === null ? a.kind : null]; // (planted alike on both devices: one seed back)
  if (base !== undefined) {
    if (sameBed(a, base)) return [b, null]; // only the other side changed it (planted, watered or gathered)
    if (sameBed(b, base)) return [a, null];
  }
  if (!a || !b) {
    const left = /** @type {Bed} */ (a ?? b);
    // An empty side is a gather only when the base shows this very planting; a bed planted anew since the base is kept.
    if (base && base.kind === left.kind && base.planted === left.planted) return [null, null];
    return [left, null];
  }
  if (a.kind === b.kind) return [mergeGrown(a, b), base === null ? a.kind : null]; // planted on both: one seed back
  const key = (/** @type {Bed} */ x) => `${x.watered}|${x.planted}|${x.kind}`; // a total order, so both devices pick the same bed
  const [win, lose] = key(a) >= key(b) ? [a, b] : [b, a];
  return [win, base !== undefined ? lose.kind : null];
}

/**
 * Two devices' gardens. `base` is the garden at the last sync (null or undefined when there is none).
 * With a base, seeds and beds merge by what each side changed (a plant, a gather or a watering on one side wins over an
 * unchanged other side); without one, the most seeds of each kind and the bed further along. A bed grown on both keeps the
 * larger growth span. A bed only one side has is never dropped unless the base shows it was gathered. Same either way round.
 * @param {Garden} l @param {Garden} c @param {Garden | null} [base] @returns {Garden}
 */
export function mergeGarden(l, c, base) {
  const out = emptyGarden();
  /** @type {Record<string, number>} */ const back = {};
  for (let i = 0; i < BED_COUNT; i++) {
    const [bed, give] = mergeBed(l.beds[i], c.beds[i], base ? base.beds[i] : undefined);
    out.beds[i] = bed;
    if (give) back[give] = (back[give] ?? 0) + 1;
  }
  for (const k of SEED_KINDS) {
    const lk = l.seeds[k] ?? 0; const ck = c.seeds[k] ?? 0;
    // With a base: what the base had, plus what each side added (a find, a gather) or used (a plant); a seed planted on both is given back.
    const n = base ? Math.max(0, lk + ck - (base.seeds[k] ?? 0) + (back[k] ?? 0)) : Math.max(lk, ck);
    if (n) out.seeds[k] = Math.min(SEEDS_MAX, n);
  }
  return out;
}

/** Days of growth a bed has had by `today`: it grows on watered days and waits when dry. @param {Bed} bed @param {string} today */
export function growthDays(bed, today) {
  const sinceSeed = Math.max(0, dayNumber(today) - dayNumber(bed.planted));
  const wateredSpan = dayNumber(bed.watered) - dayNumber(bed.planted) + 1;
  return Math.min(sinceSeed, wateredSpan);
}
/** 0 seed, 1 sprout, 2 bud, 3 bloom. @param {Bed} bed @param {string} today */
export function stageOf(bed, today) {
  const g = growthDays(bed, today);
  const need = GROW_DAYS[bed.kind];
  return g >= need ? 3 : g >= Math.ceil(need * 0.6) ? 2 : g >= 1 ? 1 : 0;
}
/** Does the bed want water today? A bloom does not. @param {Bed} bed @param {string} today */
export const isThirsty = (bed, today) => bed.watered !== today && stageOf(bed, today) < 3;

/** The kind she plants next: the first she has seeds of. @param {Garden} g */
export const nextSeed = (g) => SEED_KINDS.find((k) => (g.seeds[k] ?? 0) > 0) ?? null;

/** Plants into an empty bed. Returns the kind planted, or null. @param {Garden} g @param {number} i @param {string} today */
export function plantBed(g, i, today) {
  if (!Number.isInteger(i) || i < 0 || i >= BED_COUNT || g.beds[i] || !validDay(today)) return null;
  const kind = nextSeed(g);
  if (!kind) return null;
  g.seeds[kind] -= 1;
  if (g.seeds[kind] <= 0) delete g.seeds[kind];
  g.beds[i] = { kind, planted: today, watered: today };
  return kind;
}
/** Waters a bed that is thirsty: the dry days since the last watering are forgiven (planted moves on). @param {Garden} g @param {number} i @param {string} today */
export function waterBed(g, i, today) {
  const bed = Number.isInteger(i) ? g.beds[i] : null;
  if (!bed || !validDay(today) || dayNumber(today) < dayNumber(bed.watered) || !isThirsty(bed, today)) return false;
  const dry = dayNumber(today) - dayNumber(bed.watered) - 1;
  if (dry > 0) bed.planted = dayAdd(bed.planted, dry);
  bed.watered = today;
  return true;
}
/** Gathers a bloom: the bed is empty again and she keeps two seeds of its kind. Returns the kind, or null. @param {Garden} g @param {number} i @param {string} today */
export function gatherBed(g, i, today) {
  const bed = Number.isInteger(i) ? g.beds[i] : null;
  if (!bed || !validDay(today) || stageOf(bed, today) < 3) return null;
  g.beds[i] = null;
  g.seeds[bed.kind] = Math.min(SEEDS_MAX, (g.seeds[bed.kind] ?? 0) + 2);
  return bed.kind;
}

const hash = (s) => [...s].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 17);
/** The seed packet an outdoor walk turns up, or null: about one walk in three. Same inputs, same answer. @param {string} areaId @param {string} today @param {number} walkNo */
export function rollSeed(areaId, today, walkNo) {
  if (!SEED_PLACES.includes(areaId)) return null;
  const h = hash(`seed|${areaId}|${today}|${walkNo}`);
  if (h % 3 !== 0) return null;
  return SEED_KINDS[(h >>> 4) % SEED_KINDS.length];
}
/** Adds a found packet (capped). Returns the kind, or null when the walk found none. @param {Garden} g */
export function takeFind(g, kind) {
  if (!kind) return null;
  g.seeds[kind] = Math.min(SEEDS_MAX, (g.seeds[kind] ?? 0) + 1);
  return kind;
}

/** The garden's part of the progression api, kept out of progression.js: the packet a walk found (told once) and the three things she does in a bed. @param {() => Garden} get @param {() => void} save */
export function createGardenApi(get, save) {
  let lastSeed = /** @type {string | null} */ (null);
  return {
    /** Rolls the walk's packet into the garden (outdoor walks only). @param {string} areaId @param {number} walkNo */
    found(areaId, walkNo) { lastSeed = takeFind(get(), rollSeed(areaId, new Date().toISOString().slice(0, 10), walkNo)); },
    /** The line for the summary, once. @returns {string[]} */
    takeSeedFind() { const k = lastSeed; lastSeed = null; return k ? [`You found a ${k} seed packet! It might like somewhere cosy.`] : []; },
    /** @param {'plant' | 'water' | 'gather'} act @param {number} i @param {string} today @returns {string | boolean | null} */
    gardenAct(act, i, today) {
      const g = get();
      const out = act === 'plant' ? plantBed(g, i, today) : act === 'water' ? waterBed(g, i, today) : gatherBed(g, i, today);
      if (out) save();
      return out;
    },
  };
}
