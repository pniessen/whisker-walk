import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { fakeTrialPage } from './helpers/trialpage.js';

// The three slice-2 skills as trial skills (src/trialswitch.js lists them: in the shipped game they are added once step 0 has been out a week).
vi.mock('../src/trialswitch.js', () => ({ TRIAL_LIVE: ['sea-legs', 'fence-runner', 'long-zoomies'] }));
stubCanvasDocument();

const { createTrialRunner, placeCourses } = await import('../src/trials/index.js');
const { trialOfferDue, wantsTrialChunk, COURSE_AREAS } = await import('../src/game/trialhook.js');
const { COURSES: SEASIDE } = await import('../src/trials/courses/seaside.js');
const { COURSES: FARM } = await import('../src/trials/courses/farm.js');
const { COURSES: PARK } = await import('../src/trials/courses/park.js');
const { COURSE_AREAS_FOR } = await import('../src/trials/courses.js');
const { phrase } = await import('../src/clanphrases.js');
const { clockScale } = await import('../src/trials/clock.js');
const { hasSkill, trialReady, TRIAL_SKILL_IDS } = await import('../src/skills.js');
const { createHazards } = await import('../src/trials/hazards.js');
const { catStars } = await import('../src/catstats/held.js');
const { MILESTONES } = await import('../src/catstats/milestones.js');

// A converted save, the tabby walked, with `stat` grown until she shows `stars` of it.
const save = (stat, stars, over = {}) => {
  const grow = { speed: 0, agility: 0, stealth: 0, senses: 0, courage: 0, heart: 0 };
  const state = { version: 4, equipped: { cat: 'tabby' }, catStatsSince: '2126-12-03', skills: [], catStats: { tabby: { grow, skills: [] } }, tutorial: { first: 'done' }, ...over };
  for (let i = 0; i < 100 && catStars(state, 'tabby', stat) < stars; i++) grow[stat] += 0.25;
  return state;
};
const readyFor = (skill) => save(MILESTONES[skill].stat, MILESTONES[skill].level);
const holding = (skill) => ({ ...readyFor(skill), catStats: { tabby: { grow: readyFor(skill).catStats.tabby.grow, skills: [skill] } } });

function rig(areaId, courses, { state, offerDue, at, ground = { y: () => 0 }, perches = [], reducedMotion = false, course = courses[0] } = {}) {
  const page = fakeTrialPage();
  const scene = new THREE.Group();
  const cat = new THREE.Group();
  cat.position.set(at?.x ?? course.start.x, at?.y ?? course.start.y, at?.z ?? course.start.z);
  const traversal = { busy: false, crossing: null, hop: null, progress: 0, speed: 0, jump: vi.fn(() => false) };
  const player = { perchY: 0, halt: vi.fn(), startClimb: vi.fn(), setSwim: vi.fn() };
  const session = { perched: null, climbT: 0 };
  const onPass = vi.fn();
  const runner = createTrialRunner({
    scene, hud: null, cat, player, session, traversal, areaId, state, ground, reducedMotion, perches, extraCourses: courses,
    input: { doc: page.doc, win: undefined, nav: page.nav }, onPass, offerDue, now: () => 0, quiet: () => true,
  });
  const run = (n = 1, dt = 0.1) => { for (let i = 0; i < n; i++) runner.update(dt); };
  return { page, scene, cat, traversal, player, session, onPass, runner, run, course };
}
const yes = (r) => r.page.button(phrase('trial.yes')).on.click();
const passAll = (r) => { for (const h of r.course.hoops) { r.cat.position.set(h.x, h.y - 1.1, h.z); r.run(); } };

