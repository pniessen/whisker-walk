// The clan territories: the older playtester's own map, as data, and the model the
// home screen's territory map draws. Pure: no DOM, no THREE, nothing written
// to the save. Coordinates are board units on a 1000 x 700 board, simplified
// from her drawing; keep them as she placed them.
//
// A 'built' territory is a walkable area (areaId names its CATALOG.areas
// entry). Every territory listed is built now; the model and the map still
// know 'soon' (drawn, not walkable yet) and 'later' (unexplored) for the next
// one drawn before it is walkable.
import { words } from './wordset.js';
import { padText, padFix } from './tvseam.js';
import { placeName } from './edition.js';
import { castFor, CLAN_COLOURS } from './clancast.js';
import { picksOf, isClanId } from './clanhomes.js';
import { areaOffer } from './areaoffer.js';

/** @typedef {Partial<import('./types/save.js').State> | null | undefined} PlaceSave */
/** @typedef {typeof import('./progcatalogue.js').CATALOG} Catalog */
/** @typedef {{ id: string, areaId: string, name: string, status: string }} Place */

// Land colours, one per territory: Twolegplace's rooftops, the Woods' green,
// heather on the Moor, marsh, dark pines, grey rock for the Gorge. The home-screen
// map paints them and a border post's cloth band wears the neighbour's.
export const LAND = Object.freeze({ town: '#d9a57e', woods: '#8fbf74', moor: '#c9a9c6', river: '#a8cf9c', pines: '#6e9d78', gorge: '#b5a48d' });

export const BOARD = Object.freeze({ w: 1000, h: 700 });

/** @template T @param {T[]} list @returns {readonly Readonly<T>[]} */
const freezeAll = (list) => Object.freeze(list.map((t) => Object.freeze(t)));

// Twolegplace is the Neighborhood under its Clan Edition name; the name is
// read from the word set in use (wordset.js) each time it is asked for, so
// the borrowed word lives only in the word file and follows the set.
export const TERRITORIES = freezeAll([
  { id: 'town', areaId: 'neighborhood', get name() { return words().PLACE_WORDS.town; }, x: 843, y: 566, r: 110, status: 'built' },
  { id: 'woods', areaId: 'woods', name: 'The Woods', x: 565, y: 500, r: 170, status: 'built' },
  { id: 'moor', areaId: 'moor', name: 'The Moor', x: 620, y: 161, r: 165, status: 'built' },
  { id: 'river', areaId: 'river', name: 'The River and Marshes', x: 232, y: 488, r: 160, status: 'built' },
  { id: 'pines', areaId: 'pines', name: 'The Pines and Swamp', x: 308, y: 199, r: 150, status: 'built' },
  { id: 'gorge', areaId: 'gorge', name: 'The Gorge', x: 815, y: 353, r: 80, status: 'built' },
]);

// Where each clan's camp is drawn on the board, inside its region, placed the
// way the camp sits on that territory's walkable map (world north is board
// north): the Woods' north glade facing the Moor, the River's meadow by the
// bank, the Moor's heath on its north edge (nudged west of the name), the
// Pines' swamp side of the south edge, west of the spawn, the Gorge's Wide
// Ledge below the cliff face (live check: under the name, which sits higher
// than the region's centre so the "mine" ring clears it).
export const CAMP_AT = Object.freeze({
  woods: Object.freeze([575, 400]),
  river: Object.freeze([244, 470]),
  moor: Object.freeze([540, 95]),
  pines: Object.freeze([236, 288]),
  gorge: Object.freeze([845, 405]),
});

/** @param {[number, number][]} list @returns {readonly (readonly [number, number])[]} */
const pts = (list) => Object.freeze(list.map((p) => Object.freeze(p)));

