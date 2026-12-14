// The Long Dry's story core (M1; docs/superpowers/plans/2026-12-05-long-dry.md): the switch (on by default, ?longdry=0 turns it off), the one
// new story record `longdry` (shared by five territories), the card, the journal page, and the shared chapter part. No chapter
// plays yet.
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { longDryOn, setLongDryForced } from '../src/longdryflag.js';
import { PLACE_STORIES } from '../src/placestory/list.js';
import { STORY_PLACE_IDS, cleanRecord, cleanPlaceStories } from '../src/placestory/save.js';
import { RESERVED_PLACE_IDS } from '../src/reservedplaces.js';
import { writePlaceStory } from '../src/placestory/change.js';
import { mergePlaceStories } from '../src/placestory/merge.js';
import { createPlaceStory } from '../src/placestory/host.js';
import { loadPlaceStory, startPlaceStory, quietStoryJobs, placeStoryHere, storyRow } from '../src/placestory/hook.js';
import { placeStoryCard } from '../src/placestory/cards.js';
import { createChapter, createHush, createLadder, createClue } from '../src/placestory/longdry/core.js';
import { TERRITORIES, trustBit, clueBit } from '../src/placestory/longdry/rules.js';
import { storyPagesHtml } from '../src/journal.js';
import { cardText } from '../src/ui/storycard.js';
import { startStoryCard } from '../src/game/walkcards.js';
import { createProgression, sanitizeSave, CATALOG, BASE_ACCESSORY_IDS } from '../src/progression.js';
import { mergeSaves, useSaveTools } from '../src/catmerge.js';
import { mergeJobs } from '../src/jobs/jobsave.js';
import { mergeColony } from '../src/colony.js';
import { mergeUsage } from '../src/usage.js';
import { sanitizeMarks, MARK_AREAS } from '../src/marks.js';
import { CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX } from '../src/customcats.js';
import { OUTFIT_IDS, sameWear } from '../src/outfits.js';
import { setJobsForced } from '../src/jobs/jobflag.js';
import { coop } from '../src/coopseam.js';
import { setCuesForced } from '../src/cues.js';
import { loadMarks } from '../src/cuegoal.js';
import { memoryStorage } from './helpers/storage.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { walkHarness, fakeDocument, areas } from './helpers/walkharness.js';

useSaveTools({ CATALOG, sanitizeSave, mergeColony, mergeUsage, sanitizeMarks, MARK_AREAS, CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, OUTFIT_IDS, sameWear, mergeJobs });
const fresh = (over = {}) => sanitizeSave({ version: 4, ...over });
const rec = (over = {}) => ({ ...cleanRecord({}), ...over });
const saga = rec({ step: 1, flags: trustBit('woods') | clueBit('woods'), slot: [1, 0, 0, 0, 0, 0, 0, 0] });
const picked = (mine, placeStories = {}) => ({ clanPick: { mine }, placeStories });

afterEach(() => { setLongDryForced(null); setJobsForced(null); coop.two = false; });

describe('the switch', () => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'location');
  afterEach(() => { if (had) Object.defineProperty(globalThis, 'location', had); else delete globalThis.location; });
  it('is on unless the address says ?longdry=0', () => {
    expect(longDryOn()).toBe(true);
    for (const [search, on] of [['', true], ['?longdry', true], ['?longdry=0', false], ['?perf&longdry=0', false], ['?longdry=yes', true], ['?longdry=1', true], ['?perf&longdry=1', true]]) {
      globalThis.location = { search };
      expect(longDryOn(), search).toBe(on);
    }
  });
});

