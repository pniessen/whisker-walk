// The cue language's help ladder (src/cueladder.js): timings, asks, the first-time rule, the pause rules, the map pin, the meow hook.
import { describe, it, expect } from 'vitest';
import { openStep, levelOf, askOpenStep, WAITS, HEAD_AT, LINE_ASK, ASK_WINDOW } from '../src/cueladder.js';

const target = { x: 20, z: 0 };
const cat0 = { x: 0, z: 0 };
function make(o = {}) {
  const log = [];
  const hooks = { head: () => log.push('head'), pillar: (on) => log.push(on ? 'pillar' : 'pillar-off'), trail: () => log.push('trail'), line: () => log.push('line') };
  const h = openStep({ kind: 'job', target, hooks, ...o });
  return { h, log };
}
const run = (h, secs, cat = cat0, ev = {}) => { for (let i = 0; i < secs * 10; i++) h.update(0.1, cat, ev); };

describe('the waits', () => {
  it.each([['errand', 30], ['job', 45], ['story', 20]])('%s: Pillar after %i s without progress, and not before', (kind, secs) => {
    const { h, log } = make({ kind });
    run(h, secs - 1);
    expect(log).not.toContain('pillar');
    run(h, 1.2);
    expect(log).toContain('pillar');
    h.close();
  });
  it('the table is the owner\'s', () => {
    expect(WAITS).toEqual({ errand: 30, job: 45, story: 20 });
    expect(HEAD_AT.job).toBeLessThan(WAITS.job);
    expect(LINE_ASK.errand).toBe(Infinity);
  });
  it('the head turns first, once, about half way', () => {
    const { h, log } = make({ kind: 'job' });
    run(h, 21);
    expect(log).toEqual(['head']);
    run(h, 30);
    expect(log).toEqual(['head', 'pillar']);
    h.close();
  });
});

describe('progress and pauses', () => {
  it('3 m closer is progress: the clock starts again', () => {
    const { h, log } = make();
    run(h, 40);
    h.update(0.1, { x: 4, z: 0 }, {});
    run(h, 40, { x: 4, z: 0 });
    expect(log).not.toContain('pillar');
    h.close();
  });
  it('2 m closer is not', () => {
    const { h, log } = make();
    run(h, 25);
    h.update(0.1, { x: 2, z: 0 }, {});
    run(h, 25, { x: 2, z: 0 });
    expect(log).toContain('pillar');
    h.close();
  });
  it('a step event is progress, and takes the Pillar down', () => {
    const { h, log } = make();
    run(h, 50);
    expect(h.pillar).toBe(true);
    h.update(0.1, cat0, { event: true });
    expect(h.pillar).toBe(false);
    expect(h.idle).toBe(0);
    expect(log.at(-1)).toBe('pillar-off');
    h.close();
  });
  it('the clock stops while she rides, rests, reads or chases', () => {
    const { h, log } = make();
    run(h, 500, cat0, { paused: true });
    expect(log).toEqual([]);
    expect(h.idle).toBe(0);
    h.close();
  });
});

describe('asking', () => {
  it('one ask: the Pillar. Two: the trail too. A job gets a line on the third', () => {
    const { h, log } = make({ kind: 'job' });
    h.ask();
    expect(log).toEqual(['pillar']);
    h.ask();
    expect(log).toEqual(['pillar', 'trail']);
    h.ask();
    expect(log).toEqual(['pillar', 'trail', 'trail', 'line']);
    h.close();
  });
  it('a story gets its line on the second ask, an errand never', () => {
    const s = make({ kind: 'story' });
    s.h.ask(); s.h.ask();
    expect(s.log).toContain('line');
    const e = make({ kind: 'errand' });
    for (let i = 0; i < 6; i++) e.h.ask();
    expect(e.log).not.toContain('line');
    expect(e.log).toContain('trail');
    s.h.close(); e.h.close();
  });
  it('asks more than a minute apart start the climb again', () => {
    const { h, log } = make({ kind: 'story' });
    h.ask();
    run(h, ASK_WINDOW + 1, cat0, { paused: false });
    h.ask();
    expect(h.asks).toBe(1);
    expect(log).not.toContain('line');
    h.close();
  });
  it('askOpenStep (the meow) asks the latest open step; none open does nothing', () => {
    expect(askOpenStep()).toBe(false);
    const { h, log } = make();
    expect(askOpenStep()).toBe(true);
    expect(log).toEqual(['pillar']);
    h.close();
    expect(askOpenStep()).toBe(false);
  });
  it('session.cueAsk is the meow\'s hook, and goes when the step does', () => {
    const session = {};
    const { h, log } = make({ session });
    session.cueAsk();
    expect(log).toEqual(['pillar']);
    h.close();
    expect(session.cueAsk).toBeNull();
  });
});

