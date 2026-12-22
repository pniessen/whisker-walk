// Landscape signposts (?landscape=1 only; slice 4 of the landscape map). Each row: [world, neighbour, x, z, faces].
// Every row was found by scanning the world's edge on the side where the neighbour lies on the map, and kept only
// where test/landscape.gates.test.js's rules hold (test/helpers/gaterules.js). Pairs not listed keep today's gates.
// A data module with no THREE import; gateways.js loads it lazily, so start-up does not grow.
import { placeAt } from './mapregions.js';

/** @type {readonly (readonly [string, string, number, number, string])[]} */
export const LANDSCAPE_ROWS = Object.freeze([
  ['granite', 'hillpath', -32, 35, 'south'],
  ['hillpath', 'granite', -4, -62, 'north'],
  ['hillpath', 'bonebrook', -3, 62, 'south'],
  ['bonebrook', 'hillpath', 15.5, -29, 'north'],
  ['souk', 'canyon', -17, -9, 'west'],
  ['canyon', 'souk', 52, 0, 'east'],
  ['canyon', 'sunreed', 0, 32, 'south'],
  ['sunreed', 'canyon', -1.5, -35, 'north'],
  ['savanna', 'wattle', -52, 52, 'south'],
  ['wattle', 'savanna', -40.5, -37, 'north'],
  ['bamboo', 'floatingmarket', 0, 30, 'south'],
  ['floatingmarket', 'bamboo', 12.5, -21, 'north'],
  ['floatingmarket', 'cenote', 33, -12, 'east'],
  ['cenote', 'floatingmarket', -42, 0, 'west'],
  ['alpine', 'kettle', -2, -37.1, 'north'],
  ['kettle', 'alpine', 0, 39, 'south'],
  ['granite', 'scottishhighlands', -32, -35, 'north'],
  ['scottishhighlands', 'granite', -3.5, 34, 'south'],
  ['hillpath', 'templegarden', -27, 5, 'west'],
  ['templegarden', 'hillpath', 29, 9.5, 'east'],
  ['arches', 'redrockdesert', -40, 37, 'south'],
  ['redrockdesert', 'arches', 0, -117, 'north'],
]);

/** The side of `from`'s world that faces `to` on the map (the larger of the two map distances; north is up). */
export function sideToward(/** @type {string} */ from, /** @type {string} */ to) {
  const [x1, y1] = placeAt(from), [x2, y2] = placeAt(to), dx = x2 - x1, dy = y2 - y1;
  return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'east' : 'west') : (dy > 0 ? 'south' : 'north');
}

/** @typedef {{ id: string, gateway: string, x: number, z: number, faces: string, to: string, twin: string, look: string }} Row */
/** One end as gatewayEnd takes it. */
const rowOf = (/** @type {readonly [string, string, number, number, string]} */ [from, to, x, z, faces]) => ({
  id: `${from}-${to}`, gateway: [from, to].sort().join('-'), x, z, faces, to, twin: `${to}-${from}`, look: 'signpost',
});

/**
 * Today's table with the landscape signposts laid over it: a pair whose two present gates already stand on the right sides
 * is kept as it is; any other listed pair is replaced at both ends. `make` is gateways.js's gatewayEnd.
 */
export function mergeLandscape(/** @type {Record<string, readonly any[]>} */ base, /** @type {(r: Row) => any} */ make) {
  /** @type {Record<string, any[]>} */
  const out = {};
  for (const k of Object.keys(base)) out[k] = [...base[k]];
  const has = (/** @type {string} */ a, /** @type {string} */ b) => (out[a] ?? []).find((e) => e.to === b);
  for (let i = 0; i < LANDSCAPE_ROWS.length; i += 2) {
    const [a, b] = [LANDSCAPE_ROWS[i], LANDSCAPE_ROWS[i + 1]];
    const ea = has(a[0], a[1]), eb = has(b[0], b[1]);
    if (ea && eb && ea.faces === sideToward(a[0], a[1]) && eb.faces === sideToward(b[0], b[1])) continue;
    for (const r of [a, b]) {
      out[r[0]] = (out[r[0]] ?? []).filter((e) => e.to !== r[1]);
      out[r[0]].push(make(rowOf(r)));
    }
  }
  return out;
}
