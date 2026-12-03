// Light the Lights: the pure rules (src/holidaylights.js), the save map (sanitiser, merge, recordWinterSparks) and the walk's
// per-walk cap (src/game/winterlights.js).
import { describe, it, expect } from 'vitest';
import { memoryStorage } from './helpers/storage.js';
import { withOffWords } from './helpers/offwords.js';

const L = await import('../src/holidaylights.js');
const { createProgression, sanitizeSave } = await import('../src/progression.js');
const { sanitizeHolidayFinds, mergeHolidayFinds } = await import('../src/foundwear/holidaywear.js');
const { MERGE_RULES } = await import('../src/catmerge.js');
const { createDiscoveryLog } = await import('../src/discoveries.js');
const W = await import('../src/game/winterlights.js');
const { phrase } = await import('../src/clanphrases.js');
const { setHolidayOverride } = await import('../src/holidays.js');

const D = (m, d, y = 2026) => new Date(y, m - 1, d, 12);
setHolidayOverride(null);
const DEC = D(12, 10);

describe('sparkKind', () => {
  it('counts the jobs, the errands of the day, a first quest and the race', () => {
    for (const type of ['farmjob', 'marketjob', 'lighthousejob', 'greenhousejob', 'placejob', 'fairgame', 'reefjob', 'moonjob', 'cavejob', 'deepjob', 'snowjob', 'treejob', 'junglejob']) {
      expect(L.sparkKind({ type, key: 'k', repeat: false })).toBe(type);
    }
    expect(L.sparkKind({ type: 'quest', key: 'q', repeat: false })).toBe('quest');
    expect(L.sparkKind({ type: 'goal', key: 'race-done', repeat: false })).toBe('race');
  });
  it('gives null for a repeat quest, moments, other goals and everything else', () => {
    expect(L.sparkKind({ type: 'quest', key: 'q', repeat: true })).toBeNull();
    for (const type of ['moment', 'goal', 'critter', 'treasure', 'jackpot', 'placejobfirst']) expect(L.sparkKind({ type, key: 'goal-x', repeat: false })).toBeNull();
    expect(L.sparkKind(undefined)).toBeNull();
  });
  it('every counted type is a real award type', async () => {
    const { AWARDS } = await import('../src/discoveries.js');
    for (const k of L.SPARK_KINDS) if (!['quest', 'race', 'story', 'find'].includes(k)) expect(Object.hasOwn(AWARDS, k), k).toBe(true);
  });
});

describe('thirds, places and pieces', () => {
  it('litThirds reads 0..3 and ignores junk', () => {
    expect(L.litThirds({ park: 2 }, 'park')).toBe(2);
    expect(L.litThirds({ park: 9 }, 'park')).toBe(3);
    expect(L.litThirds({ park: 2 }, 'farm')).toBe(0);
    expect(L.litThirds(undefined, 'park')).toBe(0);
    expect(L.litThirds({ park: 'x' }, 'park')).toBe(0);
    expect(L.litThirds({ park: 1.5 }, 'park')).toBe(0);
  });
  it('pieces come at 1, 3, 6 and 10 places fully lit (a part-lit place does not count)', () => {
    const lit = (n, part = 0) => ({ ...Object.fromEntries([...Array(n).keys()].map((i) => [`p${i}`, 3])), ...(part ? { part: 2 } : {}) });
    expect(L.piecesDue(lit(0, 1))).toEqual([]);
    expect(L.piecesDue(lit(1))).toEqual([0]);
    expect(L.piecesDue(lit(2))).toEqual([0]);
    expect(L.piecesDue(lit(3))).toEqual([0, 1]);
    expect(L.piecesDue(lit(5))).toEqual([0, 1]);
    expect(L.piecesDue(lit(6))).toEqual([0, 1, 2]);
    expect(L.piecesDue(lit(9))).toEqual([0, 1, 2]);
    expect(L.piecesDue(lit(10))).toEqual([0, 1, 2, 3]);
    expect(L.placesFullyLit(lit(4, 1))).toBe(4);
    expect(L.PIECE_AT).toEqual([1, 3, 6, 10]);
  });
  it('applySparks stops at three a place and says when it made the place full', () => {
    expect(L.applySparks({}, 'park', 2)).toEqual({ map: { park: 2 }, lit: 2, full: false });
    expect(L.applySparks({ park: 2 }, 'park', 3)).toEqual({ map: { park: 3 }, lit: 1, full: true });
    expect(L.applySparks({ park: 3 }, 'park', 3).lit).toBe(0);
    expect(L.applySparks({}, 'park', -4).lit).toBe(0);
  });
});

