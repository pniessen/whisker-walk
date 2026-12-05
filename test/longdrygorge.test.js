// The Long Dry, M3: the Gorge chapter (src/placestory/longdry/gorge.js). CliffClan cats across the foot of the climb, the walk
// up the east wall to the Lookout Ledge, the hearing, and the new pond seen far out toward the Moor.
// docs/superpowers/plans/2026-12-05-long-dry.md.
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { setLongDryForced } from '../src/longdryflag.js';
import { PLACE_STORIES } from '../src/placestory/list.js';
import { loadPlaceStory, quietStoryJobs } from '../src/placestory/hook.js';
import { placeStoryCard } from '../src/placestory/cards.js';
import { cleanRecord } from '../src/placestory/save.js';
import { trustBit, clueBit, dueOn } from '../src/placestory/longdry/rules.js';
import { gorgeWords } from '../src/placestory/longdry/gorgewords.js';
import { isWalkableAt } from '../src/player.js';
import { floodGorge } from './helpers/gorgeflood.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { walkHarness, fakeDocument, areas, anything } from './helpers/walkharness.js';

afterEach(() => { setLongDryForced(null); });

const rec = (over = {}) => ({ ...cleanRecord({}), ...over });
const T = trustBit('gorge');
const C = clueBit('gorge');
const picked = (mine, placeStories = {}) => ({ clanPick: { mine }, placeStories });
const visitRec = () => rec({ step: 1, flags: trustBit('river'), slot: [2] });
const LEDGE = { x: 4, z: -5 };

describe('the jobs that climb the same way', () => {
  const jobs = [{ id: 'gorge-echo' }, { id: 'gorge-glitter' }, { id: 'gorge-toy' }];
  const ids = (mine, record) => (quietStoryJobs('gorge', picked(mine, record ? { longdry: record } : {}), undefined, jobs) ?? []).map((j) => j.id);
  it('are quiet only while the Gorge chapter is open', () => {
    setLongDryForced(true);
    expect(PLACE_STORIES.gorge.quiet).toEqual(['gorge-echo', 'gorge-glitter']);
    expect(PLACE_STORIES.gorge.bit).toBe(T);
    expect(ids('gorge')).toEqual(['gorge-toy']); // her prologue
    expect(ids('river')).toHaveLength(3);
    expect(ids('river', visitRec())).toEqual(['gorge-toy']);
    expect(ids('gorge', rec({ step: 1, flags: T }))).toHaveLength(3);
    setLongDryForced(false);
    expect(ids('gorge')).toHaveLength(3);
  });
});

describe('the card says where to go', () => {
  const lines = (mine, record) => placeStoryCard('gorge', picked(mine, record ? { longdry: record } : {}), true)?.lines ?? null;
  const where = 'Cross the stepping stones, turn right, and find where the path climbs.';
  it('on her prologue and on a visit, and never otherwise', () => {
    expect(lines('gorge')).toEqual(['The water is failing. Find out why.', where]);
    expect(lines('river', visitRec())).toEqual(['1 clan trusts you. 4 to go.', where]);
    expect(lines('gorge', rec({ step: 3 }))).toEqual(['Your clan is waiting for you at camp.', 'Cross the stepping stones, turn right, and climb the path to the very top.']);
    expect(placeStoryCard('woods', picked('woods'), true).lines.join(' ')).not.toMatch(/stepping stones/);
  });
});

describe('the words', () => {
  const all = () => { const w = gorgeWords(); return [...w.prologue(), ...w.visit(), ...Object.entries(w).filter(([k]) => k !== 'prologue' && k !== 'visit').map(([, f]) => f('gorge'))]; };
  it('are short enough for a 9-year-old and in the set in use', () => {
    const said = all();
    expect(said.join(' ')).toContain('apprentice');
    expect(said.join(' ')).toContain('CliffClan');
    for (const line of said) expect(line.length, line).toBeLessThanOrEqual(90);
    withOffWords(() => {
      const off = all();
      expect(off.join(' ')).toContain('a scout');
      expect(off.join(' ')).toContain('crew');
      expect(off.map((t) => bannedIn(t)).filter(Boolean)).toEqual([]);
    });
  });
});

