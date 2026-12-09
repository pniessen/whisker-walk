// Helpers shared by the Long Dry and Mochi drivers.
export const obj = (h, name) => h.S().scene.getObjectByName(name);
export const pos = (h, name) => { const p = obj(h, name).position; return { x: p.x, z: p.z }; };
export const saga = (h) => h.progression.state.placeStories?.longdry ?? { step: 0, flags: 0, done: 0 };
export async function waitFor(h, fn, what, ms = 20000) {
  try { await h.until(fn, what, ms); return true; } catch { h.note(`waited and did not see: ${what}`); return false; }
}
// a fresh page in a territory with her clan picked (and, for a later part, the saga's record set)
export async function loadClan(h, place, { mine = place, record } = {}) {
  await h.load({ place, save(p) {
    p.state.clanPick = { ...(p.state.clanPick ?? {}), mine };
    p.state.tutorial = { ...(p.state.tutorial ?? {}), first: 'done', camp: true };
    if (record) p.state.placeStories = { longdry: { step: 0, done: 0, flags: 0, keeps: 0, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [0, 0, 0, 0, 0, 0, 0, 0], ...record } };
  } });
  if (record) h.note(`save set up to start this part: longdry ${JSON.stringify(record)}, her clan: ${mine}`);
  else h.note(`save set up: her clan is ${mine} (her prologue)`);
  await h.explore();
  await waitFor(h, () => h.S().story, 'the story chunk');
}
// E at the one she is beside, `n` times, a pause for each line
export async function listen(h, n, wanted, gap = 2600) {
  for (let i = 0; i < n; i++) { if (i) await h.sleep(gap); await h.press(i ? undefined : wanted); }
}
// where she stands to talk: `d` metres short of a character, on her side of it
export const by = (h, at, d = 1.5) => h.shortOf(at, h.at, d);
