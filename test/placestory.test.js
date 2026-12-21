// The shared foundation of the new place stories (docs/story-host.md): the saved record, its merge, the host, the jobs and
// card rules, and a tiny test-only story (test/helpers/teststory.js) run through a real walk.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { readSource, readHome } from './helpers/readsrc.js';
import { walkHarness, areas, fakeDocument } from './helpers/walkharness.js';
import { memoryStorage } from './helpers/storage.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import * as TEST from './helpers/teststory.js';
import { SAVE_FORMAT } from '../src/saveformat.js';
import { PLACE_STORIES } from '../src/placestory/list.js';
import { STORY_PLACE_IDS, LIMITS, cleanRecord, cleanPlaceStories, storyAccessories, storyBegun } from '../src/placestory/save.js';
import { writePlaceStory, storyRecord } from '../src/placestory/change.js';
import { mergePlaceStories } from '../src/placestory/merge.js';
import { STORY_CARDS, placeStoryCard, placeTeaser, cardsNow } from '../src/placestory/cards.js';
import { setRaftForced } from '../src/raftflag.js';
import { setTeaselForced } from '../src/teaselflag.js';
import { setRoundupForced } from '../src/roundupflag.js';
import { setPocketForced } from '../src/pocketflag.js';
import { setSavanna } from '../src/savannaflag.js';
import { setLakefen } from '../src/lakefenflag.js';
import { setDunes } from '../src/dunesflag.js';
import { setHollow } from '../src/hollowflag.js';
import { setTerraces } from '../src/terracesflag.js';
import { setGreatwall } from '../src/greatwallflag.js';
import { setBonebrook } from '../src/bonebrookflag.js';
import { storyPagesHtml } from '../src/journal.js';
import { loadPlaceStory, startPlaceStory, quietStoryJobs, placeStoryHere } from '../src/placestory/hook.js';
import { createProgression, sanitizeSave, CATALOG, BASE_ACCESSORY_IDS } from '../src/progression.js';
import { mergeSaves, useSaveTools } from '../src/catmerge.js';
import { mergeJobs } from '../src/jobs/jobsave.js';
import { mergeColony } from '../src/colony.js';
import { mergeUsage } from '../src/usage.js';
import { sanitizeMarks, MARK_AREAS } from '../src/marks.js';
import { CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX } from '../src/customcats.js';
import { OUTFIT_IDS, sameWear } from '../src/outfits.js';
import { createInteractions } from '../src/game/interactions.js';
import { storyLine } from '../src/ui/storyline.js';
import { cardText, wantsAuto } from '../src/ui/storycard.js';
import { STORY_TEXT, JOB_CARD_TEXT } from '../src/ui/storycardwords.js';
import { storyDone, STORY_DONE_STEP, JOB_PLACES } from '../src/jobs/jobflag.js';
import { jobsFor } from '../src/jobs/jobset.js';
import { coop } from '../src/coopseam.js';
import { tickRain, walkEndMarks } from '../src/carry.js';

useSaveTools({ CATALOG, sanitizeSave, mergeColony, mergeUsage, sanitizeMarks, MARK_AREAS, CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, OUTFIT_IDS, sameWear, mergeJobs });

const fresh = (over = {}) => sanitizeSave({ version: 4, ...over });
const rec = (over = {}) => ({ ...cleanRecord({}), ...over });
// one write, as the host makes it
const record = (p, place, change) => p.savePlaceStory((state) => writePlaceStory(state, place, change));
// (the tiny story borrows the Market's id; the Market's own row, built since, is put back afterwards)
const BUILT_ROW = PLACE_STORIES.market, BUILT_CARD = STORY_CARDS.market;
const register = () => { PLACE_STORIES.market = TEST.ROW; };
const unregister = () => { PLACE_STORIES.market = BUILT_ROW; };

