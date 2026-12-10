import { deviceMetPlayers } from '../metplayers.js';
import { asFiniteNonNeg } from '../progression.js';
import { isMilestone } from '../visits.js';
import { resolveSheet } from './dressingroom.js';
import { prefetchKitWhenIdle } from './sheetseam.js';
import { PAW } from './pawicon.js';
import { createHomeHandlers } from './homebaseclick.js';
import { createHomeState } from './homebasestate.js';
import { createHomeFlair } from './homeflair.js';
import { createHomeColony } from './homecolony.js';
import { createHomeCloudSheets } from './homecloudsheets.js';
import { createHomeSettingsView } from './homesettingsview.js';
import { createHomeCards } from './homecards.js';
import { createHomeNearby } from './homenearby.js';
import { createHomeMoments } from './homemoments.js';
import { createHomeNav } from './homenav.js';
import { createHomeMenu } from './homemenu.js';
import { createHomeRender } from './homerender.js';
import './placecard.js'; // installs the document-wide broken-picture fallback (data-remove-on-error); no inline onerror under the CSP

export { showEditionTitle } from './homerender.js';

// The top bar's visit pill: "🐾 Visit 23", or "🎉 Visit 30" on a milestone
// visit; nothing before the first visit. A quiet HUD pill (Launch A: pink is
// Start's alone). visits comes from the save, so it is coerced to a whole
// number before it reaches innerHTML.
/** @param {unknown} visits */
export function visitBadgeHtml(/** @type {unknown} */ visits) {
  const n = Math.floor(asFiniteNonNeg(visits, 0));
  if (n < 1) return '';
  return isMilestone(n)
    ? `<div class="hb-pill dr-visit milestone">🎉 Visit ${n}</div>`
    : `<div class="hb-pill dr-visit">${PAW} Visit ${n}</div>`;
}

