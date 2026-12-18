import './helpers/jobtools.js';
// Every step kind, live (place jobs Task 19): src/jobs/kindslive.js through live.js, with recording stand-ins for sound, sparkle and actors.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { makeDom, makeRig } from './helpers/joblive.js';

const rec = { plays: [], shown: new Map(), hidden: [], pulses: [], reduced: null, actors: [] };
vi.mock('../src/jobs/cuesound.js', () => ({
  createCueSounds: () => ({
    play(voice, at, opts = {}) { const h = { voice, at, opts, stop() {}, setLoud() {} }; rec.plays.push(h); return h; },
    update() {}, dispose() {},
  }),
}));
vi.mock('../src/jobs/sparkle.js', () => ({
  JOB_SPARKLE_COLOR: 0xffd166,
  createSparkle: (_scene, { reduced } = {}) => {
    rec.reduced = reduced;
    return {
      show(id, at) { rec.shown.set(id, at); }, hide(id) { rec.shown.delete(id); rec.hidden.push(id); },
      pulse(id, k) { rec.pulses.push([id, k]); }, update() {}, dispose() { rec.shown.clear(); },
    };
  },
}));
// Actors are recording fakes: they show which method a recipe act reached. `critter` ones carry a type like the real ones.
const fakeActor = (extra = {}) => {
  const a = {
    group: Object.assign(new THREE.Group(), {}), voice: 'call',
    lookAt: vi.fn(), faceTo: vi.fn(), walkTo: vi.fn(), sit: vi.fn(), call: vi.fn(), act: vi.fn(), update: vi.fn(), dispose: vi.fn(), ...extra,
  };
  rec.actors.push(a);
  return a;
};
vi.mock('../src/jobs/actors.js', () => ({
  createCatActor: (_c, o) => { const a = fakeActor(); if (o?.at) a.group.position.set(o.at.x, 0, o.at.z); return a; },
  createPersonActor: (_c, o) => { const a = fakeActor(); if (o?.at) a.group.position.set(o.at.x, 0, o.at.z); return a; },
  createCritterActor: (_c, o) => { const a = fakeActor({ type: o?.type ?? 'mouse' }); if (o?.at) a.group.position.set(o.at.x, 0, o.at.z); return a; },
}));

const { startJob, registerEnding } = await import('../src/jobs/live.js');
const { TEST_RECIPES } = await import('../src/jobs/testrecipes.js');
const { validateJob } = await import('../src/jobs/recipe.js');
const { REPEAT, SEARCH } = await import('../src/jobs/kindslive.js');

let dom, scene;
beforeEach(() => {
  dom = makeDom(); scene = new THREE.Scene();
  Object.assign(rec, { plays: [], hidden: [], pulses: [], reduced: null, actors: [] }); rec.shown.clear();
  registerEnding('test-ending', () => ({ update: () => false, dispose() {} }));
});
afterEach(() => dom.restore());

const rig = (recipe, extra = {}) => makeRig(startJob, { dom, recipe, scene, ...extra });
const withStep = (kind, patch) => { // the kind's recipe with its middle step changed
  const rcp = JSON.parse(JSON.stringify(TEST_RECIPES[kind]));
  rcp.steps[1] = { ...rcp.steps[1], ...patch };
  return rcp;
};
const toMiddle = (r) => { r.frame(); r.at(6, 0, 0); r.frame(); expect(r.job.run.index).toBe(1); };
const finish = (r) => { r.at(30, 0, 0); r.frame(); expect(r.job.done).toBe(true); };

describe('the test recipes', () => {
  it('there is one for every kind and each passes validateJob', () => {
    expect(Object.keys(TEST_RECIPES).sort()).toEqual(['carry', 'follow', 'hunt', 'lead', 'listen', 'reach', 'repeat', 'search', 'sneak', 'wade']);
    for (const [kind, rcp] of Object.entries(TEST_RECIPES)) {
      expect(validateJob(rcp), kind).toEqual([]);
      expect(rcp.steps[1].kind).toBe(kind);
      expect(rcp.place).toBe('test');
    }
  });
});

