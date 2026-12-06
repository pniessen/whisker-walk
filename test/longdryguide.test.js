// The Long Dry, found by playing the whole saga from a new save: a child must always be told where to go next, and the rest of
// the game must not talk over the story while she plays it. The story is on unless ?longdry=0.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { setLongDryForced } from '../src/longdryflag.js';
import { cleanRecord } from '../src/placestory/save.js';
import { placeStoryCard } from '../src/placestory/cards.js';
import { storyPagesHtml, storyPagesAboveHtml, storyPagesBelowHtml } from '../src/placestory/journalpage.js';
import { longDryNext } from '../src/placestory/longdry/nextwords.js';
import { createChapter } from '../src/placestory/longdry/core.js';
import { TERRITORIES, trustBit, clueBit } from '../src/placestory/longdry/rules.js';
import { nextThing } from '../src/ui/nextthing.js';
import { buildDressingModel } from '../src/ui/dressingroom.js';
import { createProgression, CATALOG } from '../src/progression.js';
import { memoryStorage } from './helpers/storage.js';
import { setGrow } from '../src/grow.js';
import { loadPlaceStory, quietStoryJobs, storyHolds } from '../src/placestory/hook.js';
import { createUnlockCelebration } from '../src/game/celebrate.js';
import { STAND } from '../src/placestory/longdry/ceremony.js';
import { FIND_WAY } from '../src/placestory/longdry/dam.js';
import { coop } from '../src/coopseam.js';
import { readSource } from './helpers/readsrc.js';
import { woodsWords } from '../src/placestory/longdry/woodswords.js';
import { walkHarness, fakeDocument, areas } from './helpers/walkharness.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';

afterEach(() => { setLongDryForced(null); setGrow(null); coop.two = false; vi.restoreAllMocks(); });

// a real solo walk with the story on
async function walk(place, { mine = place, record, save: extra } = {}) {
  setGrow(true);
  setLongDryForced(true);
  await loadPlaceStory(place, false);
  const h = walkHarness({ save: (p) => {
    p.setTutorialFirst('done'); p.state.unlocked.areas.push(place); p.setArea(place); p.state.clanPick.mine = mine; p.state.tutorial.camp = true;
    if (record) p.state.placeStories = { longdry: record };
    extra?.(p);
  } });
  h.w.startWalk({ areaOverride: place });
  await Promise.resolve();
  const session = h.getSession();
  const cat = session.cat.position;
  const step = (dt = 0.1) => session.story.update(dt, 0, cat);
  const prompt = (was = null) => { const s = { cat: session.cat, prompt: was }; let text; session.story.offer(s, (t) => { text = t; }); return { s, text }; };
  return { h, session, cat, step, prompt, get: (n) => session.scene.getObjectByName(n) };
}

// the beavers' own chunk has come (awaited itself: a fixed wait is too short on a busy machine)
const beaversIn = async () => { await import('../src/placestory/longdry/beavers.js'); await new Promise((r) => setTimeout(r, 0)); };

const rec = (over = {}) => ({ ...cleanRecord({}), ...over });
const ALL = TERRITORIES.reduce((n, t) => n | trustBit(t), 0);
const FOUR = ALL & ~trustBit('gorge');
const STOPS = [
  ['gathering', rec({ step: 1, flags: ALL, slot: [1] }), 'pines', /Pines.*island/],
  ['dam', rec({ step: 2, flags: ALL, slot: [1] }), 'moor', /Moor/],
  ['camp', rec({ step: 3, flags: ALL, slot: [1] }), 'woods', /home.*Woods/],
];
const save = (record, area = 'woods') => {
  const s = createProgression(memoryStorage()).state;
  s.clanPick.mine = 'woods';
  s.placeStories = { longdry: record };
  s.unlocked.areas = Object.keys(CATALOG.areas);
  s.walks = { woods: 3 };
  s.area = area;
  s.tutorial.first = 'done';
  return s;
};