describe('the saved record', () => {
  it('a fresh save has none, and an old save loads as it was', () => {
    expect(fresh().placeStories).toEqual({});
    const raw = JSON.parse(readFileSync(new URL('./fixtures/save-2026-11-19.json', import.meta.url), 'utf8'));
    expect(raw.placeStories).toBeUndefined();
    const out = sanitizeSave(raw);
    expect(out.placeStories).toEqual({});
    expect(out.points).toBe(raw.points);
  });
  it('keeps the nine places, whole numbers in range, and drops the rest', () => {
    const out = cleanPlaceStories({
      market: { step: 2.5, done: 'yes', flags: -1, keeps: 5, best: [7, -2, 'x', 4, 9], time: 'soon', slot: [999, 1] },
      house: { step: 500, done: 1, flags: LIMITS.bits },
      moon: { step: 3 }, den: { step: 3 }, park: {}, __proto__: { fair: { step: 1 } },
    });
    expect(Object.keys(out)).toEqual(['market', 'house']);
    expect(out.market).toEqual({ step: 0, done: 0, flags: 0, keeps: 5, best: [7, 0, 0, 4], time: [0, 0, 0, 0], slot: [255, 1, 0, 0, 0, 0, 0, 0] });
    expect(out.house).toEqual(rec({ step: 99, done: 1, flags: LIMITS.bits }));
    for (const bad of [null, 3, 'x', [], [1]]) expect(cleanPlaceStories(bad)).toEqual({});
    expect(cleanPlaceStories(out)).toEqual(out);
  });
  it('only moves forward, except the slot', () => {
    const state = { placeStories: {} };
    const w = (c) => writePlaceStory(state, 'fair', c);
    expect(w({ step: 2 })).toBe(true);
    expect(w({ step: 1 })).toBe(false);
    expect(w({ flags: 1 })).toBe(true);
    expect(w({ flags: 2 })).toBe(true);
    expect(w({ best: [0, 9] })).toBe(true);
    expect(w({ best: [0, 3] })).toBe(false);
    expect(w({ time: [1, 5000] })).toBe(true);
    expect(w({ time: [1, 9000] })).toBe(false);
    expect(w({ time: [1, 4000] })).toBe(true);
    expect(w({ slot: [3, 4] })).toBe(true);
    expect(w({ slot: [3, 0] })).toBe(true);
    expect(w({ done: true })).toBe(true);
    expect(w({ done: false })).toBe(false);
    expect(storyRecord(state, 'fair')).toEqual(rec({ step: 2, done: 1, flags: 3, best: [9, 0, 0, 0], time: [0, 4000, 0, 0] }));
    expect(writePlaceStory(state, 'moon', { step: 1 })).toBe(false);
    expect(w({ best: [4, 1] })).toBe(false);
    expect(w({ slot: [8, 1] })).toBe(false);
  });
  it('is saved by progression and read back', () => {
    const storage = memoryStorage();
    const p = createProgression(storage);
    expect(record(p, 'house', { step: 1, slot: [0, 2] })).toBe(true);
    expect(createProgression(storage).state.placeStories.house).toEqual(rec({ step: 1, slot: [2, 0, 0, 0, 0, 0, 0, 0] }));
  });
});

