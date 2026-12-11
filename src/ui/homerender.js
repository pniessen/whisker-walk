// The home screen's render part (split out of createHomeBase in src/ui/homebase.js; pure move). It shares the screen's state through `S`
// (src/ui/homebasestate.js), the options and fixed helpers through `P`, and its functions with the other parts through `H`.
import { escapeHtml } from '../game/util.js';
import { CATALOG, asFiniteNonNeg } from '../progression.js';
import { themeCue } from '../music.js';
import { buildDressingModel, GROWNUP_SHEETS, PLACE_PICTURE } from './dressingroom.js';
import { editionTitle, gameTitle, placeName, effectiveArea } from '../edition.js';
import { renderStartButtonHtml } from './colonypanel.js';
import { sheets } from './sheetseam.js';
import { PAW } from './pawicon.js';
import { note } from '../diagnostics.js';
import { loadStoryLine } from './storylineseam.js';
import { promptHtml, promptTap } from './homeprompt.js';
// Imported, so it lands in assets/ and the service worker precaches it (public/ files are not). ?no-inline: never inside the start-up script.
import logoUrl from './logo-header.svg?no-inline';



// The page title and the boot splash name the save's edition. index.html
// ships both neutral ("Whisker Walk"), because the splash is up before the
// save is read; every home-screen render fills them in, so the first render
// names the word set's one edition. (Legacy Edition is retired: there is one edition, so no argument.)
export function showEditionTitle(doc) {
  if (!doc) return;
  doc.title = gameTitle('canon');
  const word = doc.querySelector?.('#splash .splash-edition');
  if (word) word.textContent = editionTitle('canon');
  doc.getElementById?.('splash')?.setAttribute('aria-label', gameTitle('canon'));
}

