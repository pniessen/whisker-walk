// Name ideas for a new cat: a short row of friendly names and a "more ideas" chip.
// Loaded lazily (a dynamic import from dressingroomview.js), so it is not start-up.
// DOM-free. No save field: a chosen idea is just the cat's name.
import { validPetName } from '../net.js';
import { words, wordRule } from '../wordset.js';

export const IDEA_COUNT = 6;

// 60 everyday cat names; each is letters only, 2 to 16 long, and passes validPetName.
export const EVERYDAY_NAMES = Object.freeze([
  'Biscuit', 'Pumpkin', 'Mochi', 'Pebble', 'Nutmeg', 'Marmalade', 'Whiskers', 'Muffin', 'Clover', 'Sprout',
  'Cocoa', 'Peaches', 'Pepper', 'Ziggy', 'Waffles', 'Maple', 'Button', 'Cinnamon', 'Noodle', 'Tumble',
  'Sunny', 'Oreo', 'Bean', 'Honey', 'Truffle', 'Pancake', 'Smudge', 'Poppy', 'Ginger', 'Midnight',
  'Luna', 'Willow', 'Toffee', 'Dusty', 'Bubbles', 'Fudge', 'Comet', 'Jelly', 'Marshmallow', 'Olive',
  'Pickle', 'Rosie', 'Shadow', 'Snowball', 'Teddy', 'Velvet', 'Zephyr', 'Acorn', 'Ember', 'Fuzzy',
  'Hazel', 'Ivy', 'Juniper', 'Kiwi', 'Lemon', 'Mittens', 'Nibbles', 'Pip', 'Ripley', 'Tiger',
]);

// Warrior-style first halves, used only when the set in use gives an apprentice a name ending.
const WILD = ['Fern', 'Moss', 'Bramble', 'Ash', 'Willow', 'Hazel', 'Dawn', 'Sorrel', 'Birch', 'Heather',
  'Lark', 'Misty', 'Frost', 'Ivy', 'Rowan', 'Thistle', 'Dapple', 'Swift', 'Amber', 'Cloud', 'Spark', 'Reed'];

/** @param {number} n */
const hash = (n) => {
  let h = Math.imul(n + 1, 2654435761);
  h ^= h >>> 15;
  return h >>> 0;
};

/** The whole pool for the set in use, minus names already worn by the player's cats. */
export function namePool(taken = /** @type {string[]} */ ([])) {
  const used = new Set(taken.map((t) => String(t).trim().toLowerCase()));
  let pool = [...EVERYDAY_NAMES];
  const suffix = words().RANK_SUFFIX?.apprentice;
  if (!wordRule('storedNames') && typeof suffix === 'string' && suffix) {
    // series on: mostly warrior-style (nature word + the apprentice ending), a few everyday ones
    pool = [...WILD.map((p) => p + suffix), ...pool.filter((_, i) => i % 3 === 0)];
  }
  return pool.filter((n) => validPetName(n) && !used.has(n.toLowerCase()));
}

/** Round `round` of ideas: IDEA_COUNT names; a new round shows different ones (wraps around the pool). */
export function nameIdeas({ taken = /** @type {string[]} */ ([]), round = 0, count = IDEA_COUNT } = {}) {
  const pool = namePool(taken);
  if (pool.length === 0) return [];
  const order = pool.map((n, i) => ({ n, k: hash(i * 7 + 3) })).sort((a, b) => a.k - b.k).map((x) => x.n); // a fixed shuffle
  /** @type {string[]} */
  const out = [];
  for (let i = 0; i < Math.min(count, order.length); i++) out.push(order[(round * count + i) % order.length]);
  return out;
}
