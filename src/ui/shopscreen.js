// The Shop (2026-12-22, ?newshop=1, off): the bigger shop's forty things to wear, browsed by collection, inside Dress up.
// Lazy: loaded through src/ui/shopload.js when Dress up opens with the shop on. Pure HTML in, a tap's meaning out; the
// buying itself is the dressing room's (src/ui/dressingroomacts.js onAcc: try, buy, wear, off), so a tile here uses the
// same data-dr-acc / data-dr-act buttons as the slot picker, and the confirm card asks before any paws are spent.
// Every control is a <button>: a pad (src/gamepadnav.js), a keyboard and a finger reach each one; the pressed collection
// is the pad's first choice (data-pad-default), and Circle / Escape goes back one step (paint, then the Shop, then Dress up).
// No chance, no timers, no "last day": a "New" dot only waits for her to look (src/shopseen.js).
import { SHOP_WEAR, shopKit } from '../shophook.js';
import { tintsOn, takesPattern, tintOf, setTint, TINT_COUNT } from '../shoptints.js';
import { seenCollections, markSeen } from '../shopseen.js';
import { escapeHtml } from '../escapehtml.js';
import './shop.css';
import { PAW } from './pawicon.js';

// The eight collections, in the shop's own order (src/shophook.js), with the words and the picture on their tab.
export const COLLECTIONS = Object.freeze([...new Set(Object.values(SHOP_WEAR).map((r) => r.shop))]);
export const COLLECTION_NAMES = Object.freeze(/** @type {Record<string, string>} */ ({ harbour: 'Harbour', peak: 'Mountain', comet: 'Space', garden: 'Garden', baker: 'Bakery', castle: 'Castle', tune: 'Music', candy: 'Sweets' }));
export const COLLECTION_ICONS = Object.freeze(/** @type {Record<string, string>} */ ({ harbour: '⚓', peak: '🏔️', comet: '🚀', garden: '🌼', baker: '🥐', castle: '🏰', tune: '🎵', candy: '🍭' }));
export const AFFORD = 'afford'; // the "I can buy" tab: what her paws reach now, from every collection
const SLOT_WORDS = Object.freeze(/** @type {Record<string, string>} */ ({ collar: 'collar', neck: 'scarf', head: 'hat', face: 'face', body: 'coat', back: 'back', feet: 'feet' }));
// The colour swatches: the kit's eight colours (src/cat/shoptint.js TINT_COLOURS), named for a screen reader.
export const TINT_NAMES = Object.freeze(['As it came', 'Red', 'Orange', 'Yellow', 'Green', 'Teal', 'Blue', 'Purple', 'Pink']);
const SWATCH = Object.freeze(['#d84a3a', '#e8862c', '#f2c14e', '#4a9a5a', '#2fa0a0', '#3a6ad8', '#8a5ac8', '#e87aa8']); // the same hexes, for CSS
export const PATTERN_NAMES = Object.freeze(['Plain', 'Stripes', 'Two-tone']);