describe('the switch and the offer', () => {
  it('makes the three skills trial skills, their trials ready at their stars, and each offered in its own place only', () => {
    expect(TRIAL_SKILL_IDS).toEqual(expect.arrayContaining(['sea-legs', 'fence-runner', 'long-zoomies']));
    for (const id of ['sea-legs', 'fence-runner', 'long-zoomies']) {
      expect(trialReady(readyFor(id), id)).toBe(true);
      expect(hasSkill(readyFor(id), id)).toBe(false);
      expect(hasSkill(holding(id), id)).toBe(true);
    }
    expect(trialOfferDue(readyFor('sea-legs'), 'seaside', { solo: true })).toBe('sea-legs');
    expect(trialOfferDue(readyFor('sea-legs'), 'farm', { solo: true })).toBeNull();
    expect(trialOfferDue(readyFor('fence-runner'), 'farm', { solo: true })).toBe('fence-runner');
    expect(trialOfferDue(readyFor('long-zoomies'), 'park', { solo: true })).toBe('long-zoomies');
    expect(trialOfferDue(readyFor('long-zoomies'), 'park', { solo: false })).toBeNull();
  });
  it('the start-up table of places is the courses\' own', async () => {
    const extra = [...SEASIDE, ...FARM, ...PARK];
    for (const id of ['sea-legs', 'fence-runner', 'long-zoomies']) expect([...COURSE_AREAS[id]]).toEqual(COURSE_AREAS_FOR(id, extra));
  });
  it('the place files hand the courses over', async () => {
    expect((await placeCourses('seaside')).map((c) => c.id)).toEqual(['sea-legs-seaside']);
    expect((await placeCourses('farm')).map((c) => c.id)).toEqual(['fence-runner-farm']);
  });
  it('the chunk comes to the place at every walk (for the want) once the skill is a trial, even before the bar is full', () => {
    for (const [id, area] of [['sea-legs', 'seaside'], ['fence-runner', 'farm'], ['long-zoomies', 'park']]) {
      expect(wantsTrialChunk(save(MILESTONES[id].stat, 0), area, { solo: true })).toBe(true);
      expect(wantsTrialChunk(save(MILESTONES[id].stat, 0), area, { solo: false })).toBe(false);
    }
    expect(wantsTrialChunk(save('courage', 0), 'docks', { solo: true })).toBe(false);
  });
  it('the clock reads each skill\'s own stat: Courage, Agility and Speed', () => {
    expect(clockScale(save('courage', 3), 'sea-legs')).toBe(1);
    expect(clockScale(save('courage', 4), 'sea-legs')).toBeCloseTo(1.1);
    expect(clockScale(save('agility', 5), 'fence-runner')).toBe(1); // the star it opens at is the top star: no longer clock to earn
    expect(clockScale(save('speed', 5), 'long-zoomies')).toBeCloseTo(1.2);
  });
});

describe('the Sea Legs rock hop (the washed rule, the swim finale)', () => {
  const [course] = SEASIDE;
  it('is offered with the badge and name; Yes puts the hoops and the three props out', () => {
    const r = rig('seaside', SEASIDE, { state: readyFor('sea-legs'), offerDue: 'sea-legs' });
    const before = r.scene.children.length;
    r.run();
    expect(r.page.texts()).toContain('🌊 Level up Sea Legs now?');
    yes(r);
    expect(r.runner.busy).toBe(true);
    expect(r.scene.children.length).toBeGreaterThan(before + 3);
  });
  it('the ground is not a fail on this course: standing on the sand below the hoops is fine', () => {
    const r = rig('seaside', SEASIDE, { state: readyFor('sea-legs'), offerDue: 'sea-legs' });
    r.run(); yes(r);
    r.cat.position.set(25.8, 0, 22); r.run(); // hoop 1
    r.cat.position.set(24, 0, 20); r.run(5);
    expect(r.page.texts()).not.toContain(phrase('trial.fail'));
  });
  it('a wave breaking over her washes her back to the start, then the card says so', () => {
    const r = rig('seaside', SEASIDE, { state: readyFor('sea-legs'), offerDue: 'sea-legs' });
    r.run(); yes(r);
    const wave = course.hazards.find((h) => h.id === 'wave-north');
    r.cat.position.set(wave.at.x, 0, wave.at.z);
    for (let i = 0; i < 100 && !r.page.texts().includes(phrase('trial.fail')); i++) r.run();
    expect(r.page.texts()).toContain(phrase('trial.fail'));
    expect(r.page.texts()).toContain('A wave washed you back to the sand.');
    expect([r.cat.position.x, r.cat.position.z]).toEqual([course.start.x, course.start.z]); // on the sand again
    expect(r.cat.position.y).toBe(0);
    expect(r.onPass).not.toHaveBeenCalled();
  });
  it('the clock still fails it', () => {
    const r = rig('seaside', SEASIDE, { state: readyFor('sea-legs'), offerDue: 'sea-legs' });
    r.run(); yes(r);
    r.cat.position.set(course.start.x, 0, course.start.z);
    r.run(Math.ceil(course.seconds / 0.1) + 5);
    expect(r.page.texts()).toContain(phrase('trial.fail.time'));
  });
  it('a pass grants Sea Legs once, lets the walk\'s player swim, and swims her out to the seal\'s rock', () => {
    const r = rig('seaside', SEASIDE, { state: readyFor('sea-legs'), offerDue: 'sea-legs' });
    r.run(); yes(r);
    // keep her off the waves' active windows
    r.cat.position.set(24, 0, 26);
    passAll(r);
    expect(r.onPass).toHaveBeenCalledTimes(1);
    expect(r.onPass).toHaveBeenCalledWith('sea-legs');
    expect(r.player.setSwim).toHaveBeenCalledWith(true);
    expect(r.runner.busy).toBe(true);
    const goal = course.finale.swim;
    const x0 = r.cat.position.x;
    r.run(10, 0.1);
    expect(r.cat.position.x).toBeGreaterThan(x0);
    r.run(100, 0.1);
    expect([r.cat.position.x, r.cat.position.z]).toEqual([goal.x, goal.z]);
    expect(r.runner.busy).toBe(false);
  });
  it('a pass that fails first gives nothing, and a replay by a holder grants nothing twice', () => {
    const r = rig('seaside', SEASIDE, { state: holding('sea-legs'), offerDue: null, at: { x: 10, y: 0, z: 26 } });
    r.run(2);
    r.cat.position.set(24, 0, 26); // walks back to the marker
    r.run();
    expect(r.page.texts()).toContain('🌊 Try the Sea Legs trial again?');
    yes(r); passAll(r);
    expect(r.onPass).not.toHaveBeenCalled();
  });
});

