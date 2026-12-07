// The Cart tab of the den shop (src/ui/denshop.js asks for it, src/ui/denshopview.js handles its buttons): this week's four
// pieces, each with a picture (its emoji), a name and a price, and a line saying what comes next week. Pure: the save in, HTML
// out; everything that reaches the HTML is a catalog string and goes through escapeHtml anyway. Rules and rows: src/cart.js.
import { escapeHtml } from '../escapehtml.js';
import { PAW } from './pawicon.js';
import { cartOn, cartWeek, cartPieces, CART_WEEKS } from '../cart.js';

/** @param {{ points?: number, den?: { owned?: string[] }, unlocked?: { accessories?: string[] } } | null | undefined} state @param {Date | number} [now] @returns {string} */
export function renderCartHtml(state, now = new Date()) {
  if (!cartOn()) return '';
  const points = typeof state?.points === 'number' && state.points > 0 ? state.points : 0;
  const week = cartWeek(now);
  const have = new Set([...(state?.den?.owned ?? []), ...(state?.unlocked?.accessories ?? [])]);
  const cards = cartPieces(week).map((p) => {
    const pic = `<span class="ds-pic" aria-hidden="true">${escapeHtml(p.emoji)}</span>`;
    const what = escapeHtml(p.kind === 'wear' ? 'To wear' : 'For your den');
    const head = `<div class="ds-name">${pic} ${escapeHtml(p.name)} <span class="ds-name-sub">${what}</span></div>`;
    const id = escapeHtml(p.id), price = escapeHtml(String(p.price));
    if (have.has(p.id)) return `<div class="ds-card owned" data-cart-item="${id}">${head}<div class="ds-act"><span class="ds-tag">✓ Yours</span></div></div>`;
    if (points >= p.price) return `<div class="ds-card" data-cart-item="${id}">${head}<div class="ds-act"><button type="button" class="ds-buy" data-cart-buy="${id}" aria-label="Buy ${escapeHtml(p.name)} — ${price} paw points">Buy — ${price} ${PAW}</button></div></div>`;
    return `<div class="ds-card locked" data-cart-item="${id}">${head}<div class="ds-act"><span class="ds-tag" aria-label="${price} paw points">${price} ${PAW}</span><span class="ds-need">Need ${Math.max(1, Math.ceil(p.price - points))} more</span></div></div>`;
  }).join('');
  const next = cartPieces((week + 1) % CART_WEEKS).map((p) => escapeHtml(p.name)).join(', ');
  return `<p class="ds-hint">🛒 The Travelling Cart is here! 4 new things this week.</p><div class="ds-cards">${cards}</div><p class="ds-hint">Next week: ${next}</p>`;
}
