// Den style packs: which pack rows have their art. The shop offers only those (src/ui/denshop.js), so a pack can go on
// while its pieces are still being made. There is no hand-kept list: a piece is drawn when it has a builder in
// PACK_DEN_BUILDERS (spread into world/den.js's BUILDERS), a paper or floor when world/denstyles.js has its palette.
// ADD A PACK PIECE'S BUILDER HERE and it appears in the shop by itself.
import { PAPERS, FLOORS } from './denstyles.js';

/** @typedef {(spot: import('../types/save.js').DenSpot) => { mesh: import('three').Object3D }} PieceBuilder */

/** id -> builder, the same shape as world/den.js's own. Empty until the pieces' art lands (design slices 4 to 7).
 * @type {Readonly<Record<string, PieceBuilder>>} */
export const PACK_DEN_BUILDERS = Object.freeze({});

/** True for every row outside the packs. @param {string} id @param {import('../types/save.js').DenItem | null | undefined} item */
export function isDrawn(id, item) {
  if (!item?.pack) return true;
  return Object.hasOwn(item.surface === 'wall' ? PAPERS : item.surface === 'floor' ? FLOORS : PACK_DEN_BUILDERS, id);
}