describe('the Fence Runner paddock fence', () => {
  const perches = [{ x: -35.9, z: -17.5, y: 1.2 }];
  it('is offered with its badge, comes down to the ground as a fail after the first post, and passes into the dash to the far post', () => {
    const r = rig('farm', FARM, { state: readyFor('fence-runner'), offerDue: 'fence-runner', perches });
    r.run();
    expect(r.page.texts()).toContain('🚧 Level up Fence Runner now?');
    yes(r);
    r.cat.position.set(-25.2, 1.2, -17.5); r.run(); // post 1
    r.cat.position.set(-25.2, 0, -17.5); r.run();
    expect(r.page.texts()).toContain(phrase('trial.fail.ground'));
    r.page.button(phrase('trial.again')).on.click();
    passAll(r);
    expect(r.onPass).toHaveBeenCalledWith('fence-runner');
    expect(r.cat.position.x).toBeCloseTo(-35.9, 6);
    expect(r.cat.position.y).toBeCloseTo(1.2, 6);
    expect(r.session.perched).toBe(perches[0]);
  });
  it('the goat butts only inside its active window, near its post', () => {
    const [c] = FARM;
    const h = createHazards(c, { scene: new THREE.Group(), reducedMotion: false });
    const spot = { x: -27.1, y: 1.2, z: -17.5 };
    const seen = new Set();
    let hit = null;
    for (let t = 0; t < 16; t += 0.1) {
      h.update(t); seen.add(h.phases().goat);
      if (h.phases().goat === 'active') hit = h.hits(spot, null, null, 0) ?? hit; else expect(h.hits(spot, null, null, 0)).not.toBe('goat');
      expect(h.hits({ x: -5, y: 1.2, z: -17.5 }, null, null, 0)).toBeNull();
    }
    expect([...seen].sort()).toEqual(['active', 'idle', 'tell']);
    expect(hit).toBe('goat');
    h.dispose();
  });
});