export function createHomeRender(ctx) {
  const { P, H } = ctx;
  const S = /** @type {ReturnType<typeof import('./homebasestate.js').createHomeState>} */ (ctx.S);
  const { cloud, colonySync, getIsTouch, progression, rooms, root, settings } = P;

  // A re-render rebuilds the controls, so the one she was on (a Settings
  // switch, a select) would lose keyboard focus: put it back on its twin.
  function focusedId() {
    try {
      const a = document.activeElement;
      return a && a.id && root.contains?.(a) ? a.id : null;
    } catch { return null; }
  }
  /** @param {string | null} id */
  function refocus(id) {
    if (!id) return;
    try {
      const a = document.activeElement;
      if (a && a.id === id && root.contains?.(a)) return; // already there (the dressing room put it back)
      const sel = typeof CSS !== 'undefined' && CSS.escape ? `#${CSS.escape(id)}` : (/^[\w-]+$/.test(id) ? `#${id}` : null);
      if (sel) root.querySelector(sel)?.focus?.({ preventScroll: true });
    } catch { /* focus is a nicety */ }
  }

  function render() {
    const fid = focusedId();
    loadStoryLine(() => { if (S.shown && typeof document !== 'undefined') render(); }); // (a no-op once its words are here)
    H.dropMapPan(); // this render replaces the map (or leaves it)
    // The welcome line belongs to the cat on the home screen: a sheet or the
    // cat builder sends it away at once.
    if (S.openSheet || S.dressing?.ui?.builder || S.dressing?.ui?.choosing) H.closeWelcome();
    const s = progression.state;
    showEditionTitle(document);
    const colonyStatus = colonySync ? colonySync.status() : { mode: 'local' };
    H.noteColonyPairing(colonyStatus);
    if (S.openSheet && !H.availableSheets().includes(S.openSheet)) S.openSheet = null;
    H.syncMapHint();
    const glowReady = s.equipped.collar === 'glow';
    const roomState = rooms && rooms.available ? rooms.getState() : null;
    // Home's Today's walk card says when dusk is chosen: a small moon, status
    // only (the choice itself is in Settings).
    const duskBadge = glowReady && S.duskWanted ? '<span class="dr-dusk-badge" role="img" aria-label="Explore at dusk">🌙</span>' : '';
    if (S.openSheet) {
      // Ruling 10: every sheet keeps Start pinned at the bottom (the host-a-
      // room flow presses "Explore together" from 👫 Play together). The room
      // isn't rendered here, so this is still the only #btn-start.
      const chosen = Object.prototype.hasOwnProperty.call(CATALOG.areas, s.area) ? s.area : Object.keys(CATALOG.areas)[0];
      // Where the walk actually happens: Legacy walks the Neighborhood in place
      // of a Clan-only choice, and must not name it.
      const areaId = effectiveArea({ area: chosen, edition: s.edition }, CATALOG);
      // Menu and Change place are doors, not screens of their own: no dock.
      const door = S.openSheet === 'menu' || S.openSheet === 'places';
      // The dock by sheet: none on the doors or the grown-ups' sheets (no
      // "Explore" under "Start over"); the whole dock (Start and Play
      // together) on Play together, whose room starts from it; on the other
      // sheets only where and Start. Dusk is chosen in Settings only; a
      // Start from any dock reads that choice (duskWanted).
      const dock = door || S.openSheet === 'grownups' || GROWNUP_SHEETS.includes(S.openSheet) || S.openSheet === 'sync' ? 'none' : S.openSheet === 'together' ? 'full' : 'slim';
      const back = S.backTo === 'menu' ? '← Back to the menu' : S.backTo === 'grownups' || S.backTo === 'settings' || S.backTo === 'controls' ? '← Back' : S.backTo === 'journal' ? '← Back to the journal' : '← Back to my cat';
      // From a sheet the Menu (or For grown-ups) opened, home is two Backs or
      // more: a cat face at the row's right goes straight there.
      const home = S.backTo
        ? '<button id="hb-home" class="hb-home" type="button" aria-label="Back to my cat"><span aria-hidden="true">🐱</span></button>' : '';
      // Change place is the world map, which takes the height left under one
      // row, Back and the title (style.css, .hb-sheet-map).
      const worldMap = S.openSheet === 'places';
      root.innerHTML = `
      <div class="homebase-scroll hb-sheet${door ? ' hb-door' : ''}${worldMap ? ' hb-sheet-map' : ''}" data-sheet="${escapeHtml(S.openSheet)}">
        <div class="hb-sheet-head"><button id="hb-back" class="hb-back">${back}</button>${worldMap ? '<h2 id="hb-places-title">Change place</h2>' : ''}${home}</div>
        ${H.renderSheetBody(S.openSheet, s, colonyStatus, roomState)}
        ${dock === 'none' ? '' : `<footer class="hb-sheet-dock">
          <div class="where"><img src="${escapeHtml(PLACE_PICTURE(areaId))}" alt="" data-remove-on-error>Going to <b>${escapeHtml(placeName(areaId, s.edition, CATALOG))}</b></div>
          ${dock === 'full' ? H.startRowHtml(roomState) : `<div class="dr-start-row">${renderStartButtonHtml(roomState, { as: H.startAs(), gettingReady: S.gettingReady })}</div>`}
        </footer>`}
      </div>`;
      if (S.openSheet === 'places') {
        H.attachWorldMap(s);
        // A tap on the map (a place, its card's ✕) puts focus back on its
        // twin in the fresh map.
        S.dressing?.restoreFocus?.(root, null);
      }
      H.revealMapCard();
      if (S.openSheet === 'mycats' && sheets.kit) setTimeout(() => { if (S.shown && S.openSheet === 'mycats') sheets.kit?.paintMyCats(root, buildDressingModel(progression.state, CATALOG, {}), progression.state); }, 0); // the pictures, once the page is up
      refocus(fid);
      // The wobble: the card (or map region) she tapped, in the fresh DOM.
      // Skipped when she asked for reduced motion (the CSS also skips it for
      // the system setting).
      const nudge = S.nudgePlace;
      S.nudgePlace = null;
      if (nudge && !settings?.all?.()?.reducedMotion) {
        try {
          const q = String(nudge).replace(/["\\]/g, '');
          for (const el of root.querySelectorAll?.(`[data-dr-place="${q}"]`) ?? []) el.classList.add('nudge');
          for (const el of root.querySelectorAll?.(`[data-dr-map-place="${q}"]`) ?? []) el.classList.add('nudge');
        } catch { /* a nicety */ }
      }
      if (S.stage) S.stage.setVisible(false); // no frames for a cat nobody can see
      H.syncFlair();
      H.syncCelebration();
      H.syncPairingPoll();
      H.syncNearby();
      // Player pets: fetched once per open of My clan (see playerPetsDue).
      if (cloud && cloud.available && S.openSheet === 'colony' && S.playerPetsDue) { S.playerPetsDue = false; H.loadPlayerPets(); }
      return;
    }
    const points = asFiniteNonNeg(s.points, 0);
    // The top bar copies the walk HUD: the logo (src/ui/logo-header.svg) and the edition (Launch A: the
    // edition switch lives in Settings only), the points and rank pills, the
    // quiet visit pill and the Menu door.
    const headerHtml = `<h1 class="dr-title"><img class="dr-logo" src="${escapeHtml(logoUrl)}" alt="Whisker Walk" width="862" height="257"> <span class="dr-edition">${escapeHtml(editionTitle())}</span></h1>`
      + `<div class="hb-pill hb-points" role="img" aria-label="${points} paw points">${PAW} ${points}</div>`
      + '<button class="hb-menu-btn" data-dr-sheet="menu" aria-label="Menu"><span aria-hidden="true">☰</span><span class="hb-menu-word"> Menu</span></button>';
    const room = H.ensureDressing();
    if (room.deferRender?.(root)) return; // she is typing her cat's name: runs on blur
    const f = room.captureFocus(root);
    root.innerHTML = room.html({
      headerHtml, startHtml: H.startRowHtml(roomState) + H.haveCatHtml(roomState), extrasHtml: duskBadge, promptHtml: roomState || S.dressing?.ui?.wardrobe ? '' : promptHtml(s, { catalog: CATALOG, touch: !!getIsTouch() }),
    });
    room.afterRender(root);
    // The first pick (or the line's own tap) changed today's walk: its card
    // wobbles once, as a tapped place does on the map.
    if (nudgeToday) {
      nudgeToday = false;
      if (!settings?.all?.()?.reducedMotion) { try { root.querySelector('.dr-today-card')?.classList.add('nudge'); } catch { /* a nicety */ } }
    }
    room.restoreFocus(root, f);
    refocus(fid);
    H.syncParty();
    H.syncFlair();
    /** @type {NonNullable<typeof S.stage>} */ (S.stage).setVisible(S.shown);
    H.syncCelebration();
    H.syncPairingPoll();
    H.syncNearby();
  }

  // ---- The story line (ui/storyline.js) ---------------------------------------
  // Under Today's place on the home view (the dressing room draws it), the one line that says where the story of today's place
  // stands: the same line the map's place card shows. It replaced the "next thing" row above Explore (owner, 2026-12-08). Its words
  // are a lazy chunk: home is drawn again when they arrive. A tap on it opens that place's "Story so far" card.
  let nudgeToday = false;
  const DEN_DAY_KEY = 'whisker-walk-den-day';
  const noteDenVisit = () => { try { H.momentStore()?.setItem?.(DEN_DAY_KEY, H.utcToday()); } catch { /* this visit only */ } };
  let storyCard = /** @type {{ dispose: () => void } | null} */ (null);
  // A tap on the story line opens its "Story so far" card; on the My cats page a tap on a cat walks as it and goes home, + New cat goes to the builder (the dressing room does the switching).
  function ownTap(e) {
    if (promptTap(e.target, { pick: () => H.showClanMoment({ force: true }), start: () => root.querySelector('#btn-start')?.click?.() })) return true;
    const storyBtn = e.target.closest?.('[data-dr-story]');
    if (storyBtn) {
      dropStoryCard();
      import('./homestory.js').then((m) => { storyCard = m.openStoryCardHome(storyBtn.getAttribute('data-dr-story') ?? '', progression); }).catch((err) => note('ui', err));
      return true;
    }
    if (S.openSheet === 'mycats' && S.dressing && e.target.closest?.('[data-dr-cat],[data-dr-mine],[data-dr-make]')) {
      if (S.dressing.handleClick(e)) H.setSheet(null);
      return true;
    }
    return false;
  }
  const dropStoryCard = () => { try { storyCard?.dispose(); } catch { /* a nicety */ } storyCard = null; };
  // A clan card: save the pick, then tell the sibling's
  // device (fire-and-forget; a refusal changes nothing and sends nothing).
  // Re-picking the clan already picked sends nothing once that pick has been
  // pushed; after a failed push a re-tap is the way to try again.
  let pushedPick = /** @type {string | undefined} */ (undefined);
  /** @param {string} id */
  function pickClan(id) {
    const before = progression.state.clanPick?.mine ?? null;
    // The FIRST pick also opens that land and makes it today's walk
    // (progression.pickHome; guided-first-walk design, section 7).
    const picked = progression.pickHome ? progression.pickHome(id) : progression.setClanPick(id); if (picked) themeCue('hook');
    if (picked === 'first') nudgeToday = true;
    if (picked && (progression.state.clanPick?.mine !== before || pushedPick !== id)) {
      pushedPick = id;
      Promise.resolve(colonySync?.noteOwnPick())
        .then((ok) => { if (ok === false && pushedPick === id) pushedPick = undefined; })
        .catch(() => { if (pushedPick === id) pushedPick = undefined; });
    }
    render();
  }
  Object.assign(H, { render, noteDenVisit, ownTap, dropStoryCard, pickClan });
}