describe('the five rows', () => {
  it('share the one record, and only one of them has the journal page', () => {
    const rows = TERRITORIES.map((t) => PLACE_STORIES[t]);
    for (const [i, row] of rows.entries()) {
      expect(row.record).toBe('longdry');
      expect(row.module).toBe(`src/placestory/longdry/${TERRITORIES[i]}.js`);
      expect(row.wear).toBeUndefined();
      expect(row.quiet).toBeUndefined(); // (every job waits while a part is played: hook.js storyHolds)
    }
    expect(rows.filter((r) => r.journal)).toHaveLength(1);
    expect(Object.entries(PLACE_STORIES).filter(([, r]) => r.record).map(([p]) => p).sort()).toEqual([...TERRITORIES].sort());
  });
  it('are not there at all with the switch off', async () => {
    setLongDryForced(false); // on for everyone since the switch-on: these check the switch-off path
    for (const t of TERRITORIES) {
      expect(storyRow(t)).toBeNull();
      expect(loadPlaceStory(t, false)).toBeNull();
      const session = { cat: {} };
      startPlaceStory(session, { sessionStore: { isCurrent: () => true }, areaId: t, note: () => {}, walk: {} });
      expect(session.story).toBeNull();
      expect(placeStoryHere(t)).toBe(false);
    }
    expect(storyRow('market')).toBe(PLACE_STORIES.market);
    setLongDryForced(true);
    for (const t of TERRITORIES) expect(storyRow(t)).toBe(PLACE_STORIES[t]);
  });
  it('a territory walk with jobs off asks for no story card with the switch off', () => {
    setLongDryForced(false); // on for everyone since the switch-on: these check the switch-off path
    setJobsForced(false);
    for (const t of TERRITORIES) {
      const session = {};
      startStoryCard(session, t, { isCurrent: () => false }, () => {}, () => ({}));
      expect(session.storyOn, t).toBe(false);
    }
  });
  it('hold the jobs only while a part is due, and never with the switch off', () => {
    setLongDryForced(false); // on for everyone since the switch-on: these check the switch-off path
    const jobs = [{ id: 'woods-a' }];
    expect(quietStoryJobs('woods', { clanPick: { mine: 'woods' }, placeStories: {} }, undefined, jobs)).toBe(jobs);
    setLongDryForced(true);
    expect(quietStoryJobs('woods', { clanPick: { mine: 'woods' }, placeStories: {} }, undefined, jobs)).toBeNull();
    expect(quietStoryJobs('woods', { clanPick: { mine: 'woods' }, placeStories: { longdry: rec({ done: 1 }) } }, undefined, jobs)).toBe(jobs);
    expect(quietStoryJobs('woods', { placeStories: {} }, undefined, jobs)).toBe(jobs);
  });
});

