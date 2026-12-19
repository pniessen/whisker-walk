// Places on the world map that a ?switch keeps off until its release pass (Skyreach, ?skyreach=1). They are NOT in LAYOUT, STREET_PLACES or the land
// tables: the map model (worldmap.js) adds them only when the catalog row is shown (edition.js areaShown), so with the switch off every table, the
// 3-D land (terrain.js, geography.js read LAYOUT) and every picture of the map are exactly as before. Skyreach floats in the sky over the hills, as the Moon does,
// and its way in is a beam of cloud rising from the Treehouse village. Pure data: no imports.
export const FLAG_R = 84; // the same footprint as every place (worldmap.js PLACE_R, which a test holds equal)
export const FLAG_PLACES = Object.freeze([
  Object.freeze({ id: 'skyreach', areaId: 'skyreach', x: 940, y: -135, r: FLAG_R }),
]);
export const FLAG_LAND = /** @type {Record<string, string>} */ (Object.freeze({ skyreach: '#dfe9f5' })); // cloud white (the map's land colour for it; the icon is STREET_ICON's in ui/territorymap.js)
export const FLAG_IDS = Object.freeze(FLAG_PLACES.map((p) => p.id));
// The way up: from the Treehouse village's roof to the cloud island, one cubic in map units (the Moon's beam is the same kind of line).
export const SKY_BEAM = /** @type {[number, number][]} */ (Object.freeze([[1085, 28], [1050, -10], [1010, -50], [975, -68]].map((p) => Object.freeze(p))));
export const SKY_BEAM_FROM = 'treehouse';
export const SKY_H = 6; // how high the cloud island floats (scene units; the Moon's is 7)
