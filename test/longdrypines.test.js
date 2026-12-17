// The Long Dry, M5: the Pines chapter (src/placestory/longdry/pines.js). The kits wait on a dry rock in their flooded camp and
// she carries them along the logs, one at a time; then the inlet that is filling the swamp gives the clue.
// docs/superpowers/plans/2026-12-05-long-dry.md.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { setLongDryForced } from '../src/longdryflag.js';
import { setGrow } from '../src/grow.js';
import { PLACE_STORIES } from '../src/placestory/list.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import { placeStoryCard } from '../src/placestory/cards.js';
import { cleanRecord } from '../src/placestory/save.js';
import { campLayout } from '../src/world/camplayout.js';
import { trustBit, clueBit, dueOn } from '../src/placestory/longdry/rules.js';
import { FLOOD, ROCK, LOGS, DRY_END, INLET, logGap, logMargin } from '../src/placestory/longdry/pinesground.js';
import { pinesWords } from '../src/placestory/longdry/pineswords.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { walkHarness, fakeDocument, areas } from './helpers/walkharness.js';

afterEach(() => { setLongDryForced(null); setGrow(null); });

const rec = (over = {}) => ({ ...cleanRecord({}), ...over });
const T = trustBit('pines');
const C = clueBit('pines');

describe('the card', () => {
  it('says where to go, for her prologue and for a visit', () => {
    setLongDryForced(true);
    for (const [state, n] of [[{ clanPick: { mine: 'pines' } }, 2], [{ clanPick: { mine: 'river' }, placeStories: { longdry: rec({ step: 1, flags: trustBit('river'), slot: [2] }) } }, 2]]) {
      const card = placeStoryCard('pines', state, true);
      expect(card.lines).toHaveLength(n);
      expect(card.lines[1]).toMatch(/DuskClan’s flooded camp/);
      expect(card.lines[1]).toMatch(/left/);
    }
    expect(placeStoryCard('woods', { clanPick: { mine: 'woods' } }, true).lines.join(' ')).not.toMatch(/DuskClan/);
  });
});

describe('the words', () => {
  const all = () => { const w = pinesWords(); return [...w.prologue(), ...w.visit(), ...[0, 1, 2].flatMap((i) => [w.take(i), w.kit(i)]), ...['look', 'listen', 'go', 'splash', 'wet', 'past', 'two', 'one', 'allSafe', 'inlet', 'clue', 'trust', 'award'].map((k) => w[k]('pines'))]; };
  it('are short enough for a young reader and in the set in use', () => {
    const said = all();
    expect(said.join(' ')).toContain('apprentice');
    expect(said.join(' ')).toContain('DuskClan');
    for (const line of said) expect(line.length, line).toBeLessThanOrEqual(90);
    withOffWords(() => {
      const off = all();
      expect(off.join(' ')).toContain('a scout');
      expect(off.join(' ')).toContain('Pines Crew');
      expect(off.map((t) => bannedIn(t)).filter(Boolean)).toEqual([]);
    });
  });
});

describe('the logs', () => {
  it('run from the rock to dry ground, all the rest of the way under water', () => {
    const inFlood = (p) => Math.hypot(p.x - FLOOD.x, p.z - FLOOD.z) < FLOOD.r;
    expect(inFlood(ROCK)).toBe(true);
    expect(inFlood(DRY_END)).toBe(false);
    expect(Math.hypot(LOGS[0].x - ROCK.x, LOGS[0].z - ROCK.z)).toBeLessThan(ROCK.r);
    expect(logGap(ROCK)).toBeLessThan(0.1);
    expect(logGap(DRY_END)).toBeLessThan(0.1);
  });
  it('forgive more with Stealth and Agility, and always at least a paw’s width past the wood', () => {
    expect(logMargin({ stealth: 1, agility: 1 })).toBeGreaterThanOrEqual(0.7);
    expect(logMargin({ stealth: 5, agility: 1 })).toBeGreaterThan(logMargin({ stealth: 1, agility: 1 }));
    expect(logMargin({ stealth: 1, agility: 5 })).toBeGreaterThan(logMargin({ stealth: 1, agility: 1 }));
    expect(logMargin(null)).toBe(logMargin({ stealth: 1, agility: 1 }));
  });
});