describe('the saved game: one new story record, nothing else', () => {
  const OLD = JSON.parse(readFileSync(new URL('./fixtures/save-2026-11-19.json', import.meta.url), 'utf8'));
  it('an old save loads with no record, the switch off or on', () => {
    const off = sanitizeSave(structuredClone(OLD));
    setLongDryForced(true);
    const on = sanitizeSave(structuredClone(OLD));
    expect(off.placeStories).toEqual({});
    expect(on).toEqual(off);
    expect(JSON.stringify(off)).not.toMatch(/longdry/i);
    expect([off.catRanks, off.catRanksSince]).toEqual([{}, null]); // (cleaning never converts: that is the load's step, catranks.js)
  });
  it('the new id is the only addition to the ids a save may hold (the Long Dry\u2019s; Mochi\u2019s, the owner\u2019s change A of 2026-12-06, comes after it)', () => {
    expect(STORY_PLACE_IDS).toEqual(['neighborhood', 'park', 'seaside', 'docks', 'farm', 'market', 'greenhouse', 'house', 'fair', 'lighthouse', 'roofs', 'longdry', 'mochi', 'snowville', ...RESERVED_PLACE_IDS]); // (the ladder's reserved ids, save format 13, come after)
    for (const t of TERRITORIES) expect(cleanPlaceStories({ [t]: { step: 1 } })).toEqual({});
  });
  it('the record is kept and cleaned like every other, and a blank one is left out', () => {
    expect(fresh({ placeStories: { longdry: saga } }).placeStories).toEqual({ longdry: saga }); // (also with the switch off: never dropped)
    expect(cleanPlaceStories({ longdry: { step: 500, flags: -1, slot: [999], extra: 'x' } }).longdry).toEqual(rec({ step: 99, slot: [255, 0, 0, 0, 0, 0, 0, 0] }));
    for (const blank of [{}, rec(), 'x', null, [1]]) expect(cleanPlaceStories({ longdry: blank })).toEqual({});
    const p = createProgression(memoryStorage());
    const before = JSON.stringify({ ...p.state, placeStories: undefined });
    p.savePlaceStory((s) => writePlaceStory(s, 'longdry', { step: 1, flags: trustBit('woods'), slot: [0, 1] }));
    expect(JSON.stringify({ ...p.state, placeStories: undefined })).toBe(before);
  });
  it('merges: the larger step, trust and clues from both, the home of the side further along', () => {
    const merge = (l, c, extra = {}) => mergeSaves({ local: fresh({ placeStories: l }), cloud: fresh({ placeStories: c }), ...extra }).save.placeStories;
    const a = { longdry: rec({ step: 1, flags: trustBit('woods') | trustBit('river'), slot: [1] }) };
    const b = { longdry: rec({ step: 2, flags: trustBit('gorge') | clueBit('gorge'), slot: [5] }) };
    for (const [l, c] of [[a, b], [b, a]]) {
      expect(merge(l, c).longdry).toMatchObject({ step: 2, flags: trustBit('woods') | trustBit('river') | trustBit('gorge') | clueBit('gorge') });
      expect(merge(l, c).longdry.slot[0]).toBe(5);
    }
    expect(merge(a, {})).toEqual({ longdry: cleanRecord(a.longdry) });
    expect(merge({}, a)).toEqual({ longdry: cleanRecord(a.longdry) });
    expect(merge({}, {})).toEqual({});
    expect(mergePlaceStories({}, {}, undefined, true)).toEqual({});
  });
  it('the cloud keeps the whole save as one JSON value, so no database change is needed', () => {
    const sql = readFileSync(new URL('../supabase/migrations/0001_setup_v7_v8_saves_profiles.sql', import.meta.url), 'utf8');
    expect(sql).toMatch(/create table if not exists public\.saves[\s\S]{0,200}payload jsonb not null/);
  });
  it('the host writes a territory’s story into the shared record', () => {
    const progression = createProgression(memoryStorage());
    const story = createPlaceStory({ start: (host) => ({ interact() { host.setFlags(trustBit('river')); host.advance(1); host.setSlot(0, 2); } }) }, {
      place: 'river', session: { cat: {} }, resumed: false, note: () => {}, walk: { progression, scene: { add() {} }, areaData: {}, ground: { y: () => 0 }, hud: {}, log: {} },
    });
    story.interact();
    expect(Object.keys(progression.state.placeStories)).toEqual(['longdry']);
    expect(progression.state.placeStories.longdry).toMatchObject({ step: 1, flags: 2 });
    expect(story.host.step()).toBe(1);
    expect(story.host.slot(0)).toBe(2);
  });
});

