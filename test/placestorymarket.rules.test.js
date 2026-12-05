// The Market story's swap rules (src/placestory/market/rules.js), pure: both routes, the lost-things basket, the two boards,
// the lunch change, the repair after a two-device merge, and that no order of actions leaves it unfinishable.
import { describe, it, expect } from 'vitest';
import { FLAG, ITEMS, STALL_IDS, codeOf, idOf, readState, slotsOf, placeOf, take, putBack, offer, atBoy, finishLunch, neededStalls } from '../src/placestory/market/rules.js';
import { cleanRecord } from '../src/placestory/save.js';
import { mergePlaceStories } from '../src/placestory/merge.js';
import { STALLS } from '../src/world/marketplan.js';

const fresh = () => readState(cleanRecord({}));
const KEYS = ['keyright', 'keybig', 'keyother'];
const rec = (st) => cleanRecord({ step: st.step, flags: st.flags, done: st.flags & FLAG.HOME ? 1 : 0, slot: slotsOf(st) });
const must = (r) => { expect(r).toBeTruthy(); return r; };
const swap = (st, stall) => must(offer(st, stall)).st;

function chapterOne(route) {
  let st = must(take(fresh(), 'button'));
  if (route === 'ribbon') { st = swap(st, 'toys'); st = swap(st, 'flowers'); } else { st = swap(st, 'butcher'); st = swap(st, 'plants'); }
  return swap(st, 'bric');
}
const fitted = (route = 'ribbon') => must(atBoy(must(take(chapterOne(route), 'keyright')))).st;

describe('the lists', () => {
  it('has the stallholders of the plan, and item codes that go there and back', () => {
    expect([...STALL_IDS].sort()).toEqual(STALLS.filter((s) => s.keeper).map((s) => s.id).sort());
    for (const id of ITEMS) expect(idOf(codeOf(id))).toBe(id);
    expect(ITEMS.length).toBeLessThan(255);
    expect(idOf(0)).toBeNull();
    expect(idOf(200)).toBeNull();
  });
});

describe('chapter 1', () => {
  it('the ribbon route: button, ribbon, posy, keys', () => {
    let st = fresh();
    expect(placeOf(st, 'button')).toBe('home');
    st = must(take(st, 'button'));
    let r = must(offer(st, 'toys'));
    expect(r).toMatchObject({ result: 'swap', gave: 'button', got: 'ribbon' });
    expect(r.st).toMatchObject({ mouth: 'ribbon', step: 1 });
    r = must(offer(r.st, 'flowers'));
    expect(r.st).toMatchObject({ mouth: 'posy', step: 2 });
    r = must(offer(r.st, 'bric'));
    expect(r.st).toMatchObject({ mouth: null, step: 3 });
    for (const k of KEYS) expect(placeOf(r.st, k)).toBe('home');
    expect(placeOf(r.st, 'button')).toBe('gone');
  });
  it('the string route: button, string, mint, keys', () => {
    let st = swap(must(take(fresh(), 'button')), 'butcher');
    expect(st).toMatchObject({ mouth: 'string', step: 1 });
    st = swap(st, 'plants');
    expect(st).toMatchObject({ mouth: 'mint', step: 2 });
    st = swap(st, 'bric');
    expect(st.step).toBe(3);
    expect(placeOf(st, 'keyright')).toBe('home');
  });
  it('only the right key turns; a wrong one stays in her mouth and is changed at the counter', () => {
    for (const wrong of ['keybig', 'keyother']) {
      const st = must(take(chapterOne('ribbon'), wrong));
      const r = must(atBoy(st));
      expect(r.result).toBe('wrongkey');
      expect(r.st).toEqual(st);
      const other = must(take(st, 'keyright'));
      expect(other.mouth).toBe('keyright');
      expect(placeOf(other, wrong)).toBe('home');
      expect(must(putBack(st)).mouth).toBeNull();
      expect(offer(st, 'bric')).toBeNull(); // at the keys' own counter a key is changed, not offered
    }
    const r = must(atBoy(must(take(chapterOne('string'), 'keyright'))));
    expect(r.result).toBe('fitted');
    expect(r.st).toMatchObject({ mouth: null, step: 4, flags: FLAG.FITTED });
    for (const k of KEYS) expect(placeOf(r.st, k)).toBe('gone');
  });
  it('every other offer of every item goes to the basket, and she can pick it up again', () => {
    const good = new Set(['button:toys', 'button:butcher', 'ribbon:flowers', 'posy:bric', 'string:plants', 'mint:bric', 'wedge:butcher', 'jug:cheese']);
    const held = {
      button: must(take(fresh(), 'button')),
      ribbon: swap(must(take(fresh(), 'button')), 'toys'),
      string: swap(must(take(fresh(), 'button')), 'butcher'),
      keybig: must(take(chapterOne('ribbon'), 'keybig')),
    };
    held.posy = swap(held.ribbon, 'flowers');
    held.mint = swap(held.string, 'plants');
    for (const id of ['wedge', 'slat', 'jug', 'brush', 'broom']) held[id] = must(take(fitted(), id));
    held.flag = must(take(fitted(), 'flag'));
    for (const [id, st] of Object.entries(held)) {
      for (const stall of STALL_IDS) {
        if (good.has(`${id}:${stall}`) || (id.startsWith('key') && stall === 'bric')) continue;
        const r = must(offer(st, stall));
        expect(r.result, `${id} to ${stall}`).toBe('basket');
        expect(r.st).toMatchObject({ mouth: null, basket: id, step: st.step, flags: st.flags });
        expect(must(take(r.st, id))).toMatchObject({ mouth: id, basket: null });
      }
    }
  });
  it('offers nothing with an empty mouth', () => {
    for (const stall of STALL_IDS) expect(offer(fresh(), stall)).toBeNull();
    expect(atBoy(fresh())).toBeNull();
    expect(putBack(fresh())).toBeNull();
    expect(take(fresh(), 'wedge')).toBeNull();
    expect(take(fresh(), 'flag')).toBeNull();
  });
});

