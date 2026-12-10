// The home screen's nav part (split out of createHomeBase in src/ui/homebase.js; pure move). It shares the screen's state through `S`
// (src/ui/homebasestate.js), the options and fixed helpers through `P`, and its functions with the other parts through `H`.
import { CATALOG } from '../progression.js';
import { menuThumbnails, fillFoundThumbs } from '../thumbnails.js';
import { activeCat, ownRole } from '../customcats.js';
import { HOME_SHEETS, GROWNUP_SHEETS, resolveSheet, placeWhyLine } from './dressingroom.js';
import { createDressingRoom } from './dressingroomview.js';
import { registerMap } from '../gamepadnav.js';
import { WORLD_VIEW } from './territorymap.js';
import { worldMapModel, tapTargets, focusOf } from '../worldmap.js';
import { createWalkMapDoor } from './walkmaphook.js';
import { createCatStage } from './catstage.js';
import { buildCat } from '../cat/model.js';
import { placeName, effectiveArea } from '../edition.js';
import { renderStartButtonHtml } from './colonypanel.js';
import { sheets, loadSheetKit, frameMap } from './sheetseam.js';
import { note, track } from '../diagnostics.js';

export function createHomeNav(/** @type {import('../types/ui-home.js').HomeCtx} */ ctx) {
  const { P, H } = ctx;
  const S = /** @type {ReturnType<typeof import('./homebasestate.js').createHomeState>} */ (ctx.S);
  const { getIsTouch, homeVisible, onMapSound, onOpenDen, onVisitDen, progression, reducedNow, rooms, root, settings, sync, toast } = P;
  let shownCard = /** @type {string | null} */ (null); // the place card the last render drew (scrolled into view when new)
  const walkDoor = createWalkMapDoor({ root, getState: () => progression.state, getIsTouch, reduced: reducedNow, settings, sound: (k) => onMapSound?.(k), live: () => S.shown && S.openSheet === 'places' }); // the walkable Change place (src/worldwalk/), kept across renders
  function dropMapPan() {
    walkDoor.drop(S.shown && S.openSheet === 'places'); const pan = S.mapPan;
    S.mapPan = null;
    registerMap(null);
    try { pan?.detach?.(); } catch { /* the map is gone anyway */ }
  }
  function attachWorldMap(/** @type {import('../types/save.js').State} */ s) {
    if (walkDoor.on()) { walkDoor.mount(); return; } const kit = sheets.kit; if (S.openSheet !== 'places') return; if (!kit) { const model = worldMapModel(s, CATALOG); S.mapView = frameMap(root.querySelector?.('.wm-frame'), WORLD_VIEW, tapTargets(model), focusOf(model), S.mapView) ?? S.mapView; loadSheetKit().then(() => { if (S.shown && S.openSheet === 'places' && !S.mapPan) attachWorldMap(s); }, (err) => note('ui', err)); return; } // the pan arrives a moment after the map is drawn
    try {
      const model = worldMapModel(s, CATALOG);
      // The drawn box (WORLD_VIEW), not the bare world: her Moor reaches
      // above its top edge and is never cut off.
      S.mapPan = kit.attachMapPan(root.querySelector?.('.wm-frame'), {
        world: WORLD_VIEW, targets: tapTargets(model), focus: focusOf(model), view: S.mapView,
        onView: (v) => { S.mapView = v; },
      });
      if (S.mapPan?.view) S.mapView = S.mapPan.view;
      registerMap(S.mapPan);
    } catch (err) {
      console.warn('Whisker Walk: the world map could not pan', err);
      note('ui', err);
    }
  }
  // A backstop where the map's 260 px floor wins (a short screen, a zoomed
  // browser, a long lock line): a card that has just opened is scrolled into
  // view, the least that shows it. Never smoothly under reduced motion (the
  // game's switch or the system's).
  function revealMapCard() {
    const id = S.openSheet === 'places' ? S.dressing?.ui?.mapCard ?? null : null;
    const fresh = !!id && id !== shownCard;
    shownCard = id;
    if (!fresh) return;
    try {
      const reduce = !!settings?.all?.()?.reducedMotion
        || !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      root.querySelector?.('.wm-card')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    } catch { /* a nicety */ }
  }
  function ensureDressing() {
    if (S.dressing) return S.dressing;
    S.thumbs = menuThumbnails();
    fillFoundThumbs(S.thumbs, progression.state.unlocked.accessories);
    S.stage = createCatStage({ buildCat, thumbs: S.thumbs });
    S.dressing = createDressingRoom({
      progression, catalog: CATALOG, stage: S.stage, sync, thumbs: S.thumbs, getIsTouch,
      onChange: H.render,
      onOpenSheet: (/** @type {string} */ id) => setSheet(id),
      onProfileChange: () => rooms?.retrackProfile?.(),
      onCatSaved: () => rooms?.pushProfileNow?.(),
      // Spending paw points asks first ("Get it?"), on the same card as Start over.
      confirmSpend: (/** @type {Parameters<typeof H.confirmCard.ask>[0]} */ opts) => H.confirmCard.ask(opts),
      // Change place: a place she can walk is picked and she is back home with
      // its card; a locked or unaffordable one stays, but answers the tap: it
      // wobbles (the render this tap causes) and one line says what is missing.
      onPlaced: (/** @type {string} */ id, /** @type {unknown} */ outcome) => {
        if (outcome) {
          if (S.openSheet === 'places') { S.openSheet = null; S.backTo = null; }
          return;
        }
        const why = placeWhyLine(progression.state, CATALOG, id);
        if (!why) return;
        S.nudgePlace = id;
        try { toast?.(why); } catch { /* a toast is never worth a crash */ }
      },
    });
    return S.dressing;
  }

  // The sheets on offer: Sync only when cloud saves are set up, Play together
  // only when multiplayer is. Menu and Change place always. (The den shop
  // lives inside the den now — ui/denshopview.js.)
  function availableSheets() {
    return HOME_SHEETS.filter((id) => {
      if (id === 'sync') return !!(sync && sync.available);
      if (id === 'together') return !!(rooms && rooms.available);
      if (id === 'role') return !!(activeCat(progression.state).custom || ownRole(progression.state)); // a made cat has a role; a ready-made one only a rank, by deeds
      return true;
    });
  }

  // The place today's walk goes to, said on the Explore button.
  function startPlace() {
    try { const st = progression.state; return placeName(effectiveArea({ area: Object.hasOwn(CATALOG.areas, st.area) ? st.area : Object.keys(CATALOG.areas)[0], edition: st.edition }, CATALOG), st.edition, CATALOG); } catch { return null; }
  }

  // The 🏠 My den button beside Start (den shop UX M4): opens the den sheet, no walk. Not in a
  // room (the den never joins one) and not on the Play together sheet's dock.
  function denButtonHtml(/** @type {ReturnType<typeof rooms.getState>} */ roomState) {
    if (roomState || S.openSheet === 'together') return '';
    return '<button id="btn-my-den" class="dr-together dr-den" type="button" aria-label="My den">'
      + '<span aria-hidden="true">🏠</span><span class="dr-together-words" aria-hidden="true">My den</span></button>';
  }
  // Opens the sheet (or, with no sheet wired, walks in as before). "Walk in" inside it does the old walk.
  function openDen() {
    if (!onOpenDen) { H.noteDenVisit(); onVisitDen?.(); return; }
    onOpenDen({ onWalkIn: () => { H.noteDenVisit(); onVisitDen?.(); } });
  }

  // "I already have a cat" (cat login M5.2): a small link under Start on a device that has never been played
  // and is not linked to a cloud save (a brand-new iPad on day one). It goes straight to the Load cat box.
  // Drawing it asks nothing of the network. Gone once there is any progress, a link, or a guided walk begun.
  function haveCatHtml(/** @type {ReturnType<typeof rooms.getState>} */ roomState) {
    if (roomState || S.dressing?.ui?.wardrobe || !sync?.available) return '';
    const s = /** @type {import('../types/save.js').State & { movedFromLegacy?: boolean }} */ (progression.state);
    try {
      if (sync.getCode?.()) return '';
      if (s.tutorial?.first !== null || s.points > 0 || s.lifetimePoints > 0 || Object.values(s.walks ?? {}).some((n) => n > 0)) return '';
    } catch { return ''; }
    return '<button id="btn-have-cat" class="hb-have-cat" type="button">I already have a cat</button>';
  }
  // Opens the My cat sheet with the Load cat box open and focused. The box is in the lazy chunk, so it
  // is focused again when the chunk has drawn it.
  function haveCat() {
    H.cl.bringOpen = true; H.cl.error = null; H.cl.hopEntry = false;
    setSheet('sync');
    const focusBox = () => { try { root.querySelector('#sync-load-code')?.focus?.(); } catch { /* a nicety */ } };
    focusBox();
    H.loadCatlogin().then(() => { if (S.openSheet === 'sync') focusBox(); });
  }

  // The cat Start walks, named while a locked cat or a try-on is on show.
  function startAs() {
    try { return S.dressing?.walkingAs?.() ?? null; } catch { return null; }
  }

  // Start ("Explore the Reef"), with My den beside it. Play together is a Menu tile only.
  function startRowHtml(/** @type {ReturnType<typeof rooms.getState>} */ roomState) {
    return `<div class="dr-start-row">${denButtonHtml(roomState)}${renderStartButtonHtml(roomState, { as: startAs(), gettingReady: S.gettingReady, place: startPlace() })}</div>`;
  }
  let grownupsBackTo = /** @type {string | null} */ (null);
  let journalBackTo = /** @type {string | null} */ (null); // where the Journal's own Back goes while My clan (opened from it) is on top
  function backTargetFor(/** @type {string | null} */ next, /** @type {string | null} */ prev) {
    if (!next || next === 'menu' || next === 'places') return null;
    if (prev === 'grownups' && GROWNUP_SHEETS.includes(next)) return 'grownups';
    if ((prev === 'settings' || prev === 'controls') && next === 'code') return prev; // the Gift code door inside Advanced settings
    // back to For grown-ups from one of its sheets: it keeps its own way back
    if (next === 'grownups' && S.backTo === 'grownups') return grownupsBackTo;
    // My clan opened from the Journal's line goes back to the Journal, which keeps its own way back
    if (prev === 'journal' && next === 'colony') return 'journal';
    if (next === 'journal' && S.backTo === 'journal') return journalBackTo;
    return prev === 'menu' ? 'menu' : null;
  }
  /** @param {string | null} id */
  function setSheet(/** @type {string | null} */ id) {
    const want = resolveSheet(id);
    const next = want && availableSheets().includes(want) ? want : null;
    const prev = S.openSheet;
    // Play together's open room-code box and name box close with the sheet.
    if (prev === 'together' && next !== 'together') { S.joinOpen = false; S.editingName = false; S.joinCodeDraft = ''; }
    // Back to the sheet under this one is not an open of it (for the counts).
    const returning = !!prev && !!next && (next === 'menu' || (next === 'grownups' && S.backTo === 'grownups') || (next === 'journal' && S.backTo === 'journal'));
    if (next === 'colony' && prev === 'journal') journalBackTo = S.backTo; // the Journal's own way back, before it changes
    S.backTo = backTargetFor(next, prev);
    if (next === 'grownups') grownupsBackTo = S.backTo;
    if (next === 'colony' && prev !== 'colony') H.wantPlayerPets(); if (next !== 'colony') S.colonyOpenCat = null;
    S.openSheet = next;
    if (next === 'grownups') H.settingsAdv.expand(); // the Menu's For grown-ups door opens Settings with Advanced open
    // The world map opens afresh, round today's place, from any other screen.
    if (next === 'places' && prev !== 'places') S.mapView = null;
    // Leaving Change place with a place's card open: the card goes with it,
    // so the map is bare when she comes back.
    if (prev === 'places' && next !== 'places' && S.dressing?.ui?.mapCard) S.dressing.back?.();
    S.backupMsg = null; // a restore's result line is for the sheet it happened on
    H.cl.moreOpen = false; // the My cat sheet opens with More shut
    // Usage counts: a sheet opened from somewhere else, not a re-open of itself.
    // (Back from a sheet to the Menu, or to For grown-ups, is not an open of it.)
    if (next && next !== prev && !returning) { try { progression.noteUse?.(next); track('use', `sheet:${next}`); } catch { /* a count, never a blocker */ } }
    H.render();
    root.scrollTop = 0; // a sheet (or the room) opens at its top
    if (next === 'grownups') root.querySelector?.('#settings-advanced')?.scrollIntoView?.({ block: 'start' });
    // Keyboard and screen-reader users land on the new screen's first control,
    // or, going back, on the door they came through (the Menu, a tile, the card).
    try {
      const back = (next === null || next === 'menu' || next === 'grownups' || next === 'journal') && prev ? root.querySelector(`[data-dr-sheet="${prev}"]`) : null;
      (back?.querySelector?.('.cs-open') ?? back ?? (next ? root.querySelector('#hb-back') : null))?.focus?.({ preventScroll: true }); // (the stats card: its button)
    } catch { /* a nicety */ }
  }

  // The sheet's "← Back" button, and the browser's Back and Escape (back()).
  function sheetBack() { setSheet(S.backTo); }

  // The browser's Back and Escape (ui/backstack.js, wired in main.js).
  // depth(): how many layers are open over the bare home screen. A sheet the
  // Menu opened is two (its Back goes to the Menu); a sheet For grown-ups
  // opened is one more than For grown-ups (three from the Menu); the visit
  // celebration and the welcome line are not layers (they go by themselves).
  /** @param {string | null} to @returns {number} */
  /** @param {string | null} to @returns {number} */ function sheetLayers(to) {
    if (to === 'menu') return 2;
    if (to === 'grownups') return 1 + sheetLayers(grownupsBackTo);
    if (to === 'journal') return 1 + sheetLayers(journalBackTo);
    return 1;
  }
  function depth() {
    if (!S.shown || !homeVisible()) return 0;
    let n = 0;
    if (S.dressing?.ui?.wardrobe) n += 1;
    if (S.dressing?.ui?.builder) n += 1;
    if (S.openSheet) n += sheetLayers(S.backTo);
    if (S.openSheet === 'places') n += walkDoor.depth() + (S.dressing?.ui?.mapCard ? 1 : 0); // a place's card (and the walkable map's card or list), over the map
    if (S.newsEl || S.noticeEl || S.momentEl || S.nearbyEl) n += 1;
    if (H.confirmCard.isOpen()) n += 1;
    return n;
  }
  // back(): close the top layer the way its own button does (a question is
  // answered "Not now"). true when there was one.
  function back() {
    if (!S.shown || !homeVisible()) return false;
    if (H.confirmCard.isOpen()) { H.confirmCard.cancel(); return true; }
    if (S.momentEl) { H.closeClanMoment(true); return true; }
    if (S.noticeEl) { H.closeNotice(); return true; }
    if (S.newsEl) { H.closeNews(true); return true; }
    if (S.nearbyEl && S.nearbyNotNow) { S.nearbyNotNow(); return true; }
    // A place's card closes first (its ✕); Change place stays under it.
    if (S.openSheet === 'places' && (walkDoor.back() || (S.dressing?.ui?.mapCard && S.dressing.back?.()))) return true;
    if (S.openSheet) { sheetBack(); return true; }
    return !!S.dressing?.back?.();
  }
  Object.assign(H, { walkDoor, dropMapPan, attachWorldMap, revealMapCard, ensureDressing, availableSheets, openDen, haveCatHtml, haveCat, startAs, startRowHtml, setSheet, sheetBack, depth, back });
}