describe('the start card', () => {
  const lines = (area, mine, record) => placeStoryCard(area, picked(mine, record ? { longdry: record } : {}), true)?.lines ?? null;
  const at = (step, trust = []) => rec({ step, flags: trust.reduce((n, t) => n | trustBit(t), 0), slot: [1] });
  const four = ['river', 'moor', 'pines', 'gorge'];
  const all = () => [
    lines('woods', 'woods'), lines('river', 'woods', at(1, ['woods'])), lines('moor', 'woods', at(1, ['woods', 'river', 'gorge', 'pines'])),
    lines('pines', 'woods', at(1, ['woods', ...four])), lines('moor', 'woods', at(2)), lines('woods', 'woods', at(3)),
  ];
  it('says what is due, in the family’s words', () => {
    expect(all()).toEqual([
      ['The water is failing. Find out why.', 'StormClan’s old cats wait by the fallen log. Follow the sandy path to the left.'],
      ['1 clan trusts you. 4 to go.', 'BrookClan’s old cats wait by the stepping stones. Go left. At the fork, turn sharp right.'],
      ['4 clans trust you. 1 to go.', 'A GaleClan cat is waiting just up the sandy path.'],
      ['The clans are waiting on the island.', 'Take the sandy path to the lake and plank bridge. Walk right up to the tall rock.'],
      ['The Moor’s beavers need a new home.', 'Follow the sandy path to the river, then go west to the wall of sticks.'],
      ['Your clan is waiting for you at camp.', 'Go up, cross the stepping stones to the left, and find the tall rock at camp.'],
    ]);
    expect(placeStoryCard('woods', picked('woods'), true)).toEqual({ title: 'The Long Dry', lines: ['The water is failing. Find out why.', 'StormClan’s old cats wait by the fallen log. Follow the sandy path to the left.'], finished: false });
  });
  it('and in the everyday words, with nothing from the series', () => {
    withOffWords(() => {
      const said = all().flat();
      expect(said[2]).toBe('1 crew trusts you. 4 to go.');
      expect(said[3]).toBe('River Crew’s old cats wait by the stepping stones. Go left. At the fork, turn sharp right.');
      expect(said[6]).toBe('The crews are waiting on the island.');
      expect(said[10]).toBe('Your crew is waiting for you at home base.');
      expect(said.map((t) => bannedIn(t)).filter(Boolean)).toEqual([]);
    });
  });
  it('is no card where nothing is due, with no clan picked, or where the story does not run', () => {
    expect(lines('river', 'woods')).toBeNull();
    expect(lines('woods', null)).toBeNull();
    expect(lines('woods', 'woods', rec({ step: 4, done: 1 }))).toBeNull();
    expect(placeStoryCard('woods', picked('woods'), false)).toBeNull();
  });
});

describe('the journal page', () => {
  const clues = (...t) => rec({ step: 1, flags: t.reduce((n, x) => n | clueBit(x), 0) | trustBit('woods') });
  it('is not there with the switch off, even with a record', () => {
    setLongDryForced(false); // on for everyone since the switch-on: these check the switch-off path
    expect(storyPagesHtml({})).toBe('');
    expect(storyPagesHtml({ longdry: clues('woods') })).toBe('');
  });
  it('shows one page: each clue she has in words, and how many clans trust her', () => {
    setLongDryForced(true);
    const empty = storyPagesHtml({});
    expect(empty.match(/story-page/g)).toHaveLength(1);
    expect(empty).toContain('The Long Dry');
    expect(empty).toContain('>0 of 5 clans trust you.<');
    expect(empty).not.toMatch(/🪵|🦶|💦|🌊/);
    expect(storyPagesHtml({ longdry: clues('woods', 'moor') })).toContain('>1 of 5 clans trust you.<');
    expect(storyPagesHtml({ longdry: clues(...TERRITORIES) })).toMatch(/🪵 A stick[\s\S]*🦶 A print[\s\S]*💦 Big rings[\s\S]*🌊 Water[\s\S]*🏞️ A new pond/);
    withOffWords(() => {
      const html = storyPagesHtml({});
      expect(html).toContain('0 of 5 crews trust you.');
      expect(bannedIn(html.replace(/<[^>]+>/g, ' '))).toBeFalsy();
    });
  });
});

