// The dressing room's UI state (never saved) and its one reducer. Pure; dressingroomview.js re-exports both.

// Launch A: home is the cat, Wearing and Today's walk; Dress up opens the
// wardrobe (the slot grid) in place, and "🔒 N more" shows the locked cats.
/** @typedef {{ wardrobe: boolean, moreCats: boolean, openSlot: string | null, previewCat: string | null, tryOn: { slot: string, id: string } | null, choosing?: boolean, builder: import('../types/ui-dressing.js').Builder | null, outfitAsk: string | null, mapCard: string | null }} DressingUi */
export const INITIAL_DRESSING_UI = /** @type {Readonly<DressingUi>} */ (Object.freeze({ wardrobe: false, moreCats: false, openSlot: null, previewCat: null, tryOn: null, builder: null, outfitAsk: null, mapCard: null }));

// `choosing` (the cat picker is open) is on the state only while it is true.
const closed = (/** @type {Readonly<DressingUi>} */ ui) => { const { choosing, ...rest } = ui; return rest; };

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
export function reduceDressingUi(/** @type {Readonly<DressingUi> | null | undefined} */ ui, /** @type {{ type?: string, open?: boolean, owned?: boolean, id?: string | null, slot?: string | null, builder?: import('../types/ui-dressing.js').Builder | null }} */ action) {
  const cur = ui && typeof ui === 'object' ? ui : INITIAL_DRESSING_UI;
  switch (action && action.type) {
    case 'wardrobe': {
      const open = !!action.open;
      if (open === !!cur.wardrobe) return cur;
      return open ? { ...cur, wardrobe: true } : { ...cur, wardrobe: false, openSlot: null, tryOn: null, outfitAsk: null };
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
      return open ? { ...cur, choosing: true, wardrobe: false, openSlot: null, previewCat: null, tryOn: null, outfitAsk: null } : closed(cur);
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
      return { ...cur, builder: null, wardrobe: true, openSlot: null, previewCat: null, tryOn: null };
    default:
      return cur;
  }
}
