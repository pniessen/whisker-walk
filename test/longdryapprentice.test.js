// The apprentice ceremony (src/placestory/longdry/promotion.js): when the prologue gives her kit the apprentice rank, a cut sequence
// shows the clan gathered at camp, the leader naming her, her mentor touching noses, and the clan calling her new name. The camera is
// the scene's for about 25 seconds and given back; a skip ends it at once; the rank is saved by the chapter either way and the scene
// saves nothing of its own. The words are in both sets.
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { setLongDryForced } from '../src/longdryflag.js';
import { setGrow } from '../src/grow.js';
import { loadPlaceStory } from '../src/placestory/hook.js';
import { TERRITORIES } from '../src/placestory/longdry/rules.js';
import { STAND } from '../src/placestory/longdry/campring.js';
import { TOTAL } from '../src/placestory/longdry/promotion.js';
import { apprenticeWords } from '../src/placestory/longdry/apprenticewords.js';
import { herNameNow } from '../src/placestory/longdry/hername.js';
import { coop } from '../src/coopseam.js';
import { withOffWords, bannedIn } from './helpers/offwords.js';
import { walkHarness, fakeDocument, areas } from './helpers/walkharness.js';

afterEach(() => { setLongDryForced(null); setGrow(null); coop.two = false; });

const MENTOR = 'Ashfall';
const lines = (w) => [w.gather, w.ready, w.named, w.mentor, w.touch, w.cheer, w.begin, w.skip];

describe('the words', () => {
  const all = () => [
    ...lines(apprenticeWords('woods', { mentor: MENTOR, before: 'Birchy', name: 'Birchy2' })),
    ...lines(apprenticeWords('gorge', { mentor: MENTOR, before: 'Pickles', name: 'Pickles' })),
    ...lines(apprenticeWords('river', { mentor: MENTOR, before: null, name: null })),
  ];
  it('are short, name the cat, the new name and the mentor, in the set in use', () => {
    const w = apprenticeWords('woods', { mentor: MENTOR, before: 'Birchkit', name: 'Birchpaw' });
    expect(w.gather).toMatch(/^StormClan leader: Cats of StormClan, gather round the rock/);
    expect(w.ready).toContain('Birchkit');
    expect(w.named).toBe('StormClan leader: From today, Birchkit will be called Birchpaw!');
    expect(w.mentor).toContain(MENTOR);
    expect(w.mentor).toContain('Birchpaw');
    expect(w.touch).toContain(MENTOR);
    expect(w.cheer).toBe('Everyone: Birchpaw! Birchpaw! Birchpaw!');
    for (const line of all()) expect(line.length, line).toBeLessThanOrEqual(90);
  });
  it('a cat whose name stays is given the rank, and a cat with no name is spoken to', () => {
    expect(apprenticeWords('gorge', { mentor: MENTOR, before: 'Pickles', name: 'Pickles' }).named).toBe('CliffClan leader: From today, Pickles is an apprentice of CliffClan!');
    const w = apprenticeWords('river', { mentor: MENTOR, before: null, name: null });
    expect(w.ready).toMatch(/This young cat/);
    expect(w.named).toMatch(/you are an apprentice of BrookClan/);
    expect(w.cheer).toBe('Everyone: Welcome, apprentice! Welcome, apprentice!');
  });
  it('are in the everyday set too, with none of the series words', () => {
    withOffWords(() => {
      const w = apprenticeWords('woods', { mentor: MENTOR, before: 'Birchy', name: 'Birchy2' });
      expect(w.gather).toContain('Forest Crew');
      expect(apprenticeWords('gorge', { mentor: MENTOR, before: 'Pickles', name: 'Pickles' }).named).toMatch(/is a (trainee|scout|[a-z]+) of /);
      for (const line of all()) expect(line.length, line).toBeLessThanOrEqual(90);
      expect(all().map((t) => bannedIn(t)).filter(Boolean)).toEqual([]);
    });
  });
});

