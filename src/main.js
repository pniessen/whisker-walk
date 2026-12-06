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
import { RAW_STORAGE, PLAYER_BOOT } from './playerboot.js';
import { colonyNews, tradeEffect } from './colony.js';
import { renderNewsHtml } from './ui/colonypanel.js';
import { buildEnvMap } from './render/materials.js';
import { createDiscoveryLog } from './discoveries.js';
import { createHud } from './ui/hud.js';
import { createPerfHud } from './ui/perfhud.js';
import { BUILD_STAMP } from './buildstamp.js';
import { createHomeBase } from './ui/homebase.js';
import { whenSplashGone, startVisitGreeting } from './visitboot.js';
import { detectTouch, createTouchUI, onFirstTouch } from './ui/touchui.js';
import { attachBackStack, walkBackAction, padBackAction } from './ui/backstack.js';
import { createGamepad } from './gamepad.js';
import { yOpensDen } from './gamepadinput.js';
import { answerChallenge } from './ui/fightanswer.js';
import { createNav } from './gamepadnav.js';
import { createZoomControl, createWheelStepper, zoomActionDir, clampZoomStep, maxZoomStep } from './camzoom.js';
import { createAudio } from './audio.js';
import { createMusic } from './music.js';
import { birthdayTune } from './birthdaysong.js';
import { createSamples } from './samples.js';
import { callVoice } from './catvoice.js';
import { createAlbum } from './album.js';
import { askToKeepSaves } from './savekeep.js';
import { createSettings } from './settings.js';
import { startProfile, markTouch } from './profile.js';
import { createTvLoader, tvWanted, tvHooks, watchForTv } from './tvseam.js';
import { coop, coopMode } from './coopseam.js'; import { splitMode } from './splitflag.js';
import { createConfirmCard } from './ui/confirmcard.js';
import { createBlockList } from './blocklist.js';
import { safeStorage } from './safestorage.js';
import { readCatKey } from './catkey.js';
import { deviceMetPlayers } from './metplayers.js';
import { createCloudToast, createCloudSync } from './game/cloudsync.js';
import { createColonySync } from './game/colonysync.js';
import { createOnlineDelete } from './game/onlinedelete.js';
import { createNetEvents } from './game/netevents.js';
import { createPhotoMode } from './game/photo.js';
import { createInteractions } from './game/interactions.js';
import { createAvatarUpdater } from './game/avatar.js';
import { createRooms } from './game/rooms.js';
import { createNearby, pickBridge, NEARBY_EVENT } from './game/nearby.js';
import { createHomebaseCloud } from './game/homebasecloud.js';
import { createComposerRig } from './game/composer.js';
import { createQualityAdapter } from './game/adaptquality.js';
import { parseForcedRung, boardRungFor } from './render/quality.js';
import { wantsNoAntialias } from './render/baregate.js';
import { readDeviceProfile, DEVICE_EVENT } from './render/deviceprofile.js';
import { releaseThumbnails } from './thumbnails.js';
import { createHaptics } from './haptics.js';
import { createTips } from './game/tips.js';
import { createGuideWalk } from './game/guidewalk.js';
import { createGuideBubble } from './ui/guidebubble.js';
import { createButtonUses } from './ui/buttonwords.js';
import { createAreaLoader } from './game/areaload.js';
import { effectiveArea } from './edition.js';
import { seriesMode, setSeriesMode, seriesAvailable } from './wordset.js';
import { createFamilyLock, wordSetFor, startAfterFamily } from './serieslock.js';
import { hasFamilyKey } from './serieskey.js';
import { createWalkLifecycle, pauseCardFor, resumeLabel, cardMode, SKIP_LESSON_ID, PAUSE_SOUND_ID, PAUSE_MUSIC_ID, PAUSE_VIEW_CLASS, pauseSoundOf } from './game/walk.js'; import { createPauseCardA11y } from './ui/pausecard.js'; import { createSessionStore } from './game/session.js'; import { createWalkEvents } from './game/walkevents.js'; import { createWalkKeys } from './game/walkkeys.js';
import { applyDenSpot } from './game/denlive.js';
import { createLazyDenShop } from './ui/denshoplazy.js';
import { line as tutorialLine } from './tutorialwords.js';
import { setTextureAnisotropy } from './render/textures.js';
import { createCrossing, swallowsCanvasClick } from './game/crossing.js';
import { createFindCard, shadowMinPartNow } from './game/findcard.js';
import { readResume, writeResume, clearResume, snapshotWalk, settleAbandoned, pickUpWalk } from './game/walkresume.js';
import { diagnostics, note, listenForErrors } from './diagnostics.js';
import { createWalkFrame } from './boot/walkframe.js';
import { createFrameLoop } from './boot/frameloop.js';
import { RELOAD_BUTTON_ID } from './game/recovery.js';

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

