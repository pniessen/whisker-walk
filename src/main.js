import './playerboot.js'; // first: a later player's own storage must be in place before any save is read (src/players.js)
import * as THREE from 'three';
import { bus } from './events.js';
import { createPlayer } from './player.js';
import { resumableAreaIds } from './roofsflag.js';
import { marketResumable } from './marketflag.js';
import { resumableHouseIds } from './houseflag.js';
import { teleLoad } from './telehook.js';
import { bootPrefetch } from './bootprefetch.js';
import { createProgression, CATALOG, SAVE_KEY } from './progression.js';
import { isDarkPlace } from './progcatalogue.js';
import { RAW_STORAGE, PLAYER_BOOT } from './playerboot.js';
import { createDiscoveryLog } from './discoveries.js';
import { createHud } from './ui/hud.js';
import { createLazyPerfHud } from './ui/perfhudlazy.js';
import { BUILD_STAMP } from './buildstamp.js';
import { createHomeBase } from './ui/homebase.js';
import { detectTouch, onFirstTouch } from './ui/touchui.js';
import { createAudio } from './audio.js';
import { themeCue } from './music.js';
import { birthdayTune } from './birthdaysong.js';
import { createAlbum } from './album.js';
import { askToKeepSaves } from './savekeep.js';
import { createSettings } from './settings.js';
import { startProfile, markTouch } from './profile.js'; import { startPhoneSheet } from './ui/phonesheetload.js'; import { tourOn } from './tourflag.js';
import { tvWanted } from './tvseam.js';
import { coop, coopMode } from './coopseam.js'; import { splitMode } from './splitflag.js';
import { createBlockList } from './blocklist.js';
import { safeStorage } from './safestorage.js';
import { keepSplashCoat } from './splash/gate.js'; // the loading screen (src/splash/)
import { readCatKey } from './catkey.js';
import { deviceMetPlayers } from './metplayers.js';
import { createCloudToast, createCloudSync } from './game/cloudsync.js';
import { createOnlineDelete } from './game/onlinedelete.js';
import { NEARBY_EVENT } from './game/nearby.js';
import { createHomebaseCloud } from './game/homebasecloud.js';
import { createComposerRig } from './game/composer.js';
import { createQualityAdapter } from './game/adaptquality.js';
import { parseForcedRung, boardRungFor } from './render/quality.js';
import { wantsNoAntialias } from './render/baregate.js';
import { readDeviceProfile, DEVICE_EVENT } from './render/deviceprofile.js';
import { releaseThumbnails } from './thumbnails.js';
import { createHaptics } from './haptics.js';
import { effectiveArea } from './edition.js';
import { seriesMode, setSeriesMode, seriesAvailable } from './wordset.js';
import { createFamilyLock, wordSetFor, startAfterFamily } from './serieslock.js';
import { hasFamilyKey } from './serieskey.js';
import { resumeLabel, cardMode } from './game/walk.js'; import { createPauseCardA11y } from './ui/pausecard.js'; import { createSessionStore } from './game/session.js'; import { createWalkEvents } from './game/walkevents.js'; import { createWalkKeys } from './game/walkkeys.js';
import { setUpRenderer } from './boot/rendersetup.js';
import { readResume, clearResume, settleAbandoned, pickUpWalk } from './game/walkresume.js';
import { diagnostics, note, listenForErrors } from './diagnostics.js';
import { createWalkFrame } from './boot/walkframe.js';
import { attachOverlayClicks } from './boot/overlayclicks.js';
import { createBackWiring } from './boot/backwiring.js';
import { startColonyNews } from './boot/colonynews.js';
import { attachPageLife } from './boot/pagelife.js';
import { createTvWiring } from './boot/tvwiring.js';
import { createCatVoice, attachResize, attachBusHaptics } from './boot/wiring.js';
import { createFrameLoop } from './boot/frameloop.js';
import { createSound } from './boot/sound.js';
import { setupThemeStart, cancelThemeCue } from './boot/theme-start.js';
import { createControls } from './boot/controls.js';
import { createSystems } from './boot/systems.js';
import { createLifecycle } from './boot/lifecycle.js';
import { createGuidance } from './boot/guidance.js';
import { requestReplay } from './scenesflag.js';

