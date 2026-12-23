// Couch play in the Old House: what pushes cat two. The walk's live colliders hold the ledge guards for where CAT ONE stands (houseguards.js: circles
// have no height, so only the set of her own height may be in the list). Cat two up on the bookcase while cat one is on the floor needs a list of its
// own: the walk's rows without her guards, and cat two's guards after them. Copied only when the walk's rows change (the secret bookcase swings).
import { createLedgeGuards } from './houseguards.js';

/** @typedef {{ x: number, z: number, r: number, guard?: boolean }} Row */
export function createTwoWalls(/** @type {Row[]} */ live, /** @type {{ y(x: number, z: number): number }} */ floor) {
  const list = /** @type {Row[]} */ ([]);
  const guards = createLedgeGuards(list, floor);
  let size = 0; // rows of the walk's own at the front of `list`
  function same() {
    let n = 0;
    for (let i = 0; i < live.length; i++) if (!live[i].guard && live[i] !== list[n++]) return false;
    return n === size;
  }
  /** The colliders for a cat at `p`, its paws at p.y. */
  return function wallsFor(/** @type {{ x: number, y: number, z: number }} */ p) {
    if (!same()) {
      guards.dispose();
      list.length = 0;
      for (const c of live) if (!c.guard) list.push(c);
      size = list.length;
    }
    guards.update(p);
    return list;
  };
}
