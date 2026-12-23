// The bigger shop's screen (src/ui/shopscreen.js, ?newshop=1, off): browse by collection, try on before buying, "New"
// dots that only wait for her to look, "I can buy", cheapest/dearest first, a colour box for a worn piece; every control
// a button with the pressed tab as the pad's first choice; the reducer's shop steps; the seam's Circle goes back one step.
import { describe, it, expect, beforeAll, beforeEach, afterEach } from 'vitest';
import { SHOP_WEAR } from '../src/shophook.js';
import { installShopKit } from '../src/cat/shopkit.js';
import { memoryStorage } from '../src/safestorage.js';
import { useSeenStore, seenCollections, markSeen, SHOP_SEEN_KEY } from '../src/shopseen.js';
import { useTintStore, setTintsForced, tintOf } from '../src/shoptints.js';
import { RESET_KEYS } from '../src/savekeys.js';
import { COLLECTIONS, AFFORD, shownCollection, anyNew, shownIds, renderShopHtml, shopClick, shopFocus } from '../src/ui/shopscreen.js';
import { reduceDressingUi, INITIAL_DRESSING_UI } from '../src/ui/dressingroomstate.js';
import { shelfShows } from '../src/foundwear/holidaywear.js';
import { createSpin } from '../src/ui/spin.js';
import { createShopSeam } from '../src/ui/dressingroomshop.js';
import { shopScreen } from '../src/ui/shopload.js';
import { setNewshopForced } from '../src/shophook.js';

const CATALOG = { accessories: {} };
const shop = (o = {}) => ({ col: null, sort: 'low', paint: null, bought: null, ...o });
const idsOf = (col) => Object.keys(SHOP_WEAR).filter((id) => SHOP_WEAR[id].shop === col);
const count = (html, re) => (html.match(re) ?? []).length;

beforeAll(() => { installShopKit(); });
beforeEach(() => { useSeenStore(memoryStorage()); useTintStore(memoryStorage()); setTintsForced(null); });
afterEach(() => { useSeenStore(null); useTintStore(null); setTintsForced(null); });

describe('the collections and the "New" dots', () => {
  it('eight collections of five, in the shop order', () => {
    expect(COLLECTIONS).toEqual(['harbour', 'peak', 'comet', 'garden', 'baker', 'castle', 'tune', 'candy']);
    for (const c of COLLECTIONS) expect(idsOf(c)).toHaveLength(5);
  });
  it('opens on the first collection she has not looked at, and the dots wait (no day, no timer)', () => {
    expect(anyNew()).toBe(true);
    expect(shownCollection(shop())).toBe('harbour');
    markSeen('harbour');
    expect(shownCollection(shop())).toBe('peak');
    expect(shownCollection(shop({ col: 'candy' }))).toBe('candy');
    expect(shownCollection(shop({ col: 'nonsense' }))).toBe('peak');
    for (const c of COLLECTIONS) markSeen(c);
    expect(anyNew()).toBe(false);
    expect(shownCollection(shop())).toBe('harbour');
  });
  it('the seen store keeps only short lower-case words, survives junk, and a fresh cat clears it', () => {
    const s = memoryStorage(); s.setItem(SHOP_SEEN_KEY, '["comet","<b>",7,"Peak"]'); useSeenStore(s);
    expect([...seenCollections()]).toEqual(['comet']);
    s.setItem(SHOP_SEEN_KEY, '{not json'); useSeenStore(s);
    expect(seenCollections().size).toBe(0);
    markSeen('<script>'); markSeen(42);
    expect(seenCollections().size).toBe(0);
    expect(RESET_KEYS).toContain(SHOP_SEEN_KEY);
  });
});

