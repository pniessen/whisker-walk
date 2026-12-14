// The walk lifecycle, the crossing card and the find card at start-up, lifted out of init() in main.js.
// Pure move, same order and same calls. The home base (made after this) arrives as a getter.

import { createWalkLifecycle } from '../game/walk.js';
import { createCrossing } from '../game/crossing.js';
import { createFindCard, shadowMinPartNow } from '../game/findcard.js';
import { clearResume } from '../game/walkresume.js';

/** @typedef {import('../types/bootdeps.js').LifecycleDeps} Deps */
/** @param {Deps} d */
export function createLifecycle(d) {
  const {
    MP, pid, coarse, envMap, overlay, blockList, renderer, camera, composerRig, player, progression, settings, hud, audio, music, log, touchUI, catVoice, haptics,
    album, getCloud, sessionStore, getIsTouch, getHomebase, getPendingRoom, clearPendingRoom, pushProfileNow, startRoomTogether, awardStrayGreet, applyRemoteEvent,
    colonySync, qualityAdapter, denShop, endClanPatrol, rooms, tips, storage, buttonUses, areas, cloudToast, sync, handleTouchAction, resumeWalk, pauseSound,
  } = d;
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
    player, progression, settings, hud, audio, music, log, touchUI, catVoice, haptics,
    album,
    getCloud,
    sessionStore,
    getIsTouch,
    getHomebase,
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
    onWalkedOn: (/** @type {string[]} */ lines) => { for (const l of lines) hud.toast(l); sync.autoSync(); },
    releaseControl: () => handleTouchAction('pause'),
  });
  // resumeWalk is a hoisted function declaration, so it is safe to pass here.
  const crossing = createCrossing({
    sessionStore,
    overlay, hud,
    releaseControl: () => handleTouchAction('pause'),
    resumeWalk, endWalk,
    getIsTouch,
    getEdition: () => progression.state.edition,
    getSound: pauseSound,
    prefetchArea: (/** @type {string} */ id) => areas.prefetch(id),
    walkOn, progression,
    // A room walks on together: who is in it (every member's room profile),
    // its net, and the place load every device waits for before anyone moves.
    getRoster: () => getPendingRoom()?.roster ?? [],
    getRoomNet: () => getPendingRoom()?.net ?? null,
    ensureArea: (/** @type {string} */ id) => areas.ensure(id),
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
    getIsTouch,
    onLookChanged: () => { rooms.retrackProfile(); pushProfileNow(); },
    shadowMinPart: (/** @type {import('../types/session.js').WalkSession} */ s) => shadowMinPartNow(/** @type {Parameters<typeof shadowMinPartNow>[0]} */ (s.tier), qualityAdapter.status.rung),
    getSound: pauseSound,
  });
  return { beginWalkFromHomebase, beginDenWalk, startWalkWhenReady, endWalk, takeCrossing, walkOn, crossing, findCard };
}
