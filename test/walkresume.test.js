import { describe, it, expect } from 'vitest';
import {
  RESUME_KEY, RESUME_MAX_AGE_MS, RESUME_MAX_TRIES,
  newWalkSeed, newClearSeed, snapshotWalk, readResume, writeResume, clearResume, markTried,
  restoreGoals, restoreTallies, settleAbandoned, resumeWelcome,
} from '../src/game/walkresume.js';
import { createGoals, GOAL_POOL } from '../src/goals.js';
import { createEnemyWalkLog } from '../src/enemies.js';
import { createDiscoveryLog } from '../src/discoveries.js';
import { createProgression } from '../src/progression.js';
import { mulberry32 } from '../src/rng.js';
import { memoryStorage } from './helpers/storage.js';
import { readSource } from './helpers/readsrc.js';

const memStorage = () => memoryStorage({}, { removeItem: true });

const AREAS = ['neighborhood', 'woods', 'den'];
const NOW = Date.UTC(2026, 10, 10, 23, 30); // 2026-11-10 23:30 UTC

// A walk in the Woods, part-way through: two treasures out of three picked up.
function session(over = {}) {
  return {
    areaId: 'woods',
    soloSeed: 12345,
    walkStamp: 'walk-1',
    duskMode: true,
    duskActive: false,
    net: null,
    cat: { position: { x: 4.26, y: 0, z: -7.5 } },
    areaData: { collectibles: [{ id: 'c1' }, { id: 'c2' }, { id: 'c3' }] },
    collectibleMeshes: new Map([['c2', {}]]),
    startPoints: 100,
    discoveryCount: 6,
    catsGreeted: 2,
    clanPaid: { friend: 1, boop: 0, patrol: 2 },
    walk: { carried: 1, carryCap: 2 },
    scenicsVisited: new Set(['s1']),
    goals: { goals: [
      { id: 'collect', progress: 2, done: true, target: 2 },
      { id: 'greet-cats', progress: 2, done: false, target: 3 },
      { id: 'box-sit', progress: 0, done: false, target: 1 },
    ] },
    enemies: createEnemyWalkLog({ scuffled: ['Biscuit'], forgiven: ['Biscuit'] }),
    resumeTries: 0,
    ...over,
  };
}
const PAID = [['tip-bin-1', 1], ['greet-Biscuit', 2]];
const snap = (over) => snapshotWalk(session(over), { yaw: 1.25, now: NOW, paid: PAID });

describe('snapshotWalk', () => {
  it('notes the place, the spot, the tallies and what was picked up', () => {
    expect(snap()).toEqual({
      v: 1, at: NOW, tries: 0,
      areaId: 'woods', seed: 12345, stamp: 'walk-1', dusk: true, duskActive: false,
      x: 4.26, z: -7.5, yaw: 1.25,
      startPoints: 100, discoveries: 6, greeted: 2,
      clanPaid: { friend: 1, boop: 0, patrol: 2 },
      carried: 1,
      collected: ['c1', 'c3'],
      scenics: ['s1'],
      goals: [
        { id: 'collect', progress: 2, done: true },
        { id: 'greet-cats', progress: 2, done: false },
        { id: 'box-sit', progress: 0, done: false },
      ],
      paid: [['tip-bin-1', 1], ['greet-Biscuit', 2]],
      enemies: { scuffled: ['Biscuit'], forgiven: ['Biscuit'] },
    });
  });

  // Behaviour replacement for the pins fairsim.test.js used to hold on walkresume.js's text
  // (`const down = session.fair?.groundSpot?.() ?? session.traversal?.groundSpot?.() ?? null;`
  // and the `x: down ? down.x : cat.x` lines).
  it('on a ride or a crossing the note holds the ground spot beside it, not the cat\'s own place', () => {
    const fair = { groundSpot: () => ({ x: 1.5, z: 2.5 }) };
    const traversal = { groundSpot: () => ({ x: -3, z: 9 }) };
    expect(snap({ fair })).toMatchObject({ x: 1.5, z: 2.5 });
    expect(snap({ traversal })).toMatchObject({ x: -3, z: 9 });
    // the Fairground's ride wins when both answer
    expect(snap({ fair, traversal })).toMatchObject({ x: 1.5, z: 2.5 });
    // a ride that is not under her (null), or no ride at all: the cat's own spot
    expect(snap({ fair: { groundSpot: () => null }, traversal: { groundSpot: () => null } })).toMatchObject({ x: 4.26, z: -7.5 });
    expect(snap({ fair: { groundSpot: () => null }, traversal })).toMatchObject({ x: -3, z: 9 });
    expect(snap({ fair: {}, traversal: {} })).toMatchObject({ x: 4.26, z: -7.5 });
    // a ground spot at 0,0 is a real spot (not "no spot")
    expect(snap({ fair: { groundSpot: () => ({ x: 0, z: 0 }) } })).toMatchObject({ x: 0, z: 0 });
  });

  it('takes no note of a walk together, the den, or no walk at all', () => {
    expect(snap({ net: {} })).toBeNull();
    expect(snap({ areaId: 'den' })).toBeNull();
    expect(snap({ soloSeed: undefined })).toBeNull();
    expect(snapshotWalk(null, { yaw: 0, now: NOW })).toBeNull();
  });

  it('carries the count of failed tries until the walk clears it', () => {
    expect(snap({ resumeTries: 1 }).tries).toBe(1);
  });
});

