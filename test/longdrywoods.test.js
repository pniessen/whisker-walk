// The Long Dry, M2: the Woods chapter (src/placestory/longdry/woods.js), the prologue, the dry-water look (water.js), and how a
// chapter is paid without ending the saga. docs/superpowers/plans/2026-12-05-long-dry.md.
import { describe, it, expect, beforeAll, beforeEach, afterEach, afterAll } from 'vitest';
import { setLongDryForced } from '../src/longdryflag.js';
import { setGrow } from '../src/grow.js';
import { createPlaceStory } from '../src/placestory/host.js';
import { loadPlaceStory, quietStoryJobs } from '../src/placestory/hook.js';
import { cleanRecord } from '../src/placestory/save.js';
import { createChapter } from '../src/placestory/longdry/core.js';
import { TERRITORIES, trustBit, clueBit, dueOn, dryNow } from '../src/placestory/longdry/rules.js';
import { story as woodsStory } from '../src/placestory/longdry/woods.js';
import { createProgression } from '../src/progression.js';
import { woodsWords } from '../src/placestory/longdry/woodswords.js';
import { memoryStorage } from './helpers/storage.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { walkHarness, fakeDocument, areas } from './helpers/walkharness.js';

afterAll(async () => { await import('../src/world/natureplant.js'); }); // the Woods loads the plant kit in the background: let it arrive before the environment goes

afterEach(() => { setLongDryForced(null); setGrow(null); });

const rec = (over = {}) => ({ ...cleanRecord({}), ...over });
const T = trustBit('woods');
const C = clueBit('woods');

describe('a chapter is paid and recorded without ending the story', () => {
  const run = (record) => {
    const progression = createProgression(memoryStorage());
    if (record) progression.state.placeStories = { longdry: record };
    const paid = [];
    let got = [];
    const story = createPlaceStory({ start: (host) => ({ interact() { got.push(host.part(T, 'Long Dry: the Woods', { step: 1, slot: [0, 1] })); } }) }, {
      place: 'woods', session: { cat: {} }, resumed: false, note: () => {},
      walk: { progression, scene: { add() {} }, areaData: {}, ground: { y: () => 0 }, hud: {}, log: { awardOnce: (...a) => { paid.push(a); return 25; } } },
    });
    return { progression, story, paid, got };
  };
  it('pays once ever, sets the bit, and leaves the saga open so the other four still run', () => {
    const { progression, story, paid, got } = run();
    story.interact(); story.interact();
    expect(got).toEqual([true, false]);
    expect(paid).toEqual([['quest', 'placestory-woods', 'Long Dry: the Woods']]);
    const saved = progression.state.placeStories.longdry;
    expect(saved).toMatchObject({ done: 0, step: 1, flags: T });
    expect(saved.slot[0]).toBe(1);
    expect(progression.state.catRanks).toEqual({ tabby: 1 }); // her prologue: the cat she walks is an apprentice
    for (const t of TERRITORIES.filter((x) => x !== 'woods')) {
      expect(dueOn(t, saved, 'woods'), t).toMatchObject({ kind: 'visit', trusted: 1, left: 4 });
      const chapter = createChapter(t).start({ place: t, session: {}, progression: { state: { clanPick: { mine: 'woods' } } }, record: () => saved });
      expect(chapter, t).not.toBeNull();
    }
  });
});

describe('when the water is low', () => {
  it('from her prologue until the dam opens, and never before a clan or after', () => {
    expect(dryNow('woods', undefined, 'woods')).toBe(true);
    expect(dryNow('woods', undefined, 'river')).toBe(false);
    expect(dryNow('woods', undefined, null)).toBe(false);
    for (const step of [1, 2]) expect(dryNow('woods', rec({ step, slot: [2] }), 'river')).toBe(true);
    for (const r of [rec({ step: 3 }), rec({ step: 4, done: 1 }), rec({ step: 1, done: 1 })]) expect(dryNow('woods', r, 'woods')).toBe(false);
  });
});

describe('the jobs while the chapter is due', () => {
  const jobs = [{ id: 'woods-kitten' }, { id: 'woods-border' }, { id: 'woods-elders' }];
  const ids = (mine, record) => (quietStoryJobs('woods', { clanPick: { mine }, placeStories: record ? { longdry: record } : {} }, undefined, jobs) ?? []).map((j) => j.id);
  it('all wait only while the Woods chapter is open', () => {
    setLongDryForced(true);
    expect(ids('woods')).toEqual([]); // her prologue
    expect(ids('river')).toHaveLength(3); // her story has not reached the Woods
    expect(ids('river', rec({ step: 1, flags: trustBit('river') }))).toEqual([]);
    expect(ids('woods', rec({ step: 1, flags: T }))).toHaveLength(3);
    expect(ids('river', rec({ step: 3 }))).toHaveLength(3);
    setLongDryForced(false);
    expect(ids('woods')).toHaveLength(3);
  });
});

