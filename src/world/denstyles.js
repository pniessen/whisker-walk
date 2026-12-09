// The den's four style palettes (den style packs, slice 2): colours and pattern numbers only, read by dencosy.js's wallpaper
// builder and by restyleDen below. No new mesh, no new draw, the same triangles: a style swaps the colours of the one papered
// mesh and the colour of the one floor. `null` (no style) is the shipped look. Lazy: the den's world chunk only.
import { STYLE_SPOT } from '../denpacks.js';
import { DEN_ITEMS } from '../den.js';

/** @typedef {{ wain: number, paper: number, stripe: number, leaf: number, bud: number, stripeW: number, pitch: number, sprigs: boolean }} Paper */

/** @type {Paper} the shipped look: sage wainscot, cream paper with stripes and sprigs */
export const SHIPPED_PAPER = Object.freeze({ wain: 0xa9b28a, paper: 0xe6d6bc, stripe: 0xd9c6a6, leaf: 0x9aa77a, bud: 0xc98a7a, stripeW: 0.12, pitch: 0.36, sprigs: true });
export const SHIPPED_FLOOR = 0x9a7048;

/** wallpaper row id -> its palette (a wide plank stripe, wide sea stripes, a night sky with gold stars, fine bamboo lines) */
export const PAPERS = Object.freeze(/** @type {Record<string, Paper>} */ ({
  cabwall: { wain: 0x6b4a30, paper: 0xd2ad7c, stripe: 0xb98d58, leaf: 0x5f7a45, bud: 0xa8483a, stripeW: 0.3, pitch: 0.34, sprigs: true },
  seawall: { wain: 0x4f86a3, paper: 0xf1efe4, stripe: 0x8cc3d8, leaf: 0x6aa6bd, bud: 0xe8a898, stripeW: 0.18, pitch: 0.36, sprigs: true },
  starwall: { wain: 0x1b2146, paper: 0x2c3566, stripe: 0x363f78, leaf: 0xf6d76b, bud: 0xcdd8ff, stripeW: 0.06, pitch: 0.24, sprigs: true },
  teawall: { wain: 0x5d7a46, paper: 0xece5cb, stripe: 0xd3dfb0, leaf: 0x7da35f, bud: 0xf0a3b4, stripeW: 0.05, pitch: 0.24, sprigs: true },
}));
/** floor row id -> the board colour */
export const FLOORS = Object.freeze(/** @type {Record<string, number>} */ ({ cabfloor: 0x7a4f2c, seafloor: 0xc6ae86, starfloor: 0x2b2d4f, teafloor: 0xb6a368 }));

/** @param {Record<string, string> | undefined} placed the den's placed record @returns {{ paper: Paper, floor: number }} */
export function styleOf(placed) {
  const w = placed?.[STYLE_SPOT.wall];
  const f = placed?.[STYLE_SPOT.floor];
  const known = (/** @type {unknown} */ id, /** @type {'wall' | 'floor'} */ surface) => typeof id === 'string' && Object.hasOwn(DEN_ITEMS, id) && DEN_ITEMS[id].surface === surface;
  return {
    paper: known(w, 'wall') && Object.hasOwn(PAPERS, /** @type {string} */ (w)) ? PAPERS[/** @type {string} */ (w)] : SHIPPED_PAPER,
    floor: known(f, 'floor') && Object.hasOwn(FLOORS, /** @type {string} */ (f)) ? FLOORS[/** @type {string} */ (f)] : SHIPPED_FLOOR,
  };
}
