import { describe, it, expect } from 'vitest';
import {
  SEED_KINDS, SEED_PLACES, GROW_DAYS, BED_COUNT, SEEDS_MAX, emptyGarden, sanitizeGarden, mergeGarden, growthDays, stageOf, isThirsty,
  plantBed, waterBed, gatherBed, nextSeed, rollSeed, takeFind, dayAdd,
} from '../src/gardenseeds.js';
import { createProgression, sanitizeSave, CATALOG } from '../src/progression.js';
import { mergeSaves, useSaveTools } from '../src/catmerge.js';
import { mergeJobs } from '../src/jobs/jobsave.js';
import { mergeColony } from '../src/colony.js';
import { mergeUsage } from '../src/usage.js';
import { sanitizeMarks, MARK_AREAS } from '../src/marks.js';
import { CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX } from '../src/customcats.js';
import { OUTFIT_IDS, sameWear } from '../src/outfits.js';

useSaveTools({ CATALOG, sanitizeSave, mergeColony, mergeUsage, sanitizeMarks, MARK_AREAS, CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, OUTFIT_IDS, sameWear, mergeJobs });

const D0 = '2026-12-06';
const day = (n) => dayAdd(D0, n);
const withSeeds = (seeds) => ({ seeds, beds: emptyGarden().beds });

describe('the garden save entry', () => {
  it('a fresh save has no seeds and four empty beds', () => {
    expect(sanitizeSave({}).garden).toEqual({ seeds: {}, beds: [null, null, null, null] });
  });
  it('repairs anything hostile: unknown kinds, bad counts, bad dates, wrong shapes, too many beds', () => {
    const g = sanitizeGarden({
      seeds: { rose: 3.9, tulip: 5, sunflower: -2, foxglove: 'many', moonbloom: 5000, __proto__: { x: 1 } },
      beds: [
        { kind: 'rose', planted: '2026-12-01', watered: '2026-12-03' },
        { kind: 'tulip', planted: '2026-12-01', watered: '2026-12-01' },
        { kind: 'rose', planted: '2026-02-30', watered: '2026-12-01' },
        { kind: 'foxglove', planted: '2026-12-05', watered: '2026-12-01' }, // watered before planted: planted
        { kind: 'rose', planted: '2026-12-01', watered: '2026-12-01' }, // a fifth bed: dropped
      ],
    });
    expect(g.seeds).toEqual({ rose: 3, moonbloom: SEEDS_MAX });
    expect(g.beds).toHaveLength(BED_COUNT);
    expect(g.beds[0]).toEqual({ kind: 'rose', planted: '2026-12-01', watered: '2026-12-03' });
    expect(g.beds[1]).toBeNull();
    expect(g.beds[2]).toBeNull();
    expect(g.beds[3]).toEqual({ kind: 'foxglove', planted: '2026-12-05', watered: '2026-12-05' });
    for (const junk of [null, 7, 'x', [], { seeds: 4, beds: 'no' }]) expect(sanitizeGarden(junk)).toEqual(emptyGarden());
  });
  it('survives a round trip through the real save and the sanitiser', () => {
    const store = new Map();
    const p = createProgression({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) });
    p.state.garden.seeds.sunflower = 2;
    expect(p.gardenAct('plant', 1, D0)).toBe('sunflower');
    const q = createProgression({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) });
    expect(q.state.garden.beds[1]).toEqual({ kind: 'sunflower', planted: D0, watered: D0 });
    expect(q.state.garden.seeds).toEqual({ sunflower: 1 });
  });
});