describe('the first time counts as harder', () => {
  it('levelOf', () => {
    expect(levelOf('errand', true)).toBe('job');
    expect(levelOf('errand', false)).toBe('errand');
    expect(levelOf('errand', undefined)).toBe('errand');
    expect(levelOf('job', false)).toBe('errand');
    expect(levelOf('job', true)).toBe('job');
    expect(levelOf('job', undefined)).toBe('job');
    expect(levelOf('story', false)).toBe('story');
  });
  it('a first errand waits 45 s; a finished job waits 30 s', () => {
    const a = make({ kind: 'errand', firstTime: true });
    run(a.h, 35);
    expect(a.log).not.toContain('pillar');
    run(a.h, 12);
    expect(a.log).toContain('pillar');
    const b = make({ kind: 'job', firstTime: false });
    run(b.h, 31);
    expect(b.log).toContain('pillar');
    a.h.close(); b.h.close();
  });
});

describe('the map pin', () => {
  it('a job or story step has one; an errand does not; it goes when the step does', () => {
    const j = {}; const a = openStep({ kind: 'job', target, session: j, place: 'fair' });
    expect(j.cuePin).toMatchObject({ x: 20, z: 0, place: 'fair', still: false });
    a.setTarget({ x: 5, z: 6 });
    expect(j.cuePin).toMatchObject({ x: 5, z: 6 });
    a.close();
    expect(j.cuePin).toBeNull();
    const e = {}; const b = openStep({ kind: 'errand', target, session: e });
    expect(e.cuePin).toBeUndefined();
    b.close();
  });
  it('goes with a goal that moves, without starting the clock again', () => {
    const j = {}; const a = openStep({ kind: 'job', target, session: j });
    run(a, 30);
    a.moveTarget({ x: 40, z: 0 });
    expect(j.cuePin).toMatchObject({ x: 40, z: 0 });
    expect(a.idle).toBeGreaterThan(29);
    a.close();
  });
  it('is still under reduced motion', () => {
    const j = { reducedMotion: true }; const a = openStep({ kind: 'story', target, session: j });
    expect(j.cuePin.still).toBe(true);
    a.close();
  });
});

describe('the card pause (jobs wiring)', () => {
  it('the clock waits while a story card is open, and runs again when it closes', async () => {
    const { createCueJob } = await import('../src/jobs/cuejob.js');
    let open = true;
    const session = { cat: { position: { x: 0, y: 0, z: 0 } }, notice: null, storyCard: { isOpen: () => open } };
    const k = { session, cues: { play() {} }, scene: { add() {} }, now: () => 0 };
    const step = { kind: 'reach', where: { x: 30, z: 0, r: 2 }, handoff: { at: { x: 1, z: 1 } }, beacon: { at: { x: 30, y: 0, z: 0 } } };
    const cs = createCueJob({ scene: { add() {} } });
    cs.open(k, { id: 'x', place: 'fair', steps: [step] }, 0, null, true);
    for (let i = 0; i < 1000; i++) cs.update(0.1, cat0, false);
    expect(session.cuePin).toBeTruthy();
    expect(session.notice).toBeNull(); // no head turn: no time passed
    open = false;
    for (let i = 0; i < 250; i++) cs.update(0.1, cat0, false);
    expect(session.notice).not.toBeNull(); // 25 s later (job level, first time: head at 20 s)
    cs.dispose();
  });
});