describe('two devices', () => {
  const merge = (l, c, extra = {}) => mergeSaves({ local: fresh({ placeStories: l }), cloud: fresh({ placeStories: c }), ...extra }).save.placeStories;
  it('keeps everything either one earned', () => {
    const out = merge(
      { market: { step: 3, flags: 1, keeps: 1, best: [5, 1], time: [9000], slot: [2] } },
      { market: { step: 1, done: 1, flags: 4, keeps: 2, best: [2, 8], time: [7000, 100], slot: [3] }, house: { step: 1 } },
    );
    expect(out.market).toEqual(rec({ step: 3, done: 1, flags: 5, keeps: 3, best: [5, 8, 0, 0], time: [7000, 100, 0, 0], slot: [3, 0, 0, 0, 0, 0, 0, 0] }));
    expect(out.house.step).toBe(1);
  });
  it('the slot follows the side further along, whichever was saved later', () => {
    const l = { fair: { step: 2, slot: [7] } }; const c = { fair: { step: 1, slot: [1] } };
    expect(merge(l, c, { cloudAt: 9, localAt: 1 }).fair.slot[0]).toBe(7);
    expect(merge(c, l, { cloudAt: 1, localAt: 9 }).fair.slot[0]).toBe(7);
  });
  it('level: the side that changed it since the last sync, else the one saved later', () => {
    const was = { fair: { step: 1, slot: [1] } }; const now = { fair: { step: 1, slot: [2] } };
    const base = fresh({ placeStories: was });
    expect(merge(now, was, { base, cloudAt: 9, localAt: 1 }).fair.slot[0]).toBe(2);
    expect(merge(was, now, { base, cloudAt: 1, localAt: 9 }).fair.slot[0]).toBe(2);
    expect(merge(was, now, { cloudAt: 9, localAt: 1 }).fair.slot[0]).toBe(2);
    expect(merge(was, now, { cloudAt: 1, localAt: 9 }).fair.slot[0]).toBe(1);
  });
  it('a side from before the stories changes nothing', () => {
    const l = { house: rec({ step: 2, keeps: 1 }) };
    expect(mergePlaceStories(l, {}, undefined, true)).toEqual(l);
    expect(mergePlaceStories({}, l, undefined, false)).toEqual(l);
  });
});

describe('a find-only thing to wear', () => {
  beforeEach(register);
  afterEach(unregister);
  it('is hers with its keepsake bit, on the write and on every load', () => {
    const p = createProgression(memoryStorage());
    record(p, 'market', { keeps: 1 });
    expect(p.state.unlocked.accessories).not.toContain('teststoryribbon');
    record(p, 'market', { keeps: 1 << 2 });
    expect(p.state.unlocked.accessories).toContain('teststoryribbon');
    expect(fresh({ placeStories: { market: { keeps: 4 } } }).unlocked.accessories).toContain('teststoryribbon');
    expect(storyAccessories().teststoryribbon).toEqual({ name: 'Test Ribbon', slot: 'collar', price: 0, prize: true, story: 'market' });
  });
});

// every card, the Seaside's too: it is there only with its switch on (cards.js cardsNow)
const raftCards = () => { setRaftForced(true); setRoundupForced(true); setTeaselForced(true); setPocketForced(true); setSavanna(true); setHollow(true); setTerraces(true); setLakefen(true); setDunes(true); setGreatwall(true); setBonebrook(true); try { return cardsNow(); } finally { setRaftForced(null); setRoundupForced(null); setTeaselForced(null); setPocketForced(null); setSavanna(null); setHollow(null); setTerraces(null); setLakefen(null); setDunes(null); setGreatwall(null); setBonebrook(null); } };

describe('the rules every built story keeps (src/placestory/list.js)', () => {
  const rows = Object.entries(PLACE_STORIES);
  it('has a known place, its module, a card, its own wear ids and bits, and quiet ids that are real jobs', () => {
    const ids = [];
    const cards = raftCards();
    for (const [place, row] of rows) {
      expect(STORY_PLACE_IDS).toContain(row.record ?? place);
      expect(existsSync(row.module), row.module).toBe(true);
      expect(cards[place], `${place} has no card in cards.js`).toBeTruthy();
      if (!STORY_TEXT[place] && !JOB_CARD_TEXT[place]) expect(cards[place].done, `${place} has no usual card, so it needs done lines`).toBeTruthy();
      expect(new Set((row.wear ?? []).map((w) => w.bit)).size).toBe((row.wear ?? []).length);
      for (const w of row.wear ?? []) { ids.push(w.id); expect(w.bit >= 0 && w.bit < 30).toBe(true); expect(BASE_ACCESSORY_IDS).not.toContain(w.id); expect(CATALOG.accessories[w.id]?.story).toBe(place); }
      for (const q of row.quiet ?? []) expect(jobsFor(place).map((j) => j.id)).toContain(q);
    }
    expect(new Set(ids).size).toBe(ids.length);
    for (const place of Object.keys(cards)) expect(PLACE_STORIES[place], `${place} has a card and no story`).toBeTruthy();
  });
  it('says nothing from the series in the everyday set', () => {
    withOffWords(() => {
      const say = (t) => (typeof t === 'function' ? t() : t);
      const full = rec({ step: 99, done: 1, flags: LIMITS.bits, keeps: LIMITS.bits });
      const texts = [
        ...Object.values(raftCards()).flatMap((c) => [c.title, c.preview, ...(c.done ?? []), ...(c.soFar?.(rec({ step: 1 })) ?? [])]),
        ...rows.flatMap(([, r]) => [r.journal?.title ?? '', r.journal?.line(full) ?? '', ...(r.wear ?? []).map((w) => w.name)]),
      ].map(say);
      expect(texts.map((t) => bannedIn(t)).filter(Boolean)).toEqual([]); // (bannedIn: null for a clean line)
    });
  });
  it('leaves the six older stories’ rule alone: no new place waits for its story', () => {
    expect(Object.keys(STORY_DONE_STEP)).toEqual(['reef', 'treehouse', 'jungle', 'moon', 'crystal', 'snowville']);
    for (const p of STORY_PLACE_IDS.filter((id) => JOB_PLACES.includes(id) && !STORY_DONE_STEP[id])) expect(storyDone(p, { placeStories: { [p]: { step: 1 } } })).toBe(true);
  });
});