describe('each kind completes with scripted facts', () => {
  it('listen, reach, wade, sneak', () => {
    let r = rig(TEST_RECIPES.listen); toMiddle(r); r.at(14, 0, 0); r.frame(); finish(r);
    r = rig(TEST_RECIPES.reach); toMiddle(r); r.at(14, 0, 0); r.frame(); expect(r.job.run.index).toBe(1); r.at(14, 2, 0); r.frame(); finish(r);
    r = rig(TEST_RECIPES.wade); toMiddle(r); r.at(14, 0, 0); r.frame(); expect(r.job.run.index).toBe(1); r.player.water = 'wading'; r.frame(); finish(r);
    r = rig(TEST_RECIPES.sneak); toMiddle(r); r.at(14, 0, 0); r.frames(3); finish(r);
  });

  it('carry: the item is put in the world on entry, and delivery completes the step', () => {
    const r = rig(TEST_RECIPES.carry);
    r.frame();
    expect(r.items.addHidden).not.toHaveBeenCalled(); // not yet: the step has not begun
    r.at(6, 0, 0); r.frame();
    expect(r.items.addHidden).toHaveBeenCalledWith(expect.objectContaining({ id: 'test-ball', kind: 'fish', x: 14, z: 0, label: 'fish' })); // the item id equals step.item
    expect(r.items.addHidden.mock.calls[0][0].mesh.isObject3D).toBe(true); // drawn by the jobs chunk
    expect(r.placed).toEqual([{ id: 'test-ball', x: 14, z: 0 }]);
    r.at(14, 0, 0); r.frames(2);
    expect(r.job.run.index).toBe(1); // not carrying: not done
    r.session.carry.mouth.held = { id: 'test-ball', job: true }; r.frame();
    expect(r.job.run.index).toBe(2);
    expect(r.items.showAt).toHaveBeenCalledWith('test-ball', 14, 0); // delivered: it stays where it was put
    finish(r);
  });

  it('carry on resume: the item is put back in the world (nothing in the mouth)', () => {
    const r = rig(TEST_RECIPES.carry, { saved: { id: 'test-carry', index: 1, state: { carrying: true } } });
    r.frame();
    expect(r.items.addHidden).toHaveBeenCalledTimes(1);
    expect(r.placed[0]).toMatchObject({ id: 'test-ball' });
    expect(r.session.carry.mouth.held).toBeNull();
  });

  it('leaving a carry step undone takes the item out of the world', () => {
    const r = rig(TEST_RECIPES.carry);
    toMiddle(r);
    r.job.dispose();
    expect(r.items.take).toHaveBeenCalledWith('test-ball');
  });

  it('search: each item must be found, standing still by it', () => {
    const r = rig(TEST_RECIPES.search); toMiddle(r);
    for (const p of TEST_RECIPES.search.steps[1].items) {
      expect(r.job.run.index).toBe(1);
      r.at(p.x, 0, p.z);
      r.frames(Math.ceil(SEARCH.STILL / 0.1) + 2);
    }
    expect(r.job.run.index).toBe(2);
    finish(r);
  });

  it('search: pressing E by an item finds it at once; walking past does not', () => {
    const r = rig(withStep('search', { items: [{ x: 14, z: 4 }] })); toMiddle(r);
    r.player.speed = 3; r.at(14, 0, 4.5); r.frames(10);
    expect(r.job.run.index).toBe(1);
    r.job.ask(); r.frame();
    expect(r.job.run.index).toBe(2);
  });

  it('search: an item shows itself (a rustle and a glint) only inside 5 m', () => {
    const r = rig(withStep('search', { items: [{ x: 14, z: 4 }] })); toMiddle(r);
    r.at(14, 0, 10); r.frames(3);
    expect(rec.shown.has('item0')).toBe(false);
    expect(rec.plays.some((p) => p.voice === 'rattle')).toBe(false);
    r.at(14, 0, 8.9); r.frame(); // 4.9 m
    expect(rec.shown.has('item0')).toBe(true);
    expect(rec.plays.filter((p) => p.voice === 'rattle')).toHaveLength(1);
    r.frames(5);
    expect(rec.plays.filter((p) => p.voice === 'rattle')).toHaveLength(1); // once
    r.at(14, 0, 4); r.frames(10); // found: the glint goes
    expect(rec.shown.has('item0')).toBe(false);
  });

  it('search resumes with the items already found staying found and quiet', () => {
    const r = rig(TEST_RECIPES.search, { saved: { id: 'test-search', index: 1, state: { found: [0, 1] } } });
    r.frame(); r.at(18, 0, 0); r.frames(8);
    expect(rec.plays.filter((p) => p.voice === 'rattle')).toHaveLength(1); // only the third
    expect(r.job.run.index).toBe(2);
  });
});

describe('a resumed walk keeps its own job', () => {
  it('sneak resumes at its saved step on the same recipe, with no second job dealt', () => {
    const r = rig(TEST_RECIPES.sneak, { saved: { id: 'test-sneak', index: 1, state: {} } });
    r.frame();
    expect(r.job.recipe).toBe(TEST_RECIPES.sneak);
    expect(r.job.run.index).toBe(1);
    r.at(14, 0, 0); r.frames(3);
    expect(r.job.run.index).toBe(2);
  });
});