describe('the Long Zoomies squirrel race (clock only)', () => {
  const course = PARK.find((c) => c.skill === 'long-zoomies');
  const rigZ = (opts = {}) => rig('park', PARK, { course, ...opts });
  it('is offered with its badge; Sure Claws\' marker is not shown to a cat that has not reached it', () => {
    const r = rigZ({ state: readyFor('long-zoomies'), offerDue: 'long-zoomies' });
    expect(r.scene.children.some((o) => o.children.length > 0)).toBe(true);
    r.run();
    expect(r.page.texts()).toContain('💨 Level up Long Zoomies now?');
  });
  it('only the clock fails it: on the grass below, in the jogger\'s way, at any time, nothing else does', () => {
    const r = rigZ({ state: readyFor('long-zoomies'), offerDue: 'long-zoomies' });
    r.run(); yes(r);
    for (let i = 0; i < 70; i++) { r.cat.position.set(course.start.x + 3, 0, 31); r.run(1, 0.1); } // 7 s of standing in the jogger's lane, on the ground
    expect(r.page.texts()).not.toContain(phrase('trial.fail'));
    r.run(15, 0.1);
    expect(r.page.texts()).toContain(phrase('trial.fail'));
    expect(r.page.texts()).toContain(phrase('trial.fail.time'));
  });
  it('a pass beats the squirrel: grants Long Zoomies once and bursts her on past the last hoop', () => {
    const r = rigZ({ state: readyFor('long-zoomies'), offerDue: 'long-zoomies' });
    r.run(); yes(r); passAll(r);
    expect(r.onPass).toHaveBeenCalledTimes(1);
    expect(r.onPass).toHaveBeenCalledWith('long-zoomies');
    expect(r.player.setSwim).not.toHaveBeenCalled();
    expect(r.runner.busy).toBe(true);
    r.run(40, 0.1);
    expect([r.cat.position.x, r.cat.position.z]).toEqual([course.finale.run.x, course.finale.run.z]);
    expect(r.runner.busy).toBe(false);
  });
  it('the squirrel runs the walk in the clock\'s time and waits at the end', () => {
    const h = createHazards(course, { scene: new THREE.Group(), reducedMotion: false });
    const sq = course.hazards.find((x) => x.kind === 'racer');
    // the prop is the scene's only child with a position that moves
    const scene = new THREE.Group();
    const hz = createHazards(course, { scene, reducedMotion: false });
    const prop = scene.children[0];
    hz.update(0);
    expect(prop.position.z).toBeCloseTo(sq.at.z, 6);
    hz.update(course.seconds / 2);
    expect(prop.position.z).toBeCloseTo((sq.at.z + sq.to.z) / 2, 6);
    hz.update(course.seconds * 3);
    expect(prop.position.z).toBeCloseTo(sq.to.z, 6);
    for (let t = 0; t < 20; t += 0.1) { hz.update(t); expect(hz.hits({ x: 0, y: 0, z: 31 }, null, null, 3)).toBeNull(); } // neither racer nor jogger hits
    h.dispose(); hz.dispose();
  });
});

describe('the want moments', () => {
  const cases = [
    ['seaside', SEASIDE, 'sea-legs'],
    ['farm', FARM, 'fence-runner'],
    ['park', PARK, 'long-zoomies'],
  ];
  for (const [area, courses, skill] of cases) {
    const course = courses.find((c) => c.skill === skill);
    const w = course.want;
    const far = { x: course.start.x + 40, y: 0, z: course.start.z + 40 };
    it(`${skill}: a badge floats at the spot from the first frame, with no card, before the bar is full`, () => {
      const r = rig(area, courses, { state: save(MILESTONES[skill].stat, 0), offerDue: null, at: far, course });
      expect(r.runner).toBeTruthy();
      expect(r.scene.children.length).toBe(1); // the badge only: no marker, no hoops
      r.run(5);
      expect(r.page.card()).toBeUndefined();
      expect(r.runner.busy).toBe(false);
    });
    it(`${skill}: near the spot something happens on its own, once, and then she is as she was`, () => {
      const r = rig(area, courses, { state: save(MILESTONES[skill].stat, 0), offerDue: null, at: { x: w.at.x, y: w.at.y, z: w.at.z }, course });
      const scaleY = r.cat.scale.y;
      let moved = false;
      for (let i = 0; i < 40; i++) { r.run(1, 0.1); if (r.cat.scale.y !== scaleY || r.scene.children.length > 1) moved = true; }
      expect(moved).toBe(true);
      r.run(30, 0.1);
      expect(r.cat.scale.y).toBe(scaleY);
      expect(r.cat.rotation.z).toBe(0);
      expect(r.scene.children.length).toBe(1); // the squirrel has gone again
      r.runner.dispose();
      expect(r.scene.children.length).toBe(0);
    });
    it(`${skill}: gone once the skill is held`, () => {
      const r = rig(area, courses, { state: holding(skill), offerDue: null, at: { x: w.at.x, y: w.at.y, z: w.at.z }, course });
      const scaleY = r.cat.scale.y;
      for (let i = 0; i < 20; i++) { r.run(1, 0.1); expect(r.cat.scale.y).toBe(scaleY); }
      expect(r.scene.children.every((o) => o.visible === false || o.isGroup)).toBe(true); // the replay marker (a group), no visible badge
    });
  }
  it('with reduced motion the "can\'t" is shorter in size, not gone', () => {
    const course = SEASIDE[0];
    const w = course.want;
    const r = rig('seaside', SEASIDE, { state: save('courage', 0), offerDue: null, at: { x: w.at.x, y: 0, z: w.at.z }, reducedMotion: true, course });
    let low = 1;
    for (let i = 0; i < 12; i++) { r.run(1, 0.1); low = Math.min(low, r.cat.scale.y); }
    expect(low).toBeLessThan(1);
  });
});
