// Points, codes, presents and the shop: createProgression's methods that give, take and spend points (src/progression.js spreads them in).
/** @typedef {import('./types/save.js').RedeemReward} RedeemReward */
/** @typedef {import('./types/save.js').RedeemResult} RedeemResult */
/** @typedef {import('./types/save.js').ProgCtx} ProgCtx */
import { CATALOG } from './progcatalogue.js';
import { asFiniteNonNeg, asFiniteNonNegInt, REDEEMED_MAX, REDEEM_HASH_RE } from './progsanitize.js';
import { cartOpen } from './cart.js'; import { newshopOn } from './shophook.js';
import { areaShown } from './edition.js';
import { shelfOpen } from './holidays.js';
import { sanitizeEvents, eventWear, eventWearOnOpen, isEventId, eventKey, eventPresent } from './giftevents.js';
import { areaOffer } from './areaoffer.js';

/** @typedef {{ name: string, price: number, slot: string, prize?: boolean, code?: boolean, season?: string, cart?: string, shop?: string, requires?: { area: string, walks: number } }} Item */
// The catalogue by any kind and id (the same object; typed for lookups by a string).
const SHELVES = /** @type {Record<string, Record<string, Item>>} */ (/** @type {unknown} */ (CATALOG));

/** @param {ProgCtx} ctx */
export function shopApi(ctx) {
  const { save } = ctx;
  return {
    // redeemCode(hash, reward): once per hash per save. Pays points and refunds
    // to state.points ONLY (never lifetimePoints, like the Rosa refund). Items
    // are unlocked, not equipped; ones already owned are refunded at price.
    // An area from a code skips its walk and price gates (the owner's way to
    // open an area directly, e.g. the Docks for a performance check).
    /** @param {unknown} hash @param {RedeemReward | null | undefined} reward @returns {RedeemResult} */
    redeemCode(hash, reward) {
      if (typeof hash !== 'string' || !REDEEM_HASH_RE.test(hash)) return { ok: false, reason: 'bad-hash' };
      if (ctx.state.redeemed.includes(hash)) return { ok: false, reason: 'used' };
      let points = asFiniteNonNegInt(reward?.points, 0);
      const items = [];
      for (const kind of /** @type {const} */ (['cats', 'accessories', 'areas'])) {
        const ids = Array.isArray(reward?.[kind]) ? reward[kind] : [];
        for (const id of new Set(ids)) {
          if (typeof id !== 'string' || !Object.hasOwn(SHELVES[kind], id)) continue;
          // Prizes are won by visiting only: no unlock, and no refund either.
          // A gift outfit (`code`) is the one kind of prize a code may give.
          if (SHELVES[kind][id].prize && !SHELVES[kind][id].code) continue;
          const owned = ctx.state.unlocked[kind].includes(id);
          const refund = owned ? SHELVES[kind][id].price : 0;
          if (!owned) ctx.state.unlocked[kind].push(id);
          points += refund;
          items.push({ kind, id, name: SHELVES[kind][id].name, owned, refund });
        }
      }
      // Gift events (src/giftevents.js): known ids only, each kept once. An
      // event's own outfits are owned from now (and rebuilt on every load).
      const events = Array.isArray(reward?.events) ? [...new Set(reward.events.filter(isEventId))] : [];
      const opened = events.filter((ev) => !ctx.state.events.some((had) => eventKey(had) === eventKey(ev)));
      if (events.length) ctx.state.events = sanitizeEvents([...ctx.state.events, ...events]);
      for (const ev of events) {
        for (const id of eventWear(ev)) {
          if (!Object.hasOwn(CATALOG.accessories, id) || ctx.state.unlocked.accessories.includes(id)) continue;
          ctx.state.unlocked.accessories.push(id);
          items.push({ kind: 'accessories', id, name: CATALOG.accessories[id].name, owned: false, refund: 0 });
        }
      }
      // An event opened by this code (not one the save already had) dresses
      // the cat in its own outfit at once: her Birthday Hat goes straight on.
      for (const ev of opened) {
        const id = eventWearOnOpen(ev);
        const item = id ? CATALOG.accessories[id] : null;
        if (item && ctx.state.unlocked.accessories.includes(id)) /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (ctx.state.equipped))[item.slot] = id;
      }
      ctx.state.points += points;
      ctx.state.redeemed = [...ctx.state.redeemed, hash].slice(-REDEEMED_MAX);
      save();
      // events (when it switched any on) and confetti (a one-time burst on
      // home, passed back, never kept) are there only when the code has them.
      /** @type {Extract<RedeemResult, { ok: true }>} */
      const out = { ok: true, items, points };
      if (events.length) out.events = events;
      if (reward?.confetti === true) out.confetti = true;
      return out;
    },
    // hasEvent(id) -> true when a gift code has switched event `id` on for
    // this save (the camp gathering reads the birthday through this).
    // Whether its window is still open is giftevents.js eventWindowOpen's.
    /** @param {string} id @returns {boolean} */
    hasEvent(id) {
      return isEventId(id) && ctx.state.events.some((had) => eventKey(had) === eventKey(id));
    },
    // openPresent(eventId) -> the cat id it gave, or null. Event `eventId`'s
    // present, once per save: the save must have the event and not own the
    // cat yet. She owns the cat from now; the cat she plays as stays the same
    // (the owner: the kitten joins her cats, nothing is swapped).
    /** @param {string} eventId @returns {string | null} */
    openPresent(eventId) {
      const cat = ctx.api.hasEvent(eventId) ? eventPresent(eventId) : null;
      if (!cat || !Object.hasOwn(CATALOG.cats, cat) || ctx.state.unlocked.cats.includes(cat)) return null;
      ctx.state.unlocked.cats.push(cat);
      save();
      return cat;
    },
    // True while event `eventId`'s present is still wrapped for this save.
    /** @param {string} eventId @returns {boolean} */
    presentWaiting(eventId) {
      const cat = ctx.api.hasEvent(eventId) ? eventPresent(eventId) : null;
      return !!cat && Object.hasOwn(CATALOG.cats, cat) && !ctx.state.unlocked.cats.includes(cat);
    },
    // -------------------------------------------------------------------
    // deductPoints(n) → the number of points ACTUALLY deducted (0 if none).
    //
    // v20 Ruffled Fur, D3, and read this before reusing it: THIS IS THE ONLY
    // PLACE IN THE CODEBASE PERMITTED TO SUBTRACT OUTSIDE buy(). It exists
    // for exactly one caller — the scuffle a cross cat starts when you crowd
    // it (see SCUFFLE_COST in src/enemies.js) — which the user explicitly
    // asked to carry a real point cost, the first negative award in
    // nineteen waves. A second caller is a spec decision, not a refactor.
    //
    // It touches state.points ONLY, floored at zero, and NEVER
    // state.lifetimePoints. That split is the whole reason a negative award
    // can exist here at all:
    //
    //   * state.points is spendable and already goes down — buy() and
    //     buyDenItem() deduct it for cats, hats and den furniture. Taking
    //     some away means fewer hats this week, which is the sting that was
    //     asked for.
    //   * state.lifetimePoints is MONOTONIC and is the sole input to
    //     rankFor. A rank must never go backwards: a title a child earned
    //     cannot be taken away by a bad roll, and a cloud save must never
    //     appear to regress. Three tests pin non-demotion
    //     (progression.test.js:147, :285, :789).
    //
    // Returns the amount actually taken so the caller can gate its toast and
    // its FX on a deduction having really happened — a player already at
    // zero points gets the hiss and the freeze but no phantom "-5" message.
    // `n` is coerced rather than trusted (a NaN would poison state.points
    // permanently, exactly like the state.walks.docks NaN trap), and a
    // negative or zero n is a no-op rather than a sneaky way to ADD points
    // through the one method allowed to subtract.
    // -------------------------------------------------------------------
    /** @param {unknown} n @returns {number} */
    deductPoints(n) {
      const amount = asFiniteNonNegInt(n, 0);
      if (amount <= 0) return 0;
      const before = asFiniteNonNeg(ctx.state.points, 0);
      const after = Math.max(0, before - amount);
      if (after === before) return 0;
      ctx.state.points = after;
      save();
      return before - after;
    },
    /** @param {'cats' | 'accessories' | 'areas'} kind @param {string} id @returns {boolean} */
    isUnlocked(kind, id) {
      return ctx.state.unlocked[kind].includes(id);
    },
    /** @param {'cats' | 'accessories' | 'areas'} kind @param {string} id @returns {boolean} */
    canBuy(kind, id) {
      const item = SHELVES[kind][id];
      if (!item || item.prize || ctx.api.isUnlocked(kind, id)) return false;
      // A seasonal shop item is sold only while its shelf is open (its holiday's window and the week before).
      if (kind === 'accessories' && ((item.season && !shelfOpen(item.season, new Date())) || !cartOpen(item.cart) || (item.shop && !newshopOn()))) return false; // (a cart piece: only in its week, with the cart on; a bigger-shop piece with ?newshop on)
      // A place asks areaOffer, which knows a kept offer; cats and wear their catalog entry.
      const offer = kind === 'areas' ? areaOffer(ctx.state, CATALOG, id) : item;
      if (!offer || ctx.state.points < offer.price) return false;
      if (offer.requires && ctx.state.walks[offer.requires.area] < offer.requires.walks) return false;
      // A place behind a switch (the gates, the Treehouse, the Jungle) is not for sale while it is off.
      if (kind === 'areas' && !areaShown(item)) return false;
      return true;
    },
    /** @param {'cats' | 'accessories' | 'areas'} kind @param {string} id @returns {boolean} */
    buy(kind, id) {
      if (!ctx.api.canBuy(kind, id)) return false;
      ctx.state.points -= kind === 'areas' ? /** @type {{ price: number }} */ (areaOffer(ctx.state, CATALOG, id)).price : SHELVES[kind][id].price;
      ctx.state.unlocked[kind].push(id);
      // A bought place needs no kept offer: drop its mark so none goes stale.
      if (kind === 'areas') ctx.state.keptOffers = ctx.state.keptOffers.filter((k) => k !== id);
      save();
      return true;
    },
  };
}
