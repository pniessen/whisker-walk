// The Long Dry, M7: the Gathering on the Pines island (src/placestory/longdry/gathering.js). Once the other four clans trust her,
// she crosses the bridge, lays the five clue pictures by the Watch Rock one meow at a time, and the last one says "beavers".
// docs/superpowers/plans/2026-12-05-long-dry.md.
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import { setLongDryForced } from '../src/longdryflag.js';
import { setGrow } from '../src/grow.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import { placeStoryCard } from '../src/placestory/cards.js';
import { cleanRecord } from '../src/placestory/save.js';
import { TERRITORIES, trustBit, clueBit, dueOn } from '../src/placestory/longdry/rules.js';
import { gatheringWords } from '../src/placestory/longdry/gatheringwords.js';
import { WAY, ROCK } from '../src/placestory/longdry/gathering.js';
import { gatheringRock } from '../src/world/birthdaygathering.js';
import { ISLAND_LAND } from '../src/world/island.js';
import { isWalkableAt } from '../src/player.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { walkHarness, fakeDocument, areas } from './helpers/walkharness.js';

afterEach(() => { setLongDryForced(null); setGrow(null); });

const rec = (over = {}) => ({ ...cleanRecord({}), ...over });
const ALL = TERRITORIES.reduce((n, t) => n | trustBit(t) | clueBit(t), 0);
// a child from `home` whom every clan trusts
const ready = (home = 'woods', over = {}) => rec({ step: 1, flags: ALL, slot: [TERRITORIES.indexOf(home) + 1], ...over });

describe('the words', () => {
  const all = () => {
    const w = gatheringWords();
    return [w.truce('woods'), w.how(), w.lay(), ...[0, 1, 2, 3, 4].map((i) => w.clue(i)), w.beavers(), w.go(), w.wait()];
  };
  it('are short enough for a young reader and in the set in use', () => {
    const said = all();
    for (const line of said) {
      expect(line.length, line).toBeLessThanOrEqual(90);
      expect(line, line).not.toMatch(/^You (?=[a-z]+ )/);
    }
    expect(said.join(' ')).toContain('island’s peace');
    expect(said.join(' ')).toContain('StormClan');
    expect(said.join(' ')).toContain('Beavers!');
    withOffWords(() => {
      const off = all();
      expect(off.join(' ')).toContain('Forest Crew');
      expect(off.filter((t) => bannedIn(t)).map((t) => `${t}: ${bannedIn(t)}`)).toEqual([]);
    });
  });
});

describe('the rock', () => {
  it('is the birthday Gathering’s own', () => {
    expect([ROCK.x, ROCK.z]).toEqual([gatheringRock().x, gatheringRock().z]);
  });
});

describe('the card', () => {
  it('says the clans wait on the island, and how to get there', () => {
    const state = { clanPick: { mine: 'woods' }, placeStories: { longdry: ready() } };
    const lines = placeStoryCard('pines', state, true).lines;
    expect(lines[0]).toBe('The clans are waiting on the island.');
    expect(lines[1]).toMatch(/bridge/);
    withOffWords(() => expect(placeStoryCard('pines', state, true).lines.map((t) => bannedIn(t)).filter(Boolean)).toEqual([]));
  });
});

