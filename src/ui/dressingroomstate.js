// The dressing room's UI state (never saved) and its one reducer. Pure; dressingroomview.js re-exports both.

// Launch A: home is the cat, Wearing and Today's walk; Dress up opens the
// wardrobe (the slot grid) in place, and "🔒 N more" shows the locked cats.
/** @typedef {{ wardrobe: boolean, moreCats: boolean, openSlot: string | null, previewCat: string | null, tryOn: { slot: string, id: string } | null, choosing?: boolean, builder: { mode?: string, id?: string, confirmLeave?: boolean, draft: { name: string, personality: string, look: object } } | null, outfitAsk: string | null, mapCard: string | null, shop?: { col: string | null, sort: 'low' | 'high', paint: string | null, bought: string | null } | null }} DressingUi */
export const INITIAL_DRESSING_UI = /** @type {Readonly<DressingUi>} */ (Object.freeze({ wardrobe: false, moreCats: false, openSlot: null, previewCat: null, tryOn: null, builder: null, outfitAsk: null, mapCard: null }));

// `choosing` (the cat picker is open) is on the state only while it is true.
const closed = (ui) => { const { choosing, ...rest } = ui; return rest; };
// `shop` (the bigger shop, src/ui/shopscreen.js, ?newshop=1) is on the state only while the Shop is open, inside Dress up.
const noShop = (/** @type {DressingUi} */ ui) => { const { shop, ...rest } = ui; return rest; };

// Pure: (ui, action) -> ui. Unknown actions return the same object.
//   {type:'wardrobe', open}        open the wardrobe, or close it (closing
//                                   also closes the slot and drops a try-on)
//   {type:'more-cats'}             show / hide the locked cats in the strip
//   {type:'preview-cat', id, owned} show a locked cat in the hero; an owned
//                                   pick (owned:true, or id null) clears it
//   {type:'slot', slot}            toggle a slot's picker; leaving the
//                                   tried-on slot drops the try-on
//   {type:'try-on', slot, id}      try an accessory (again = take it off;
//                                   id null = clear)
//   {type:'clear-preview'}         drop preview cat and try-on, close
//                                   the builder unsaved and the map's card
//   {type:'builder', builder}      open, update or (null) close the builder;
//                                   opening it drops the preview and try-on
//   {type:'builder-done'}          the builder saved: close it, into the wardrobe
//   {type:'choose', open}          open or close the cat picker (every cat
//                                   with its stars); opening it leaves Dress
//                                   up and drops the preview and try-on
//   {type:'outfit-ask', id}        ask "Delete Outfit N?" under that one saved
//                                   outfit (id null = stop asking); only one
//                                   row asks at a time, and it is never saved
//   {type:'map-card', id}          open the world map's pop-up card for that
//                                   areaId (anything not a string closes it)
//   {type:'shop', open, col}       open the Shop inside Dress up (on a
//                                   collection, or null: the first new one), or
//                                   close it back to the slots; either drops a try-on
//   {type:'shop-col', col}         show another collection (closes the paint box)
//   {type:'shop-sort'}             cheapest first <-> dearest first
//   {type:'shop-paint', id}        open the colour box for a worn piece (null closes)
//   {type:'shop-bought', id}       a piece was just bought: say "It's on!"
export function reduceDressingUi(ui, action) {
  const cur = ui && typeof ui === 'object' ? ui : INITIAL_DRESSING_UI;
  switch (action && action.type) {
    case 'wardrobe': {
      const open = !!action.open;
      if (open === !!cur.wardrobe) return cur;
      return open ? { ...cur, wardrobe: true } : { ...noShop(cur), wardrobe: false, openSlot: null, tryOn: null, outfitAsk: null };
    }
    case 'more-cats':
      return { ...cur, moreCats: !cur.moreCats };
    case 'preview-cat': {
      const next = action.owned || typeof action.id !== 'string' ? null : action.id;
      return next === cur.previewCat ? cur : { ...cur, previewCat: next };
    }
    case 'slot': {
      if (typeof action.slot !== 'string') return cur;
      const openSlot = cur.openSlot === action.slot ? null : action.slot;
      const tryOn = cur.tryOn && cur.tryOn.slot === openSlot ? cur.tryOn : null;
      return { ...cur, openSlot, tryOn, outfitAsk: null };
    }
    case 'try-on': {
      if (typeof action.id !== 'string' || typeof action.slot !== 'string') {
        return cur.tryOn ? { ...cur, tryOn: null } : cur;
      }
      const same = cur.tryOn && cur.tryOn.slot === action.slot && cur.tryOn.id === action.id;
      return { ...cur, openSlot: action.slot, tryOn: same ? null : { slot: action.slot, id: action.id } };
    }
    case 'clear-preview':
      return !cur.choosing && cur.previewCat === null && cur.tryOn === null && (cur.builder ?? null) === null && (cur.outfitAsk ?? null) === null
        && (cur.mapCard ?? null) === null
        ? cur : { ...closed(cur), previewCat: null, tryOn: null, builder: null, outfitAsk: null, mapCard: null };
    case 'choose': {
      const open = !!action.open;
      if (open === !!cur.choosing) return cur;
      return open ? { ...noShop(cur), choosing: true, wardrobe: false, openSlot: null, previewCat: null, tryOn: null, outfitAsk: null } : closed(cur);
    }
    case 'map-card': {
      const id = typeof action.id === 'string' ? action.id : null;
      return id === (cur.mapCard ?? null) ? cur : { ...cur, mapCard: id };
    }
    case 'outfit-ask': {
      const id = typeof action.id === 'string' ? action.id : null;
      return id === (cur.outfitAsk ?? null) ? cur : { ...cur, outfitAsk: id };
    }
    case 'builder': {
      const builder = action.builder && typeof action.builder === 'object' ? action.builder : null;
      if (builder === (cur.builder ?? null)) return cur;
      return cur.builder || !builder ? { ...cur, builder } : { ...cur, builder, previewCat: null, tryOn: null, openSlot: null };
    }
    case 'builder-done':
      return { ...noShop(cur), builder: null, wardrobe: true, openSlot: null, previewCat: null, tryOn: null };
    case 'shop':
      if (!action.open) return cur.shop ? { ...noShop(cur), openSlot: null, tryOn: null } : cur;
      return { ...cur, wardrobe: true, openSlot: null, tryOn: null, outfitAsk: null, shop: { col: typeof action.col === 'string' ? action.col : null, sort: 'low', paint: null, bought: null } };
    case 'shop-col':
      return cur.shop && typeof action.col === 'string' ? { ...cur, tryOn: null, shop: { ...cur.shop, col: action.col, paint: null, bought: null } } : cur;
    case 'shop-sort':
      return cur.shop ? { ...cur, shop: { ...cur.shop, sort: cur.shop.sort === 'high' ? 'low' : 'high' } } : cur;
    case 'shop-paint': {
      const id = typeof action.id === 'string' ? action.id : null;
      return cur.shop && id !== cur.shop.paint ? { ...cur, shop: { ...cur.shop, paint: id } } : cur;
    }
    case 'shop-bought':
      return cur.shop && typeof action.id === 'string' ? { ...cur, shop: { ...cur.shop, bought: action.id, paint: null } } : cur;
    default:
      return cur;
  }
}