describe('growth: by calendar days, never punishing', () => {
  const planted = () => { const g = withSeeds({ sunflower: 1 }); plantBed(g, 0, D0); return g; };
  it('a sunflower watered every day blooms after its days', () => {
    const g = planted();
    expect(stageOf(g.beds[0], D0)).toBe(0);
    for (let n = 1; n <= GROW_DAYS.sunflower; n++) { waterBed(g, 0, day(n)); }
    expect(stageOf(g.beds[0], day(GROW_DAYS.sunflower))).toBe(3);
  });
  it('minutes do not count: the same day twice is no growth, and watering twice in a day does nothing', () => {
    const g = planted();
    expect(waterBed(g, 0, D0)).toBe(false);
    expect(growthDays(g.beds[0], D0)).toBe(0);
  });
  it('a dry bed waits where it was and never dies, however long she is away', () => {
    const g = planted();
    waterBed(g, 0, day(1)); waterBed(g, 0, day(2));
    const before = stageOf(g.beds[0], day(2));
    for (const away of [3, 30, 400]) expect(stageOf(g.beds[0], day(away))).toBe(Math.max(before, stageOf(g.beds[0], day(3))));
    expect(g.beds[0]).not.toBeNull();
    // growth stopped at the day after the last watering
    expect(growthDays(g.beds[0], day(400))).toBe(3);
    // she comes back and waters: the dry days are forgiven and growth carries on
    expect(waterBed(g, 0, day(400))).toBe(true);
    expect(growthDays(g.beds[0], day(400))).toBe(3);
    waterBed(g, 0, day(401));
    expect(growthDays(g.beds[0], day(401))).toBe(4);
  });
  it('a bloom is never thirsty; gathering gives two seeds back and empties the bed', () => {
    const g = planted();
    for (let n = 1; n <= GROW_DAYS.sunflower; n++) waterBed(g, 0, day(n));
    const end = day(GROW_DAYS.sunflower);
    expect(isThirsty(g.beds[0], end)).toBe(false);
    expect(isThirsty(g.beds[0], day(GROW_DAYS.sunflower + 9))).toBe(false);
    expect(gatherBed(g, 0, end)).toBe('sunflower');
    expect(g.beds[0]).toBeNull();
    expect(g.seeds.sunflower).toBe(2);
    expect(gatherBed(g, 0, end)).toBeNull();
  });
  it('planting needs a seed and an empty bed, and uses the first kind she has', () => {
    const g = withSeeds({ rose: 1, foxglove: 1 });
    expect(nextSeed(g)).toBe('foxglove');
    expect(plantBed(g, 0, D0)).toBe('foxglove');
    expect(plantBed(g, 0, D0)).toBeNull(); // taken
    expect(plantBed(g, 9, D0)).toBeNull();
    expect(plantBed(g, 1, D0)).toBe('rose');
    expect(plantBed(g, 2, D0)).toBeNull(); // no seeds left
  });
});

describe('merging two devices', () => {
  it('keeps the most seeds of each kind and the bed that is further along; a planted bed beats an empty one', () => {
    const a = withSeeds({ rose: 1, sunflower: 4 });
    const b = withSeeds({ rose: 3 });
    a.beds[0] = { kind: 'rose', planted: D0, watered: day(2) };
    b.beds[0] = { kind: 'rose', planted: D0, watered: day(1) };
    b.beds[1] = { kind: 'foxglove', planted: D0, watered: D0 };
    const m = mergeGarden(a, b);
    expect(m.seeds).toEqual({ rose: 3, sunflower: 4 });
    expect(m.beds[0].watered).toBe(day(2));
    expect(m.beds[1].kind).toBe('foxglove');
    expect(mergeGarden(b, a)).toEqual(m); // the same either way round
    expect(mergeGarden(a, a)).toEqual(a);
  });
  it('keeps the larger growth span when one device forgave dry days and the other did not', () => {
    // iPad watered days 0-4 (5 days); a phone last synced on day 0 treated 1-4 as dry, moved planted on, and watered day 5.
    const ipad = withSeeds({}); ipad.beds[0] = { kind: 'rose', planted: D0, watered: day(4) };
    const phone = withSeeds({}); phone.beds[0] = { kind: 'rose', planted: day(4), watered: day(5) };
    const m = mergeGarden(ipad, phone);
    expect(growthDays(m.beds[0], day(5))).toBeGreaterThanOrEqual(growthDays(ipad.beds[0], day(5))); // not the 1 day the later date alone gave
    expect(m.beds[0].watered).toBe(day(5));
    expect(mergeGarden(phone, ipad)).toEqual(m);
  });
  it('a bloom gathered on one device stays gathered after a sync, and a planted seed stays planted (three-way)', () => {
    const base = withSeeds({ rose: 1 }); base.beds[0] = { kind: 'sunflower', planted: D0, watered: day(3) }; base.beds[1] = null;
    const gathered = withSeeds({ rose: 1, sunflower: 2 }); // bloomed bed 0 gathered: +2 seeds
    const planted = withSeeds({}); planted.beds[0] = base.beds[0]; planted.beds[1] = { kind: 'rose', planted: day(4), watered: day(4) }; // used the rose seed
    const same = JSON.parse(JSON.stringify(base));
    let m = mergeGarden(gathered, same, base);
    expect(m.beds[0]).toBeNull();
    expect(m.seeds).toEqual({ rose: 1, sunflower: 2 });
    expect(mergeGarden(same, gathered, base)).toEqual(m);
    m = mergeGarden(planted, same, base);
    expect(m.beds[1].kind).toBe('rose');
    expect(m.seeds).toEqual({}); // the planted seed does not come back
    m = mergeGarden(gathered, planted, base); // both did something: nothing either side grew is lost
    expect(m.beds[0]).toBeNull();
    expect(m.beds[1].kind).toBe('rose');
    expect(m.seeds).toEqual({ sunflower: 2 });
  });
  it('never drops a bed that only one side has, and gives back a seed planted on both devices', () => {
    const base = withSeeds({ rose: 2 });
    const a = withSeeds({ rose: 1 }); a.beds[2] = { kind: 'rose', planted: D0, watered: D0 };
    const b = withSeeds({ rose: 1 }); b.beds[2] = { kind: 'rose', planted: D0, watered: D0 };
    b.beds[3] = { kind: 'moonbloom', planted: D0, watered: D0 };
    const m = mergeGarden(a, b, base);
    expect(m.beds[2].kind).toBe('rose');
    expect(m.beds[3].kind).toBe('moonbloom');
    expect(m.seeds.rose).toBe(1); // 2 - 1 - 1 + 1
    expect(mergeGarden(a, withSeeds({ rose: 2 }), null).beds[2].kind).toBe('rose'); // no base: the plant is kept
  });
  it('the save merge uses the base the device kept', () => {
    const base = sanitizeSave({ garden: { seeds: {}, beds: [{ kind: 'rose', planted: D0, watered: D0 }] } });
    const local = sanitizeSave({ garden: { seeds: { rose: 2 }, beds: [null] } });
    const cloud = sanitizeSave({ garden: base.garden });
    const { save } = mergeSaves({ local, cloud, base: { garden: base.garden } });
    expect(save.garden.beds[0]).toBeNull();
    expect(save.garden.seeds).toEqual({ rose: 2 });
  });
});

