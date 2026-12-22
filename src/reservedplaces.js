// Place ids the save keeps for the new-world ladder before their worlds are on the map (save formats 13 and 14, docs/save-format.md): the save keeps their walk
// count, story record (STORY_PLACE_IDS), unlock and jobs "last" through a load and a merge, so putting one on the map (scripts/newworld.mjs --promote) changes
// nothing in the save. Nothing here is shown: no catalog row, map place, menu entry or switch. Never remove an id (a save may hold it), also after its world is
// built. A new id is a new format step. No imports: start-up code, keep it tiny.
export const RESERVED_PLACE_IDS = Object.freeze([
  'hollow', 'bonebrook', 'lakefen', // format 13
  'lake', 'fen', 'venice', 'canal', 'skyreach', 'savanna', 'dunes', 'greatwall', 'terraces', 'paris', 'clockbend', 'canyon', 'hillpath', 'polder', 'fjord', 'sunreed', 'windisle', // format 14
  'redrock', 'granite', // format 17
  'alpine', 'arches', 'wattle', 'bamboo', 'canallock', 'chimneyvale', 'castlehill', 'cenote', 'floatingmarket', 'kettle', 'silverleaf', 'lavender', 'souk', 'kettlequay', 'nightmarket', // format 19
  'aurora', // format 20
  'piratecove', 'tinytown', 'redwoodfog', 'railwayhalt', 'templegarden', 'redrockdesert', 'himalayantrail', 'scottishhighlands', 'desertsouthwest', // format 21
  'starobservatory', 'mangroveboardwalk', 'steppe', 'tidepoolcove', 'tumbleford', // format 22
  'scentmeadow', // format 23
]);