// Start from home (cut scenes, slice 2): a plain Start walks as it always did; a 'Watch again' (the journal) asks for its scene once and
// walks to that scene's place (the walk takes the request: placestory/hook.js startPlaceStory).
/** @param {{ duskMode?: boolean, watch?: string } | undefined} opts @param {(o: { duskMode?: boolean }) => unknown} plain @param {(o: { duskMode: boolean, areaOverride: string }) => unknown} walk */
const startFromHome = (opts, plain, walk) => {
  cancelThemeCue();
  if (!opts?.watch) return plain(opts ?? {});
  const place = opts.watch.slice(0, opts.watch.lastIndexOf('-')); // the scene id is <place>-<open|end>
  requestReplay(place, opts.watch);
  return walk({ duskMode: false, areaOverride: place });
};

// Uncaught errors and rejections anywhere in the page go into the small
// diagnostics record (src/diagnostics.js) the perf readout shows a grown-up.
// Recorded, not swallowed: the console still gets them. First, so a failure
// during boot is caught too.
listenForErrors(window);

// stable per-browser identity for co-walk rooms — generated once and cached,
// survives reloads so a mid-walk refresh doesn't orphan a room membership.
// Read through readCatKey (src/catkey.js): a cloud-loaded cat brings its own id. `storage`: src/safestorage.js.
const storage = safeStorage(window);
const pid = readCatKey(storage).id;

// multiplayer is entirely env-gated: absent keys hide the 👫 Play together
// button and sheet, and nothing else about solo play changes.
const MP = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);

// per-device "hide this visitor" list — see src/blocklist.js. Module-scope
// like pid above (not gated on MP): harmless to create even in a solo
// deploy, and both spawnGhosts and homebaseCloud need the same instance.
const blockList = createBlockList(storage);

// PWA install: only register in production builds (dev's unbundled module
// graph isn't something a SW should try to cache) and only for a matching
// path — import.meta.env.BASE_URL is '/' in dev and '/whisker-walk/' on
// Pages, so deriving the SW URL and scope from it (rather than a hardcoded
// '/') keeps registration correct under either base. The iOS app and Board builds never register one.
if ('serviceWorker' in navigator && import.meta.env.PROD && import.meta.env.MODE !== 'ios' && !__BOARD__) {
  window.addEventListener('load', () => {
    const base = import.meta.env.BASE_URL;
    navigator.serviceWorker.register(`${base}sw.js`, { scope: base }).catch((err) => note('sw', err));
  });
}

// a toast surface that stays visible on the home base screen (unlike
// #hud, which is display:none whenever no walk is in progress) — cloud
// sync results (stale/denied) need to reach the player there too.
const cloudToast = createCloudToast(document.getElementById('cloud-toasts'));

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('game'));
const overlay = /** @type {HTMLElement} */ (document.getElementById('overlay')); createPauseCardA11y({ overlay }).start(); // the pause card takes focus and the HUD behind it goes inert (docs/a11y-audit.md #1)

let renderer = /** @type {THREE.WebGLRenderer} */ (/** @type {unknown} */ (null)); // null when WebGL cannot start (tested below, before init() runs)
try {
  // The bottom rung builds its canvas without anti-aliasing (render/baregate.js): it cannot be switched off later.
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !wantsNoAntialias({ search: location.search, storage, device: readDeviceProfile() }) });
} catch (err) {
  note('gl', err);
}

// The family's words (src/serieslock.js): a device that holds the key opens the sealed set
// before the first screen, so that screen is already in the family's words. The wait is
// capped, and a device with no key never waits at all.
const family = createFamilyLock({ storage });
const FAMILY_WAIT_MS = 1500;
// Set by init(): puts the words the save wants in use and redraws the home screen.
let wordsChanged = () => {};

if (!renderer) {
  overlay.classList.remove('hidden');
  overlay.innerHTML =
    '<div class="pause-card"><p>Sorry — your browser could not start WebGL, which Whisker Walk needs. Try updating your browser or enabling hardware acceleration.</p></div>';
} else {
  startAfterFamily({ hasKey: hasFamilyKey(storage), restore: family.restore, init, late: () => wordsChanged(), waitMs: FAMILY_WAIT_MS });
}

