// Small helpers shared by the market, neighborhood, fair and house drivers.
export const rec = (h, place) => h.progression.state.placeStories?.[place] ?? { step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0] };
// stand a little short of a thing, on the side she comes from, so that it can be seen
export const near = (h, to, d = 0.8) => h.shortOf(to, h.at, d);
// wait for a condition (the game's clock may run slow), never throwing
export const waitFor = async (h, fn, what, ms = 30000) => { try { await h.until(fn, what, ms); return true; } catch { h.note(`waited in vain for ${what}`); return false; } };
export const held = (h) => h.S().carry?.mouth.held?.id ?? null;
// before loading a page again: drop the "this walk was interrupted" note (game/walkresume.js), so the next Explore is a new walk
export function forgetWalk(h) {
  const w = h.win(), KEY = 'whisker-walk-resume', set = w.Storage.prototype.setItem;
  w.Storage.prototype.setItem = function (k, v) { if (k !== KEY) set.call(this, k, v); };
  w.localStorage.removeItem(KEY);
}