describe('one press means interact near a target, ask elsewhere', () => {
  for (const via of ['ask', 'tapBox']) {
    it(`${via}: by an unfound search item it finds the item and lays no trail`, () => {
      const r = rig(withStep('search', { items: [{ x: 14, z: 4 }] })); toMiddle(r);
      r.player.speed = 3; r.at(14, 0, 4.5); r.frames(3);
      via === 'ask' ? r.job.ask() : r.tapBox();
      r.frame();
      expect(r.job.run.index).toBe(2);
      expect(r.session.scent.trailTo).not.toHaveBeenCalled();
    });
    it(`${via}: away from every target it is an ask and lays a trail`, () => {
      const r = rig(withStep('search', { items: [{ x: 14, z: 4 }] })); toMiddle(r);
      r.at(14, 0, -6); r.frame();
      via === 'ask' ? r.job.ask() : r.tapBox();
      expect(r.session.scent.trailTo).toHaveBeenCalledTimes(1);
      expect(r.job.rung).toBe(3);
      r.frame();
      expect(r.job.run.index).toBe(1);
    });
  }
  it('an interact leaves the ladder alone: the next far press is still the first ask', () => {
    const r = rig(withStep('search', { items: [{ x: 14, z: 4 }, { x: 14, z: -20 }] })); toMiddle(r);
    r.player.speed = 3; r.at(14, 0, 4.5); r.job.ask(); r.frame();
    expect(r.job.rung).toBe(0);
    r.at(14, 0, -6); r.job.ask();
    expect(r.session.scent.trailTo).toHaveBeenCalledTimes(1);
  });
  it('repeat: a press by a point only counts once the order is shown; before that it is an ask', () => {
    const r = rig(TEST_RECIPES.repeat); toMiddle(r);
    const p = TEST_RECIPES.repeat.steps[1].points[0];
    r.at(p.x, 0, p.z); r.frame(); r.job.ask();
    expect(r.session.scent.trailTo).toHaveBeenCalledTimes(1);
  });
});

describe('repeat', () => {
  const step = TEST_RECIPES.repeat.steps[1];
  const showSecs = step.order.length * (REPEAT.LIT + REPEAT.GAP) + REPEAT.PAUSE + 0.3;
  const press = (r, n) => { const p = step.points[n]; r.at(p.x, 0, p.z); r.frames(Math.ceil(REPEAT.STILL / 0.1) + 2); r.at(40, 0, 40); r.frame(); };

  it('shows the order in turn, then reads the touches; a press by dwelling or by E both count', () => {
    const r = rig(TEST_RECIPES.repeat); toMiddle(r);
    const lit = [];
    const orig = rec.shown.set.bind(rec.shown);
    rec.shown.set = (id, at) => { if (id === 'rep') lit.push(step.points.findIndex((p) => p === at || (p.x === at.x && p.z === at.z))); return orig(id, at); };
    r.frames(Math.ceil(showSecs / 0.1));
    expect(lit).toEqual(step.order); // each target in turn
    press(r, 0);
    r.at(step.points[2].x, 0, step.points[2].z); r.job.ask(); r.frame();
    expect(r.job.run.index).toBe(1);
    press(r, 1);
    expect(r.job.run.index).toBe(2);
    finish(r);
  });

  it('ignores touches while the order is being shown', () => {
    const r = rig(TEST_RECIPES.repeat); toMiddle(r);
    r.at(step.points[0].x, 0, step.points[0].z);
    r.frames(10); // dwelling on the first point during the show
    expect(r.job.snapshot().state).toMatchObject({ shown: false, at: 0 });
  });

  it('a wrong press dims everything and the order plays again, from the start', () => {
    const r = rig(TEST_RECIPES.repeat); toMiddle(r);
    r.frames(Math.ceil(showSecs / 0.1));
    press(r, 0);
    expect(r.job.snapshot().state).toMatchObject({ shown: true, at: 1 });
    press(r, 0); // the wrong one (the order wants point 2)
    expect(r.job.snapshot().state).toMatchObject({ shown: false, at: 0 });
    expect(rec.shown.has('rep')).toBe(false); // dim
    const before = rec.plays.filter((p) => p.voice === 'chime').length;
    r.frames(Math.ceil(showSecs / 0.1) + Math.ceil(REPEAT.DIM / 0.1));
    expect(rec.plays.filter((p) => p.voice === 'chime').length).toBeGreaterThan(before + step.order.length - 1); // shown again
    press(r, 0); press(r, 2); press(r, 1);
    expect(r.job.run.index).toBe(2);
  });

  it('a resumed walk always sees the order again before a press counts', () => {
    const r = rig(TEST_RECIPES.repeat, { saved: { id: 'test-repeat', index: 1, state: { shown: true, at: 1 } } });
    r.frame();
    expect(r.job.snapshot().state.shown).toBe(false);
    press(r, 2); // before the show ends: ignored
    expect(r.job.snapshot().state.at).toBe(1);
    r.frames(Math.ceil(showSecs / 0.1));
    expect(rec.plays.filter((p) => p.voice === 'chime').length).toBeGreaterThanOrEqual(step.order.length);
    press(r, 2); // the saved progress holds: point 2 is next
    expect(r.job.snapshot().state.at).toBe(2);
  });

  it('reduced motion: steady light-ups, no pulse', () => {
    const r = rig(TEST_RECIPES.repeat, { reducedMotion: true }); toMiddle(r);
    r.frames(Math.ceil(showSecs / 0.1));
    expect(rec.reduced).toBe(true);
    expect(rec.pulses.filter(([id]) => id === 'rep')).toEqual([]);
    const m = rig(TEST_RECIPES.repeat); toMiddle(m); m.frames(5);
    expect(rec.pulses.some(([id]) => id === 'rep')).toBe(true);
  });
});

