// What a tap in the dressing room does to the save: buy and wear cats, accessories and outfits, pick a place, the cats
// the builder makes and removes (split out of dressingroomview.js, which wires the context and the click dispatch).
import { areaShown, placeName } from '../edition.js';
import { spendAsk } from './confirmcard.js';
import { areaOffer } from '../areaoffer.js';
import { MORE_SLOTS_PRICE } from '../customcats.js';
import { phrase } from '../clanphrases.js';
import { newBuilder, editBuilder, isDirty, buildBuilderModel } from './catbuilder.js';
import { has } from './dressingroomsnaps.js';

/** @typedef {import('../types/save.js').CustomCat} MyCat */
/**
 * @param {{ progression: ReturnType<typeof import('../progression.js').createProgression>, catalog: typeof import('../progression.js').CATALOG, confirmSpend: ((ask: Record<string, unknown>) => boolean) | null,
 *   onPlaced?: ((id: string, outcome: unknown) => void) | null, dispatch: (a: Record<string, unknown>) => void,
 *   getUi: () => import('./dressingroomstate.js').DressingUi, myCats: () => MyCat[], autoSync: () => void, profileChanged: () => void,
 *   setFocusAfter: (v: string | null) => void, rerender: () => void,
 *   builderOp: (a: import('../types/ui-dressing.js').BuilderAction) => void, markDone: () => void, onCatSaved?: (() => void) | null }} ctx
 */
