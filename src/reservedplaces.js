// Place ids the save keeps for the new-world ladder before their worlds are on the map (save format 13, docs/save-format.md).
// The save sanitiser and merge accept each one wherever they accept a place id, so a build without the world never drops it, and
// putting a world on the map needs no further format step. Nothing here is shown: no catalog row, map place, menu entry or switch.
// Never remove an id (a save may hold it), also after its world is built. A new id is a new format step. No imports: start-up code.
export const RESERVED_PLACE_IDS = Object.freeze([
  'hollow', 'bonebrook', 'lake', 'fen', 'lakefen', 'venice', 'canal', 'skyreach', 'savanna', 'dunes',
  'greatwall', 'terraces', 'paris', 'clockbend', 'canyon', 'hillpath', 'polder', 'fjord', 'sunreed', 'windisle',
]);