describe('follow, lead and hunt', () => {
  it('follow: the creature goes on while the cat is near; its actor is walked to it', () => {
    const r = rig(TEST_RECIPES.follow); toMiddle(r);
    const critter = rec.actors.at(-1);
    expect(critter.type).toBe('mouse');
    r.at(15, 0, 0);
    r.frames(60);
    expect(critter.walkTo).toHaveBeenCalled();
    expect(critter.walkTo.mock.calls.at(-1)[1]).toBeCloseTo(1.6);
    expect(r.job.run.index).toBe(2);
    finish(r);
  });

  it('follow: a creature left behind fails the step only when the step says so, and the cat hops back', () => {
    const r = rig(withStep('follow', { failOnLose: true })); toMiddle(r);
    r.at(15, 0, 0); r.frames(5);
    r.at(15, 0, 14); // beyond the lag
    r.frames(70);
    expect(r.session.cat.position.x).toBe(8);
    expect(r.session.cat.position.z).toBe(0);
    expect(r.job.run.index).toBe(1);
  });

  it('lead: the creature follows the cat home', () => {
    const r = rig(TEST_RECIPES.lead); toMiddle(r);
    for (let x = 12; x <= 23 && r.job.run.index === 1; x += 0.1) { r.at(x, 0, 0); r.frame(); }
    expect(r.job.run.index).toBe(2);
    finish(r);
  });

  it('lead and follow key on the NEAREST cat, a partner\'s included', () => {
    const r = rig(TEST_RECIPES.follow); toMiddle(r);
    r.at(15, 0, 40); // my cat is far away; the partner's is by the creature
    r.session.remotes.list = [{ group: { position: new THREE.Vector3(15, 0, 0), visible: true } }];
    r.frames(60);
    expect(r.job.run.index).toBe(2);
  });

  it('hunt: a pounce on the critter catches it; E while stalking does too', () => {
    let r = rig(TEST_RECIPES.hunt); toMiddle(r);
    expect(rec.actors.at(-1).type).toBe('mouse');
    r.at(14.5, 0, 0); r.frame();
    r.session.pounceTime = 1; r.frame(); // a pounce starts
    expect(r.job.run.index).toBe(2);
    r = rig(TEST_RECIPES.hunt); toMiddle(r);
    r.player.stalking = true; r.at(14.3, 0, 0); r.frame();
    r.job.ask(); r.frame();
    expect(r.job.run.index).toBe(2);
  });

  it('the critter\'s actor is walked to the mover (flee at the bolt speed)', () => {
    const r = rig(TEST_RECIPES.hunt); toMiddle(r);
    r.at(14.5, 0, 0); r.frames(3); // spooked
    const c = rec.actors.at(-1);
    expect(c.walkTo.mock.calls.at(-1)[1]).toBe(3);
  });
});

