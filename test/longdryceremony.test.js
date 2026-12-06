// The Long Dry, M8: the ceremony (src/placestory/longdry/ceremony.js). After the dam, a walk in her clan's territory finds the
// clan gathered at camp; she is given the story title and the beaver stick, and the story is over. The cat she walks is made a
// warrior; nothing else but the story's own record is saved. The story stays behind ?longdry=1. docs/superpowers/plans/2026-12-05-long-dry.md.
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import { setLongDryForced, longDryOn } from '../src/longdryflag.js';
import { setGrow } from '../src/grow.js';
import { loadPlaceStory, quietStoryJobs } from '../src/placestory/hook.js';
import { placeStoryCard } from '../src/placestory/cards.js';
import { storyPagesHtml } from '../src/placestory/journalpage.js';
import { cleanRecord } from '../src/placestory/save.js';
import { TERRITORIES, trustBit, clueBit } from '../src/placestory/longdry/rules.js';
import { ceremonyWords } from '../src/placestory/longdry/ceremonywords.js';
import { damWords } from '../src/placestory/longdry/damwords.js';
import { CAMP_WAYS, STAND } from '../src/placestory/longdry/ceremony.js';
import { campLayout } from '../src/world/camplayout.js';
import { isWalkableAt, isWadeableAt } from '../src/player.js';
import { coop } from '../src/coopseam.js';
import { RANK_KEYS, rankWord } from '../src/wordset.js';
import { withOffWords, withOffWordsAsync, bannedIn } from './helpers/offwords.js';
import { walkHarness, fakeDocument, areas } from './helpers/walkharness.js';
import * as THREE from 'three';

afterEach(() => { setLongDryForced(null); setGrow(null); coop.two = false; });

const rec = (over = {}) => ({ ...cleanRecord({}), ...over });
const ALL = TERRITORIES.reduce((n, t) => n | trustBit(t) | clueBit(t), 0);
const home = (over = {}) => rec({ step: 3, flags: ALL, slot: [1], ...over });
const LOOK = { coat: 'ginger', marks: 'white', pattern: 'tabby', fur: 'short', eyes: 'green', size: 'medium' };
const made = (p, walks) => {
  p.state.customCats = [{ id: 'mine1', name: 'Pickles', personality: 'keenNose', look: LOOK }];
  p.state.equipped.custom = 'mine1';
  p.state.walks = { park: walks };
};

describe('the words', () => {
  const all = () => {
    const w = ceremonyWords();
    return [w.gather('woods'), w.deeds('woods'), w.seasoned('woods'), w.promoted('woods', 'Pickles'), w.promoted('woods', null), w.named('woods', 'Pickles'), w.named('woods', null), w.cheer(), w.stick(), w.step(), w.listen(), w.wait(), w.award()];
  };
  it('are short enough for a 9-year-old and in the set in use', () => {
    const check = () => { for (const line of all()) expect(line.length, line).toBeLessThanOrEqual(90); };
    check();
    expect(all().join(' ')).toMatch(/StormClan/);
    expect(all().join(' ')).toMatch(/Riverbringer/);
    expect(all().join(' ')).toMatch(/a warrior/);
    withOffWords(() => {
      check();
      const said = all();
      expect(said.join(' ')).toMatch(/Forest Crew/);
      expect(said.join(' ')).toMatch(/Riverbringer/);
      expect(said.join(' ')).toMatch(/a ranger/);
      expect(said.filter((t) => bannedIn(t)).map((t) => `${t}: ${bannedIn(t)}`)).toEqual([]);
    });
  });
  it('after the dam she is told to go home', () => {
    expect(damWords().home()).toMatch(/go home.*clan.*camp/);
    withOffWords(() => expect(bannedIn(damWords().home())).toBeFalsy());
  });
});

describe('the card', () => {
  it('says the clan waits and where, in each home territory', () => {
    for (const t of TERRITORIES) {
      const state = { clanPick: { mine: t }, placeStories: { longdry: home() } };
      const lines = placeStoryCard(t, state, true).lines;
      expect(lines[0], t).toBe('Your clan is waiting for you at camp.');
      expect(lines, t).toHaveLength(2);
      expect(lines[1].length, t).toBeLessThanOrEqual(90);
      withOffWords(() => expect(placeStoryCard(t, state, true).lines.filter((l) => bannedIn(l)), t).toEqual([]));
    }
  });
  it('is no card once the ceremony is over', () => {
    expect(placeStoryCard('woods', { clanPick: { mine: 'woods' }, placeStories: { longdry: home({ step: 4, done: 1 }) } }, true)).toBeNull();
  });
});