describe('the shared chapter part', () => {
  const rig = (over = {}) => {
    const calls = [];
    const intruder = { here: null };
    const session = {
      intruders: { update: () => calls.push('intruders'), current: () => intruder.here },
      rival: { update: () => calls.push('rival') },
      clanFight: { update: () => calls.push('fight'), uiShowing: null },
      ...over,
    };
    const run = () => { calls.length = 0; session.intruders.update(); session.rival.update(); session.clanFight.update(); return calls.slice(); };
    return { session, run, intruder };
  };
  it('hushes intruders and border fights, and puts each back as it was', () => {
    const { session, run, intruder } = rig();
    const was = [session.intruders.update, session.rival.update, session.clanFight.update];
    const hush = createHush(session);
    hush.apply(); hush.apply();
    expect(run()).toEqual([]);
    intruder.here = { visit: 1 }; // one already crossing finishes its route
    expect(run()).toEqual(['intruders']);
    hush.restore();
    expect([session.intruders.update, session.rival.update, session.clanFight.update]).toEqual(was);
    expect(run()).toEqual(['intruders', 'rival', 'fight']);
  });
  it('waits for what is built later, leaves a frozen stand-in and a fight in progress alone', () => {
    const none = Object.freeze({ update() {} });
    const session = { intruders: none, clanFight: { update() {}, uiShowing: 'fight' } };
    const was = session.clanFight.update;
    const hush = createHush(session);
    expect(() => hush.apply()).not.toThrow();
    expect(session.clanFight.update).toBe(was);
    session.rival = { update() {} };
    const rival = session.rival.update;
    hush.apply();
    expect(session.rival.update).not.toBe(rival);
    hush.restore();
    expect(session.rival.update).toBe(rival);
  });
  const host = (session, state) => ({ place: 'woods', session, progression: { state }, record: () => cleanRecord(state.placeStories.longdry) });
  it('a chapter runs only when it is due, and an open one is hushed until it goes', async () => {
    const { session, run } = rig();
    expect(createChapter('woods').start(host(session, picked(null)))).toBeNull();
    expect(createChapter('woods').start(host(session, picked('river')))).toBeNull();
    // (a stub shows its card and nothing else: nothing is hushed)
    expect(createChapter('woods').start(host(session, picked('woods')))).toEqual({});
    expect(run()).toHaveLength(3);
    const seen = [];
    const chapter = createChapter('woods', (h, due) => ({ update: () => seen.push(due.kind), dispose: () => seen.push('gone') }));
    const live = chapter.start(host(session, picked('woods')));
    await null;
    expect(run()).toEqual([]); // before the first frame
    live.update(0.016, 0, null);
    live.paused(); // a second cat on the screen: ordinary clan life again
    expect(run()).toHaveLength(3);
    live.update(0.016, 0, null);
    expect(run()).toEqual([]);
    live.dispose();
    expect(run()).toHaveLength(3);
    expect(seen).toEqual(['prologue', 'prologue', 'gone']);
  });
  it('the deep-water help’s Pillar (?cues=1) goes with the story, before or after its code has loaded', async () => {
    setCuesForced(true);
    const rig = () => {
      const scene = new THREE.Scene();
      const stones = new THREE.Mesh(new THREE.BoxGeometry(8, 0.1, 1.5));
      stones.name = 'steppingStones';
      stones.position.set(20.5, 0, -11.5);
      scene.add(stones);
      const live = createChapter('woods', () => ({ update() {} })).start({
        ...host({}, picked('woods')), scene, ground: { y: () => 0 }, say: () => {}, add: (o) => { scene.add(o); return o; },
        areaData: { waters: [{ id: 'r', kind: 'rect', minX: -40, maxX: 120, minZ: -14, maxZ: -9, shallow: 1.2 }] },
      });
      const step = () => live.update(0.1, 0, { x: 10, z: -10.2 }); // stopped at the deep line, by the stones
      return { live, step, pillar: () => scene.getObjectByName('cue:pillar') };
    };
    try {
      const walked = rig();
      await loadMarks();
      walked.step();
      expect(walked.pillar()).toBeTruthy();
      walked.live.dispose();
      expect(walked.pillar()).toBeUndefined();
      expect(() => walked.live.dispose()).not.toThrow();
      const early = rig();
      early.live.dispose(); // left before the marks arrived
      await loadMarks();
      early.step();
      expect(early.pillar()).toBeUndefined();
    } finally { setCuesForced(null); }
  });
  it('the help ladder climbs only after time without progress: ears, steps, scent', () => {
    const ladder = createLadder({ ears: 10, steps: 20, scent: 30 });
    expect(ladder.update(9)).toBe(0);
    expect(ladder.update(2)).toBe(1);
    expect(ladder.update(10)).toBe(2);
    expect(ladder.update(100)).toBe(3);
    ladder.progress();
    expect(ladder.level).toBe(0);
    expect(ladder.update(NaN)).toBe(0);
  });
  it('a clue is kept by touching it, once', () => {
    const progression = createProgression(memoryStorage());
    const added = [];
    const story = createPlaceStory({ start: (h) => {
      const clue = createClue(h, { territory: 'moor', mesh: new THREE.Object3D(), x: 2, z: 3, reach: 1 });
      return { interact() { added.push(clue.near({ x: 9, z: 9 }), clue.near({ x: 2.5, z: 3 }), clue.take(), clue.take(), clue.near({ x: 2.5, z: 3 })); } };
    } }, { place: 'moor', session: { cat: {} }, resumed: false, note: () => {}, walk: { progression, scene: { add() {} }, areaData: {}, ground: { y: () => 0 }, hud: {}, log: {} } });
    story.interact();
    expect(added).toEqual([false, true, true, false, false]);
    expect(progression.state.placeStories.longdry.flags).toBe(clueBit('moor'));
    story.dispose();
  });
});