// settings: the createSettings(storage) handle (src/settings.js) — this
// module reads/writes it directly (settings.get/set/all), same "thin
// adapter, no local copy of the data" pattern sync/cloud already use here.
// onSettingsChange: called after every settings.set() from this screen so
// main.js can push the new value into audio/player/touchUI immediately —
// settings apply live, no walk restart or reload required.
// onVisitDen: the den button's own start callback (Task 7.2) — kept
// separate from onStartWalk (beginWalkFromHomebase) because the den never
// joins a room walk; main.js wires it to walk.js's beginDenWalk, which starts
// the den through startWalkWhenReady({ areaOverride: 'den' }) (waiting for the
// den to load if it has not), bypassing the host/joiner room branch
// onStartWalk goes through.
// colonySync (v21 Stream 2, game/colonysync.js) is optional: the Colony tab
// (Tasks 8-11) reads its status() and calls its actions.
// myId is the player id (main.js `pid`), passed explicitly because the cloud
// adapter above can be absent when multiplayer is off, and the Colony tab
// must still tell "my" finds and feeds from my partner's.
// toast(text) is optional: main.js's cloud toast, used for "You're sharing a
// colony with …". It is called with plain text and never with markup.
// onCelebrate() is optional: called when a visit celebration opens its present
// (or a style-B / cycle-back card shows) — main.js plays the unlock fanfare.
// createHomeBase takes one options object:
//   progression, album: the saved game and the photo album
//   onStartWalk: called to begin a walk; rooms, sync, cloud, colonySync: the
//     online pieces (each may be null)
//   onlineDelete (optional): game/onlinedelete.js, the Cloud save sheet's
//     "Delete my online data"; absent, the button isn't drawn
//   settings, onSettingsChange: the settings store and its change hook
//   onVisitDen: called to walk into a family den
//   onOpenDen (optional): opens the den sheet on this screen, no walk; called with { onWalkIn }.
//     Absent, the My den button and tile walk straight in as they did.
//   myId: this player's id; toast: shows a short message
//   onCelebrate (optional): called when a milestone celebration starts
//   onCardsClosed (optional): called when she dismisses the clan moment, so
//     main.js can show the news card that waited for it
//   haptics: whether this device can buzz at all (src/haptics.js); the
//     Vibration switch is only drawn where it can
//   nearby: game/nearby.js, the rooms the app found on the local network.
//     Absent, or not available (Safari, desktop), nothing of it is drawn
//   metPlayers: src/metplayers.js (the device's own list when absent)
export function createHomeBase(/** @type {import('../types/ui-home.js').HomeBaseDeps} */ { players = /** @type {{ raw: Storage, saveKey: string } | null} */ (null), progression, album, onStartWalk, rooms, sync, onlineDelete = /** @type {ReturnType<typeof import('../game/onlinedelete.js').createOnlineDelete> | null} */ (null), cloud, settings, onSettingsChange, onTvChange = /** @type {((on: boolean) => void) | null} */ (null), onVisitDen, onOpenDen = /** @type {((o: { onWalkIn: () => void }) => void) | null} */ (null), colonySync, myId, toast, onCelebrate, onBirthdaySong, onAudioWake, onCardsClosed, haptics: canBuzz = false, nearby = /** @type {ReturnType<typeof import('../game/nearby.js').createNearby> | null} */ (null), metPlayers = null, getIsTouch = () => false, reload = () => globalThis.location?.reload?.(), family = /** @type {{ tryCode: (normalized: string) => Promise<"no" | "unlocked" | "unsupported"> } | null} */ (null), onWordsChange = /** @type {(() => void) | null} */ (null), onMapSound = /** @type {((kind: string) => void) | null} */ (null) }) {
  const met = () => metPlayers ?? deviceMetPlayers();
  const root = /** @type {HTMLElement} */ (document.getElementById('homebase'));
  const S = createHomeState();
  // The home screen's parts are factories of their own (src/ui/home*.js): each takes the screen's state (S, src/ui/homebasestate.js),
  // the options and fixed helpers (P) and a shared table (H) it adds its own functions to, so one part reaches another through H.
  const reducedNow = () => !!settings?.all?.()?.reducedMotion
    || !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const homeVisible = () => !root.classList.contains('hidden');
  const P = { players, progression, album, onStartWalk, rooms, sync, onlineDelete, cloud, settings, onSettingsChange, onTvChange, onVisitDen, onOpenDen, colonySync, myId, toast, onCelebrate, onBirthdaySong, onAudioWake, onCardsClosed, canBuzz, nearby, metPlayers, getIsTouch, reload, family, onWordsChange, onMapSound, met, root, reducedNow, homeVisible };
  const H = Object.create(null); // the parts add their functions here (untyped: filled by name; test/homefiles.test.js checks every name used on H is registered by some part)
  const ctx = /** @type {import('../types/ui-home.js').HomeCtx} */ ({ P, S, H });
  for (const make of [createHomeFlair, createHomeColony, createHomeCloudSheets, createHomeSettingsView, createHomeCards, createHomeNearby, createHomeMoments, createHomeNav, createHomeMenu, createHomeRender]) make(ctx);

  // The world map's places are <g role="button">s, not <button>s: Enter and
  // Space on one go to the dressing room, which does what a tap does.
  // Holding Enter on a place: the first press opens its card and puts focus
  // on Go here, where the key's repeats would press it (a button acts on
  // Enter's keydown). They are swallowed.
  root.addEventListener('keydown', (e) => {
    if (e.repeat && e.key === 'Enter' && e.target?.closest?.('.wm-card')) { e.preventDefault?.(); return; }
    if (S.catlogin?.keydown()) return;
    S.dressing?.handleKeydown?.(e);
  });

  const h = createHomeHandlers(/** @type {import('../types/ui-home.js').HomeHandlerCtx} */ ({ ...P, ...H, S }));
  root.addEventListener('click', h.onClick);

  root.addEventListener('submit', h.onSubmit);

  root.addEventListener('input', h.onInput);

  root.addEventListener('change', h.onChange);

  root.addEventListener('focusout', (e) => { S.dressing?.onFocusOut?.(e, H.render); });
  root.addEventListener('toggle', (e) => { const d = /** @type {HTMLDetailsElement} */ (e.target); if (d.id === 'hb-usage' && d.open) import('../jobs/logview.js').then((m) => m.showJobLog(d.querySelector('#hb-joblog'))).catch(() => {}); }, true); // the job log, grown-ups only
  // Enter starts the walk from home (Launch A), when nothing else would take
  // it: no sheet, no card over home, not the builder, and no control has
  // focus (a focused button's own Enter is its own, a field's is typing).
  /** @param {KeyboardEvent} e */
  function enterStarts(/** @type {KeyboardEvent} */ e) {
    if (e.key !== 'Enter' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if (!S.shown || !S.greeted || !homeVisible() || S.openSheet || S.dressing?.ui?.builder) return;
    if (S.momentEl || S.newsEl || S.noticeEl || S.nearbyEl || H.visitOpen() || H.confirmCard.isOpen()) return;
    const a = document.activeElement;
    if (a && a !== document.body && a !== document.documentElement && a !== root) return;
    const start = root.querySelector('#btn-start');
    if (!start || start.disabled) return;
    e.preventDefault();
    start.click();
  }
  document.addEventListener?.('keydown', enterStarts);

  // room state (roster arrivals, host migration) can change while sitting on
  // this screen waiting for friends — re-render to keep the roster/host
  // status live, but only while home base is actually visible.
  if (rooms) {
    rooms.onChange(() => {
      H.noteRoomArrivals();
      if (!root.classList.contains('hidden')) H.render();
    });
  }

  // A room found nearby came or went (or "Not now"): only the rows are
  // redrawn, not the sheet, so a half-typed code or name is never wiped; and
  // the card over home follows.
  if (nearby?.available) {
    nearby.onChange(() => {
      if (homeVisible() && S.openSheet === 'together') {
        const slot = root.querySelector('#wt-nearby');
        if (slot) slot.innerHTML = H.nearbyRowsHtml();
      }
      H.syncNearbyCard();
    });
  }

  return {
    depth: H.depth,
    back: H.back,
    // Start reads "Getting ready…" (disabled) while a place's code loads.
    // show() leaves it alone; whoever set it clears it.
    /** @param {unknown} on */
    setGettingReady(/** @type {unknown} */ on) {
      const next = !!on;
      if (next === S.gettingReady) return;
      S.gettingReady = next;
      if (S.shown && !root.classList.contains('hidden')) H.render();
    },
    // show({ sheet }): a border crossing that could not pick its place opens
    // Change place ('places'); one that picked it lands on the cat, like
    // every other walk.
    /** @param {{ sheet?: string | null } | undefined} [opts] */
    /** @param {{ sheet?: string }} [opts] */ show(opts) {
      const sheet = resolveSheet(opts?.sheet);
      S.redeemResult = null; // a stale "Surprise!" or catnap line must not outlive a walk
      // duskWanted stands across walks this session: home's moon shows it.
      S.shown = true;
      // Coming home always lands on the cat, whatever sheet the walk was
      // started from (the Journal's dock, say), unless a sheet is asked for.
      S.openSheet = null;
      S.backTo = null;
      S.joinOpen = false; // Play together opens on its two choices again
      S.editingName = false;
      S.joinCodeDraft = '';
      S.mapView = null; // the world map opens afresh, round today's place
      S.mapHintOn = false; // and its first-time line is decided afresh
      if (sheet && H.availableSheets().includes(sheet)) S.openSheet = sheet;
      if (S.openSheet === 'colony') H.wantPlayerPets();
      H.render(); // also turns the hero stage back on
      root.classList.remove('hidden');
      // The map had no size while the screen was hidden: wire its pan now.
      if (!S.mapPan) H.attachWorldMap(progression.state); prefetchKitWhenIdle(() => S.shown); // the kit, once, when the browser is idle
      H.syncPairingPoll(); // render() ran while still hidden
      H.syncNearby();
      // Back from a walk: the walk that opened the Woods brings the clan
      // moment up now. (The boot's first show() waits for the greeting.)
      if (S.greeted && !H.showMovedNotice()) { H.showClanMoment(); H.showRoleStep(); }
      if (S.greeted) H.armSong(); // a new day since the last home: the song again
    },
    showNews: H.showNews,
    showNotice: H.showNotice,
    showVisit: H.showVisit,
    visitOpen: H.visitOpen,
    hide() {
      // A walk is starting: the celebration closes with 'walk' (its onClose
      // wears a pending prize), before anything else is torn down. (shown goes
      // false first, so no card's close brings the clan moment up now.)
      S.shown = false;
      H.celebration.close('walk');
      H.closeWelcome();
      H.party.clearBurst();
      H.closeNews(false); // a walk is starting: leave the news unread for next time
      H.closeNotice(false); // a walk is starting: a step card comes back next time
      H.closeClanMoment(false); // a walk is starting: it comes back next time
      H.confirmCard.close(); // a walk is starting: unanswered, nothing happens
      H.removeNearbyCard(); // a walk is starting: not dismissed, it may ask again at home
      S.shown = false;
      // A walk is starting: stop the hero's frames and drop any preview.
      if (S.stage) S.stage.setVisible(false);
      H.dropMapPan(); // no pan listening on a hidden map
      S.dressing?.clearPreview();
      S.dressing?.closeWardrobe?.(); // home again is the cat, not the wardrobe
      root.classList.add('hidden');
      H.syncPairingPoll(); // clears the poll: nothing pulls every 3 s during a walk
      H.syncNearby(); // and nothing is looked for or findable during a walk
    },
    // Re-renders only if currently visible — used by main.js's M-key mute
    // handler so a mute toggled from the keyboard while sitting on this
    // screen keeps the "Mute all sound" checkbox in sync (settings.muted is
    // the single source of truth; this just reflects it into the DOM).
    refresh() {
      if (!root.classList.contains('hidden')) H.render();
    },
    // The catch-up's line changed: draw it only if the Cloud save sheet is the
    // one open, so nothing else on the home screen is redrawn under a child's finger.
    refreshSync() {
      if (S.shown && S.openSheet === 'sync' && !root.classList.contains('hidden')) H.render();
    },
    // The pad's right stick turns the hero cat while the home screen shows it (true when it did).
    /** @param {number} rad */
    spinHero(/** @type {number} */ rad) {
      return !root.classList.contains('hidden') && ((S.shown && S.openSheet === 'places' && !!root.querySelector?.('[data-wwm]')) || (!!S.stage && !!H.heroStage() && S.stage.spinBy(rad))); // (the walkable map reads the right stick itself: it looks around)
    },
  };
}
