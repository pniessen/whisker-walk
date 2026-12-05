// The Long Dry, M4: the River chapter (src/placestory/longdry/river.js): the old cats by the stepping stones, the heron across the
// deep water, the flat-tailed print, the dry reeds and mud. And the plan's open question: the way round the deep channel for a cat
// with no Sea Legs. docs/superpowers/plans/2026-12-05-long-dry.md.
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import { setLongDryForced } from '../src/longdryflag.js';
import { setGrow } from '../src/grow.js';
import { PLACE_STORIES } from '../src/placestory/list.js';
import { loadPlaceStory, quietStoryJobs } from '../src/placestory/hook.js';
import { cleanRecord } from '../src/placestory/save.js';
import { placeStoryCard } from '../src/placestory/cards.js';
import { trustBit, clueBit, dueOn } from '../src/placestory/longdry/rules.js';
import { riverWords } from '../src/placestory/longdry/riverwords.js';
import { story as riverStory } from '../src/placestory/longdry/river.js';
import { isWadeableAt } from '../src/player.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { walkHarness, fakeDocument, areas } from './helpers/walkharness.js';

afterEach(() => { setLongDryForced(null); setGrow(null); });

const rec = (over = {}) => ({ ...cleanRecord({}), ...over });
const T = trustBit('river');
const C = clueBit('river');
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Every point a cat without Sea Legs can walk to (or wade to) from `from`, on a quarter-metre lattice.
function reach(area, from) {
  const S = 0.25;
  const seen = new Set();
  const key = (i, j) => `${i},${j}`;
  const queue = [[Math.round(from.x / S), Math.round(from.z / S)]];
  seen.add(key(...queue[0]));
  while (queue.length) {
    const [i, j] = queue.pop();
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
      if (seen.has(key(a, b)) || !isWadeableAt(area, a * S, b * S)) continue;
      seen.add(key(a, b));
      queue.push([a, b]);
    }
  }
  return (p, within = 0.5) => {
    for (let x = p.x - within; x <= p.x + within; x += S) {
      for (let z = p.z - within; z <= p.z + within; z += S) {
        if (Math.hypot(x - p.x, z - p.z) <= within && seen.has(key(Math.round(x / S), Math.round(z / S)))) return true;
      }
    }
    return false;
  };
}

describe('the words', () => {
  const all = () => Object.values(riverWords()).flatMap((f) => f('river'));
  it('are short enough for a 9-year-old and in the set in use', () => {
    const said = all();
    expect(said.join(' ')).toContain('apprentice');
    expect(said.join(' ')).toContain('BrookClan');
    expect(said.join(' ')).toContain('stepping stones');
    for (const line of said) expect(line.length, line).toBeLessThanOrEqual(90);
    withOffWords(() => {
      const off = all();
      expect(off.join(' ')).toContain('a scout');
      expect(off.join(' ')).toContain('River Crew');
      expect(off.map((t) => bannedIn(t)).filter(Boolean)).toEqual([]);
    });
  });
  it('the card says where to go, in the world’s own terms', () => {
    setLongDryForced(true);
    const card = (mine, record) => placeStoryCard('river', { clanPick: { mine }, placeStories: record ? { longdry: record } : {} }, true)?.lines ?? [];
    expect(card('river').join(' ')).toMatch(/stepping stones/);
    expect(card('woods', rec({ step: 1, flags: trustBit('woods'), slot: [1] })).join(' ')).toMatch(/stepping stones/);
    withOffWords(() => expect(card('river').map((t) => bannedIn(t)).filter(Boolean)).toEqual([]));
    // the other territories' cards are as they were
    expect(placeStoryCard('woods', { clanPick: { mine: 'woods' }, placeStories: {} }, true).lines[1]).toMatch(/fallen log/);
  });
});