describe('the save map', () => {
  const known = new Set(['park', 'farm', 'den']);
  it('a winter key holds a map, each place cut to 0..3, unknown places dropped; a count is dropped', () => {
    expect(sanitizeHolidayFinds({ winter2026: { park: 9, farm: 2, nowhere: 3, den: 0, ['__proto__']: 3 } }, known)).toEqual({ winter2026: { park: 3, farm: 2 } });
    expect(sanitizeHolidayFinds({ winter2026: 2 }, known)).toEqual({});
    expect(sanitizeHolidayFinds({ winter2026: { park: -1, farm: 'x', den: 1.5 } }, known)).toEqual({});
    expect(sanitizeHolidayFinds({ winter2026: [3] }, known)).toEqual({});
    expect(sanitizeHolidayFinds({ winter2026: { park: 2 }, winter20x6: { park: 2 } }, known)).toEqual({ winter2026: { park: 2 } });
  });
  it('christmas and hanukkah keep a count capped at 3, and are not maps', () => {
    expect(sanitizeHolidayFinds({ christmas2026: 99, hanukkah2026: 2, christmas2027: { park: 3 } }, known)).toEqual({ christmas2026: 3, hanukkah2026: 2 });
  });
  it('a merge takes the larger count per place and per key', () => {
    expect(mergeHolidayFinds({ winter2026: { park: 1, farm: 3 }, christmas2026: 1 }, { winter2026: { park: 2, den: 1 }, christmas2026: 2 }, known))
      .toEqual({ winter2026: { park: 2, farm: 3, den: 1 }, christmas2026: 2 });
  });
  it('the cloud merge rule takes the larger of each place, and the sanitiser caps it', () => {
    const out = MERGE_RULES.holidayFinds({ L: { holidayFinds: { winter2026: { park: 1 }, christmas2026: 1 } }, C: { holidayFinds: { winter2026: { park: 2, farm: 1 }, christmas2026: 3 } } });
    expect(out).toEqual({ winter2026: { park: 2, farm: 1 }, christmas2026: 3 });
  });
  it('sanitizeSave keeps a winter map and a hostile one is cut', () => {
    const base = JSON.parse(JSON.stringify(createProgression(memoryStorage()).state));
    const s = sanitizeSave({ ...base, holidayFinds: { winter2026: { park: 7, zzz: 3 }, christmas2026: 8 } });
    expect(s.holidayFinds).toEqual({ winter2026: { park: 3 }, christmas2026: 3 });
  });
});

describe('recordWinterSparks', () => {
  it('lights thirds in the window, earns the Lantern Charm on the first full place, and saves', () => {
    const storage = memoryStorage();
    const p = createProgression(storage);
    expect(p.recordWinterSparks('park', 2, DEC)).toEqual({ lit: 2, newPieces: [], full: false });
    expect(p.state.holidayFinds.winter2026).toEqual({ park: 2 });
    expect(p.recordWinterSparks('park', 3, DEC)).toEqual({ lit: 1, newPieces: [0], full: true });
    expect(p.state.unlocked.accessories).toContain('lanterncharm');
    expect(p.recordWinterSparks('park', 3, DEC)).toEqual({ lit: 0, newPieces: [], full: false });
    expect(createProgression(storage).state.holidayFinds.winter2026).toEqual({ park: 3 });
  });
  it('earns the Snow Cap with three places lit, and nothing outside the window or for an unknown place', () => {
    const p = createProgression(memoryStorage());
    for (const a of ['park', 'farm', 'den']) p.recordWinterSparks(a, 3, DEC);
    expect(p.state.unlocked.accessories).toContain('snowcap');
    expect(p.recordWinterSparks('nowhere', 3, DEC).lit).toBe(0);
    expect(p.recordWinterSparks('market', 3, D(3, 5)).lit).toBe(0);
    expect(p.recordWinterSparks('market', 0, DEC).lit).toBe(0);
    expect(p.state.holidayFinds.winter2026.market).toBeUndefined();
  });
  it('a new year starts dark again', () => {
    const p = createProgression(memoryStorage());
    p.recordWinterSparks('park', 3, D(12, 10, 2026));
    expect(p.recordWinterSparks('park', 1, D(12, 10, 2027)).lit).toBe(1);
    expect(p.state.holidayFinds.winter2027).toEqual({ park: 1 });
  });
});