describe('recipe acts reach actor methods', () => {
  const withAct = (act, to, slot = 'handoff') => {
    const rcp = withStep('listen', { actors: [{ type: 'cat', who: 'pal', at: { x: 14, z: 3 } }] });
    rcp.steps[1][slot] = { ...rcp.steps[1][slot], actor: { who: 'pal', act, ...(to ? { to } : {}) } };
    return rcp;
  };
  const enter = (rcp) => { const r = rig(rcp); toMiddle(r); return { r, a: rec.actors.at(-1) }; };

  it('look: the actor keeps looking at the cat', () => {
    const { r, a } = enter(withAct('look'));
    r.at(9, 0, 1); r.frame();
    expect(a.lookAt).toHaveBeenCalled();
    expect(a.lookAt.mock.calls.at(-1)[0]).toMatchObject({ x: 9, z: 1 });
  });
  it('call, stand', () => {
    expect(enter(withAct('call')).a.call).toHaveBeenCalled();
    expect(enter(withAct('stand')).a.act).toHaveBeenCalledWith('stand');
  });
  it('walkTo: to the act\'s point', () => {
    expect(enter(withAct('walkTo', { x: 20, z: 5 })).a.walkTo).toHaveBeenCalledWith({ x: 20, z: 5 }, expect.any(Number));
  });
  it('pace: goes out to the point and back, again and again', () => {
    const { r, a } = enter(withAct('pace', { x: 14, z: 8 }));
    expect(a.walkTo).toHaveBeenLastCalledWith({ x: 14, z: 8 }, expect.any(Number));
    a.group.position.set(14, 0, 8); r.frame();
    expect(a.walkTo).toHaveBeenLastCalledWith({ x: 14, z: 3 }, expect.any(Number));
    a.group.position.set(14, 0, 3); r.frame();
    expect(a.walkTo).toHaveBeenLastCalledWith({ x: 14, z: 8 }, expect.any(Number));
  });
  it('peek: a person or cat sits up and settles; a critter hops', () => {
    const { r, a } = enter(withAct('peek'));
    expect(a.act).toHaveBeenCalledWith('sit');
    r.frames(14);
    expect(a.act).toHaveBeenCalledWith('stand');
    const rcp = withAct('peek'); rcp.steps[1].actors = [{ type: 'critter', critter: 'rabbit', who: 'pal', at: { x: 14, z: 3 } }];
    const c = enter(rcp).a;
    expect(c.type).toBe('rabbit');
    expect(c.act).toHaveBeenCalledWith('hop');
  });
  it('flee: away from the cat, fast', () => {
    const { r, a } = enter(withAct('flee')); // the cat is at (6, 0); the actor at (14, 3)
    const [to, speed] = a.walkTo.mock.calls.at(-1);
    expect(speed).toBe(3);
    expect(to.x).toBeGreaterThan(14);
  });
  it('show: a call, facing the target', () => {
    const { a } = enter(withAct('show', { x: 20, z: 0 }));
    expect(a.call).toHaveBeenCalled();
    expect(a.faceTo).toHaveBeenCalledWith({ x: 20, z: 0 });
  });
  it('a beacon actor acts after the hand-off, and an act on nobody is harmless', () => {
    const rcp = withAct('call', null, 'beacon');
    const { r, a } = enter(rcp);
    expect(a.call).not.toHaveBeenCalled();
    r.frames(14);
    expect(a.call).toHaveBeenCalled();
    const ghost = withAct('call'); ghost.steps[1].handoff.actor.who = 'nobody';
    expect(() => enter(ghost)).not.toThrow();
  });
});

describe('failed: the hop back', () => {
  const hopRecipe = () => withStep('sneak', { watcher: { at: { x: 14, z: 5 }, yaws: [Math.PI] }, retry: { x: 8, z: 0 } });
  it('is a short arc to the retry spot, then play goes on', () => {
    const r = rig(hopRecipe()); toMiddle(r);
    r.at(14, 0, 3); // outside the goal, in plain view
    r.frames(6);
    const ys = [];
    for (let i = 0; i < 8; i++) { r.frame(); ys.push(r.session.cat.position.y); }
    expect(Math.max(...ys)).toBeGreaterThan(0.2);
    r.frames(8);
    expect(r.session.cat.position.x).toBe(8);
    expect(r.session.cat.position.y).toBe(0);
  });
  it('reduced motion moves her at once', () => {
    const r = rig(hopRecipe(), { reducedMotion: true }); toMiddle(r);
    r.at(14, 0, 3);
    r.frames(6);
    expect(r.session.cat.position.x).toBe(8);
  });
});

describe('muted', () => {
  it('a silent game (no audio context) still completes every kind', () => {
    const audio = { isMuted: () => true, getContext: () => null, getMaster: () => null };
    for (const kind of ['listen', 'reach', 'wade', 'sneak']) {
      const r = rig(TEST_RECIPES[kind], { audio }); toMiddle(r);
      r.player.water = 'wading'; r.at(14, 2, 0); r.frames(3); finish(r);
    }
  });
});
