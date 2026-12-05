// The Long Dry, a second playthrough (as the Woods clan): the places a child was still stuck. Behind ?longdry=1.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { setLongDryForced } from '../src/longdryflag.js';
import { cleanRecord } from '../src/placestory/save.js';
import { placeStoryCard } from '../src/placestory/cards.js';
import { TERRITORIES, trustBit } from '../src/placestory/longdry/rules.js';
import { setGrow } from '../src/grow.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import { walkHarness, fakeDocument, areas } from './helpers/walkharness.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';

afterEach(() => { setLongDryForced(null); setGrow(null); vi.restoreAllMocks(); });

const rec = (over = {}) => ({ ...cleanRecord({}), ...over });
const ALL = TERRITORIES.reduce((n, t) => n | trustBit(t), 0);
const visit = rec({ step: 1, flags: trustBit('woods'), slot: [1] });
const gathering = rec({ step: 1, flags: ALL, slot: [1] });
const camp = rec({ step: 3, flags: ALL, slot: [1] });

// a real solo walk with the story on
async function walk(place, { mine = 'woods', record } = {}) {
  setGrow(true);
  setLongDryForced(true);
  await loadPlaceStory(place, false);
  const h = walkHarness({ save: (p) => {
    p.setTutorialFirst('done'); p.state.unlocked.areas.push(place); p.setArea(place); p.state.clanPick.mine = mine; p.state.tutorial.camp = true;
    if (record) p.state.placeStories = { longdry: record };
  } });
  h.w.startWalk({ areaOverride: place });
  await Promise.resolve();
  await new Promise((r) => setTimeout(r, 50)); // (a part's own late chunks)
  const session = h.getSession();
  const cat = session.cat.position;
  const step = (dt = 0.1) => session.story.update(dt, 0, cat);
  const m = {
    h, session, cat, step,
    get: (n) => session.scene.getObjectByName(n),
    put(x, z, y = cat.y) { cat.set(x, y, z); step(); },
    wait(s) { for (let i = 0; i < s * 10; i++) step(); },
    press(n = 1) { for (let i = 0; i < n; i++) session.story.interact(); },
    prompt(was = null) { const s = { cat: session.cat, prompt: was }; let text; session.story.offer(s, (t) => { text = t; }); return { s, text }; },
    soFar: () => placeStoryCard(place, h.progression.state, true)?.lines ?? [],
    end: () => h.w.endWalk(),
  };
  return m;
}

// one line, short, the same sense in both word sets and nothing from the series in the everyday one
function readable(w, pattern) {
  const lines = w.soFar();
  expect(lines.join(' ')).toMatch(pattern);
  for (const l of lines) expect(l.length, l).toBeLessThanOrEqual(90);
  withOffWords(() => expect(bannedIn(w.soFar().join(' '))).toBeFalsy());
}

beforeAll(async () => { setGrow(true); await areas.ensureAll(['woods', 'river', 'moor', 'pines', 'gorge']); });
beforeEach(() => { globalThis.document = fakeDocument(); });
afterEach(() => { delete globalThis.document; });

describe('Story so far, in the middle of a part', () => {
  it('Moor: says the race, then the calming, not how it began', async () => {
    const w = await walk('moor', { record: visit });
    const opening = w.soFar();
    const runner = w.get('longdry:runner').position;
    w.put(runner.x, runner.z + 1);
    w.press(2);
    expect(w.soFar()).not.toEqual(opening);
    readable(w, /race is on/);
    w.put(-42, -11);
    readable(w, /each side/);
    w.end();
    const after = await walk('moor', { record: visit });
    expect(after.soFar()).toEqual(opening); // (a new walk begins the part again)
    after.end();
  }, 120_000);

  it('Gorge: says the climb, then the view', async () => {
    const w = await walk('gorge', { record: visit });
    const guard = w.get('longdry:cliff1').position;
    w.put(guard.x, guard.z + 1.2, 0);
    w.press(2);
    readable(w, /Lookout Ledge/);
    const old = w.get('longdry:oldcat').position;
    w.put(old.x, old.z + 1, 4);
    w.press();
    readable(w, /west/);
    w.end();
  }, 120_000);

  it('Gathering: says to lay the clues, and how many are left', async () => {
    const w = await walk('pines', { record: gathering });
    readable(w, /island/);
    w.put(37.4, 32.6);
    readable(w, /clues.*5 to go/);
    w.wait(3);
    w.press();
    readable(w, /4 to go/);
    w.end();
  }, 120_000);

  it('the ceremony, the Woods, the River and the Pines say theirs too', async () => {
    const c = await walk('woods', { record: camp });
    c.put(2.5, -43.1);
    readable(c, /tall rock/);
    c.end();
    for (const [place, name, said] of [['woods', 'longdry:old1', /pale spots/], ['river', 'longdry:old1', /heron/], ['pines', 'longdry:mother', /to go/]]) {
      const w = await walk(place, { mine: 'gorge', record: rec({ step: 1, flags: trustBit('gorge'), slot: [5] }) });
      const who = w.get(name).position;
      w.put(who.x, who.z + 1);
      w.press(2);
      readable(w, said);
      w.end();
    }
  }, 180_000);
});
