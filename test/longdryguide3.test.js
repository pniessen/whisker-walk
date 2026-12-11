// The Long Dry, a third playthrough (as the River clan). Behind ?longdry=1.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import { setLongDryForced } from '../src/longdryflag.js';
import { cleanRecord } from '../src/placestory/save.js';
import { placeStoryCard } from '../src/placestory/cards.js';
import { TERRITORIES, trustBit } from '../src/placestory/longdry/rules.js';
import { setGrow } from '../src/grow.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import { FLOOD, ROCK, logGap, logMargin } from '../src/placestory/longdry/pinesground.js';
import { Vector3 } from 'three';
import { CARRY_REACH } from '../src/game/interactcarry.js';
import { tickFindNose } from '../src/foundwear/live.js';
import { walkHarness, fakeDocument, areas } from './helpers/walkharness.js';

afterEach(() => { setLongDryForced(null); setGrow(null); vi.restoreAllMocks(); });

const rec = (over = {}) => ({ ...cleanRecord({}), ...over });
const visit = rec({ step: 1, flags: trustBit('river'), slot: [TERRITORIES.indexOf('river') + 1] });

// a real solo walk with the story on, as the River clan
async function walk(place, { mine = 'river', record = visit } = {}) {
  setGrow(true);
  setLongDryForced(true);
  await loadPlaceStory(place, false);
  const h = walkHarness({ save: (p) => {
    p.setTutorialFirst('done'); p.state.unlocked.areas.push(place); p.setArea(place); p.state.clanPick.mine = mine; p.state.tutorial.camp = true;
    if (record) p.state.placeStories = { longdry: record };
  } });
  h.w.startWalk({ areaOverride: place });
  await Promise.resolve();
  const session = h.getSession();
  const cat = session.cat.position;
  const step = (dt = 0.1) => { session.story.update(dt, 0, cat); session.carry.items.update(); };
  const m = {
    h, session, cat, step,
    get: (n) => session.scene.getObjectByName(n),
    put(x, z, y = cat.y) { cat.set(x, y, z); step(); },
    wait(s) { for (let i = 0; i < s * 10; i++) step(); },
    press(n = 1) { for (let i = 0; i < n; i++) session.story.interact(); },
    // what the walk shows: its own prompt (`was`), then the story's say over it
    prompt(was = null) { const s = { cat: session.cat, prompt: was }; let text; session.story.offer(s, (t) => { text = t; }); return { s, text }; },
    toasts: () => h.toasts.join(' | '),
    end: () => h.w.endWalk(),
  };
  return m;
}

beforeAll(async () => { setGrow(true); await areas.ensureAll(['woods', 'river', 'moor', 'pines', 'gorge']); });
beforeEach(() => { globalThis.document = fakeDocument(); });
afterEach(() => { delete globalThis.document; });

