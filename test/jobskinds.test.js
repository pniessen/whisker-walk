import { describe, it, expect } from 'vitest';
import { KINDS, NEAR, RUN_SPEED } from '../src/jobs/kinds.js';
import { STEP_KINDS } from '../src/jobs/recipe.js';

const W = { x: 10, z: 10, r: 2 };
const cat = (o = {}) => ({ x: 10, y: 0, z: 10, speed: 0, stalking: false, running: false, high: false, water: 'dry', carrying: null, ...o });
const facts = (o = {}) => ({ dt: 0.016, cat: cat(), interacted: false, pounced: false, seen: false, mover: null, items: { found: [] }, repeat: { pressed: null, shown: false }, ...o });
const run = (kind, step, f) => KINDS[kind].tick(KINDS[kind].init(step), f, step);

describe('constants', () => {
  it('exports NEAR and RUN_SPEED', () => {
    expect(NEAR).toBe(1.6);
    expect(RUN_SPEED).toBeCloseTo(3.5 * 0.85);
  });
  it('KINDS covers exactly STEP_KINDS', () => expect(Object.keys(KINDS).sort()).toEqual([...STEP_KINDS].sort()));
});

describe('listen', () => {
  const step = { kind: 'listen', where: W };
  it('done inside the radius', () => expect(run('listen', step, facts()).done).toBe(true));
  it('not done outside', () => expect(run('listen', step, facts({ cat: cat({ x: 20 }) })).done).toBe(false));
  it('is horizontal: height does not matter', () => expect(run('listen', step, facts({ cat: cat({ y: 5 }) })).done).toBe(true));
  it('garbage facts do not throw', () => expect(run('listen', step, { cat: null }).done).toBe(false));
});

describe('reach', () => {
  const step = { kind: 'reach', where: { ...W, y: 3 } };
  it('needs height', () => expect(run('reach', step, facts()).done).toBe(false));
  it('done high enough and near', () => expect(run('reach', step, facts({ cat: cat({ y: 2.8 }) })).done).toBe(true));
  it('y defaults to 0', () => expect(run('reach', { kind: 'reach', where: W }, facts({ cat: cat({ y: -0.2 }) })).done).toBe(true));
  it('ignores height when far horizontally', () => expect(run('reach', step, facts({ cat: cat({ x: 30, y: 5 }) })).done).toBe(false));
  it('never fails', () => expect(run('reach', step, facts()).failed).toBe(false));
});

describe('wade', () => {
  const step = { kind: 'wade', where: W };
  it('dry is not done', () => expect(run('wade', step, facts()).done).toBe(false));
  it('wet and near is done', () => expect(run('wade', step, facts({ cat: cat({ water: 'wading' }) })).done).toBe(true));
  it('wet but far is not', () => expect(run('wade', step, facts({ cat: cat({ water: 'wading', x: 50 }) })).done).toBe(false));
});

describe('sneak', () => {
  const step = { kind: 'sneak', where: W };
  it('done when near and unseen', () => expect(run('sneak', step, facts()).done).toBe(true));
  it('fails when seen', () => {
    const r = run('sneak', step, facts({ seen: true }));
    expect(r.failed).toBe(true);
    expect(r.done).toBe(false);
  });
  it('seen far away still fails', () => expect(run('sneak', step, facts({ seen: true, cat: cat({ x: 50 }) })).failed).toBe(true));
  it('far and unseen is neither', () => {
    const r = run('sneak', step, facts({ cat: cat({ x: 50 }) }));
    expect([r.done, r.failed]).toEqual([false, false]);
  });
});

describe('carry options (seams S1)', () => {
  const base = { kind: 'carry', item: 'fish', where: W };
  it('grab: done the moment the item is in her mouth, wherever she is; not done without it', () => {
    const g = { ...base, grab: true };
    expect(run('carry', g, facts({ cat: cat({ carrying: 'fish', x: 90 }) })).done).toBe(true);
    expect(run('carry', g, facts({ cat: cat({ carrying: null }) })).done).toBe(false);
    expect(run('carry', g, facts({ cat: cat({ carrying: 'key' }) })).done).toBe(false);
  });
  it('where.y: the delivery must be at that height, within 0.6 m either way', () => {
    const up = { ...base, where: { ...W, y: 3 }, autoDrop: true };
    const at = (y) => run('carry', up, facts({ cat: cat({ carrying: 'fish', y }) })).done;
    expect(at(0)).toBe(false);
    expect(at(2.3)).toBe(false);
    expect(at(2.5)).toBe(true);
    expect(at(3.5)).toBe(true);
    expect(at(3.7)).toBe(false);
    expect(run('carry', { ...base, autoDrop: true }, facts({ cat: cat({ carrying: 'fish', y: 9 }) })).done).toBe(true); // no where.y: any height
  });
});

describe('reach holding (seams S1)', () => {
  const step = { kind: 'reach', where: { ...W, y: 2 }, holding: 'fish' };
  it('done only while holding that item', () => {
    expect(run('reach', step, facts({ cat: cat({ y: 2.5, carrying: 'fish' }) })).done).toBe(true);
    expect(run('reach', step, facts({ cat: cat({ y: 2.5, carrying: null }) })).done).toBe(false);
    expect(run('reach', step, facts({ cat: cat({ y: 2.5, carrying: 'key' }) })).done).toBe(false);
    expect(run('reach', { ...step, holding: undefined }, facts({ cat: cat({ y: 2.5 }) })).done).toBe(true);
  });
});