describe('jobs stay open, but one a story borrows', () => {
  beforeEach(register);
  afterEach(() => { unregister(); coop.two = false; });
  const cheese = { id: 'market-cheese' }; const other = { id: 'market-other' };
  const state = { placeStories: {} };
  it('quiets only the borrowed job, until the story is done', () => {
    expect(quietStoryJobs('market', state, undefined, [cheese, other])).toEqual([other]);
    expect(quietStoryJobs('market', state, undefined, [cheese])).toBeNull();
    expect(quietStoryJobs('market', state, undefined, cheese)).toBeNull();
    expect(quietStoryJobs('market', state, undefined, other)).toBe(other);
    expect(quietStoryJobs('market', state, undefined, null)).toBeNull();
    expect(quietStoryJobs('market', { placeStories: { market: { done: 1 } } }, undefined, [cheese])).toEqual([cheese]);
    expect(quietStoryJobs('park', state, undefined, [cheese])).toEqual([cheese]);
  });
  it('quiets nothing in a room or with a second cat: no story runs there', () => {
    expect(quietStoryJobs('market', state, 7, [cheese])).toEqual([cheese]);
    coop.two = true;
    expect(quietStoryJobs('market', state, undefined, [cheese])).toEqual([cheese]);
  });
});

describe('the start card', () => {
  const cards = { market: { title: 'Test', preview: 'A boat sits still.', soFar: (r) => [`Swaps: ${r.slot[0]}`], done: ['The boat sails.'] }, park: { title: 'P', preview: 'x' } };
  it('previews, then tells only what she has done, then the done lines', () => {
    expect(placeStoryCard('market', {}, true, cards)).toEqual({ title: 'Test', lines: ['A boat sits still.'], finished: false });
    expect(placeStoryCard('market', { placeStories: { market: rec({ step: 1, slot: [2] }) } }, true, cards).lines).toEqual(['Swaps: 2']);
    expect(placeStoryCard('market', { placeStories: { market: rec({ done: 1 }) } }, true, cards)).toEqual({ title: 'Test', lines: ['The boat sails.'], finished: true });
    expect(placeStoryCard('park', { placeStories: { park: rec({ done: 1 }) } }, true, cards)).toBeNull();
    expect(placeStoryCard('market', {}, false, cards)).toBeNull();
    expect(placeStoryCard('fair', {}, true, cards)).toBeNull();
  });
  it('takes the place of the usual card only while the story runs here', async () => {
    register();
    STORY_CARDS.market = cards.market;
    try {
      const usual = cardText('market', {});
      expect(usual.title).toBe(STORY_TEXT.market.title);
      await loadPlaceStory('market', false);
      const session = { cat: {}, carry: null };
      const walk = { progression: createProgression(memoryStorage()), scene: { add() {} }, areaData: {}, ground: { y: () => 0 }, hud: { toast() {} }, log: {}, reducedMotion: false };
      startPlaceStory(session, { sessionStore: { isCurrent: () => true }, areaId: 'market', roomSeed: 5, note: () => {}, walk });
      expect(cardText('market', {}).title).toBe(STORY_TEXT.market.title);
      expect(session.story).toBeNull();
      startPlaceStory(session, { sessionStore: { isCurrent: () => true }, areaId: 'market', note: () => {}, walk });
      expect(placeStoryHere('market')).toBe(true);
      expect(cardText('market', {}).lines).toEqual(['A boat sits still.']);
      expect(wantsAuto({ place: 'market' })).toBe(true);
      session.story?.dispose();
      startPlaceStory(session, { sessionStore: { isCurrent: () => true }, areaId: 'den', note: () => {}, walk });
      expect(placeStoryHere('market')).toBe(false);
    } finally {
      STORY_CARDS.market = BUILT_CARD;
      unregister();
    }
  });
});

