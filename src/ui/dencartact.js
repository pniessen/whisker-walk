// What the Cart tab's Buy buttons do (the den shop view, src/ui/denshopview.js, hands in its own pieces). A den piece buys like any den
// piece (askDen: the view's own question, then "Place it now"); a piece to wear is asked about here, bought from the same purse and
// left in the dressing room. Rules and rows: src/cart.js; the tab's HTML: src/ui/dencart.js.
import { spendAsk } from './confirmcard.js';
import { CART_BY_ID } from '../cart.js';

const q = (/** @type {unknown} */ v) => String(v).replace(/["\\]/g, '');

/** @param {{ progression: ReturnType<typeof import('../progression.js').createProgression>, sync: { autoSync?: () => void } | null, hud: { setPoints?: (n: number) => void } | null, confirm: { ask: (o: object) => void }, sheet: { querySelector?: (sel: string) => { focus?: () => void } | null }, render: () => void, setNote: (s: string) => void, askDen: (id: string) => void }} o */
export function createCartActions({ progression, sync, hud, confirm, sheet, render, setNote, askDen }) {
  /** @param {string} id */
  function ask(id) {
    const p = CART_BY_ID[id];
    if (!p) return;
    if (p.kind === 'den') { askDen(id); return; }
    if (progression.isUnlocked('accessories', id) || !progression.canBuy('accessories', id)) return;
    confirm.ask({
      ...spendAsk({ name: p.name, price: p.price, points: progression.state?.points }),
      returnFocus: () => sheet.querySelector?.(`[data-cart-buy="${q(id)}"]`)?.focus?.(),
      onYes: () => {
        if (!progression.buy('accessories', id)) return;
        sync?.autoSync?.();
        hud?.setPoints?.(progression.state.points);
        setNote(`${p.name} is yours! Find it in Dress up.`);
        render();
        sheet.querySelector?.('.ds-done')?.focus?.();
      },
    });
  }
  return {
    /** True when the click was a Cart buy button. @param {{ closest?: (s: string) => { dataset: Record<string, string> } | null }} t */
    click(t) {
      const b = t.closest?.('[data-cart-buy]');
      if (!b) return false;
      ask(b.dataset.cartBuy);
      return true;
    },
  };
}