describe('Pines: the kittens on the rock', () => {
  const heard = async () => {
    const w = await walk('pines');
    const mother = w.get('longdry:mother').position;
    w.put(mother.x, mother.z - 1.2);
    w.press(2);
    return w;
  };
  // every spot round the rock where the walk's own carry scan would find a kit
  const spots = () => {
    const out = [];
    for (let a = 0; a < 24; a++) for (let r = 0.2; r <= 2.4; r += 0.2) out.push({ x: ROCK.x + Math.cos((a / 24) * Math.PI * 2) * r, z: ROCK.z + Math.sin((a / 24) * Math.PI * 2) * r });
    return out;
  };

  it('offers a kit only where it stays in her mouth, the walk’s own carry offer included', async () => {
    const w = await heard();
    const margin = logMargin(w.session.cat.userData.stars);
    let offered = 0, wet = 0;
    for (const p of spots()) {
      w.put(p.x, p.z);
      const item = w.session.carry.items.nearest(w.cat, CARRY_REACH);
      const { s, text } = w.prompt(item ? { kind: 'carry', data: item } : null);
      const at = `${p.x.toFixed(2)},${p.z.toFixed(2)}`;
      const onRock = Math.hypot(p.x - ROCK.x, p.z - ROCK.z) < ROCK.r + 0.2;
      if (!onRock && logGap(p) > margin) { wet++; expect(s.prompt, at).toBeNull(); expect(text ?? null, at).toBeNull(); continue; }
      if (!s.prompt) continue;
      expect(s.prompt.kind, `only the story hands her a kit, ${at}`).toBe('story');
      // with a little to spare: a step of her own thumb must not drop it at once
      expect(onRock || logGap(p) <= margin - 0.1, at).toBe(true);
      offered++;
    }
    expect(offered).toBeGreaterThan(20);
    expect(wet).toBeGreaterThan(20);
    w.end();
  }, 120_000);

  it('from the rock and the logs, a kit is on offer on every side, and stays in her mouth', async () => {
    const sides = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    for (const [dx, dz] of sides) {
      const w = await heard();
      w.put(ROCK.x + dx * 0.95, ROCK.z + dz * 0.95);
      expect(w.prompt().text, `${dx},${dz}`).toMatch(/pick up the/);
      w.press();
      w.wait(0.5);
      expect(w.session.carry.mouth.held?.id, `${dx},${dz}`).toMatch(/^story-pines-kit/);
      w.end();
    }
  }, 300_000);

  it('in the water by the rock she is told to get up on it', async () => {
    const w = await heard();
    w.put(ROCK.x, ROCK.z + 1.75);
    expect(w.toasts()).toMatch(/up on the pale rock/);
    w.end();
  }, 120_000);

  it('the logs forgive a child’s thumb: most of a metre to each side', () => {
    expect(logMargin(null)).toBeGreaterThanOrEqual(0.95);
  });

  it('no camp cat stands over the kits while the part is open, and they all come back', async () => {
    const w = await heard();
    const clan = w.session.clanCats.list;
    const inWay = clan.filter((c) => c.group.visible && Math.hypot(c.group.position.x - FLOOD.x, c.group.position.z - FLOOD.z) < 7);
    expect(inWay.map((c) => c.id)).toEqual([]);
    w.end();
    expect(clan.every((c) => c.group.visible && Math.abs(c.group.position.x) < 100)).toBe(true);
  }, 120_000);
});

describe('the Gathering: the way there', () => {
  const ALL = TERRITORIES.reduce((n, t) => n | trustBit(t), 0);
  const due = rec({ step: 1, flags: ALL, slot: [TERRITORIES.indexOf('river') + 1] });
  const card = (w) => placeStoryCard('pines', w.h.progression.state, true)?.lines.join(' ');

  it('the card says the way until she is there, and then what to do', async () => {
    const w = await walk('pines', { record: due });
    await import('../src/world/birthdaygathering.js');
    await new Promise((r) => setTimeout(r, 0));
    w.step();
    expect(card(w)).toMatch(/path to the lake.*plank bridge/i);
    w.put(-4, 2); // half way: still the way
    expect(card(w)).toMatch(/path to the lake.*plank bridge/i);
    w.press();
    w.session.story.meow(w.cat);
    expect(w.toasts()).toMatch(/lake.*plank bridge/i);
    w.put(37.4, 32.6);
    expect(card(w)).toMatch(/lay down your clues/i);
    w.end();
  }, 120_000);
});

describe('one trail at a time', () => {
  it.each(['woods', 'gorge'])('%s: the walk’s hidden-find sniff lays no yellow prints while the part is open, and does after', async (place) => {
    const w = await walk(place);
    const state = w.h.progression.state;
    state.unlocked.cats.push('tabby'); // (a Twitchy Nose cat)
    const laid = vi.spyOn(w.session.scent, 'trailTo');
    const nose = () => {
      w.session.find = { taken: false, spot: { id: 'a-find', x: w.cat.x + 3, z: w.cat.z }, update: () => null, dispose() {} };
      Object.assign(w.session, { idleTime: 5, walkTime: (w.session.walkTime ?? 0) + 100 });
      return tickFindNose(w.session, 0.1, state);
    };
    w.step();
    expect(nose()).toBe(false);
    w.session.story.dispose();
    laid.mockClear();
    expect(nose()).toBe(true);
    expect(laid).toHaveBeenCalled();
    w.end();
  }, 120_000);
});

