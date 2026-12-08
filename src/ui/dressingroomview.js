// The dressing room's DOM controller (v21 Stream 5). It owns only UI state
// (whether the wardrobe is open, which slot is open, whether the locked cats
// show in the strip, a previewed locked cat, a tried-on
// accessory); everything else is read from progression on each html() call.
// Preview and try-on are NEVER written to the save: they change what the
// stage shows, nothing more, and clearPreview() (called by the owner on hide
// and before Start) drops them, so a walk always uses the owned, equipped cat.
import { CATALOG } from '../progression.js';
import { areaShown, placeName } from '../edition.js';
import { spendAsk } from './confirmcard.js';
import { areaOffer } from '../areaoffer.js';
import { menuThumbnails, fillFoundThumbs, customThumbnails, accessoryFraming } from '../thumbnails.js';
import { CONFIRM_DELAY_MS } from './colonypanel.js';
import { phrase } from '../clanphrases.js';
import { MORE_SLOTS_PRICE, lookKey } from '../customcats.js';
import { buildDressingModel, renderDressingRoomHtml, renderSlotPickerHtml, renderPlacesSheetHtml, resolveSheet } from './dressingroom.js';
import { tvState, tvHooks } from '../tvseam.js';
import { validPetName } from '../net.js';
import { INITIAL_DRESSING_UI, reduceDressingUi } from './dressingroomstate.js';
import { liveStats } from '../catstats/liveload.js';
import { newBuilder, editBuilder, reduceBuilder, isDirty, buildBuilderModel, renderBuilderHtml, doneLabel, DONE_WAIT_CLASS } from './catbuilder.js';

export { INITIAL_DRESSING_UI, reduceDressingUi };

/**
 * Name ideas from the lazy nameideas.js (loaded the first time the builder shows): [] until it has loaded,
 * then onLoaded re-renders. The cat being edited does not count as taken. `round` is the "More ideas" count.
 */
const nameIdeas = (() => {
  /** @type {typeof import('./nameideas.js') | null} */
  let mod = null;
  let loading = false;
  return {
    round: 0,
    /** @param {number} round @param {{ id?: string, name: string }[]} cats @param {string | null | undefined} editing @param {() => void} onLoaded */
    get(round, cats, editing, onLoaded) {
      if (!mod && !loading) {
        loading = true;
        import('./nameideas.js').then((m) => { mod = m; onLoaded(); }).catch(() => { loading = false; });
      }
      return mod ? mod.nameIdeas({ taken: cats.filter((c) => c.id !== editing).map((c) => c.name), round }) : /** @type {string[]} */ ([]);
    },
  };
})();

const has = (/** @type {object | null | undefined} */ obj, /** @type {unknown} */ k) => !!obj && typeof k === 'string' && Object.prototype.hasOwnProperty.call(obj, k);

const DR_SELECTOR = '[data-dr-sheet],[data-dr-buy-cat],[data-dr-place-buy],[data-dr-cat],[data-dr-acc],[data-dr-slot],[data-dr-place],[data-dr-wardrobe],'
  + '[data-dr-wardrobe-done],[data-dr-more-cats],[data-dr-outfit],[data-dr-outfit-save],[data-dr-outfit-del],[data-dr-outfit-yes],[data-dr-outfit-keep],'
  + '[data-dr-mine],[data-dr-make],[data-dr-buy-slots],[data-dr-remove-all],[data-dr-remove-cats],[data-dr-edit],[data-dr-pose],[data-cb-pick],[data-cb-personality],[data-cb-cancel],[data-cb-name-open],[data-cb-idea],[data-cb-more-ideas],[data-cb-done],[data-cb-leave],[data-cb-stay],'
  + '[data-dr-map-place],[data-dr-map-close],[data-dr-choose],[data-dr-choose-done]';
// Opening the world map's card lands focus on its one button (or ✕ when it
// has none), by keyboard or touch; a keyboard close goes back to the place on
// the map.
const MAP_CARD_FOCUS = '.wm-card-go, .wm-card-buy, .wm-card-close';
const YOUR_CAT = 'Your cat'; // the builder's hero name while the name box is empty
const BLUR_RENDER_MS = 250; // a skipped render runs this long after the name box loses focus
// The builder's cat stands by default (legs, pattern and tail in view); her
// 🐾 Sit pick is kept for the session's browser. The rest of the
// dressing room, the launch screen included, always stands (owner's choice,
// 2026-11-11; it sat before).
export const BUILDER_POSE_KEY = 'whisker-walk-builder-pose';
const ROOM_POSE = 'stand';
// (window's, never Node's: tests pass their own or run without one)
const defaultStorage = () => { try { return typeof window !== 'undefined' ? window.localStorage ?? null : null; } catch { return null; } };
function readPose(/** @type {Partial<Storage> | null | undefined} */ storage) {
  try { return storage?.getItem?.(BUILDER_POSE_KEY) === 'sit' ? 'sit' : 'stand'; } catch { return 'stand'; }
}
function writePose(/** @type {Partial<Storage> | null | undefined} */ storage, /** @type {string} */ pose) {
  try { storage?.setItem?.(BUILDER_POSE_KEY, pose); } catch { /* private window: this visit only */ }
}

