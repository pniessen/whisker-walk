// Long Dry's polish contract (docs/test-diet.md, step 3): was test/longdrypolish.test.js. New Long Dry polish passes add rows here, not a new test file.
// Long Dry polish, first round: what the builders' play notes showed on the chapters on main (Woods, Gorge, Pines).
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import * as THREE from 'three';
import { setLongDryForced } from '../src/longdryflag.js';
import { setGrow } from '../src/grow.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import { cleanRecord } from '../src/placestory/save.js';
import { placeStoryCard } from '../src/placestory/cards.js';
import { trustBit } from '../src/placestory/longdry/rules.js';
import { FLOOD, ROCK } from '../src/placestory/longdry/pinesground.js';
import { createWeather, rainPuddleSpots } from '../src/weather.js';
import { FLAT_GROUND } from '../src/ground.js';
import { applySky } from '../src/world/builder.js';
import { mulberry32 } from '../src/rng.js';
import { tickAutoSniff } from '../src/game/autosniff.js';
import { walkedCatId } from '../src/walkedcat.js';
import { walkHarness, fakeDocument, areas, anything } from './helpers/walkharness.js';

afterEach(() => { setLongDryForced(null); setGrow(null); vi.restoreAllMocks(); });

const rec = (over = {}) => ({ ...cleanRecord({}), ...over });
const picked = (mine, longdry) => ({ clanPick: { mine }, placeStories: longdry ? { longdry } : {} });

describe('no rain while the water is low', () => {
  const weatherFor = (where) => {
    const scene = new THREE.Scene();
    applySky(scene, 0x9fd4e8, 0xcfe8f0);
    let draws = 0;
    const src = mulberry32(7);
    const rng = () => { draws += 1; return src(); };
    const sun = { color: new THREE.Color(), intensity: 3, position: new THREE.Vector3(-36, 15, -24) };
    const weather = createWeather(scene, sun, 'rain', rng, true, FLAT_GROUND, { ...where });
    return { weather, draws: () => draws, rng };
  };
  // what a rainy walk takes off the walk's stream: its schedule, then the extra puddles (walk.js)
  const rainyDraws = () => {
    const w = weatherFor({});
    rainPuddleSpots({ bounds: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 }, colliders: [], waters: [] }, w.rng);
    return w.draws();
  };
  const where = (over = {}) => ({ areaId: 'woods', state: picked('woods'), ...over });

  it('a rain roll is a clear day, and the walk’s stream is left where the rain would have left it', () => {
    setLongDryForced(true);
    const w = weatherFor(where());
    expect(w.weather.condition).toBe('clear');
    expect(w.weather.isRaining()).toBe(false);
    expect(w.draws()).toBe(rainyDraws());
  });

  it('otherwise it rains as before', () => {
    setLongDryForced(true);
    for (const [name, at] of [
      ['a room', where({ roomSeed: 5 })],
      ['no clan yet', where({ state: picked(null) })],
      ['not a story place', where({ areaId: 'park' })],
      ['not her story’s start', where({ areaId: 'pines' })],
      ['the dam is open', where({ state: picked('woods', rec({ step: 3 })) })],
      ['another story’s place', where({ areaId: 'docks' })],
    ]) expect(weatherFor(at).weather.condition, name).toBe('rain');
    setLongDryForced(false);
    expect(weatherFor(where()).weather.condition, 'switch off').toBe('rain');
  });

  it('on a real walk', async () => {
    let seed = 1;
    while (mulberry32(seed)() < 0.5 || mulberry32(seed)() >= 0.8) seed += 1;
    setGrow(true);
    await areas.ensureAll(['woods']);
    globalThis.document = fakeDocument();
    const condition = async (on) => {
      setLongDryForced(on);
      await loadPlaceStory('woods', false);
      const h = walkHarness({ save: (p) => { p.setTutorialFirst('done'); p.state.unlocked.areas.push('woods'); p.setArea('woods'); p.state.clanPick.mine = 'woods'; p.state.tutorial.camp = true; } });
      vi.spyOn(Math, 'random').mockReturnValue(seed / 2 ** 31);
      h.w.startWalk({ areaOverride: 'woods' });
      vi.restoreAllMocks();
      const got = h.getSession().weather.condition;
      h.w.endWalk();
      return got;
    };
    expect(await condition(false)).toBe('rain');
    expect(await condition(true)).toBe('clear');
    delete globalThis.document;
  }, 120_000);
});

describe('the Pines card', () => {
  it('says that here the water is rising, not failing', () => {
    setLongDryForced(true);
    const lines = placeStoryCard('pines', picked('pines'), true).lines;
    expect(lines[1]).toMatch(/^Here the water is rising!/);
    expect(lines[1].length).toBeLessThanOrEqual(110);
  });
});

