// The held arrow keys of the world map, with the two small waits that let two keys mean a diagonal (pure: no DOM).
// At a place she waits GRACE after the first arrow before she sets off, so a second key pressed with it counts; and when a
// diagonal is let go one key at a time, the diagonal holds for GRACE, so the key that lingers does not steer her away.
export const GRACE = 0.13; // seconds

export function createArrows() {
  /** @type {Set<string>} */ const held = new Set();
  /** @type {Set<string>} */ let early = new Set(); // every key that was down while she waited
  /** @type {Set<string>} */ let both = new Set(); // the diagonal being let go
  let wait = 0, waited = 0, linger = 0;
  return {
    has: (/** @type {string} */ key) => held.has(key),
    press(/** @type {string} */ key, /** @type {boolean} */ atPlace) {
      if (held.has(key)) return;
      if (!held.size && atPlace) { wait = GRACE; waited = 0; early = new Set(); }
      held.add(key);
      if (wait > 0) early.add(key);
      linger = 0;
    },
    release(/** @type {string} */ key) {
      if (!wait && held.size === 2 && held.has(key)) { both = new Set(held); linger = GRACE; }
      held.delete(key);
    },
    clear() { held.clear(); wait = 0; linger = 0; },
    /** The keys that count in this frame of dt seconds, and the seconds of walking they stand for. */
    frame(/** @type {number} */ dt) {
      if (wait > 0) {
        // a tap shorter than the wait still moves her: for as long as it was held
        if (!held.size) { wait = 0; return { keys: early, secs: Math.max(waited, 1 / 60) }; }
        wait -= dt; waited += dt;
        if (wait > 1e-9) return { keys: /** @type {Set<string>} */ (new Set()), secs: dt };
        wait = 0;
      }
      if (linger > 0 && held.size === 1) { linger -= dt; return { keys: both, secs: dt }; }
      linger = 0;
      return { keys: held, secs: dt };
    },
  };
}
