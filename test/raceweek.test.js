// "Your best this week" (src/raceweek.js, ?raceweek=1): the week on the local clock, the record, the once-a-week
// prize and the two places she reads it.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { WEEK_KEY, WEEK_PRIZE, weekOf, noteWeekTime } from '../src/raceweek.js';
import { weekCard, raceResult, raceWeekOn, setRaceWeek, loadRaceWeek } from '../src/raceweekhook.js';
import { classify } from '../src/savekeys.js';
import { memoryStorage } from './helpers/storage.js';

const MON = new Date(2026, 11, 7, 0, 5); // Monday 7 December, just after midnight, local
const SUN = new Date(2026, 11, 13, 23, 55);
const NEXT = new Date(2026, 11, 14, 0, 5);

describe('the week', () => {
  it('runs Monday to Sunday on the local clock, across a month and a year end', () => {
    expect(weekOf(MON)).toBe('2026-12-07');
    expect(weekOf(SUN)).toBe('2026-12-07');
    expect(weekOf(NEXT)).toBe('2026-12-14');
    expect(weekOf(new Date(2027, 0, 3, 12))).toBe('2026-12-28');
  });
});

describe('the record and the prize', () => {
  it('pays once a week, the first time she beats her own time', () => {
    const s = memoryStorage();
    expect(noteWeekTime('park', 30000, MON, s)).toEqual({ before: null, best: 30000, beat: false, prize: 0 });
    expect(noteWeekTime('park', 31000, MON, s)).toMatchObject({ best: 30000, beat: false, prize: 0 });
    expect(noteWeekTime('park', 28000, SUN, s)).toMatchObject({ best: 28000, beat: true, prize: WEEK_PRIZE });
    expect(noteWeekTime('park', 27000, SUN, s)).toMatchObject({ best: 27000, beat: true, prize: 0 });
  });
  it('a new week starts again, prize and all', () => {
    const s = memoryStorage();
    noteWeekTime('park', 30000, MON, s);
    noteWeekTime('park', 29000, MON, s);
    expect(noteWeekTime('park', 40000, NEXT, s)).toMatchObject({ before: null, beat: false, prize: 0 });
    expect(noteWeekTime('park', 39000, NEXT, s)).toMatchObject({ beat: true, prize: WEEK_PRIZE });
  });
  it('keeps each place apart, with one prize across them', () => {
    const s = memoryStorage();
    noteWeekTime('park', 20000, MON, s);
    expect(noteWeekTime('docks', 15000, MON, s)).toMatchObject({ before: null, beat: false });
    expect(noteWeekTime('docks', 14000, MON, s).prize).toBe(WEEK_PRIZE);
    expect(noteWeekTime('park', 19000, MON, s)).toMatchObject({ beat: true, prize: 0 });
  });
  it('a gain too small to be shown is not a new best', () => {
    const s = memoryStorage();
    noteWeekTime('park', 30020, MON, s);
    expect(noteWeekTime('park', 29980, MON, s)).toMatchObject({ beat: false, prize: 0 });
  });
  it('a broken or odd record reads as empty', () => {
    for (const raw of ['nonsense', '7', JSON.stringify({ week: '2026-12-07', best: { park: -1, __x: 5, docks: 'x' } })]) {
      const s = memoryStorage();
      s.setItem(WEEK_KEY, raw);
      expect(noteWeekTime('park', 30000, MON, s)).toMatchObject({ before: null, prize: 0 });
    }
  });
  it('no prize when the record cannot be written', () => {
    const s = memoryStorage();
    noteWeekTime('park', 30000, MON, s);
    s.setItem = () => { throw new Error('full'); };
    expect(noteWeekTime('park', 20000, MON, s)).toMatchObject({ beat: true, prize: 0 });
  });
  it('is the cat’s own key (one per player, cleared by a fresh cat)', () => {
    expect(classify(WEEK_KEY)).toBe('reset');
  });
});

describe('the card and the result', () => {
  let s, said, paid;
  const hud = { toast: (text, points) => said.push(points ? [text, points] : [text]) };
  const progression = { addPoints: (n) => paid.push(n) };
  const run = (timeMs, extra = {}) => raceResult(hud, { areaId: 'park', race: { timeMs, ...extra } }, progression, true);
  beforeEach(async () => { setRaceWeek(true); await loadRaceWeek(); s = memoryStorage(); said = []; paid = []; vi.stubGlobal('localStorage', s); });
  afterEach(() => { vi.unstubAllGlobals(); setRaceWeek(null); });

  it('is off by default: only today’s line, the plain card, nothing stored', async () => {
    setRaceWeek(null);
    expect(raceWeekOn()).toBe(false);
    await run(30000);
    expect(said).toEqual([['🏁 30.0s — today’s best!']]);
    expect(weekCard('E — go', {}, 'park')).toBe('E — go');
    expect(s.getItem(WEEK_KEY)).toBe(null);
  });
  it('shows the week’s best on the result and pays the paws', async () => {
    await run(30000);
    await run(28000);
    expect(said[1]).toEqual(['⭐ Your best this week: 30.0s']);
    expect(said[3]).toEqual(['⭐ You beat your best this week! 28.0s', WEEK_PRIZE]);
    expect(paid).toEqual([WEEK_PRIZE]);
  });
  it('shows the week’s best on the card once there is one', async () => {
    expect(weekCard('E — go', {}, 'park')).toBe('E — go');
    await run(30000);
    expect(weekCard('E — go', {}, 'park')).toBe('E — go · Your best this week: 30.0s');
    expect(weekCard('E — go', {}, 'docks')).toBe('E — go');
  });
  it('an errand’s race is not the daily race', async () => {
    await run(30000, { pay: () => 0 });
    expect(said).toHaveLength(1);
    expect(s.getItem(WEEK_KEY)).toBe(null);
  });
});
