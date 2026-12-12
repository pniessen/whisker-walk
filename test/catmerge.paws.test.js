// Paws when two devices merge (Opus audit 2026-12-09): a thing both devices bought since the last sync is
// owned once, so its price is given back once, for every kind of paid thing in the save (catmerge.js PAID).
// Also: visitPrizesSeen merges as a maximum, applyMerged keeps its undo copy or does nothing, and the
// walk summary counts only paws earned.
import { describe, it, expect } from 'vitest';
import { mergeSaves, trimBase, useSaveTools } from '../src/catmerge.js';
import { mergeJobs } from '../src/jobs/jobsave.js';
import { sanitizeSave, CATALOG, createProgression } from '../src/progression.js';
import { memoryStorage } from './helpers/storage.js';
import { mergeColony } from '../src/colony.js';
import { mergeUsage } from '../src/usage.js';
import { sanitizeMarks, MARK_AREAS } from '../src/marks.js';
import { CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, MORE_SLOTS_PRICE } from '../src/customcats.js';
import { OUTFIT_IDS, sameWear } from '../src/outfits.js';
import { DEN_ITEMS } from '../src/den.js';
import { moveById } from '../src/fightmoves.js';
import { readSource } from './helpers/readsrc.js';
import { readdirSync } from 'node:fs';

useSaveTools({ CATALOG, sanitizeSave, mergeColony, mergeUsage, sanitizeMarks, MARK_AREAS, CUSTOM_IDS, CUSTOM_BASE, CUSTOM_MAX, OUTFIT_IDS, sameWear, mergeJobs });

const copy = (v) => JSON.parse(JSON.stringify(v));
// One cat on two devices: both start from the same synced save with `points` paws, then each runs `buy` on its own.
function twoDevices(points, buy) {
  const start = createProgression(memoryStorage());
  start.state.points = points;
  const base = trimBase(copy(start.state));
  const sides = [0, 1].map(() => {
    const p = createProgression(memoryStorage({ 'whisker-walk-save': JSON.stringify(start.state) }));
    expect(p.state.points).toBe(points);
    expect(buy(p)).toBe(true);
    return copy(p.state);
  });
  return mergeSaves({ local: sides[0], cloud: sides[1], base }).save;
}

