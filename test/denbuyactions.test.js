// The den shop's buy buttons, end to end against a real progression: the Wishes tab's Give (src/ui/denwishact.js) and the
// Cart tab's Buy (src/ui/dencartact.js). Click, answer Yes, and the paws, the save and the sheet all agree.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createProgression } from '../src/progression.js';
import { createWishActions } from '../src/ui/denwishact.js';
import { createCartActions } from '../src/ui/dencartact.js';
import { CART_WEAR, CART_DEN, setCartForced, setCartWeekForced } from '../src/cart.js';
import { emptyColony, feedCat, TAME_FEEDS } from '../src/colony.js';
import { CAT_NAMES } from '../src/straynames.js';
import { memoryStorage } from './helpers/storage.js';

afterEach(() => { setCartForced(null); setCartWeekForced(null); });

/** A target whose closest(sel) finds a button with `attr` (a data-* selector) carrying `data`. */
const target = (attr, data) => ({ closest: (/** @type {string} */ s) => (s === attr ? { dataset: data } : null) });

/** The pieces the view hands in, each a spy; confirm.ask keeps the last question so a test can answer it. */
function pieces(progression) {
  const asks = [];
  return {
    asks,
    o: {
      progression,
      sync: { autoSync: vi.fn() },
      hud: { setPoints: vi.fn() },
      confirm: { ask: vi.fn((q) => asks.push(q)) },
      sheet: { querySelector: () => null },
      render: vi.fn(),
      setNote: vi.fn(),
    },
  };
}

describe('the Wishes tab: Give', () => {
  const NAME = CAT_NAMES[0];
  const tame = () => {
    let c = emptyColony();
    for (let i = 0; i < TAME_FEEDS; i++) c = feedCat(c, { name: NAME, by: 'aaaaaaaa-1111', walk: `walk-${1000 + i}`, area: 'park', x: 3, z: -4, head: 0 }).colony;
    return c;
  };
  const setup = () => {
    const p = createProgression(memoryStorage());
    p.state.colony = tame();
    p.state.points = 150;
    p.state.walks.park = 3;
    const refreshWishes = vi.fn();
    const { o, asks } = pieces(p);
    const acts = createWishActions({ ...o, getSession: () => ({ denCats: { refreshWishes } }) });
    return { p, o, asks, acts, refreshWishes };
  };

  it('a tame den cat, 150 paws: Give, Yes -> 50 paws, one wish granted, the den refreshed once', () => {
    const { p, o, asks, acts, refreshWishes } = setup();
    expect(acts.tabIds()).toContain('wishes');
    expect(acts.click(target('[data-wish-give]', { wishGive: NAME }))).toBe(true);
    expect(asks).toHaveLength(1);
    expect(asks[0].text).toContain('100');
    expect(p.state.points).toBe(150); // asking spends nothing
    asks[0].onYes();
    expect(p.state.points).toBe(50);
    expect(p.state.denWishes.granted[NAME]).toBe(1);
    expect(refreshWishes).toHaveBeenCalledTimes(1);
    expect(refreshWishes).toHaveBeenCalledWith(p.state);
    expect(o.hud.setPoints).toHaveBeenCalledWith(50);
    expect(o.sync.autoSync).toHaveBeenCalledTimes(1);
    expect(o.setNote).toHaveBeenCalledTimes(1);
  });

  it('a second Yes changes nothing: no paws, no second wish, no second refresh', () => {
    const { p, o, asks, acts, refreshWishes } = setup();
    acts.askWish(NAME);
    asks[0].onYes();
    const before = JSON.stringify(p.state);
    asks[0].onYes();
    expect(p.state.points).toBe(50);
    expect(p.state.denWishes.granted[NAME]).toBe(1);
    expect(JSON.stringify(p.state)).toBe(before);
    expect(refreshWishes).toHaveBeenCalledTimes(1);
    expect(o.setNote).toHaveBeenCalledTimes(1);
    // and Give again does not even ask: the cat waits for a walk, and 50 paws is short of the next wish
    acts.askWish(NAME);
    expect(asks).toHaveLength(1);
  });

  it('a cat that is not tame in the den, or too few paws: Give asks nothing', () => {
    const { p, asks, acts } = setup();
    acts.askWish(CAT_NAMES[1]);
    expect(asks).toHaveLength(0);
    p.state.points = 99;
    acts.askWish(NAME);
    expect(asks).toHaveLength(0);
  });
});

describe('the Cart tab: Buy', () => {
  const setup = (week) => {
    setCartForced(true);
    setCartWeekForced(week + 1); // ?cartweek is 1..8
    const p = createProgression(memoryStorage());
    p.state.points = 1000;
    const askDen = vi.fn();
    const { o, asks } = pieces(p);
    const acts = createCartActions({ ...o, askDen });
    return { p, o, asks, acts, askDen };
  };

  it('a wearable this week: Buy, Yes -> paws drop by its price, it is hers, the note says so', () => {
    const wear = CART_WEAR[0];
    const { p, o, asks, acts, askDen } = setup(wear.week);
    expect(p.isUnlocked('accessories', wear.id)).toBe(false);
    expect(acts.click(target('[data-cart-buy]', { cartBuy: wear.id }))).toBe(true);
    expect(asks).toHaveLength(1);
    expect(p.state.points).toBe(1000); // asking spends nothing
    asks[0].onYes();
    expect(p.state.points).toBe(1000 - wear.price);
    expect(p.isUnlocked('accessories', wear.id)).toBe(true);
    expect(o.setNote).toHaveBeenCalledTimes(1);
    expect(o.setNote.mock.calls[0][0]).toContain('is yours');
    expect(o.setNote.mock.calls[0][0]).toContain(wear.name);
    expect(o.hud.setPoints).toHaveBeenCalledWith(1000 - wear.price);
    expect(askDen).not.toHaveBeenCalled();
    // a second Yes buys nothing more
    asks[0].onYes();
    expect(p.state.points).toBe(1000 - wear.price);
    expect(o.setNote).toHaveBeenCalledTimes(1);
  });

  it('a den piece goes to askDen and spends nothing here', () => {
    const den = CART_DEN[0];
    const { p, asks, acts, askDen } = setup(den.week);
    expect(acts.click(target('[data-cart-buy]', { cartBuy: den.id }))).toBe(true);
    expect(askDen).toHaveBeenCalledTimes(1);
    expect(askDen).toHaveBeenCalledWith(den.id);
    expect(asks).toHaveLength(0);
    expect(p.state.points).toBe(1000);
    expect(p.state.den.owned).not.toContain(den.id);
  });

  it('a wearable out of its week, or a click elsewhere, asks nothing', () => {
    const wear = CART_WEAR[0];
    const { asks, acts } = setup((wear.week + 1) % 8);
    acts.click(target('[data-cart-buy]', { cartBuy: wear.id }));
    expect(asks).toHaveLength(0);
    expect(acts.click({ closest: () => null })).toBe(false);
  });
});
