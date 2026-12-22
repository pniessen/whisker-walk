// Where each World Tour stop stands on the atlas page. Pure data: one spot per stop, no names (the names come from words.js).
// A stop is on the world map (`map: 'world'`, placed by longitude and latitude) or on the Europe inset (`map: 'europe'`, placed by
// hand in the inset's own units, because five of our places lie close together and every one of them has to be a separate tap).

export const WORLD_VIEW = Object.freeze({ w: 1000, h: 420 });
export const EUROPE_VIEW = Object.freeze({ w: 320, h: 330 });

/** The world map's projection: longitude and latitude to the map's units. @param {number} lon @param {number} lat */
export function worldXY(lon, lat) {
  return { x: ((lon + 180) / 360) * WORLD_VIEW.w, y: ((84 - lat) / 142) * WORLD_VIEW.h };
}

/** @typedef {{ map: 'world' | 'europe', x: number, y: number, side?: 'l' | 'r' }} Spot */

/** @type {Readonly<Record<string, Spot>>} */
export const SPOTS = Object.freeze({
  terraces: { map: 'world', ...worldXY(-73, -12) },
  greatwall: { map: 'world', ...worldXY(115.6, 40.4) },
  castlehill: { map: 'europe', x: 76, y: 50, side: 'r' },
  canallock: { map: 'europe', x: 86, y: 100, side: 'r' },
  clockbend: { map: 'europe', x: 108, y: 154, side: 'r' },
  paris: { map: 'europe', x: 152, y: 196, side: 'r' },
  polder: { map: 'europe', x: 190, y: 124, side: 'r' },
  silverleaf: { map: 'europe', x: 268, y: 292, side: 'l' },
});

/** Where the world map points at its Europe inset. */
export const EUROPE_MARK = Object.freeze(worldXY(12, 50));