describe('the journal page', () => {
  it('appears once the story has a line, escaped, and not before', () => {
    const rows = { market: TEST.ROW };
    expect(storyPagesHtml({}, rows)).toBe('');
    expect(storyPagesHtml({ market: rec({ step: 1 }) }, rows)).toBe('');
    const html = storyPagesHtml({ market: rec({ done: 1 }) }, rows);
    expect(html).toContain('A &lt;Test&gt; Story');
    expect(html).toContain('Told.');
  });
});

describe('a story on a real walk', () => {
  beforeAll(() => areas.ensureAll(['market']));
  beforeEach(async () => {
    globalThis.document = fakeDocument();
    register();
    Object.assign(TEST.log, { starts: 0, updates: 0, disposed: 0, crash: false, host: null });
    await loadPlaceStory('market', false);
  });
  afterEach(() => { delete globalThis.document; unregister(); coop.two = false; });

  const atMarket = (save = () => {}) => walkHarness({
    save: (p) => { p.addPoints(9999); p.buy('areas', 'market'); p.state.unlocked.areas.push('market'); p.setArea('market'); save(p); },
  });
  const interactionsFor = (h, session, prompts) => createInteractions({
    MP: false, pid: 'me', getCloud: () => null, getPsecret: () => null, getSession: () => session, getIsTouch: () => false,
    player: { speed: 0, zooming: false, inWater: false, swimming: false, perchY: 0, forward: () => session.cat.position.clone().set(0, 0, -1), halt() {}, canFloat: false },
    progression: h.progression, log: { awardOnce: () => 0, award: () => 0, count: () => 0 },
    hud: { setPrompt: (t) => prompts.push(t), toast() {}, setObjective() {}, setBadges() {} },
    audio: { trill() {} }, catVoice() {}, snapPhoto() {}, petNameFor: () => 'x', completeBoop() {},
  });
  const start = (h, opts = {}) => { h.w.startWalk({ areaOverride: 'market', ...opts }); return h.getSession(); };

  it('starts, offers its prompt, advances and finishes, and leaves nothing behind', () => {
    const h = atMarket();
    const session = start(h);
    expect(session.areaId).toBe('market');
    expect(session.story).toBeTruthy();
    expect(TEST.log.starts).toBe(1);
    expect(session.scene.getObjectByName('teststory-prop')).toBeTruthy();
    session.story.update(0.016, 0, session.cat.position);
    expect(TEST.log.updates).toBe(1);
    const paid = [];
    TEST.log.host.walk.log.awardOnce = (type, key) => { paid.push([type, key]); return 25; };

    const prompts = [];
    const api = interactionsFor(h, session, prompts);
    session.cat.position.set(TEST.SPOT.x, 0, TEST.SPOT.z);
    for (let i = 1; i <= 3; i++) {
      api.updateInteractions(session);
      expect(session.prompt.kind).toBe('story');
      expect(prompts.at(-1)).toBe('E — test the story');
      api.handleInteract(session);
      expect(h.progression.state.placeStories.market.step).toBe(i);
    }
    expect(h.progression.state.placeStories.market.done).toBe(1);
    expect(paid).toEqual([['quest', 'placestory-market']]); // once, and by an award type the save already knows
    expect(session.story.jump()).toBe(true);
    session.story.meow(session.cat.position);
    expect(h.progression.state.placeStories.market.slot[1]).toBe(1);
    session.cat.position.set(30, 0, 30);
    api.updateInteractions(session);
    expect(session.prompt?.kind).not.toBe('story');

    const { scene, areaData } = session;
    expect(areaData.colliders.some((c) => c.testStory)).toBe(true);
    h.w.endWalk();
    expect(TEST.log.disposed).toBe(1);
    expect(scene.getObjectByName('teststory-prop')).toBeUndefined();
    expect(areaData.colliders.some((c) => c.testStory)).toBe(false);
  }, 90_000);

  it('a walk begun again holds what the slot says, and puts back what the story opened', () => {
    const h = atMarket((p) => record(p, 'market', { step: 1, done: true, flags: 1, slot: [0, 1] }));
    const session = start(h);
    expect(TEST.log.host.holding()).toBe('button');
    const held = session.carry.mouth.held;
    expect(held).toMatchObject({ job: true, story: true, label: 'test button' });
    expect(tickRain(session.carry.mouth, 60, true)).toBe(false);
    expect(walkEndMarks(session.carry.mouth, 'market', 1)).toEqual([]);
    expect(session.areaData.perches.some((p) => p.testStory)).toBe(true);
    const prompts = [];
    session.cat.position.set(30, 0, 30);
    interactionsFor(h, session, prompts).updateInteractions(session);
    expect(session.prompt?.kind).not.toBe('drop');
    h.w.endWalk();
  }, 90_000);

  it('says it was picked up again', () => {
    const h = atMarket();
    start(h, { resume: { seed: 9, stamp: 'walk-1', x: 1, z: 1, yaw: 0, startPoints: 0, discoveries: 0, greeted: 0, clanPaid: {}, carried: 0, collected: [], scenics: [], goals: [], paid: [], enemies: { scuffled: [], forgiven: [] }, tries: 1 } });
    expect(TEST.log.host.resumed).toBe(true);
    h.w.endWalk();
  }, 90_000);

  it('promises nothing when the story will not start', () => {
    const keep = TEST.story.start;
    TEST.story.start = () => { throw new Error('teststory will not start'); };
    try {
      const h = atMarket();
      const session = start(h);
      expect(session.story).toBeNull();
      expect(placeStoryHere('market')).toBe(false);
      h.w.endWalk();
    } finally { TEST.story.start = keep; }
  }, 90_000);

  it('has no story in a room', () => {
    const h = atMarket();
    const session = start(h, { roomSeed: 1234 });
    expect(session.story).toBeNull();
    expect(TEST.log.starts).toBe(0);
    h.w.endWalk();
  }, 90_000);

  it('pauses when a second cat joins, and a story that throws ends without ending the walk', () => {
    const h = atMarket();
    const session = start(h);
    coop.two = true;
    session.story.update(0.016, 0, session.cat.position);
    expect(session.story.jump()).toBe(false);
    expect(TEST.log.updates).toBe(0);
    coop.two = false;
    TEST.log.crash = true;
    expect(() => session.story.update(0.016, 0, session.cat.position)).not.toThrow();
    expect(TEST.log.disposed).toBe(1);
    expect(session.scene.getObjectByName('teststory-prop')).toBeUndefined();
    expect(() => h.w.endWalk()).not.toThrow();
    expect(TEST.log.disposed).toBe(1);
  }, 90_000);
});