describe('Gorge: the ledge’s west end', () => {
  const upThere = async () => {
    const w = await walk('gorge');
    const guard = w.get('longdry:cliff1').position;
    w.put(guard.x, guard.z + 1.2, 0);
    w.press(2);
    const old = w.get('longdry:oldcat').position;
    w.put(old.x, old.z + 1, 4);
    w.press();
    const { walk: game } = w.session.story.host;
    const turned = (game.player.setViewYaw = vi.fn()); // (the harness's player has none of its own)
    game.camera ??= {};
    game.camera.position ??= new Vector3();
    // (the camera where the rock would leave it: this far behind her)
    const cameraAt = (d) => game.camera.position.set(w.cat.x, w.cat.y + 1.5, w.cat.z - d);
    return { w, turned, cameraAt };
  };

  it('a camera jammed against her up there turns to look out west, where the rock leaves room', async () => {
    const { w, turned, cameraAt } = await upThere();
    for (const [x, z] of [[3, -7.4], [3, -6], [5.2, -7.8]]) {
      cameraAt(4.4);
      w.wait(5);
      turned.mockClear();
      w.cat.set(x, 4, z);
      cameraAt(0.4);
      w.step();
      expect(turned.mock.calls, `${x},${z}`).toEqual([[Math.PI / 2]]);
    }
    w.end();
  }, 120_000);

  it('a camera with room, or a cat down below, is left alone', async () => {
    const { w, turned, cameraAt } = await upThere();
    w.cat.set(3, 4, -6);
    cameraAt(4.4);
    w.step();
    w.cat.set(-30, 0, -11);
    cameraAt(0.4);
    w.step();
    expect(turned).not.toHaveBeenCalled();
    w.end();
  }, 120_000);
});

describe('Pines mother, beavers and the dam wall: hard to walk past', () => {
  const camp = () => walk('pines');
  const beaversWalk = async () => {
    const ALL = TERRITORIES.reduce((n, t) => n | trustBit(t), 0);
    const w = await walk('moor', { record: rec({ step: 2, flags: ALL, slot: [TERRITORIES.indexOf('river') + 1] }) });
    await import('../src/placestory/longdry/beavers.js');
    await new Promise((r) => setTimeout(r, 0));
    w.step();
    return w;
  };
  const shown = (w, name) => { const o = w.get(name); return !!o && o.visible && o.position.y > 0.8; };

  it('a gold arrow stands over the Pines mother until she has been heard', async () => {
    const w = await camp();
    w.step();
    expect(shown(w, 'longdry:mark-mother')).toBe(true);
    const mother = w.get('longdry:mother').position;
    w.put(mother.x, mother.z - 3.2); // passing by: still near enough to stop and ask
    expect(w.prompt().text).toBe('E — see what is wrong');
    w.press();
    w.step();
    expect(w.get('longdry:mark-mother').visible).toBe(false);
    w.end();
  }, 120_000);

  it('walking past the Pines mother says to turn round', async () => {
    const w = await camp();
    const mother = w.get('longdry:mother').position;
    for (const x of [6, 4, 3.8, 6, 8, 10]) w.put(mother.x + x, mother.z - 3.8);
    expect(w.toasts()).toMatch(/too far.*turn round/i);
    w.end();
  }, 120_000);

  it('the beavers: an arrow over them, a wider "say hello", and a word if she walks past', async () => {
    const w = await beaversWalk();
    expect(shown(w, 'longdry:mark-beavers')).toBe(true);
    const mum = w.get('longdry:beaver1').position;
    w.put(mum.x, mum.z - 3.2);
    expect(w.prompt().text).toBe('E — say hello to the beavers');
    for (const x of [3, 6, 9, 12]) w.put(mum.x - x, mum.z - 3);
    expect(w.toasts()).toMatch(/too far.*turn round/i);
    w.put(mum.x, mum.z - 1.5);
    w.press();
    w.step();
    expect(w.get('longdry:mark-beavers').visible).toBe(false);
    w.end();
  }, 120_000);

  it('the wall of sticks: an arrow over it when she is to come back, and a word if she walks past', async () => {
    const w = await beaversWalk();
    expect(w.get('longdry:mark-dam').visible).toBe(false);
    const mum = w.get('longdry:beaver1').position;
    w.put(mum.x, mum.z - 1.5);
    w.press(3);
    for (let x = -24; x >= -43; x -= 1) { w.put(x, -11); w.wait(0.3); }
    w.wait(8);
    expect(shown(w, 'longdry:mark-dam')).toBe(true);
    w.session.story.host.walk.camera = { position: new Vector3(0, 0, 0), getWorldDirection: (v) => v.set(0, 0, 1) }; // (looking elsewhere)
    for (const x of [-30, -24, -18, -12, -8]) w.put(x, -7);
    expect(w.toasts()).toMatch(/too far.*turn round/i);
    w.end();
  }, 120_000);
});