describe('readResume', () => {
  const read = (storage, now = NOW + 60_000) => readResume(storage, { now, areaIds: AREAS });

  it('gives back a fresh note to pick up from', () => {
    const storage = memStorage();
    writeResume(storage, snap());
    expect(read(storage)).toEqual({ kind: 'resume', data: snap() });
  });

  it('nothing saved, nothing to pick up', () => {
    expect(read(memStorage())).toBeNull();
  });

  it('a note older than the window is stale: settled, not picked up', () => {
    const storage = memStorage();
    writeResume(storage, snap());
    expect(read(storage, NOW + RESUME_MAX_AGE_MS - 1).kind).toBe('resume');
    expect(read(storage, NOW + RESUME_MAX_AGE_MS + 1).kind).toBe('stale');
  });

  it('a note that already failed to open twice is stale, so the game cannot get stuck', () => {
    const storage = memStorage();
    writeResume(storage, snap());
    markTried(storage, read(storage).data);
    expect(read(storage)).toMatchObject({ kind: 'resume', data: { tries: 1 } });
    markTried(storage, read(storage).data);
    expect(RESUME_MAX_TRIES).toBe(2);
    expect(read(storage).kind).toBe('stale');
  });

  it('throws away and ignores a note it cannot trust', () => {
    const bad = [
      'not json',
      JSON.stringify(null),
      JSON.stringify({ ...snap(), v: 2 }),
      JSON.stringify({ ...snap(), areaId: 'atlantis' }),
      JSON.stringify({ ...snap(), areaId: 'den' }),
      JSON.stringify({ ...snap(), x: 'left' }),
      JSON.stringify({ ...snap(), z: null }),
      JSON.stringify({ ...snap(), seed: -1 }),
      JSON.stringify({ ...snap(), at: 'yesterday' }),
      JSON.stringify({ ...snap(), startPoints: -5 }),
    ];
    for (const raw of bad) {
      const storage = memStorage();
      storage.setItem(RESUME_KEY, raw);
      expect(read(storage), raw).toBeNull();
      expect(storage.getItem(RESUME_KEY), raw).toBeNull();
    }
  });

  it('tidies the loose parts of a note rather than trusting them', () => {
    const storage = memStorage();
    storage.setItem(RESUME_KEY, JSON.stringify({
      ...snap(), yaw: 'north', discoveries: -3, greeted: 1e12, carried: 2.5,
      clanPaid: { friend: 'lots' }, collected: ['c1', 7, 'c3'], scenics: 'all',
      goals: [{ id: 'collect', progress: 2, done: true }, { progress: 1 }, 'x'], tries: 'many',
      stamp: 42, paid: [['tip-1', 1], ['bad'], ['neg', -1], [7, 1], 'x'], enemies: { scuffled: 'all', forgiven: ['Biscuit', 3] },
    }));
    const { data } = read(storage);
    expect(data).toMatchObject({
      yaw: 0, discoveries: 0, greeted: 0, carried: 0, tries: 0,
      clanPaid: { friend: 0, boop: 0, patrol: 0 },
      collected: ['c1', 'c3'], scenics: [],
      goals: [{ id: 'collect', progress: 2, done: true }],
      paid: [['tip-1', 1]],
      enemies: { scuffled: [], forgiven: ['Biscuit'] },
    });
    expect(data.stamp).toBe('walk-' + data.at);
  });

  it('a note from a clock that is ahead of this one is stale', () => {
    const storage = memStorage();
    writeResume(storage, snap());
    expect(read(storage, NOW - 60 * 60 * 1000).kind).toBe('stale');
  });

  it('clearResume forgets the note; a storage that throws is never fatal', () => {
    const storage = memStorage();
    writeResume(storage, snap());
    clearResume(storage);
    expect(read(storage)).toBeNull();
    const broken = { getItem() { throw new Error('no'); }, setItem() { throw new Error('full'); }, removeItem() { throw new Error('no'); } };
    expect(() => writeResume(broken, snap())).not.toThrow();
    expect(() => clearResume(broken)).not.toThrow();
    expect(read(broken)).toBeNull();
    expect(() => writeResume(memStorage(), null)).not.toThrow();
  });
});