export const LAKE = pts([[397, 370], [402, 281], [405, 241], [416, 220], [431, 209], [452, 207], [472, 209], [495, 220], [507, 237], [522, 327], [517, 352], [469, 415], [450, 426], [429, 425], [400, 408]]);
// The island is walked as part of the Pines (owner's decision 1), so its star
// is the Pines' way in and takes the Pines' state.
// Its name is the set's own place word where the set has one (as the town's
// is, above), and 'The island' otherwise.
export const ISLAND = Object.freeze({
  id: 'island', areaId: 'pines', get name() { return words().PLACE_WORDS.island ?? 'The island'; }, status: 'built',
  outline: pts([[437, 307], [444, 297], [456, 291], [476, 289], [485, 309], [478, 321], [464, 329], [449, 329], [440, 320]]),
});
export const STAR = Object.freeze({ x: 455, y: 314 });
export const POND = Object.freeze({ x: 380, y: 463, r: 22 });
export const RIVER = pts([[143, 376], [183, 374], [195, 394], [295, 393], [275, 451], [320, 453], [339, 437], [362, 447], [402, 462], [425, 442], [446, 442], [461, 430], [544, 424], [559, 435], [579, 434], [598, 410], [623, 406], [636, 384], [630, 374], [644, 338], [642, 304], [614, 280], [634, 226], [631, 206], [614, 199], [555, 205], [504, 178], [455, 196]]);
export const PATHS = Object.freeze({
  short: pts([[737, 551], [716, 538], [712, 512]]),
  north: pts([[717, 518], [730, 440], [721, 366], [737, 322], [747, 236], [771, 178]]),
  long: pts([[738, 554], [720, 560], [667, 624], [529, 663], [377, 639], [322, 614]]),
});
export const BRIDGE = pts([[395, 232], [444, 297]]);

/** @param {unknown} obj @param {PropertyKey} k @returns {boolean} */
const has = (obj, k) => !!obj && typeof obj === 'object' && Object.prototype.hasOwnProperty.call(obj, k);
/** @param {unknown} v @returns {number} */
const count = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

// A leading "The " reads lower-case mid-sentence ("explore the Old Docks").
// A name that starts a line or a card's title keeps its capital.
/** @param {unknown} name @returns {string} */
export function lower(name) {
  return typeof name === 'string' ? name.replace(/^The /, 'the ') : '';
}

// The one wording for a place that opens after walks somewhere else
// ("opens after you explore the Woods 2 times · 1/2"; a border post puts
// "🔒 The River and Marshes" in front of it). The world map, its pop-up card,
// Legacy's picture cards and the border posts all use it, so they agree.
/** @param {{ area: string, walks: number }} req @param {number} have @param {string | undefined} edition @param {Catalog} catalog @returns {string} */
export function opensAfterLine(req, have, edition, catalog) {
  const times = req.walks === 1 ? 'once' : `${req.walks} times`;
  return `opens after you explore ${lower(placeName(req.area, edition, catalog) || req.area)} ${times} · ${have}/${req.walks}`;
}

// The same wait in one short line, for a label on the world map
// ("explore Twolegplace 2 more times"); the pop-up card keeps the full line.
/** @param {{ area: string, walks: number }} req @param {number} have @param {string | undefined} edition @param {Catalog} catalog @returns {string} */
export function shortLockLine(req, have, edition, catalog) {
  const k = req.walks - have;
  const times = k === 1 ? 'once more' : `${k} more times`;
  return `explore ${lower(placeName(req.area, edition, catalog) || req.area)} ${times}`;
}

/** @type {Record<string, string> & { soon: string, later: string }} */
const SOON_LINE = { soon: 'coming soon', later: 'unexplored' };

// The line of a place she can go to, and of a free one that is open: a
// touch screen says tap, a desktop click. Exported for Legacy's picture cards.
/** @param {boolean} touch @returns {string} */
export const goHereLine = (touch) => (touch ? 'tap to go here' : padText(padFix('click to go here')));
/** @param {boolean} touch @returns {string} */
const exploreLine = (touch) => (touch ? 'Tap to explore' : padText(padFix('Click to explore')));

