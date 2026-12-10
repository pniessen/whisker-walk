// The game's systems at start-up: co-walk events, photo mode, the colony's sync, interactions, the avatar, the place loader,
// rooms, nearby joining and the den shop, lifted out of init() in main.js. Pure move, same order and same calls.
// What was later in init() (the walk lifecycle, the crossing card, the home base) arrives as a thunk or a getter.

import { bus } from '../events.js';
import { CATALOG } from '../progression.js';
import { tradeEffect } from '../colony.js';
import { createColonySync } from '../game/colonysync.js';
import { createNetEvents } from '../game/netevents.js';
import { createPhotoMode } from '../game/photo.js';
import { createInteractions } from '../game/interactions.js';
import { createAvatarUpdater } from '../game/avatar.js';
import { createRooms } from '../game/rooms.js';
import { createNearby, pickBridge, NEARBY_EVENT } from '../game/nearby.js';
import { createAreaLoader } from '../game/areaload.js';
import { applyDenSpot } from '../game/denlive.js';
import { createLazyDenShop } from '../ui/denshoplazy.js';

/** @typedef {import('../types/bootdeps.js').SystemsDeps} Deps */
/** @param {Deps} d */
export function createSystems(d) {
  const {
    MP, pid, storage, getCloud, getPsecret, log, hud, audio, samples, catVoice, progression, settings, cloudToast, renderer, camera, player, album,
    sessionStore, sync, onlineAllowed, togetherAllowed, getIsTouch, getCrossing, getHomebase, applyGoalResult, noteGoal, renderFrame, startWalkWhenReady, resumeWalk,
  } = d;
  // Co-walk network event handling (src/game/netevents.js). Created here,
  // above every caller: applyGoalResult is passed as a closure (read when it is
  // called, after game/walkevents.js has made it), and catVoice/log/hud/audio/
  // samples are already bound, so nothing in the factory's dependency list is in
  // its temporal dead zone.
  const {
    petNameFor, completeBoop, completeTag, noteBat, applyRemoteEvent,
  } = createNetEvents({
    MP, getCloud, getPsecret, log, hud, audio, samples, catVoice,
    applyGoalResult: (/** @type {never} */ s, /** @type {never} */ res) => applyGoalResult(s, res),
    // v21 Stream 2: who may show a live 'colony-feed' (display only).
    getPartner: () => progression.state.colony?.partner ?? null,
    onBorderCross: (/** @type {never} */ s, /** @type {never} */ ev) => getCrossing()?.onRemote(s, ev),
    // World map step 3: a room walks on together (src/game/crossing.js).
    onWalkOn: (/** @type {never} */ s, /** @type {never} */ ev) => getCrossing()?.onRemoteWalkOn(s, ev),
    onWalkOnAsk: (/** @type {never} */ s, /** @type {never} */ ev) => getCrossing()?.onWalkOnAsk(s, ev),
    onWalkOnHave: (/** @type {never} */ s, /** @type {never} */ ev) => getCrossing()?.onWalkOnHave(s, ev),
  });

  // Photo mode (src/game/photo.js). renderFrame/noteGoal are passed as closures,
  // read when she takes the photo.
  const { snapPhoto } = createPhotoMode({
    renderer, camera, player, album, hud, log, audio,
    renderFrame: () => renderFrame(),
    noteGoal: (/** @type {string} */ type) => noteGoal(/** @type {never} */ (type)),
  });

  // The shared colony's sync (src/game/colonysync.js). Created here, ABOVE
  // createInteractions and createRooms, because both take it — while it in
  // turn needs pushProfileNow from createRooms. So it gets pushProfileNow and
  // onChange as thunks: neither is called before init() returns (the first
  // pull is the boot pull after getHomebase().show() below), so the later `const`
  // bindings are initialised by then. It never creates a cloud when !MP and
  // never rejects, so solo play is unaffected.
  // A solo player has a clan name too: minted from their own id (spec 6.6).
  progression.ensureClanName(pid);
  const colonySync = createColonySync({
    MP, pid, getCloud, getPsecret, progression,
    pushProfileNow: () => pushProfileNow(),
    onChange: () => getHomebase().refresh(),
    // Each applied swap is announced here, once (colonysync reports it once,
    // whichever pull applied it). A toast, not a news line: the news card is
    // for what happened while you were away, and a swap is something you did.
    onTradesApplied: (/** @type {Parameters<typeof tradeEffect>[0][]} */ trades) => {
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
    getIsTouch,
    player, progression, log, hud, audio, catVoice, snapPhoto,
    petNameFor, completeBoop, colonySync,
    askCrossing: (/** @type {never} */ s, /** @type {never} */ d) => getCrossing()?.ask(s, d),
    // World map step 3: a gate's cards, and the place beyond fetched as she
    // nears a gate she can go through or open.
    askGate: (/** @type {never} */ s, /** @type {never} */ d) => getCrossing()?.askGate(s, d),
    askGateBuy: (/** @type {never} */ s, /** @type {never} */ d) => getCrossing()?.askGateBuy(s, d),
    prefetchArea: (/** @type {string} */ id) => areas.prefetch(/** @type {never} */ (id)),
  });

  // Per-frame avatar/moment updates (src/game/avatar.js).
  const { updateAvatar, updateMoments } = createAvatarUpdater({
    player, progression, settings, log, hud, audio,
    petNameFor: /** @type {never} */ (petNameFor), completeTag: /** @type {never} */ (completeTag), noteBat: /** @type {never} */ (noteBat),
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
    getIsTouch,
    getSession: sessionStore.get,
    startWalk: (/** @type {import('../types/gamenet.js').RoomWalkOpts} */ opts) => startWalkWhenReady(/** @type {never} */ (opts)),
    prefetchArea: (/** @type {string} */ id) => areas.prefetch(/** @type {never} */ (id)),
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
    onHomeClosed: () => getHomebase().refresh(), // points and the Menu tile's count may have changed
    onUnavailable: () => cloudToast('The den needs a moment. Try again!'),
  });
  return {
    petNameFor, completeBoop, completeTag, noteBat, applyRemoteEvent, snapPhoto, colonySync,
    doMeow, doPounceOrClimb, doCameraToggle, handleTouchAction, updateInteractions, awardStrayGreet, handleInteract, tickCarryRain, endClanPatrol, canFeedStray,
    updateAvatar, updateMoments, areas, rooms, pushProfileNow, getPendingRoom, clearPendingRoom, startRoomTogether, nearby, denShop,
  };
}
