import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { fakeTrialPage } from './helpers/trialpage.js';

// The three slice-1 skills as trial skills (src/trialswitch.js lists them: in the shipped game they are added a week after step 0).
vi.mock('../src/trialswitch.js', () => ({ TRIAL_LIVE: ['spring-paws', 'tightrope-tail', 'sure-claws'] }));
stubCanvasDocument();

const { createTrialRunner, placeCourses } = await import('../src/trials/index.js');
const { trialOfferDue, wantsTrialChunk } = await import('../src/game/trialhook.js');
const { COURSES: NEIGHBORHOOD } = await import('../src/trials/courses/neighborhood.js');
const { COURSES: ROOFS } = await import('../src/trials/courses/roofs.js');
const { COURSES: PARK } = await import('../src/trials/courses/park.js');
const { coursesFor } = await import('../src/trials/courses.js');
const { phrase } = await import('../src/clanphrases.js');
const { clockScale } = await import('../src/trials/clock.js');
const { hasSkill, trialReady, TRIAL_SKILL_IDS } = await import('../src/skills.js');
const { createHazards } = await import('../src/trials/hazards.js');
const { roofsArea } = await import('../src/world/roofsplan.js');
const { costTo } = await import('../src/catstats/stats.js');

// A converted save, the tabby walked (Agility 2, Senses 3.5 to start), and her Agility grown as far as the test needs.
const save = (agilityStars = 2, over = {}) => ({
  version: 4, equipped: { cat: 'tabby' }, catStatsSince: '2126-12-03', skills: [],
  catStats: { tabby: { grow: { speed: 0, agility: Math.max(0, costTo(agilityStars) - costTo(2)), stealth: 0, senses: 0, courage: 0, heart: 0 }, skills: [] } },
  tutorial: { first: 'done' }, ...over,
});

describe('the switch', () => {
  it('makes the three skills trial skills beside Long Leap, and their trials ready at their stars', () => {
    expect(TRIAL_SKILL_IDS).toEqual(['spring-paws', 'tightrope-tail', 'long-leap', 'sure-claws']);
    const s = save(2);
    expect(trialReady(s, 'spring-paws')).toBe(true);
    expect(hasSkill(s, 'spring-paws')).toBe(false); // the star only makes the trial ready
    expect(trialReady(s, 'tightrope-tail')).toBe(false);
    expect(trialReady(save(4), 'sure-claws')).toBe(true);
  });
  it('a skill written on her record is held, and not ready again', () => {
    const s = save(2, { catStats: { tabby: { grow: save(2).catStats.tabby.grow, skills: ['spring-paws'] } } });
    expect(hasSkill(s, 'spring-paws')).toBe(true);
    expect(trialReady(s, 'spring-paws')).toBe(false);
  });
});

describe('the offer is due', () => {
  it('Spring Paws waits for the walk after the guided first walk (decision D3): the runner shows no marker or offer until then', () => {
    for (const first of [null, 'part']) {
      const r = rig('neighborhood', NEIGHBORHOOD, { state: save(2, { tutorial: { first } }), offerDue: 'spring-paws' });
      r.run(3);
      expect([String(first), r.scene.children.length, r.page.card()]).toEqual([String(first), 0, undefined]);
    }
    for (const first of ['done', 'skipped', 'old']) {
      const r = rig('neighborhood', NEIGHBORHOOD, { state: save(2, { tutorial: { first } }), offerDue: 'spring-paws' });
      r.run();
      expect([first, r.page.texts()]).toEqual([first, expect.arrayContaining(['🦘 Level up Spring Paws now?'])]);
    }
  });
  it('each skill is offered in its own place only, and only solo', () => {
    expect(trialOfferDue(save(3), 'roofs', { solo: true })).toBe('tightrope-tail'); // before Long Leap: catalogue order, both at Agility 3
    expect(trialOfferDue(save(4), 'park', { solo: true })).toBe('sure-claws');
    expect(trialOfferDue(save(4), 'park', { solo: false })).toBeNull();
    expect(trialOfferDue(save(2), 'park', { solo: true })).toBeNull();
    expect(trialOfferDue(save(4), 'seaside', { solo: true })).toBeNull();
  });
  it('a held skill wants the chunk in its place for the replay marker', () => {
    const s = save(2, { catStats: { tabby: { grow: save(2).catStats.tabby.grow, skills: ['spring-paws'] } } });
    expect(wantsTrialChunk(s, 'neighborhood', { solo: true })).toBe(true);
    expect(wantsTrialChunk(s, 'park', { solo: true })).toBe(false);
  });
  it('the place file hands its courses over, and none for a place with no course', async () => {
    expect((await placeCourses('neighborhood')).map((c) => c.id)).toEqual(['spring-paws-neighborhood']);
    expect((await placeCourses('roofs')).map((c) => c.id)).toEqual(['tightrope-roofs']);
    expect((await placeCourses('park')).map((c) => c.id)).toEqual(['sure-claws-park', 'long-zoomies-park']);
    expect(await placeCourses('docks')).toEqual([]);
    expect(await placeCourses('__proto__')).toEqual([]);
  });
});