// What one place shows for this save, from its areaId: owned, selected
// (today's place), locked, canOpen, price and the line under its name. Gate
// and price are the save's offer (areaoffer.js), so a kept Seaside reads as
// the card says. Ownership mirrors progression.isUnlocked/canBuy, read from
// the save only. An area the catalog does not have is 'coming soon'.
// touch: the device is a touch screen (the caller's to know; this stays
// device-free), for the words "tap" or "click".
/** @param {PlaceSave} state @param {Catalog} catalog @param {string} areaId */
export function placeState(state, catalog, areaId, /** @type {{ touch?: boolean }} */ { touch = false } = {}) {
  const offer = areaOffer(state, catalog, areaId);
  if (!offer) return { owned: false, selected: false, locked: false, canOpen: false, price: 0, line: SOON_LINE.soon, mapLine: SOON_LINE.soon };
  const areas = catalog.areas;
  const unlocked = state?.unlocked && typeof state.unlocked === 'object' ? state.unlocked : /** @type {{ areas?: unknown }} */ ({});
  const ownedAreas = Array.isArray(unlocked.areas) ? unlocked.areas : [];
  const walks = state?.walks && typeof state.walks === 'object' ? state.walks : {};
  const area = typeof state?.area === 'string' && has(areas, state.area) ? state.area : Object.keys(areas)[0];
  const points = count(state?.points);
  const { requires: req, price } = offer;
  const owned = ownedAreas.includes(areaId);
  const selected = area === areaId;
  const have = req ? count(walks[req.area]) : 0;
  const locked = !owned && !!req && have < req.walks;
  const canOpen = !owned && !locked && points >= price;
  // (a locked place says so even as today's place: only an odd old save
  // can have one, and its card offers no Go here)
  let line;
  let mapLine;
  if (locked) { line = opensAfterLine(req, have, state?.edition, catalog); mapLine = shortLockLine(req, have, state?.edition, catalog); }
  else if (selected) line = 'you’re going here';
  else if (owned) line = goHereLine(touch);
  else if (price === 0) line = exploreLine(touch);
  else if (canOpen) line = `Open for ${price} 🐾`;
  else line = `${price} 🐾 — keep exploring!`;
  return { owned, selected, locked, canOpen, price, line, mapLine: mapLine ?? line };
}

// What the map shows for this save.
// touch: as placeState's.
/** @param {PlaceSave} state @param {Catalog} catalog */
export function territoryMapModel(state, catalog, /** @type {{ touch?: boolean }} */ { touch = false } = {}) {
  const edition = state?.edition;
  const areas = catalog.areas;

  // A place's state, from its areaId. The island asks through its areaId, so
  // it carries the Pines' state.
  /** @param {Place} t */
  const stateOf = (t) => {
    if (t.status !== 'built' || !has(areas, t.areaId)) {
      return { owned: false, selected: false, locked: false, canOpen: false, price: 0, line: SOON_LINE[t.status] ?? SOON_LINE.soon, mapLine: SOON_LINE[t.status] ?? SOON_LINE.soon };
    }
    return placeState(state, catalog, t.areaId, { touch });
  };

  // The camp mark, for a region whose territory has a clan.
  const picks = picksOf(state);
  // picksOf drops a missing own pick, so a partner-only save reads [partner]:
  // take "mine" from the pick itself, then the sibling's is the other one.
  const mine = isClanId(state?.clanPick?.mine) ? state?.clanPick?.mine ?? null : null;
  const sibling = picks.find((p) => p !== mine) ?? null;
  /** @param {Place} t */
  const campOf = (t) => {
    const id = /** @type {keyof typeof CAMP_AT} */ (t.id); // (has() checks it below)
    if (!has(CAMP_AT, t.id) || !castFor(t.id).length) return null;
    const [x, y] = CAMP_AT[id];
    return { x, y, color: CLAN_COLOURS[id], mine: mine === t.id, ally: sibling === t.id && mine !== t.id };
  };

  const regions = TERRITORIES.map((t) => {
    const base = { id: t.id, name: t.name, areaId: t.areaId, x: t.x, y: t.y, r: t.r, status: t.status };
    const st = stateOf(t);
    const builtHere = t.status === 'built' && has(areas, t.areaId);
    return { ...base, camp: campOf(t), ...(builtHere ? { name: placeName(t.areaId, edition, catalog) || t.name } : {}), ...st };
  });

  return { regions, island: { ...ISLAND, ...stateOf(ISLAND) }, star: STAR, lake: LAKE, pond: POND, river: RIVER, paths: PATHS, bridge: BRIDGE };
}