describe('restoreGoals', () => {
  it('puts each goal back where it was, by id', () => {
    const goals = createGoals(mulberry32(7), null);
    const [a, b, c] = goals.goals;
    restoreGoals(goals, [
      { id: a.id, progress: a.target, done: true },
      { id: c.id, progress: 1, done: false },
      { id: 'not-on-this-walk', progress: 9, done: true },
    ]);
    expect(a).toMatchObject({ progress: a.target, done: true });
    expect(b).toMatchObject({ progress: 0, done: false });
    expect(c.progress).toBe(Math.min(1, c.target));
  });

  it('never trusts progress past the target, and done follows the progress', () => {
    const goals = createGoals(mulberry32(7), null);
    const [a] = goals.goals;
    restoreGoals(goals, [{ id: a.id, progress: 99, done: false }]);
    expect(a).toMatchObject({ progress: a.target, done: true });
  });

  it('a walk without goals is left alone', () => {
    expect(() => restoreGoals(null, [{ id: 'collect', progress: 1, done: false }])).not.toThrow();
  });
});

describe('restoreTallies', () => {
  const fresh = () => ({
    startPoints: 500, discoveryCount: 0, catsGreeted: 0,
    clanPaid: { friend: 0, boop: 0, patrol: 0 },
    walk: { carried: 0, carryCap: 2 },
    scenicsVisited: new Set(),
    resumeTries: 0,
  });

  it('carries on the counts the summary reads', () => {
    const s = fresh();
    restoreTallies(s, { ...snap(), tries: 1 }, { points: 500 });
    expect(s).toMatchObject({
      startPoints: 100, discoveryCount: 6, catsGreeted: 2,
      clanPaid: { friend: 1, boop: 0, patrol: 2 },
      walk: { carried: 1, carryCap: 2 },
      resumeTries: 1,
    });
    expect([...s.scenicsVisited]).toEqual(['s1']);
  });

  it('never counts more earned than the save holds, nor a pocket past its size', () => {
    const s = fresh();
    restoreTallies(s, { ...snap(), startPoints: 900, carried: 7 }, { points: 500 });
    expect(s.startPoints).toBe(500);
    expect(s.walk.carried).toBe(2);
  });
});