export function createDressingActs({ progression, catalog, confirmSpend, onPlaced, dispatch, getUi, myCats, autoSync, profileChanged, setFocusAfter, rerender, builderOp, markDone, onCatSaved }) {
  // The catalog's tables, indexed by an id from the page (checked with has() first).
  const cats = /** @type {Record<string, { name: string, price: number }>} */ (catalog.cats);
  const accs = /** @type {Record<string, { name: string, price: number, slot: string }>} */ (catalog.accessories);
  const areas = /** @type {Record<string, { name: string, price: number }>} */ (catalog.areas);
  /** @param {string} id */
  function onCat(/** @type {string} */ id) {
    if (!has(catalog.cats, id)) return;
    if (progression.isUnlocked('cats', id)) {
      const eq = progression.state.equipped || {};
      const changed = eq.cat !== id || (eq.custom ?? null) !== null; // a tap that ends a custom choice counts
      if (progression.equipCat(id) && changed) profileChanged();
      dispatch({ type: 'preview-cat', id, owned: true });
    } else {
      dispatch({ type: 'preview-cat', id });
    }
  }

  // Spending paw points asks first (confirmSpend: the home base's confirm
  // card). The tap only asks; Yes runs the same buy as before, then renders
  // with focus on `after`. No card wired up: nothing is bought.
  /** @param {string} kind @param {string} name @param {number} price @param {string} opener @param {string | null} after @param {() => void} buyNow */
  function askSpend(/** @type {string} */ kind, /** @type {string} */ name, /** @type {number} */ price, /** @type {string} */ opener, /** @type {string | null} */ after, /** @type {() => void} */ buyNow) {
    /** @param {string} sel */
    const q = (/** @type {string} */ sel) => { try { globalThis.document?.querySelector?.(sel)?.focus?.({ preventScroll: true }); } catch { /* a nicety */ } };
    const asked = typeof confirmSpend === 'function' && confirmSpend({
      ...spendAsk({ kind, name, price, points: progression.state?.points }),
      returnFocus: () => q(opener),
      onYes: () => {
        setFocusAfter(after);
        buyNow();
        rerender();
      },
    });
    if (asked) setFocusAfter(null); // the card has focus; the render must not take it
  }
  /** @param {string} attr @param {string} id */
  const sel = (/** @type {string} */ attr, /** @type {string} */ id) => {
    const q = String(id).replace(/["\\]/g, '');
    return `[${attr}="${q}"]`;
  };

  /** @param {string} id */
  function onBuyCat(/** @type {string} */ id) {
    if (!has(catalog.cats, id) || !progression.canBuy('cats', id)) return;
    const c = cats[id];
    askSpend('cat', c.name, c.price, sel('data-dr-buy-cat', id), sel('data-dr-cat', id), () => {
      if (!progression.buy('cats', id)) return; // she can't afford it any more: nothing changes
      progression.equipCat(id); // the cat on show is now yours, and the one you walk
      dispatch({ type: 'preview-cat', id, owned: true });
      autoSync();
      profileChanged();
    });
  }

  /** @param {string} id */
  function onMine(/** @type {string} */ id) {
    const already = progression.state?.equipped?.custom === id;
    if (progression.equipCustom(id)) {
      dispatch({ type: 'preview-cat', id: null, owned: true });
      if (!already) profileChanged(); // her tile again: nothing changed, no re-track
    }
  }

  function onMake() {
    if (getUi().builder || myCats().length >= progression.catSlots()) return;
    dispatch({ type: 'builder', builder: newBuilder() });
  }

  // Slots 4 and 5: one ask, one price, both slots.
  function onBuySlots() {
    if (getUi().builder || !progression.canBuyMoreSlots()) return;
    askSpend('slots', phrase('slots.name'), MORE_SLOTS_PRICE, '[data-dr-buy-slots]', '[data-dr-make]', () => {
      if (!progression.buyMoreSlots()) return;
      autoSync();
    });
  }

  // Every worn accessory off in one tap; friends hear once, a try-on is dropped.
  function onRemoveAll() {
    const before = JSON.stringify(progression.state?.equipped ?? {});
    progression.unequipAll();
    dispatch({ type: 'try-on', slot: null, id: null });
    if (JSON.stringify(progression.state?.equipped ?? {}) !== before) { autoSync(); profileChanged(); }
  }

  // Remove my other cats: asks first (the same confirm card as a buy), and
  // Yes removes every cat of hers but the one she walks as.
  function onRemoveCats() {
    if (getUi().builder || typeof confirmSpend !== 'function') return;
    const st = progression.state;
    const keep = (st?.customCats ?? []).find((/** @type {import('../types/save.js').CustomCat} */ c) => c.id === st?.equipped?.custom);
    const n = (st?.customCats ?? []).length - (keep ? 1 : 0);
    if (n < 1) return;
    /** @param {string} sel */
    const q = (/** @type {string} */ sel) => { try { globalThis.document?.querySelector?.(sel)?.focus?.({ preventScroll: true }); } catch { /* a nicety */ } };
    const asked = confirmSpend({
      text: phrase('cats.removeAsk', n),
      note: keep ? phrase('cats.removeKeep', keep.name) : phrase('cats.removeKeepNone'),
      no: 'Not now',
      yes: phrase('cats.removeYes'),
      danger: true,
      returnFocus: () => /** @type {unknown} */ (q('[data-dr-remove-cats]')) || q('[data-dr-make]'),
      onYes: () => {
        if (!/** @type {unknown} */ (progression.removeOtherCats())) return;
        autoSync();
        rerender();
      },
    });
    if (asked) setFocusAfter(null);
  }

  /** @param {string} id */
  function onEdit(/** @type {string} */ id) {
    const cat = myCats().find((/** @type {import('../types/save.js').CustomCat} */ c) => c.id === id);
    if (cat && !getUi().builder) dispatch({ type: 'builder', builder: editBuilder(cat) });
  }

  /** @param {string} id @param {string | undefined} act */
  function onAcc(/** @type {string} */ id, /** @type {string | undefined} */ act) {
    if (!has(catalog.accessories, id)) return;
    const { slot } = accs[id];
    const worn = () => /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (progression.state?.equipped ?? {}))[slot] ?? null;
    const before = worn();
    if (act === 'wear') {
      progression.equipAccessory(id);
      dispatch({ type: 'try-on', slot, id: null });
      if (worn() !== before) profileChanged();
    } else if (act === 'off') {
      progression.unequip(slot);
      dispatch({ type: 'try-on', slot, id: null });
      if (worn() !== before) profileChanged();
    } else if (act === 'try') {
      if (!progression.isUnlocked('accessories', id)) dispatch({ type: 'try-on', slot, id });
    } else if (act === 'buy' && progression.canBuy('accessories', id)) {
      const a = accs[id];
      askSpend('item', a.name, a.price, `${sel('data-dr-acc', id)}[data-dr-act="buy"]`, sel('data-dr-acc', id), () => {
        const was = worn();
        if (!progression.buy('accessories', id)) return;
        progression.equipAccessory(id); // it was on the cat already as a try-on
        dispatch({ type: 'try-on', slot, id: null });
        autoSync();
        if (worn() !== was) profileChanged();
      });
    }
  }

  // Saved outfits (src/outfits.js). Wearing one drops any try-on (the hero
  // shows the outfit, all of it); friends see the change like any other.
  /** @param {string} id */
  function onOutfit(/** @type {string} */ id) {
    const before = JSON.stringify(progression.state?.equipped ?? {});
    if (!progression.wearOutfit(id)) return;
    dispatch({ type: 'outfit-ask', id: null });
    dispatch({ type: 'try-on', slot: null, id: null });
    if (JSON.stringify(progression.state?.equipped ?? {}) !== before) profileChanged();
  }
  function onOutfitSave() {
    dispatch({ type: 'outfit-ask', id: null });
    if (progression.saveOutfit()) autoSync();
  }
  // ✕ only asks (it sits close to the wear button, so a thumb can slip);
  // "Yes, delete" is what forgets the outfit.
  /** @param {string} id */
  function onOutfitDel(/** @type {string} */ id) {
    dispatch({ type: 'outfit-ask', id });
  }
  /** @param {string} id */
  function onOutfitYes(/** @type {string} */ id) {
    dispatch({ type: 'outfit-ask', id: null });
    if (progression.deleteOutfit(id)) autoSync();
  }

  /** @param {string} id */
  function onPlace(/** @type {string} */ id) {
    if (!has(catalog.areas, id)) return;
    // Legacy hides Clan-only places; a stray click on one buys and sets nothing.
    if (!areaShown(areas[id])) return;
    // A place that costs paws is bought only through the card's Yes, whatever was tapped.
    // Its price asks areaOffer, which knows a kept offer, as canBuy and buy do.
    const price = /** @type {NonNullable<ReturnType<typeof areaOffer>>} */ (areaOffer(progression.state, catalog, id)).price;
    if (price > 0 && progression.canBuy('areas', id)) {
      const name = placeName(id, progression.state?.edition, catalog) || areas[id].name;
      askSpend('place', name, price, sel('data-dr-place-buy', id), null, () => pick(id));
      return;
    }
    pick(id);
  }
  // A pick (Go here, or Yes on Open) closes the map's card first.
  /** @param {string} id */
  function pick(/** @type {string} */ id) {
    dispatch({ type: 'map-card', id: null });
    const outcome = progression.pickPlace(id);
    if (outcome === 'bought') autoSync();
    // 'set' | 'bought' | false: the owner goes home on a place she can walk.
    try { onPlaced?.(id, outcome); } catch { /* the pick itself is saved */ }
  }

  // Done: save (new or over the old version), walk it, back to Wearing to dress it.
  function onDone() {
    const b = getUi().builder;
    if (!b || !buildBuilderModel(b).canDone) return;
    const { name, personality, look } = b.draft;
    let id = /** @type {string | null | undefined} */ (null);
    if (b.mode === 'edit') id = progression.updateCustomCat(/** @type {string} */ (b.id), { name, personality, look }) ? b.id : null;
    else id = progression.createCustomCat({ name, personality, look });
    if (!id) { dispatch({ type: 'builder', builder: null }); return; }
    progression.equipCustom(id);
    dispatch({ type: 'builder-done' });
    markDone();
    autoSync();
    profileChanged();
    onCatSaved?.(); // the cloud profile too, so friends and ghosts see the new look
  }

  function onCancel() {
    if (!getUi().builder) return;
    if (isDirty(/** @type {NonNullable<ReturnType<typeof getUi>['builder']>} */ (getUi().builder))) builderOp({ type: 'ask-leave' });
    else dispatch({ type: 'builder', builder: null });
  }

  // Which control was tapped (its dataset) and what it does; false when it is one the view handles itself (the name picker, Not now, Done).
  /** @param {Record<string, string | undefined>} d @param {{ onPose: (p: string) => void, builderOp: (a: import('../types/ui-dressing.js').BuilderAction) => void, wardrobeDone: () => void, bumpIdeas: () => void }} h */
  function routeClick(d, { onPose, builderOp, wardrobeDone, bumpIdeas }) {
    if (d.drBuyCat !== undefined) onBuyCat(d.drBuyCat);
    else if (d.drCat !== undefined) { onCat(d.drCat); dispatch({ type: 'choose', open: false }); }
    else if (d.drAcc !== undefined) onAcc(d.drAcc, d.drAct);
    else if (d.drSlot !== undefined) dispatch({ type: 'slot', slot: d.drSlot });
    else if (d.drPlace !== undefined) onPlace(d.drPlace);
    else if (d.drPlaceBuy !== undefined) onPlace(d.drPlaceBuy);
    else if (d.drMapPlace !== undefined) dispatch({ type: 'map-card', id: d.drMapPlace });
    else if (d.drMapClose !== undefined) dispatch({ type: 'map-card', id: null });
    else if (d.drWardrobe !== undefined) dispatch({ type: 'wardrobe', open: true });
    else if (d.drWardrobeDone !== undefined) wardrobeDone();
    else if (d.drMoreCats !== undefined) dispatch({ type: 'more-cats' });
    else if (d.drOutfitSave !== undefined) onOutfitSave();
    else if (d.drOutfitDel !== undefined) onOutfitDel(d.drOutfitDel);
    else if (d.drOutfitYes !== undefined) onOutfitYes(d.drOutfitYes);
    else if (d.drOutfitKeep !== undefined) dispatch({ type: 'outfit-ask', id: null });
    else if (d.drOutfit !== undefined) onOutfit(d.drOutfit);
    else if (d.drMine !== undefined) { onMine(d.drMine); dispatch({ type: 'choose', open: false }); }
    else if (d.drChoose !== undefined) dispatch({ type: 'choose', open: true });
    else if (d.drChooseDone !== undefined) dispatch({ type: 'choose', open: false });
    else if (d.drMake !== undefined) onMake();
    else if (d.drBuySlots !== undefined) onBuySlots();
    else if (d.drRemoveAll !== undefined) onRemoveAll();
    else if (d.drRemoveCats !== undefined) onRemoveCats();
    else if (d.drEdit !== undefined) onEdit(d.drEdit);
    else if (d.drPose !== undefined) onPose(d.drPose);
    else if (d.cbPick !== undefined) builderOp({ type: 'pick', field: d.cbPick, value: d.cbValue });
    else if (d.cbPersonality !== undefined) builderOp({ type: 'personality', value: d.cbPersonality });
    else if (d.cbIdea !== undefined) builderOp({ type: 'name', value: d.cbIdea });
    else if (d.cbMoreIdeas !== undefined) bumpIdeas();
    else return false;
    return true;
  }
  return { onDone, onCancel, routeClick, onCat, onBuyCat, onMine, onMake, onBuySlots, onRemoveAll, onRemoveCats, onEdit, onAcc, onOutfit, onOutfitSave, onOutfitDel, onOutfitYes, onPlace };
}