describe('the chapter on a real Pines walk', () => {
  beforeAll(async () => { setGrow(true); await areas.ensureAll(['pines']); });
  beforeEach(() => { globalThis.document = fakeDocument(); });
  afterEach(() => { delete globalThis.document; });

  const walk = async ({ mine = 'pines', record, on = true, settingsValues = {} } = {}) => {
    setGrow(true);
    setLongDryForced(on);
    await loadPlaceStory('pines', false);
    const h = walkHarness({ settingsValues, save: (p) => {
      p.setTutorialFirst('done'); p.state.unlocked.areas.push('pines'); p.setArea('pines'); p.state.clanPick.mine = mine; p.state.tutorial.camp = true;
      if (record) p.state.placeStories = { longdry: record };
    } });
    h.w.startWalk({ areaOverride: 'pines' });
    const session = h.getSession();
    const get = (name) => session.scene.getObjectByName(name);
    const cat = session.cat.position;
    const step = (dt = 0.1) => { session.story.update(dt, 0, cat); session.carry.items.update(); };
    // walks her there at a cat's pace, a step each frame
    const go = (x, z, speed = 3.5) => {
      for (let i = 0; i < 2000 && Math.hypot(x - cat.x, z - cat.z) > 0.05; i++) {
        const d = Math.hypot(x - cat.x, z - cat.z), s = Math.min(d, speed * 0.1);
        cat.x += ((x - cat.x) / d) * s; cat.z += ((z - cat.z) / d) * s;
        step();
      }
    };
    const wait = (s) => { for (let i = 0; i < s * 10; i++) step(); };
    const prompt = () => { let text = null; session.story.offer({ cat: session.cat, prompt: null }, (t) => { text = t; }); return text; };
    const mouth = () => session.carry.mouth.held?.id ?? null;
    const alongLogs = () => { for (const p of LOGS) go(p.x, p.z); go(DRY_END.x, DRY_END.z); };
    const toRock = () => { go(DRY_END.x, DRY_END.z); for (const p of [...LOGS].reverse()) go(p.x, p.z); };
    const mother = () => get('longdry:mother').position;
    const hear = (n) => { cat.set(mother().x, 0, mother().z - 1.2); step(); for (let i = 0; i < n; i++) session.story.interact(); };
    const kitOnRock = () => session.carry.items.list.filter((i) => i.id.startsWith('story-pines-') && i.onGround && Math.hypot(i.mesh.position.x - ROCK.x, i.mesh.position.z - ROCK.z) < ROCK.r);
    const take = () => { toRock(); session.story.interact(); step(); };
    const toasts = () => h.toasts.join(' | ');
    return { h, session, get, cat, go, wait, step, prompt, mouth, alongLogs, toRock, hear, kitOnRock, take, toasts, record: () => h.progression.state.placeStories?.longdry };
  };
  const campKits = (w) => w.session.clanCats.list.filter((c) => c.rank === w.session.clanCats.list.find((k) => k.kitSeat >= 0).rank);

  it('stands on clear ground: the cats, the logs, the rock and the inlet meet nothing solid', async () => {
    const w = await walk();
    const colliders = w.session.areaData.colliders;
    const clear = (p, gap, name) => { for (const c of colliders) expect(Math.hypot(p.x - c.x, p.z - c.z), name).toBeGreaterThan(c.r + gap); };
    for (const name of ['longdry:mother', 'longdry:mentor']) clear(w.get(name).position, 0.2, name);
    const path = [...LOGS, DRY_END];
    for (let i = 1; i < path.length; i++) {
      for (let t = 0; t <= 1; t += 0.1) clear({ x: path[i - 1].x + (path[i].x - path[i - 1].x) * t, z: path[i - 1].z + (path[i].z - path[i - 1].z) * t }, 0.3, `log ${i}`);
    }
    clear(INLET.at, 0.3, 'inlet');
    for (const water of w.session.areaData.waters) {
      if (water.kind === 'circle') expect(Math.hypot(INLET.at.x - water.x, INLET.at.z - water.z), water.id).toBeGreaterThan(water.r - (water.shallow ?? 0));
    }
    w.h.w.endWalk();
  }, 120_000);

  it('her prologue: the flood, three kits carried one at a time, the inlet, and the saga goes on', async () => {
    const w = await walk();
    const { session } = w;
    const waters = JSON.stringify(session.areaData.waters);
    expect(w.get('longdry:flood')).toBeTruthy();
    expect(w.get('longdry:logs').visible).toBe(true);
    w.step();
    for (let i = 1; i <= 3; i++) expect(w.get(`longdry:waiting${i}`).visible).toBe(true);
    expect(w.kitOnRock()).toEqual([]); // nothing to pick up before she has heard
    expect(campKits(w).every((c) => !c.group.visible)).toBe(true); // the camp's own kits are these ones
    w.toRock();
    expect(w.prompt()).toBeNull(); // not before she has heard
    w.hear(0);
    expect(w.prompt()).toBe('E — see what is wrong');
    session.story.interact();
    expect(w.record().slot[0]).toBe(4); // the home is fixed as the prologue starts
    expect(w.prompt()).toBe('E — listen');
    session.story.interact(); session.story.interact();
    expect(w.toasts()).toMatch(/From today you are an apprentice/);
    expect(w.kitOnRock()).toHaveLength(3);

    for (let i = 0; i < 3; i++) {
      w.toRock();
      expect(w.prompt()).toMatch(/^E — pick up the .* kit$/);
      session.story.interact();
      expect(w.mouth()).toMatch(/^story-pines-kit/);
      w.alongLogs();
      expect(w.mouth(), `kit ${i}`).toBeNull();
      expect(w.kitOnRock()).toHaveLength(2 - i);
    }
    expect(w.record().flags).toBe(0); // nothing is kept until she has seen the inlet
    const inlet = w.get('longdry:inlet');
    expect(inlet.visible).toBe(true);
    w.go(INLET.at.x, INLET.at.z);
    expect(w.record()).toMatchObject({ done: 0, step: 1, flags: T | C });
    expect(w.record().slot[0]).toBe(4);
    expect(w.toasts()).toMatch(/DuskClan trusts you/);
    w.wait(1);
    expect(inlet.visible).toBe(true); // the water keeps coming until the dam opens
    expect(JSON.stringify(session.areaData.waters)).toBe(waters); // a look only
    w.h.w.endWalk();
    expect(w.get('longdry:flood')).toBeFalsy();
    expect(w.get('longdry:mother')).toBeFalsy();
    expect(session.carry.items.list.filter((i) => i.id.startsWith('story-pines-') && i.onGround)).toEqual([]);
  }, 120_000);

  it('a visit: two lines, trust and a clue, the home and the step left as they were', async () => {
    const w = await walk({ mine: 'river', record: rec({ step: 1, flags: trustBit('river'), slot: [2] }) });
    expect(w.get('longdry:mentor')).toBeFalsy();
    w.hear(2);
    for (let i = 0; i < 3; i++) { w.take(); w.alongLogs(); }
    w.go(INLET.at.x, INLET.at.z);
    expect(w.record()).toMatchObject({ done: 0, step: 1, flags: trustBit('river') | T | C });
    expect(w.record().slot[0]).toBe(2);
    w.h.w.endWalk();
  }, 120_000);

  it('a step off the logs sends the kit back to the rock, with nothing lost', async () => {
    const w = await walk();
    w.hear(3);
    w.take();
    const held = w.mouth();
    expect(held).toBeTruthy();
    w.go(FLOOD.x - FLOOD.r + 0.3, FLOOD.z); // straight into the water, away from the logs
    expect(w.mouth()).toBeNull();
    expect(w.kitOnRock()).toHaveLength(3);
    expect(w.toasts()).toMatch(/Splash/);
    // a little wide of the wood is still on it
    w.take();
    const side = 0.65;
    for (const p of LOGS) w.go(p.x + side * 0.5, p.z + side * 0.5);
    w.go(DRY_END.x, DRY_END.z);
    expect(w.mouth()).toBeNull();
    expect(w.kitOnRock()).toHaveLength(2);
    w.h.w.endWalk();
  }, 120_000);

  it('a walk ended with a kit in her mouth takes every kit away and gives the camp its own back', async () => {
    const w = await walk();
    const kits = campKits(w);
    const seats = campLayout('pines').seats.kits.slice(0, kits.length).map((k) => k.x);
    w.hear(3);
    expect(kits.every((c) => !c.group.visible)).toBe(true);
    w.take();
    const items = w.session.carry.items;
    w.h.w.endWalk();
    expect(items.list.filter((i) => i.id.startsWith('story-pines-') && (i.onGround || i.mesh.visible))).toEqual([]);
    expect(kits.map((c) => c.group.position.x)).toEqual(seats);
    expect(kits.every((c) => c.group.visible)).toBe(true);
    expect(w.record()).toMatchObject({ step: 0, flags: 0 });
    expect(dueOn('pines', w.record(), 'pines').kind).toBe('prologue');
  }, 120_000);

  it('hushes clan trouble while the chapter is open and gives it back when it is told', async () => {
    const w = await walk();
    w.step();
    const hushed = w.session.rival.update;
    w.hear(3);
    for (let i = 0; i < 3; i++) { w.take(); w.alongLogs(); }
    expect(w.session.rival.update).toBe(hushed);
    w.go(INLET.at.x, INLET.at.z);
    w.step();
    expect(w.session.rival.update).not.toBe(hushed);
    w.h.w.endWalk();
  }, 120_000);

  it('after her chapter the swamp stays high and the camp is itself again; once the dam is open it is as always', async () => {
    const after = await walk({ record: rec({ step: 1, flags: T | C, slot: [4] }) });
    after.step();
    expect(after.get('longdry:flood')).toBeTruthy();
    expect(after.get('longdry:mother')).toBeFalsy();
    expect(after.get('longdry:logs')).toBeFalsy();
    expect(campKits(after).every((c) => c.group.visible)).toBe(true);
    after.h.w.endWalk();
    for (const record of [rec({ step: 3 }), rec({ step: 4, done: 1 })]) {
      const full = await walk({ record });
      expect(full.get('longdry:flood')).toBeFalsy();
      full.h.w.endWalk();
    }
    const off = await walk({ on: false });
    expect(off.get('longdry:flood')).toBeFalsy();
    off.h.w.endWalk();
  }, 120_000);

  it('the lodge beavers bob and pat their tails, and hold still under reduced motion (the in-game switch or the device)', async () => {
    const idle = async (settingsValues, device) => {
      if (device) vi.stubGlobal('matchMedia', (q) => ({ matches: q === '(prefers-reduced-motion: reduce)', addEventListener() {}, removeEventListener() {} }));
      const w = await walk({ record: rec({ step: 3 }), settingsValues });
      await import('../src/placestory/longdry/beavers.js'); // (fetched by the chapter itself)
      await new Promise((r) => setTimeout(r, 0));
      const body = w.get('longdry:lodger1').children[0], tail = body.getObjectByName('tail');
      const most = { bob: 0, pat: 0 };
      for (let i = 0; i < 80; i++) {
        w.step();
        most.bob = Math.max(most.bob, Math.abs(body.position.y));
        most.pat = Math.max(most.pat, Math.abs(tail.rotation.x));
      }
      w.h.w.endWalk();
      vi.unstubAllGlobals();
      globalThis.document = fakeDocument();
      return most;
    };
    const moving = await idle({}, false);
    expect(moving.bob).toBeGreaterThan(0.003);
    expect(moving.pat).toBeGreaterThan(0.1);
    for (const still of [await idle({ reducedMotion: true }, false), await idle({}, true)]) expect(still).toEqual({ bob: 0, pat: 0 });
  }, 360_000);

  it('a second cat on the screen sees no story cats, and a kit in her mouth goes back', async () => {
    const w = await walk();
    w.hear(3);
    w.take();
    const { coop } = await import('../src/coopseam.js');
    coop.two = true;
    try {
      w.step();
      expect(w.mouth()).toBeNull();
      expect(w.get('longdry:flood').visible).toBe(false);
      expect(w.get('longdry:mother').visible).toBe(false);
      expect(campKits(w).every((c) => c.group.visible)).toBe(true);
    } finally { coop.two = false; }
    w.step();
    expect(w.get('longdry:flood').visible).toBe(true);
    expect(w.kitOnRock()).toHaveLength(3);
    expect(campKits(w).every((c) => !c.group.visible)).toBe(true);
    w.h.w.endWalk();
  }, 120_000);

  it('is not written for an old save that never hears of it', async () => {
    const { story } = await PLACE_STORIES.pines.load();
    expect(story.start({ place: 'pines', session: {}, progression: { state: { clanPick: { mine: null } } }, record: () => rec() })).toBeNull();
  });
});
