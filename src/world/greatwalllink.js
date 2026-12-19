// THE GREAT WALL (slice 3): the one thing the walk's life and the lazy story chunk share: how the beacons stand. The life sets it when it is built and clears it when it is disposed; the story
// (src/placestory/greatwall/) only reads it. Pure (no THREE import), so the story chunk takes nothing of the life with it. Nothing here is saved.
/** @typedef {{ lit(): number, litList(): boolean[] }} WallHandle */
/** @type {{ wall: WallHandle | null }} */
const link = { wall: null };
export const setWall = (/** @type {WallHandle | null} */ w) => { link.wall = w; };
/** Clears the handle only if it is still this one (a new walk's life may have set its own already). */
export const clearWall = (/** @type {WallHandle} */ w) => { if (link.wall === w) link.wall = null; };
export const getWall = () => link.wall;