// The selector for the control a keyboard tap should land on after its render.
function focusTwin(/** @type {DOMStringMap} */ d) {
  const q = (/** @type {unknown} */ v) => String(v).replace(/["\\]/g, '');
  if (d.drWardrobe !== undefined) return '[data-dr-wardrobe-done]';
  if (d.drWardrobeDone !== undefined) return '[data-dr-wardrobe]';
  if (d.drMoreCats !== undefined) return '[data-dr-more-cats]';
  if (d.drSlot !== undefined) return `[data-dr-slot="${q(d.drSlot)}"]`;
  if (d.drChoose !== undefined) return '[data-dr-choose-done]';
  if (d.drChooseDone !== undefined) return '[data-dr-choose]';
  if (d.drCat !== undefined) return `[data-dr-cat="${q(d.drCat)}"]`;
  if (d.drMine !== undefined) return `[data-dr-mine="${q(d.drMine)}"]`;
  if (d.drAcc !== undefined) return `[data-dr-acc="${q(d.drAcc)}"]`;
  if (d.drRemoveAll !== undefined) return '[data-dr-wardrobe-done]';
  if (d.drOutfit !== undefined) return `[data-dr-outfit="${q(d.drOutfit)}"]`;
  // ✕ opens the question: land on the safe answer. Keep it brings ✕ back;
  // saving disables the button and Yes removes the row: land on the save button's place.
  if (d.drOutfitDel !== undefined) return `[data-dr-outfit-keep="${q(d.drOutfitDel)}"]`;
  if (d.drOutfitKeep !== undefined) return `[data-dr-outfit-del="${q(d.drOutfitKeep)}"]`;
  if (d.drOutfitSave !== undefined || d.drOutfitYes !== undefined) return '[data-dr-outfit-save]';
  if (d.drMapPlace !== undefined) return MAP_CARD_FOCUS;
  if (d.drMapClose !== undefined) return `[data-dr-map-place="${q(d.drMapClose)}"]`;
  return null;
}

/** @param {any} opts */
export function createDressingRoom({
  progression, catalog = CATALOG, stage = null, sync = null, thumbs = null,
  onChange = () => {}, onOpenSheet = null, onProfileChange = () => {}, snapCustom = customThumbnails, now = () => Date.now(),
  onCatSaved = () => {}, later = (/** @type {() => void} */ fn, /** @type {number} */ ms) => setTimeout(fn, ms), storage = defaultStorage(),
  onPlaced = () => {}, confirmSpend = null, getIsTouch = () => false,
}) {
  let builderPose = readPose(storage); // 'stand' | 'sit'
  let doneAt = /** @type {number | null} */ (null); // when Done last closed the builder (Start then sits under her finger)
  let ui = INITIAL_DRESSING_UI;
  let lastShown = /** @type {string | null} */ (null); // what the stage was last asked to show, to skip rebuilding the cat
  const failedSnaps = new Set(); // portrait keys a failing WebGL could not draw: not retried every render
  let renderPending = false; // a render skipped while she typed her cat's name
  let inClick = false; // a tap's own render is never deferred
  let stripScroll = /** @type {number | null} */ (null); // the portrait strip's scroll, carried across a render
  let revealedFor = /** @type {string | null} */ (null); // the pick last scrolled into view; a render for the same pick keeps her scroll
  let focusAfter = /** @type {string | null} */ (null); // a keyboard tap's control, found again after the render it caused
  const getThumbs = () => {
    if (!thumbs) thumbs = menuThumbnails();
    fillFoundThumbs(thumbs, progression.state?.unlocked?.accessories);
    if (!thumbs.mine) thumbs.mine = {};
    if (!thumbs.worn) thumbs.worn = {};
    if (!thumbs.outfits) thumbs.outfits = {};
    return thumbs;
  };
  // Usage counts (src/usage.js): Dress up and the cat builder, each time one
  // goes from closed to open.
  const dispatch = (/** @type {Parameters<typeof reduceDressingUi>[1]} */ action) => {
    const was = ui;
    ui = reduceDressingUi(ui, action);
    try {
      // (finishing a cat in the builder lands in Dress up: not her opening it)
      if (ui.wardrobe && !was.wardrobe && action?.type !== 'builder-done') progression.noteUse?.('dressup');
      if (ui.builder && !was.builder) progression.noteUse?.('builder');
    } catch { /* a count, never a blocker */ }
  };
  const autoSync = () => { sync?.autoSync?.(); };
  const profileChanged = () => { onProfileChange?.(); };
  // TV mode: a name is typed with the letter picker (src/tv/), never with a box a pad cannot reach.
  const pickerOn = () => tvState.on && typeof tvHooks.picker === 'function';
  const pickerLabel = (/** @type {string} */ name) => (pickerOn() ? `${name || tvState.padLine?.('pad.picker.empty') || ''} ✏️` : '');
  let pickerBusy = false;
  async function openNamePicker() {
    if (!ui.builder || pickerBusy || !pickerOn()) return;
    pickerBusy = true;
    let name = /** @type {string | null} */ (null);
    try {
      name = await /** @type {(o: object) => Promise<string | null>} */ (tvHooks.picker)({ initial: ui.builder.draft.name, valid: validPetName, titleId: 'pad.picker.title.cat', ideas: (/** @type {number} */ r) => nameIdeas.get(r, myCats(), ui.builder?.id, onChange) });
    } catch { /* no picker: the box still works */ }
    pickerBusy = false;
    if (!ui.builder) return;
    if (name != null) builderOp({ type: 'name', value: name });
    focusAfter = '[data-cb-name-open]'; renderPending = false;
    onChange(); // the held render, with the new name in it
  }
  const builderOp = (/** @type {import('../types/ui-dressing.js').BuilderAction} */ action) => { if (ui.builder) dispatch({ type: 'builder', builder: reduceBuilder(ui.builder, action) }); };

  function model() {
    return buildDressingModel(progression.state, catalog, { ...ui, touch: !!getIsTouch() });
  }

  // Her cats' portraits: snapped once per key (one throwaway WebGL per batch).
  function snapMine(/** @type {import('../types/ui-dressing.js').DressModel} */ m, /** @type {import('../types/ui-dressing.js').SnapThumbs} */ t) {
    const missing = m.mine.filter((c) => !has(t.mine, c.key) && !failedSnaps.has(c.key));
    if (!missing.length) return;
    const entries = /** @type {{ key: string, breed: string, look: unknown }[]} */ ([]);
    for (const c of missing) {
      const cat = progression.state.customCats.find((/** @type {import('../types/save.js').CustomCat} */ x) => x.id === c.id);
      if (cat && !entries.some((e) => e.key === c.key)) entries.push({ key: c.key, breed: c.key.slice(0, c.key.indexOf('|')), look: cat.look });
    }
    let got = /** @type {Record<string, string>} */ ({});
    try { got = snapCustom(entries) || {}; } catch { got = {}; }
    for (const e of entries) {
      if (typeof got[e.key] === 'string' && got[e.key]) t.mine[e.key] = got[e.key];
      else failedSnaps.add(e.key);
    }
  }

  // The Wearing slots' pictures: each worn accessory on the cat on show
  // (Polish 3: they were the menu's, on a tabby). Snapped once per look and
  // item, the way her portraits are; a plain tabby keeps the menu's own.
  // slot -> data URL, for the slots that have one.
  function snapWorn(/** @type {import('../types/ui-dressing.js').DressModel} */ m, /** @type {import('../types/ui-dressing.js').SnapThumbs} */ t) {
    const h = m.hero;
    const out = /** @type {Record<string, string>} */ ({});
    if (h.breed === 'tabby' && !h.look) return out;
    const look = h.look ? lookKey(h.look) : '';
    // Worn items only: a try-on keeps the menu's picture, so browsing the
    // picker never builds a WebGL context on a tap.
    const want = m.slots.filter((s) => s.itemId && !s.trying).map((s) => ({ slot: s.slot, id: s.itemId, key: `worn|${h.breed}|${look}|${s.itemId}` }));
    const missing = want.filter((w) => !has(t.worn, w.key) && !failedSnaps.has(w.key));
    if (missing.length) {
      const entries = missing.map((w) => ({ key: w.key, breed: h.breed, look: h.look, wear: { [w.slot]: w.id }, ...accessoryFraming(w.id) }));
      let got = /** @type {Record<string, string>} */ ({});
      try { got = snapCustom(entries) || {}; } catch { got = {}; }
      for (const e of entries) {
        if (typeof got[e.key] === 'string' && got[e.key]) t.worn[e.key] = got[e.key];
        else failedSnaps.add(e.key);
      }
    }
    for (const w of want) if (has(t.worn, w.key)) out[w.slot] = t.worn[w.key];
    return out;
  }

  // Saved outfits' pictures: the cat on show wearing each whole outfit (only
  // what she still owns, as a tap would put on). Snapped once per look and
  // outfit, the way the Wearing pictures are; without one (no WebGL) the row
  // falls back to its items' menu pictures. outfit id -> data URL.
  function snapOutfits(/** @type {import('../types/ui-dressing.js').DressModel} */ m, /** @type {import('../types/ui-dressing.js').SnapThumbs} */ t) {
    const h = m.hero;
    const out = /** @type {Record<string, string>} */ ({});
    const look = h.look ? lookKey(h.look) : '';
    const state = progression.state;
    const want = m.outfits.map((o) => {
      const saved = state.outfits.find((/** @type {import('../types/save.js').Outfit} */ x) => x.id === o.id)?.wear ?? {};
      const wear = Object.fromEntries(Object.entries(saved).filter(([, id]) => progression.isUnlocked('accessories', id)));
      return { id: o.id, wear, key: `outfit|whole|${h.breed}|${look}|${JSON.stringify(wear)}` };
    });
    const missing = want.filter((w) => !has(t.outfits, w.key) && !failedSnaps.has(w.key));
    if (missing.length) {
      const entries = missing.map((w) => ({ key: w.key, breed: h.breed, look: h.look, wear: w.wear, closeUp: false })); // whole cat, so a cape or boots show
      let got = /** @type {Record<string, string>} */ ({});
      try { got = snapCustom(entries) || {}; } catch { got = {}; }
      for (const e of entries) {
        if (typeof got[e.key] === 'string' && got[e.key]) t.outfits[e.key] = got[e.key];
        else failedSnaps.add(e.key);
      }
    }
    for (const w of want) if (has(t.outfits, w.key)) out[w.id] = t.outfits[w.key];
    return out;
  }

  function html(/** @type {{ headerHtml?: string, startHtml?: string, extrasHtml?: string, rankTitle?: string }} */ { headerHtml = '', startHtml = '', extrasHtml = '', rankTitle = '' } = {}) {
    const state = progression.state;
    const t = getThumbs();
    const m = model();
    if (ui.builder) {
      const bm = buildBuilderModel(ui.builder);
      return renderDressingRoomHtml({
        model: m, headerHtml, startHtml, extrasHtml, thumbs: t,
        ui: {
          builderHtml: `<section class="cb" id="cb">${renderBuilderHtml({ ...bm, pickerLabel: pickerLabel(bm.name), ideas: nameIdeas.get(nameIdeas.round, myCats(), ui.builder?.id, onChange) })}</section>`,
          heroName: bm.name || YOUR_CAT, heroBlurb: bm.blurb,
          // no live cat (no WebGL, or no stage): a still picture cannot sit, so no toggle
          pose: stage && !stage.failed ? builderPose : null,
          statsHtml: liveStats(onChange)?.builderStatsHtml(state, ui.builder) ?? '',
        },
      });
    }
    snapMine(m, t);
    if (ui.choosing) return liveStats(onChange)?.pickerHtml(state, m, t) ?? '<div class="dr dr-choosing" id="dr"><button class="dr-done" data-dr-choose-done>Done ✓</button></div>';
    const wearing = snapWorn(m, t);
    const pickerHtml = ui.wardrobe && ui.openSlot ? renderSlotPickerHtml(state, catalog, ui.openSlot, ui.tryOn, t) : '';
    return renderDressingRoomHtml({
      model: m, headerHtml, startHtml, extrasHtml, rankTitle, thumbs: { ...t, wearing, outfitPics: ui.wardrobe && m.outfits.length ? snapOutfits(m, t) : {} },
      ui: { statsHtml: m.hero.custom && !ui.wardrobe ? liveStats(onChange)?.heroNotesHtml(state, m.hero.id) : '', wardrobe: ui.wardrobe, moreCats: ui.moreCats, openSlot: ui.openSlot, outfitAsk: ui.outfitAsk ?? null, pickerHtml },
    });
  }

  // The Change place sheet's body (the owner adds the clan line and the den).
  function placesHtml(opts = {}) {
    return renderPlacesSheetHtml(model(), opts);
  }

  const builderKey = (/** @type {import('../types/ui-dressing.js').BuilderModel} */ bm) => JSON.stringify(['builder', bm.breed, lookKey(bm.look), builderPose]);

  // The portrait strip: put back where she had scrolled it, then make sure the
  // cat she is walking (or previewing) is in view: after Done or ✏️ Change
  // her own cat sits at the far end. Only for a new pick (or the first
  // render, or after the builder): a background render for the same pick
  // leaves the strip where she has scrolled it (Polish 3: it snapped back to
  // her cat mid-scroll). (Test fakes have no layout: skipped.)
  function revealSelected(/** @type {Element} */ rootEl) {
    const strip = rootEl.querySelector?.('.dr-strip');
    if (!strip || typeof strip.getBoundingClientRect !== 'function') return;
    if (stripScroll !== null) strip.scrollLeft = stripScroll;
    const eq = progression.state?.equipped ?? {};
    const pick = JSON.stringify([eq.cat ?? null, eq.custom ?? null, ui.previewCat]);
    if (pick === revealedFor) return;
    revealedFor = pick;
    const tile = strip.querySelector?.('.dr-portrait[aria-pressed="true"]');
    if (!tile || typeof tile.getBoundingClientRect !== 'function') return;
    const s = strip.getBoundingClientRect();
    const t = tile.getBoundingClientRect();
    const pad = 12;
    if (t.left < s.left + pad) strip.scrollLeft += t.left - s.left - pad;
    else if (t.right > s.right - pad) strip.scrollLeft += t.right - s.right + pad;
  }

  function afterRender(/** @type {Element | null | undefined} */ rootEl) {
    if (ui.builder) revealedFor = null; // Done or Leave shows her pick again
    if (rootEl && !ui.builder) revealSelected(rootEl);
    if (!stage || !rootEl) return;
    const el = rootEl.id === 'dr-stage' ? rootEl : rootEl.querySelector?.('#dr-stage');
    if (!el) return;
    stage.mount(el);
    if (ui.builder) {
      // ruling 11: the builder always shows the draft bare
      const bm = buildBuilderModel(ui.builder);
      const key = builderKey(bm);
      if (key !== lastShown || stage.failed) {
        lastShown = key;
        stage.setPose?.(builderPose, { redraw: false });
        stage.show(bm.breed, {}, bm.look);
      }
      return;
    }
    const m = model();
    // equipped slots with the try-on applied (the model already folds it in)
    const accessories = Object.fromEntries(m.slots.map((s) => [s.slot, s.itemId]));
    // Fight moves and scars: a cat she owns shows its own scars (by its preset
    // or custom id); a preview of one she doesn't, none.
    const scars = m.hero.owned ? (progression.catScars?.(m.hero.id) ?? []) : [];
    const key = JSON.stringify([m.hero.breed, accessories, m.hero.look ? lookKey(m.hero.look) : null, scars, ROOM_POSE]);
    if (key !== lastShown || stage.failed) {
      lastShown = key;
      stage.setPose?.(ROOM_POSE, { redraw: false });
      if (scars.length > 0) stage.show(m.hero.breed, accessories, m.hero.look, scars);
      else stage.show(m.hero.breed, accessories, m.hero.look);
    }
  }

  // 🐾 Sit in the builder: the render that follows rebuilds the
  // draft in the new pose (the pose is part of builderKey).
  function onPose(/** @type {string} */ p) {
    if (!ui.builder || (p !== 'sit' && p !== 'stand')) return;
    builderPose = p;
    writePose(storage, p);
  }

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
  function askSpend(/** @type {string} */ kind, /** @type {string} */ name, /** @type {number} */ price, /** @type {string} */ opener, /** @type {string | null} */ after, /** @type {() => void} */ buyNow) {
    const q = (/** @type {string} */ sel) => { try { globalThis.document?.querySelector?.(sel)?.focus?.({ preventScroll: true }); } catch { /* a nicety */ } };
    const asked = typeof confirmSpend === 'function' && confirmSpend({
      ...spendAsk({ kind, name, price, points: progression.state?.points }),
      returnFocus: () => q(opener),
      onYes: () => {
        focusAfter = after;
        buyNow();
        inClick = true;
        try { onChange(); } finally { inClick = false; }
      },
    });
    if (asked) focusAfter = null; // the card has focus; the render must not take it
  }
  const sel = (/** @type {string} */ attr, /** @type {string} */ id) => {
    const q = String(id).replace(/["\\]/g, '');
    return `[${attr}="${q}"]`;
  };

  function onBuyCat(/** @type {string} */ id) {
    if (!has(catalog.cats, id) || !progression.canBuy('cats', id)) return;
    const c = catalog.cats[id];
    askSpend('cat', c.name, c.price, sel('data-dr-buy-cat', id), sel('data-dr-cat', id), () => {
      if (!progression.buy('cats', id)) return; // she can't afford it any more: nothing changes
      progression.equipCat(id); // the cat on show is now yours, and the one you walk
      dispatch({ type: 'preview-cat', id, owned: true });
      autoSync();
      profileChanged();
    });
  }

  const myCats = () => (Array.isArray(progression.state?.customCats) ? progression.state.customCats : []);

  function onMine(/** @type {string} */ id) {
    const already = progression.state?.equipped?.custom === id;
    if (progression.equipCustom(id)) {
      dispatch({ type: 'preview-cat', id: null, owned: true });
      if (!already) profileChanged(); // her tile again: nothing changed, no re-track
    }
  }

  function onMake() {
    if (ui.builder || myCats().length >= progression.catSlots()) return;
    dispatch({ type: 'builder', builder: newBuilder() });
  }

  // Slots 4 and 5: one ask, one price, both slots.
  function onBuySlots() {
    if (ui.builder || !progression.canBuyMoreSlots()) return;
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
    if (ui.builder || typeof confirmSpend !== 'function') return;
    const st = progression.state;
    const keep = (st?.customCats ?? []).find((/** @type {import('../types/save.js').CustomCat} */ c) => c.id === st?.equipped?.custom);
    const n = (st?.customCats ?? []).length - (keep ? 1 : 0);
    if (n < 1) return;
    const q = (/** @type {string} */ sel) => { try { globalThis.document?.querySelector?.(sel)?.focus?.({ preventScroll: true }); } catch { /* a nicety */ } };
    const asked = confirmSpend({
      text: phrase('cats.removeAsk', n),
      note: keep ? phrase('cats.removeKeep', keep.name) : phrase('cats.removeKeepNone'),
      no: 'Not now',
      yes: phrase('cats.removeYes'),
      danger: true,
      returnFocus: () => /** @type {any} */ (q('[data-dr-remove-cats]')) || q('[data-dr-make]'),
      onYes: () => {
        if (!/** @type {any} */ (progression.removeOtherCats())) return;
        autoSync();
        inClick = true;
        try { onChange(); } finally { inClick = false; }
      },
    });
    if (asked) focusAfter = null;
  }

  function onEdit(/** @type {string} */ id) {
    const cat = myCats().find((/** @type {import('../types/save.js').CustomCat} */ c) => c.id === id);
    if (cat && !ui.builder) dispatch({ type: 'builder', builder: editBuilder(cat) });
  }

  function onCancel() {
    if (!ui.builder) return;
    if (isDirty(ui.builder)) builderOp({ type: 'ask-leave' });
    else dispatch({ type: 'builder', builder: null });
  }

  // Done before the name is good: bring the name box into view, put her in
  // it, and make it glow once (style.css .cb-attention: no movement under
  // reduced motion).
  let attentionTimer = /** @type {number | null} */ (null);
  function pointAtName(/** @type {Element} */ from) {
    if (pickerOn() && tvState.input === 'pad') { openNamePicker(); return; }
    const box = /** @type {HTMLElement | null | undefined} */ (from?.closest?.('.dr')?.querySelector?.('[data-cb-name]'));
    if (!box) return;
    const still = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    try { box.scrollIntoView?.({ block: 'center', behavior: still ? 'auto' : 'smooth' }); } catch { /* a nicety */ }
    try { box.focus?.({ preventScroll: true }); } catch { /* a nicety */ }
    const row = /** @type {HTMLElement | null | undefined} */ (box.closest?.('.cb-row'));
    if (!row?.classList) return;
    row.classList.remove('cb-attention');
    void row.offsetWidth; // restart the glow on a second tap
    row.classList.add('cb-attention');
    clearTimeout(/** @type {number} */ (attentionTimer));
    attentionTimer = setTimeout(() => row.classList.remove('cb-attention'), 1600);
  }

  // Done: save (new or over the old version), walk it, back to Wearing to dress it.
  function onDone() {
    const b = ui.builder;
    if (!b || !buildBuilderModel(b).canDone) return;
    const { name, personality, look } = b.draft;
    let id = /** @type {string | null | undefined} */ (null);
    if (b.mode === 'edit') id = progression.updateCustomCat(b.id, { name, personality, look }) ? b.id : null;
    else id = progression.createCustomCat({ name, personality, look });
    if (!id) { dispatch({ type: 'builder', builder: null }); return; }
    progression.equipCustom(id);
    dispatch({ type: 'builder-done' });
    doneAt = now();
    autoSync();
    profileChanged();
    onCatSaved?.(); // the cloud profile too, so friends and ghosts see the new look
  }

  function onAcc(/** @type {string} */ id, /** @type {string | undefined} */ act) {
    if (!has(catalog.accessories, id)) return;
    const { slot } = catalog.accessories[id];
    const worn = () => progression.state?.equipped?.[slot] ?? null;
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
      const a = catalog.accessories[id];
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
  function onOutfitDel(/** @type {string} */ id) {
    dispatch({ type: 'outfit-ask', id });
  }
  function onOutfitYes(/** @type {string} */ id) {
    dispatch({ type: 'outfit-ask', id: null });
    if (progression.deleteOutfit(id)) autoSync();
  }

  function onPlace(/** @type {string} */ id) {
    if (!has(catalog.areas, id)) return;
    // Legacy hides Clan-only places; a stray click on one buys and sets nothing.
    if (!areaShown(catalog.areas[id])) return;
    // A place that costs paws is bought only through the card's Yes, whatever was tapped.
    // Its price asks areaOffer, which knows a kept offer, as canBuy and buy do.
    const price = /** @type {NonNullable<ReturnType<typeof areaOffer>>} */ (areaOffer(progression.state, catalog, id)).price;
    if (price > 0 && progression.canBuy('areas', id)) {
      const name = placeName(id, progression.state?.edition, catalog) || catalog.areas[id].name;
      askSpend('place', name, price, sel('data-dr-place-buy', id), null, () => pick(id));
      return;
    }
    pick(id);
  }
  // A pick (Go here, or Yes on Open) closes the map's card first.
  function pick(/** @type {string} */ id) {
    dispatch({ type: 'map-card', id: null });
    const outcome = progression.pickPlace(id);
    if (outcome === 'bought') autoSync();
    // 'set' | 'bought' | false: the owner goes home on a place she can walk.
    try { onPlaced?.(id, outcome); } catch { /* the pick itself is saved */ }
  }

  // Done ✓ in Dress up, and "Keep making my cat" in the builder: named
  // because the browser's Back uses them too (back(), below).
  const wardrobeDone = () => dispatch({ type: 'wardrobe', open: false });
  const builderStay = () => builderOp({ type: 'stay' });

  // The browser's Back and Escape (ui/backstack.js): what the open layer's
  // own button does. The world map's card: ✕. The builder: ✕ Not now (which
  // asks before a changed cat is lost; Back on that question keeps making the
  // cat). Dress up: Done ✓. true when there was a layer to close.
  function back() {
    const wasChoosing = !!ui.choosing;
    const fromWardrobe = !ui.mapCard && !ui.choosing && !ui.builder && !!ui.wardrobe; // Escape from Dress up lands on the Dress up button, as Done does
    if (ui.mapCard) dispatch({ type: 'map-card', id: null });
    else if (ui.choosing) dispatch({ type: 'choose', open: false });
    else if (ui.builder) {
      if (ui.builder.confirmLeave) builderStay();
      else onCancel();
    } else if (ui.wardrobe) wardrobeDone(); else return false;
    focusAfter = fromWardrobe ? '[data-dr-wardrobe]' : null;
    if (wasChoosing) focusAfter = '[data-dr-choose]';
    inClick = true;
    try { onChange(); } finally { inClick = false; }
    return true;
  }

  // true when this was a dressing-room control (even if it changed nothing)
  function handleClick(/** @type {{ target?: import('../types/ui-dressing.js').DrNode | null } | null | undefined} */ e) {
    const t = e?.target?.closest?.(DR_SELECTOR);
    if (!t) return false;
    const d = t.dataset || {};
    if (d.drSheet !== undefined) {
      // No door out of the builder: leaving goes through its own Not now.
      if (ui.builder) return true;
      const id = resolveSheet(d.drSheet);
      if (id) onOpenSheet?.(id);
      return true;
    }
    // A keyboard user's control: put focus back on its twin (or its partner:
    // Dress up <-> Done) after the render this tap causes.
    const active = t.ownerDocument?.activeElement;
    focusAfter = active === t ? focusTwin(d) : null;
    // A map place's card takes focus however it was opened: a finger's tap
    // or VoiceOver's double-tap too, or the screen reader's cursor falls to
    // the top of the page when the render replaces the map. (A focus moved
    // by a script after a tap draws no ring.)
    if (d.drMapPlace !== undefined) focusAfter = MAP_CARD_FOCUS;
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
    else if (d.cbMoreIdeas !== undefined) nameIdeas.round += 1;
    else if (d.cbNameOpen !== undefined) { focusAfter = null; openNamePicker(); return true; } // no render under the card
    else if (d.cbCancel !== undefined) onCancel();
    else if (d.cbLeave !== undefined) dispatch({ type: 'builder', builder: null });
    else if (d.cbStay !== undefined) builderStay();
    else if (d.cbDone !== undefined) {
      // No name yet: no render (it would rebuild the box she is sent to).
      if (ui.builder && !buildBuilderModel(ui.builder).canDone) { focusAfter = null; pointAtName(t); return true; }
      onDone();
    }
    inClick = true; try { onChange(); } finally { inClick = false; }
    return true;
  }

  // The world map's places are <g role="button">s, not <button>s, so Enter
  // and Space do what a tap does (Space without scrolling the sheet). A held
  // key's repeats do nothing: the first press opened the card. true = it was
  // a map place.
  function handleKeydown(/** @type {{ key?: string, repeat?: boolean, preventDefault?: () => void, target?: import('../types/ui-dressing.js').DrNode | null } | null | undefined} */ e) {
    if (e?.key !== 'Enter' && e?.key !== ' ') return false;
    const t = e.target?.closest?.('[data-dr-map-place]');
    if (t?.dataset?.drMapPlace === undefined) return false;
    e.preventDefault?.();
    if (e.repeat) return true;
    handleClick({ target: { closest: () => t } });
    return true;
  }

  // The builder's name box and size slider change the draft without a
  // render (a render would rebuild the <input> and drop the keyboard or the
  // drag); only what shows the change is patched. true = it was ours.
  function handleInput(/** @type {{ target?: (HTMLElement & { value?: string }) | null } | null | undefined} */ e) {
    const t = e?.target;
    const d = t?.dataset;
    if (!d || !ui.builder) return false;
    if (d.cbName !== undefined) {
      builderOp({ type: 'name', value: String(t.value ?? '') });
      const bm = buildBuilderModel(ui.builder);
      const root = t.closest?.('.dr');
      const done = root?.querySelector?.('[data-cb-done]');
      if (done) { done.classList?.toggle?.(DONE_WAIT_CLASS, !bm.canDone); done.textContent = doneLabel(bm.canDone); }
      const name = root?.querySelector?.('.dr-hero-name');
      if (name) name.textContent = bm.name || YOUR_CAT;
      return true;
    }
    if (d.cbSize !== undefined) {
      builderOp({ type: 'size', value: Number(t.value) }); // a range value is a string
      const bm = buildBuilderModel(ui.builder);
      if (stage) {
        lastShown = builderKey(bm);
        stage.setPose?.(builderPose, { redraw: false });
        stage.show(bm.breed, {}, bm.look);
      }
      const card = t.closest?.('.dr')?.querySelector?.('.cs-live');
      const live = card ? liveStats(onChange) : null;
      if (card && live) live.patchBuilderStats(card, progression.state, ui.builder);
      return true;
    }
    return false;
  }

  // Typing must never lose the keyboard: the owner re-renders the whole room
  // on a colony poll or a partner re-track, so the name box's focus and
  // caret are carried across. (No document in tests: read it off the root.)
  // (It also notes the portrait strip's scroll, for afterRender.)
  /** @returns {import('../types/ui-dressing.js').SavedFocus | null} */ function captureFocus(/** @type {Element | null | undefined} */ root) {
    const strip = root?.querySelector?.('.dr-strip');
    stripScroll = strip && typeof strip.scrollLeft === 'number' ? strip.scrollLeft : null;
    const a = /** @type {HTMLInputElement | null | undefined} */ (root?.ownerDocument?.activeElement);
    if (a?.dataset?.drPose !== undefined) return { pose: true }; // a keyboard toggle keeps its focus
    if (!a || !a.dataset || a.dataset.cbName === undefined) return null;
    return { start: a.selectionStart ?? null, end: a.selectionEnd ?? null };
  }

  function restoreFocus(/** @type {Element | null | undefined} */ root, /** @type {import('../types/ui-dressing.js').SavedFocus | null | undefined} */ saved) {
    const twin = focusAfter;
    focusAfter = null;
    if (twin) {
      try { root?.querySelector?.(twin)?.focus?.({ preventScroll: true }); } catch { /* a nicety */ }
    }
    if (!saved) return;
    if (saved.pose) {
      try { root?.querySelector?.('[data-dr-pose]')?.focus?.({ preventScroll: true }); } catch { /* a nicety */ }
      return;
    }
    const el = /** @type {HTMLInputElement | null | undefined} */ (root?.querySelector?.('[data-cb-name]'));
    if (!el) return;
    try { el.focus({ preventScroll: true }); } catch { /* a nicety */ }
    if (saved.start !== null && saved.end !== null) {
      try { el.setSelectionRange(/** @type {number} */ (saved.start), /** @type {number} */ (saved.end)); } catch { /* not every input has a caret */ }
    }
  }

  // iOS can drop the keyboard when a render replaces the focused name box,
  // whatever restoreFocus does. So while she types (the builder's name box
  // has focus) a background render is skipped and remembered; onFocusOut
  // runs it once she leaves the box. A tap's own render always goes ahead.
  // true = skip this render.
  function deferRender(/** @type {Element} */ root) {
    if (pickerBusy && ui.builder) { renderPending = true; return true; } // the letter picker is up: the held render runs when it closes
    const a = /** @type {HTMLElement | null | undefined} */ (root?.ownerDocument?.activeElement);
    const typing = !!ui.builder && !inClick && !!a && a.dataset?.cbName !== undefined
      && (typeof root.contains !== 'function' || root.contains(a));
    renderPending = typing;
    return typing;
  }

  // The name box lost focus: run the skipped render a beat later, so it never
  // replaces a button between the finger going down and the tap landing (the
  // tap's own render, if it comes first, makes this a no-op).
  function onFocusOut(/** @type {{ target?: (EventTarget & { dataset?: DOMStringMap }) | null } | null | undefined} */ e, /** @type {() => void} */ rerender) {
    if (!renderPending || e?.target?.dataset?.cbName === undefined) return false;
    later(() => {
      if (!renderPending) return;
      renderPending = false;
      rerender();
    }, BLUR_RENDER_MS);
    return true;
  }

  // Start, just after Done: the dock's Start sits where Done was, so the tail
  // of a double-tap (detail > 1, or within CONFIRM_DELAY_MS of Done, like
  // confirmClickAllowed) must not start a walk.
  function startAllowed(/** @type {{ detail?: number }} */ { detail = 1 } = {}) {
    if (typeof detail === 'number' && detail > 1) return false;
    return doneAt === null || now() - doneAt >= CONFIRM_DELAY_MS;
  }

  // Also called before a walk starts: coming home, her pick is brought into
  // view again (the strip's scroll does not survive the hidden home screen).
  function clearPreview() {
    dispatch({ type: 'clear-preview' });
    revealedFor = null;
  }

  // Coming home from a walk: the cat, not the wardrobe or the locked cats.
  function closeWardrobe() {
    dispatch({ type: 'wardrobe', open: false });
    if (ui.moreCats) dispatch({ type: 'more-cats' });
  }

  // The owned cat Start will walk, while a locked cat or a try-on is on show
  // (null otherwise): Start says so.
  function walkingAs() {
    return ui.builder ? null : model().walkingAs;
  }

  return {
    walkingAs,
    html, afterRender, handleClick, handleKeydown, handleInput, captureFocus, restoreFocus, startAllowed, clearPreview,
    deferRender, onFocusOut, closeWardrobe, placesHtml, back,
    get ui() { return ui; },
  };
}