describe('the words', () => {
  const all = () => { const w = woodsWords(); return [...w.prologue(), ...w.visit(), ...Object.entries(w).filter(([k]) => k !== 'prologue' && k !== 'visit').map(([, f]) => f('woods'))]; };
  it('are short enough for a young reader and in the set in use', () => {
    const said = all();
    expect(said.join(' ')).toContain('apprentice');
    expect(said.join(' ')).toContain('StormClan');
    for (const line of said) expect(line.length, line).toBeLessThanOrEqual(90);
    withOffWords(() => {
      const off = all();
      expect(off.join(' ')).toContain('a scout');
      expect(off.join(' ')).toContain('Forest Crew');
      expect(off.map((t) => bannedIn(t)).filter(Boolean)).toEqual([]);
    });
  });
});

describe('the chapter on a real Woods walk', () => {
  beforeAll(async () => { setGrow(true); await areas.ensureAll(['woods']); });
  beforeEach(() => { globalThis.document = fakeDocument(); });
  afterEach(() => { delete globalThis.document; });

  const walk = async ({ mine = 'woods', record, on = true } = {}) => {
    setGrow(true);
    setLongDryForced(on);
    await loadPlaceStory('woods', false);
    const h = walkHarness({ save: (p) => {
      p.setTutorialFirst('done'); p.state.unlocked.areas.push('woods'); p.setArea('woods'); p.state.clanPick.mine = mine; p.state.tutorial.camp = true;
      if (record) p.state.placeStories = { longdry: record };
    } });
    h.w.startWalk({ areaOverride: 'woods' });
    const session = h.getSession();
    const scene = () => session.scene;
    const get = (name) => scene().getObjectByName(name);
    const cat = session.cat.position;
    const step = (dt = 0.1) => session.story.update(dt, 0, cat);
    // walks her there at a cat's pace, a step each frame
    const go = (x, z, speed = 3.5) => {
      for (let i = 0; i < 2000 && Math.hypot(x - cat.x, z - cat.z) > 0.05; i++) {
        const d = Math.hypot(x - cat.x, z - cat.z), s = Math.min(d, speed * 0.1);
        cat.x += ((x - cat.x) / d) * s; cat.z += ((z - cat.z) / d) * s;
        step();
      }
    };
    const wait = (s) => { for (let i = 0; i < s * 10; i++) step(); };
    const prompt = () => { let text = null; const state = { cat: session.cat, prompt: null }; session.story.offer(state, (t) => { text = t; }); return text; };
    return { h, session, get, cat, go, wait, step, prompt, record: () => h.progression.state.placeStories.longdry };
  };
  const actors = (w) => ['longdry:old1', 'longdry:old2'].map((n) => w.get(n).position);
  const waterState = (w) => ['lake', 'pond', 'river-west', 'river-north', 'spring-south'].map((id) => { const m = w.get(`water:${id}`); return [id, m.visible, m.position.y, m.geometry.uuid]; });

  it('her prologue: the trouble, the scent, the elders led to the spring, the stick, and the saga goes on', async () => {
    const w = await walk();
    const { session } = w;
    const was = waterState(w);
    expect(w.get('longdry:mud')).toBeTruthy();
    // the old cats and the mentor wait by the brook, clear of everything solid
    for (const name of ['longdry:old1', 'longdry:old2', 'longdry:mentor']) {
      const p = w.get(name).position;
      for (const c of session.areaData.colliders) expect(Math.hypot(p.x - c.x, p.z - c.z), name).toBeGreaterThan(c.r + 0.2);
    }
    const [first] = actors(w);
    w.cat.set(first.x, 0, first.z + 1.5);
    w.step();
    expect(w.prompt()).toBe('E — see what is wrong');
    session.story.interact();
    expect(w.record().slot[0]).toBe(1); // the home is fixed as the prologue starts
    expect(w.prompt()).toBe('E — listen');
    session.story.interact(); session.story.interact();
    expect(w.prompt()).toBeNull();
    expect(w.h.toasts.join(' | ')).toMatch(/From today you are an apprentice/);
    // the way to the spring: the elders follow
    const decals = () => session.areaData && session.scene.children.length;
    const before = decals();
    w.step(3);
    expect(decals()).toBeGreaterThan(before); // a scent trail was laid
    for (const [x, z] of [[2, 10], [0, 30], [0, 44], [-2, 52], [-4, 64], [-5, 73]]) w.go(x, z);
    w.wait(15);
    const stick = w.get('longdry:stick');
    expect(stick.visible).toBe(true);
    const spring = { x: -6.2, z: 77.6 };
    for (const p of actors(w)) expect(Math.hypot(p.x - spring.x, p.z - spring.z)).toBeLessThan(2.6);
    expect(w.record().flags).toBe(0); // nothing is kept until she touches it
    expect(w.h.progression.state.catRanks).toEqual({}); // nor the rank: the mentor's words are saved with the chapter
    for (const c of session.areaData.colliders) expect(Math.hypot(stick.position.x - c.x, stick.position.z - c.z)).toBeGreaterThan(c.r);
    w.go(stick.position.x, stick.position.z);
    expect(w.record()).toMatchObject({ done: 0, step: 1, flags: T | C });
    expect(w.record().slot[0]).toBe(1);
    expect(w.h.progression.state.catRanks).toEqual({ tabby: 1 });
    expect(stick.visible).toBe(false);
    expect(w.h.toasts.join(' | ')).toMatch(/StormClan trusts you/);
    // ordinary clan life is back, and the brook stays low until the dam opens
    w.wait(1);
    expect(w.get('longdry:mud').visible).toBe(true);
    expect(waterState(w)).toEqual(was);
    const flags = w.record().flags;
    w.go(0, 44); w.go(stick.position.x, stick.position.z);
    expect(w.record().flags).toBe(flags);
    w.h.w.endWalk();
    expect(w.get('longdry:mud')).toBeFalsy();
    expect(w.get('longdry:old1')).toBeFalsy();
  }, 120_000);

  it('hushes clan trouble while the chapter is open and gives it back when it is told', async () => {
    const w = await walk();
    w.step();
    const hushed = w.session.rival.update;
    const [first] = actors(w);
    w.cat.set(first.x, 0, first.z + 1.5);
    for (let i = 0; i < 3; i++) w.session.story.interact();
    w.go(-5, 74); w.cat.set(-5, 0, 74); w.wait(40);
    const stick = w.get('longdry:stick');
    w.go(stick.position.x, stick.position.z);
    w.step();
    expect(w.session.rival.update).not.toBe(hushed);
    w.h.w.endWalk();
  }, 120_000);

  it('a visit: two lines, trust and a clue, the home and the step left as they were', async () => {
    const w = await walk({ mine: 'river', record: rec({ step: 1, flags: trustBit('river'), slot: [2] }) });
    expect(w.get('longdry:mentor')).toBeFalsy();
    const [first] = actors(w);
    w.cat.set(first.x, 0, first.z + 1.5);
    w.step();
    w.session.story.interact(); w.session.story.interact();
    expect(w.prompt()).toBeNull();
    w.go(-2, 52); w.go(-5, 74); w.wait(40);
    const stick = w.get('longdry:stick');
    w.go(stick.position.x, stick.position.z);
    expect(w.record()).toMatchObject({ done: 0, step: 1, flags: trustBit('river') | T | C });
    expect(w.record().slot[0]).toBe(2);
    expect(w.h.progression.state.catRanks).toEqual({}); // a visit gives no rank
    w.h.w.endWalk();
  }, 120_000);

  it('a walk left half way saves no trust and no clue, and starts the chapter again', async () => {
    const w = await walk();
    const [first] = actors(w);
    w.cat.set(first.x, 0, first.z + 1.5);
    for (let i = 0; i < 3; i++) w.session.story.interact();
    w.go(0, 30);
    w.h.w.endWalk();
    expect(w.record()).toMatchObject({ step: 0, flags: 0 });
    expect(dueOn('woods', w.record(), 'woods').kind).toBe('prologue');
  }, 120_000);

  it('after her chapter the water stays low with nobody waiting; once the dam is open it is full', async () => {
    const low = await walk({ record: rec({ step: 1, flags: T | C, slot: [1] }) });
    expect(low.get('longdry:mud')).toBeTruthy();
    expect(low.get('longdry:old1')).toBeFalsy();
    const was = low.session.rival.update;
    low.step();
    expect(low.session.rival.update).toBe(was);
    low.h.w.endWalk();
    for (const record of [rec({ step: 3 }), rec({ step: 4, done: 1 })]) {
      const full = await walk({ record });
      expect(full.get('longdry:mud')).toBeFalsy();
      full.h.w.endWalk();
    }
    const off = await walk({ on: false });
    expect(off.get('longdry:mud')).toBeFalsy();
    off.h.w.endWalk();
  }, 120_000);

  it('the mud lies inside the water’s own footprints and under the crossings', async () => {
    const w = await walk();
    const mud = w.get('longdry:mud');
    const pos = mud.geometry.getAttribute('position');
    const waters = w.session.areaData.waters;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      expect(y).toBeLessThan(0.07);
      const near = waters.some((q) => (q.kind === 'circle' ? Math.hypot(x - q.x, z - q.z) <= q.r + 0.35 : x >= q.minX - 0.35 && x <= q.maxX + 0.35 && z >= q.minZ - 0.35 && z <= q.maxZ + 0.35));
      expect(near, `${x.toFixed(1)},${z.toFixed(1)}`).toBe(true);
    }
    w.h.w.endWalk();
  }, 120_000);

  it('a second cat on the screen sees ordinary water and no story cats', async () => {
    const w = await walk();
    const { coop } = await import('../src/coopseam.js');
    coop.two = true;
    try {
      w.step();
      expect(w.get('longdry:mud').visible).toBe(false);
      expect(w.get('longdry:old1').visible).toBe(false);
    } finally { coop.two = false; }
    w.step();
    expect(w.get('longdry:mud').visible).toBe(true);
    expect(w.get('longdry:old1').visible).toBe(true);
    w.h.w.endWalk();
  }, 120_000);

  it('is not written for an old save that never hears of it', () => {
    expect(woodsStory.start({ place: 'woods', session: {}, progression: { state: { clanPick: { mine: null } } }, record: () => rec() })).toBeNull();
  });
});