describe('the job that borrows the chapter’s spot', () => {
  const jobs = [{ id: 'river-duckling' }, { id: 'river-kingfisher' }, { id: 'river-dragonfly' }];
  const ids = (mine, record) => (quietStoryJobs('river', { clanPick: { mine }, placeStories: record ? { longdry: record } : {} }, undefined, jobs) ?? []).map((j) => j.id);
  it('is quiet only while the River chapter is open', () => {
    setLongDryForced(true);
    expect(PLACE_STORIES.river.quiet).toEqual(['river-dragonfly']); // (its stepping stones and low rock)
    expect(ids('river')).toEqual(['river-duckling', 'river-kingfisher']);
    expect(ids('woods')).toHaveLength(3);
    expect(ids('woods', rec({ step: 1, flags: trustBit('woods') }))).toHaveLength(2);
    expect(ids('river', rec({ step: 1, flags: T }))).toHaveLength(3);
  });
});

describe('the chapter on a real River walk', () => {
  beforeAll(async () => { setGrow(true); await areas.ensureAll(['river']); });
  beforeEach(() => { globalThis.document = fakeDocument(); });
  afterEach(() => { delete globalThis.document; });

  const walk = async ({ mine = 'river', record, on = true } = {}) => {
    setGrow(true);
    setLongDryForced(on);
    await loadPlaceStory('river', false);
    const h = walkHarness({ save: (p) => {
      p.setTutorialFirst('done'); p.state.unlocked.areas.push('river'); p.setArea('river'); p.state.clanPick.mine = mine; p.state.tutorial.camp = true;
      if (record) p.state.placeStories = { longdry: record };
    } });
    h.w.startWalk({ areaOverride: 'river' });
    const session = h.getSession();
    const get = (name) => session.scene.getObjectByName(name);
    const cat = session.cat.position;
    const step = (dt = 0.1) => session.story.update(dt, 0, cat);
    const go = (x, z, speed = 3.5) => {
      for (let i = 0; i < 2000 && Math.hypot(x - cat.x, z - cat.z) > 0.05; i++) {
        const d = Math.hypot(x - cat.x, z - cat.z), s = Math.min(d, speed * 0.1);
        cat.x += ((x - cat.x) / d) * s; cat.z += ((z - cat.z) / d) * s;
        step();
      }
    };
    const wait = (s) => { for (let i = 0; i < s * 10; i++) step(); };
    const prompt = () => { let text = null; session.story.offer({ cat: session.cat, prompt: null }, (t) => { text = t; }); return text; };
    // beside the first old cat, and everything they have to say
    const talk = () => {
      const p = get('longdry:old1').position;
      cat.set(p.x, 0, p.z + 1.2);
      step();
      for (let i = 0; i < 4 && prompt(); i++) session.story.interact();
    };
    const toBank = () => { for (const [x, z] of [[28, -7], [28, -18], [35, -27]]) go(x, z); };
    const said = () => h.toasts.join(' | ');
    return { h, session, get, cat, go, wait, step, prompt, talk, toBank, said, record: () => h.progression.state.placeStories.longdry };
  };
  const reeds = (w) => w.get('reeds').material.color.getHex();

  it('her prologue: the trouble, over the stones, the heron run off, the print, and the saga goes on', async () => {
    const w = await walk();
    expect(w.get('longdry:mud')).toBeTruthy();
    const heron = w.get('longdry:heron');
    expect(heron.visible).toBe(true);
    for (const name of ['longdry:old1', 'longdry:old2', 'longdry:mentor']) {
      const p = w.get(name).position;
      expect(isWadeableAt({ ...w.session.areaData, waters: [] }, p.x, p.z), name).toBe(true);
    }
    const p = w.get('longdry:old1').position;
    w.cat.set(p.x, 0, p.z + 1.2);
    w.step();
    expect(w.prompt()).toBe('E — see what is wrong');
    w.session.story.interact();
    expect(w.record().slot[0]).toBe(2); // the home is fixed as the prologue starts
    w.session.story.interact(); w.session.story.interact();
    expect(w.prompt()).toBeNull();
    expect(w.said()).toMatch(/From today you are an apprentice/);
    expect(w.said()).toMatch(/pale blue spots/);
    const before = w.session.scene.children.length;
    w.step(3);
    expect(w.session.scene.children.length).toBeGreaterThan(before); // a scent trail was laid
    const print = w.get('longdry:print');
    expect(print.visible).toBe(false);
    w.toBank();
    expect(heron.visible).toBe(true); // still 5 m and more off
    w.go(heron.position.x, heron.position.z + 1);
    w.wait(6);
    expect(heron.visible).toBe(false);
    expect(w.said()).toMatch(/heron is gone/);
    expect(w.record().flags).toBe(0); // nothing is kept until she touches the print
    expect(print.visible).toBe(true);
    w.go(print.position.x, print.position.z);
    expect(w.record()).toMatchObject({ done: 0, step: 1, flags: T | C });
    expect(w.record().slot[0]).toBe(2);
    expect(print.visible).toBe(false);
    expect(w.said()).toMatch(/BrookClan trusts you/);
    expect(w.get('longdry:mud').visible).toBe(true);
    w.h.w.endWalk();
    expect(w.get('longdry:mud')).toBeFalsy();
    expect(w.get('longdry:heron')).toBeFalsy();
  }, 120_000);

  it('a cat with no Sea Legs can get there: over the stones, or the long way by the log, and never without a crossing', async () => {
    const w = await walk();
    const area = w.session.areaData;
    const print = { x: w.get('longdry:print').position.x, z: w.get('longdry:print').position.z };
    const heron = { x: w.get('longdry:heron').position.x, z: w.get('longdry:heron').position.z };
    const old = { x: w.get('longdry:old1').position.x, z: w.get('longdry:old1').position.z };
    const spots = { old, heron, print };
    const decks = (keep) => ({ ...area, waters: area.waters.map((q) => (keep.includes(q.id) ? q : { ...q, decks: [] })) });
    for (const [way, built] of [['all', area], ['stones only', decks(['river-east'])], ['log only', decks(['river-west'])]]) {
      const there = reach(built, area.spawn);
      for (const [name, at] of Object.entries(spots)) expect(there(at, name === 'heron' ? 1.5 : 0.5), `${way}: ${name}`).toBe(true);
    }
    const cut = reach(decks([]), area.spawn);
    expect(cut(old)).toBe(true);
    expect(cut(heron, 2), 'the deep channel lies between').toBe(false);
    expect(cut(print)).toBe(false);
    w.h.w.endWalk();
  }, 120_000);

  it('whatever looks like mud can be walked on', async () => {
    const w = await walk();
    const pos = w.get('longdry:mud').geometry.getAttribute('position');
    const { waters, bounds } = w.session.areaData;
    const wet = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      expect(pos.getY(i)).toBeLessThan(0.07);
      if (x < bounds.minX || x > bounds.maxX || z < bounds.minZ || z > bounds.maxZ) continue;
      if (!isWadeableAt({ waters, colliders: [], bounds }, x, z)) wet.push(`${x.toFixed(2)},${z.toFixed(2)}`);
    }
    expect(wet).toEqual([]);
    w.h.w.endWalk();
  }, 120_000);

  it('the reeds go straw-brown while the water is low, and come back', async () => {
    const full = await walk({ record: rec({ step: 3 }) });
    const green = reeds(full);
    expect(full.get('longdry:mud')).toBeFalsy();
    full.h.w.endWalk();
    const w = await walk({ record: rec({ step: 1, flags: T | C, slot: [2] }) });
    expect(reeds(w)).not.toBe(green);
    expect(w.get('longdry:mud')).toBeTruthy();
    expect(w.get('longdry:old1')).toBeFalsy();
    expect(w.get('longdry:heron')).toBeFalsy();
    const { coop } = await import('../src/coopseam.js');
    coop.two = true;
    try {
      w.step();
      expect(reeds(w)).toBe(green);
      expect(w.get('longdry:mud').visible).toBe(false);
    } finally { coop.two = false; }
    w.step();
    expect(reeds(w)).not.toBe(green);
    w.h.w.endWalk();
  }, 120_000);

  it('creeping up does not shift the heron; she is told to run, and it never stays for ever', async () => {
    const w = await walk({ mine: 'woods', record: rec({ step: 1, flags: trustBit('woods'), slot: [1] }) });
    expect(w.get('longdry:mentor')).toBeFalsy();
    w.talk();
    const heron = w.get('longdry:heron');
    const at = { x: heron.position.x, z: heron.position.z };
    w.cat.set(at.x, 0, at.z + 7);
    w.step();
    w.go(at.x, at.z + 1.5, 0.8); // a creep
    w.wait(2);
    expect(heron.visible).toBe(true);
    expect(w.said()).toMatch(/run right at it/);
    // two more creeps and any step near it will do
    for (let i = 0; i < 2; i++) { w.go(at.x, at.z + 7, 0.8); w.go(at.x, at.z + 1.5, 0.8); }
    w.wait(6);
    expect(heron.visible).toBe(false);
    const print = w.get('longdry:print');
    w.go(print.position.x, print.position.z);
    expect(w.record()).toMatchObject({ done: 0, step: 1, flags: trustBit('woods') | T | C });
    expect(w.record().slot[0]).toBe(1);
    w.h.w.endWalk();
  }, 120_000);

  it('a braver cat sends it off from further away', async () => {
    const at = [];
    for (const courage of [1, 5]) {
      setGrow(true);
      const w = await walk();
      const s = w.session;
      s.cat.userData.stars = { courage };
      // the stars are read when the story starts: start it again with them
      const { createPlaceStory } = await import('../src/placestory/host.js');
      s.story.dispose();
      s.story = createPlaceStory(riverStory, { place: 'river', session: s, resumed: false, note: () => {}, walk: { progression: w.h.progression, scene: s.scene, areaData: s.areaData, ground: { y: () => 0 }, hud: { toast() {} }, log: { awardOnce: () => 0 } } });
      w.talk();
      const heron = w.get('longdry:heron');
      const h = { x: heron.position.x, z: heron.position.z };
      w.cat.set(h.x, 0, h.z + 8);
      w.step();
      let d = 8;
      for (; d > 0 && !heron.userData.flying; d -= 0.25) { w.cat.set(h.x, 0, h.z + d); w.step(); }
      at.push(d);
      w.h.w.endWalk();
    }
    expect(at[1]).toBeGreaterThan(at[0] + 1);
  }, 120_000);

  it('going to the heron before hearing the old cats changes nothing', async () => {
    const w = await walk();
    const heron = w.get('longdry:heron');
    w.cat.set(heron.position.x, 0, heron.position.z + 6);
    w.step();
    w.go(heron.position.x, heron.position.z + 1);
    expect(heron.visible).toBe(true);
    expect(w.said()).toMatch(/old cats by the stepping stones/);
    expect(dueOn('river', w.h.progression.state.placeStories?.longdry, 'river').kind).toBe('prologue');
    w.h.w.endWalk();
  }, 120_000);

  it('a walk left half way saves no trust and no clue, and starts the chapter again', async () => {
    const w = await walk();
    w.talk();
    w.toBank();
    w.h.w.endWalk();
    expect(w.record()).toMatchObject({ step: 0, flags: 0 });
    expect(dueOn('river', w.record(), 'river').kind).toBe('prologue');
  }, 120_000);

  it('is not there with the switch off', async () => {
    const w = await walk({ on: false });
    expect(w.session.story).toBeNull();
    expect(w.get('longdry:mud')).toBeFalsy();
    w.h.w.endWalk();
  }, 120_000);
});
