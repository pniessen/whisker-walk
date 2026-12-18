// The Long Dry, M6: the Moor chapter (src/placestory/longdry/moor.js): the race to the Pines border, the two lines of cats she
// talks down by meowing beside each leader, the slap on the water, and the beaver dam with its pond (a look only, until M7
// opens it). docs/superpowers/plans/2026-12-05-long-dry.md.
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import { setLongDryForced } from '../src/longdryflag.js';
import { setGrow } from '../src/grow.js';
import { loadPlaceStory, quietStoryJobs } from '../src/placestory/hook.js';
import { placeStoryCard } from '../src/placestory/cards.js';
import { cleanRecord } from '../src/placestory/save.js';
import { TERRITORIES, trustBit, clueBit, dueOn } from '../src/placestory/longdry/rules.js';
import { moorWords } from '../src/placestory/longdry/moorwords.js';
import { damStands } from '../src/placestory/longdry/dam.js';
import { raceSeconds } from '../src/placestory/longdry/moor.js';
import { isWalkableAt, isWadeableAt } from '../src/player.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { walkHarness, fakeDocument, areas } from './helpers/walkharness.js';

afterEach(() => { setLongDryForced(null); setGrow(null); });

const rec = (over = {}) => ({ ...cleanRecord({}), ...over });
const T = trustBit('moor');
const C = clueBit('moor');
// the saved record of a child from `home` who has had her prologue
const after = (home) => rec({ step: 1, flags: trustBit(home), slot: [TERRITORIES.indexOf(home) + 1] });

describe('the words', () => {
  const all = () => {
    const w = moorWords();
    return [...w.prologue(), ...w.visit(), ...Object.entries(w).filter(([k]) => k !== 'prologue' && k !== 'visit').map(([, f]) => f('moor'))];
  };
  it('are short enough for a young reader, say nothing hostile and are in the set in use', () => {
    const said = all();
    for (const line of said) {
      expect(line.length, line).toBeLessThanOrEqual(90);
      expect(line, line).not.toMatch(/hiss|claw|attack|hurt|bite|blood|kill|enemy/i);
    }
    expect(said.join(' ')).toContain('GaleClan');
    expect(said.join(' ')).toContain('DuskClan');
    expect(said.join(' ')).toContain('apprentice');
    for (const line of said) expect(line, line).not.toMatch(/^You (?=[a-z]+ )/); // (a phone's toast would drop the You)
    withOffWords(() => {
      const off = all();
      expect(off.join(' ')).toContain('Moor Crew');
      expect(off.join(' ')).toContain('Pines Crew');
      expect(off.join(' ')).toContain('a scout');
      expect(off.filter((t) => bannedIn(t)).map((t) => `${t}: ${bannedIn(t)}`)).toEqual([]);
    });
  });
});

describe('the card says where to go', () => {
  const card = (state) => placeStoryCard('moor', state, true)?.lines ?? null;
  it('has a second line in the Moor’s own words', () => {
    const where = 'A GaleClan cat is waiting just up the sandy path.';
    expect(card({ clanPick: { mine: 'moor' }, placeStories: {} })).toEqual(['The water is failing. Find out why.', where]);
    expect(card({ clanPick: { mine: 'woods' }, placeStories: { longdry: after('woods') } })).toEqual(['1 clan trusts you. 4 to go.', where]);
    expect(card({ clanPick: { mine: 'woods' }, placeStories: { longdry: rec({ step: 2 }) } })).toEqual(['The Moor’s beavers need a new home.', 'Follow the sandy path to the river, then go west to the wall of sticks.']);
    withOffWords(() => {
      const said = card({ clanPick: { mine: 'moor' }, placeStories: {} });
      expect(said[1]).toBe('A Moor Crew cat is waiting just up the sandy path.');
      expect(said.map((t) => bannedIn(t)).filter(Boolean)).toEqual([]);
    });
  });
});

describe('the race', () => {
  it('gives every cat time, and more with more Speed', () => {
    expect(raceSeconds(undefined)).toBeGreaterThanOrEqual(45);
    let last = 0;
    for (const speed of [1, 2, 3, 4, 5]) {
      expect(raceSeconds(speed)).toBeGreaterThan(last);
      last = raceSeconds(speed);
    }
  });
});

