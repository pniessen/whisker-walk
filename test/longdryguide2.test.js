// The Long Dry, a second playthrough (as the Woods clan): the places a child was still stuck. Behind ?longdry=1.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import { setLongDryForced } from '../src/longdryflag.js';
import { cleanRecord } from '../src/placestory/save.js';
import { placeStoryCard } from '../src/placestory/cards.js';
import { TERRITORIES, trustBit } from '../src/placestory/longdry/rules.js';
import { setGrow } from '../src/grow.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import { campLayout } from '../src/world/camplayout.js';
import { STAND } from '../src/placestory/longdry/ceremony.js';
import { ROCK } from '../src/placestory/longdry/gathering.js';
import { woodsWords } from '../src/placestory/longdry/woodswords.js';
import { damWords } from '../src/placestory/longdry/damwords.js';
import { buildDressingModel } from '../src/ui/dressingroom.js';
import { createProgression, CATALOG } from '../src/progression.js';
import { memoryStorage } from './helpers/storage.js';
import { storyPagesHtml } from '../src/placestory/journalpage.js';
import { createTips } from '../src/game/tips.js';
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
  await import('../src/world/birthdaygathering.js'); // (a part's own late chunk, awaited itself)
  await new Promise((r) => setTimeout(r, 0));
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

describe('River: where the old cats are', () => {
  it('the card says which way to turn, not "where the path ends"', () => {
    setLongDryForced(true);
    const state = { clanPick: { mine: 'river' }, placeStories: {} };
    const where = () => placeStoryCard('river', state, true).lines[1];
    expect(where()).toMatch(/stepping stones.*left.*fork.*sharp right/i);
    expect(where()).not.toMatch(/path ends/);
    expect(where().length).toBeLessThanOrEqual(90);
    withOffWords(() => { expect(where().length).toBeLessThanOrEqual(90); expect(bannedIn(where())).toBeFalsy(); });
  });
  it('pale spots lead along the sandy path from the first step', async () => {
    const w = await walk('river', { mine: 'river' });
    const laid = vi.spyOn(w.session.scent, 'trailTo');
    w.step();
    expect(laid).toHaveBeenCalled();
    let [from, to] = laid.mock.calls[0];
    expect(to.x).toBeLessThan(from.x - 3); // west, along the path
    expect(Math.abs(to.z - 40)).toBeLessThan(2);
    laid.mockClear();
    w.put(30, 32);
    w.wait(4);
    [from, to] = laid.mock.calls.at(-1);
    expect(to.z).toBeLessThan(from.z - 3); // the fork's right-hand branch, north
    const old = w.get('longdry:old1').position;
    w.put(old.x, old.z + 1.5);
    laid.mockClear();
    w.wait(8);
    expect(laid).not.toHaveBeenCalled();
    w.end();
  }, 120_000);
});

describe('Ceremony and Gathering: close is close enough', () => {
  it('the ceremony: after "come close" she can step right up to the rock', async () => {
    for (const area of ['woods', 'river', 'moor', 'pines', 'gorge']) {
      const w = await walk(area, { mine: area, record: camp });
      w.put(STAND[area].x, STAND[area].z);
      const { rock } = campLayout(area);
      // right up to the rock's foot
      const d = Math.hypot(STAND[area].x - rock.x, STAND[area].z - rock.z);
      const k = Math.min(1, (rock.r + 0.4) / d);
      w.put(rock.x + (STAND[area].x - rock.x) * k, rock.z + (STAND[area].z - rock.z) * k);
      w.wait(3);
      expect(w.prompt().text, area).toBe('E — step up to the tall rock');
      w.end();
    }
  }, 300_000);
  it('the ceremony: wandered off after "come close", pale spots bring her back', async () => {
    const w = await walk('woods', { record: camp });
    w.put(STAND.woods.x, STAND.woods.z);
    const laid = vi.spyOn(w.session.scent, 'trailTo');
    w.put(STAND.woods.x + 9, STAND.woods.z + 3);
    w.wait(6);
    expect(laid).toHaveBeenCalled();
    w.end();
  }, 120_000);
  it('the Gathering begins from any side of the ring, and says what to do', async () => {
    for (const [dx, dz] of [[-5, 0], [-3.5, -3.5], [0, -4], [0, 4.6], [-4, 4]]) {
      const w = await walk('pines', { record: gathering });
      w.put(ROCK.x + dx, ROCK.z + dz);
      expect(w.h.toasts.join(' | '), `${dx},${dz}`).toMatch(/Meow to lay down your clues/);
      w.wait(3);
      expect(w.prompt().text, `${dx},${dz}`).toBe('E — lay down a clue');
      w.end();
    }
  }, 300_000);
});

describe('the cat on the Watch Rock', () => {
  it('goes with the rock when the camera fades the rock away, and comes back with it', async () => {
    const w = await walk('pines', { record: gathering });
    w.wait(0.5);
    const rock = w.get('watchRock');
    const leader = w.get('longdry:gather-rock');
    expect(leader.visible).toBe(true);
    const solid = rock.material;
    rock.material = solid.clone();
    rock.material.opacity = 0.05; // (what src/treefade.js does with the camera in or behind it)
    w.step();
    expect(leader.visible).toBe(false);
    rock.material = solid;
    w.step();
    expect(leader.visible).toBe(true);
    w.end();
  }, 120_000);
});

