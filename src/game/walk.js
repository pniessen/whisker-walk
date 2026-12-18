// The walk lifecycle, lifted out of main.js's init() closure: everything that
// builds a walk (startWalk), the two entry points that reach it from the home
// base (beginWalkFromHomebase / beginDenWalk), the async ghost spawn, and the
// teardown + summary card (endWalk).
//
// main.js still owns the `session` binding — the render loop, the keydown
// handlers and the discovery bus all read it — so this module reaches it
// through the session store (game/session.js) rather than owning it. startWalk takes a
// local snapshot right after publishing the new session, because its
// straight-line body is synchronous and nothing it calls can re-enter
// start/endWalk; every callback that OUTLIVES that body (the chat reply
// timeouts, the presence/state/event/chat handlers, the ghost spawn's
// post-await re-checks) still goes through sessionStore.get(), so a callback that
// lands after endWalk sees the torn-down session exactly as it always did.

import * as THREE from 'three';
// Every place is its own download (F6): world/areas.js lists them,
// game/areaload.js fetches and keeps them, and startWalk builds from the
// loaded pack. No area module is imported here.
import { createAreaLoader } from './areaload.js';
import { roofsOn } from '../roofsflag.js';
import { houseOn } from '../houseflag.js';
import { marketOn } from '../marketflag.js';
import { lighthouseOn } from '../lighthouseflag.js';
import { greenhouseShortcut } from '../greenhouseflag.js';
import { moonShortcut } from '../moonflag.js'; import { skyreachShortcut, skyreachArrive } from '../skyreachflag.js';
import { reefShortcut } from '../reefflag.js';
import { createWalkJobs } from './walkjobs.js';
import { crystalShortcut } from '../crystalflag.js';
import { snowvilleShortcut } from '../snowvilleflag.js';
import { jungleShortcut } from '../jungleflag.js'; import { devWorldShortcut } from '../devworlds.js';
import { birthdayDue, BDAY_AREA } from '../birthday.js';
import { CATALOG } from '../progression.js';
import { effectiveArea } from '../edition.js';
import { note } from '../diagnostics.js';
import { themeCue } from '../music.js';
import { createSkillCelebration } from './walkskills.js';
import { createHolidayDecor } from './walkdecor.js';
import { createStartWalk } from './walkstartfn.js';
import { createWalkOn } from './walkon.js';
import { startTrials } from './trialhook.js'; // (in start-up, as before: the trial hook is small and the walk starts it)
import { createStartWhenReady } from './walkwait.js';

// The recipe for a new area (builder, AREA_LOADERS line, catalog row) is in src/world/areas.js.
// A walk builds from its place's pack (areas.loaded(id): { id, world, life }),
// which startWalkWhenReady fetches first. The Rooftops (`roofs`) is a pack like
// any other, with its own row in CATALOG.areas (Rooftops step 4).
//
// startWalkWhenReady's two numbers (F6): how long a wait goes before the
// Explore button says "Getting ready…" (a quicker load never shows it), and
// how many failed loads, online, before the next Explore starts the
// page again fresh (a deploy that swapped the files underneath).
export { GETTING_READY_DELAY_MS, RELOAD_AFTER_FAILURES } from './walkwait.js';

// The key light, the fill, the shadow bias and the shadow-caster rule are one
// calibrated rig, shared with the verify harnesses: see render/rig.js.

export { pauseSoundOf, PAUSE_SOUND_ID, PAUSE_MUSIC_ID, VIEW_WORDS, PAUSE_VIEW_CLASS } from './pausebits.js';
export { resumeLabel, cardMode, pauseCardFor, pauseCardHtml, SKIP_LESSON_ID, hasStoryCard, TOUCH_HINT_WALKS, TOUCH_START_HINT, takeStartLines, chatHintLine, bankedLines } from './walkcards.js';