describe('the clock reads the skill\'s own stat', () => {
  it('Agility for all three, the first star free', () => {
    expect(clockScale(save(2), 'spring-paws')).toBe(1);
    expect(clockScale(save(3), 'spring-paws')).toBeCloseTo(1.1);
    expect(clockScale(save(4), 'sure-claws')).toBe(1);
    expect(clockScale(save(5), 'tightrope-tail')).toBeCloseTo(1.2);
  });
});

// A runner over one place's own course, headless, as test/trials.runner.test.js does for Long Leap.
function rig(areaId, courses, { state, offerDue, at, ground = { y: () => 0 }, perches = [], crossingOf, reducedMotion = false } = {}) {
  const page = fakeTrialPage();
  const scene = new THREE.Group();
  const course = courses[0];
  const cat = new THREE.Group();
  cat.position.set(at?.x ?? course.start.x, at?.y ?? course.start.y, at?.z ?? course.start.z);
  const traversal = { busy: false, crossing: null, hop: null, progress: 0, speed: 0, jump: vi.fn(() => { traversal.busy = true; return true; }) };
  const player = { perchY: 0, halt: vi.fn(), startClimb: vi.fn() };
  const session = { perched: null, climbT: 0 };
  const onPass = vi.fn();
  const runner = createTrialRunner({
    scene, hud: null, cat, player, session, traversal, areaId, state, ground, reducedMotion, perches, crossingOf, extraCourses: courses,
    input: { doc: page.doc, win: undefined, nav: page.nav }, onPass, offerDue, now: () => 0, quiet: () => true,
  });
  const run = (n = 1, dt = 0.1) => { for (let i = 0; i < n; i++) runner.update(dt); };
  return { page, scene, cat, traversal, player, session, onPass, runner, run, course };
}
const yes = (r) => r.page.button(phrase('trial.yes')).on.click();
const passAll = (r) => { for (const h of r.course.hoops) { r.cat.position.set(h.x, h.y - 1.1, h.z); r.run(); } };

