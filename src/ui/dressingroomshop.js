// The bigger Shop's seam in Dress up (?newshop=1): its door, its screen (src/ui/shopscreen.js, lazy, with its models,
// src/cat/shopkit.js), Back one step at a time, and the turn her cat makes after a buy. The dressing room
// (src/ui/dressingroomview.js) owns the state and the render; this only reads and dispatches.
import { newshopOn, shopKit, loadShopKit, onShopKit, SHOP_WEAR } from '../shophook.js';
import { seenCollections } from '../shopseen.js';
import { fillFoundThumbs } from '../thumbnails.js';
import { shopScreen } from './shopload.js';

export const SHOP_SELECTORS = ',[data-dr-shop],[data-dr-shop-back],[data-dr-shop-col],[data-dr-shop-sort],[data-dr-shop-paint],[data-dr-tint],[data-dr-pattern],[data-dr-paint-done]';
const SHOP_TAB = '.shop-tabs [aria-pressed="true"]'; // the Shop opened by keyboard or pad: its collection is the first choice

/** @typedef {import('./dressingroomstate.js').DressingUi} DressingUi */
/** @typedef {{ getUi: () => DressingUi, dispatch: (action: Record<string, unknown>) => void, onChange: () => void, rerender: () => void, setFocusAfter: (v: string | null) => void, catalog: { accessories: Record<string, { name?: string }> } }} ShopSeamCtx */

/** @param {ShopSeamCtx} ctx */
export function createShopSeam({ getUi, dispatch, onChange, rerender, setFocusAfter, catalog }) {
  let twirlNext = false; // a piece just bought in the Shop: her cat turns once after the render
  let kitAsked = false; // the Shop's models, asked for once
  const shopOf = () => /** @type {NonNullable<DressingUi['shop']>} */ (getUi().shop);
  return {
    // The door, in Dress up's head: a dot while a collection waits unopened (src/shopseen.js). Showing it fetches the
    // Shop screen (and its styles, src/ui/shop.css) ahead, so a tap opens it at once.
    doorHtml() {
      if (!newshopOn()) return '';
      shopScreen(() => {});
      const dot = Object.values(SHOP_WEAR).some((r) => !seenCollections().has(r.shop)) ? '<span class="shop-dot" aria-label="new"></span>' : '';
      return `<button class="dr-shop-door" data-dr-shop><span aria-hidden="true">🛍️</span> Shop${dot}</button>`;
    },
    // The Shop in place of the slots: a line until the screen loads; its pictures once the kit is here.
    screenHtml(/** @type {import('./shopscreen.js').ShopState} */ state, /** @type {Parameters<typeof fillFoundThumbs>[0] & { accessories?: Record<string, string> }} */ thumbs) {
      if (!shopKit() && !kitAsked) { kitAsked = true; const off = onShopKit(() => { off(); onChange(); }); loadShopKit(); }
      const mod = shopScreen(onChange);
      if (!mod) return '<div class="shop"><p class="dr-label">Shop</p><p class="shop-empty">Opening the shop…</p></div>';
      if (shopKit()) fillFoundThumbs(thumbs, mod.shownIds(state, shopOf()));
      return mod.renderShopHtml({ state, catalog, shop: shopOf(), tryOn: getUi().tryOn, thumbs });
    },
    // Back in the Shop is one step: the paint box, then the Shop itself (to Dress up's slots, on the Shop's door).
    back() {
      const shop = shopOf();
      if (shop.paint) { setFocusAfter(`[data-dr-shop-paint="${shop.paint.replace(/["\\]/g, '')}"]`); dispatch({ type: 'shop-paint', id: null }); }
      else { shopScreen(onChange)?.shopClick({ drShopBack: '' }, { dispatch, getUi }) ?? dispatch({ type: 'shop', open: false }); setFocusAfter('[data-dr-shop]'); }
      rerender();
      return true;
    },
    // A Shop control (true when it was one). `byKey`: the tap was the focused control, so focus follows it.
    click(/** @type {DOMStringMap} */ d, /** @type {boolean} */ byKey, /** @type {boolean} */ byPad) {
      if (d.drShop !== undefined) { dispatch({ type: 'shop', open: true }); setFocusAfter(byPad ? SHOP_TAB : null); rerender(); return true; }
      const was = getUi().shop, mod = was ? shopScreen(onChange) : null; // shopFocus reads the Shop as it was before the press
      if (!mod?.shopClick(d, { dispatch, getUi })) return false;
      if (byKey) setFocusAfter(mod.shopFocus(d, was) ?? null);
      rerender();
      return true;
    },
    bought(/** @type {string} */ id) { if (getUi().shop) { dispatch({ type: 'shop-bought', id }); twirlNext = true; } },
    afterRender(/** @type {{ twirl?: () => boolean }} */ stage) { if (twirlNext) { twirlNext = false; stage.twirl?.(); } },
  };
}
