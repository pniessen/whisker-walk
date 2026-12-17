// A place's record as the journal pages and the story cards read it: a record holding only `seen` (a cut scene watched before the
// story began) is no record at all, so the pages and cards are the same as before she began (cutscenes design, section 3.1).
// Lazy only (the journal and the cards are lazy chunks), so it stays out of save.js, which is start-up code.
import { storyBegun } from './save.js';

/** @param {import('../types/placestory.js').PlaceStoryRecord | undefined} r @returns {import('../types/placestory.js').PlaceStoryRecord | undefined} */
export const begunOrNone = (r) => (r && r.seen && !storyBegun(r) && ![...(r.best ?? []), ...(r.time ?? []), ...(r.slot ?? [])].some(Boolean) ? undefined : r);