describe('the scene on real walks', () => {
  beforeAll(async () => { setGrow(true); await areas.ensureAll([...TERRITORIES]); });
  beforeEach(() => { globalThis.document = fakeDocument(); });
  afterEach(() => { delete globalThis.document; });

  const LOOK = { coat: 'ginger', marks: 'white', pattern: 'tabby', fur: 'short', eyes: 'green', size: 'medium' };
  const walk = async ({ area = 'woods', ranks = null, made = false } = {}) => {
    setGrow(true);
    setLongDryForced(true);
    await loadPlaceStory(area, false);
    const h = walkHarness({ save: (p) => {
      p.setTutorialFirst('done'); p.state.unlocked.areas.push(area); p.setArea(area); p.state.clanPick.mine = area; p.state.tutorial.camp = true;
      if (ranks) p.state.catRanks = ranks;
      if (made) { // a made cat whose name ending follows her rank (the stem is from the name pool)
        p.state.customCats = [{ id: 'mine1', name: 'Pickles', personality: 'keenNose', look: LOOK, catRole: { born: 0, pick: null, stem: 3, seen: 0 } }];
        p.state.equipped.custom = 'mine1';
      }
    } });
    h.w.startWalk({ areaOverride: area });
    await new Promise((r) => setTimeout(r, 0));
    const session = h.getSession();
    const cat = session.cat.position;
    const step = (dt = 0.1) => { session.story.update(dt, 0, cat); session.story.afterCamera(dt); };
    const wait = (s) => { for (let i = 0; i < s * 10; i++) step(); };
    const get = (name) => session.scene.getObjectByName(name);
    // the prologue's last act, as the chapter does it: the host gives the rank with the part
    const earn = () => { session.story.host.part(1, 'Long Dry: test', { step: 1, slot: [0, 1] }); };
    const go = (x, z, speed = 3.5) => {
      for (let i = 0; i < 2000 && Math.hypot(x - cat.x, z - cat.z) > 0.05; i++) {
        const d = Math.hypot(x - cat.x, z - cat.z), s = Math.min(d, speed * 0.1);
        cat.x += ((x - cat.x) / d) * s; cat.z += ((z - cat.z) / d) * s;
        step();
      }
    };
    return { h, session, cat, step, wait, get, earn, go, camera: h.camera, rank: () => h.progression.state.catRanks, toasts: () => h.toasts.join(' | ') };
  };

  // the chapter says it is over once its stage is done: stand in for it by starting the scene as the chapter would
  const startScene = async (w, before = 'Pickles') => {
    const { createApprentice } = await import('../src/placestory/longdry/promotion.js');
    const scene = createApprentice(w.session.story.host, { territory: 'woods', before, onDone: () => { scene.done = true; } });
    return scene;
  };

  it('is not started by anything but the prologue: no scene while the chapter is open, none for a cat who was an apprentice already', async () => {
    const w = await walk({ ranks: { tabby: 1 } });
    w.wait(5);
    expect(w.get('promo:ring')).toBeFalsy();
    const w2 = await walk();
    w2.wait(5);
    expect(w2.get('promo:ring')).toBeFalsy();
    expect(w2.rank()).toEqual({});
    expect(w2.session.glimpseHold).toBeFalsy();
  });

  it('plays the shots and gives the camera back, and saves nothing itself', async () => {
    const w = await walk();
    const saved = JSON.stringify(w.h.progression.state);
    const scene = await startScene(w);
    expect(scene.active()).toBe(true);
    const seen = new Set();
    const where = [];
    for (let i = 0; i < (TOTAL + 4) * 10 && scene.active(); i++) {
      scene.update(0.1);
      scene.afterCamera(0.1);
      if (w.get('promo:ring')) seen.add('ring');
      if (w.session.glimpseHold) seen.add('held');
      if (w.get('promo:ring')) where.push(w.camera.position.clone());
    }
    expect(scene.active()).toBe(false);
    expect(seen).toEqual(new Set(['ring', 'held']));
    // the camera was at the camp, near where she stands, for the whole of it
    const at = STAND.woods;
    expect(where.length).toBeGreaterThan(200);
    for (const p of where) {
      expect(Number.isFinite(p.x + p.y + p.z)).toBe(true);
      expect(Math.hypot(p.x - at.x, p.z - at.z)).toBeLessThan(12);
      expect(p.y).toBeGreaterThan(w.session.ground.y(p.x, p.z));
    }
    // ...and then it is the walk's again: the ring, the hold and the black are gone, her cat is back
    expect(w.get('promo:ring')).toBeFalsy();
    expect(w.session.glimpseHold).toBe(false);
    expect(w.session.cat.visible).toBe(true);
    const after = w.camera.position.clone();
    scene.afterCamera(0.1);
    expect(w.camera.position.equals(after)).toBe(true); // (it writes nothing now)
    expect(JSON.stringify(w.h.progression.state)).toBe(saved);
  });

  it('says its lines one by one, the clan gathers round her, the leader stands on the rock and the mentor steps out', async () => {
    const w = await walk({ made: true });
    const scene = await startScene(w);
    scene.update(0.1);
    for (let i = 0; i < 20; i++) scene.update(0.1); // the black falls, the camp is built
    const ring = w.get('promo:ring');
    expect(ring).toBeTruthy();
    expect(w.get('promo:onrock')).toBeTruthy();
    expect(w.get('promo:seat1')).toBeTruthy();
    expect(w.get('promo:her')).toBeTruthy();
    const her = w.get('promo:her').position;
    expect(Math.hypot(her.x - STAND.woods.x, her.z - STAND.woods.z)).toBeLessThan(0.01);
    expect(w.session.cat.visible).toBe(false);
    const now = herNameNow(w.h.progression.state);
    expect(now).toMatch(/^[A-Z][a-z]+kit$/);
    const mentor = w.get('promo:seat4');
    const from = mentor.position.clone();
    for (let i = 0; i < 300 && scene.active(); i++) { scene.update(0.1); }
    const all = w.toasts();
    for (const part of [/gather round the rock/, /strong and brave/, /will be called/, /showed the way/, /touch noses/, new RegExp(`${now}! ${now}! ${now}!`), /training begins now/]) expect(all).toMatch(part);
    // she was sitting among the clan, the mentor came to her side
    expect(mentor.position.distanceTo(from)).toBeGreaterThan(0.5);
  });

  it('is skipped in a moment, with nothing said after it, and the walk is her own again', async () => {
    const w = await walk();
    const scene = await startScene(w);
    for (let i = 0; i < 80; i++) { scene.update(0.1); scene.afterCamera(0.1); }
    const said = w.toasts();
    expect(w.get('promo:ring')).toBeTruthy();
    scene.skip();
    for (let i = 0; i < 20 && scene.active(); i++) { scene.update(0.1); scene.afterCamera(0.1); }
    expect(scene.active()).toBe(false);
    expect(w.get('promo:ring')).toBeFalsy();
    expect(w.session.glimpseHold).toBe(false);
    expect(w.session.cat.visible).toBe(true);
    expect(w.toasts()).toBe(said); // (nothing more was said)
    expect(w.toasts()).not.toMatch(/training begins now/);
  });

  it('can be skipped before it has shown the camp', async () => {
    const w = await walk();
    const scene = await startScene(w);
    scene.update(0.1);
    scene.skip();
    for (let i = 0; i < 20 && scene.active(); i++) { scene.update(0.1); scene.afterCamera(0.1); }
    expect(scene.active()).toBe(false);
    expect(w.get('promo:ring')).toBeFalsy();
    expect(w.session.glimpseHold).toBe(false);
  });

  it('is cuts only with reduced motion: no fade, and the camera never sweeps', async () => {
    const w = await walk();
    w.session.story.host.reducedMotion = true;
    const scene = await startScene(w);
    scene.update(0.1);
    scene.afterCamera(0.1);
    expect(w.get('promo:ring')).toBeTruthy();
    // within a shot the camera does not move
    const poses = new Set();
    for (let t = 0; t < 6; t += 0.1) { scene.update(0.1); scene.afterCamera(0.1); if (t > 1 && t < 6) poses.add(w.camera.position.toArray().map((v) => v.toFixed(3)).join()); }
    expect(poses.size).toBe(1);
    for (let i = 0; i < 400 && scene.active(); i++) { scene.update(0.1); scene.afterCamera(0.1); }
    expect(scene.active()).toBe(false);
  });

  it('is put away at once when a second cat joins, and when the walk ends', async () => {
    const w = await walk();
    const scene = await startScene(w);
    for (let i = 0; i < 60; i++) { scene.update(0.1); scene.afterCamera(0.1); }
    scene.dispose();
    expect(w.get('promo:ring')).toBeFalsy();
    expect(w.session.glimpseHold).toBe(false);
    expect(w.session.cat.visible).toBe(true);
    expect(scene.active()).toBe(false);
  });

  // her prologue, as the Woods test plays it, and then the scene follows by itself
  const prologue = async (w) => {
    const actor = (n) => w.get(n).position;
    const first = actor('longdry:old1');
    w.cat.set(first.x, 0, first.z + 1.5);
    w.step();
    w.session.story.interact();
    w.session.story.interact(); w.session.story.interact();
    for (const [x, z] of [[2, 10], [0, 30], [0, 44], [-2, 52], [-4, 64], [-5, 73]]) w.go(x, z);
    w.wait(15);
    const stick = w.get('longdry:stick');
    w.go(stick.position.x, stick.position.z);
  };
  const settle = async (w, seconds) => { for (let i = 0; i < seconds * 10; i++) { w.step(); if (i % 10 === 0) await new Promise((r) => setTimeout(r, 0)); } };

  it('starts on the apprentice deed: her prologue ends, the rank is hers, and the clan is called together; her name is said old and new', async () => {
    const w = await walk({ made: true });
    const kit = herNameNow(w.h.progression.state);
    await prologue(w);
    expect(w.rank()).toEqual({ mine1: 1 });
    expect(w.get('promo:ring')).toBeFalsy(); // (not yet: the lines up now are read first)
    await settle(w, 4);
    expect(w.get('promo:ring')).toBeTruthy();
    expect(w.session.glimpseHold).toBe(true);
    const paw = herNameNow(w.h.progression.state);
    expect(paw).not.toBe(kit);
    await settle(w, TOTAL + 6);
    expect(w.get('promo:ring')).toBeFalsy();
    expect(w.session.glimpseHold).toBe(false);
    expect(w.session.cat.visible).toBe(true);
    expect(w.toasts()).toContain(`From today, ${kit} will be called ${paw}!`);
    expect(w.toasts()).toContain(`Everyone: ${paw}! ${paw}! ${paw}!`);
    expect(w.rank()).toEqual({ mine1: 1 });
    expect(w.h.progression.state.placeStories.longdry).toMatchObject({ step: 1 }); // (the chapter's own record, as before)
  });

  it('is left, with the rank kept, when the walk ends in the middle of it', async () => {
    const w = await walk({ made: true });
    await prologue(w);
    await settle(w, 8);
    expect(w.get('promo:ring')).toBeTruthy();
    w.session.story.dispose();
    expect(w.get('promo:ring')).toBeFalsy();
    expect(w.session.glimpseHold).toBe(false);
    expect(w.rank()).toEqual({ mine1: 1 });
  });

  it('is put away when a second cat joins while it plays, and the walk goes on', async () => {
    const w = await walk({ made: true });
    await prologue(w);
    await settle(w, 8);
    expect(w.get('promo:ring')).toBeTruthy();
    coop.two = true;
    w.step();
    expect(w.get('promo:ring')).toBeFalsy();
    expect(w.session.glimpseHold).toBe(false);
    expect(w.session.cat.visible).toBe(true);
    expect(w.rank()).toEqual({ mine1: 1 });
  });

  it('is not shown for a kit who joins a co-walk before it begins', async () => {
    const w = await walk({ made: true });
    coop.two = true;
    await prologue(w).catch(() => {});
    await settle(w, 5);
    expect(w.get('promo:ring')).toBeFalsy();
    expect(w.session.glimpseHold).toBeFalsy();
  });

  it.each(TERRITORIES)('%s: the camera stays above the ground and near the camp the whole time', async (area) => {
    const w = await walk({ area });
    const { createApprentice } = await import('../src/placestory/longdry/promotion.js');
    const scene = createApprentice(w.session.story.host, { territory: area, before: 'Pickles' });
    const at = STAND[area];
    let n = 0;
    for (let i = 0; i < (TOTAL + 3) * 10 && scene.active(); i++) {
      scene.update(0.1);
      scene.afterCamera(0.1);
      if (!w.get('promo:ring')) continue;
      n++;
      const p = w.camera.position;
      expect(Number.isFinite(p.x + p.y + p.z), area).toBe(true);
      expect(p.y, area).toBeGreaterThan(w.session.ground.y(p.x, p.z) + 0.2);
      expect(Math.hypot(p.x - at.x, p.z - at.z), area).toBeLessThan(12);
    }
    expect(n, area).toBeGreaterThan(200);
    expect(w.get('promo:ring')).toBeFalsy();
    expect(THREE).toBeTruthy();
  });
});