describe('chapter 2', () => {
  it('the butcher takes the thick wedge, not the thin slat', () => {
    expect(must(offer(must(take(fitted(), 'slat')), 'butcher')).result).toBe('basket');
    const r = must(offer(must(take(fitted(), 'wedge')), 'butcher'));
    expect(r).toMatchObject({ result: 'board', board: 'butcher' });
    expect(r.st.flags & FLAG.BOARD_BUTCHER).toBeTruthy();
    expect(placeOf(r.st, 'wedge')).toBe('gone');
    expect(placeOf(r.st, 'slat')).toBe('gone');
  });
  it('the cheese seller wants the jug at lunch, and after lunch the little brush, never the broom', () => {
    const early = must(offer(must(take(fitted(), 'jug')), 'cheese'));
    expect(early).toMatchObject({ result: 'board', board: 'cheese' });
    expect(must(offer(must(take(fitted(), 'brush')), 'cheese')).result).toBe('basket'); // not yet
    const ate = must(finishLunch(fitted()));
    expect(ate.flags & FLAG.LUNCH).toBeTruthy();
    expect(finishLunch(ate)).toBeNull(); // once
    const jug = must(offer(must(take(ate, 'jug')), 'cheese'));
    expect(jug.result).toBe('basket');
    expect(placeOf(jug.st, 'jug')).toBe('basket');
    expect(must(offer(must(take(ate, 'broom')), 'cheese')).result).toBe('basket');
    const r = must(offer(must(take(jug.st, 'brush')), 'cheese'));
    expect(r.result).toBe('board');
    expect(r.st.basket).toBeNull(); // the jug that was lying there is cleared away with the rest
    for (const id of ['jug', 'brush', 'broom']) expect(placeOf(r.st, id)).toBe('gone');
    expect(finishLunch(fresh())).toBeNull();
  });
  it('picking up another puts the first back where it came from', () => {
    const a = must(take(fitted(), 'wedge'));
    const b = must(take(a, 'jug'));
    expect(placeOf(b, 'wedge')).toBe('home');
    const c = must(offer(b, 'fish')).st;
    const d = must(offer(must(take(c, 'broom')), 'fish')).st;
    expect(d.basket).toBe('broom'); // one thing in the basket: the jug went home
    expect(placeOf(d, 'jug')).toBe('home');
  });
  it('the flag goes home to the boy and that is the end', () => {
    const st = must(take(fitted(), 'flag'));
    const r = must(atBoy(st));
    expect(r.result).toBe('home');
    expect(r.st).toMatchObject({ mouth: null, step: 5 });
    expect(r.st.flags & FLAG.HOME).toBeTruthy();
    expect(placeOf(r.st, 'flag')).toBe('gone');
    expect(placeOf(r.st, 'wedge')).toBe('home'); // a board not yet up can still be earned afterwards
  });
  it('says which stall is needed next, never the item', () => {
    expect(neededStalls(fresh())).toEqual(['toys', 'butcher']);
    expect(neededStalls(swap(must(take(fresh(), 'button')), 'toys'))).toEqual(['flowers']);
    expect(neededStalls(swap(must(take(fresh(), 'button')), 'butcher'))).toEqual(['plants']);
    expect(neededStalls(chapterOne('string'))).toEqual([]);
    expect(neededStalls(fitted())).toEqual(['butcher', 'cheese']);
    expect(neededStalls(must(offer(must(take(fitted(), 'wedge')), 'butcher')).st)).toEqual(['cheese']);
    expect(neededStalls(must(atBoy(must(take(fitted(), 'flag')))).st)).toEqual([]);
  });
});