/** @param {any} opts */
export function createWalkLifecycle({
  MP, pid, coarse, envMap, overlay, blockList,
  renderer, camera, composerRig,
  player, progression, settings, hud, audio, music, log, touchUI, catVoice, haptics = null,
  // the photo Album (album.js): her birthday photo goes in it. Optional.
  album = null,
  getCloud, sessionStore, getIsTouch, getHomebase,
  getPendingRoom, clearPendingRoom, pushProfileNow,
  // game/rooms.js: the home base's Start in a room (v21 Play together).
  startRoomTogether,
  awardStrayGreet, applyRemoteEvent,
  // v21 Stream 2: game/colonysync.js. Optional; later colony tasks use it.
  colonySync,
  // game/adaptquality.js: picks each walk's tier (adaptive Auto) and sets the
  // renderer + composer pixel ratio for it.
  qualityAdapter,
  // v21 Stream 5: the den shop overlay (ui/denshopview.js), on den walks only.
  denShop,
  // Clan Life Task 6: game/interactions.js's end of a patrol together.
  endClanPatrol = () => {},
  // Fight moves and scars: her cat's rendered scars changed (a lost fight, a
  // walk's fade). main.js re-tracks the room profile and re-pushes the cloud one.
  onScarsChanged = () => {},
  // Mid-walk resume: a walk that ends has nothing left to pick up (main.js
  // forgets walkresume.js's note).
  onWalkEnded = () => {},
  // ui/buttonwords.js: which touch buttons still show their small word.
  buttonUses = null,
  // F6: the area loader (game/areaload.js) every walk builds its place from;
  // the home screen's gentle line (a place that did not come); a fresh start
  // of the page; and whether the device is online (it picks the line).
  areas = createAreaLoader(),
  homeToast = () => {},
  reloadPage = () => window.location.reload(),
  isOnline = () => navigator.onLine !== false,
  // World map step 3: a walk walked on through a gate has started in the next
  // place; `lines` are the walk just left's own lines (a new best, a streak
  // bonus, the kitten, what she brought home) for main.js to toast now. A
  // walk not yet begun (a desktop's Ready? card) keeps them in its
  // startLines for the first engage instead, and `lines` is empty. And the
  // walk's pause (main.js: the ⏸ action), for a walk-on that waits for its place.
  onWalkedOn = () => {},
  releaseControl = () => {},
}) {
  // freeWalk and takeBirthdayPhoto live in game/walkend.js, which is in the pack's life.walk (game/walkcore.js, start-up diet 6):
  // the first startWalk makes them into `teardown`, from what the lifecycle is handed here; these wrappers call through it.
  const teardown = /** @type {ReturnType<typeof import('./walkend.js').createWalkTeardown>} */ ({});
  const freeWalk = (/** @type {Parameters<typeof teardown.freeWalk>[0]} */ session, /** @type {Parameters<typeof teardown.freeWalk>[1]} */ opts) => teardown.freeWalk(session, opts);
  const takeBirthdayPhoto = (/** @type {Parameters<typeof teardown.takeBirthdayPhoto>[0]} */ s) => teardown.takeBirthdayPhoto(s);
  const teardownDeps = { renderer, camera, composerRig, player, hud, touchUI, audio, music, album, denShop, sessionStore, clearPendingRoom };

  // The skill-unlock celebration, the holiday decor, the place jobs and the walk itself are factories in game/walkskills.js, walkdecor.js,
  // walkjobs.js, walkstartfn.js (with walkstartextras.js), walkwait.js, walkbank.js and walkon.js; they share what is handed in here.
  const { celebration, celebrateNewSkills } = createSkillCelebration({ sessionStore, progression, audio, hud });
  const decor = createHolidayDecor({ settings });
  // The parts of three.js the jobs chunk draws with (handed in, not imported there; the whole namespace must not be passed or the bundler keeps all of three).
  const JOB_THREE = { BufferAttribute: THREE.BufferAttribute, BufferGeometry: THREE.BufferGeometry, CanvasTexture: THREE.CanvasTexture, Color: THREE.Color, DoubleSide: THREE.DoubleSide, Group: THREE.Group, Mesh: THREE.Mesh, MeshBasicMaterial: THREE.MeshBasicMaterial, NormalBlending: THREE.NormalBlending, Points: THREE.Points, PointsMaterial: THREE.PointsMaterial, Raycaster: THREE.Raycaster, SRGBColorSpace: THREE.SRGBColorSpace, Sphere: THREE.Sphere, Vector3: THREE.Vector3 };
  const jobs = createWalkJobs({ jobThree: JOB_THREE, progression, pid, getPendingRoom, note }); // place jobs (src/jobs/, a lazy chunk), beside the place's own
  // Every startWalk counts itself, so a walk-on's moment can tell whether a walk began some other way while it showed; failures counts failed loads (startWalkWhenReady, walkOn).
  const counters = { walksStarted: 0, failures: 0 };
  // The walk's end (game/walkbank.js: bankWalk, endWalk, takeCrossing, arrivalLines) is in the pack's life.walk (game/walkcore.js, start-up
  // diet 6): the first startWalk makes it into `bank`. Before any walk there is no end to take and no crossing waits, as before.
  const bank = /** @type {ReturnType<typeof import('./walkbank.js').createWalkBank>} */ ({});
  const bankWalk = (/** @type {Parameters<typeof bank.bankWalk>[0]} */ session, /** @type {Parameters<typeof bank.bankWalk>[1]} */ opts) => bank.bankWalk(session, opts);
  const arrivalLines = (/** @type {Parameters<typeof bank.arrivalLines>[0]} */ banked) => bank.arrivalLines(banked);
  const endWalk = (/** @type {Parameters<typeof bank.endWalk>[0]} */ opts = undefined) => { if (bank.endWalk) bank.endWalk(opts); };
  const takeCrossing = () => (bank.takeCrossing ? bank.takeCrossing() : null);
  const bankDeps = { progression, onScarsChanged, getIsTouch, celebrateNewSkills, pushProfileNow, sessionStore, onWalkEnded, settings, overlay, freeWalk };
  const start = createStartWalk({ getCloud, pid, sessionStore, blockList, counters, areas, progression, settings, qualityAdapter, envMap, composerRig, decor, camera, player, hud, getPendingRoom, audio, celebrateNewSkills, log, jobs, walkOn: (/** @type {Parameters<typeof walkOn>[0]} */ o) => walkOn(o), getIsTouch, onScarsChanged, renderer, endClanPatrol, applyRemoteEvent, awardStrayGreet, buttonUses, touchUI, MP, catVoice, celebration, denShop, getHomebase, music, overlay, takeBirthdayPhoto, haptics, teardown, teardownDeps, startTrials, bank, bankDeps });
  const { startWalk } = start;
  const { walkOn } = createWalkOn({ sessionStore, reloadPage, overlay, getHomebase, homeToast, isOnline, onWalkedOn, progression, settings, onWalkEnded, arrivalLines, bankWalk, freeWalk, jobs, counters, startWalk, areas, releaseControl, getIsTouch, hud });
  const startWalkWhenReady = createStartWhenReady({ progression, getPendingRoom, decor, jobs, areas, startWalk, counters, isOnline, reloadPage, audio, getHomebase, sessionStore, homeToast });

  // homebase's Start button always calls this. Solo (no room) it starts the
  // walk. In a room, anyone's Start starts everyone (game/rooms.js's
  // startRoomTogether, v21 Play together): it proposes a walk in MY area,
  // every device gathers proposals for a moment and all start the same one,
  // so nobody walks a different world from the room they are in. The home
  // base shows "Starting…" meanwhile; a second press does nothing.
  //
  // The walk goes where effectiveArea says: a Legacy kid whose place is the
  // Woods walks the Neighborhood. That is an override, never a setArea, so
  // state.area keeps the Woods for when they flip back.
  //
  // ?roofs=1: a solo Rooftops walk, never in a room (ruling R1). Its drawing
  // is its own download like every place's (fetched at boot with the switch
  // on, main.js), so it starts through startWalkWhenReady like any solo walk:
  // home stays up while it comes, and a load that fails keeps her home with
  // the same gentle line as any place.
  //
  // ?house=1: a solo Old House walk, in Clan Edition only (Legacy Edition does
  // not get it) and never in a room (ruling H7); its drawing is its own
  // download too, so it starts the same way. With both switches on, the
  // Rooftops wins.
  //
  // A solo start returns startWalkWhenReady's promise (it settles once the
  // walk has started, or not); a room start returns nothing.
  function beginWalkFromHomebase({ duskMode } = /** @type {{ duskMode?: boolean }} */ ({})) { themeCue('quiet'); // the place loads: the theme sits quietly under it
    if (roofsOn() && !getPendingRoom()) return startWalkWhenReady({ duskMode, areaOverride: 'roofs' });
    // ?market=1: a solo Market walk in Clan Edition, never in a room (Market step 1).
    if (marketOn() && !getPendingRoom()) return startWalkWhenReady({ duskMode, areaOverride: 'market' });
    if (houseOn() && !getPendingRoom()) return startWalkWhenReady({ duskMode, areaOverride: 'house' });
    // ?lighthouse=1: a solo Lighthouse Point walk, either edition, never in a room (Lighthouse milestone 1).
    if (lighthouseOn() && !getPendingRoom()) return startWalkWhenReady({ duskMode, areaOverride: 'lighthouse' });
    if (greenhouseShortcut() && !getPendingRoom()) return startWalkWhenReady({ duskMode, areaOverride: 'greenhouse' });
    if (moonShortcut() && !getPendingRoom()) return startWalkWhenReady({ duskMode, areaOverride: 'moon' }); if (skyreachShortcut() && !getPendingRoom()) return startWalkWhenReady({ duskMode, areaOverride: 'skyreach', arrive: skyreachArrive() }); // ?moon=1: a solo walk on the Moon; ?skyreach=1 (=b for ledge B): the glide prototype's two islands (off otherwise)
    if (crystalShortcut() && !getPendingRoom()) return startWalkWhenReady({ duskMode, areaOverride: 'crystal' }); // ?crystal=1: a solo walk in the Crystal Cave
    const devWorld = getPendingRoom() ? null : devWorldShortcut(); if (devWorld) return startWalkWhenReady({ duskMode, areaOverride: devWorld }); if (snowvilleShortcut() && !getPendingRoom()) return startWalkWhenReady({ duskMode, areaOverride: 'snowville' }); // ?snowville=1: a solo walk in Snowville; ?hollow=1 and the other dev-switch worlds (src/devworlds.js)
    if (jungleShortcut() && !getPendingRoom()) return startWalkWhenReady({ duskMode, areaOverride: 'jungle' }); // ?jungle=1: a solo walk in the Jungle lodge
    if (reefShortcut() && !getPendingRoom()) return startWalkWhenReady({ duskMode, areaOverride: 'reef' }); // ?reef=1: a solo walk under the sea
    // Her birthday (src/birthday.js): while the Gathering waits, a solo
    // Explore starts in the Pines at the foot of the island bridge. An
    // override only, never a setArea, and nothing is unlocked: the Pines stay
    // as they were (and a walk there counts only if they are already hers).
    if (!getPendingRoom() && birthdayDue(progression)) {
      return startWalkWhenReady({ duskMode, areaOverride: progression.state.area === BDAY_AREA ? undefined : BDAY_AREA, birthday: true });
    }
    const area = effectiveArea(progression.state, CATALOG);
    if (!getPendingRoom()) {
      return startWalkWhenReady(area === progression.state.area ? { duskMode } : { duskMode, areaOverride: area });
    }
    startRoomTogether({ area, dusk: !!duskMode });
    return undefined;
  }

  // The den button's variant (Task 7.2): the den never joins a room walk
  // (homebase hides the button while a room is pending — see
  // the Visit your den button's `roomState` check), so this bypasses
  // beginWalkFromHomebase's host/joiner room branch entirely and starts
  // straight away (once the den has loaded) with areaOverride: 'den' — same
  // mechanism a room joiner's areaOverride uses to walk somewhere without
  // persisting it as state.area (see startWalk's areaId comment).
  function beginDenWalk() {
    return startWalkWhenReady({ areaOverride: 'den' });
  }

  return { beginWalkFromHomebase, beginDenWalk, startWalk, startWalkWhenReady, endWalk, walkOn, takeCrossing };
}