describe('a thing both devices bought is paid for once', () => {
  it('den furniture: the Donut Bed', () => {
    expect(DEN_ITEMS.bed.price).toBe(25);
    const save = twoDevices(100, (p) => p.buyDenItem('bed'));
    expect(save.den.owned).toContain('bed');
    expect(save.points).toBe(75);
  });
  it('a den style pack row (?denpacks=1) both devices bought since the base is refunded once', () => {
    // (the pack rows are in DEN_ITEMS, so the den key's PAID line covers them; the 60 is the cabin wall's price)
    const base = trimBase(copy(sanitizeSave({ version: 4, points: 100, den: { owned: [], placed: {} } })));
    const side = (points, owned) => copy(sanitizeSave({ version: 4, points, den: { owned, placed: {} } }));
    const both = mergeSaves({ local: side(40, ['cabwall']), cloud: side(40, ['cabwall']), base }).save;
    expect(both.den.owned).toEqual(['cabwall']);
    expect(both.points).toBe(40); // 40 + 40 - 100, plus the refund of 60
    const one = mergeSaves({ local: side(40, ['cabwall']), cloud: side(100, []), base }).save;
    expect(one.points).toBe(40); // bought on one side only: no refund, and nothing taken twice
  });
  it('the extra cat slots', () => {
    expect(MORE_SLOTS_PRICE).toBe(30);
    const save = twoDevices(100, (p) => p.buyMoreSlots());
    expect(save.moreCatSlots).toBe(true);
    expect(save.points).toBe(70);
  });
  it('a fight move', () => {
    expect(moveById('rearUpSwat')?.price).toBe(300);
    const save = twoDevices(500, (p) => p.buyMove('rearUpSwat'));
    expect(save.fightMoves).toContain('rearUpSwat');
    expect(save.points).toBe(200);
  });
  it('a move both devices earned by winning fights (not bought) gives no paws back', () => {
    const b = sanitizeSave({ version: 4, points: 100, fightsWon: 2 });
    const side = sanitizeSave({ version: 4, points: 100, fightsWon: 3 });
    expect(side.fightMoves).toContain('rearUpSwat');
    expect(b.fightMoves).not.toContain('rearUpSwat');
    expect(mergeSaves({ local: copy(side), cloud: copy(side), base: trimBase(b) }).save.points).toBe(100);
  });
  it('a thing only one device bought is charged once, and one the base already had gives nothing back', () => {
    const start = createProgression(memoryStorage());
    start.state.points = 100;
    const base = trimBase(copy(start.state));
    const a = createProgression(memoryStorage({ 'whisker-walk-save': JSON.stringify(start.state) }));
    expect(a.buyDenItem('bed')).toBe(true);
    expect(mergeSaves({ local: copy(a.state), cloud: copy(start.state), base }).save.points).toBe(75);
    // both owned it already at the last sync: nothing was paid since, nothing comes back
    const had = trimBase(copy(a.state));
    expect(mergeSaves({ local: copy(a.state), cloud: copy(a.state), base: had }).save.points).toBe(75);
  });
  it('a base from before slots and moves were kept gives nothing back for them (it cannot tell when they were bought)', () => {
    const p = createProgression(memoryStorage());
    p.state.points = 600;
    expect(p.buyMoreSlots()).toBe(true);
    expect(p.buyMove('rearUpSwat')).toBe(true);
    const base = trimBase({ ...copy(p.state), points: 600 });
    delete base.moreCatSlots;
    delete base.fightMoves;
    const side = { ...copy(p.state), points: 270 + 400 }; // each side then earned 400
    expect(mergeSaves({ local: side, cloud: copy(side), base }).save.points).toBe(670 + 670 - 600); // no 330 given back
    // with the keys kept, the same merge gives the slots and the move back once
    expect(mergeSaves({ local: side, cloud: copy(side), base: { ...base, moreCatSlots: false, fightMoves: [] } }).save.points).toBe(670 + 670 - 600 + 330);
  });
  // Every place that takes paws for something kept in the save is one of the kinds balance() knows (PAID in catmerge.js).
  // A new one fails here until it has its line there.
  it('every purchase in the game is a kind the merge refunds', () => {
    // src/progshop.js: the shop (unlocked) and deductPoints (a walk's hiss or treat: nothing kept); progcats.js: den
    // pieces and slots; progfights.js: moves; denwishrules.js: wishes and feasts.
    const files = readdirSync('src', { recursive: true }).map(String).filter((f) => f.endsWith('.js') && /\.points -= /.test(readSource(`src/${f}`)));
    expect(files.map((f) => f.replaceAll('\\', '/')).sort()).toEqual(['denwishrules.js', 'progcats.js', 'progfights.js', 'progshop.js']);
    const merge = readSource('src/catmerge.js');
    for (const kind of ["key: 'unlocked'", "key: 'den'", "key: 'moreCatSlots'", "key: 'fightMoves'", 'wishRefund(']) expect(merge.includes(kind), kind).toBe(true);
  });
});

describe('visitPrizesSeen is a maximum, not a running count', () => {
  it('both devices saw the same prizes: the merge has seen them once', () => {
    const b = sanitizeSave({ version: 4, visits: 12, visitPrizesSeen: 10 });
    const side = sanitizeSave({ version: 4, visits: 21, visitPrizesSeen: 20 });
    const save = mergeSaves({ local: copy(side), cloud: copy(side), base: trimBase(b) }).save;
    expect(save.visitPrizesSeen).toBe(20);
  });
});

describe('applyMerged: no undo copy, no merge', () => {
  it('when the .before-merge copy cannot be written, the save is left as it was', () => {
    const inner = memoryStorage({}, { removeItem: true, expose: 'm' });
    const storage = { ...inner, setItem: (k, v) => { if (k === 'whisker-walk-save.before-merge') throw new Error('quota'); inner.setItem(k, v); } };
    const p = createProgression(storage);
    p.setPetName('Pip');
    const was = inner.m.get('whisker-walk-save');
    expect(was).toBeTruthy();
    const merged = mergeSaves({ local: copy(p.state), cloud: sanitizeSave({ version: 4, lifetimePoints: 500 }) }).save;
    expect(p.applyMerged(merged)).toBe(false);
    expect(inner.m.get('whisker-walk-save')).toBe(was);
    expect(p.state.lifetimePoints).toBe(0);
  });
});