describe('the jobs while the chapter is due', () => {
  const jobs = [{ id: 'moor-apprentice' }, { id: 'moor-skylark' }, { id: 'moor-warren' }];
  const ids = (mine, record) => (quietStoryJobs('moor', { clanPick: { mine }, placeStories: record ? { longdry: record } : {} }, undefined, jobs) ?? []).map((j) => j.id);
  it('all wait only while the Moor chapter is open', () => {
    setLongDryForced(true);
    expect(ids('moor')).toEqual([]);
    expect(ids('woods')).toHaveLength(3);
    expect(ids('woods', after('woods'))).toEqual([]);
    expect(ids('moor', rec({ step: 1, flags: T }))).toHaveLength(3);
  });
});

describe('when the dam stands', () => {
  it('from the start until the dam is opened, for a cat with a clan', () => {
    expect(damStands('moor', undefined, 'woods')).toBe(true);
    expect(damStands('moor', rec({ step: 2 }), 'moor')).toBe(true);
    expect(damStands('moor', undefined, null)).toBe(false);
    for (const r of [rec({ step: 3 }), rec({ step: 4, done: 1 })]) expect(damStands('moor', r, 'moor')).toBe(false);
  });
});

describe('the chapter on a real Moor walk', () => {
  beforeAll(async () => { setGrow(true); await areas.ensureAll(['moor']); });
  beforeEach(() => { globalThis.document = fakeDocument(); });
  afterEach(() => { delete globalThis.document; });

  const walk = async ({ mine = 'moor', record, on = true } = {}) => {
    setGrow(true);
    setLongDryForced(on);
    await loadPlaceStory('moor', false);
    const h = walkHarness({ save: (p) => {
      p.setTutorialFirst('done'); p.state.unlocked.areas.push('moor'); p.setArea('moor'); p.state.clanPick.mine = mine; p.state.tutorial.camp = true;
      if (record) p.state.placeStories = { longdry: record };
    } });
    h.w.startWalk({ areaOverride: 'moor' });
    const session = h.getSession();
    const get = (name) => session.scene.getObjectByName(name);
    const cat = session.cat.position;
    const step = (dt = 0.1) => session.story.update(dt, 0, cat);
    // walks her there at a cat's pace, a step each frame, never through anything solid
    const go = (x, z, speed = 3.5) => {
      for (let i = 0; i < 3000 && Math.hypot(x - cat.x, z - cat.z) > 0.05; i++) {
        const d = Math.hypot(x - cat.x, z - cat.z), s = Math.min(d, speed * 0.1);
        cat.x += ((x - cat.x) / d) * s; cat.z += ((z - cat.z) / d) * s;
        step();
      }
    };
    const wait = (s) => { for (let i = 0; i < s * 10; i++) step(); };
    const prompt = () => { let text = null; session.story.offer({ cat: session.cat, prompt: null }, (t) => { text = t; }); return text; };
    const said = () => h.toasts.join(' | ');
    const at = (name) => get(name).position;
    const meet = () => { const p = at('longdry:runner'); go(p.x, p.z + 1.2); while (prompt()) session.story.interact(); };
    const race = (speed) => { for (const [x, z] of WAY) go(x, z, speed); };
    const beside = (name) => { const p = at(name); go(p.x + (name.includes('gale') ? 1.2 : -1.2), p.z + 0.6); };
    const talk = (name) => { beside(name); session.story.meow(cat); };
    return { h, session, get, at, cat, go, wait, step, prompt, said, meet, race, beside, talk, record: () => h.progression.state.placeStories.longdry };
  };
  // up the sandy path, past the log bridge's north end and west along the narrow track
  const WAY = [[46, 22], [34, -8], [4, -8], [-30, -12], [-36, -11]];
  const GALE = ['longdry:gale-first', 'longdry:gale1', 'longdry:gale2'];
  const DUSK = ['longdry:dusk-first', 'longdry:dusk1', 'longdry:dusk2'];
  const CLUE = 'longdry:slap';

  it('the way she races and where every cat stands is dry open ground', async () => {
    const w = await walk({ mine: 'woods', record: after('woods') }); // (a visit: both lines are full)
    const area = w.session.areaData;
    const route = [[w.cat.x, w.cat.z], ...WAY];
    for (let i = 0; i + 1 < route.length; i++) {
      const [a, b] = [route[i], route[i + 1]];
      for (let t = 0; t <= 1; t += 0.02) {
        const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
        expect(isWalkableAt(area, x, z), `${x.toFixed(1)},${z.toFixed(1)}`).toBe(true);
      }
    }
    for (const name of ['longdry:runner', ...GALE, ...DUSK]) {
      const p = w.at(name);
      expect(isWalkableAt(area, p.x, p.z), name).toBe(true);
    }
    // the ripples can be reached without Sea Legs, from the bank
    const clue = w.at(CLUE);
    expect(isWalkableAt(area, clue.x, -4.6)).toBe(true);
    expect(isWadeableAt(area, clue.x, -4.6)).toBe(true);
    w.h.w.endWalk();
  }, 120_000);

  it('her prologue: the race, both leaders talked down, the slap on the water, and the saga goes on', async () => {
    const w = await walk();
    w.step();
    expect(w.get('longdry:runner')).toBeTruthy();
    // the two lines face each other across the track, calm
    for (const name of GALE.slice(0, 2)) expect(w.at(name).x).toBeGreaterThan(Math.max(...DUSK.map((d) => w.at(d).x)) + 2);
    const p = w.at('longdry:runner');
    w.go(p.x, p.z + 1.2);
    expect(w.prompt()).toBe('E — see what is wrong');
    w.session.story.interact();
    expect(w.record().slot[0]).toBe(3); // the home is fixed as the prologue starts
    expect(w.prompt()).toBe('E — listen');
    w.session.story.interact(); w.session.story.interact();
    expect(w.prompt()).toBeNull();
    expect(w.said()).toMatch(/From today you are an apprentice/);
    // the runner goes ahead along the way, and waits for a cat left behind
    w.wait(20);
    const waited = { ...w.at('longdry:runner') };
    expect(Math.hypot(waited.x - w.cat.x, waited.z - w.cat.z)).toBeLessThan(16);
    w.race(3.8);
    expect(w.said()).toMatch(/In time!/);
    w.wait(3);
    expect(Math.hypot(w.at('longdry:runner').x - -36, w.at('longdry:runner').z - -9)).toBeLessThan(2);
    // one leader is not enough
    w.talk('longdry:gale-first');
    expect(w.said()).toMatch(/GaleClan leader: You are one of us/);
    expect(w.get(CLUE).visible).toBe(false);
    expect(w.record().flags).toBe(0);
    w.talk('longdry:dusk-first');
    expect(w.said()).toMatch(/Nobody fights today/);
    expect(w.get(CLUE).visible).toBe(true);
    expect(w.record().flags).toBe(0); // nothing is kept until she finds where the sound came from
    const clue = w.at(CLUE);
    for (const [x, z] of [[-30, -10], [clue.x, -4.8]]) w.go(x, z);
    expect(w.record()).toMatchObject({ done: 0, step: 1, flags: T | C });
    expect(w.record().slot[0]).toBe(3);
    expect(w.said()).toMatch(/GaleClan trusts you/);
    expect(w.get(CLUE).visible).toBe(true); // the rings go on a moment
    w.wait(9);
    expect(w.get(CLUE).visible).toBe(false);
    const flags = w.record().flags;
    w.go(-30, -10); w.go(clue.x, -4.8);
    expect(w.record().flags).toBe(flags);
    w.h.w.endWalk();
    for (const name of ['longdry:runner', 'longdry:dam', 'longdry:pond', CLUE, ...GALE, ...DUSK]) expect(w.get(name), name).toBeFalsy();
  }, 120_000);

  it('a missed race just waits for her', async () => {
    const w = await walk();
    w.meet();
    w.wait(200);
    expect(w.record().flags).toBe(0);
    w.race(3.8);
    expect(w.said()).toMatch(/still waiting/);
    expect(w.said()).not.toMatch(/In time!/);
    w.talk('longdry:gale-first'); w.talk('longdry:dusk-first');
    expect(w.get(CLUE).visible).toBe(true);
    w.h.w.endWalk();
  }, 120_000);

  it('works for a cat who runs straight to the border without stopping for the runner', async () => {
    const w = await walk();
    w.race(3.8);
    expect(w.record().slot[0]).toBe(3);
    w.talk('longdry:dusk-first'); w.talk('longdry:gale-first');
    expect(w.get(CLUE).visible).toBe(true);
    w.h.w.endWalk();
  }, 120_000);

  it.each(TERRITORIES)('a cat from %s: the right side is hers, and both leaders listen', async (home) => {
    const w = await walk({ mine: home, record: home === 'moor' ? undefined : after(home) });
    const mine = home === 'moor' ? 'gale' : home === 'pines' ? 'dusk' : null;
    // in her own line a place is kept for her
    expect([!!w.get('longdry:gale2'), !!w.get('longdry:dusk2')]).toEqual([mine !== 'gale', mine !== 'dusk']);
    w.meet();
    expect(w.said().includes('From today you are')).toBe(home === 'moor');
    w.race(3.8);
    expect(w.said().includes('your own cats')).toBe(!!mine);
    w.talk('longdry:gale-first'); w.talk('longdry:dusk-first');
    expect((w.said().match(/You are one of us/g) ?? []).length).toBe(mine ? 1 : 0);
    if (mine) {
      const other = mine === 'gale' ? 'DuskClan' : 'GaleClan';
      expect(w.said()).not.toMatch(new RegExp(`${other} leader: You are one of us`));
    }
    const clue = w.at(CLUE);
    w.go(-30, -10); w.go(clue.x, -4.8);
    const home3 = TERRITORIES.indexOf(home) + 1;
    expect(w.record()).toMatchObject({ done: 0, step: 1, flags: (home === 'moor' ? 0 : trustBit(home)) | T | C });
    expect(w.record().slot[0]).toBe(home === 'moor' ? 3 : home3);
    w.h.w.endWalk();
  }, 120_000);

  it('a meow from too far to be heard is answered: go closer', async () => {
    const w = await walk();
    w.race(3.8);
    const leader = w.at('longdry:gale-first');
    for (const far of [2.6, 6, 14]) {
      w.go(leader.x + far, leader.z);
      const before = w.h.toasts.length;
      w.session.story.meow(w.cat);
      expect(w.h.toasts.slice(before).join(' '), `${far} m`).toMatch(/too far.*walk right up to the leader/i);
    }
    expect(w.said()).not.toMatch(/You are one of us|Very well/);
    w.h.w.endWalk();
  }, 120_000);

  it('only a meow or the button beside a leader talks them down', async () => {
    const w = await walk();
    w.race(3.8);
    w.go(-30, -11);
    w.session.story.meow(w.cat);
    expect(w.said()).not.toMatch(/You are one of us|Very well/);
    w.beside('longdry:gale-first');
    expect(w.prompt()).toBe('E — meow to the leader');
    w.session.story.interact();
    expect(w.said()).toMatch(/GaleClan leader: You are one of us/);
    expect(w.prompt()).toBeNull(); // once is enough
    w.h.w.endWalk();
  }, 120_000);

  it('hushes intruders and the border patrol while open, and gives both back when told and at dispose', async () => {
    const { coop } = await import('../src/coopseam.js');
    for (const finish of [true, false]) {
      const w = await walk({ mine: 'woods', record: after('woods') });
      const { session } = w;
      coop.two = true; w.step(); coop.two = false; // (paused: the walk's own are put back)
      const was = { intruders: session.intruders.update, rival: session.rival.update };
      w.step();
      expect(session.rival.update).not.toBe(was.rival);
      expect(session.intruders.update).not.toBe(was.intruders);
      if (finish) {
        w.race(3.8);
        w.talk('longdry:gale-first'); w.talk('longdry:dusk-first');
        const clue = w.at(CLUE);
        w.go(-30, -10); w.go(clue.x, -4.8);
        w.step();
        expect(session.rival.update).toBe(was.rival);
        expect(session.intruders.update).toBe(was.intruders);
        w.h.w.endWalk();
      } else {
        const { intruders, rival } = session;
        w.h.w.endWalk();
        expect(rival.update).toBe(was.rival);
        expect(intruders.update).toBe(was.intruders);
      }
    }
  }, 120_000);

  it('a walk left half way saves no trust and no clue, and starts the chapter again', async () => {
    const w = await walk();
    w.meet(); w.race(3.8); w.talk('longdry:gale-first');
    w.h.w.endWalk();
    expect(w.record()).toMatchObject({ step: 0, flags: 0 });
    expect(dueOn('moor', w.record(), 'moor').kind).toBe('prologue');
  }, 120_000);

  it('the dam and its pond stand before her story reaches the Moor, and are gone once the dam is open', async () => {
    const early = await walk({ mine: 'woods' }); // step 0, not her home: nothing is due, the dam is there all the same
    expect(early.get('longdry:dam')).toBeTruthy();
    expect(early.get('longdry:pond')).toBeTruthy();
    expect(early.get('longdry:runner')).toBeFalsy();
    expect(early.get('longdry:gale-first')).toBeFalsy();
    early.h.w.endWalk();
    const told = await walk({ record: rec({ step: 1, flags: T | C, slot: [3] }) });
    expect(told.get('longdry:dam')).toBeTruthy();
    expect(told.get('longdry:runner')).toBeFalsy();
    told.h.w.endWalk();
    const due = await walk({ record: rec({ step: 2, slot: [3] }) }); // the dam walk (longdrydam.test.js): no standoff again
    expect(due.get('longdry:dam')).toBeTruthy();
    expect(due.get('longdry:gale-first')).toBeFalsy();
    due.h.w.endWalk();
    for (const record of [rec({ step: 3 }), rec({ step: 4, done: 1 })]) {
      const open = await walk({ record });
      expect(open.get('longdry:dam')).toBeFalsy();
      open.h.w.endWalk();
    }
    const off = await walk({ on: false });
    expect(off.get('longdry:dam')).toBeFalsy();
    off.h.w.endWalk();
  }, 120_000);

  it('the dam stays inside the river, and no water footprint is changed', async () => {
    const w = await walk();
    const dam = w.get('longdry:dam');
    dam.updateMatrixWorld(true);
    const river = w.session.areaData.waters.find((q) => q.id === 'river-west');
    expect([river.minX, river.maxX, river.minZ, river.maxZ]).toEqual([-40, 23, -4, 1]);
    const THREE = await import('three');
    const box = new THREE.Box3().setFromObject(dam);
    expect(box.min.z).toBeGreaterThanOrEqual(river.minZ - 0.1);
    expect(box.max.z).toBeLessThanOrEqual(river.maxZ + 0.1);
    expect(box.max.x).toBeLessThan(0); // well clear of the log bridge
    w.h.w.endWalk();
  }, 120_000);

  it('adds few triangles', async () => {
    const w = await walk();
    let triangles = 0;
    const count = (o) => o.traverse((m) => { if (m.isMesh) triangles += (m.geometry.index?.count ?? m.geometry.getAttribute('position').count) / 3; });
    for (const o of w.session.scene.children) if (o.name.startsWith('longdry:')) count(o);
    expect(triangles).toBeGreaterThan(0);
    expect(triangles).toBeLessThan(60_000);
    console.info(`longdry moor triangles: ${Math.round(triangles)}`);
    w.h.w.endWalk();
  }, 120_000);

  it('a second cat on the screen sees no story cats and no dam', async () => {
    const w = await walk();
    const { coop } = await import('../src/coopseam.js');
    coop.two = true;
    try {
      w.step();
      for (const name of ['longdry:runner', 'longdry:gale-first', 'longdry:dam', 'longdry:pond']) expect(w.get(name).visible, name).toBe(false);
    } finally { coop.two = false; }
    w.step();
    for (const name of ['longdry:runner', 'longdry:gale-first', 'longdry:dam', 'longdry:pond']) expect(w.get(name).visible, name).toBe(true);
    w.h.w.endWalk();
  }, 120_000);
});