describe('the hooks the walk keeps (a lost line here turns every story off)', () => {
  const src = (f) => (f === 'game/walk.js' ? readSource('src/game/walk.js') : readFileSync(`src/${f}`, 'utf8'));
  it('shows the story pages on the journal screen', () => {
    expect(readHome()).toContain('${k.storyPagesBelowHtml(s.placeStories, reach)}');
    expect(readHome()).toContain('${k.storyPagesAboveHtml(s.placeStories, s.clanPick?.mine, reach)}');
  });
  it('updates, hears the meow and the jump, and is torn down', () => {
    expect(src('boot/walkframe.js')).toContain('session.story?.update(dt, t, session.cat.position)');
    expect(src('game/interactactions.js')).toContain('session.story?.meow(session.cat.position)');
    expect(src('game/interactactions.js')).toContain('if (session.story?.jump()) return;');
    expect(src('game/walkend.js')).toContain('session.story?.dispose();');
    expect(src('game/walk.js')).toContain('quietStoryJobs(areaId, state, roomSeed, jobs.pick(');
    expect(src('game/walk.js')).toContain('withPlaceStory(areaId, inRoom, loadHolidayDecor())');
  });
  // (a second copy of the modules: cuestory.js is mocked as a chunk that did not come)
  it('a story cue chunk that does not come: the story still registers, with no marks, and it is noted', async () => {
    vi.resetModules();
    vi.doMock('../src/placestory/cuestory.js', () => { throw new Error('offline'); });
    const cues = await import('../src/cues.js');
    try {
      const hook = await import('../src/placestory/hook.js');
      const { diagnostics } = await import('../src/diagnostics.js');
      cues.setCuesForced(true);
      diagnostics.clear();
      await hook.loadPlaceStory('market', false);
      expect(diagnostics.entries().filter((e) => e.kind === 'area').map((e) => e.count)).toEqual([1]);
      expect(hook.loadPlaceStory('market', false)).not.toBeNull(); // registered without its marks: a later visit tries for them again
      const walk = { progression: createProgression(memoryStorage()), scene: { add() {}, remove() {} }, areaData: {}, ground: { y: () => 0 }, hud: { toast() {} }, log: {}, reducedMotion: false };
      const session = { cat: {}, carry: null };
      hook.startPlaceStory(session, { sessionStore: { isCurrent: () => true }, areaId: 'market', note: () => {}, walk });
      expect(session.story).toBeTruthy();
      expect(hook.placeStoryHere('market')).toBe(true);
      // the story's own chunk failing still leaves no story, and a later walk tries again
      const { PLACE_STORIES: rows } = await import('../src/placestory/list.js');
      const row = rows.house, load = row.load, notes = [];
      row.load = async () => { throw new Error('offline'); };
      try {
        await hook.loadPlaceStory('house', false, (where) => notes.push(where));
        expect(notes).toEqual(['area']);
        expect(hook.loadPlaceStory('house', false)).not.toBeNull();
      } finally { row.load = load; }
    } finally { cues.setCuesForced(null); vi.doUnmock('../src/placestory/cuestory.js'); vi.resetModules(); }
  });
  it('the story host and the cards stay out of start-up', () => {
    for (const f of ['placestory/hook.js', 'placestory/save.js', 'placestory/list.js', 'placestory/journalpage.js']) {
      expect(src(f)).not.toMatch(/from '\.\/(host|cards)\.js'/);
    }
  });
});