/**
 * The URL-switched test seams, loaded only when asked for: `?soak=1` (soakseam.js),
 * `?playtest=1` (playtestseam.js, the play-test harness: scripts/playtest/, docs/playtest.md),
 * and `?bench=1` (benchseam.js, the headroom probe).
 * @param {Parameters<typeof import('./soakseam.js').install>[0]} soak
 * @param {Parameters<typeof import('./playtestseam.js').install>[0]} playtest
 * @param {Parameters<typeof import('./benchseam.js').install>[0]} bench
 */
function installTestSeams(soak, playtest, bench) {
  if (/[?&]soak=1\b/.test(location.search)) import('./soakseam.js').then((m) => m.install(soak));
  if (/[?&]playtest=1\b/.test(location.search) && '__ptClock' in window) import('./playtestseam.js').then((m) => m.install(playtest));
  if (/[?&]bench=1\b/.test(location.search)) import('./benchseam.js').then((m) => m.install(bench));
}

function init() {
  // coarse-pointer devices (phones/tablets) get a lower pixel-ratio cap here,
  // for the home base only. Walks no longer key off the pointer: each walk's
  // pixel ratio, shadows and stray count come from its quality rung, which
  // game/adaptquality.js picks (and sets the pixel ratio for) at walk start.
  const coarse = matchMedia('(pointer: coarse)').matches;
  // ?perf forces the readout on for this page load only; it is never saved.
  const perfFlag = new URLSearchParams(location.search).has('perf');
  const envMap = setUpRenderer(renderer, coarse);

  const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 300);

  // Post-processing rig + per-frame draw (src/game/composer.js).
  const composerRig = createComposerRig(renderer, camera);
  // Split screen (docs/split-screen-s0.md): a lazy two-view draw while couch play has two cats out; loads with couch play or ?split=1, never with ?split=0.
  let split = /** @type {ReturnType<typeof import('./coop/splitview.js').createSplit> | null} */ (null);
  let loadSplit = /** @type {(() => void) | null} */ (() => { loadSplit = null; import('./coop/splitview.js').then((m) => { split = m.createSplit({ renderer, camera }); if (import.meta.env.DEV) window.__split = split; }).catch((err) => note('split', err)); }); if (splitMode(location.search, false)) loadSplit?.();
  const splitOn = () => splitMode(location.search, couchOn() && settings.get('splitScreen') !== false); const renderFrame = () => { if (!(split && splitOn() && split.draw(session))) composerRig.renderFrame(session); };

  const player = createPlayer(camera, canvas);
  // isTouch gates which control surface is active; a hybrid device that only
  // reveals itself via a real touch event upgrades mid-session (onFirstTouch
  // below), never downgrades.
  let isTouch = detectTouch();
  player.setTouchMode(isTouch);
  // body.touch-mode is the JS-driven counterpart to the `@media (pointer:
  // coarse)` CSS rule: the media query never matches on a hybrid device that
  // only reveals itself via a real touch event, so without this the desktop
  // .hud-controls bar would keep showing alongside the touch UI after an onFirstTouch upgrade.
  const progression = createProgression(storage);
  keepSplashCoat(progression, RAW_STORAGE ?? storage).catch((err) => note('idle', err)); // ww.splash: her cat's colours for the next launch's loading screen, unscoped like the splash reads them
  import('./othertab.js').then((m) => m.watchOtherTabs({ win: window, storage, saveKey: SAVE_KEY, progression })).catch(() => {}); import('./cat/catlife.js').then((m) => m.installCatLife()).catch((err) => note('idle', err)); // two tabs: src/othertab.js; the cats' idle, tail and head life (src/cat/catlife.js), their own chunk
  // Which words this save reads in (its own choice, else the family's where this device can show them).
  function applyWordSet() {
    const want = wordSetFor(progression.state, seriesAvailable());
    if (seriesMode() !== want) setSeriesMode(want);
  }
  applyWordSet();
  // A typed family code turns the words on for this save (the box says "Your family words are on!").
  async function tryFamilyCode(normalized) {
    const answer = await family.tryCode(normalized);
    if (answer === 'unlocked') {
      progression.setWordSet('on');
      applyWordSet();
    }
    return answer;
  }
  wordsChanged = () => { applyWordSet(); try { homebase.refresh(); } catch { /* the home screen is not built yet */ } };
  // Fire and forget: asks the browser not to clear the save under storage pressure.
  askToKeepSaves();
  const album = createAlbum(storage);
  const settings = createSettings(storage);
  // The layout profile writes html.<profile> and body.touch-mode (the one writer, src/profile.js).
  startProfile(window, document); // ?profile= still forces a layout for testing; startPhoneSheet(); // the phone layout's sheet, as early as the profile says phone
  // Adaptive Auto quality: every device starts a walk on the high rung and
  // steps down live if its frames stay slow; the step is remembered per
  // device in localStorage['whisker-walk-adapt'] (never the save).
  // ?rung=N holds Auto on rung N for this page load (testing; never saved). The Board console builds (src/board/) hold a rung per place (boardRungFor).
  const qualityAdapter = createQualityAdapter({
    renderer, composerRig, storage,
    forcedRung: parseForcedRung(location.search) ?? (__BOARD__ ? boardRungFor : null),
    // What the iPhone and iPad app says it is running on; null in a browser.
    device: readDeviceProfile(window),
  });
  // The app's news about the device while the game is open: running hot, Low
  // Power Mode, memory short. Never fired in a browser. A memory warning also
  // lets go of the menu pictures (thumbnails.js), which are remade on demand.
  let perfLog = /** @type {ReturnType<typeof import('./perflog.js').startPerfLog> | null} */ (null); // the device performance log (src/perflog.js, its own small chunk, started below; read from Game settings > For the game maker)
  window.addEventListener(DEVICE_EVENT, (e) => {
    perfLog?.onDevice(e.detail);
    qualityAdapter.deviceChanged(e.detail);
    if (e.detail?.memoryWarning === true) releaseThumbnails();
  });
  const perfHud = createLazyPerfHud({ renderer, settings, coarse, adapter: qualityAdapter, diagnostics, build: BUILD_STAMP });
  // Haptics (src/haptics.js): the app's bridge on an iPhone (an iPad in the
  // app says it has no Taptic Engine, so stays still), navigator.vibrate on a
  // touch device that has it (desktop Chrome has the function but no motor,
  // hence `coarse`), else nothing. The game's moments reach it through the
  // bus below, never from game code directly.
  const haptics = createHaptics({
    bridge: window.webkit?.messageHandlers?.haptic ?? null,
    deviceHaptics: readDeviceProfile(window)?.haptics === true,
    vibrate: coarse && typeof navigator.vibrate === 'function' ? (pattern) => navigator.vibrate(pattern) : null,
    now: () => performance.now(),
    enabled: settings.get('haptics'),
  });
  const log = createDiscoveryLog(progression);

  // Cloud save wiring (lazy capability handles + the home base's Sync ☁️
  // panel) lives in src/game/cloudsync.js — created here, alongside the other
  // system factories, so every later call site sees it already built.
  // getCloud is null until a walking name is saved (togetherAllowed);
  // onlineAllowed is the wider "a name or a linked cloud save", which the
  // nearby search waits for; openCloud, for Delete my online data only.
  const { getPsecret, getCloud, openCloud, onlineAllowed, togetherAllowed, sync } = createCloudSync({
    MP,
    supabaseUrl: import.meta.env.VITE_SUPABASE_URL,
    supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
    storage,
    progression,
    album,
    cloudToast,
    pid,
    met: deviceMetPlayers(),
    blocked: blockList,
    // cat login, milestone 2: a catch-up changes the save only on the home screen
    // (never in a walk), and tells the Cloud save sheet when it has something to say
    atHome: () => !session,
    onCatStatus: () => { try { homebase.refreshSync(); } catch { /* the home screen is not built yet */ } },
    onApplied: () => { try { wordsChanged(); } catch { /* the home screen is not built yet */ } },
  });

  const hud = createHud();
  const audio = createAudio();
  // Generative lofi music and the sampled pet voices (src/boot/sound.js).
  const { music, samples } = createSound({ audio, initialMusicVolume: settings.get('musicVolume'), initialMuted: settings.get('muted') });
  if (/[?&]theme=1/.test(location.search)) setupThemeStart({ audio });
  // Camera zoom, the touch buttons and the game controller (src/boot/controls.js).
  const { zoomBy, buttonUses, touchUI, gamepad } = createControls({
    settings, player, hud, storage, overlay, getSession: () => session, getDenShop: () => denShop, getHomebase: () => homebase,
    handleTouchAction: (name) => handleTouchAction(name), padBack: () => padBack(), padHintsOn: (i) => padHintsOn(i), tvOffer: () => tvOffer(),
  });
  // Pushes every live-tunable setting into the systems that read it — audio
  // volume/mute, camera invert-Y, touch-UI handedness — so a change applies
  // immediately with no reload or walk restart. Called once at boot (with
  // whatever was persisted) and again after every homebase settings change
  // and the M-key mute toggle below. (settings.reducedMotion isn't pushed
  // here — weather/animateCat read it directly at the point of use, since
  // those only apply per-walk/per-frame rather than to a live object.)
  let loadCouch; // couch play's chunk: loads once, when it is wanted (set below; null after)
  function applySettings() {
    audio.setVolume(settings.get('volume'));
    audio.setMuted(settings.get('muted'));
    music.setVolume(settings.get('musicVolume'));
    music.setMuted(settings.get('muted')); hud.setSound(!settings.get('muted')); // the HUD's speaker button follows the one setting, whoever changed it
    player.setInvertY(settings.get('invertY'));
    touchUI.setLeftHanded(settings.get('leftHanded'));
    touchUI.setZoomButtons(settings.get('zoomButtons'));
    // With ?perf the readout stays on even if the Settings box is unchecked, by design.
    perfHud.setEnabled(settings.get('perfReadout') || perfFlag);
    haptics.setEnabled(settings.get('haptics'));
    loadCouch?.(); if (loadCouch === null && splitOn()) loadSplit?.(); // switched on in Settings: no reload (split once couch play has loaded)
  }
  if (__BOARD__) import('./board/boot.js').then((m) => m.startBoard({ walk: () => (session && player.engaged ? /** @type {import('./board/touchplay.js').Walk} */ (/** @type {unknown} */ ({ player, session, camera: /** @type {{ camera: unknown }} */ (/** @type {unknown} */ (session)).camera, act: handleTouchAction })) : null), zoomBy, ping: () => audio.chime(), home: () => { if (session) endWalk(); }, photo: () => { if (session) snapPhoto(session); }, hold: (on) => frameLoop.hold(on), settings, applySettings, onVolumeHeard: () => { audio.getContext().resume?.()?.catch?.(() => {}); audio.chime(); } })).catch((err) => note('board', err)); // the Board console builds only (src/board/)
  applySettings();
  // TV mode: its own lazy chunk (src/tv/), loaded only when the switch is on. Nothing else in start-up may import src/tv/ (the build checks).
  // Bare home screen: no walk, no summary, no sheet or card, the visit celebration not up.
  const homeClear = () => !session && !summaryUp() && homebase.depth() === 0 && !homebase.visitOpen() && !/** @type {HTMLElement} */ (document.getElementById('homebase')).classList.contains('hidden');
  const { padHintsOn, tvOffer, tvLoader } = createTvWiring({ settings, hud, gamepad, homeClear, getHomebase: () => homebase });
  // Couch play (src/coop/): the Settings switch "Two-player couch mode" (per device), or ?coop=1 for this page load; ?coop=0 turns it off for this load.
  const couchOn = () => coopMode(location.search, settings.get('couchMode'));
  const readyMs = performance.now(); import('./boot/devicelogs.js').then((m) => m.startDeviceLogs({ renderer, settings, storage, qualityAdapter, couchOn, readyMs, getSession: () => session, setPerfLog: (p) => { perfLog = p; } })).catch((err) => note('logs', err)); // its own chunk: crash, perf and play reports stay off the start-up path
  loadCouch = () => {
    if (!couchOn()) return;
    loadCouch = null;
    import('./coop/index.js').then((m) => m.start({ nav: navigator, enabled: couchOn, getSession: sessionStore.get, player, camera, split: () => (split && splitOn() ? split.active() : null), getState: () => progression.state, catalog: CATALOG, progression, log, audio, act: (n) => handleTouchAction(n), couch: qualityAdapter.couch, voice: (p) => catVoice(p), toast: (m, p, o) => hud.toast(m, p, o), resume: () => player.setTouchEngaged(true), canResume: () => !!session && !session.walkingOn && !!overlay.querySelector('#btn-resume') })).catch((err) => note('coop', err)); if (splitOn()) loadSplit?.(); // two-player brings split screen unless Settings or ?split=0 say no
  };
  loadCouch();
  // ?tv=1 / ?tv=0 force it for this page load only, never saved (like ?perf).
  tvLoader.apply(tvWanted(location.search, settings.get('tvMode')), /[?&]tv=[01]\b/.test(location.search));
  // The pause card's sound switches, the walk's hints and the guided walks (src/boot/guidance.js).
  const { pauseSound, setPauseMusic, tips, guideWalk } = createGuidance({
    settings, player, progression, hud, audio, touchUI, camera, overlay, getSession: () => session, getIsTouch: () => isTouch, canFeedStray: (s, stray) => canFeedStray(s, stray),
  });
  // routed through handleTouchAction('interact') rather than calling
  // handleInteract directly so the prompt-pill tap shares the exact same
  // session/engaged guard as every other touch action.
  hud.onPromptTap(() => handleTouchAction('interact'));
  onFirstTouch(() => {
    if (isTouch) return;
    isTouch = true;
    player.setTouchMode(true);
    markTouch();
    if (session) touchUI.setVisible(true);
    // the pause overlay may already be showing stale desktop copy from
    // before this upgrade — refresh the resume label so it isn't stale.
    const resumeBtn = document.getElementById('btn-resume');
    if (resumeBtn) resumeBtn.textContent = resumeLabel(cardMode(session), true);
  });
  const catVoice = createCatVoice({ getSession: () => session, samples, audio });
  const clock = new THREE.Timer(); // not connect()ed: the frame clamp already covers a hidden tab, as it did with THREE.Clock

  const sessionStore = createSessionStore(); let session = /** @type {import('./types/session.js').WalkSession | null} */ (null); sessionStore.onChange((next) => { session = /** @type {typeof session} */ (next); }); // the store is the one writer; `session` mirrors it for the direct reads below
  installTestSeams({ renderer, getSession: sessionStore.get, diagnostics, getRung: () => qualityAdapter.status?.rung }, { audio, player, getSession: sessionStore.get }, { getSession: sessionStore.get, getPerfLog: () => perfLog });
  // Development server only (import.meta.env.DEV is false in every build, so
  // this line is not in one): a handle for checking a walk by script from the
  // browser's console. Nothing in the game reads it.
  if (import.meta.env.DEV) window.__ww = { get session() { return session; }, player, progression };

  // The border-post crossing card (src/game/crossing.js), made after the walk
  // lifecycle below; declared here so the interactions' post slot (and the
  // co-walk border event) can close over it.
  let crossing = /** @type {ReturnType<typeof import('./game/crossing.js').createCrossing> | null} */ (null);

  // The game's systems (src/boot/systems.js): co-walk events, photo mode, the colony's sync, interactions, the avatar,
  // the place loader, rooms, nearby joining and the den shop. What is made further down arrives as a thunk.
  const {
    petNameFor, completeBoop, completeTag, noteBat, applyRemoteEvent, snapPhoto, colonySync,
    doMeow, doPounceOrClimb, doCameraToggle, doHopIfAny, handleTouchAction, updateInteractions, awardStrayGreet, handleInteract, tickCarryRain, endClanPatrol, canFeedStray,
    updateAvatar, updateMoments, areas, rooms, pushProfileNow, getPendingRoom, clearPendingRoom, startRoomTogether, nearby, denShop,
  } = createSystems({
    MP, pid, storage, getCloud, getPsecret, log, hud, audio, samples, catVoice, progression, settings, cloudToast, renderer, camera, player, album,
    sessionStore, sync, onlineAllowed, togetherAllowed, getIsTouch: () => isTouch, getCrossing: () => crossing, getHomebase: () => homebase,
    applyGoalResult: (s, res) => applyGoalResult(s, res), noteGoal: (type) => noteGoal(type), renderFrame: () => renderFrame(),
    startWalkWhenReady: (opts) => startWalkWhenReady(opts), resumeWalk: () => resumeWalk(),
  });

  // The walk lifecycle, the crossing card and the find card (src/boot/lifecycle.js). main.js keeps the `session` binding —
  // the render loop, keydown handlers and discovery bus all read it. getHomebase is a thunk: the home base is made below
  // (it takes beginWalkFromHomebase as its Start handler), and nothing calls back into it before init() returns.
  const lifecycle = createLifecycle({
    MP, pid, coarse, envMap, overlay, blockList, renderer, camera, composerRig, player, progression, settings, hud, audio, music, log, touchUI, catVoice, haptics,
    album, getCloud, sessionStore, getIsTouch: () => isTouch, getHomebase: () => homebase, getPendingRoom, clearPendingRoom, pushProfileNow, startRoomTogether, awardStrayGreet, applyRemoteEvent,
    colonySync, qualityAdapter, denShop, endClanPatrol, rooms, tips, storage, buttonUses, areas, cloudToast, sync, handleTouchAction, resumeWalk, pauseSound,
  });
  const { beginWalkFromHomebase, beginDenWalk, startWalkWhenReady, endWalk, takeCrossing, walkOn, findCard } = lifecycle;
  crossing = lifecycle.crossing;

  // Player pets 🐾🐾 roster, friend codes and the hide list: the home base's
  // adapter over the gated cloud handle (src/game/homebasecloud.js).
  const homebaseCloud = createHomebaseCloud({ MP, pid, getCloud, getPsecret, onlineAllowed: togetherAllowed, pushProfileNow, blockList });
  // "Delete my online data" on the Cloud save sheet (src/game/onlinedelete.js).
  const onlineDelete = createOnlineDelete({ MP, pid, getCloud: openCloud, getPsecret, sync, progression });
  const homebase = createHomeBase({ players: PLAYER_BOOT.ok && RAW_STORAGE ? { raw: RAW_STORAGE, saveKey: SAVE_KEY } : null, progression, album, onStartWalk: (/** @type {{ duskMode?: boolean, watch?: string } | undefined} */ opts) => startFromHome(opts, beginWalkFromHomebase, startWalkWhenReady), rooms, sync, onlineDelete, cloud: homebaseCloud, settings, onSettingsChange: applySettings, onTvChange: (on) => tvLoader.apply(on), onVisitDen: beginDenWalk, onOpenDen: (o) => denShop.openHome(o), colonySync, myId: pid, toast: cloudToast, onCelebrate: () => { audio.unlockFanfare(); themeCue('hook'); }, onBirthdaySong: () => audio.playTune(birthdayTune(), settings.get('musicVolume')), onAudioWake: () => { const c = audio.getContext(); if (c.state === 'suspended') c.resume?.()?.catch?.(() => {}); themeCue('menu'); }, onCardsClosed: () => showColonyNews([]), onMapSound: (k) => { if (k === 'dice') { audio.tick(); for (const [ms, v] of [[110, 0.8], [230, 0.6]]) setTimeout(() => audio.tick(v), ms); setTimeout(() => audio.landThump(), 560); } else if (k === 'chime') audio.chime(); }, haptics: haptics.available, nearby, getIsTouch: () => isTouch, family: { tryCode: tryFamilyCode }, onWordsChange: () => wordsChanged() });
  // Visit milestones: count this open before show(), so the header badge has
  // the number. A milestone's celebration comes before every other card; the
  // farewell and the news follow once it closes. A plain visit shows the
  // welcome line, the farewell goes up straight away and the news on the pull.
  // Mid-walk resume (src/game/walkresume.js): the note of a walk the game was
  // closed in the middle of. Read once, here. A walk left too long is settled
  // now, before the home screen draws its numbers; one still fresh is picked
  // up at the end of init (see "Mid-walk resume" above the render loop).
  const leftWalk = readResume(storage, { now: Date.now(), areaIds: resumableHouseIds(marketResumable(resumableAreaIds(progression.state.walks))).filter((id) => !isDarkPlace(id)) });
  if (leftWalk?.kind === 'stale') {
    clearResume(storage);
    settleAbandoned(progression, leftWalk.data);
  }
  // A launch that picks a walk up again is not a new visit: nothing is
  // counted, so a milestone celebration (and Rosa's farewell, below) is not
  // used up behind a walk and waits for a launch that opens at home.
  const resuming = leftWalk?.kind === 'resume';
  const visit = resuming ? { visits: progression.state.visits, milestone: null } : progression.recordVisit();
  homebase.show();
  // A linked device asks the cloud once, now that the home screen is up, whether
  // another device saved (src/game/catsync.js). Nothing for a device that never
  // linked, and never over a walk picked up again.
  if (!resuming) sync.catchUp().catch(() => {});
  bootPrefetch(areas, progression.state, CATALOG); // her own place and the den (src/bootprefetch.js)
  teleLoad(effectiveArea(progression.state, CATALOG)); // ?gates=1 only: the teleport gates' pieces (src/telehook.js)
  const { showColonyNews, pullThenNews } = startColonyNews({ progression, homebase, colonySync, pid, resuming, visit, getSession: () => session });

  // What the walk does on a discovery, a goal and the pointer lock coming or
  // going: game/walkevents.js (they read the session through the store).
  const { applyGoalResult, noteGoal } = createWalkEvents({
    sessionStore, hud, haptics, audio, progression, log, tips, overlay,
    getIsTouch: () => isTouch, pauseSound, handleTouchAction: (name) => handleTouchAction(name),
    getCrossing: () => crossing, getFindCard: () => findCard,
  });

  if (tourOn()) import('./tour/index.js').then((m) => m.install({ getSession: sessionStore.get, startWalkWhenReady, endWalk, getPendingRoom, reduced: () => !!settings.get('reducedMotion'), toast: (t) => hud.toast(t), engaged: () => player.engaged, pause: () => handleTouchAction('pause'), wakeSound: () => audio.getContext() })).catch((err) => note('ui', err)); // Juniper's tour balloon (?tour=1)
  attachResize({ camera, renderer, composerRig });
  attachBusHaptics({ haptics, progression, log, getSession: () => session });
  function resumeWalk() {
    if (session?.walkingOn) return; // the "Off to ..." moment: the place is on its way
    if (isTouch) player.setTouchEngaged(true);
    else Promise.resolve(canvas.requestPointerLock()).catch(() => {}); // refused without a click: the pause card stays
  }
  attachOverlayClicks({ canvas, overlay, getSession: () => session, getIsTouch: () => isTouch, crossing, findCard, guideWalk, progression, settings, player, homebase, sync, resumeWalk, endWalk, takeCrossing, applySettings, setPauseMusic, pauseSound, pullThenNews, beginDenWalk });
  const { summaryUp, padBack } = createBackWiring({ overlay, getSession: () => session, getIsTouch: () => isTouch, denShop, player, findCard, crossing, homebase, doCameraToggle, handleTouchAction, resumeWalk });
  // The keyboard during a walk: game/walkkeys.js (it reads the session through the store).
  createWalkKeys({
    sessionStore, player, hud, settings, progression, homebase, overlay,
    applySettings: () => applySettings(), handleInteract: (s) => handleInteract(s), doMeow: () => doMeow(),
    doPounceOrClimb: () => doPounceOrClimb(), doCameraToggle: () => doCameraToggle(), doHopIfAny: () => doHopIfAny(), zoomBy: (dir) => zoomBy(dir),
  });
  const noteWalk = attachPageLife({ storage, player, log, haptics, zoomBy, snapPhoto, getSession: () => session, getIsTouch: () => isTouch });
  // Mid-walk resume: pick up the walk the game was closed in. Last in init,
  // when everything a walk touches exists; the boot splash is still up, and
  // startWalk hides the home screen behind it (a visit celebration closes as
  // it does for any walk). walkresume.js's pickUpWalk counts the try before
  // the build, waits for the place like any start (home is up meanwhile; a
  // place that does not come leaves the note for a later launch), and settles
  // a build that throws, starting the page again if a session got half-built.
  if (resuming) {
    pickUpWalk({
      storage, data: leftWalk.data, progression,
      startWalkWhenReady, getSession: sessionStore.get,
      reload: () => window.location.reload(), note,
    });
  }
  const frameLoop = createFrameLoop({ renderer, canvas, overlay, storage, player, perfHud, endWalk, noteWalk, getSession: () => session, dropSession: () => { session = null; }, getIsTouch: () => isTouch });

  // The walk's frame (src/boot/walkframe.js).
  const walkFrame = createWalkFrame({
    sessionStore, audio, camera, clock, findCard, gamepad, hud, log, noteWalk, perfHud, player, progression, qualityAdapter,
    renderFrame, tickCarryRain, tips, touchUI, updateAvatar, updateInteractions, updateMoments,
    getIsTouch: () => isTouch, getPerfLog: () => perfLog,
  });
  frameLoop.start(walkFrame);
}