describe('settleAbandoned', () => {
  function progression() {
    const p = createProgression(memStorage());
    p.addPoints(150);
    return p;
  }

  it('counts the walk, its day and its score, as if it had been ended', () => {
    const p = progression();
    const walksBefore = p.state.walks.woods;
    const data = { ...snap(), startPoints: 100 };
    settleAbandoned(p, data);
    expect(p.state.walks.woods).toBe(walksBefore + 1);
    expect(p.state.streak).toEqual({ last: '2026-11-10', count: 1 });
    // 50 earned on the walk plus the day-1 streak bonus of 5
    expect(p.state.points).toBe(155);
    expect(p.state.bestWalk).toBe(55);
  });

  it('a dusk walk that really was dark counts as one', () => {
    const p = progression();
    settleAbandoned(p, { ...snap(), duskActive: true });
    expect(p.state.duskWalks).toBe(1);
  });

  it('a save that was replaced since never yields a negative score', () => {
    const p = progression();
    settleAbandoned(p, { ...snap(), startPoints: 9999 });
    expect(p.state.bestWalk).toBeGreaterThanOrEqual(0);
  });
});

describe('small pieces', () => {
  it('newWalkSeed is a whole number that fits the seeded streams', () => {
    expect(newWalkSeed(() => 0)).toBe(0);
    const top = newWalkSeed(() => 0.999999999);
    expect(Number.isInteger(top)).toBe(true);
    expect(top).toBeLessThan(2 ** 31);
  });

  it('the welcome back line names the place', () => {
    expect(resumeWelcome('The Woods')).toBe('Welcome back! Your trip in the Woods is right where you left it.');
    expect(resumeWelcome('Seaside')).toBe('Welcome back! Your trip in Seaside is right where you left it.');
    expect(resumeWelcome('')).toBe('Welcome back! Your trip is right where you left it.');
  });
});

describe('what a picked-up walk must not pay for twice', () => {
  it('the discovery log hands over what the walk has paid for, and takes it back', () => {
    const progression = { points: 0, addPoints(n) { this.points += n; } };
    const log = createDiscoveryLog(progression);
    log.startWalk();
    expect(log.awardOnce('mischief', 'tip-bin-1', 'tipped a bin')).toBe(4);
    log.award('friend', 'greet-Biscuit', 'greeted Biscuit');
    const paid = log.entries();
    expect(paid).toEqual([['tip-bin-1', 1], ['greet-Biscuit', 1]]);

    // the game is closed and opened: a fresh log, the walk rebuilt
    const again = createDiscoveryLog(progression);
    again.startWalk();
    again.restore(paid);
    const before = progression.points;
    expect(again.awardOnce('mischief', 'tip-bin-1', 'tipped a bin')).toBe(0);
    expect(progression.points).toBe(before);
    // a repeatable award carries on at its repeat rate, not its first-time rate
    expect(again.award('friend', 'greet-Biscuit', 'greeted Biscuit')).toBe(3);
    // and something new still pays in full
    expect(again.awardOnce('mischief', 'tip-bin-2', 'tipped a bin')).toBe(4);
  });

  it('a cat she made up with stays made up, and the scuffle ceiling does not start over', () => {
    const first = createEnemyWalkLog();
    expect(first.allowScuffle('Biscuit')).toBe(true);
    first.markForgiven('Biscuit');
    const again = createEnemyWalkLog(first.snapshot());
    expect(again.wasForgiven('Biscuit')).toBe(true);
    expect(again.allowScuffle('Biscuit')).toBe(false);
    expect(again.scuffleCount()).toBe(1);
    expect(createEnemyWalkLog(null).scuffleCount()).toBe(0);
    expect(createEnemyWalkLog({ scuffled: 'x', forgiven: [1, null] }).snapshot()).toEqual({ scuffled: [], forgiven: [] });
  });

  it('the goals come back as the ones she had, even when the stream rolls others', () => {
    // The rebuilt walk rolled three different goals (its stream shifted).
    const rolled = createGoals(mulberry32(99), null);
    const kept = rolled.goals; // the array note() closes over
    const want = GOAL_POOL.filter((g) => !rolled.goals.some((r) => r.id === g.id)).slice(0, 3);
    expect(want).toHaveLength(3);
    restoreGoals(rolled, [
      { id: want[0].id, progress: want[0].target, done: true },
      { id: want[1].id, progress: 0, done: false },
      { id: want[2].id, progress: 0, done: false },
    ], GOAL_POOL);
    expect(rolled.goals).toBe(kept);
    expect(rolled.goals.map((g) => g.id)).toEqual(want.map((g) => g.id));
    expect(rolled.goals[0]).toMatchObject({ done: true, progress: want[0].target, text: want[0].text });
    // a finished goal does not pay again; an unfinished one still counts
    expect(rolled.note(want[0].type).completed).toBeUndefined();
    const step = rolled.note(want[1].type);
    expect(rolled.goals[1].progress).toBe(1);
    expect(step.completed === undefined || step.completed.id === want[1].id).toBe(true);
  });

  it('a note whose goals are not all known falls back to matching the rolled ones', () => {
    const rolled = createGoals(mulberry32(7), null);
    const ids = rolled.goals.map((g) => g.id);
    restoreGoals(rolled, [{ id: ids[0], progress: 1, done: false }, { id: 'gone-goal', progress: 1, done: false }, { id: ids[2], progress: 0, done: false }], GOAL_POOL);
    expect(rolled.goals.map((g) => g.id)).toEqual(ids);
  });
});