describe('the Gathering on a real Pines walk', () => {
  beforeAll(async () => { setGrow(true); await areas.ensureAll(['pines']); });
  beforeEach(() => { globalThis.document = fakeDocument(); });
  afterEach(() => { delete globalThis.document; });

  const walk = async ({ mine = 'woods', record = ready(), on = true } = {}) => {
    setGrow(true);
    setLongDryForced(on);
    await loadPlaceStory('pines', false);
    const h = walkHarness({ save: (p) => {
      p.setTutorialFirst('done'); p.state.unlocked.areas.push('pines'); p.setArea('pines'); p.state.clanPick.mine = mine; p.state.tutorial.camp = true;
      if (record) p.state.placeStories = { longdry: record };
    } });
    h.w.startWalk({ areaOverride: 'pines' });
    await import('../src/world/birthdaygathering.js'); // (fetched by the Gathering itself)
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
    const arrive = () => { for (const p of WAY) go(p.x, p.z); wait(1); };
    const pictures = () => [0, 1, 2, 3, 4].filter((i) => get(`longdry:clue${i + 1}`)?.visible);
    return { h, session, get, cat, go, wait, step, prompt, said, arrive, pictures, record: () => h.progression.state.placeStories.longdry };
  };
  const gatherers = (w) => w.get('longdry:ring')?.children ?? [];

  it('the way there is dry ground she can walk, and the cats stand on the island', async () => {
    const w = await walk();
    const area = w.session.areaData;
    const route = [{ x: w.cat.x, z: w.cat.z }, ...WAY];
    for (let i = 0; i + 1 < route.length; i++) {
      for (let t = 0; t <= 1; t += 0.02) {
        const x = route[i].x + (route[i + 1].x - route[i].x) * t, z = route[i].z + (route[i + 1].z - route[i].z) * t;
        expect(isWalkableAt(area, x, z), `${x.toFixed(1)},${z.toFixed(1)}`).toBe(true);
      }
    }
    const cats = gatherers(w);
    expect(cats.length).toBeGreaterThanOrEqual(8);
    for (const c of cats) expect(Math.hypot(c.position.x - ISLAND_LAND.x, c.position.z - ISLAND_LAND.z), c.name).toBeLessThanOrEqual(ISLAND_LAND.r);
    w.h.w.endWalk();
  }, 120_000);

  it('one clue a meow, the last one says beavers, and step 2 is saved once', async () => {
    const w = await walk();
    w.step();
    expect(w.pictures()).toEqual([]);
    w.session.story.meow(w.cat); // from the start of the walk: nothing is laid
    expect(w.pictures()).toEqual([]);
    w.arrive();
    expect(w.said()).toMatch(/Under the island’s peace/);
    for (let i = 0; i < 5; i++) {
      expect(w.record().step).toBe(1);
      expect(w.prompt()).toBe('E — lay down a clue');
      if (i % 2) w.session.story.interact(); else w.session.story.meow(w.cat);
      expect(w.pictures()).toEqual([...Array(i + 1).keys()]);
      w.session.story.meow(w.cat); // a second tap at once lays nothing more
      expect(w.pictures()).toHaveLength(i + 1);
      w.wait(3);
    }
    expect(w.said()).toMatch(/Beavers!/);
    expect(w.record()).toMatchObject({ step: 2, done: 0, flags: ALL });
    expect(w.prompt()).toBeNull();
    expect(dueOn('moor', w.record(), 'woods').kind).toBe('dam');
    w.h.w.endWalk();
    for (const name of ['longdry:clue1', 'longdry:flood']) expect(w.get(name), name).toBeFalsy();
    expect(gatherers(w)).toEqual([]);
  }, 120_000);

  it('ends the way south of the rock, and lays the clues ahead of the camera', async () => {
    const w = await walk();
    const rock = w.get('longdry:gather-rock').position;
    expect(WAY.at(-1).z).toBeGreaterThan(rock.z + 3); // north of her, where the camera starts out looking
    expect(Math.abs(WAY.at(-1).x - rock.x)).toBeLessThan(1.5);
    w.arrive();
    w.session.story.meow(w.cat);
    const first = w.get('longdry:clue1').position;
    expect(Math.hypot(first.x - w.cat.x, first.z - w.cat.z)).toBeLessThan(2.2);
    w.h.w.endWalk();
  }, 120_000);

  it('never draws the cake', async () => {
    const w = await walk();
    w.arrive();
    for (const name of ['bday-cake', 'bday-cake-group', 'bday-flames']) expect(w.get(name), name).toBeFalsy();
    expect(w.session.birthday).toBeFalsy();
    w.h.w.endWalk();
  }, 120_000);

  it('waits for all four other clans, and is not the kits again', async () => {
    const w = await walk({ record: ready('woods', { flags: ALL & ~trustBit('gorge') }) });
    expect(gatherers(w)).toEqual([]);
    expect(w.get('longdry:clue1')).toBeFalsy();
    w.h.w.endWalk();
    const full = await walk();
    expect(full.get('longdry:mother')).toBeFalsy();
    expect(full.get('longdry:rock')).toBeFalsy();
    full.h.w.endWalk();
  }, 120_000);

  it('a walk left half way saves nothing', async () => {
    const w = await walk();
    w.arrive();
    w.session.story.meow(w.cat);
    w.h.w.endWalk();
    expect(w.record()).toMatchObject({ step: 1 });
  }, 120_000);

  it('hushes intruders while it waits, and gives them back when told', async () => {
    const w = await walk();
    const { coop } = await import('../src/coopseam.js');
    coop.two = true; w.step();
    expect(w.get('longdry:ring').visible).toBe(false);
    coop.two = false;
    const was = w.session.intruders.update;
    w.step();
    expect(w.get('longdry:ring').visible).toBe(true);
    expect(w.session.intruders.update).not.toBe(was);
    w.arrive();
    for (let i = 0; i < 5; i++) { w.session.story.meow(w.cat); w.wait(3); }
    expect(w.session.intruders.update).toBe(was);
    w.h.w.endWalk();
  }, 120_000);

  it('works for every home clan, with one cat on the rock', async () => {
    for (const home of TERRITORIES) {
      const w = await walk({ mine: home, record: ready(home) });
      expect(w.get('longdry:gather-rock').position.y, home).toBeGreaterThan(1.5);
      w.h.w.endWalk();
    }
  }, 240_000);

  it('adds a modest number of triangles', async () => {
    const w = await walk();
    let triangles = 0;
    const count = (o) => o.traverse((m) => { if (m.isMesh) triangles += (m.geometry.index?.count ?? m.geometry.getAttribute('position').count) / 3; });
    for (const o of w.session.scene.children) if (o.name.startsWith('longdry:')) count(o);
    console.info(`longdry gathering triangles: ${Math.round(triangles)}`);
    expect(triangles).toBeLessThan(120_000);
    w.h.w.endWalk();
  }, 120_000);
});