describe('the Spring Paws garden hop', () => {
  const perches = [{ x: 26, z: 2.8, y: 4.7 }];
  it('is offered with the skill\'s badge and name, and Yes puts hoops and the sprinkler out', () => {
    const r = rig('neighborhood', NEIGHBORHOOD, { state: save(2), offerDue: 'spring-paws', perches });
    r.run();
    expect(r.page.texts()).toContain('🦘 Level up Spring Paws now?');
    expect(phrase('trial.offer', '🦘', 'Spring Paws')).toBe('🦘 Level up Spring Paws now?');
    const before = r.scene.children.length;
    yes(r);
    expect(r.runner.busy).toBe(true);
    expect(r.scene.children.length).toBeGreaterThan(before + 2); // the hoops and the two props
    expect(r.page.texts()).toContain(phrase('trial.hoop', 1, 4));
  });
  it('the first leg is the lawn: walking on the ground does not fail it, but coming down after the first bin does', () => {
    const r = rig('neighborhood', NEIGHBORHOOD, { state: save(2), offerDue: 'spring-paws', perches });
    r.run(); yes(r);
    r.cat.position.set(20.5, 0, 2); r.run(3);
    expect(r.page.texts()).not.toContain(phrase('trial.fail'));
    r.cat.position.set(21, 0.9, 2); r.run(); // on the first bin: hoop 1
    r.cat.position.set(21, 0.05, 2); r.run(); // down on the lawn again
    expect(r.page.texts()).toContain(phrase('trial.fail'));
    expect(r.page.texts()).toContain(phrase('trial.fail.ground'));
  });
  it('a pass grants Spring Paws once, climbs her to the nest post and clears the perch state first', () => {
    const r = rig('neighborhood', NEIGHBORHOOD, { state: save(2), offerDue: 'spring-paws', perches });
    r.session.perched = { stale: true };
    r.run(); yes(r);
    expect(r.session.perched).toBeNull(); // sent back to the lawn: no perch
    passAll(r);
    expect(r.onPass).toHaveBeenCalledTimes(1);
    expect(r.onPass).toHaveBeenCalledWith('spring-paws');
    expect(r.cat.position.y).toBeCloseTo(4.7, 6);
    expect(r.cat.position.x).toBeCloseTo(26, 6);
    expect(r.player.perchY).toBe(4.7);
    expect(r.session.perched).toBe(perches[0]);
    expect(r.player.startClimb).toHaveBeenCalledTimes(1);
    expect(r.session.climbT).toBeGreaterThan(0);
    expect(r.runner.busy).toBe(true);
    r.run(20, 0.1); // the climb is shown for a moment, then she is free
    expect(r.runner.busy).toBe(false);
  });
  it('with reduced motion she is put on the post with no drawn jump', () => {
    const r = rig('neighborhood', NEIGHBORHOOD, { state: save(2), offerDue: 'spring-paws', perches, reducedMotion: true });
    r.run(); yes(r); passAll(r);
    expect(r.cat.position.y).toBeCloseTo(4.7, 6);
    expect(r.player.startClimb).not.toHaveBeenCalled();
  });
  it('the sprinkler\'s jet hits her only while it sweeps, and its tell comes first', () => {
    const [course] = NEIGHBORHOOD;
    const h = createHazards(course, { scene: new THREE.Group(), reducedMotion: false });
    const spot = { x: 21.8, y: 0.9, z: 3.6 };
    const seen = new Set();
    let hit = null;
    for (let t = 0; t < 12; t += 0.1) { h.update(t); seen.add(h.phases().sprinkler); if (h.phases().sprinkler === 'active') hit = h.hits(spot, null, null, 0) ?? hit; else expect(h.hits(spot, null, null, 0)).not.toBe('sprinkler'); }
    expect([...seen].sort()).toEqual(['active', 'idle', 'tell']);
    expect(hit).toBe('sprinkler');
    h.dispose();
  });
});

describe('the Sure Claws seat-wall climb', () => {
  const perches = [{ x: 9.65, z: 27.9, y: 2.9 }, { x: 4.5, z: 27.3, y: 2.1 }];
  it('a pass reaches across to the far seat, not the oak branch beside it (they differ in height and place)', () => {
    const r = rig('park', PARK, { state: save(4), offerDue: 'sure-claws', perches });
    r.run();
    expect(r.page.texts()).toContain('🧗 Level up Sure Claws now?');
    yes(r); passAll(r);
    expect(r.onPass).toHaveBeenCalledWith('sure-claws');
    expect(r.cat.position.x).toBeCloseTo(9.65, 6);
    expect(r.cat.position.y).toBeCloseTo(2.9, 6);
  });
  it('the squirrels burst only when she is near them in the active window', () => {
    const [course] = PARK;
    const h = createHazards(course, { scene: new THREE.Group(), reducedMotion: true });
    let hits = 0;
    for (let t = 0; t < 16; t += 0.1) { h.update(t); if (h.hits({ x: 6.4, y: 1.72, z: 26.4 }, null, null, 0)) hits++; if (h.hits({ x: 30, y: 1.72, z: 26.4 }, null, null, 0)) throw new Error('far away'); }
    expect(hits).toBeGreaterThan(0);
    h.dispose();
  });
});