describe('where to go next', () => {
  it('is the Gathering, the dam or home, and nothing while a clan is still to visit', () => {
    setLongDryForced(true);
    for (const [kind, record, place, said] of STOPS) {
      const stop = longDryNext(save(record));
      expect([stop.kind, stop.place], kind).toEqual([kind, place]);
      expect(stop.text, kind).toMatch(said);
      expect(stop.text.length, kind).toBeLessThanOrEqual(90);
      withOffWords(() => expect(bannedIn(longDryNext(save(record)).text)).toBeFalsy());
    }
    for (const record of [rec(), rec({ step: 1, flags: FOUR, slot: [1] }), rec({ step: 4, done: 1, flags: ALL })]) expect(longDryNext(save(record))).toBeNull();
    expect(longDryNext({ ...save(STOPS[0][1]), clanPick: { mine: null } })).toBeNull();
    setLongDryForced(false);
    expect(longDryNext(save(STOPS[0][1]))).toBeNull();
  });
  it('the home screen says it, in both word sets, and a tap picks the place', () => {
    setLongDryForced(true);
    for (const [kind, record, place] of STOPS) {
      const away = nextThing(save(record, 'neighborhood'));
      expect([away.action, away.place], kind).toEqual(['place', place]);
      expect(away.text).toBe(longDryNext(save(record)).text);
      expect(nextThing(save(record, place)).action, kind).toBe('start');
    }
    withOffWords(() => expect(nextThing(save(STOPS[0][1])).text).toMatch(/^Every crew trusts you!/));
    const locked = save(STOPS[0][1]);
    locked.unlocked.areas = ['neighborhood'];
    expect(nextThing(locked).id).not.toMatch(/longdry/);
    setLongDryForced(false);
    expect(nextThing(save(STOPS[0][1])).id).not.toMatch(/longdry/);
  });
  it('the card of that place on the map says it too', () => {
    setLongDryForced(true);
    for (const [kind, record, place] of STOPS) {
      const card = (id) => buildDressingModel(save(record), CATALOG, { mapCard: id }).placeCard;
      expect(card(place).townNote, kind).toBe(longDryNext(save(record)).text);
      expect(card('river').townNote, kind).toBeFalsy();
    }
  });
  it('a walk anywhere else in the five says it on its card', () => {
    setLongDryForced(true);
    for (const [kind, record, place] of STOPS) {
      for (const t of TERRITORIES.filter((p) => p !== place)) {
        expect(placeStoryCard(t, save(record), true).lines, `${kind} ${t}`).toEqual([longDryNext(save(record)).text]);
      }
    }
  });
  it('the journal says it', () => {
    setLongDryForced(true);
    for (const [kind, record] of STOPS) expect(storyPagesHtml(save(record).placeStories, undefined, 'woods'), kind).toContain(longDryNext(save(record)).text);
  });
  it('the visit that makes the fifth clan says it there and then, once', () => {
    setLongDryForced(true);
    let record = rec({ step: 1, flags: FOUR, slot: [1] });
    let done = false;
    const said = [];
    const story = createChapter('gorge', () => ({ update() {}, over: () => done }));
    const state = { clanPick: { mine: 'woods' }, get placeStories() { return { longdry: record }; } };
    const live = story.start({ progression: { state }, record: () => record, session: {}, say: (t) => said.push(t) });
    live.update(0.1, 0, {});
    expect(said).toEqual([]);
    record = rec({ ...record, flags: ALL });
    done = true;
    live.update(0.1, 0, {});
    live.update(0.1, 0, {});
    expect(said).toEqual([longDryNext(state).text]);
  });
});

describe('on real walks', () => {
  beforeAll(async () => { setGrow(true); await areas.ensureAll(['woods', 'moor', 'pines', 'gorge']); });
  beforeEach(() => { globalThis.document = fakeDocument(); });
  afterEach(() => { delete globalThis.document; });

  it('Woods: the card says where the old cats wait, in both word sets', () => {
    setLongDryForced(true);
    const states = [{ clanPick: { mine: 'woods' }, placeStories: {} }, { clanPick: { mine: 'river' }, placeStories: { longdry: rec({ step: 1, flags: trustBit('river'), slot: [2] }) } }];
    for (const state of states) {
      const where = () => placeStoryCard('woods', state, true).lines[1];
      expect(where()).toMatch(/StormClan’s old cats wait by the fallen log.*sandy path.*left/);
      expect(where().length).toBeLessThanOrEqual(90);
      withOffWords(() => { expect(where()).toMatch(/Forest Crew/); expect(bannedIn(where())).toBeFalsy(); });
    }
  });
  it('Woods: a visit and a prologue both say to follow the pale spots, and which way', () => {
    const w = woodsWords();
    for (const lines of [w.prologue(), w.visit()]) expect(lines.join(' ')).toMatch(/pale spots/);
    for (const line of [w.prologue().at(-1), w.visit().at(-1)]) { expect(line).toMatch(/behind you/); expect(line.length, line).toBeLessThanOrEqual(90); }
  });
  it('Woods: pale spots lead from the start of the walk to the old cats', async () => {
    const w = await walk('woods');
    const laid = vi.spyOn(w.session.scent, 'trailTo');
    w.step();
    expect(laid).toHaveBeenCalled();
    const [from, to] = laid.mock.calls[0];
    expect(Math.hypot(to.x - from.x, to.z - from.z)).toBeGreaterThan(4);
    expect(to.x).toBeLessThan(from.x - 3); // westward, along the sandy path
    const old = w.get('longdry:old1').position;
    w.cat.set(old.x, 0, old.z + 1.5);
    laid.mockClear();
    for (let i = 0; i < 100; i++) w.step();
    expect(laid).not.toHaveBeenCalled(); // she is there
    w.h.w.endWalk();
  }, 120_000);
});