function init() {
  // coarse-pointer devices (phones/tablets) get a lower pixel-ratio cap here,
  // for the home base only. Walks no longer key off the pointer: each walk's
  // pixel ratio, shadows and stray count come from its quality rung, which
  // game/adaptquality.js picks (and sets the pixel ratio for) at walk start.
  const coarse = matchMedia('(pointer: coarse)').matches;
  // ?perf forces the readout on for this page load only; it is never saved.
  const perfFlag = new URLSearchParams(location.search).has('perf');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, coarse ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  // three 0.185 deprecates the soft variant and swaps in PCFShadowMap with a console warning; same filter.
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  // Grazing-angle sharpness for the tiled surface maps. Set once from the
  // renderer's real cap, because textures.js has no renderer and the tiles are
  // shared app-wide — a world file setting map.anisotropy would mutate every
  // other area's tiles too. Capped at 4: the cost is per-sample and the only
  // surfaces that need it are large ground planes (the Docks' 120m cobbles at
  // 100x100 tiles, seen from a 2.2m camera, are almost all grazing angle),
  // where 4 removes the crawl and 8 or 16 buys nothing visible for the extra
  // bandwidth on a phone.
  setTextureAnisotropy(Math.min(4, renderer.capabilities.getMaxAnisotropy()));
  // Baked once from a procedural RoomEnvironment (no network/HDRI fetch) and
  // reused across every walk — never disposed per-walk.
  const envMap = buildEnvMap(renderer);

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
  import('./othertab.js').then((m) => m.watchOtherTabs({ win: window, storage, saveKey: SAVE_KEY, progression })).catch(() => {}); // two tabs: src/othertab.js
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
  startProfile(window, document, () => settings.get('profileOverride'));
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
  let perfUp = /** @type {Promise<ReturnType<typeof import('./perfupload.js').startPerfUpload>> | null} */ (null); // the performance upload (src/perfupload.js), made on the first row sent
  let perfLog = /** @type {ReturnType<typeof import('./perflog.js').startPerfLog> | null} */ (null); // the device performance log (src/perflog.js, its own small chunk, started below)
  window.addEventListener(DEVICE_EVENT, (e) => {
    perfLog?.onDevice(e.detail);
    qualityAdapter.deviceChanged(e.detail);
    if (e.detail?.memoryWarning === true) releaseThumbnails();
  });
  const perfHud = createPerfHud({ renderer, settings, coarse, adapter: qualityAdapter, diagnostics, build: BUILD_STAMP });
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
  // Generative lofi music (Task 7.3): its own gain node, connected to the
  // shared master bus via audio.getMaster() — that bus covers volume
  // scaling for free (audio.setVolume() writes master.gain.value), but NOT
  // mute (audio.setMuted() only gates its own tone()/vocal() calls, it never
  // touches master.gain) — so applySettings() below also pushes
  // music.setMuted() to silence the generative music. See music.js's
  // file-header comment for the full story.
  const music = createMusic(() => audio.getContext(), () => audio.getMaster());
  audio.setVoiceHook?.(() => music.duck());
  // Sampled pet voices: created AFTER audio so its decode hook can reach
  // audio.getContext(). Loads public/sounds/manifest.json and lazily
  // decodes every listed file; decodeAudioData works without a user gesture
  // in modern browsers (only starting playback needs one), so kicking this
  // off immediately at boot — while the AudioContext may still be
  // suspended — is safe. Until a family recording decodes successfully,
  // samples.has() stays false and catVoice/applyRemoteEvent fall through to
  // the synth voice, so an empty manifest is behavior-identical to no
  // samples module at all.
  const samples = createSamples(import.meta.env.BASE_URL, {
    decode: (arrayBuf) => audio.getContext().decodeAudioData(arrayBuf),
    playBuffer: (buf, opts) => audio.playBuffer(buf, opts),
  });
  // Camera zoom (src/camzoom.js): keys, wheel, the touch +/− pair and pinch
  // all land in zoomControl.step(dir). Only during an engaged walk, so the
  // wheel and +/− keys do nothing on the home base or the pause card.
  const zoomControl = createZoomControl({
    settings,
    player,
    area: () => session?.areaId,
    onCapped: () => hud.toast(session?.areaId === 'crystal' ? 'The cave can’t zoom out any more 💎' : session?.areaId === 'treehouse' ? 'The leaves are in the way of zooming out any more 🌳' : 'The den can’t zoom out any more 🏠'),
  });
  const zoomBy = (dir) => {
    if (session && player.engaged) zoomControl.step(dir);
  };
  // Each touch button keeps its small word until it has been used twice
  // (ui/buttonwords.js): counted here, when a button does its thing in a walk.
  const buttonUses = createButtonUses(storage);
  const touchUI = createTouchUI(document.getElementById('hud'), {
    onMove: (v) => player.setTouchMove(v),
    onOrbit: (dx, dy) => player.addOrbit(dx, dy),
    onKick: (v) => player.setKick(v), // the touch kick button held (the Reef; the button is the pounce slot)
    onAction: (name) => {
      // The challenge pill (Fight! / Back off) is E and Q on a keyboard: Square and Circle on a pad.
      if (answerChallenge(session?.clanFight, name)) return;
      const zoomDir = zoomActionDir(name);
      if (zoomDir) zoomBy(zoomDir);
      else {
        handleTouchAction(name);
        if (session && player.engaged && buttonUses.use(name)) touchUI.setLabels(buttonUses.words());
      }
    },
    onZoom: zoomBy,
  }, { leftHanded: settings.get('leftHanded') });
  // Game controller (walk only, gamepad.js): feeds the same paths as touch —
  // setTouchMove / addOrbit / handleTouchAction / zoomBy. Polled from walkFrame.
  const gamepad = createGamepad({
    getEngaged: () => !!session && player.engaged,
    getCameraMode: () => !!session?.cameraMode,
    isFighting: () => session?.clanFight?.uiShowing === 'fight',
    isWalkingOn: () => !!session?.walkingOn,
    // Menus: the pad moves focus through whatever layer is on top; B is Back
    // (padBack, below), never a fake Escape. A walk keeps the pad otherwise.
    menuNavFactory: () => createNav({ doc: document }),
    padBack: () => padBack(),
    canResume: () => !!session && !session.walkingOn && !!overlay.querySelector('#btn-resume'),
    onMove: (v) => player.setTouchMove(v),
    onOrbit: (dx, dy) => player.addOrbit(dx, dy),
    onKick: (v) => player.setKick(v), // A held: the Reef's kick (nothing floats elsewhere)
    onAction: (name) => {
      // Square and Circle answer the challenge pill, same as the touch buttons (they used to fall through to a plain interact / meow).
      if (answerChallenge(session?.clanFight, name)) return;
      // Y / Triangle opens the den panel on a den walk (photo mode stays on its touch and key buttons there).
      if (yOpensDen(name, denShop.isActive, session?.cameraMode)) { denShop.open(); return; }
      const zoomDir = zoomActionDir(name);
      if (zoomDir) zoomBy(zoomDir);
      else handleTouchAction(name);
    },
    // No mouse to click for pointer lock, so a pad resumes the way touch does.
    onResume: () => player.setTouchEngaged(true),
    toast: (m) => hud.toast(m),
    onPadUse: (i) => { if (tvHooks.padUse) tvHooks.padUse(i); else padHintsOn(i); tvOffer(); },
    onPadConnect: (i) => tvHooks.padConnect?.(i),
    onPadDisconnect: (i) => tvHooks.padDisconnect?.(i),
    onMenuButton: (i) => denShop.padButton(i) || (tvHooks.button?.(i) ?? false),
    onLook: (rad) => homebase.spinHero(rad),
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
    music.setMuted(settings.get('muted'));
    player.setInvertY(settings.get('invertY'));
    touchUI.setLeftHanded(settings.get('leftHanded'));
    touchUI.setZoomButtons(settings.get('zoomButtons'));
    // With ?perf the readout stays on even if the Settings box is unchecked, by design.
    perfHud.setEnabled(settings.get('perfReadout') || perfFlag);
    haptics.setEnabled(settings.get('haptics'));
    loadCouch?.(); if (loadCouch === null && splitOn()) loadSplit?.(); // switched on in Settings: no reload (split once couch play has loaded)
  }
  if (__BOARD__) import('./board/boot.js').then((m) => m.startBoard({ settings, applySettings, onVolumeHeard: () => { audio.getContext().resume?.()?.catch?.(() => {}); audio.chime(); } })).catch((err) => note('board', err)); // the Board console builds only (src/board/)
  applySettings();
  // TV mode: its own lazy chunk (src/tv/), loaded only when the switch is on. Nothing else in start-up may import src/tv/ (the build checks).
  // Bare home screen: no walk, no summary, no sheet or card, the visit celebration not up.
  const homeClear = () => !session && !summaryUp() && homebase.depth() === 0 && !homebase.visitOpen() && !/** @type {HTMLElement} */ (document.getElementById('homebase')).classList.contains('hidden');
  const tvContext = () => ({ doc: document, win: window, settings, toast: (m) => hud.toast(m), padInfo: () => gamepad.padInfo(), homeClear, createConfirmCard, enable: () => { tvLoader.apply(true); homebase.refresh(); } });
  // A pad used full-screen on a big display, at home: offer TV mode, once per page load.
  // A pad without TV mode: its first use loads the small hint translator (keys -> buttons), then says so again.
  let padHintsLoading = false;
  const padHintsOn = (i) => {
    if (padHintsLoading) return;
    padHintsLoading = true;
    import('./tv/index.js').then((m) => { m.startLite(tvContext()); tvHooks.padUse?.(i); }).catch((err) => { padHintsLoading = false; note('tv', err); });
  };
  const tvOffer = watchForTv({ win: window, settings, homeClear, onOffer: () => import('./tv/index.js').then((m) => m.offer(tvContext())).catch((err) => note('tv', err)) });
  const tvLoader = createTvLoader({
    load: () => import('./tv/index.js'),
    ctx: tvContext,
    settings,
    onFail: (err) => {
      note('tv', err);
      hud.toast(tutorialLine('pad.settings.tv-failed'));
      homebase.refresh();
    },
  });
  // Couch play (src/coop/): the Settings switch "Two-player couch mode" (per device), or ?coop=1 for this page load; ?coop=0 turns it off for this load.
  const couchOn = () => coopMode(location.search, settings.get('couchMode'));
  // The crash log (src/crashlog.js, its own small chunk): a sanitised copy of the last failures on this device, and,
  // only if "Send crash reports" is switched on in Settings, one upload per new failure. Never blocks start-up.
  import('./crashlog.js').then((m) => m.startCrashLog({
    diag: diagnostics,
    storage,
    settings,
    context: () => ({
      place: session?.areaId ?? 'home',
      build: BUILD_STAMP,
      tier: `${['phone', 'tablet', 'laptop', 'tv'].find((c) => document.documentElement.classList.contains(c)) ?? 'desktop'}/${session?.tier?.name ?? 'none'}`,
      couch: couchOn(),
      room: !!session?.net,
    }),
    send: m.liveSender({ url: import.meta.env.VITE_SUPABASE_URL, key: import.meta.env.VITE_SUPABASE_ANON_KEY }),
  })).catch(() => {});
  // The device performance log (src/perflog.js): one small row about every 30 s of walking, kept on this device only.
  // Sent only if the crash-report switch is on (src/perfupload.js); read from For grown-ups in Settings. Not started under tests.
  if (import.meta.env.MODE !== 'test') {
    import('./perflog.js').then((m) => {
      perfLog = m.startPerfLog({
        storage,
        renderer,
        build: BUILD_STAMP,
        isApp: !!readDeviceProfile(window),
        // Only with "Send crash reports and performance numbers" on: the upload chunk (src/perfupload.js) takes each row.
        onSample: (row) => {
          if (settings.get('crashUpload') !== true) return;
          perfUp ??= import('./perfupload.js').then((u) => u.startPerfUpload({
            settings, storage, isApp: !!readDeviceProfile(window),
            send: u.livePerfSender({ url: import.meta.env.VITE_SUPABASE_URL, key: import.meta.env.VITE_SUPABASE_ANON_KEY }),
          }));
          perfUp.then((u) => u.offer(row)).catch(() => {});
        },
        device: () => readDeviceProfile(window),
        paint: () => { const p = performance.getEntriesByName?.('first-contentful-paint')?.[0]; return p ? p.startTime / 1000 : null; },
        rung: () => ({ rung: qualityAdapter.status?.rung, tier: String(session?.tier?.label ?? session?.tier?.name ?? '').toLowerCase().replace(/[^a-z0-9 -]/g, '').slice(0, 16) }),
      });
      perfLog.seed();
    }).catch(() => {});
  }
  loadCouch = () => {
    if (!couchOn()) return;
    loadCouch = null;
    import('./coop/index.js').then((m) => m.start({ nav: navigator, enabled: couchOn, getSession: sessionStore.get, player, camera, split: () => (split && splitOn() ? split.active() : null), getState: () => progression.state, catalog: CATALOG, progression, log, audio, act: (n) => handleTouchAction(n), couch: qualityAdapter.couch, voice: (p) => catVoice(p), toast: (m, p, o) => hud.toast(m, p, o), resume: () => player.setTouchEngaged(true), canResume: () => !!session && !session.walkingOn && !!overlay.querySelector('#btn-resume') })).catch((err) => note('coop', err)); if (splitOn()) loadSplit?.(); // two-player brings split screen unless Settings or ?split=0 say no
  };
  loadCouch();
  // ?tv=1 / ?tv=0 force it for this page load only, never saved (like ?perf).
  tvLoader.apply(tvWanted(location.search, settings.get('tvMode')), /[?&]tv=[01]\b/.test(location.search));
  // The pause card's Sound and Music switches (walk.js pauseCardFor) change
  // the same settings as the Sound & controls sheet: Sound is "Mute all
  // sound" turned round, Music is the music volume at 0 or not. Music back on
  // returns the volume it had before it was turned off.
  const MUSIC_BACK_ON = 0.5;
  let musicBefore = settings.get('musicVolume') > 0 ? settings.get('musicVolume') : MUSIC_BACK_ON;
  const pauseSound = () => pauseSoundOf(settings);
  function setPauseMusic(on) {
    const now = settings.get('musicVolume');
    if (!on && now > 0) musicBefore = now;
    settings.set('musicVolume', on ? (musicBefore > 0 ? musicBefore : MUSIC_BACK_ON) : 0);
  }
  // The hints on a walk (src/game/tips.js): one line the first time something
  // comes up. Begun on the walk's first engage, ended with the walk.
  // The guided first walk and the first camp walk (src/game/guidewalk.js) use
  // the same bubble, with a ring round the real control (ui/guidebubble.js);
  // the hints begin, update and end them (their `coach`).
  const bubble = createGuideBubble({ hud, getIsTouch: () => isTouch, getReduced: () => settings.get('reducedMotion') === true });
  const guideWalk = createGuideWalk({
    player, progression, settings, hud, audio, bubble, touchUI,
    getIsTouch: () => isTouch,
    // canFeedStray is interactions.js's, made further down; only called on a walk.
    canFeedStray: (s, stray) => canFeedStray(s, stray),
    // A lesson that ends or is skipped changes the pause card under it.
    onLessonChange: (s) => { if (s === session && overlay.querySelector('#btn-resume')) overlay.innerHTML = pauseCardFor(s, isTouch, pauseSound()); },
  });
  const tips = createTips({ player, progression, settings, hud, getIsTouch: () => isTouch, bubble, coach: guideWalk });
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
  // Hagrid is a chicken; chickens cluck. pitch defaults to 1 (normal voice);
  // co-walk duets pass 1.26 (+4 semitones) to layer a harmonized second voice.
  // Breed-aware: every breed gets its own formant voice via voiceFor().
  const catVoice = (pitch = 1) => {
    if (!session) return;
    const breed = session.cat.userData.breed;
    // A recorded family voice, once decoded, takes priority over every
    // synth branch below (hagrid's cluck included) — if the family records
    // Hagrid, he gets his real cluck too. See src/samples.js's has()
    // contract: true only once that breed's file has actually decoded.
    if (samples.has(breed)) {
      samples.play(breed, { rate: 0.95 + Math.random() * 0.1 });
      return;
    }
    callVoice(audio, breed, { pitch });
  };
  const clock = new THREE.Clock();

  const sessionStore = createSessionStore(); let session = /** @type {import('./types/session.js').WalkSession | null} */ (null); sessionStore.onChange((next) => { session = /** @type {typeof session} */ (next); }); // the store is the one writer; `session` mirrors it for the direct reads below
  if (/[?&]soak=1\b/.test(location.search)) import('./soakseam.js').then((m) => m.install({ renderer, getSession: sessionStore.get, diagnostics, getRung: () => qualityAdapter.status?.rung }));
  // Development server only (import.meta.env.DEV is false in every build, so
  // this line is not in one): a handle for checking a walk by script from the
  // browser's console. Nothing in the game reads it.
  if (import.meta.env.DEV) window.__ww = { get session() { return session; }, player, progression };

  // The border-post crossing card (src/game/crossing.js), made after the walk
  // lifecycle below; declared here so the interactions' post slot (and the
  // co-walk border event) can close over it.
  let crossing = /** @type {ReturnType<typeof createCrossing> | null} */ (null);

  // Co-walk network event handling (src/game/netevents.js). Created here,
  // above every caller: applyGoalResult is passed as a closure (read when it is
  // called, after game/walkevents.js has made it), and catVoice/log/hud/audio/
  // samples are already bound, so nothing in the factory's dependency list is in
  // its temporal dead zone.
  const {
    petNameFor, completeBoop, completeTag, noteBat, applyRemoteEvent,
  } = createNetEvents({
    MP, getCloud, getPsecret, log, hud, audio, samples, catVoice,
    applyGoalResult: (s, res) => applyGoalResult(s, res),
    // v21 Stream 2: who may show a live 'colony-feed' (display only).
    getPartner: () => progression.state.colony?.partner ?? null,
    onBorderCross: (s, ev) => crossing?.onRemote(s, ev),
    // World map step 3: a room walks on together (src/game/crossing.js).
    onWalkOn: (s, ev) => crossing?.onRemoteWalkOn(s, ev),
    onWalkOnAsk: (s, ev) => crossing?.onWalkOnAsk(s, ev),
    onWalkOnHave: (s, ev) => crossing?.onWalkOnHave(s, ev),
  });

  // Photo mode (src/game/photo.js). renderFrame/noteGoal are passed as closures,
  // read when she takes the photo.
  const { snapPhoto } = createPhotoMode({
    renderer, camera, player, album, hud, log, audio,
    renderFrame: () => renderFrame(),
    noteGoal: (type) => noteGoal(type),
  });

  // The shared colony's sync (src/game/colonysync.js). Created here, ABOVE
  // createInteractions and createRooms, because both take it — while it in
  // turn needs pushProfileNow from createRooms. So it gets pushProfileNow and
  // onChange as thunks: neither is called before init() returns (the first
  // pull is the boot pull after homebase.show() below), so the later `const`
  // bindings are initialised by then. It never creates a cloud when !MP and
  // never rejects, so solo play is unaffected.
  // A solo player has a clan name too: minted from their own id (spec 6.6).
  progression.ensureClanName(pid);
  const colonySync = createColonySync({
    MP, pid, getCloud, getPsecret, progression,
    pushProfileNow: () => pushProfileNow(),
    onChange: () => homebase.refresh(),
    // Each applied swap is announced here, once (colonysync reports it once,
    // whichever pull applied it). A toast, not a news line: the news card is
    // for what happened while you were away, and a swap is something you did.
    onTradesApplied: (trades) => {
      for (const t of trades) {
        const item = tradeEffect(t, pid)?.add;
        const name = typeof item === 'string' && Object.hasOwn(CATALOG.accessories, item) ? CATALOG.accessories[item].name : null;
        if (name) cloudToast(`Swapped! You got ${name} 🎁`);
      }
    },
  });

  // Interactions/prompts + the shared action helpers (src/game/interactions.js).
  const {
    doMeow, doPounceOrClimb, doCameraToggle, handleTouchAction,
    updateInteractions, awardStrayGreet, handleInteract, tickCarryRain, endClanPatrol, canFeedStray,
  } = createInteractions({
    MP, pid, getCloud, getPsecret,
    getSession: sessionStore.get,
    getIsTouch: () => isTouch,
    player, progression, log, hud, audio, catVoice, snapPhoto,
    petNameFor, completeBoop, colonySync,
    askCrossing: (s, d) => crossing?.ask(s, d),
    // World map step 3: a gate's cards, and the place beyond fetched as she
    // nears a gate she can go through or open.
    askGate: (s, d) => crossing?.askGate(s, d),
    askGateBuy: (s, d) => crossing?.askGateBuy(s, d),
    prefetchArea: (id) => areas.prefetch(id),
  });

  // Per-frame avatar/moment updates (src/game/avatar.js).
  const { updateAvatar, updateMoments } = createAvatarUpdater({
    player, progression, settings, log, hud, audio,
    petNameFor, completeTag, noteBat,
  });

  // F6: the place loader (game/areaload.js). Made before the rooms, which
  // start fetching a gathered start's place (prefetchArea), and the walk
  // lifecycle below, which waits for it.
  const areas = createAreaLoader();
  // Co-walk room lobby + profile push (src/game/rooms.js). It owns
  // pendingRoom; the walk lifecycle reads it back through getPendingRoom /
  // clearPendingRoom below. Its startWalk is the walk's startWalkWhenReady
  // (a room start waits for its place like any start), passed as a thunk
  // because it is declared further down — nothing can reach it before init()
  // returns.
  const {
    rooms, pushProfileNow, getPendingRoom, clearPendingRoom, startRoomTogether,
  } = createRooms({
    MP, pid,
    supabaseUrl: import.meta.env.VITE_SUPABASE_URL,
    supabaseAnonKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
    progression, getCloud, getPsecret, colonySync, onlineAllowed: togetherAllowed,
    getIsTouch: () => isTouch,
    getSession: sessionStore.get,
    startWalk: (opts) => startWalkWhenReady(opts),
    prefetchArea: (id) => areas.prefetch(id),
    toast: cloudToast,
  });
  // Nearby one-tap joining (src/game/nearby.js): in the app, the shell finds
  // rooms hosted on the same local network and the home base offers a Join
  // with no code to type. Made after the rooms, whose changes it follows, and
  // before the home base, which tells it what is showing. In a browser there
  // is no bridge: the event never fires and nothing is drawn.
  const nearby = createNearby({
    bridge: pickBridge(window), storage, rooms,
    getName: () => progression.state.petName,
    onlineAllowed,
  });
  window.addEventListener(NEARBY_EVENT, (e) => nearby.receive(e.detail));
  // Put away (another app, the screen locked): nothing is looked for and
  // nothing is findable until the game is back in front.
  const nearbySeen = () => nearby.setVisible(!document.hidden);
  nearbySeen();
  document.addEventListener('visibilitychange', nearbySeen);

  // The den shop, inside the den (src/ui/denshopview.js): pauses like ⏸ and
  // walks on like the pause card's explore button.
  const denShop = createLazyDenShop({
    hud, progression, sync, player, applyDenSpot, bus,
    getSession: sessionStore.get,
    pause: () => handleTouchAction('pause'),
    resume: () => resumeWalk(),
    onHomeClosed: () => homebase.refresh(), // points and the Menu tile's count may have changed
    onUnavailable: () => cloudToast('The den needs a moment. Try again!'),
  });

  // The walk lifecycle (src/game/walk.js). main.js keeps the `session`
  // binding — the render loop, keydown handlers and discovery bus all read
  // it — and hands the module accessors for it. getHomebase is a thunk
  // because homebase is created below (it takes beginWalkFromHomebase as its
  // Start handler), and nothing calls back into it before init() returns.
  //
  // F6: every place is its own download. `areas` (game/areaload.js, made
  // above the rooms) fetches and keeps them; every walk start goes through
  // startWalkWhenReady, which waits for its place with home up, and a place
  // that does not come is one gentle line on the home screen (cloudToast).
  const {
    beginWalkFromHomebase, beginDenWalk, startWalkWhenReady, endWalk, takeCrossing, walkOn,
  } = createWalkLifecycle({
    MP, pid, coarse, envMap, overlay, blockList,
    renderer, camera, composerRig,
    player, progression, settings, hud, audio, music, log, touchUI, catVoice,
    album,
    getCloud,
    sessionStore,
    getIsTouch: () => isTouch,
    getHomebase: () => homebase,
    getPendingRoom, clearPendingRoom, pushProfileNow, startRoomTogether,
    awardStrayGreet, applyRemoteEvent, colonySync, qualityAdapter, denShop,
    endClanPatrol,
    // Fight moves and scars: her cat's scars changed; her brother and the
    // cloud profile see it.
    onScarsChanged: () => { rooms.retrackProfile(); pushProfileNow(); },
    // Mid-walk resume: an ended walk leaves nothing to pick up. Nor does a
    // purr outlive the walk it was in.
    onWalkEnded: () => { clearResume(storage); haptics.stopPurr(); tips.end(); },
    buttonUses,
    areas,
    homeToast: cloudToast,
    // World map step 3: a walk-on banks the walk without a summary, so what
    // the summary would have said is toasted in the next walk, and the save
    // goes up as the summary's Continue would send it. A walk-on that waits
    // for its place pauses the walk as ⏸ does.
    onWalkedOn: (lines) => { for (const l of lines) hud.toast(l); sync.autoSync(); },
    releaseControl: () => handleTouchAction('pause'),
  });
  // resumeWalk is a hoisted function declaration, so it is safe to pass here.
  crossing = createCrossing({
    sessionStore,
    overlay, hud,
    releaseControl: () => handleTouchAction('pause'),
    resumeWalk, endWalk,
    getIsTouch: () => isTouch,
    getEdition: () => progression.state.edition,
    getSound: pauseSound,
    prefetchArea: (id) => areas.prefetch(id),
    walkOn, progression,
    // A room walks on together: who is in it (every member's room profile),
    // its net, and the place load every device waits for before anyone moves.
    getRoster: () => getPendingRoom()?.roster ?? [],
    getRoomNet: () => getPendingRoom()?.net ?? null,
    ensureArea: (id) => areas.ensure(id),
  });
  // Found outfits: the find card (src/game/findcard.js), Wear it / Later in
  // the pause overlay. Wear it dresses her cat in place, at the shadow trim
  // the walk is on now, and shows her new look to the room and the cloud.
  const findCard = createFindCard({
    getSession: sessionStore.get,
    overlay,
    releaseControl: () => handleTouchAction('pause'),
    resumeWalk,
    progression,
    getIsTouch: () => isTouch,
    onLookChanged: () => { rooms.retrackProfile(); pushProfileNow(); },
    shadowMinPart: (s) => shadowMinPartNow(s.tier, qualityAdapter.status.rung),
    getSound: pauseSound,
  });

  // Player pets 🐾🐾 roster, friend codes and the hide list: the home base's
  // adapter over the gated cloud handle (src/game/homebasecloud.js).
  const homebaseCloud = createHomebaseCloud({ MP, pid, getCloud, getPsecret, onlineAllowed: togetherAllowed, pushProfileNow, blockList });
  // "Delete my online data" on the Cloud save sheet (src/game/onlinedelete.js).
  const onlineDelete = createOnlineDelete({ MP, pid, getCloud: openCloud, getPsecret, sync, progression });
  const homebase = createHomeBase({ players: PLAYER_BOOT.ok && RAW_STORAGE ? { raw: RAW_STORAGE, saveKey: SAVE_KEY } : null, progression, album, onStartWalk: beginWalkFromHomebase, rooms, sync, onlineDelete, cloud: homebaseCloud, settings, onSettingsChange: applySettings, onTvChange: (on) => tvLoader.apply(on), onVisitDen: beginDenWalk, onOpenDen: (o) => denShop.openHome(o), colonySync, myId: pid, toast: cloudToast, onCelebrate: () => audio.unlockFanfare(), onBirthdaySong: () => audio.playTune(birthdayTune(), settings.get('musicVolume')), onAudioWake: () => { const c = audio.getContext(); if (c.state === 'suspended') c.resume?.()?.catch?.(() => {}); }, onCardsClosed: () => showColonyNews([]), haptics: haptics.available, nearby, getIsTouch: () => isTouch, family: { tryCode: tryFamilyCode }, onWordsChange: () => wordsChanged() });
  // Visit milestones: count this open before show(), so the header badge has
  // the number. A milestone's celebration comes before every other card; the
  // farewell and the news follow once it closes. A plain visit shows the
  // welcome line, the farewell goes up straight away and the news on the pull.
  // Mid-walk resume (src/game/walkresume.js): the note of a walk the game was
  // closed in the middle of. Read once, here. A walk left too long is settled
  // now, before the home screen draws its numbers; one still fresh is picked
  // up at the end of init (see "Mid-walk resume" above the render loop).
  const leftWalk = readResume(storage, { now: Date.now(), areaIds: resumableHouseIds(marketResumable(resumableAreaIds(progression.state.walks))) });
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
  // Rosa's one-time farewell goes up before the news (showNews yields while it is up).
  const showFarewell = () => {
    if (resuming) return; // kept for a launch that opens at home
    const farewell = progression.takeFarewell();
    if (farewell) homebase.showNotice(farewell);
  };
  let visitHolding = () => false; // true while a milestone greeting is pending or up

  // "While you were out" (Task 10): the first thing a kid sees on open is what
  // their sibling did. Runs after the boot pull and after each walk's
  // summary-continue pull. Never over a walk in progress (`session`): the pull
  // is async and a walk can start before it lands. Nothing is lost then, since
  // the news is derived from the save and stays unread until dismissed, and the
  // rewards that pull granted wait in pendingRewards for the next card.
  let pendingRewards = new Set(); // a Set: two callers can share one in-flight pull and both hand over its rewards
  function showColonyNews(rewards) {
    for (const r of rewards || []) pendingRewards.add(r);
    if (session || visitHolding()) return; // the celebration's close shows it
    const colony = progression.state.colony;
    const news = colonyNews(colony, {
      me: pid, ymd: new Date().toISOString().slice(0, 10),
      rewards: [...pendingRewards], accessories: CATALOG.accessories,
    });
    if (!news.any) { pendingRewards.clear(); return; }
    const partner = colony.partner && colony.partner.petName ? colony.partner.petName : '';
    if (homebase.showNews(renderNewsHtml(news, partner), news.seen)) pendingRewards.clear();
  }
  const pullThenNews = () => colonySync.pull().then((r) => showColonyNews(r && r.rewards), () => {});
  pullThenNews(); // fire-and-forget; never rejects, and makes no network call when solo
  // The greeting waits for the boot splash (src/visitboot.js). A plain visit
  // puts the farewell up now and leaves the news to the pull, as before. A
  // milestone holds the farewell and the news until its celebration closes
  // ('done'); if the pull lands first, pendingRewards keeps its rewards. Closed
  // by a walk, the walk's own summary pull shows the news later.
  const greeting = startVisitGreeting({
    visit, homebase, showFarewell,
    showNews: () => showColonyNews([]), // whatever the boot pull left in pendingRewards
    splashGone: whenSplashGone(),
    walkActive: () => !!session,
  });
  visitHolding = greeting.holding;

  // What the walk does on a discovery, a goal and the pointer lock coming or
  // going: game/walkevents.js (they read the session through the store).
  const { applyGoalResult, noteGoal } = createWalkEvents({
    sessionStore, hud, haptics, audio, progression, log, tips, overlay,
    getIsTouch: () => isTouch, pauseSound, handleTouchAction: (name) => handleTouchAction(name),
    getCrossing: () => crossing, getFindCard: () => findCard,
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composerRig.resize(window.innerWidth, window.innerHeight);
  });

  // The haptic moments that are not awards: a pounce landing (avatar.js), a
  // blow in a clan fight, landed or taken (clanfight.js), and the purr of
  // head scratches and naps (interactions.js, avatar.js).
  bus.on('pounce:land', () => haptics.play('tap'));
  bus.on('fight:hit', () => haptics.play('hit'));
  bus.on('purr', ({ seconds }) => haptics.purr(seconds));
  bus.on('purr:end', () => haptics.stopPurr());
  bus.on('villager:wave', ({ id }) => {
    if (session && progression.state.equipped.neck === 'bandana') {
      log.award('perk', `wave-${id}`, 'a friendly wave back');
    }
  });
  function resumeWalk() {
    if (session?.walkingOn) return; // the "Off to ..." moment: the place is on its way
    if (isTouch) player.setTouchEngaged(true);
    else Promise.resolve(canvas.requestPointerLock()).catch(() => {}); // refused without a click: the pause card stays
  }
  // During a room crossing's "Off we go!" pause a click on the game canvas
  // would re-lock the pointer (player.js's click handler): stopped here, in
  // the capture phase, before it reaches the canvas.
  document.addEventListener('click', (e) => {
    if (e.target === canvas && swallowsCanvasClick(session)) {
      e.stopPropagation();
      e.preventDefault();
    }
  }, true);
  overlay.addEventListener('click', /** @type {(e: Event) => void} */ ((/** @type {MouseEvent & { target: HTMLInputElement }} */ e) => {
    if (e.target.id === 'btn-resume') resumeWalk();
    if (e.target.id === 'btn-story') { session?.storyCard?.open(); resumeWalk(); }
    if (e.target.id === 'btn-end') {
      // She found the way home by herself: that hint is never needed.
      if (session) progression.knowHint('home');
      endWalk();
    }
    // Sound and Music on the pause card: the switch has already flipped.
    if (e.target.id === PAUSE_SOUND_ID) {
      settings.set('muted', !e.target.checked);
      applySettings();
      homebase.refresh();
    }
    if (e.target.id === PAUSE_MUSIC_ID) {
      setPauseMusic(e.target.checked);
      applySettings();
      homebase.refresh();
    }
    // The View chips on the pause card (controls review, 2026-11-19): the
    // camera's step, remembered like a pinch or the wheel would (settings).
    // The card is drawn again so the chosen chip shows.
    const viewChip = e.target.closest?.(`.${PAUSE_VIEW_CLASS}`);
    if (viewChip && session && !viewChip.disabled) {
      const step = Number(viewChip.dataset.viewStep);
      if (Number.isInteger(step)) {
        const next = clampZoomStep(step, maxZoomStep(session.areaId));
        settings.set('cameraZoom', next);
        player.setCameraZoom(next);
        overlay.innerHTML = pauseCardFor(session, isTouch, pauseSound());
        overlay.querySelector(`.${PAUSE_VIEW_CLASS}[data-view-step="${next}"]`)?.focus();
      }
    }
    // "Skip the lesson": one tap, nothing asked; the card is redrawn without it.
    if (e.target.id === SKIP_LESSON_ID && session) guideWalk.skip(session);
    if (e.target.id === 'btn-back') crossing.back();
    if (e.target.id === 'btn-cross-yes') crossing.confirm();
    if (e.target.id === 'btn-cross-no') crossing.cancel();
    // A gate's "Get it?" card (gatecross.js gateBuyHtml): Yes only from a
    // deliberate tap (crossing.buyYes reads the click), Not now buys nothing.
    if (e.target.id === 'confirm-card-yes') crossing.buyYes(e);
    if (e.target.id === 'confirm-card-no') crossing.cancel();
    if (e.target.id === 'btn-find-wear') findCard.wear();
    if (e.target.id === 'btn-find-later') findCard.later();
    if (e.target.id === RELOAD_BUTTON_ID) window.location.reload();
    if (e.target.id === 'btn-summary-continue') {
      overlay.classList.add('hidden');
      // takeCrossing() also clears the crossing. A crossing that picked the new
      // place lands on home, whose Today's walk card already shows it; one
      // that could not pick it (not open yet, or not enough 🐾) opens Change
      // place, where that place says what is missing.
      const c = takeCrossing();
      homebase.show(c && c.clan && !c.picked ? { sheet: 'places' } : undefined);
      sync.autoSync(); // fire-and-forget; no-op when unlinked/offline
      pullThenNews(); // fire-and-forget; catches up feeds made on this walk, then the news card
    }
  }));
  // The browser's Back (an iPad's edge-swipe) goes one level up inside the
  // game instead of leaving the page, and Escape closes the home screen's top
  // layer (ui/backstack.js). During a walk Back pauses; the walk's own Escape
  // is not touched (homebase.back() does nothing while home is hidden).
  const summaryUp = () => !session && !overlay.classList.contains('hidden') && !!overlay.querySelector('#btn-summary-continue');
  // The den sheet opened from the home screen: Esc (and Back, and the pad's B) close it one step at a time.
  function homeDenBack() {
    if (!denShop.isHome) return false;
    walkBack();
    return true;
  }
  function walkBack() {
    const action = walkBackAction({
      summary: summaryUp(),
      walking: !!session,
      home: denShop.isHome,
      walkingOn: !!session?.walkingOn,
      shopAsk: denShop.isAsking,
      placing: denShop.isPlacing,
      shop: denShop.isOpen,
      findCard: !!session?.findCard,
      crossing: !!session?.crossing,
      engaged: player.engaged,
      photo: !!session?.cameraMode,
      started: !!session?.started,
      touch: isTouch,
    });
    if (action === 'continue') overlay.querySelector('#btn-summary-continue')?.click();
    else if (action === 'shop-not-now') denShop.notNow();
    else if (action === 'shop-later') denShop.stopPlacing();
    else if (action === 'shop-done') denShop.close();
    else if (action === 'find-later') findCard.later();
    else if (action === 'cross-no') crossing?.cancel();
    else if (action === 'photo-off') doCameraToggle();
    else if (action === 'pause') handleTouchAction('pause');
    else if (action === 'resume') resumeWalk();
  }
  const backStack = attachBackStack({
    win: window,
    depth: () => homebase.depth() + (session || summaryUp() || denShop.isHome ? 1 : 0),
    closeTop: () => { if (denShop.isHome || !homebase.back()) walkBack(); },
    escape: () => (denShop.isHome ? homeDenBack() : homebase.back()),
  });
  // The pad's B in a menu: the same one level up as the browser's Back.
  function padBack() {
    if (tvHooks.back?.()) return; // a TV card (the offer, the letter picker) is the top layer
    if (!denShop.isHome && homebase.back()) { backStack?.sync?.(); return; }
    const act = padBackAction({
      fight: session?.clanFight?.uiShowing === 'fight', summary: summaryUp(), walking: !!session, walkingOn: !!session?.walkingOn,
      cardUp: !!overlay.querySelector('#btn-resume'), shopAsk: denShop.isAsking, placing: denShop.isPlacing, shop: denShop.isOpen, findCard: !!session?.findCard, crossing: !!session?.crossing,
    });
    if (act === 'none') return;
    if (act === 'resume') { player.setTouchEngaged(true); return; }
    walkBack();
    backStack?.sync?.();
  }
  // The keyboard during a walk: game/walkkeys.js (it reads the session through the store).
  createWalkKeys({
    sessionStore, player, hud, settings, progression, homebase, overlay,
    applySettings: () => applySettings(), handleInteract: (s) => handleInteract(s), doMeow: () => doMeow(),
    doPounceOrClimb: () => doPounceOrClimb(), doCameraToggle: () => doCameraToggle(), zoomBy: (dir) => zoomBy(dir),
  });
  // Clan Life Part 2: a fight never waits in a hidden tab. Hiding the page
  // ends it the way the walk's end does: the intruder walks on, nothing paid.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) session?.clanFight?.abort();
  });
  // Put away (the home screen, another app, the screen locked): the purr
  // stops now, not when the page next gets time to run.
  document.addEventListener('visibilitychange', () => { if (document.hidden) haptics.stopPurr(); });
  // Mid-walk resume: the note of the walk in progress. Written every few
  // seconds by the render loop, and here the moment the game is hidden, which
  // on an iPad is the last thing that happens before it can be closed.
  // snapshotWalk gives null for a walk that cannot be picked up (a walk
  // together, the den) and writeResume ignores null.
  const noteWalk = () => {
    if (session) writeResume(storage, snapshotWalk(session, { yaw: player.viewYaw(), now: Date.now(), paid: log.entries() }));
  };
  // Put away while the walk is running well (it has drawn frames for a
  // while): that is the ordinary way a walk is left, so the count of failed
  // tries starts over. Only here: a walk the page is killed in mid-play never
  // gets this far, and uses its tries up (walkresume.js markTried).
  const noteWalkOnHide = () => {
    if (session?.healthy) session.resumeTries = 0;
    noteWalk();
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) noteWalkOnHide(); });
  window.addEventListener('pagehide', noteWalkOnHide);
  // Mouse wheel / trackpad zoom. Only cancelled (and only acted on) during an
  // engaged walk, so the browser's own ctrl+wheel zoom still works everywhere
  // else; a Mac trackpad pinch inside the game arrives here as ctrl+wheel and
  // zooms the camera instead of the page.
  const wheelStep = createWheelStepper();
  document.addEventListener('wheel', (e) => {
    if (!session || !player.engaged) return;
    e.preventDefault();
    const dir = wheelStep(e.deltaY, e.deltaMode, performance.now());
    if (dir) zoomBy(dir);
  }, { passive: false });
  document.addEventListener('mousedown', () => {
    if (isTouch) return; // touch snapping goes through tapWorld — a synthesized
    // mousedown from a button tap must not double-snap.
    if (session && player.engaged && session.cameraMode) snapPhoto(session);
  });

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