describe('a walk counts at most three sparks, each kind once, and keeps them over a resume', () => {
  const walk = (storage = memoryStorage()) => {
    const progression = createProgression(storage);
    const log = createDiscoveryLog(progression);
    log.startWalk();
    return { progression, log };
  };
  const bank = (log, e) => W.markSpark(log, e);
  it('four kinds, one repeated, give three sparks', () => {
    const { progression, log } = walk();
    const t = W.startWinterLights({ areaId: 'farm', progression, log, pick: 'auto', now: DEC });
    expect(t.lit).toBe(0);
    for (const type of ['farmjob', 'farmjob', 'fairgame', 'marketjob', 'quest']) bank(log, { type, key: type, repeat: false });
    bank(log, { type: 'moment', key: 'm', repeat: false });
    expect(t.finish().lit).toBe(3);
    expect(t.finish().lit).toBe(3); // once
    expect(progression.state.holidayFinds.winter2026).toEqual({ farm: 3 });
    expect(t.lines()[0]).toBe(phrase('winter.lit', 3));
    expect(t.lines()).toHaveLength(2); // the Lantern Charm too
  });
  it('the same kind twice is one spark', () => {
    const { progression, log } = walk();
    const t = W.startWinterLights({ areaId: 'farm', progression, log, pick: 'auto', now: DEC });
    bank(log, { type: 'farmjob', key: 'a' }); bank(log, { type: 'farmjob', key: 'b' });
    expect(t.finish().lit).toBe(1);
  });
  it('a resume keeps the marks and a story step taken before the pause', () => {
    const { progression, log } = walk();
    const t = W.startWinterLights({ areaId: 'reef', progression, log, pick: 'auto', now: DEC });
    bank(log, { type: 'reefjob', key: 'x' });
    progression.state.reef.step = 2;
    const kept = log.entries();
    const log2 = createDiscoveryLog(progression); log2.startWalk(); log2.restore(kept);
    const t2 = W.startWinterLights({ areaId: 'reef', progression, log: log2, pick: 'auto', now: DEC });
    expect(t2.finish().lit).toBe(2); // the job and the story step
    expect(t).toBeTruthy();
  });
  it('a find kept is a spark kind; the lights are off outside the window and with the decor Off', () => {
    const { progression, log } = walk();
    expect(W.startWinterLights({ areaId: 'park', progression, log, pick: 'off', now: DEC })).toBeNull();
    expect(W.startWinterLights({ areaId: 'park', progression, log, pick: 'auto', now: D(3, 5) })).toBeNull();
    const t = W.startWinterLights({ areaId: 'park', progression, log, pick: 'auto', now: DEC });
    log.mark('winter-spark-find');
    expect(t.finish().lit).toBe(1);
  });
  it('winterLitFor reads the thirds, and the ripple is taken once after a place fills', () => {
    const { progression, log } = walk();
    progression.recordWinterSparks('park', 2, DEC);
    expect(W.winterLitFor(progression.state, 'park', 'auto', DEC)).toBe(2);
    expect(W.winterLitFor(progression.state, 'park', 'off', DEC)).toBeNull();
    const t = W.startWinterLights({ areaId: 'park', progression, log, pick: 'auto', now: DEC });
    bank(log, { type: 'farmjob', key: 'a' });
    expect(t.finish().full).toBe(true);
    expect(W.takeRipple('park')).toBe(true);
    expect(W.takeRipple('park')).toBe(false);
  });
});

describe('the words', () => {
  it('say one light and many lights, and read the same in the everyday set', () => {
    expect(phrase('winter.lit', 1)).toBe('✨ 1 more light is lit here');
    expect(phrase('winter.lit', 2)).toBe('✨ 2 more lights are lit here');
    expect(phrase('winter.piece', 'Snow Cap')).toContain('Snow Cap');
    withOffWords(() => { expect(phrase('winter.lit', 3)).toBe('✨ 3 more lights are lit here'); });
  });
});
