// The dressing room's DOM controller (v21 Stream 5). It owns only UI state
// (whether the wardrobe is open, which slot is open, whether the locked cats
// show in the strip, a previewed locked cat, a tried-on
// accessory); everything else is read from progression on each html() call.
// Preview and try-on are NEVER written to the save: they change what the
// stage shows, nothing more, and clearPreview() (called by the owner on hide
// and before Start) drops them, so a walk always uses the owned, equipped cat.
import { CATALOG } from '../progression.js';
import { menuThumbnails, fillFoundThumbs, customThumbnails } from '../thumbnails.js';
import { CONFIRM_DELAY_MS } from './colonypanel.js';
import { lookKey } from '../customcats.js';
import { buildDressingModel, renderDressingRoomHtml, renderSlotPickerHtml, renderPlacesSheetHtml, resolveSheet } from './dressingroom.js';
import { tvState, tvHooks } from '../tvseam.js';
import { validPetName } from '../net.js';
import { INITIAL_DRESSING_UI, reduceDressingUi } from './dressingroomstate.js';
import { createDressingActs } from './dressingroomacts.js';
import { showOnStage, revealStrip, applyFocus, patchBuilderInput, glowNameBox } from './dressingroomdom.js';
import { createSnaps, has } from './dressingroomsnaps.js';
import { liveStats } from '../catstats/liveload.js';
import { reduceBuilder, isDirty, buildBuilderModel, renderBuilderHtml } from './catbuilder.js';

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
  const { snapMine, snapWorn, snapOutfits } = createSnaps({ progression, snapCustom, failedSnaps });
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

  function html(/** @type {{ headerHtml?: string, startHtml?: string, extrasHtml?: string, promptHtml?: string }} */ { headerHtml = '', startHtml = '', extrasHtml = '', promptHtml = '' } = {}) {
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
      model: m, headerHtml, startHtml, extrasHtml, promptHtml, thumbs: { ...t, wearing, outfitPics: ui.wardrobe && m.outfits.length ? snapOutfits(m, t) : {} },
      ui: { statsHtml: m.hero.custom && !ui.wardrobe ? liveStats(onChange)?.heroNotesHtml(state, m.hero.id) : '', wardrobe: ui.wardrobe, moreCats: ui.moreCats, openSlot: ui.openSlot, outfitAsk: ui.outfitAsk ?? null, pickerHtml },
    });
  }

  // The Change place sheet's body (the owner adds the clan line and the den).
  function placesHtml(opts = {}) {
    return renderPlacesSheetHtml(model(), opts);
  }

  const builderKey = (/** @type {import('../types/ui-dressing.js').BuilderModel} */ bm) => JSON.stringify(['builder', bm.breed, lookKey(bm.look), builderPose]);

  const revealSelected = (/** @type {Element} */ rootEl) => { revealedFor = revealStrip(rootEl, stripScroll, progression.state?.equipped, ui.previewCat, revealedFor); };

  function afterRender(/** @type {Element | null | undefined} */ rootEl) {
    if (ui.builder) revealedFor = null; // Done or Leave shows her pick again
    if (rootEl && !ui.builder) revealSelected(rootEl);
    if (!stage || !rootEl) return;
    const el = rootEl.id === 'dr-stage' ? rootEl : rootEl.querySelector?.('#dr-stage');
    if (!el) return;
    stage.mount(el);
    lastShown = showOnStage({ stage, ui, model, builderKey, builderPose, lastShown, progression });
  }

  // 🐾 Sit in the builder: the render that follows rebuilds the
  // draft in the new pose (the pose is part of builderKey).
  function onPose(/** @type {string} */ p) {
    if (!ui.builder || (p !== 'sit' && p !== 'stand')) return;
    builderPose = p;
    writePose(storage, p);
  }

  const myCats = () => (Array.isArray(progression.state?.customCats) ? progression.state.customCats : []);
  const rerender = () => { inClick = true; try { onChange(); } finally { inClick = false; }  };
  const { onBuyCat, onMine, onMake, onBuySlots, onRemoveAll, onRemoveCats, onEdit, onAcc, onOutfit, onOutfitSave, onOutfitDel, onOutfitYes, onPlace, routeClick, onDone, onCancel } = createDressingActs({
    progression, catalog, confirmSpend, onPlaced, dispatch, getUi: () => ui, myCats, autoSync, profileChanged, setFocusAfter: (v) => { focusAfter = v; }, rerender, builderOp, markDone: () => { doneAt = now(); }, onCatSaved,
  });

  // Done before the name is good: bring the name box into view, put her in
  // it, and make it glow once (style.css .cb-attention: no movement under
  // reduced motion).
  let attentionTimer = /** @type {number | null} */ (null);
  function pointAtName(/** @type {Element} */ from) {
    if (pickerOn() && tvState.input === 'pad') { openNamePicker(); return; }
    const box = /** @type {HTMLElement | null | undefined} */ (from?.closest?.('.dr')?.querySelector?.('[data-cb-name]'));
    if (!box) return;
    attentionTimer = glowNameBox(box, attentionTimer);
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
    if (routeClick(d, { onPose, builderOp, wardrobeDone, bumpIdeas: () => { nameIdeas.round += 1; } })) { /* handled */ }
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
    return patchBuilderInput(e, { getUi: () => ui, stage, builderOp, builderKey, builderPose, progression, onChange, setLastShown: (k) => { lastShown = k; } });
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
    applyFocus(root, twin, saved);
  }

  // iOS can drop the keyboard when a render replaces the focused name box,
  // whatever restoreFocus does. So while she types (the builder's name box
  // has focus) a background render is skipped and remembered; onFocusOut
  // runs it once she leaves the box. A tap's own render always goes ahead.
  // true = skip this render.
  function deferRender(/** @type {Element} */ root) {
    if (pickerBusy && ui.builder) { renderPending = true; return true; } // the letter picker is up: the held render runs when it closes
    const a = root?.ownerDocument?.activeElement;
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
