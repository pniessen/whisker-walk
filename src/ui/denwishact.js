// What the Wishes tab's buttons do (the den shop view, src/ui/denshopview.js, hands in its own pieces): ask first, then the
// progression takes the paws (grantDenWish, holdDenFeast), the keepsake appears in the running den (refreshWishes, game/walkdencats.js)
// and the sheet says what happened. Rules: src/denwishes.js; the tab's HTML: src/ui/denwishes.js.
import { denCatNames } from './denwishes.js';
import { phrase } from '../clanphrases.js';
import { spendAsk } from './confirmcard.js';
import { WISH_KINDS } from '../denwishes.js';
import { WISH_PRICES, FEAST_PRICES, feastOffer, grantWish, holdFeast } from '../denwishrules.js';
import { totalWalks } from '../catrole.js';
import { cartOn } from '../cart.js';

const q = (/** @type {unknown} */ v) => String(v).replace(/["\\]/g, '');

/** @typedef {{ querySelector?: (sel: string) => { focus?: () => void } | null }} Sheet */
/** @param {{ progression: ReturnType<typeof import('../progression.js').createProgression>, sync: { autoSync?: () => void } | null, hud: { setPoints?: (n: number) => void } | null, getSession: () => { denCats?: { refreshWishes?: (s: unknown) => void } } | null, confirm: { ask: (o: object) => void }, sheet: Sheet, render: () => void, setNote: (s: string) => void }} o */
export function createWishActions({ progression, sync, hud, getSession, confirm, sheet, render, setNote }) {
  const cats = () => denCatNames(progression.state);
  const tabIds = () => ['shop', 'things', ...(cartOn() ? ['cart'] : []), ...(cats().length ? ['wishes'] : [])];
  /** The tab a step left (-1) or right (1) of the current one. @param {string | null} tab @param {number} step */
  const nextTab = (tab, step) => { const ids = tabIds(); const i = ids.indexOf(tab ?? (progression.state?.den?.owned?.length ? 'things' : 'shop')); return ids[(i + step + ids.length) % ids.length]; };
  const done = (/** @type {string} */ line) => {
    sync?.autoSync?.();
    hud?.setPoints?.(progression.state.points);
    setNote(line);
    getSession()?.denCats?.refreshWishes?.(progression.state);
    render();
    sheet.querySelector?.('.ds-done')?.focus?.();
  };
  return {
    tabIds,
    nextTab,
    /** A click inside the sheet: true when it was a Give or Hold button. @param {{ closest: (s: string) => { dataset: Record<string, string> } | null }} t */
    click(t) {
      const give = t.closest('[data-wish-give]');
      if (give) { this.askWish(give.dataset.wishGive); return true; }
      const hold = t.closest('[data-feast-hold]');
      if (hold) { this.askFeast(Number(hold.dataset.feastHold)); return true; }
      return false;
    },
    askWish(/** @type {string} */ name) {
      const n = progression.state?.denWishes?.granted?.[name] ?? 0;
      if (!cats().includes(name) || n >= WISH_KINDS.length || !(progression.state.points >= WISH_PRICES[n])) return;
          confirm.ask({
        ...spendAsk({ name: phrase('wish.give', name, n), price: WISH_PRICES[n], points: progression.state.points }),
        returnFocus: () => sheet.querySelector?.(`[data-wish-give="${q(name)}"]`)?.focus?.(),
        onYes: () => { if (progression.applyDenWishes((s) => grantWish(s, name, totalWalks(s.walks)))) done(phrase('wish.done', name, n)); else render(); },
      });
    },
    askFeast(/** @type {number} */ i) {
      const tamed = cats().length;
      if (feastOffer(progression.state.denWishes, tamed) !== i || !(progression.state.points >= FEAST_PRICES[i])) return;
      confirm.ask({
        ...spendAsk({ name: phrase('feast.give'), price: FEAST_PRICES[i], points: progression.state.points }),
        returnFocus: () => sheet.querySelector?.('[data-feast-hold]')?.focus?.(),
        onYes: () => { if (progression.applyDenWishes((s) => holdFeast(s, i, tamed))) done(phrase('feast.done')); else render(); },
      });
    },
  };
}