describe('the journal page', () => {
  it('shows the title and the keepsake once it is given, and not before', () => {
    setLongDryForced(true);
    expect(storyPagesHtml({ longdry: home() })).not.toMatch(/Riverbringer|stick 🪵/);
    const html = storyPagesHtml({ longdry: home({ step: 4, done: 1, keeps: 1 }) });
    expect(html).toContain('Riverbringer');
    expect(html).toContain('beaver-gnawed stick');
    withOffWords(() => expect(bannedIn(storyPagesHtml({ longdry: home({ step: 4, done: 1, keeps: 1 }) }).replace(/<[^>]+>/g, ' '))).toBeFalsy());
  });
});

describe('the jobs', () => {
  const jobs = [{ id: 'river-otter' }, { id: 'woods-a' }];
  const state = (step, mine = 'river') => ({ clanPick: { mine }, placeStories: { longdry: home({ step }) } });
  it('all wait on the ceremony walk, and only there', () => {
    setLongDryForced(true);
    for (const t of TERRITORIES) expect(quietStoryJobs(t, state(3, t), undefined, jobs), t).toBeNull();
    expect(quietStoryJobs('woods', state(3, 'river'), undefined, jobs)).toBe(jobs);
    expect(quietStoryJobs('river', state(3), 7, jobs)).toBe(jobs); // (a room)
    expect(quietStoryJobs('park', state(3, 'river'), undefined, jobs)).toBe(jobs);
    setLongDryForced(false);
    expect(quietStoryJobs('river', state(3), undefined, jobs)).toBe(jobs);
  });
});

it('the story is still switched off unless the address asks for it', () => {
  expect(longDryOn()).toBe(false);
});

