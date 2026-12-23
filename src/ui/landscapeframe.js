// The landscape map's frame (slice 2 of docs/superpowers/plans/2026-12-21-landscape-map.md): where each model place stands,
// each region's box, and the three zoom tiers worked out from the map's box, not fixed numbers (spec section 8, Phone).
// Pure; lazy (reached from ui/mappan.js in the sheet kit only), so start-up does not carry src/mapregions.js.
import { FRAME, PLACES, REGION_IDS, TOUR_IDS, placesIn } from '../mapregions.js';

/** @typedef {{ x: number, y: number, w: number, h: number }} View */
/** @typedef {{ w: number, h: number }} Box */

// The pan's limits: the frame, the sea round the land included, plus a strip of sea below it so the whole-map view keeps the
// southern captions (Drylands, Jungle) clear of the hint bar at the bottom of the map.
export const LS_SOUTH_SEA = 420;
export const LS_WORLD = Object.freeze({ x: FRAME.x, y: FRAME.y, w: FRAME.w, h: FRAME.h + LS_SOUTH_SEA });
// A place's tap circle: half the least spacing (184), so two never overlap; 180 units is 44 px at 0.245 px a unit.
export const LS_HIT_R = 90;
// Her board's lake, island, river, pond and bridge (src/territories.js) move as one group with the Woods, River and Pines
// (spec section 8): x + 1380, y * 0.78 + 995 puts them between the four, the island's star 180 from the Pines and the Woods.
export const BOARD_FIT = Object.freeze({ dx: 1380, ky: 0.78, dy: 995 });
export const STAR_HIT_R = 88;
/** @param {readonly number[]} p @returns {[number, number]} */
export const fitBoard = ([x, y]) => [x + BOARD_FIT.dx, y * BOARD_FIT.ky + BOARD_FIT.dy];
// The family build's own house (spec section 4), by the Market Square. Not counted in the 61.
const EXTRA = Object.freeze({ family: Object.freeze(['home', 2050, 1850]) });

/** The map spot of a model place by its area id, or null (a World Tour stop, an unknown id). @param {string} areaId @returns {[number, number] | null} */
export function spotOf(areaId) {
  const row = Object.hasOwn(PLACES, areaId) ? PLACES[areaId] : Object.hasOwn(EXTRA, areaId) ? /** @type {Record<string, readonly [string, number, number]>} */ (/** @type {unknown} */ (EXTRA))[areaId] : null;
  return row ? [row[1], row[2]] : null;
}
/** @param {string} areaId */
export const isTourStop = (areaId) => TOUR_IDS.includes(areaId);
/** The region of a model place, by its area id (the family house is home's). @param {string} areaId @returns {string | null} */
export const regionAt = (areaId) => (Object.hasOwn(PLACES, areaId) ? PLACES[areaId][0] : areaId === 'family' ? 'home' : null);

// Room round a region's places for their names: a name is about 420 units wide at most and sits beside or under its dot.
const PAD_X = 230;
const PAD_Y = 170;
/** A region's box: all its places (built or not, so the box never jumps), padded for their names. @param {string} region @returns {View} */
export function regionBox(region) {
  const ids = placesIn(region);
  if (!ids.length) return { ...LS_WORLD };
  const xs = ids.map((id) => PLACES[id][1]);
  const ys = ids.map((id) => PLACES[id][2]);
  const x0 = Math.min(...xs) - PAD_X, y0 = Math.min(...ys) - PAD_Y;
  return { x: x0, y: y0, w: Math.max(...xs) + PAD_X - x0, h: Math.max(...ys) + PAD_Y - y0 };
}
export const LAND_REGIONS = Object.freeze(REGION_IDS.filter((r) => r !== 'sky'));

/** Screen px per unit that fits `v` in `box`. @param {View} v @param {Box} box */
const fit = (v, box) => Math.min(box.w / v.w, box.h / v.h);
/** The world tier: the whole frame in the box. @param {Box} box */
export const lsWorldScale = (box) => fit(LS_WORLD, box);
/**
 * The land tier: the largest region fills the box, so every region does (one region a phone screen), but never so far out
 * that a place's tap circle is under 44 px, and always a clear step in from the world tier.
 * @param {Box} box @param {number} minScale
 */
export function lsLandScale(box, minScale) {
  const regions = Math.min(...LAND_REGIONS.map((r) => fit(regionBox(r), box)));
  return Math.max(regions, minScale, lsWorldScale(box) * 1.6);
}

const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.min(Math.max(v, lo), hi);
/** A view of scale `s` centred on [cx, cy], kept inside the world as far as it can be. @param {Box} box @param {number} s @param {number} cx @param {number} cy @returns {View} */
export function viewAt(box, s, cx, cy) {
  const w = box.w / s, h = box.h / s, W = LS_WORLD;
  const x = w >= W.w ? W.x + (W.w - w) / 2 : clamp(cx - w / 2, W.x, W.x + W.w - w);
  const y = h >= W.h ? W.y + (W.h - h) / 2 : clamp(cy - h / 2, W.y, W.y + W.h - h);
  return { x, y, w, h };
}
/** A region at the land tier. @param {string} region @param {Box} box @param {number} minScale */
export function regionView(region, box, minScale) {
  const b = regionBox(region);
  return viewAt(box, lsLandScale(box, minScale), b.x + b.w / 2, b.y + b.h / 2);
}
/**
 * The view the map opens with: today's place's region at the land tier, moved as little as needed to keep the place itself
 * well inside (spec: the map still opens round today's place).
 * @param {Box} box @param {[number, number]} focus @param {string | null} region @param {number} minScale
 */
export function lsStartView(box, focus, region, minScale) {
  const s = lsLandScale(box, minScale);
  const b = regionBox(region && region !== 'sky' ? region : 'home');
  const v = viewAt(box, s, b.x + b.w / 2, b.y + b.h / 2);
  const m = Math.min(v.w, v.h) * 0.18;
  const cx = clamp(v.x + v.w / 2, focus[0] - v.w / 2 + m, focus[0] + v.w / 2 - m);
  const cy = clamp(v.y + v.h / 2, focus[1] - v.h / 2 + m, focus[1] + v.h / 2 - m);
  return viewAt(box, s, cx, cy);
}