// every action the world can make
function moves(st) {
  const out = [];
  for (const id of ITEMS) out.push(take(st, id));
  for (const s of STALL_IDS) out.push(offer(st, s)?.st);
  out.push(putBack(st), atBoy(st)?.st, finishLunch(st));
  return out.filter(Boolean);
}

describe('no order of actions leaves it unfinishable', () => {
  it('every state that can be reached can still be finished, and is saved and read back as it was', () => {
    const key = (s) => JSON.stringify([s.step, s.flags, s.stage, s.mouth, s.basket]);
    const all = new Map([[key(fresh()), fresh()]]);
    const back = new Map();
    const queue = [fresh()];
    while (queue.length) {
      const st = queue.pop();
      for (const n of moves(st)) {
        const k = key(n);
        if (!back.has(k)) back.set(k, []);
        back.get(k).push(key(st));
        if (!all.has(k)) { all.set(k, n); queue.push(n); }
      }
    }
    for (const st of all.values()) expect(readState(rec(st))).toEqual(st);
    const can = new Set([...all].filter(([, s]) => s.flags & FLAG.HOME).map(([k]) => k));
    const grow = [...can];
    while (grow.length) for (const p of back.get(grow.pop()) ?? []) if (!can.has(p)) { can.add(p); grow.push(p); }
    expect([...all.keys()].filter((k) => !can.has(k))).toEqual([]);
    expect(all.size).toBeGreaterThan(100);
  });
});

describe('after two devices', () => {
  const merged = (a, b) => readState(mergePlaceStories({ market: rec(a) }, { market: rec(b) }, undefined, true).market);
  it('different routes on each device: one route goes on, with its thing in reach', () => {
    const ribbon = swap(swap(must(take(fresh(), 'button')), 'toys'), 'flowers'); // posy, step 2
    const string = swap(must(take(fresh(), 'button')), 'butcher'); // string, step 1
    for (const st of [merged(ribbon, string), merged(string, ribbon)]) {
      expect(st).toMatchObject({ step: 2, stage: 2, mouth: 'posy' });
      expect(swap(st, 'bric').step).toBe(3);
    }
    const level = merged(swap(must(take(fresh(), 'button')), 'toys'), string);
    expect(['ribbon', 'string']).toContain(level.mouth);
    expect(placeOf(level, 'button')).toBe('gone');
  });
  it('a slot naming a thing the flags say is swapped is put right', () => {
    const hung = must(offer(must(take(fitted(), 'wedge')), 'butcher')).st;
    const stale = rec(must(take(fitted(), 'wedge')));
    const st = readState({ ...stale, flags: hung.flags });
    expect(st.mouth).toBeNull();
    expect(placeOf(st, 'wedge')).toBe('gone');
    const home = must(atBoy(must(take(fitted(), 'flag')))).st;
    expect(readState({ ...rec(must(take(fitted(), 'flag'))), flags: home.flags }).mouth).toBeNull();
    const early = readState(cleanRecord({ step: 1, flags: FLAG.FITTED, slot: [codeOf('ribbon'), 0, 1] }));
    expect(early).toMatchObject({ step: 4, stage: 5, mouth: null });
  });
  it('a lost or nonsense slot still leaves the route’s thing in the basket', () => {
    expect(readState(cleanRecord({ step: 1 }))).toMatchObject({ stage: 1, basket: 'ribbon' });
    expect(readState(cleanRecord({ step: 2, slot: [0, 0, 4] }))).toMatchObject({ stage: 4, basket: 'mint' });
    expect(readState(cleanRecord({ step: 1, slot: [codeOf('string'), codeOf('string'), 9] }))).toMatchObject({ stage: 3, mouth: 'string', basket: null });
    expect(readState(cleanRecord({ step: 0, slot: [99, 99, 99] }))).toMatchObject({ stage: 0, mouth: null, basket: null });
  });
});