describe('the Tightrope Tail washing-line run, beside Long Leap on the Rooftops', () => {
  const area = roofsArea();
  const ridge = area.traversal.crossings.find((c) => c.id === 'ridge-5');
  it('shows both markers when both trials are ready, and offers Tightrope Tail (the due one) first', () => {
    const all = coursesFor('roofs', ROOFS);
    expect(all.map((c) => c.skill)).toEqual(['long-leap', 'tightrope-tail']);
    const r = rig('roofs', ROOFS, { state: save(3), offerDue: 'tightrope-tail', crossingOf: (id) => area.traversal.crossings.find((c) => c.id === id) });
    expect(r.scene.children.length).toBe(3); // two markers, and the Long Leap lock's badge on the tank (the Rooftops' job, src/trials/wants.js)
    r.run();
    expect(r.page.texts()).toContain('🎪 Level up Tightrope Tail now?');
  });
  it('when only Long Leap is held, the Tightrope Tail course has no marker', () => {
    const s = save(3, { catStats: { tabby: { grow: save(3).catStats.tabby.grow, skills: ['long-leap'] } }, tutorial: { first: 'done' } });
    // Agility 3 reaches Tightrope Tail too: ready. With Agility 2 it is not ready and she holds nothing here
    const low = rig('roofs', ROOFS, { state: save(2, { catStats: { tabby: { grow: save(2).catStats.tabby.grow, skills: ['long-leap'] } } }), offerDue: null });
    expect(low.scene.children.length).toBe(1); // Long Leap's replay marker only
    low.runner.dispose();
    const ready = rig('roofs', ROOFS, { state: s, offerDue: 'tightrope-tail' });
    expect(ready.scene.children.length).toBe(2);
  });
  it('a pass grants Tightrope Tail and puts her on ridge-5, then walks it by the traversal\'s own jump', () => {
    const r = rig('roofs', ROOFS, { state: save(3), offerDue: 'tightrope-tail', crossingOf: (id) => area.traversal.crossings.find((c) => c.id === id) });
    r.run(); yes(r); passAll(r);
    expect(r.onPass).toHaveBeenCalledWith('tightrope-tail');
    expect(r.traversal.jump).toHaveBeenCalledTimes(1);
    const [a] = ridge.ends;
    expect([r.cat.position.x, r.cat.position.y, r.cat.position.z]).toEqual([a.x, a.y, a.z]);
    r.traversal.busy = false; r.run(3);
    expect(r.runner.busy).toBe(false);
  });
  it('the gusts blow on line-2 only while she is on it, moving, in the active window', () => {
    const [course] = ROOFS;
    const h = createHazards(course, { scene: new THREE.Group(), reducedMotion: false });
    let hit = null;
    for (let t = 0; t < 14; t += 0.1) { h.update(t); if (h.phases().gust === 'active') { hit = h.hits({ x: 9, y: 4.8, z: 14 }, null, 'line-2', 1.2) ?? hit; expect(h.hits({ x: 9, y: 4.8, z: 14 }, null, 'plank-2', 1.2)).not.toBe('gust'); expect(h.hits({ x: 9, y: 4.8, z: 14 }, null, 'line-2', 0)).not.toBe('gust'); } }
    expect(hit).toBe('gust');
    h.dispose();
  });
});

describe('leaving mid-trial', () => {
  it('disposes every marker, hoop and prop', () => {
    const r = rig('roofs', ROOFS, { state: save(3), offerDue: 'tightrope-tail' });
    r.run(); yes(r); r.run(3);
    r.runner.dispose();
    expect(r.scene.children.length).toBe(0);
  });
});