describe('nothing sits over a part', () => {
  it('no treasure, pebble or ball of wool is offered while it is played (Woods at the spring, River)', async () => {
    for (const place of ['woods', 'river']) {
      const w = await walk(place, { mine: place });
      w.step();
      for (const was of [{ kind: 'collect', data: { id: 'a pebble' } }, { kind: 'yarn-pick' }, { kind: 'carry', data: { id: 'p' } }]) {
        expect(w.prompt(was).s.prompt, `${place} ${was.kind}`).toBeNull();
      }
      const mark = { kind: 'mark', data: {} };
      expect(w.prompt(mark).s.prompt).toBe(mark);
      w.end();
    }
  }, 120_000);
  it('the goals chip is put away while a part is played, and comes back', async () => {
    const chip = { style: {} };
    globalThis.document.getElementById = (id) => (id === 'hud-goals' ? chip : null);
    const w = await walk('woods');
    w.step();
    expect(chip.style.visibility).toBe('hidden');
    w.end();
    expect(chip.style.visibility).toBe('');
  }, 120_000);
  it('no tip comes up while a part is played', () => {
    let busy = true;
    const shown = [];
    const state = { walks: {}, tutorial: { hints: {} } };
    const tips = createTips({
      player: { viewYaw: () => 0 }, progression: { state, countHint() {}, knowHint() {} }, settings: { get: () => true },
      hud: { setHint: (t) => shown.push(t) }, getIsTouch: () => true,
    });
    const session = { areaId: 'woods', story: { busy: () => busy, noClimb: () => false }, areaData: {}, cat: { position: { x: 0, y: 0, z: 0 } } };
    tips.begin(session);
    shown.length = 0;
    tips.update(session, 0.1);
    expect(session.hints.blocked).toBe(true);
    busy = false;
    tips.update(session, 0.1);
    expect(session.hints.blocked).toBe(false);
  });
});

describe('small things', () => {
  it('Gorge: she may look west from anywhere along the ledge’s west edge', async () => {
    const w = await walk('gorge', { record: visit });
    const guard = w.get('longdry:cliff1').position;
    w.put(guard.x, guard.z + 1.2, 0);
    w.press(2);
    const old = w.get('longdry:oldcat').position;
    w.put(old.x, old.z + 1, 4);
    w.press();
    for (const z of [-7.2, -6, -5, -4]) {
      w.put(3.2, z, 4);
      expect(w.prompt().text, `z ${z}`).toBe('E — look out west');
    }
    w.put(7.4, -5, 4);
    expect(w.prompt().text).toBeFalsy();
    w.end();
  }, 120_000);
  it('Pines: no kitten is offered to a cat who is off the logs and the rock', async () => {
    const w = await walk('pines', { record: visit });
    const mother = w.get('longdry:mother').position;
    w.put(mother.x, mother.z + 1);
    w.press(2);
    w.put(-38.3, 39.7); // in the water, within reach of the kitten on the rock
    expect(w.prompt().text).toBeFalsy();
    w.put(-38.3, 40.4);
    expect(w.prompt().text).toMatch(/pick up the/);
    w.end();
  }, 120_000);
  it('Moor: the first cat of each side is marked until she has calmed it', async () => {
    const w = await walk('moor', { record: visit });
    w.put(-42, -11);
    const marks = ['gale', 'dusk'].map((side) => w.get(`longdry:mark-${side}`));
    for (const m of marks) expect(m.visible).toBe(true);
    expect(marks[0].position.y).toBeGreaterThan(0.5);
    const first = marks[0].position;
    w.put(first.x, first.z + 0.9);
    w.press();
    w.step();
    expect(marks.map((m) => m.visible).sort()).toEqual([false, true]);
    w.end();
  }, 120_000);
  it('the walk’s own yellow trails stay away while a part is played', async () => {
    const w = await walk('woods');
    w.step();
    expect(w.session.noseNextAt).toBe(Infinity);
    expect(w.session.questTrailAt).toBe(Infinity);
    w.session.story.dispose();
    expect(w.session.noseNextAt).toBeUndefined();
    w.end();
  }, 120_000);
  it('the lines fit where they are said', () => {
    for (const line of [woodsWords().prologue()[0], woodsWords().visit()[0]]) expect(line).not.toMatch(/dried|only mud/);
    expect(damWords().arrived()).toMatch(/Off .*to the pine swamp/);
    expect(damWords().arrived().length).toBeLessThanOrEqual(90);
  });
  it('the place button says something short enough not to be cut off', () => {
    setLongDryForced(true);
    const state = createProgression(memoryStorage()).state;
    state.clanPick.mine = 'woods';
    state.placeStories = { longdry: gathering };
    state.unlocked.areas = Object.keys(CATALOG.areas);
    state.area = 'pines';
    const note = buildDressingModel(state, CATALOG).currentPlace.townNote;
    expect(note).toBe('Story waits here!');
  });
  it('every clue in the journal has a mark that shows on a dark page', () => {
    setLongDryForced(true);
    const html = storyPagesHtml({ longdry: rec({ step: 1, flags: 1023, slot: [1] }) });
    expect(html).not.toMatch(/〰️|🐾/u);
    expect(html).toMatch(/🦶 A print[\s\S]*💦 Big rings/u);
  });
});
