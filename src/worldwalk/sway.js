// What already moves on the map while nobody touches it: the cat's own breathing and tail, and the gold "where next" gem. The
// loop draws only when something moved, so these ask for a picture about 15 times a second, as the map always has; under
// reduced motion, or with neither on the map, nothing is asked and nothing is drawn. (The motion slice's own pacer replaces
// this: drop the one line in index.js that adds it.)

const EVERY_S = 0.066;

/**
 * @param {{ scene: () => ({ catObject?: { userData?: { parts?: unknown } } | null, cueShown?: boolean } | null), reduced: () => boolean }} o
 * @returns {import('./features.js').Feature}
 */
export function createSway({ scene, reduced }) {
  let last = -Infinity;
  return {
    tick(_dt, t) {
      const s = scene();
      if (reduced() || !(s?.catObject?.userData?.parts || s?.cueShown)) return false;
      if (t - last < EVERY_S && t >= last) return false;
      last = t;
      return true;
    },
  };
}