describe('dates ahead of the device', () => {
  it('holds a bed date more than a day ahead at the limit instead of leaving it stuck, and keeps the bed', () => {
    const g = sanitizeGarden({ seeds: {}, beds: [{ kind: 'rose', planted: '2999-01-01', watered: '2999-02-02' }, { kind: 'rose', planted: day(1), watered: day(1) }] }, D0);
    expect(g.beds[0]).toEqual({ kind: 'rose', planted: day(1), watered: day(1) });
    expect(g.beds[1]).toEqual({ kind: 'rose', planted: day(1), watered: day(1) }); // a day ahead is allowed
    expect(sanitizeGarden({ seeds: {}, beds: [{ kind: 'rose', planted: D0, watered: day(30) }] }, D0).beds[0].watered).toBe(day(1));
    expect(growthDays(g.beds[0], day(3))).toBeLessThanOrEqual(3);
  });
});

describe('merging two devices (the save)', () => {
  it('the save merge carries it', () => {
    const local = sanitizeSave({ garden: withSeeds({ rose: 1 }) });
    const cloud = sanitizeSave({ garden: { seeds: { moonbloom: 2 }, beds: [{ kind: 'rose', planted: D0, watered: D0 }] } });
    const { save } = mergeSaves({ local, cloud });
    expect(save.garden.seeds).toEqual({ rose: 1, moonbloom: 2 });
    expect(save.garden.beds[0].kind).toBe('rose');
  });
});

describe('seed packets found on walks', () => {
  it('only outdoors, about one walk in three, the same answer for the same walk', () => {
    expect(rollSeed('den', D0, 1)).toBeNull();
    expect(rollSeed('garden', D0, 1)).toBeNull();
    expect(rollSeed('house', D0, 1)).toBeNull();
    let found = 0; const n = 600; const kinds = new Set();
    for (let i = 0; i < n; i++) {
      const place = SEED_PLACES[i % SEED_PLACES.length];
      const k = rollSeed(place, day(i % 40), i);
      expect(rollSeed(place, day(i % 40), i)).toBe(k);
      if (k) { found++; kinds.add(k); expect(SEED_KINDS).toContain(k); }
    }
    expect(found / n).toBeGreaterThan(0.25);
    expect(found / n).toBeLessThan(0.42);
    expect(kinds.size).toBe(SEED_KINDS.length);
  });
  it('a completed outdoor walk can add a packet, told once, and an indoor one never does', () => {
    const p = createProgression({ getItem: () => null, setItem() {} });
    let told = 0;
    for (let i = 0; i < 40; i++) { p.completeWalk('park'); const l = p.takeSeedFind(); expect(p.takeSeedFind()).toEqual([]); if (l.length) { told++; expect(l[0]).toMatch(/seed packet/); } }
    expect(told).toBeGreaterThan(5);
    expect(Object.values(p.state.garden.seeds).reduce((a, b) => a + b, 0)).toBe(told);
    const before = JSON.stringify(p.state.garden);
    for (let i = 0; i < 40; i++) { p.completeWalk('den'); p.completeWalk('garden', { countArea: true }); }
    expect(JSON.stringify(p.state.garden)).toBe(before);
    expect(takeFind(emptyGarden(), null)).toBeNull();
  });
});
