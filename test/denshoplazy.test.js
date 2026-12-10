// The den shop loads on its first den walk, not at start-up (den shop UX M1).
// The stub keeps the surface main.js, walk.js and the backstack already use.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createLazyDenShop } from '../src/ui/denshoplazy.js';
import { readSource } from './helpers/readsrc.js';

const fakeView = () => ({
  setActive: vi.fn(), open: vi.fn(), close: vi.fn(), notNow: vi.fn(),
  isOpen: false, isAsking: false,
});
const flush = () => new Promise((r) => setTimeout(r, 0));

describe('createLazyDenShop', () => {
  it('loads nothing until a den walk starts', async () => {
    const load = vi.fn(async () => ({ createDenShopView: () => fakeView() }));
    const shop = createLazyDenShop({}, load);
    expect(load).not.toHaveBeenCalled();
    expect(shop.isOpen).toBe(false);
    expect(shop.isAsking).toBe(false);
    shop.close(); shop.notNow(); shop.setActive(false); // all harmless before the chunk
    expect(load).not.toHaveBeenCalled();
    shop.setActive(true);
    await flush();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('passes its options through and sets the view active once loaded', async () => {
    const view = fakeView();
    const make = vi.fn(() => view);
    const opts = { progression: { x: 1 } };
    const shop = createLazyDenShop(opts, async () => ({ createDenShopView: make }));
    shop.setActive(true);
    await flush();
    expect(make).toHaveBeenCalledWith(opts);
    expect(view.setActive).toHaveBeenLastCalledWith(true);
  });

  it('delegates after loading, and reads isOpen / isAsking live', async () => {
    const view = fakeView();
    const shop = createLazyDenShop({}, async () => ({ createDenShopView: () => view }));
    shop.setActive(true);
    await flush();
    view.isOpen = true; view.isAsking = true;
    expect(shop.isOpen).toBe(true);
    expect(shop.isAsking).toBe(true);
    shop.open(); shop.close(); shop.notNow();
    expect(view.open).toHaveBeenCalled();
    expect(view.close).toHaveBeenCalled();
    expect(view.notNow).toHaveBeenCalled();
  });

  it('a walk that ends before the chunk arrives leaves the shop off', async () => {
    const view = fakeView();
    const shop = createLazyDenShop({}, async () => ({ createDenShopView: () => view }));
    shop.setActive(true);
    shop.setActive(false);
    await flush();
    expect(view.setActive).toHaveBeenLastCalledWith(false);
  });

  it('a failed load is not fatal and is tried again at the next den walk', async () => {
    let n = 0;
    const view = fakeView();
    const load = vi.fn(async () => { if (++n === 1) throw new Error('offline'); return { createDenShopView: () => view }; });
    const shop = createLazyDenShop({}, load);
    shop.setActive(true);
    await flush();
    expect(shop.isOpen).toBe(false);
    shop.setActive(false);
    shop.setActive(true);
    await flush();
    expect(load).toHaveBeenCalledTimes(2);
    expect(view.setActive).toHaveBeenLastCalledWith(true);
  });

  it('open() before the chunk is there loads it, then opens', async () => {
    const view = fakeView();
    const shop = createLazyDenShop({}, async () => ({ createDenShopView: () => view }));
    shop.open();
    await flush();
    expect(view.open).toHaveBeenCalledTimes(1);
  });
});

describe('start-up modules do not import the den shop statically', () => {
  it('main.js and homebase.js reach denshopview only through the stub', () => {
    for (const f of ['src/main.js', 'src/ui/homebase.js', 'src/game/walk.js']) {
      const src = f === 'src/game/walk.js' ? readSource(f) : readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
      expect(src, f).not.toMatch(/import[^;]*from\s+'[^']*denshopview(\.js)?'/);
      expect(src, f).not.toMatch(/import[^;]*from\s+'[^']*\/denshop(\.js)?'/);
    }
    const stub = readSource('src/ui/denshoplazy.js');
    expect(stub).not.toMatch(/^import .*denshop/m);
    expect(stub).toMatch(/import\('\.\/denshopview\.js'\)/);
  });

  it('main.js hands the lazy shop the live-placement function and the bus (so the chunk imports neither)', () => {
    const main = readSource('src/main.js');
    expect(main).toMatch(/createLazyDenShop\(\{[^}]*applyDenSpot[^}]*bus/s);
    const view = readSource('src/ui/denshopview.js');
    expect(view).not.toMatch(/from '\.\.\/game\/denlive\.js'/);
    expect(view).not.toMatch(/from '\.\.\/events\.js'/);
  });
});

describe('the stub passes the placing state on (M2)', () => {
  it('is not placing before the chunk loads, and forwards stopPlacing after', async () => {
    const stop = vi.fn();
    const stub = createLazyDenShop({}, () => Promise.resolve({ createDenShopView: () => ({ setActive() {}, isPlacing: true, stopPlacing: stop }) }));
    expect(stub.isPlacing).toBe(false);
    stub.stopPlacing(); // nothing loaded: no throw
    stub.setActive(true);
    await new Promise((r) => setTimeout(r, 0));
    expect(stub.isPlacing).toBe(true);
    stub.stopPlacing();
    expect(stop).toHaveBeenCalledTimes(1);
  });
});

describe('the home screen and the pad through the stub (den shop UX M4)', () => {
  it('openHome loads the chunk on the first tap, then opens the sheet; padButton is ours only once loaded', async () => {
    const view = { ...fakeView(), openHome: vi.fn(), padButton: vi.fn(() => true), isHome: false };
    const load = vi.fn(async () => ({ createDenShopView: () => view }));
    const shop = createLazyDenShop({}, load);
    expect(shop.padButton(4)).toBe(false);
    expect(shop.isHome).toBe(false);
    shop.openHome({ onWalkIn: 1 });
    await flush();
    expect(load).toHaveBeenCalledTimes(1);
    expect(view.openHome).toHaveBeenCalledWith({ onWalkIn: 1 });
    expect(shop.padButton(4)).toBe(true);
  });
  it('Y on the pause card of a den walk opens the panel (the card says so); never off a den walk', async () => {
    const view = { ...fakeView(), padButton: vi.fn(() => false) };
    const shop = createLazyDenShop({}, async () => ({ createDenShopView: () => view }));
    shop.setActive(true);
    await flush();
    expect(shop.padButton(3)).toBe(true);
    expect(view.open).toHaveBeenCalledTimes(1);
    shop.setActive(false);
    expect(shop.padButton(3)).toBe(false);
    expect(view.open).toHaveBeenCalledTimes(1);
  });
  it('a chunk that will not load says so once and opens nothing; isActive follows the den walk', async () => {
    const onUnavailable = vi.fn();
    const shop = createLazyDenShop({ onUnavailable }, async () => { throw new Error('offline'); });
    expect(shop.isActive).toBe(false);
    shop.openHome();
    await flush();
    expect(onUnavailable).toHaveBeenCalledTimes(1);
    shop.setActive(true);
    expect(shop.isActive).toBe(true);
    shop.setActive(false);
    expect(shop.isActive).toBe(false);
  });
});

describe('main.js wiring (den shop UX M4)', () => {
  const main = readSource('src/main.js');
  it('Y opens the panel through yOpensDen, the home button through openHome, and the pad menu asks the panel first', () => {
    expect(main).toContain('yOpensDen(name, getDenShop().isActive, getSession()?.cameraMode)'); // the pad's wiring moved out of init() to boot/controls.js, where the den shop is a getter
    expect(main).toContain('onOpenDen: (o) => denShop.openHome(o)');
    expect(main).toContain('getDenShop().padButton(i) || (tvHooks.button?.(i) ?? false)');
    expect(readSource('src/boot/backwiring.js')).toContain('home: denShop.isHome'); // the back wiring moved out of init() (review F)
  });
  it('Escape and the pad B close the home sheet before any sheet under it', () => {
    const back = readSource('src/boot/backwiring.js'); // moved out of init() in main.js (review F)
    expect(back).toContain('escape: () => (denShop.isHome ? homeDenBack() : homebase.back())');
    expect(back).toContain('if (!denShop.isHome && homebase.back())');
  });
});
