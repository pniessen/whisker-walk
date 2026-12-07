// The Wishes tab of the den shop (src/ui/denshop.js asks for it, src/ui/denshopview.js handles its buttons): each tamed cat's
// next wish with a Give button, the keepsakes it already has, and the feast on offer. Pure: the save in, HTML out; every
// name from the save goes through escapeHtml. The rules are src/denwishes.js, the words src/denwishwords.js.
import { escapeHtml } from '../escapehtml.js';
import { PAW } from './pawicon.js';
import { phrase } from '../clanphrases.js';
import '../denwishwords.js';
import { denResidents } from '../colony.js';
import { totalWalks } from '../catrole.js';
import { wishState, wishesGranted, WISH_PRICES, FEAST_PRICES, feastOffer } from '../denwishrules.js';
import { WISH_KINDS, FEAST_AT } from '../denwishes.js';

/** @typedef {import('../types/save.js').State} State */
const num = (/** @type {unknown} */ v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);

/** The names of the cats that live in the den, in taming order. @param {Partial<State> | null | undefined} state @returns {string[]} */
export const denCatNames = (state) => (state?.colony ? denResidents(state.colony).map((r) => r.cat.name) : []);

/** The tab's HTML ('' when no tame cat lives in the den: the tab is then not shown). @param {Partial<State> | null | undefined} state @returns {string} */
export function renderWishesHtml(state, names = denCatNames(state)) {
  if (!names.length) return '';
  const w = state?.denWishes ?? { granted: {}, at: {}, feasts: [] };
  const points = num(state?.points);
  const walks = totalWalks(state?.walks);
  const rows = names.map((name) => {
    const n = wishesGranted(w, name);
    const has = WISH_KINDS.slice(0, n).map((_k, i) => `<span class="ds-tag">${escapeHtml(phrase('wish.has', i))}</span>`).join(' ');
    const st = wishState(w, name, walks);
    let act;
    if (st === 'done') act = `<span class="ds-need">${escapeHtml(phrase('wish.all', name))}</span>`;
    else if (st === 'wait') act = `<span class="ds-need">${escapeHtml(phrase('wish.wait', name))}</span>`;
    else {
      const price = WISH_PRICES[n];
      const ask = `<span class="ds-name-sub">${escapeHtml(phrase('wish.ask', name, n))}</span>`;
      act = points >= price
        ? `${ask}<button type="button" class="ds-buy" data-wish-give="${escapeHtml(name)}">${escapeHtml(phrase('wish.button', price))} ${PAW}</button>`
        : `${ask}<span class="ds-tag" aria-label="${escapeHtml(String(price))} paw points">${escapeHtml(String(price))} ${PAW}</span><span class="ds-need">Need ${Math.max(1, Math.ceil(price - points))} more</span>`;
    }
    return `<div class="ds-card${st === 'ready' && points >= WISH_PRICES[n] ? '' : ' locked'}" data-wish-cat="${escapeHtml(name)}"><div class="ds-name">${escapeHtml(name)} ${has}</div><div class="ds-act">${act}</div></div>`;
  }).join('');
  const i = feastOffer(w, names.length);
  let feast;
  if (i >= 0) {
    const price = FEAST_PRICES[i];
    feast = `<div class="ds-card${points >= price ? '' : ' locked'}"><div class="ds-name">${escapeHtml(phrase('feast.title'))}</div><div class="ds-act"><span class="ds-name-sub">${escapeHtml(phrase('feast.offer', names.length))}</span>${points >= price
      ? `<button type="button" class="ds-buy" data-feast-hold="${escapeHtml(String(i))}">${escapeHtml(phrase('feast.button', price))} ${PAW}</button>`
      : `<span class="ds-tag">${escapeHtml(String(price))} ${PAW}</span><span class="ds-need">Need ${Math.max(1, Math.ceil(price - points))} more</span>`}</div></div>`;
  } else {
    const next = FEAST_AT.find((n) => n > names.length && !w.feasts.includes(n));
    feast = `<p class="ds-hint">${escapeHtml(w.feasts.length ? phrase('feast.held', w.feasts.length) : '')}${next ? ` ${escapeHtml(phrase('feast.next', next))}` : ''}</p>`;
  }
  return `<div class="ds-cards">${feast}${rows}</div>`;
}