describe('on real walks', () => {
  beforeAll(async () => { setGrow(true); await areas.ensureAll(['woods', 'pines', 'gorge']); });
  beforeEach(() => { globalThis.document = fakeDocument(); });
  afterEach(() => { delete globalThis.document; });

  const walk = async (place, { mine = place, record, opts = {}, save } = {}) => {
    setGrow(true);
    setLongDryForced(true);
    await loadPlaceStory(place, false);
    let yaw = 0;
    const player = anything({ viewYaw: () => yaw, setViewYaw: (v) => { yaw = v; } });
    const h = walkHarness({ player, save: (p) => {
      p.setTutorialFirst('done'); p.state.unlocked.areas.push(place); p.setArea(place); p.state.clanPick.mine = mine; p.state.tutorial.camp = true;
      if (record) p.state.placeStories = { longdry: record };
      save?.(p);
    } });
    h.w.startWalk({ areaOverride: place, ...opts });
    await Promise.resolve(); // (the story's own start-of-walk tick)
    const session = h.getSession();
    const cat = session.cat.position;
    const step = (dt = 0.1) => session.story.update(dt, 0, cat);
    return { h, session, cat, step, yaw: () => yaw, get: (n) => session.scene.getObjectByName(n) };
  };

  it('Heart: the old cats keep up better behind a cat with more of it', async () => {
    const run = async (grown) => {
      const w = await walk('woods', { save: (p) => {
        const id = walkedCatId(p.state);
        if (grown) p.state.catStats = { ...p.state.catStats, [id]: { ...p.state.catStats?.[id], skills: [], grow: { heart: 100 } } };
      } });
      const old = w.get('longdry:old1').position;
      w.cat.set(old.x, 0, old.z + 1.5);
      w.step();
      for (let i = 0; i < 3; i++) w.session.story.interact();
      const from = old.clone();
      w.cat.set(old.x, 0, old.z + 30); // far ahead: it walks as fast as it can
      for (let i = 0; i < 10; i++) w.step();
      const went = old.distanceTo(from);
      w.h.w.endWalk();
      return went;
    };
    const plain = await run(false);
    const grown = await run(true);
    expect(grown).toBeGreaterThan(plain + 0.2);
  }, 120_000);

  it('the Pines camp cats ask for no nose touch while the kits wait, and do again after', async () => {
    const w = await walk('pines');
    w.step();
    // (the camp steps away while the chapter is open: one of them is put back beside her, as one wandering in would be)
    const mate = w.session.clanCats.list.find((c) => c.group.userData.jobHeld && c.kitSeat < 0);
    mate.group.position.set(FLOOD.x + 1, mate.group.position.y, FLOOD.z - 3);
    mate.group.visible = true;
    const near = () => w.session.clanCats.nearest(mate.group.position, 2.5);
    w.cat.copy(mate.group.position);
    expect(Math.hypot(w.cat.x - FLOOD.x, w.cat.z - FLOOD.z)).toBeLessThan(8);
    w.step();
    expect(near()).toBeNull();
    w.session.story.dispose();
    expect(near()).toBe(mate);
    w.h.w.endWalk();
  }, 120_000);

  it('the rock stands over the moss nests under it, and the kits sit on its top', async () => {
    const w = await walk('pines');
    w.step();
    const rock = new THREE.Box3().setFromObject(w.get('longdry:rock'));
    expect(rock.max.y).toBeGreaterThan(0.15); // (a nest's fronds reach 0.15, camp.js NEST)
    expect(rock.max.y).toBeLessThan(0.17);
    const bottom = (n) => new THREE.Box3().setFromObject(w.get(n)).min.y;
    for (let i = 1; i <= 3; i++) expect(bottom(`longdry:waiting${i}`)).toBeGreaterThan(rock.max.y - 0.03);
    for (let i = 0; i < 3; i++) w.session.story.interact(); // (nothing: she is not by the mother yet)
    const mother = w.get('longdry:mother').position;
    w.cat.set(mother.x, 0, mother.z - 1.2);
    w.step();
    for (let i = 0; i < 3; i++) w.session.story.interact();
    for (let i = 1; i <= 3; i++) {
      expect(Math.hypot(w.get(`longdry:kit${i}`).position.x - ROCK.x, w.get(`longdry:kit${i}`).position.z - ROCK.z)).toBeLessThan(ROCK.r);
      expect(bottom(`longdry:kit${i}`)).toBeGreaterThan(rock.max.y - 0.03);
    }
    w.h.w.endWalk();
  }, 120_000);

  it('Gorge: a walk from its start looks east, down to the stepping stones', async () => {
    const w = await walk('gorge');
    // yaw is where the camera sits from her (catcam.js): west of her to look east
    expect(Math.sin(w.yaw())).toBeLessThan(-0.99);
    expect(Math.sin(w.session.cat.rotation.y)).toBeLessThan(-0.99); // (the cat model faces -z at 0, as the view does)
    w.h.w.endWalk();
  }, 120_000);

  it('Gorge: no turning once the chapter is told', async () => {
    const w = await walk('gorge', { mine: 'river', record: rec({ step: 1, flags: trustBit('river') | trustBit('gorge'), slot: [2] }) });
    expect(w.yaw()).toBe(0);
    w.h.w.endWalk();
  }, 120_000);

  it('no stand-still sniff, and so no paw-print tip, while a chapter is open', async () => {
    const w = await walk('gorge');
    const sniffed = vi.spyOn(w.session.scent, 'standSniff');
    for (let i = 0; i < 400; i++) {
      w.step();
      w.session.idleTime = 10;
      tickAutoSniff(w.session, 0.1);
    }
    expect(sniffed).not.toHaveBeenCalled();
    w.h.w.endWalk();
  }, 120_000);
});