describe('small things over a part', () => {
  it('no nap, no scent over their mark and no gift spot is offered while a part is played', async () => {
    const w = await walk('woods');
    w.step();
    for (const kind of ['rest', 'border-mark', 'gift-leave']) expect(w.prompt({ kind, data: {} }).s.prompt, kind).toBeNull();
    w.end();
  }, 120_000);

  it('tips and the goals chip wait until the closing lines have gone', async () => {
    const lines = { children: [{}] };
    const chip = { style: {} };
    const was = globalThis.document.getElementById;
    globalThis.document.getElementById = (id) => (id === 'hud-goals' ? chip : id === 'hud-toasts' ? lines : was?.(id) ?? null);
    const w = await walk('woods');
    const tick = () => w.session.story.update(0.1, 0, w.cat);
    // the part to its end: the old cats, the way to the spring, the stick
    const old = w.get('longdry:old1').position;
    w.put(old.x, old.z + 1.5);
    w.press(2);
    const spring = w.session.areaData.waters.find((x) => x.id === 'spring-south');
    for (let i = 0; i < 300 && !(w.get('longdry:stick').visible); i++) {
      const d = Math.hypot(spring.x - w.cat.x, spring.z - w.cat.z), s = Math.min(d, 0.3);
      if (d > 0.1) { w.cat.x += ((spring.x - w.cat.x) / d) * s; w.cat.z += ((spring.z - w.cat.z) / d) * s; }
      tick();
    }
    const stick = w.get('longdry:stick').position;
    w.cat.set(stick.x, w.cat.y, stick.z);
    tick();
    expect(w.h.progression.state.placeStories.longdry.flags & trustBit('woods')).toBeTruthy();
    tick();
    expect(w.session.story.busy()).toBe(true); // the lines are still up
    expect(chip.style.visibility).toBe('hidden');
    lines.children = [];
    tick();
    expect(w.session.story.busy()).toBe(false);
    expect(chip.style.visibility).toBe('');
    w.end();
  }, 120_000);

  it('the five clue cards stay put once the Gathering is over, and then go', async () => {
    const ALL = TERRITORIES.reduce((n, t) => n | trustBit(t), 0);
    const w = await walk('pines', { record: rec({ step: 1, flags: ALL, slot: [2] }) });
    await import('../src/world/birthdaygathering.js');
    await new Promise((r) => setTimeout(r, 0));
    w.put(37.4, 32.6);
    for (let i = 0; i < 5; i++) { w.wait(3); w.press(); }
    const cards = [1, 2, 3, 4, 5].map((i) => w.get(`longdry:clue${i}`));
    expect(cards.every((c) => c.visible)).toBe(true);
    const at = cards.map((c) => c.position.toArray());
    w.put(35, 31);
    expect(cards.map((c) => c.position.toArray())).toEqual(at);
    w.wait(12);
    expect(cards.some((c) => c.visible)).toBe(false);
    w.end();
  }, 120_000);
});