describe('the journal page', () => {
  const page = (record, mine = 'woods') => storyPagesHtml({ longdry: record }, undefined, mine);
  const flags = (trust, clues) => trust.reduce((n, t) => n | trustBit(t), 0) | clues.reduce((n, t) => n | clueBit(t), 0);
  const lines = (html) => [...html.matchAll(/class="journal-hint">([^<]*)</g)].map((m) => m[1]);

  it('gives each clue she has a short line of words, and no other', () => {
    setLongDryForced(true);
    const all = lines(page(rec({ step: 1, flags: flags(TERRITORIES, TERRITORIES), slot: [1] }))).filter((l) => /^(🪵|🦶|💦|🌊|🏞️)/u.test(l));
    expect(all).toHaveLength(5);
    for (const l of all) { expect(l).toMatch(/[a-z]+ [a-z]+ [a-z]+/); expect(l.length, l).toBeLessThanOrEqual(60); }
    const two = page(rec({ step: 1, flags: flags(['woods', 'moor'], ['woods', 'moor']), slot: [1] }));
    expect(two).toContain('🪵 A stick with tooth marks.');
    expect(two).toContain('💦');
    expect(two).not.toMatch(/🦶|🌊|🏞️/u);
  });
  it('says which clans are still to visit, and where, until all have trusted her', () => {
    setLongDryForced(true);
    const some = rec({ step: 1, flags: flags(['woods', 'river', 'moor'], []), slot: [1] });
    expect(page(some)).toContain('Still to visit: DuskClan (the Pines), CliffClan (the Gorge).');
    expect(page(rec(), 'river')).toContain('Your story starts at the River.');
    for (const [, record] of STOPS) expect(page(record)).not.toContain('Still to visit');
    withOffWords(() => {
      const said = lines(page(some)).join(' ');
      expect(said).toContain('Still to visit: Pines Crew (the Pines), Gorge Crew (the Gorge).');
      expect(bannedIn(said)).toBeFalsy();
    });
  });
  it('stands above the discoveries, the other stories’ pages below, and each page once', () => {
    setLongDryForced(true);
    const stories = { longdry: rec({ step: 1, flags: flags(['woods'], ['woods']), slot: [1] }), docks: rec({ step: 1 }) };
    expect(storyPagesAboveHtml(stories, 'woods')).toContain('The Long Dry');
    expect(storyPagesAboveHtml(stories, 'woods')).not.toContain('Supper');
    expect(storyPagesBelowHtml(stories)).toContain('Supper');
    expect(storyPagesBelowHtml(stories)).not.toContain('The Long Dry');
    setLongDryForced(false);
    expect(storyPagesAboveHtml(stories, 'woods')).toBe('');
  });
});