describe('on a real walk', () => {
  beforeAll(() => areas.ensureAll(['woods']));
  beforeEach(() => { globalThis.document = fakeDocument(); });
  afterEach(() => { delete globalThis.document; });
  const walk = () => {
    const h = walkHarness({ save: (p) => { p.setTutorialFirst('done'); p.state.unlocked.areas.push('woods'); p.setArea('woods'); p.state.clanPick.mine = 'woods'; p.state.tutorial.camp = true; } }); // (her home camp already shown: the guided walk there has no story)
    h.w.startWalk({ areaOverride: 'woods' });
    return h;
  };
  it('with the switch off there is no story, and the save gains nothing', async () => {
    setLongDryForced(false); // on for everyone since the switch-on: these check the switch-off path
    await loadPlaceStory('woods', false);
    const h = walk();
    expect(h.getSession().story).toBeNull();
    expect(cardText('woods', h.progression.state, { jobCard: true }).title).not.toBe('The Long Dry');
    h.w.endWalk();
    expect(h.progression.state.placeStories).toEqual({});
  }, 90_000);
  it('with it on, her home walk has the card, ordinary clan life goes on, and nothing is saved yet', async () => {
    setLongDryForced(true);
    await loadPlaceStory('woods', false);
    const h = walk();
    const session = h.getSession();
    expect(session.story).toBeTruthy();
    expect(cardText('woods', h.progression.state, { jobCard: true })).toEqual({ title: 'The Long Dry', lines: ['The water is failing. Find out why.', 'StormClan’s old cats wait by the fallen log. Follow the sandy path to the left.'], finished: false });
    const was = session.intruders.update;
    session.story.update(0.016, 0, session.cat.position);
    expect(session.intruders.update).toBe(was);
    h.w.endWalk();
    expect(h.progression.state.placeStories).toEqual({});
  }, 90_000);
  it('has no story in a room', async () => {
    setLongDryForced(true);
    await loadPlaceStory('woods', false);
    const h = walkHarness({ save: (p) => { p.setTutorialFirst('done'); p.state.unlocked.areas.push('woods'); p.setArea('woods'); p.state.clanPick.mine = 'woods'; p.state.tutorial.camp = true; } }); // (her home camp already shown: the guided walk there has no story)
    h.w.startWalk({ areaOverride: 'woods', roomSeed: 7 });
    expect(h.getSession().story).toBeNull();
    h.w.endWalk();
  }, 90_000);
});