describe('the ceremony on real walks', () => {
  beforeAll(async () => { setGrow(true); await areas.ensureAll([...TERRITORIES]); });
  beforeEach(() => { globalThis.document = fakeDocument(); });
  afterEach(() => { delete globalThis.document; });

  const walk = async ({ area = 'woods', mine = area, record = home(), on = true, setup } = {}) => {
    setGrow(true);
    setLongDryForced(on);
    await loadPlaceStory(area, false);
    const h = walkHarness({ save: (p) => {
      p.setTutorialFirst('done'); p.state.unlocked.areas.push(area); p.setArea(area); p.state.clanPick.mine = mine; p.state.tutorial.camp = true;
      if (record) p.state.placeStories = { longdry: record };
      setup?.(p);
    } });
    h.w.startWalk({ areaOverride: area });
    await new Promise((r) => setTimeout(r, 0));
    const session = h.getSession();
    const get = (name) => session.scene.getObjectByName(name);
    const cat = session.cat.position;
    const step = (dt = 0.1) => session.story?.update(dt, 0, cat);
    const go = (x, z, speed = 3.5) => {
      for (let i = 0; i < 3000 && Math.hypot(x - cat.x, z - cat.z) > 0.05; i++) {
        const d = Math.hypot(x - cat.x, z - cat.z), s = Math.min(d, speed * 0.1);
        cat.x += ((x - cat.x) / d) * s; cat.z += ((z - cat.z) / d) * s;
        step();
      }
    };
    const wait = (s) => { for (let i = 0; i < s * 10; i++) step(); };
    const prompt = () => { let text = null; session.story?.offer({ cat: session.cat, prompt: null }, (t) => { text = t; }); return text; };
    const said = () => h.toasts.join(' | ');
    const arrive = () => { for (const p of CAMP_WAYS[area]) go(p.x, p.z); go(STAND[area].x, STAND[area].z); step(); };
    const through = () => { arrive(); for (let i = 0; i < 6; i++) { wait(3); if (prompt()) session.story.interact(); } };
    return { h, session, get, cat, go, wait, step, prompt, said, arrive, through, state: () => h.progression.state, record: () => h.progression.state.placeStories.longdry };
  };
  const others = (state) => JSON.stringify({ custom: state.customCats, equipped: state.equipped, clan: state.clanPick, walks: state.walks, owned: state.owned });

  it.each(TERRITORIES)('%s: a dry way to the camp, and the clan sitting clear of everything and never between her and the camera', async (area) => {
    const w = await walk({ area });
    const data = w.session.areaData;
    const route = [{ x: w.cat.x, z: w.cat.z }, ...CAMP_WAYS[area], STAND[area]];
    for (let i = 1; i < route.length; i++) {
      for (let k = 0; k <= 80; k++) {
        const x = route[i - 1].x + (route[i].x - route[i - 1].x) * (k / 80), z = route[i - 1].z + (route[i].z - route[i - 1].z) * (k / 80);
        expect.soft(isWadeableAt(data, x, z), `${x.toFixed(1)},${z.toFixed(1)}`).toBe(true);
        const g = data.ground;
        if (g?.canStep && k) {
          const at = (q, j) => route[i - 1][q] + (route[i][q] - route[i - 1][q]) * (j / 640);
          for (let j = (k - 1) * 8 + 1; j <= k * 8; j++) expect.soft(g.canStep(at('x', j - 1), at('z', j - 1), at('x', j), at('z', j)), `step ${at('x', j).toFixed(1)},${at('z', j).toFixed(1)}`).toBe(true);
        }
      }
    }
    expect(isWalkableAt(data, STAND[area].x, STAND[area].z)).toBe(true);
    const L = campLayout(area);
    const leader = w.get('longdry:onrock');
    expect([leader.position.x, leader.position.z]).toEqual([L.rock.x, L.rock.z]);
    expect(L.rock.z).toBeLessThan(STAND[area].z - 1); // ahead of a camera that faces north
    const ring = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => w.get(`longdry:seat${i}`));
    expect(ring.filter(Boolean).length).toBeGreaterThanOrEqual(6);
    for (const c of ring.filter(Boolean)) {
      const { x, z } = c.position;
      expect(isWalkableAt(data, x, z), `${c.name} ${x},${z}`).toBe(true);
      expect(Math.abs(c.position.y - (data.ground?.y(STAND[area].x, STAND[area].z) ?? 0)), c.name).toBeLessThan(0.4);
      if (z > STAND[area].z - 0.2) expect(Math.abs(x - STAND[area].x), c.name).toBeGreaterThan(1.2);
    }
    // the camp's own cats are not there twice
    w.step();
    for (const c of w.session.clanCats?.list ?? []) expect(c.group.visible).toBe(false);
    w.h.w.endWalk();
    expect(w.get('longdry:onrock')).toBeFalsy();
  }, 120_000);

  it('a made cat: step up, three lines, the title and the stick, saved once, nothing else changed', async () => {
    const w = await walk({ setup: (p) => made(p, 1) });
    expect(w.prompt()).toBeNull();
    const before = others(w.state());
    w.arrive();
    expect(w.said()).toMatch(/gather|come close/i);
    expect(w.prompt()).toBeNull(); // each line has its moment
    w.wait(3);
    expect(w.prompt()).toBe('E — step up to the tall rock');
    w.session.story.interact();
    expect(w.record()).toMatchObject({ step: 3, done: 0, keeps: 0 });
    w.wait(3);
    expect(w.prompt()).toBe('E — listen');
    w.session.story.meow(w.cat);
    expect(w.said()).toMatch(/Pickles, from today we call you Riverbringer!/);
    expect(w.said()).toMatch(/beaver-gnawed stick/);
    expect(w.said()).not.toMatch(/set out a/);
    expect(w.said()).toMatch(/Pickles, you are a warrior of StormClan now!/);
    expect(w.state().catRanks).toEqual({ mine1: 2 });
    expect(w.record()).toMatchObject({ step: 4, done: 1, keeps: 1, flags: ALL });
    expect(w.get('longdry:gift').visible).toBe(true);
    expect(w.prompt()).toBeNull();
    expect(others(w.state())).toBe(before); // no name ending, no walk, nothing but the rank and the story's record
    w.h.w.endWalk();
    const next = await walk({ record: w.record() });
    expect(next.get('longdry:onrock')).toBeFalsy();
    next.h.w.endWalk();
  }, 120_000);

  it('turns the view once to the leader when the lines begin, only if the picture is elsewhere', async () => {
    const turns = async (facing) => {
      const w = await walk();
      const { walk: game } = w.session.story.host;
      const yaws = [];
      game.camera = { get position() { return new THREE.Vector3(w.cat.x, 3, w.cat.z + 5); }, getWorldDirection: (v) => v.set(...facing) };
      game.player = { ...game.player, setViewYaw: (v) => yaws.push(v) };
      w.arrive();
      w.wait(12);
      w.h.w.endWalk();
      return { yaws };
    };
    const away = await turns([0, 0, 1]); // (south: the leader is north of her)
    expect(away.yaws).toHaveLength(1);
    expect(Math.cos(away.yaws[0])).toBeGreaterThan(0.7); // the camera behind her on that heading looks north, at the rock
    const toward = await turns([0, 0, -1]);
    expect(toward.yaws).toEqual([]);
  }, 120_000);

  it('an owned ready-made cat who is an apprentice (rank by deeds) is made a warrior, with the view turned to the leader', async () => {
    const w = await walk({ setup: (p) => { p.state.petName = ''; p.state.catRanks = { tabby: 1 }; p.state.catRanksSince = '2026-12-05'; } });
    const yaws = [];
    const { walk: game } = w.session.story.host;
    game.camera = { get position() { return new THREE.Vector3(w.cat.x, 3, w.cat.z + 5); }, getWorldDirection: (v) => v.set(0, 0, 1) };
    game.player = { ...game.player, setViewYaw: (v) => yaws.push(v) };
    w.through();
    expect(yaws).toHaveLength(1);
    expect(w.said()).toMatch(/You are a warrior of StormClan now!/);
    expect(w.state().catRanks).toEqual({ tabby: 2 });
    expect(w.record()).toMatchObject({ step: 4, done: 1, keeps: 1 });
    w.h.w.endWalk();
  }, 120_000);

  it('a ready-made cat is made a warrior and gets the title too', async () => {
    const w = await walk({ setup: (p) => { p.state.petName = ''; } });
    w.through();
    expect(w.said()).toMatch(/You are a warrior of StormClan now!/);
    expect(w.state().catRanks).toEqual({ tabby: 2 });
    expect(w.said()).toMatch(/we call you Riverbringer!/);
    expect(w.said()).not.toMatch(/set out a/);
    expect(w.record()).toMatchObject({ step: 4, done: 1, keeps: 1 });
    w.h.w.endWalk();
  }, 120_000);

  it('a cat already a warrior is told she set out as one, in each word set', async () => {
    const veteran = (p) => { made(p, 40); p.state.catRanks = { mine1: 2 }; };
    const w = await walk({ setup: veteran });
    w.through();
    expect(w.said()).toContain(`set out a ${rankWord(RANK_KEYS.warrior)}`);
    expect(w.said()).not.toMatch(/of StormClan now/);
    expect(w.state().catRanks).toEqual({ mine1: 2 });
    expect(w.record().done).toBe(1);
    w.h.w.endWalk();
    await withOffWordsAsync(async () => {
      const off = await walk({ setup: veteran });
      off.through();
      expect(off.said()).toContain('set out a ranger');
      expect(off.said()).toContain('Riverbringer');
      expect(off.h.toasts.filter((t) => /Crew|ranger|Riverbringer|stick/.test(t) && bannedIn(t))).toEqual([]);
      off.h.w.endWalk();
    });
  }, 120_000);

  it('is at the camp of her clan now, not of the one she started from', async () => {
    const w = await walk({ area: 'river', record: home({ slot: [1] }) });
    expect(w.get('longdry:onrock')).toBeTruthy();
    w.h.w.endWalk();
    const woods = await walk({ area: 'woods', mine: 'river' });
    expect(woods.get('longdry:onrock')).toBeFalsy();
    woods.h.w.endWalk();
  }, 120_000);

  it('a walk left half way saves nothing', async () => {
    const w = await walk();
    w.arrive(); w.wait(3); w.session.story.interact();
    w.h.w.endWalk();
    expect(w.record()).toEqual(home());
  }, 120_000);

  it('is not there with the switch off, and is put away while a second cat is on the screen', async () => {
    const off = await walk({ on: false });
    expect(off.get('longdry:onrock')).toBeFalsy();
    off.h.w.endWalk();
    const w = await walk();
    w.step();
    coop.two = true; w.step();
    expect(w.get('longdry:onrock').parent.visible).toBe(false);
    for (const c of w.session.clanCats?.list ?? []) expect(c.group.visible).toBe(true);
    coop.two = false; w.step();
    expect(w.get('longdry:onrock').parent.visible).toBe(true);
    w.h.w.endWalk();
  }, 120_000);

  it('a meow from far off brings the pale spots', async () => {
    const w = await walk();
    const trails = [];
    w.session.scent = { ...w.session.scent, trailTo: (from, to) => trails.push(to), update: () => {}, dispose: () => {} };
    w.session.story.meow(w.cat);
    expect(trails).toHaveLength(1);
    expect(w.said()).toMatch(/pale blue spots/);
    w.h.w.endWalk();
  }, 120_000);

  it('the Gathering’s spot has no log across her', async () => {
    const w = await walk({ area: 'pines', mine: 'woods', record: rec({ step: 1, flags: ALL, slot: [1] }) });
    w.step();
    expect(w.get('islandLog').visible).toBe(false);
    coop.two = true; w.step(); coop.two = false;
    expect(w.get('islandLog').visible).toBe(true);
    w.step();
    w.h.w.endWalk();
    const after = await walk({ area: 'pines', mine: 'woods', record: home() });
    after.step();
    expect(after.get('islandLog').visible).toBe(true);
    after.h.w.endWalk();
  }, 120_000);
});