describe('the chapter on a real Gorge walk', () => {
  beforeAll(async () => { await areas.ensureAll(['gorge']); });
  beforeEach(() => { globalThis.document = fakeDocument(); });
  afterEach(() => { delete globalThis.document; });

  const walk = async ({ mine = 'river', record = visitRec(), on = true } = {}) => {
    setLongDryForced(on);
    await loadPlaceStory('gorge', false);
    let yaw = 0;
    const player = anything({ viewYaw: () => yaw, setViewYaw: (v) => { yaw = v; } });
    const h = walkHarness({ player, save: (p) => {
      p.setTutorialFirst('done'); p.state.unlocked.areas.push('gorge'); p.setArea('gorge'); p.state.clanPick.mine = mine; p.state.tutorial.camp = true;
      if (record) p.state.placeStories = { longdry: record };
    } });
    h.w.startWalk({ areaOverride: 'gorge' });
    const session = h.getSession();
    const get = (name) => session.scene.getObjectByName(name);
    const cat = session.cat.position;
    const ground = session.areaData.ground;
    const step = (dt = 0.1) => session.story.update(dt, 0, cat);
    const put = (x, z) => { cat.set(x, ground.y(x, z), z); step(); };
    const go = (x, z, speed = 3.5) => {
      for (let i = 0; i < 2000 && Math.hypot(x - cat.x, z - cat.z) > 0.05; i++) {
        const d = Math.hypot(x - cat.x, z - cat.z), s = Math.min(d, speed * 0.1);
        put(cat.x + ((x - cat.x) / d) * s, cat.z + ((z - cat.z) / d) * s);
      }
    };
    const wait = (s) => { for (let i = 0; i < s * 10; i++) step(); };
    const prompt = () => { let text = null; session.story.offer({ cat: session.cat, prompt: null }, (t) => { text = t; }); return text; };
    // can a cat get from the floor onto the Lookout Ledge, past what is solid just now? (a fine flood of leg A's foot)
    const wayUp = () => {
      const key = (i, j) => `${i},${j}`, S = 0.2;
      const seen = new Set(), todo = [[Math.round(-1 / S), Math.round(36 / S)]];
      while (todo.length) {
        const [i, j] = todo.pop();
        if (ground.y(i * S, j * S) > 2) return true;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const a = i + di, b = j + dj, x = a * S, z = b * S;
          if (seen.has(key(a, b)) || x < -6 || x > 6 || z > 40 || z < 10) continue;
          if (!ground.canStep(i * S, j * S, x, z) || !isWalkableAt({ colliders: session.areaData.colliders }, x, z)) continue;
          seen.add(key(a, b)); todo.push([a, b]);
        }
      }
      return false;
    };
    const talk = () => { const g = get('longdry:cliff1').position; put(g.x, g.z + 1.6); while (/pass|listen$|wrong/.test(prompt() ?? '')) session.story.interact(); };
    const climb = () => { for (const [x, z] of [[3.9, 32], [3.9, 0], [4.2, -4]]) go(x, z); wait(20); };
    const hear = () => { const e = get('longdry:oldcat').position; go(e.x - 1.4, e.z); expect(prompt()).toBe('E — tell about the water'); session.story.interact(); };
    const look = () => { go(2.9, -6.8); expect(prompt()).toBe('E — look out west'); session.story.interact(); };
    return { h, player, session, get, cat, ground, put, go, wait, step, prompt, wayUp, talk, climb, hear, look, record: () => h.progression.state.placeStories?.longdry };
  };

  it('a visit: stopped at the foot, up the climb, heard, and the pond seen from the top', async () => {
    const w = await walk();
    const { session } = w;
    const colliders = session.areaData.colliders.length;
    expect(w.wayUp()).toBe(true); // (the way is open before the story takes its first frame)
    w.step();
    expect(w.wayUp()).toBe(false); // the cats across the foot are solid, with no way round
    expect(w.get('longdry:mentor')).toBeFalsy();
    for (const n of ['longdry:cliff1', 'longdry:cliff2', 'longdry:cliff3', 'longdry:oldcat']) expect(w.get(n).visible, n).toBe(true);
    expect(w.get('longdry:pond').visible).toBe(false);
    const g = w.get('longdry:cliff1').position;
    w.put(g.x, g.z + 1.6);
    expect(w.prompt()).toBe('E — ask to pass');
    session.story.interact();
    expect(w.prompt()).toBe('E — listen');
    expect(w.wayUp()).toBe(false);
    session.story.interact();
    expect(w.h.toasts.join(' | ')).toMatch(/Climb to the Lookout Ledge/);
    expect(w.wayUp()).toBe(true);
    expect(session.areaData.colliders).toHaveLength(colliders);
    expect(w.record().flags).toBe(trustBit('river'));
    w.climb();
    const guide = w.get('longdry:cliff1').position;
    expect(guide.y).toBeCloseTo(4, 1); // it climbed ahead of her
    for (const n of ['longdry:cliff2', 'longdry:cliff3']) expect(w.get(n).position.x, n).toBeLessThan(2); // the others stood aside
    w.hear();
    expect(w.record().flags).toBe(trustBit('river')); // nothing is kept until she has looked
    w.wait(8);
    w.look();
    expect(w.record()).toMatchObject({ done: 0, step: 1, flags: trustBit('river') | T | C });
    expect(w.record().slot[0]).toBe(2);
    expect(w.h.toasts.join(' | ')).toMatch(/new pond on the Moor/);
    expect(w.h.toasts.join(' | ')).toMatch(/CliffClan trusts you/);
    expect(w.get('longdry:pond').visible).toBe(true);
    w.put(-44, -11); // down on the floor the far pond is never drawn: it is no place to walk to
    expect(w.get('longdry:pond').visible).toBe(false);
    w.h.w.endWalk();
    for (const n of ['longdry:pond', 'longdry:cliff1', 'longdry:oldcat']) expect(w.get(n), n).toBeFalsy();
  }, 120_000);

  it('her prologue: the mentor, nobody in the way, and the home and step recorded', async () => {
    const w = await walk({ mine: 'gorge', record: null });
    w.step();
    expect(w.get('longdry:cliff1')).toBeFalsy();
    expect(w.wayUp()).toBe(true);
    const m = w.get('longdry:mentor').position;
    w.put(m.x, m.z + 1.6);
    expect(w.prompt()).toBe('E — see what is wrong');
    w.session.story.interact();
    expect(w.record().slot[0]).toBe(5);
    w.session.story.interact(); w.session.story.interact();
    expect(w.h.toasts.join(' | ')).toMatch(/From today you are an apprentice/);
    w.climb();
    expect(w.get('longdry:mentor').position.y).toBeCloseTo(4, 1);
    w.hear(); w.wait(8); w.look();
    expect(w.record()).toMatchObject({ done: 0, step: 1, flags: T | C });
    w.h.w.endWalk();
  }, 120_000);

  it('the pond is far past the map, with a clear line of sight to it from the ledge', async () => {
    const w = await walk();
    w.talk(); w.climb(); w.hear(); w.wait(8); w.look();
    const pond = w.get('longdry:pond');
    const box = new THREE.Box3().setFromObject(pond);
    expect(box.max.x).toBeLessThan(w.session.areaData.bounds.minX - 1);
    const target = pond.getObjectByName('longdry:pondwater').getWorldPosition(new THREE.Vector3());
    const flood = floodGorge();
    expect(flood.reached(target.x, target.z)).toBe(false);
    const from = new THREE.Vector3(2.9, 5.2, -6.8);
    const dir = target.clone().sub(from);
    const ray = new THREE.Raycaster(from, dir.clone().normalize(), 0.5, dir.length() - 1);
    w.session.scene.updateMatrixWorld(true);
    const solid = ['gorgeRock', 'tors', 'pineStand'].map((n) => w.get(n)).filter(Boolean);
    expect(ray.intersectObjects(solid, true)).toEqual([]);
    // and the view is turned to face it
    const yaw = w.player.viewYaw();
    const facing = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    expect(facing.dot(dir.setY(0).normalize())).toBeGreaterThan(0.98);
    w.h.w.endWalk();
  }, 120_000);

  it('never shuts her up top, and never holds up the climb race', async () => {
    const up = await walk();
    up.put(LEDGE.x, LEDGE.z);
    expect(up.wayUp()).toBe(true); // already above: nothing is put across her way down
    up.put(-3, 36);
    expect(up.wayUp()).toBe(false);
    const race = up.session.race;
    up.session.race = { state: 'running' };
    up.step();
    expect(up.wayUp()).toBe(true);
    up.session.race = race;
    up.step();
    expect(up.wayUp()).toBe(false);
    up.h.w.endWalk();
  }, 120_000);

  it('a quicker, braver cat has a quicker guide; the way up is the same', async () => {
    const climbed = async (stars) => {
      const w = await walk();
      expect(w.session.cat.userData.stars.agility).toBeGreaterThanOrEqual(1);
      w.h.w.endWalk();
      const v = await walk();
      v.session.cat.userData.stars = stars;
      v.session.story.dispose();
      const { createPlaceStory } = await import('../src/placestory/host.js');
      const { story } = await import('../src/placestory/longdry/gorge.js');
      v.session.story = createPlaceStory(story, { place: 'gorge', session: v.session, resumed: false, note: () => {}, walk: { scene: v.session.scene, areaData: v.session.areaData, ground: v.ground, progression: v.h.progression, hud: { toast() {} }, log: { awardOnce: () => 0 } } });
      v.talk();
      v.put(3.9, 34);
      v.go(3.9, 10, 6);
      v.wait(3);
      const at = v.get('longdry:cliff1').position.z;
      v.h.w.endWalk();
      return at;
    };
    expect(await climbed({ agility: 5, courage: 5 })).toBeLessThan(await climbed({ agility: 1, courage: 1 })); // (north is up)
  }, 120_000);

  it('a walk left half way saves nothing and starts again', async () => {
    const w = await walk();
    w.talk(); w.climb(); w.hear();
    w.h.w.endWalk();
    expect(w.record()).toMatchObject({ step: 1, flags: trustBit('river') });
    expect(dueOn('gorge', w.record(), 'river').kind).toBe('visit');
  }, 120_000);

  it('a second cat on the screen sees an open way and no story cats', async () => {
    const w = await walk();
    w.step();
    const { coop } = await import('../src/coopseam.js');
    coop.two = true;
    try {
      w.step();
      expect(w.get('longdry:cliff1').visible).toBe(false);
      expect(w.wayUp()).toBe(true);
    } finally { coop.two = false; }
    w.step();
    expect(w.get('longdry:cliff1').visible).toBe(true);
    expect(w.wayUp()).toBe(false);
    w.h.w.endWalk();
  }, 120_000);

  it('nothing to tell: no story cats, and no mud or water change in the Gorge', async () => {
    for (const over of [{ record: rec({ step: 1, flags: T | C, slot: [5] }) }, { record: rec({ step: 3 }) }, { on: false }]) {
      const w = await walk(over);
      w.session.story?.update(0.1, 0, w.cat);
      expect(w.get('longdry:cliff1')).toBeFalsy();
      expect(w.get('longdry:mud')).toBeFalsy();
      w.h.w.endWalk();
    }
  }, 120_000);
});
