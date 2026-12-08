// The Upstairs' words (paw sink B), in both word sets. A lazy file: the den's Upstairs door and the landing and the
// Playroom import it, never start-up. Where the family's set has its own name for a room, it is made from that set's
// rank words (the Apprentices' Den, the Elders' Den), so the family's words stay in the family's tables; the everyday
// set says the Playroom, the Sun Porch and the Loft (the design's table, owner's decision 3a). test/allwords.test.js
// reads every line in both sets.
import { seriesMode, rankWord, SERIES_ON, RANK_KEYS } from './wordset.js';

const cap = (/** @type {string} */ s) => s.charAt(0).toUpperCase() + s.slice(1);
const family = () => seriesMode() === SERIES_ON;
/** @param {string} rank */
const rankDen = (rank) => `the ${rankWord(rank).split(' ').map(cap).join(' ')}s' Den`;
const n = (/** @type {unknown} */ v) => Math.max(0, Math.floor(Number(v) || 0)).toLocaleString('en-GB');

/** @type {Record<string, (...a: unknown[]) => string>} */
export const UPSTAIRS_LINES = Object.freeze({
  // the three rooms, in door order
  room1: () => (family() ? rankDen(RANK_KEYS.apprentice) : 'the Playroom'),
  room2: () => (family() ? 'the Nursery' : 'the Sun Porch'),
  room3: () => (family() ? rankDen(RANK_KEYS.elder) : 'the Loft'),
  upstairs: () => 'Upstairs',
  den: () => 'Your Den',
  // the jar on a shut door: her paws against the price
  jar: (have, price) => `${n(Math.min(Number(have) || 0, Number(price) || 0))} / ${n(price)} 🐾`,
  open: () => 'Come in!',
  soon: () => 'Coming soon',
  // the prompt at a door she can buy, and its card
  ask: (room, price) => `E — open ${room} for ${n(price)} 🐾`,
  buyName: (room) => `the door to ${room}`,
  opened: (room) => `${cap(String(room))} is yours! Walk in through the door.`,
  // the den shop's labels for the room's six spots (seen from the door, facing the back wall)
  spotA: () => 'Upstairs, back left',
  spotB: () => 'Upstairs, back middle',
  spotC: () => 'Upstairs, back right',
  spotD: () => 'Upstairs, left wall',
  spotE: () => 'Upstairs, right wall',
  spotF: () => 'Upstairs, the middle',
});

/** @param {string} key @param {...unknown} args */
export const upWord = (key, ...args) => (Object.hasOwn(UPSTAIRS_LINES, key) ? UPSTAIRS_LINES[key](...args) : key);
