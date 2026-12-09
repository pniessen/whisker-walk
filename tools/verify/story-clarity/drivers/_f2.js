// Helpers of the park, docks, roofs, lighthouse and seaside drivers.
export const rec = (h, place) => h.progression.state.placeStories?.[place] ?? { step: 0, done: 0, flags: 0, keeps: 0, slot: [0, 0, 0, 0] };
export const obj = (h, name) => h.S().scene.getObjectByName(name);
export const xz = (p) => ({ x: p.x, z: p.z });
export const heldId = (h) => h.S().carry?.mouth.held?.id ?? null;
export const holds = (h, tail) => !!heldId(h)?.endsWith(tail);

// wait for the game; a timeout is noted, not thrown (the pictures go on)
export async function waitFor(h, fn, what, ms = 20000) {
  try { await h.until(fn, what, ms); return true; } catch { h.note(`waited in vain for ${what}`); return false; }
}

// Another walk of the same story (the save carries on). Pictures: the first seconds with the card, then the card closed.
export async function* walkAgain(h, tag, { place, url, early = 1200, label = 'a later walk: as she arrives' } = {}) {
  // a reload mid-walk would be taken up again as "welcome back": the walk's note is dropped, so this is a new walk
  const w = h.win(), set = w.Storage.prototype.setItem;
  w.Storage.prototype.setItem = function (k, v) { if (k !== 'whisker-walk-resume') set.call(this, k, v); };
  w.localStorage.removeItem('whisker-walk-resume');
  w.location.href = 'about:blank';
  await h.until(() => !h.ww(), 'the old page gone', 10000);
  await h.load({ place, url });
  await h.explore();
  await h.sleep(early);
  yield h.shot(`arrive-${tag}`, 'top', label);
  await h.sleep(2200);
  h.closeCards();
  await h.sleep(600);
}