/** @typedef {{ col: string | null, sort: 'low' | 'high', paint: string | null, bought: string | null }} ShopUi */
/** @typedef {{ points?: unknown, unlocked?: { accessories?: unknown }, equipped?: Record<string, unknown> | null } | null | undefined} ShopState */
const num = (/** @type {unknown} */ v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const ownedOf = (/** @type {ShopState} */ s) => { const a = s?.unlocked?.accessories; return new Set(Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []); };

/** The collection on show: hers, or the first one she has not looked at yet, or the first. */
export function shownCollection(/** @type {ShopUi | null | undefined} */ shop) {
  const c = shop?.col;
  if (c === AFFORD || (typeof c === 'string' && COLLECTIONS.includes(c))) return c;
  const seen = seenCollections();
  return COLLECTIONS.find((x) => !seen.has(x)) ?? COLLECTIONS[0];
}
/** Any collection she has not opened yet (the Shop door's dot). */
export const anyNew = () => COLLECTIONS.some((c) => !seenCollections().has(c));

/** The ids on show, in her order: a collection's five, or every piece she can buy now (not owned, within her paws). */
export function shownIds(/** @type {ShopState} */ state, /** @type {ShopUi | null | undefined} */ shop) {
  const col = shownCollection(shop);
  const owned = ownedOf(state);
  const points = num(state?.points);
  const ids = Object.keys(SHOP_WEAR).filter((id) => (col === AFFORD ? !owned.has(id) && SHOP_WEAR[id].price <= points : SHOP_WEAR[id].shop === col));
  const dir = shop?.sort === 'high' ? -1 : 1;
  return ids.map((id, i) => ({ id, i })).sort((a, b) => dir * (SHOP_WEAR[a.id].price - SHOP_WEAR[b.id].price) || a.i - b.i).map((x) => x.id);
}

const attrs = (/** @type {string} */ id, /** @type {string} */ act) => `data-dr-acc="${escapeHtml(id)}" data-dr-act="${act}"`;
/** @typedef {{ owned: Set<string>, points: number, equipped: Record<string, unknown>, tryOn: { slot: string, id: string } | null | undefined, thumbs: { accessories?: Record<string, string> } | null | undefined, fresh: boolean, paint: boolean, catalog: { accessories: Record<string, { name?: string }> } }} TileCtx */
function tileHtml(/** @type {string} */ id, /** @type {TileCtx} */ c) {
  const row = SHOP_WEAR[id];
  const name = escapeHtml(c.catalog.accessories[id]?.name ?? row.name);
  const slot = row.slot ?? '';
  const pic = c.thumbs?.accessories?.[id];
  const picHtml = `<span class="shop-pic" aria-hidden="true">${pic ? `<img src="${escapeHtml(pic)}" alt="">` : escapeHtml(COLLECTION_ICONS[row.shop] ?? '')}</span>`;
  const owned = c.owned.has(id);
  const trying = c.tryOn?.id === id;
  const on = owned && c.equipped[slot] === id && !(c.tryOn && c.tryOn.slot === slot && c.tryOn.id !== id);
  const fresh = c.fresh && !owned ? '<span class="shop-new">New</span>' : '';
  let acts = '';
  if (on) acts = `<button class="shop-act on" ${attrs(id, 'off')}>On ✓</button>`
    + (c.paint ? `<button class="shop-act shop-paint" data-dr-shop-paint="${escapeHtml(id)}">🎨 Colour</button>` : '');
  else if (owned) acts = `<button class="shop-act" ${attrs(id, 'wear')}>Wear</button>`;
  else {
    acts = `<button class="shop-act shop-try${trying ? ' on' : ''}" ${attrs(id, 'try')} aria-pressed="${trying}">${trying ? 'Trying ✓' : 'Try on'}</button>`;
    acts += c.points >= row.price
      ? `<button class="shop-act shop-buy" ${attrs(id, 'buy')}>Buy — ${Number(row.price)} ${PAW}</button>`
      : `<span class="shop-short">${row.price - c.points} 🐾 more to go</span>`;
  }
  const price = owned ? '<span class="shop-price yours">Yours</span>' : `<span class="shop-price">${Number(row.price)} 🐾</span>`;
  return `<div class="shop-tile${owned ? ' owned' : ''}${on ? ' worn' : ''}${trying ? ' trying' : ''}" role="group" aria-label="${name}">`
    + `${fresh}${picHtml}<span class="shop-name">${name}<small>${escapeHtml(SLOT_WORDS[slot] ?? '')}</small></span>${price}<span class="shop-acts">${acts}</span></div>`;
}

function paintHtml(/** @type {string} */ id, /** @type {{ accessories: Record<string, { name?: string }> }} */ catalog) {
  const [c, p] = tintOf(id);
  const name = escapeHtml(catalog.accessories[id]?.name ?? SHOP_WEAR[id]?.name ?? id);
  const swatchesHtml = () => Array.from({ length: TINT_COUNT + 1 }, (_, i) => `<button class="shop-swatch${i ? '' : ' plain'}" data-dr-tint="${Number(i)}" aria-pressed="${c === i}" aria-label="${escapeHtml(TINT_NAMES[i])}" title="${escapeHtml(TINT_NAMES[i])}"${i ? ` style="--sw:${SWATCH[i - 1]}"` : ''}>${i ? '' : '✕'}</button>`).join('');
  const pats = takesPattern(id) ? `<div class="shop-patterns" role="group" aria-label="Pattern">${PATTERN_NAMES.map((n, i) => `<button class="shop-pattern" data-dr-pattern="${i}" aria-pressed="${p === i}">${escapeHtml(n)}</button>`).join('')}</div>` : '';
  return `<div class="shop-paintbox" role="group" aria-label="Colour for ${name}"><p class="shop-paint-title">🎨 ${name}</p>`
    + `<div class="shop-swatches">${swatchesHtml()}</div>${pats}<button class="shop-paint-done" data-dr-paint-done>Done ✓</button></div>`;
}

/**
 * The Shop's HTML, in place of Dress up's slots.
 * @param {{ state: ShopState, catalog: { accessories: Record<string, { name?: string }> }, shop: ShopUi, tryOn: { slot: string, id: string } | null, thumbs?: { accessories?: Record<string, string> } | null }} a
 */
export function renderShopHtml({ state, catalog, shop, tryOn, thumbs }) {
  const col = shownCollection(shop);
  const seen = seenCollections();
  const points = num(state?.points);
  const owned = ownedOf(state);
  const equipped = /** @type {Record<string, unknown>} */ (state?.equipped && typeof state.equipped === 'object' ? state.equipped : {});
  const tab = (/** @type {string} */ c, /** @type {string} */ icon, /** @type {string} */ words, /** @type {boolean} */ fresh) => `<button class="shop-tab${c === col ? ' on' : ''}" data-dr-shop-col="${c}" aria-pressed="${c === col}"${c === col ? ' data-pad-default' : ''}>`
    + `<span aria-hidden="true">${icon}</span>${escapeHtml(words)}${fresh ? '<span class="shop-dot" aria-label="new"></span>' : ''}</button>`;
  const tabs = COLLECTIONS.map((c) => tab(c, COLLECTION_ICONS[c] ?? '', COLLECTION_NAMES[c] ?? c, !seen.has(c))).join('') + tab(AFFORD, '🐾', 'I can buy', false);
  const ids = shownIds(state, shop);
  const paint = tintsOn() && !!shopKit();
  const fresh = col !== AFFORD && !seen.has(col);
  const ctx = { owned, points, equipped, tryOn, thumbs, fresh, paint, catalog };
  const tiles = ids.length ? ids.map((id) => tileHtml(id, ctx)).join('')
    : `<p class="shop-empty">${owned.size && Object.keys(SHOP_WEAR).every((id) => owned.has(id)) ? 'You have every piece!' : 'Nothing yet: walks bring more paws.'}</p>`;
  const painting = paint && shop.paint && owned.has(shop.paint) ? paintHtml(shop.paint, catalog) : '';
  return `<div class="shop" aria-label="Shop">
    <div class="shop-head"><button class="shop-back" data-dr-shop-back>‹ Back</button><p class="dr-label">Shop</p><span class="shop-purse">You have ${points} ${PAW}</span></div>
    <div class="shop-tabs" role="group" aria-label="Collections">${tabs}</div>
    <div class="shop-bar"><button class="shop-sort" data-dr-shop-sort>${shop.sort === 'high' ? 'Dearest first ↓' : 'Cheapest first ↑'}</button></div>
    ${shop.bought && owned.has(shop.bought) ? '<p class="shop-bought" role="status">It\'s on! Have a look.</p>' : ''}
    ${painting}
    <div class="shop-grid">${tiles}</div>
  </div>`;
}

/**
 * A Shop control's tap (true when it was one). The buttons that buy and wear are data-dr-acc, the dressing room's own.
 * @param {Record<string, string | undefined>} d
 * @param {{ dispatch: (a: Record<string, unknown>) => void, getUi: () => { shop?: ShopUi | null } }} ctx
 */
export function shopClick(d, { dispatch, getUi }) {
  const shop = getUi().shop;
  if (!shop) return false;
  if (d.drShopBack !== undefined) { markSeen(shownCollection(shop)); dispatch({ type: 'shop', open: false }); }
  else if (d.drShopCol !== undefined) { markSeen(shownCollection(shop)); dispatch({ type: 'shop-col', col: d.drShopCol }); }
  else if (d.drShopSort !== undefined) dispatch({ type: 'shop-sort' });
  else if (d.drShopPaint !== undefined) dispatch({ type: 'shop-paint', id: shop.paint === d.drShopPaint ? null : d.drShopPaint });
  else if (d.drPaintDone !== undefined) dispatch({ type: 'shop-paint', id: null });
  else if (d.drTint !== undefined || d.drPattern !== undefined) {
    if (!shop.paint || !tintsOn()) return true;
    const [c, p] = tintOf(shop.paint);
    if (d.drTint !== undefined) { const n = Number(d.drTint); if (Number.isInteger(n) && n >= 0 && n <= TINT_COUNT) setTint(shop.paint, n, n ? p : 0); }
    else { const n = Number(d.drPattern); if (Number.isInteger(n) && n >= 0 && n <= 2) setTint(shop.paint, c || 1, n); }
  } else return false;
  return true;
}

/** Where a keyboard or pad press lands after the render it caused (null: not a Shop control). */
export function shopFocus(/** @type {Record<string, string | undefined>} */ d, /** @type {ShopUi | null | undefined} */ shop) {
  const q = (/** @type {unknown} */ v) => String(v).replace(/["\\]/g, '');
  if (d.drShopCol !== undefined) return `[data-dr-shop-col="${q(d.drShopCol)}"]`;
  if (d.drShopSort !== undefined) return '[data-dr-shop-sort]';
  if (d.drShopPaint !== undefined) return shop?.paint === d.drShopPaint ? `[data-dr-shop-paint="${q(d.drShopPaint)}"]` : '[data-dr-tint][aria-pressed="true"]';
  if (d.drPaintDone !== undefined) return shop?.paint ? `[data-dr-shop-paint="${q(shop.paint)}"]` : null;
  if (d.drTint !== undefined) return `[data-dr-tint="${q(d.drTint)}"]`;
  if (d.drPattern !== undefined) return `[data-dr-pattern="${q(d.drPattern)}"]`;
  if (d.drShopBack !== undefined) return '[data-dr-shop]';
  return null;
}