describe('carry', () => {
  const step = { kind: 'carry', item: 'fish', where: W };
  it('needs the drop press', () => expect(run('carry', step, facts({ cat: cat({ carrying: 'fish' }) })).done).toBe(false));
  it('done with item, near, interacted', () => expect(run('carry', step, facts({ cat: cat({ carrying: 'fish' }), interacted: true })).done).toBe(true));
  it('wrong item is not done', () => expect(run('carry', step, facts({ cat: cat({ carrying: 'ball' }), interacted: true })).done).toBe(false));
  it('far is not done', () => expect(run('carry', step, facts({ cat: cat({ carrying: 'fish', x: 40 }), interacted: true })).done).toBe(false));
  it('autoDrop makes arrival enough', () => expect(run('carry', { ...step, autoDrop: true }, facts({ cat: cat({ carrying: 'fish' }) })).done).toBe(true));
  it('no item means never done', () => expect(run('carry', { kind: 'carry', where: W }, facts({ cat: cat({ carrying: null }), interacted: true })).done).toBe(false));
});

describe('follow', () => {
  const step = { kind: 'follow', where: W };
  it('done when mover done', () => expect(run('follow', step, facts({ mover: { done: true } })).done).toBe(true));
  it('not done otherwise', () => expect(run('follow', step, facts({ mover: { done: false } })).done).toBe(false));
  it('null mover is not done, not failed', () => {
    const r = run('follow', step, facts({ mover: null }));
    expect([r.done, r.failed]).toEqual([false, false]);
  });
  it('does not fail on lose by default', () => expect(run('follow', step, facts({ mover: { lost: true } })).failed).toBe(false));
  it('fails on lose when failOnLose', () => expect(run('follow', { ...step, failOnLose: true }, facts({ mover: { lost: true } })).failed).toBe(true));
});

describe('lead', () => {
  const step = { kind: 'lead', where: W };
  it('done when mover done', () => expect(run('lead', step, facts({ mover: { done: true } })).done).toBe(true));
  it('null mover is calm', () => {
    const r = run('lead', step, facts({ mover: null }));
    expect([r.done, r.failed]).toEqual([false, false]);
  });
  it('never fails', () => expect(run('lead', { ...step, failOnLose: true }, facts({ mover: { lost: true } })).failed).toBe(false));
});

describe('hunt', () => {
  const step = { kind: 'hunt', where: W };
  it('done when caught', () => expect(run('hunt', step, facts({ mover: { caught: true } })).done).toBe(true));
  it('a miss does not fail', () => {
    const r = run('hunt', step, facts({ pounced: true, mover: { caught: false } }));
    expect([r.done, r.failed]).toEqual([false, false]);
  });
  it('null mover is calm', () => expect(run('hunt', step, facts()).done).toBe(false));
});

describe('search', () => {
  const step = { kind: 'search', where: W, items: [{ x: 1, z: 1 }, { x: 2, z: 2 }, { x: 3, z: 3 }] };
  it('keeps sorted unique found indices', () => {
    const r = run('search', step, facts({ items: { found: [2, 0, 2] } }));
    expect(r.state.found).toEqual([0, 2]);
    expect(r.done).toBe(false);
  });
  it('remembers across ticks', () => {
    const a = run('search', step, facts({ items: { found: [1] } }));
    const b = KINDS.search.tick(a.state, facts({ items: { found: [0, 2] } }), step);
    expect(b.state.found).toEqual([0, 1, 2]);
    expect(b.done).toBe(true);
  });
  it('ignores out-of-range and garbage indices', () => expect(run('search', step, facts({ items: { found: [-1, 9, 'a', 1.5, 1] } })).state.found).toEqual([1]));
  it('missing items fact does not throw', () => expect(run('search', step, { cat: null }).done).toBe(false));
});

describe('repeat', () => {
  const step = { kind: 'repeat', where: W, order: [2, 0, 1] };
  const press = (st, p, shown = true) => KINDS.repeat.tick(st, facts({ repeat: { pressed: p, shown } }), step);
  it('starts unshown at 0', () => expect(KINDS.repeat.init(step)).toEqual({ shown: false, at: 0 }));
  it('copies shown from facts', () => expect(press(KINDS.repeat.init(step), null).state.shown).toBe(true));
  it('right presses advance and finish', () => {
    let r = press(KINDS.repeat.init(step), 2);
    expect(r.state.at).toBe(1);
    r = press(r.state, 0);
    r = press(r.state, 1);
    expect(r.state.at).toBe(3);
    expect(r.done).toBe(true);
  });
  it('a wrong press resets at and shown', () => {
    let r = press(KINDS.repeat.init(step), 2);
    r = press(r.state, 1);
    expect(r.state).toEqual({ shown: false, at: 0 });
    expect(r.done).toBe(false);
    expect(r.failed).toBe(false);
  });
  it('presses before the pattern is shown are ignored', () => {
    const r = press(KINDS.repeat.init(step), 2, false);
    expect(r.state.at).toBe(0);
  });
});

describe('no mutation', () => {
  const steps = {
    listen: { where: W }, reach: { where: W }, wade: { where: W }, sneak: { where: W }, carry: { where: W, item: 'x' },
    follow: { where: W }, lead: { where: W }, hunt: { where: W },
    search: { where: W, items: [{ x: 0, z: 0 }, { x: 1, z: 1 }] }, repeat: { where: W, order: [0, 1] },
  };
  for (const kind of STEP_KINDS) {
    it(`${kind} returns a new state and leaves the old one alone`, () => {
      const step = { kind, ...steps[kind] };
      const st = KINDS[kind].init(step);
      const frozen = JSON.parse(JSON.stringify(st));
      Object.freeze(st);
      const r = KINDS[kind].tick(st, facts({ mover: { done: true, caught: true }, items: { found: [0] }, repeat: { pressed: 0, shown: true } }), step);
      expect(st).toEqual(frozen);
      expect(r.state).not.toBe(st);
    });
  }
});