describe('nothing talks over the story', () => {
  const jobs = [{ id: 'pines-egg' }, { id: 'moor-warren' }];
  const state = (record, mine = 'woods') => ({ clanPick: { mine }, placeStories: record ? { longdry: record } : {} });
  const visit = rec({ step: 1, flags: trustBit('woods'), slot: [1] });
  // [the place, the record]: a part of the story is played there on this walk
  const DUE = [['woods', undefined], ['pines', visit], ['moor', visit], ['pines', STOPS[0][1]], ['moor', STOPS[1][1]], ['woods', STOPS[2][1]]];

  it('no place job on a walk where a part is played, and every job on every other walk', () => {
    setLongDryForced(true);
    for (const [place, record] of DUE) {
      expect(storyHolds(place, state(record), undefined), place).toBe(true);
      expect(quietStoryJobs(place, state(record), undefined, jobs), place).toBeNull();
      expect(quietStoryJobs(place, state(record), undefined, jobs[0]), place).toBeNull();
      expect(quietStoryJobs(place, state(record), 7, jobs), 'a room').toBe(jobs);
      coop.two = true;
      expect(quietStoryJobs(place, state(record), undefined, jobs), 'two cats').toBe(jobs);
      coop.two = false;
    }
    for (const [place, record] of [['river', undefined], ['woods', visit], ['pines', rec({ step: 1, flags: trustBit('woods') | trustBit('pines'), slot: [1] })], ['moor', STOPS[0][1]], ['park', visit]]) {
      expect(quietStoryJobs(place, state(record), undefined, jobs), place).toBe(jobs);
    }
    expect(quietStoryJobs('woods', state(undefined, null), undefined, jobs)).toBe(jobs);
    setLongDryForced(false);
    for (const [place, record] of DUE) expect(quietStoryJobs(place, state(record), undefined, jobs)).toBe(jobs);
  });
  it('the walk holds the errands the same way, and the new-skill card while a part is played', () => {
    const src = readSource('src/game/walk.js');
    expect(src).toContain('session.errands = storyHolds(areaId, state, roomSeed) ? null : jobs.errands(');
    expect(src).toContain('createUnlockCelebration(document.body, { held: () => !!sessionStore.get()?.story?.busy() })');
  });
  it('a held card is not lost: it comes when the story lets go', () => {
    const timers = [];
    const shown = [];
    let held = true;
    const doc = { createElement: () => ({ classList: { add() {} }, remove() {} }) };
    const celebration = createUnlockCelebration({ ownerDocument: doc, appendChild: (el) => shown.push(el.innerHTML) }, { setTimer: (fn) => timers.push(fn), clearTimer() {}, held: () => held });
    const tick = () => { for (const fn of timers.splice(0)) fn(); };
    celebration.show({ name: 'Charmer' });
    celebration.show({ name: 'Far Call' });
    tick(); tick();
    expect(shown).toEqual([]);
    expect(celebration.pending).toBe(2);
    held = false;
    tick();
    expect(shown).toHaveLength(1);
    expect(shown[0]).toContain('Charmer');
    tick(); tick(); tick();
    expect(shown).toHaveLength(2);
  });
});

describe('while a part is played, on a real walk', () => {
  beforeAll(async () => { setGrow(true); await areas.ensureAll(['woods']); });
  beforeEach(() => { globalThis.document = fakeDocument(); });
  afterEach(() => { delete globalThis.document; });
  const pebble = () => ({ kind: 'carry', data: { id: 'pebble-1', kind: 'pebble' } });

  it('no pick-up is offered over the story, and the pebble is there afterwards', async () => {
    const w = await walk('woods');
    w.step();
    expect(w.session.story.busy()).toBe(true);
    const during = w.prompt(pebble());
    expect(during.s.prompt).toBeNull();
    expect(during.text).toBeNull();
    const own = { kind: 'carry', data: { id: 'story-woods-x', story: true } };
    expect(w.prompt(own).s.prompt).toBe(own);
    const post = { kind: 'mark', data: {} };
    expect(w.prompt(post).s.prompt).toBe(post);
    w.h.w.endWalk();
    const told = await walk('woods', { record: rec({ step: 1, flags: trustBit('woods'), slot: [1] }) });
    told.step();
    expect(told.session.story.busy()).toBe(false);
    const later = pebble();
    expect(told.prompt(later).s.prompt).toBe(later);
    told.h.w.endWalk();
  }, 120_000);

  it('the ceremony holds the card until its last lines have been read', async () => {
    const w = await walk('woods', { record: STOPS[2][1] });
    w.cat.set(STAND.woods.x, 0, STAND.woods.z);
    const wait = (s) => { for (let i = 0; i < s * 10; i++) w.step(); };
    wait(1);
    expect(w.session.story.busy()).toBe(true);
    for (let i = 0; i < 3; i++) { wait(3); w.session.story.interact(); }
    expect(w.h.progression.state.placeStories.longdry.done).toBe(1);
    wait(2);
    expect(w.session.story.busy()).toBe(true);
    wait(10);
    expect(w.session.story.busy()).toBe(false);
    w.h.w.endWalk();
  }, 120_000);
});