// 2026-11-15, guided first walk (design section 8): the note carries the
// guide's step, so a guided walk picked up again carries on from that step.
describe('the guided walk in the note', () => {
  const readG = (storage) => readResume(storage, { now: NOW + 60_000, areaIds: AREAS });
  const lesson = (over = {}) => ({
    kind: 'first', skipped: false, gift: 0, stray: { name: 'Biscuit' },
    tutorial: { snapshot: () => ({ step: 4, did: { moved: true, hello: true, fish: true, treasure: false, pounce: true } }) },
    heldGoals: { goals: [{ id: 'collect', progress: 1, done: false, target: 2 }] },
    ...over,
  });

  it('a walk with no lesson has no guide key at all', () => {
    expect(Object.hasOwn(snap(), 'guide')).toBe(false);
    expect(Object.hasOwn(snap({ lesson: { kind: 'camp' } }), 'guide')).toBe(false);
  });

  it('carries the step, what was done, the guide\'s name and the gift, and reads them back', () => {
    const note = snap({ areaId: 'neighborhood', goals: null, lesson: lesson({ gift: 20 }) });
    expect(note.guide).toEqual({ step: 4, did: { moved: true, hello: true, fish: true, treasure: false, pounce: true }, name: 'Biscuit', gift: 20 });
    // the goals a lesson holds aside are the walk's all the same
    expect(note.goals).toEqual([{ id: 'collect', progress: 1, done: false }]);
    const storage = memStorage();
    writeResume(storage, note);
    expect(readG(storage).data.guide).toEqual(note.guide);
  });

  it('a skipped lesson leaves nothing to carry on', () => {
    expect(Object.hasOwn(snap({ lesson: lesson({ skipped: true }) }), 'guide')).toBe(false);
  });

  it('junk in the note is cleaned or dropped', () => {
    const storage = memStorage();
    const base = snap({ areaId: 'neighborhood' });
    writeResume(storage, { ...base, guide: { step: 3, did: { hello: 'yes', fish: true, extra: 1 }, name: 'x'.repeat(99), gift: 5000 } });
    expect(readG(storage).data.guide).toEqual({ step: 3, did: { moved: false, hello: false, fish: true, treasure: false, pounce: false }, name: 'x'.repeat(24), gift: 0 });
    for (const junk of [{ step: 0 }, { step: 99 }, { step: '3' }, 'guide', 7, []]) {
      writeResume(storage, { ...base, guide: junk });
      expect(Object.hasOwn(readG(storage).data, 'guide'), JSON.stringify(junk)).toBe(false);
    }
  });
});