describe('shownIds', () => {
  it('a collection, cheapest first or dearest first', () => {
    const low = shownIds({ points: 0 }, shop({ col: 'tune' }));
    expect(new Set(low)).toEqual(new Set(idsOf('tune')));
    const prices = low.map((id) => SHOP_WEAR[id].price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    expect(shownIds({ points: 0 }, shop({ col: 'tune', sort: 'high' }))).toEqual([...low].reverse());
  });
  it('"I can buy" is every piece within her paws that is not hers yet', () => {
    const cheap = Object.keys(SHOP_WEAR).filter((id) => SHOP_WEAR[id].price <= 120);
    const mine = cheap[0];
    const ids = shownIds({ points: 120, unlocked: { accessories: [mine] } }, shop({ col: AFFORD }));
    expect(new Set(ids)).toEqual(new Set(cheap.filter((id) => id !== mine)));
    expect(shownIds({ points: -5 }, shop({ col: AFFORD }))).toEqual([]);
    expect(shownIds({ points: 'lots' }, shop({ col: AFFORD }))).toEqual([]);
  });
});

describe('renderShopHtml', () => {
  const render = (state, s = shop(), tryOn = null) => renderShopHtml({ state, catalog: CATALOG, shop: s, tryOn });
  it('nine tabs, the pressed one ringed for the pad, and every control a button', () => {
    const html = render({ points: 0 }, shop({ col: 'comet' }));
    expect(count(html, /data-dr-shop-col=/g)).toBe(9);
    expect(count(html, /data-pad-default/g)).toBe(1);
    expect(html).toMatch(/<button class="shop-tab on" data-dr-shop-col="comet" aria-pressed="true" data-pad-default>/);
    expect(html).toContain('data-dr-shop-back');
    expect(html).toContain('data-dr-shop-sort');
    expect(html).not.toMatch(/\son[a-z]+=/i); // CSP: no inline handlers
  });
  it('try on before buying; Buy only within her paws, else how many more', () => {
    const ids = shownIds({ points: 0 }, shop({ col: 'garden' }));
    const [first, , , , grand] = ids;
    const html = render({ points: SHOP_WEAR[first].price }, shop({ col: 'garden' }));
    expect(count(html, /data-dr-act="try"/g)).toBe(5);
    expect(html).toContain(`data-dr-acc="${first}" data-dr-act="buy"`);
    expect(html).not.toContain(`data-dr-acc="${grand}" data-dr-act="buy"`);
    expect(html).toContain(`${SHOP_WEAR[grand].price - SHOP_WEAR[first].price} 🐾 more to go`);
    const trying = render({ points: 0 }, shop({ col: 'garden' }), { slot: SHOP_WEAR[first].slot, id: first });
    expect(trying).toContain('Trying ✓');
  });
  it('a piece she has: Yours and Wear; worn: On, and the colour button only with tints on', () => {
    const [id] = idsOf('castle'); const slot = SHOP_WEAR[id].slot;
    const owned = render({ points: 0, unlocked: { accessories: [id] } }, shop({ col: 'castle' }));
    expect(owned).toContain('Yours');
    expect(owned).toContain(`data-dr-acc="${id}" data-dr-act="wear"`);
    const worn = { points: 0, unlocked: { accessories: [id] }, equipped: { [slot]: id } };
    expect(render(worn, shop({ col: 'castle' }))).toContain(`data-dr-acc="${id}" data-dr-act="off"`);
    setTintsForced(false); // ?tints=0
    expect(render(worn, shop({ col: 'castle' }))).not.toContain('data-dr-shop-paint');
    setTintsForced(true);
    const paintable = render(worn, shop({ col: 'castle', paint: id }));
    expect(paintable).toContain(`data-dr-shop-paint="${id}"`);
    expect(count(paintable, /data-dr-tint=/g)).toBe(9);
    expect(paintable).toContain('data-dr-paint-done');
  });
  it('after a buy it says so; a name from the catalogue is escaped', () => {
    const [id] = idsOf('baker');
    const html = renderShopHtml({ state: { points: 0, unlocked: { accessories: [id] } }, catalog: { accessories: { [id]: { name: '<b>Bun</b>' } } }, shop: shop({ col: 'baker', bought: id }), tryOn: null });
    expect(html).toContain("It's on!");
    expect(html).toContain('&lt;b&gt;Bun&lt;/b&gt;');
    expect(html).not.toContain('<b>Bun');
  });
  it('an empty "I can buy" says walks bring paws (no paid chance, no real money)', () => {
    expect(render({ points: 0 }, shop({ col: AFFORD }))).toContain('walks bring more paws');
    expect(render({ points: 1e9 }, shop({ col: AFFORD }))).not.toMatch(/£|\$|€|real money/);
  });
});

describe('shopClick and shopFocus', () => {
  const run = (d, s = shop({ col: 'peak' })) => { const out = []; const hit = shopClick(d, { dispatch: (a) => out.push(a), getUi: () => ({ shop: s }) }); return { hit, out }; };
  it('Back and a new tab mark the collection seen', () => {
    expect(run({ drShopBack: '' }).out).toEqual([{ type: 'shop', open: false }]);
    expect(seenCollections().has('peak')).toBe(true);
    expect(run({ drShopCol: 'candy' }).out).toEqual([{ type: 'shop-col', col: 'candy' }]);
    expect(run({ drShopSort: '' }).out).toEqual([{ type: 'shop-sort' }]);
  });
  it('the colour button opens and closes the box; a swatch sets the colour only with tints on', () => {
    const [id] = idsOf('peak');
    expect(run({ drShopPaint: id }).out).toEqual([{ type: 'shop-paint', id }]);
    expect(run({ drShopPaint: id }, shop({ paint: id })).out).toEqual([{ type: 'shop-paint', id: null }]);
    setTintsForced(false); // ?tints=0
    expect(run({ drTint: '3' }, shop({ paint: id })).hit).toBe(true);
    expect(tintOf(id)).toEqual([0, 0]);
    setTintsForced(true);
    run({ drTint: '3' }, shop({ paint: id }));
    expect(tintOf(id)[0]).toBe(3);
    run({ drTint: '99' }, shop({ paint: id }));
    expect(tintOf(id)[0]).toBe(3);
  });
  it('not a Shop control, or no Shop open: not handled', () => {
    expect(run({ drAcc: 'x' }).hit).toBe(false);
    expect(shopClick({ drShopSort: '' }, { dispatch: () => {}, getUi: () => ({ shop: null }) })).toBe(false);
  });
  it('focus lands on the control pressed, and Back returns to the Shop door', () => {
    expect(shopFocus({ drShopCol: 'tune' }, shop())).toBe('[data-dr-shop-col="tune"]');
    expect(shopFocus({ drShopCol: 'a"b' }, shop())).toBe('[data-dr-shop-col="ab"]');
    expect(shopFocus({ drShopBack: '' }, shop())).toBe('[data-dr-shop]');
    expect(shopFocus({ drShopPaint: 'p' }, shop())).toBe('[data-dr-tint][aria-pressed="true"]');
    expect(shopFocus({ drPaintDone: '' }, shop({ paint: 'p' }))).toBe('[data-dr-shop-paint="p"]');
    expect(shopFocus({ drAcc: 'x' }, shop())).toBe(null);
  });
});

describe('the reducer\'s Shop steps', () => {
  const open = reduceDressingUi({ ...INITIAL_DRESSING_UI, wardrobe: true, openSlot: 'head', tryOn: { slot: 'head', id: 'x' } }, { type: 'shop', open: true });
  it('opening clears the slot and the try-on; closing leaves Dress up open', () => {
    expect(open.shop).toEqual({ col: null, sort: 'low', paint: null, bought: null });
    expect(open.openSlot).toBe(null);
    expect(open.tryOn).toBe(null);
    const shut = reduceDressingUi(open, { type: 'shop', open: false });
    expect(shut.shop).toBeUndefined();
    expect(shut.wardrobe).toBe(true);
  });
  it('tab, sort, colour box and bought', () => {
    const col = reduceDressingUi({ ...open, tryOn: { slot: 'head', id: 'x' } }, { type: 'shop-col', col: 'comet' });
    expect(col.shop.col).toBe('comet'); expect(col.tryOn).toBe(null);
    expect(reduceDressingUi(open, { type: 'shop-sort' }).shop.sort).toBe('high');
    const painting = reduceDressingUi(open, { type: 'shop-paint', id: 'p' });
    expect(painting.shop.paint).toBe('p');
    const bought = reduceDressingUi(painting, { type: 'shop-bought', id: 'q' });
    expect(bought.shop).toMatchObject({ bought: 'q', paint: null });
    expect(reduceDressingUi(INITIAL_DRESSING_UI, { type: 'shop-sort' })).toBe(INITIAL_DRESSING_UI);
  });
});

describe('around the Shop', () => {
  it('the slot picker shows a shop piece only once it is hers', () => {
    expect(shelfShows({ shop: 'harbour' }, false)).toBe(false);
    expect(shelfShows({ shop: 'harbour' }, true)).toBe(true);
  });
  it('after a buy the cat turns once all round, then rests', () => {
    const s = createSpin();
    const start = s.angle;
    s.twirl();
    let r; let n = 0; do { r = s.step(1 / 60); n++; } while (r.moving && n < 2000);
    expect(r.moving).toBe(false);
    expect(Math.abs(r.angle - start)).toBeGreaterThan(Math.PI);
  });
});

describe('the Shop seam in Dress up (src/ui/dressingroomshop.js)', () => {
  async function seam() {
    await new Promise((ok) => { if (shopScreen(ok)) ok(); });
    let ui = { ...INITIAL_DRESSING_UI, wardrobe: true };
    const focus = []; let renders = 0;
    const s = createShopSeam({ getUi: () => ui, dispatch: (a) => { ui = reduceDressingUi(ui, a); }, onChange: () => {}, rerender: () => { renders++; }, setFocusAfter: (v) => focus.push(v), catalog: CATALOG });
    return { s, focus, ui: () => ui, renders: () => renders };
  }
  it('the door shows only with ?newshop=1, with a dot while a collection waits', async () => {
    const { s } = await seam();
    setNewshopForced(false); expect(s.doorHtml()).toBe('');
    setNewshopForced(true); expect(s.doorHtml()).toContain('data-dr-shop'); expect(s.doorHtml()).toContain('shop-dot');
    for (const c of COLLECTIONS) markSeen(c);
    expect(s.doorHtml()).not.toContain('shop-dot');
    setNewshopForced(null);
  });
  it('a pad opens the Shop on its pressed tab; Circle closes the colour box, then the Shop, back on its door', async () => {
    const t = await seam();
    expect(t.s.click({ drShop: '' }, true, true)).toBe(true);
    expect(t.ui().shop).toBeTruthy();
    expect(t.focus.at(-1)).toBe('.shop-tabs [aria-pressed="true"]');
    t.s.click({ drShopPaint: 'peaksnood' }, true, true);
    expect(t.ui().shop.paint).toBe('peaksnood');
    t.s.back();
    expect(t.ui().shop.paint).toBe(null);
    expect(t.focus.at(-1)).toBe('[data-dr-shop-paint="peaksnood"]');
    t.s.back();
    expect(t.ui().shop).toBeUndefined();
    expect(t.ui().wardrobe).toBe(true);
    expect(t.focus.at(-1)).toBe('[data-dr-shop]');
    expect(t.s.click({ drShopSort: '' }, true, true)).toBe(false); // the Shop is shut
  });
  it('a pad on Colour lands on the chosen swatch; Done lands back on Colour (the Shop as it was before the press)', async () => {
    const t = await seam();
    t.s.click({ drShop: '' }, true, true);
    t.s.click({ drShopPaint: 'peaksnood' }, true, true);
    expect(t.focus.at(-1)).toBe('[data-dr-tint][aria-pressed="true"]');
    t.s.click({ drPaintDone: '' }, true, true);
    expect(t.ui().shop.paint).toBe(null);
    expect(t.focus.at(-1)).toBe('[data-dr-shop-paint="peaksnood"]');
    t.s.click({ drShopPaint: 'peaksnood' }, true, true); t.s.click({ drShopPaint: 'peaksnood' }, true, true); // Colour again shuts it
    expect(t.focus.at(-1)).toBe('[data-dr-shop-paint="peaksnood"]');
  });
  it('a buy in the Shop says "It\'s on!" and turns her cat once, after the next render only', async () => {
    const t = await seam();
    t.s.click({ drShop: '' }, false, false);
    let turns = 0; const stage = { twirl: () => { turns++; return true; } };
    t.s.bought('harbourrope');
    expect(t.ui().shop.bought).toBe('harbourrope');
    t.s.afterRender(stage); t.s.afterRender(stage);
    expect(turns).toBe(1);
  });
});