describe('format 15: the story `seen` bits', () => {
  const state = (stories) => ({ placeStories: stories });
  it('keeps seen to 30 bits and reads garbage as none; an old record has no seen key', () => {
    expect(cleanRecord({ seen: 3 }).seen).toBe(3);
    expect(cleanRecord({ seen: 2 ** 40 + 5 }).seen).toBe(5);
    for (const bad of [-1, 1.5, '3', null, 0, 2 ** 60]) expect(cleanRecord({ seen: bad }), String(bad)).not.toHaveProperty('seen');
    expect(Object.keys(cleanRecord({ step: 2 }))).toEqual(['step', 'done', 'flags', 'keeps', 'best', 'time', 'slot']);
  });
  it('a seen-only record is kept; a blank one is not', () => {
    expect(cleanPlaceStories({ venice: { seen: 1 } })).toEqual({ venice: expect.objectContaining({ step: 0, done: 0, seen: 1 }) });
    expect(cleanPlaceStories({ venice: { seen: 0 } })).toEqual({});
  });
  it('merge ORs the two devices’ bits and loses none; a change ORs too', () => {
    const merged = mergePlaceStories({ venice: rec({ seen: 1 }) }, { venice: rec({ seen: 2, step: 1 }) }, undefined, true);
    expect(merged.venice.seen).toBe(3);
    expect(mergePlaceStories({ venice: rec({ step: 1 }) }, {}, undefined, true).venice).not.toHaveProperty('seen');
    const s = state({});
    expect(writePlaceStory(s, 'venice', { seen: 1 })).toBe(true);
    expect(writePlaceStory(s, 'venice', { seen: 2 })).toBe(true);
    expect(writePlaceStory(s, 'venice', { seen: 2 })).toBe(false);
    expect(s.placeStories.venice.seen).toBe(3);
  });
  it('the trap check: a { seen: 1 } record behaves as no record, for every story row', () => {
    const lonely = { seen: 1, step: 0, done: 0 };
    setRaftForced(true); setTeaselForced(true); setRoundupForced(true); setPocketForced(true); setSavanna(true); setHollow(true); setTerraces(true); setLakefen(true); setDunes(true); setGreatwall(true); setBonebrook(true);
    try {
      for (const [place, row] of Object.entries(PLACE_STORIES)) {
        const key = row.record ?? place;
        const withIt = { placeStories: { [key]: lonely } };
        const without = { placeStories: {} };
        expect(storyPagesHtml(withIt.placeStories), `${place} journal`).toBe(storyPagesHtml(without.placeStories));
        expect(placeStoryCard(place, withIt, true), `${place} card`).toEqual(placeStoryCard(place, without, true));
        expect(placeTeaser(place, withIt), `${place} teaser`).toEqual(placeTeaser(place, without));
        expect(storyLine(place, withIt), `${place} line`).toEqual(storyLine(place, without));
        expect(storyBegun(cleanRecord(lonely)), place).toBe(false);
      }
    } finally { setRaftForced(null); setTeaselForced(null); setRoundupForced(null); setPocketForced(null); setSavanna(null); setHollow(null); setTerraces(null); setLakefen(null); setDunes(null); setGreatwall(null); setBonebrook(null); }
  });
  it('a format-14 save loads unchanged (no seen), says 16, and round-trips', () => {
    const old = JSON.parse(readFileSync(new URL('./fixtures/saves/save-format14-2026-12-14.json', import.meta.url), 'utf8'));
    const once = sanitizeSave(old);
    expect(once.format).toBe(SAVE_FORMAT);
    expect(once.placeStories).toEqual(old.placeStories);
    for (const r of Object.values(once.placeStories)) expect(r).not.toHaveProperty('seen');
    expect(once.unlocked.accessories.filter((a) => ['tideboots', 'goldmask', 'moonmask', 'foxmask', 'glassbell', 'bellribbon'].includes(a))).toEqual([]);
    const twice = sanitizeSave(JSON.parse(JSON.stringify(once)));
    expect(twice).toEqual(once);
  });
  it('the six Venice things to wear are catalogue prizes owned by their keeps bits only', () => {
    const rows = { tideboots: ['feet', 1], goldmask: ['face', 2], moonmask: ['face', 3], foxmask: ['face', 4], glassbell: ['collar', 5], bellribbon: ['neck', 6] };
    for (const [id, [slot, bit]] of Object.entries(rows)) {
      expect(CATALOG.accessories[id], id).toMatchObject({ slot, story: 'venice', prize: true, price: 0 });
      const owned = sanitizeSave({ version: 4, placeStories: { venice: { keeps: 1 << bit } } }).unlocked.accessories;
      expect(owned.filter((a) => Object.hasOwn(rows, a))).toEqual([id]);
    }
    expect(sanitizeSave({ version: 4, placeStories: { venice: { keeps: 1 } } }).unlocked.accessories.filter((a) => Object.hasOwn(rows, a))).toEqual([]);
    const flags = (1 << 4) | (1 << 5) | (1 << 6) | (1 << 7);
    expect(sanitizeSave({ version: 4, placeStories: { venice: { flags, time: [41000, 0, 0, 0] } } }).placeStories.venice).toMatchObject({ flags, time: [41000, 0, 0, 0] });
  });
});