describe('small things from the same play', () => {
  beforeAll(async () => { setGrow(true); await areas.ensureAll(['woods', 'moor']); });
  beforeEach(() => { globalThis.document = fakeDocument(); });
  afterEach(() => { delete globalThis.document; });

  // walks her along, a step a frame
  const mover = (w) => ({
    go(x, z, speed = 3) {
      for (let i = 0; i < 2000 && Math.hypot(x - w.cat.x, z - w.cat.z) > 0.05; i++) {
        const d = Math.hypot(x - w.cat.x, z - w.cat.z), s = Math.min(d, speed * 0.1);
        w.cat.x += ((x - w.cat.x) / d) * s; w.cat.z += ((z - w.cat.z) / d) * s;
        w.step();
      }
    },
    wait(s) { for (let i = 0; i < s * 10; i++) w.step(); },
  });

  it('the clue and the trust lines are said before the award is paid', async () => {
    const w = await walk('woods');
    const m = mover(w);
    let atPay = null;
    const save = w.h.progression.savePlaceStory.bind(w.h.progression);
    vi.spyOn(w.h.progression, 'savePlaceStory').mockImplementation((apply) => {
      const done = save(apply);
      if (atPay === null && (w.h.progression.state.placeStories.longdry?.flags & trustBit('woods'))) atPay = w.h.toasts.join(' | ');
      return done;
    });
    const old = w.get('longdry:old1').position;
    w.cat.set(old.x, 0, old.z + 1.5);
    w.step();
    for (let i = 0; i < 3; i++) w.session.story.interact();
    for (const [x, z] of [[2, 10], [0, 30], [0, 44], [-2, 52], [-4, 64], [-5, 73]]) m.go(x, z, 3.5);
    m.wait(15);
    const stick = w.get('longdry:stick').position;
    m.go(stick.x, stick.z);
    expect(atPay).toMatch(/tooth marks.*trusts you now/);
    w.h.w.endWalk();
  }, 120_000);

  it('the beavers arrive anywhere along the west end, not only at one spot inland', async () => {
    const w = await walk('moor', { mine: 'woods', record: STOPS[1][1] });
    await beaversIn();
    const m = mover(w);
    for (const p of FIND_WAY) m.go(p.x, p.z);
    const mother = w.get('longdry:beaver1').position;
    m.go(mother.x + 1, mother.z - 0.6);
    for (let i = 0; i < 3; i++) w.session.story.interact();
    m.go(-30, -6); m.go(-47, -5.5); // west along the river's bank, to the map's edge
    m.wait(10);
    expect(w.h.progression.state.placeStories.longdry.step).toBe(3);
    w.h.w.endWalk();
  }, 120_000);

  it('the dam does not give way while it is too close under the camera to be seen', async () => {
    const w = await walk('moor', { mine: 'woods', record: STOPS[1][1] });
    await beaversIn();
    const m = mover(w);
    for (const p of FIND_WAY) m.go(p.x, p.z);
    const mother = w.get('longdry:beaver1').position;
    m.go(mother.x + 1, mother.z - 0.6);
    for (let i = 0; i < 3; i++) w.session.story.interact();
    m.go(-30, -12); m.go(-43, -11); m.wait(6);
    const camera = w.h.camera;
    camera.position.set(-24, 3, -1.5 + 2); // right over the dam, facing north
    camera.lookAt(-24, 0, -30);
    m.go(-30, -12); m.go(-24, -6.5);
    camera.position.set(-24, 4, -0.5);
    camera.lookAt(-24, 0, -6.5);
    m.wait(6);
    expect(w.h.toasts.join(' | ')).toMatch(/Drag the screen/);
    expect(w.h.toasts.join(' | ')).not.toMatch(/gives way/);
    camera.position.set(-24, 3, -11.5); // turned round: the dam ahead
    camera.lookAt(-24, 0, -1.5);
    m.wait(3);
    expect(w.h.toasts.join(' | ')).toMatch(/gives way/);
    w.h.w.endWalk();
  }, 120_000);
});
