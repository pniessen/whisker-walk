// Place ids reserved in the save (format 11, docs/save-format.md), before their worlds are on the map: the save keeps their walk count, story record
// (STORY_PLACE_IDS), unlock and jobs "last" through a load and a merge, so putting one on the map (scripts/newworld.mjs --promote) changes nothing in the save.
// An id is added here only as a save-format step. Start-up code: keep it tiny.
export const RESERVED_PLACE_IDS = Object.freeze(['hollow', 'bonebrook', 'lakefen']);