describe('a seed for a clear day', () => {
  it('tries seeds until the walk\'s own weather roll says clear', () => {
    const rolls = [];
    let n = 0;
    const rand = () => { n += 1; return n / 100; };
    const seed = newClearSeed((s) => { rolls.push(s); return rolls.length === 4; }, rand);
    expect(rolls).toHaveLength(4);
    expect(seed).toBe(rolls[3]);
  });

  it('with the real roll: the first draw of the seed\'s stream is clear weather', async () => {
    const { rollWeather } = await import('../src/weather.js');
    const { mulberry32 } = await import('../src/rng.js');
    const clear = (s) => rollWeather(mulberry32(s)) === 'clear';
    const r = mulberry32(77);
    for (let i = 0; i < 40; i++) expect(clear(newClearSeed(clear, r))).toBe(true);
  });

  it('gives up after its tries rather than loop for ever', () => {
    let asked = 0;
    const seed = newClearSeed(() => { asked += 1; return false; }, Math.random, 5);
    expect(asked).toBe(5);
    expect(Number.isInteger(seed)).toBe(true);
  });

  it('walk.js rolls the weather first off the walk\'s stream, so the seed\'s first draw is the weather', async () => {
    const { readFileSync } = await import('node:fs');
    const src = readSource('src/game/walk.js').replace(/\/\/.*$/gm, '');
    const made = src.indexOf('const walkRng = mulberry32(roomSeed ?? soloSeed);');
    const rolled = src.indexOf('rollWeather(walkRng)');
    expect(made).toBeGreaterThan(0);
    expect(rolled).toBeGreaterThan(made);
    expect(src.slice(made + 10, rolled)).not.toMatch(/walkRng\(\)|\(walkRng[,)]/); // nothing draws in between
  });
});

// 2026-11-29, place jobs (Task 12): a walk with a job running resumes at the same job and step.
describe('the place job in the note', () => {
  const job = (over = {}) => ({ active: true, snapshot: () => ({ id: 'farm-hen', index: 2, state: { found: [0, 1], n: 3 } }), ...over });
  const readJ = (note) => { const storage = memStorage(); writeResume(storage, note); return readResume(storage, { now: NOW + 60_000, areaIds: AREAS })?.data; };

  it('a running job is in the note and reads back', () => {
    const note = snap({ job: job() });
    expect(note.job).toEqual({ id: 'farm-hen', index: 2, state: { found: [0, 1], n: 3 } });
    expect(readJ(note).job).toEqual(note.job);
  });

  it('no job, or a job left unfinished, leaves no key', () => {
    expect(Object.hasOwn(snap(), 'job')).toBe(false);
    expect(Object.hasOwn(snap({ job: job({ active: false, done: false }) }), 'job')).toBe(false);
  });

  it('a finished job (in its ending or its finish box) is saved as { id, done: true } and reads back that way', () => {
    const finished = job({ active: false, done: true, snapshot: () => ({ id: 'farm-hen', done: true }) });
    const note = snap({ job: finished });
    expect(note.job).toEqual({ id: 'farm-hen', done: true });
    expect(readJ(note).job).toEqual({ id: 'farm-hen', done: true });
    expect(readJ({ ...snap(), job: { id: 'Bad Id', done: true } })).toBeTruthy();
    expect(Object.hasOwn(readJ({ ...snap(), job: { id: 'Bad Id', done: true } }), 'job')).toBe(false);
  });

  it('junk in the job field gives no job and the walk still resumes', () => {
    const base = snap();
    for (const bad of ['x', 7, [], { id: 'Bad Id', index: 1, state: {} }, { id: 'farm-hen', index: 5, state: {} }, { id: 'farm-hen', index: 1.5, state: {} }, { id: 'farm-' + 'x'.repeat(30), index: 0, state: {} }]) {
      const data = readJ({ ...base, job: bad });
      expect(data).toBeTruthy();
      expect(Object.hasOwn(data, 'job')).toBe(false);
    }
  });

  it('the reader keeps only numbers, booleans, short strings and short lists of those', () => {
    const state = { n: 2, ok: true, s: 'abc', long: 'x'.repeat(40), nan: null, big: [1, 2, 3, 4, 5, 6, 7, 8, 9], mixed: [1, {}], obj: { a: 1 }, ok2: [1, 'a', false] };
    const data = readJ({ ...snap(), job: { id: 'farm-hen', index: 0, state } });
    expect(data.job.state).toEqual({ n: 2, ok: true, s: 'abc', ok2: [1, 'a', false] });
    expect(readJ({ ...snap(), job: { id: 'farm-hen', index: 0, state: 'junk' } }).job).toEqual({ id: 'farm-hen', index: 0, state: {} });
  });
});
