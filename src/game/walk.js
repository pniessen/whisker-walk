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
import { isIndoor } from '../indoor.js';
import { marketOn } from '../marketflag.js';
import { lighthouseOn } from '../lighthouseflag.js';
import { greenhouseShortcut } from '../greenhouseflag.js';
import { tele } from '../telehook.js';
import { activeHolidays } from '../holidays.js'; import { monthlyEvent } from '../monthly.js'; // the monthly errand (behind ?monthly=1) rides the holiday chunk
import { BufferGeometry, BufferAttribute, BoxGeometry, ConeGeometry, CylinderGeometry, OctahedronGeometry, TorusGeometry, Mesh, MeshStandardMaterial, MeshBasicMaterial, Group } from 'three';
// the classes the holiday decor chunk draws with (it imports no three.js itself: see world/holidaydecor.js)
const DECOR_THREE = [BufferGeometry, BufferAttribute, BoxGeometry, ConeGeometry, CylinderGeometry, OctahedronGeometry, TorusGeometry, Mesh, MeshStandardMaterial, MeshBasicMaterial, Group];
import { moonShortcut } from '../moonflag.js'; import { skyreachShortcut, skyreachArrive } from '../skyreachflag.js';
import { reefShortcut } from '../reefflag.js';
import { pauseSoundOf } from './pausebits.js';
import { pauseCardFor, startStoryCard, bankedLines, guideSummaryLines } from './walkcards.js';
import { createWalkJobs } from './walkjobs.js';
import { crystalShortcut, crystalDeepOn } from '../crystalflag.js';
import { startTrials } from './trialhook.js';
import { startPlaceStory, withPlaceStory } from '../placestory/hook.js';
import { snowvilleShortcut } from '../snowvilleflag.js';
import { jungleShortcut } from '../jungleflag.js'; import { devWorldShortcut } from '../devworlds.js';
import { placePace } from '../placephysics.js';
import { birthdayDue, BDAY_AREA, birthdayCatName, noteCandlesBlown, bdayCountsWalk } from '../birthday.js';
import { clearSpot } from '../world/spots.js';
import { scarKey } from '../customcats.js';
import { summaryCheer, summaryStatsHtml, bestWalkConfetti, countUp, prefersReducedMotion } from '../ui/screencards.js'; import { wishSummaryHtml, nextSummaryHtml } from '../ui/nextthing.js'; // a den cat's wish she can now pay for, and the next job
import { PAW } from '../ui/pawicon.js';
import { campLayout } from '../world/camplayout.js';
import { createRemoteCats } from '../remotecats.js';
import { walkEndMarks } from '../carry.js';
import { winterLitFor, takeRipple } from './winterlights.js';
import { padTag } from '../tvseam.js';
import { CATALOG } from '../progression.js';
import { setBareGate } from '../render/baregate.js';
import { endById } from '../gateways.js';
import { postById, postArrival } from '../borderposts.js';
import { GOLD_MICE, createGoldMice } from '../goldmice.js';
import { planFind, pickFindItem, roomFindRoster } from '../foundwear/rules.js';
import { createFind, NO_FIND } from '../foundwear/live.js';
import { foundWearIn } from '../foundwear/index.js';
import { crossingOutcome } from '../bordercross.js';
import { pickOnCrossing, viaPlan, walkOnMove, GATE_MOMENT_MS, gateMomentHtml, nextRoomSeed } from '../gatecross.js';
import { placeName, effectiveArea } from '../edition.js';
import { homeWelcome } from '../clanhomes.js';
import { phrase } from '../clanphrases.js';
import { newWalkSeed, newClearSeed, resumeWelcome, walkEarned } from './walkresume.js';
import { lessonFor } from './guidewalk.js';
import { setTextureTier } from '../render/textures.js';
import { setCrowdStride } from '../cat/stride.js';
import { createSun, SUN_BIAS, assignShadowCasters, trimShadowCasters } from '../render/rig.js';
import { note, crumb } from '../diagnostics.js';
import { setupAreaLive } from './walkareas.js';
import { buildPlace } from './walkbuild.js';
import { buildSession } from './walksession.js'; // in start-up on purpose: its water surfaces are drawn by places that are at their size ceilings
import { mulberry32 } from '../rng.js';
import { GOLD_PHASE_SALT, ownStream, NO_GOLD_MICE } from './walkconsts.js';
/** @typedef {Parameters<ReturnType<typeof import('../fx.js').createFx>['burst']>} BurstArgs */ import { unlockedSkills, skillShown } from '../skills.js'; import { bus } from '../events.js';
import { createUnlockCelebration } from './celebrate.js'; import { escapeHtml } from './util.js'; import { themeCue } from '../music.js';
// its own line: test/session.test.js pins the one above

// The recipe for a new area (builder, AREA_LOADERS line, catalog row) is in src/world/areas.js.
// A walk builds from its place's pack (areas.loaded(id): { id, world, life }),
// which startWalkWhenReady fetches first. The Rooftops (`roofs`) is a pack like
// any other, with its own row in CATALOG.areas (Rooftops step 4).
//
// startWalkWhenReady's two numbers (F6): how long a wait goes before the
// Explore button says "Getting ready…" (a quicker load never shows it), and
// how many failed loads, online, before the next Explore starts the
// page again fresh (a deploy that swapped the files underneath).
export const GETTING_READY_DELAY_MS = 150;
export const RELOAD_AFTER_FAILURES = 1;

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
  // ------------------------------------------------------------------
  // v18 Task 2.7 — the in-walk skill-unlock celebration.
  //
  // ONE card owner for the whole app: createWalkLifecycle runs once from
  // main.js's init(), so this and the bus subscription below are created
  // once, not per walk.
  // ------------------------------------------------------------------
  const celebration = createUnlockCelebration(document.body, { held: () => !!sessionStore.get()?.story?.busy(), hudRoot: document.getElementById('hud') });

  // celebrateNewSkills() → the ids celebrated just now.
  //
  // SINGLE-FIRE, and the mechanism is progression.recordSkillUnlocks itself
  // rather than any bookkeeping here: it is the only writer of state.skills,
  // and it returns *what it added*, so the second call with the same ids
  // returns []. That one property gives all three guarantees at once —
  //
  //   * celebrates once: the ability is in state.skills by the time any
  //     later call asks, so it can never be "added" twice;
  //   * persists once: the same call that celebrates is the call that
  //     stores, and save() only runs when something actually changed;
  //   * never celebrates again next walk: state.skills is persisted, and
  //     hasSkill's union means a restored save reports it as already earned.
  //
  // — which is also why endWalk now routes its (previously discarded)
  // recordSkillUnlocks call through here instead of calling it directly.
  // Doing both is safe by construction, and it is what catches the two
  // TWO abilities that CANNOT complete mid-walk, both unlocked by a tally
  // completeWalk itself owns and which does not exist until the walk is over:
  // Night Eyes (duskWalks) and — as of the v19 collider wave — Sea Legs
  // (walks.seaside). Sea Legs was descoped in v18 and reinstated once water
  // became solid, so it is now genuinely the second case this guards, not the
  // hypothetical one the comment used to describe. completeWalk runs BEFORE
  // celebrateNewSkills in endWalk, which is what makes the fifth seaside walk
  // celebrate on the walk that earns it rather than the one after.
  // `ids` defaults to every skill the save now earns; a passed skill trial hands its own (game/trialhook.js onPass).
  function celebrateNewSkills(ids = unlockedSkills(progression.state)) {
    const added = progression.recordSkillUnlocks(ids);
    if (!added.length) return added;
    const session = sessionStore.get();
    // The burst is scene FX and needs a live walk; the card and the fanfare
    // do not, so an ability that only completes as the walk ends still gets
    // its moment.
    if (session?.fx) session.fx.burst(session.cat.position, 0xf2c14e, 26);
    audio.unlockFanfare();
    for (const id of added) celebration.show(skillShown(progression.state, id));
    hud.earnBadges?.(added);
    return added;
  }

  // The hook Stage 1 built for this: discoveries.js's pay() bumps the feat
  // tally and THEN emits 'discovery', so a listener here sees the fresh count.
  //
  // The check is deferred to a microtask, which is the difference between
  // catching most unlocks and catching all of them. Several feats are fed by
  // a tally recorded *alongside* the award rather than by the award itself
  // (feats.perch in game/interactions.js, feats.race in main.js,
  // progression.recordGreet for the two social feats), and at those sites the
  // award — and therefore this event — fires first. A microtask runs once the
  // whole synchronous award handler has unwound, by which point every one of
  // those siblings has landed too. It still resolves long before the next
  // frame, so the card is on screen in the same beat as the action.
  //
  // Coalesced: one cascade (Big Swat flattening three bins) emits three
  // discoveries and schedules exactly one check.
  let unlockCheckQueued = false;
  bus.on('discovery', () => {
    if (unlockCheckQueued) return;
    unlockCheckQueued = true;
    queueMicrotask(() => {
      unlockCheckQueued = false;
      celebrateNewSkills();
    });
  });

  // Set by startWalk from the place's pack (game/walkextras.js); every use is inside a walk.
  let createWaterDressing, createContactShadows, createClouds, createStripTiles, createPawPrints, createPlayerMarks, buildMapLayer, createMinimap, createGreetCue, createTraversalLive, NO_TRAVERSAL, traversalEventEffects, traversalTally, createHomeCats, addGatewayDressing, NO_GATES, createSplash, createPartyBalloons, createPushThroughs, createKnockables, createTippables, createToy, buildYarnBall, createFx, createScent, createCueCollectibles, startGrowthWatch, /** @type {typeof import('./walkextras.js').growthCardHtml} */ growthCardHtml, /** @type {typeof import('../ui/summaryfit.js').watchSummaryCard} */ watchSummaryCard;
  let /** @type {typeof import('./walkextras.js').rollWeather} */ rollWeather, createWeather, rainPuddleSpots, /** @type {typeof import('./walkextras.js').rollGhosts} */ rollGhosts, /** @type {typeof import('./walkextras.js').createGhosts} */ createGhosts, createYardDog, kittenPlan, createKittenEncounter, raceCourse, createRace, createClanFight, setupPatrolFights, createFightUi, dressGround, setupGoalsAndLife, setupCritters, wireChat, setupRival, setupIntruders; // (the last six are startWalk's own blocks: game/walkscenery.js, walksocial.js, walkrival.js)
  let /** @type {typeof import('./walkself.js').setupSelf} */ setupSelf, /** @type {typeof import('./walklook.js').setupLook} */ setupLook, /** @type {typeof import('./walkcast.js').setupCast} */ setupCast, /** @type {typeof import('./walkprops.js').setupGiftsAndDen} */ setupGiftsAndDen, /** @type {typeof import('./walkprops.js').setupProps} */ setupProps, /** @type {typeof import('./walkencounters.js').setupEncounters} */ setupEncounters, /** @type {typeof import('./walkstart.js').finishStart} */ finishStart, /** @type {typeof import('./walkend.js').createWalkTeardown} */ createWalkTeardown, /** @type {typeof import('./walkghosts.js').spawnGhosts} */ spawnGhostsFor, /** @type {typeof import('../render/shadowfit.js').createShadowFit} */ createShadowFit, /** @type {typeof import('../render/shadowfit.js').createNoShadows} */ createNoShadows; // (more of startWalk's blocks and the teardown: game/walkcore.js)
  let /** @type {ReturnType<typeof import('./walkend.js').createWalkTeardown>['freeWalk']} */ freeWalk, /** @type {ReturnType<typeof import('./walkend.js').createWalkTeardown>['takeBirthdayPhoto']} */ takeBirthdayPhoto; // (game/walkend.js): made by the first walk's start, so every use comes after it
  // spawnGhosts (game/walkghosts.js) reads the cloud, the player id, the session store, the block list and the pack's ghost factories as they stand when it runs.
  const spawnGhosts = (/** @type {Parameters<typeof spawnGhostsFor>[1]} */ mySession) => spawnGhostsFor({ getCloud, pid, sessionStore, blockList, rollGhosts, createGhosts }, mySession);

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

  // F6: the one door every walk start goes through (Explore, the den, a room
  // start, a walk picked up again). A place already loaded starts in the same
  // tick, exactly as startWalk always did, and a throw from the build comes
  // straight out. Otherwise the place is fetched first and home stays up:
  //   - the sound context is made now, inside the tap (iOS lets it start only
  //     there), not after the wait;
  //   - a wait longer than GETTING_READY_DELAY_MS says "Getting ready…" on
  //     the Explore button (a quicker one never shows it);
  //   - a second start while one waits is ignored ('busy'): one load, one walk;
  //   - the place came: the walk starts, unless one has started some other
  //     way meanwhile, the room it belonged to has changed (a room start whose
  //     room went, or another took its place; a solo, den or Rooftops start
  //     made before she joined one: startWalk would put her solo world on the
  //     room's line), or her place changed while it came (Change place, a
  //     room's start) ('dropped');
  //   - it did not: she stays home with one gentle line ('failed'). Online,
  //     the first failure (RELOAD_AFTER_FAILURES; any walk that starts clears
  //     the count) makes the line say the game will start fresh, and the next
  //     Explore reloads the page: the browser remembers a failed import, so
  //     trying again cannot help while the page lives. A failure offline
  //     says the place needs the internet, never counts and never reloads;
  //     back online, one tap tries (and fails fast) before the line appears.
  //     Only her own tap for a place not
  //     here reloads: a place already here just starts, and a room start
  //     (heard from the room, no tap of hers) never reloads, never counts and
  //     never offers it: it stays home with the plain line. A place this build
  //     does not have at all (AreaLoadError 'unknown') never counts: a reload
  //     cannot bring it.
  // Nothing here draws a random number, so a walk that waited is the same
  // walk, draw for draw, as one whose place was already here.
  // Resolves to 'started' | 'busy' | 'failed' | 'dropped'; a build throw on the
  // waiting path rejects it.
  let waiting = /** @type {number | null} */ (null); // the token of the start now waiting, else null
  // Holiday decor (src/world/holidaydecor.js, a lazy chunk): fetched only inside a window while the Settings choice is not Off,
  // and only once. A walk waits for it (a 5 kB file) for at most 4 s; if it fails (offline)
  // or hangs, the walk starts without it (a later walk finds the chunk bound, if it came by then).
  let decorMod = /** @type {typeof import('../world/holidayfinds.js') | null} */ (null), decorDressed = /** @type {ReturnType<typeof import('../world/holidayfinds.js').dress>} */ (null); // decorDressed: this walk's dressed place, for setLit
  let decorLoad = /** @type {Promise<void> | null} */ (null);
  function loadHolidayDecor() {
    if (decorMod || (!monthlyEvent() && ((settings.get('holidayDecor') ?? 'off') === 'off' || !activeHolidays().length))) return null;
    decorLoad ??= import('../world/holidayfinds.js').then((m) => { m.bind(DECOR_THREE); decorMod = m; }, () => { decorLoad = null; });
    return decorLoad;
  }
  // The parts of three.js the jobs chunk draws with (handed in, not imported there; the whole namespace must not be passed or the bundler keeps all of three).
  const JOB_THREE = { BufferAttribute: THREE.BufferAttribute, BufferGeometry: THREE.BufferGeometry, CanvasTexture: THREE.CanvasTexture, Color: THREE.Color, DoubleSide: THREE.DoubleSide, Group: THREE.Group, Mesh: THREE.Mesh, MeshBasicMaterial: THREE.MeshBasicMaterial, NormalBlending: THREE.NormalBlending, Points: THREE.Points, PointsMaterial: THREE.PointsMaterial, Raycaster: THREE.Raycaster, SRGBColorSpace: THREE.SRGBColorSpace, Sphere: THREE.Sphere, Vector3: THREE.Vector3 };
  const jobs = createWalkJobs({ jobThree: JOB_THREE, progression, pid, getPendingRoom, note }); // place jobs (src/jobs/, a lazy chunk), beside the place's own
  // Every startWalk counts itself, so a walk-on's moment can tell whether a
  // walk began some other way while it showed.
  let walksStarted = 0;
  let waitTokens = 0;
  let failures = 0;
  function startWalkWhenReady(opts = /** @type {{ duskMode?: boolean, roomSeed?: number | string, areaOverride?: string | null, resume?: unknown, arrive?: unknown, birthday?: boolean, suitUp?: boolean, cameFrom?: unknown }} */ ({})) {
    const areaId = opts.areaOverride ?? progression.state.area; crumb(`load:${areaId}`); // (the reports time the place's load from here: docs/telemetry.md)
    const inRoom = opts.roomSeed !== undefined;
    // Every start belongs to the room it was made in, or to none: a room left
    // (and perhaps another joined), or one joined, during the wait drops it.
    const roomAtCall = getPendingRoom();
    if (waiting !== null) return Promise.resolve('busy');
    const decorP = withPlaceStory(areaId, inRoom, loadHolidayDecor()), jobsP = jobs.load(areaId, inRoom);
    if (areas.loaded(areaId) && !decorP && !jobsP) {
      startWalk(opts);
      failures = 0;
      return Promise.resolve('started');
    }
    if (!inRoom && failures >= RELOAD_AFTER_FAILURES && isOnline()) {
      reloadPage();
      return Promise.resolve('failed');
    }
    audio?.getContext?.();
    const token = ++waitTokens;
    waiting = token;
    const timer = setTimeout(() => {
      if (waiting === token) getHomebase()?.setGettingReady?.(true);
    }, GETTING_READY_DELAY_MS);
    const done = () => {
      clearTimeout(timer);
      if (waiting === token) waiting = null;
      getHomebase()?.setGettingReady?.(false);
    };
    return Promise.all([areas.ensure(areaId), decorP && Promise.race([decorP, new Promise((r) => setTimeout(r, 4000))]), jobsP && Promise.race([jobsP, new Promise((r) => setTimeout(r, 4000))])]).then(
      () => {
        const stale = waiting !== token;
        done();
        if (stale || sessionStore.get() || getPendingRoom() !== roomAtCall || (inRoom && !roomAtCall)) return 'dropped';
        // startWalk reads her place again when there is no override: a place
        // changed during the wait would build somewhere other than what came.
        if ((opts.areaOverride ?? progression.state.area) !== areaId) return 'dropped';
        startWalk(opts);
        failures = 0;
        return 'started';
      },
      (err) => {
        done();
        note('area', err);
        const online = isOnline();
        const counts = !inRoom && err?.kind !== 'unknown' && online;
        if (counts) failures += 1;
        const reload = counts && failures >= RELOAD_AFTER_FAILURES;
        homeToast(reload ? phrase('start.notReadyReload') : !online ? phrase('start.notReadyOffline') : phrase('start.notReady'));
        return 'failed';
      },
    );
  }


  // `resume` is a walk picked up again (walkresume.js's note, main.js's boot):
  // the same seed and stamp build the same walk, then the cat, the treasures,
  // the goals and the tallies are put back. Solo only; never with a roomSeed.
  // `arrive` ({ x, z, yaw }) is where a walk walked on through a gate or a
  // border post begins (walkOn below): the cat starts there, facing in,
  // instead of at the spawn. Only the first camp walk's way and heading start
  // there too (from where she stands, as from a resumed spot; its heading
  // wins over the arrival's yaw); the spawn still seeds the race pad, the
  // kitten, the wanderer and the guided walk, and no stream is drawn from
  // differently.
  /** @param {any} [opts] */
  function startWalk({ duskMode = false, roomSeed, areaOverride, resume = null, arrive = null, birthday = false, suitUp = false, cameFrom = null } = {}) {
    walksStarted += 1;
    // The place's pack (F6), before anything touches the save: a start whose
    // place has not come is a mistake in the caller (every start goes
    // through startWalkWhenReady), and it must leave nothing half-done.
    const pack = areas.loaded(areaOverride ?? progression.state.area);
    if (!pack) throw new Error(`Whisker Walk: area "${areaOverride ?? progression.state.area}" is not loaded; start walks with startWalkWhenReady`);
    // The Farm's animals and the Fair's rides and games come with their place.
    const { createFarmAnimals, createFairLive, createFairShow, createMarketLive, createPeopleKit, lodNearFor } = pack.life;
    // Weather, ghosts, the yard dog, the kitten and the race come beside the place (game/walkextras.js).
    ({ rollWeather, createWeather, rainPuddleSpots, rollGhosts, createGhosts, createYardDog, kittenPlan, createKittenEncounter, raceCourse, createRace, startGrowthWatch, growthCardHtml, watchSummaryCard } = pack.life.walk);
    ({ createWaterDressing, createContactShadows, createClouds, createStripTiles, createPawPrints, createPlayerMarks, buildMapLayer, createMinimap, createGreetCue, createTraversalLive, NO_TRAVERSAL, traversalEventEffects, traversalTally, createHomeCats, addGatewayDressing, NO_GATES, createSplash, createPartyBalloons, createPushThroughs, createKnockables, createTippables, createToy, buildYarnBall, createFx, createScent, createCueCollectibles, createClanFight, setupPatrolFights, createFightUi, dressGround, setupGoalsAndLife, setupCritters, wireChat, setupRival, setupIntruders } = pack.life.walk); ({ setupSelf, setupLook, setupCast, setupGiftsAndDen, setupProps, setupEncounters, finishStart, createWalkTeardown, spawnGhostsFor, createShadowFit, createNoShadows } = pack.life.walk); if (!freeWalk) ({ freeWalk, takeBirthdayPhoto } = createWalkTeardown({ renderer, camera, composerRig, player, hud, touchUI, audio, music, album, denShop, sessionStore, clearPendingRoom }));
    // A visit prize held for the tap (styles A and C) goes on FIRST, before
    // anything below reads state.equipped (the avatar, the collar/crown
    // perks). Style C never dims and A lets go after its reveal, so Start,
    // the den button, or a room partner's start can all land while the
    // present is still up. Every walk comes through here (beginWalkFromHomebase
    // solo, beginDenWalk, and rooms.js's startWalk thunk for room starts),
    // which is why it lives here and not in each caller. A no-op when nothing
    // is pending, so a cycle-back's outfit is never touched; the card itself
    // still closes with 'walk' in getHomebase().hide() below.
    // (Not on a walk picked up again: that launch is not a new visit, and a
    // prize put on now could change the walk being rebuilt, dusk included.)
    if (!resume) progression.wearPendingVisitPrize();
    // Read ONCE per walk, here, and passed down from this one place. Every
    // system below that cares (fx, skyLife, weather, and now the water and the
    // wind) wants the same answer, and the two new ones are on the 60Hz path —
    // re-querying a setting per frame is exactly what this snapshot exists to
    // prevent.
    const reducedMotion = prefersReducedMotion(settings); // the switch or the device's setting
    const tier = qualityAdapter.beginWalk({
      reducedMotion: settings.get('reducedMotion'), // quality: the in-game switch only (the owner's to change)
      override: settings.get('quality'),
      nowMs: performance.now(), place: areaOverride ?? progression.state.area,
    });
    // BEFORE ANY WORLD GEOMETRY EXISTS. render/textures.js builds its tiles lazily at first use and memoises them for the
    // app's lifetime, so the tier that is set when the first textured prop is built is the tier that walk gets and every
    // later walk inherits. Setting it after the build would give the first walk of a session the wrong one, permanently.
    setCrowdStride(tier.name !== 'low'); // the crowd's legs bend as they walk on the high rungs, stiff on the low (cat/stride.js)
    setTextureTier(tier);
    // The bottom rung: the pooled Points life is not drawn (render/baregate.js). Before the build, so every Points made after it is gated; adaptquality turns it off on any other rung.
    if (tier.bare) setBareGate(THREE.Points, true);
    // The shared per-walk stream. In a room walk every client seeds it from
    // the same roomSeed, so co-walkers agree about the world only as long as
    // they take the SAME DRAWS IN THE SAME ORDER. Solo it is Math.random and
    // draw order does not matter at all, which is exactly why an ordering
    // mistake here is invisible until two people walk together.
    //
    // WARNING — do not give this stream a lazy or conditional consumer.
    // Everything below draws from it during startWalk, unconditionally and in
    // a fixed order. One system does draw AFTER the walk has begun: the scent
    // module (createScent's rng). It has TWO callers, both per-frame and both
    // behaviour-dependent: v18's Twitchy Nose trail (scent.js's trailTo, via
    // game/interactions.js's updateSenses; only when the skill is unlocked and
    // the player moves) and v21's quest trail (questscent.js's questTrailStep,
    // same updateSenses; every 1.2-4 s of an active quest, skill or no skill).
    // Their draws only jitter local decals, nothing that must agree between
    // co-walkers. That is safe TODAY for one reason and one reason only — the
    // scent module is the sole post-startWalk consumer of walkRng, so its
    // draws, however irregular, can never fall between two other systems'
    // draws and shift them. It is NOT safe because the draws are rare.
    //
    // The moment a second SYSTEM draws from walkRng after startWalk returns,
    // co-walkers with different draw histories (a Twitchy Nose player vs one
    // without, a quester vs a bystander) would pull different values for it
    // and the two worlds would silently diverge. If you need mid-walk
    // randomness, give the new system its own seeded stream (sky life already
    // does this — see the note further down) rather than adding a second lazy
    // consumer here.
    //
    // Solo, the stream is seeded as well (mid-walk resume): the seed is noted
    // while the walk is on, and a walk picked up again draws the same weather,
    // secrets, quest and goals from it. So draw order now matters solo too:
    // a solo draw that depends on the save must not sit on this stream (see
    // soloGiftRng). soloSeed is undefined in a room walk.
    //
    // The guided first walk and the first camp walk (game/guidewalk.js): which
    // lesson this walk has, from the save and the walk's own facts. A guided
    // first walk is plain daylight: never dusk, and its seed is one whose
    // weather roll (the stream's first draw, below) says clear, so the walk
    // is an ordinary walk in every draw and a walk picked up again from the
    // same seed is clear again.
    const lessonArea = areaOverride ?? progression.state.area;
    const lessonPlan = lessonFor(progression.state, {
      areaId: lessonArea, room: roomSeed !== undefined, resume,
      hasCamp: !!campLayout(lessonArea),
    });
    if (lessonPlan?.kind === 'first') duskMode = false;
    const soloSeed = roomSeed === undefined
      ? (resume?.seed ?? (lessonPlan?.kind === 'first' ? newClearSeed((seed) => rollWeather(mulberry32(seed)) === 'clear') : newWalkSeed()))
      : undefined;
    const walkRng = mulberry32(roomSeed ?? soloSeed);
    const state = progression.state;
    // areaOverride: a joiner who hasn't unlocked the host's area still walks
    // there for this one co-walk, without progression.setArea persisting an
    // area they haven't actually earned.
    const areaId = areaOverride ?? state.area;
    // The den (Task 7.2): a small indoor area with its own build signature
    // (den.build(scene, { placed })) and a stack of walk-system guards below
    // — no weather/secrets/quest/strays/goals/race/goldMice/sky-life indoors,
    // but ghosts still visit and the kitten's home-stage still shows up.
    const isDen = areaId === 'den' || areaId === 'garden' || areaId === 'upstairs' || areaId === 'playroom' || areaId === 'skyreach'; // the Secret Garden and the den's Upstairs are built like the den: a small place with no weather systems of the outdoor kind, no strays, goals or map
    // Indoors (indoor.js: the den and the Old House): no weather, secrets,
    // strays, legend or sky birds. Daily goals and the corner map are the den's
    // own guards: the den has neither, the house has both (Old House D11, D12).
    // Every other guard below stays the den's own (its zoom cap, its
    // furniture, its cats, its shop).
    const indoor = isIndoor(areaId);
    // A walk picked up again keeps its stamp: the same border warrior, the same song.
    const walkStamp = resume?.stamp ?? 'walk-' + Date.now();
    const scene = new THREE.Scene();
    scene.environment = envMap;
    // scene.environmentIntensity is set a little further down, by
    // composerRig.applyLighting — it depends on eveningLook (walkDusk), which
    // is not resolved until after the dusk block below.
    if (tier.postFx) {
      composerRig.ensure(tier.msaaSamples);
      composerRig.attachScene(scene); // point the composer's RenderPass at this walk's scene
    }
    // The key light's colour, position and intensity live in render/rig.js,
    // with the reasoning that tuned them.
    const sun = createSun();
    scene.add(sun);
    const [areaData, ground, fill, dressing, gates, teleColliders, decals, wind] = buildPlace(
      NO_GATES, addGatewayDressing, areaId, createContactShadows, isDen, pack, progression, reducedMotion, scene, settings, state, tier,
    );
    // Holiday decor: only when its chunk came (inside a window, not Off); a failure never stops the walk.
    if (decorMod) {
      try { decorDressed = decorMod.dress(areaId, scene, areaData, { pick: settings.get('holidayDecor'), reducedMotion, sparse: tier.name === 'low' || tier.rung >= 4 }); if (decorDressed) decorMod.setLit(decorDressed, winterLitFor(state, areaId, settings.get('holidayDecor')) ?? 0, { justLit: takeRipple(areaId), reducedMotion, clock: () => sessionStore.get()?.walkTime ?? 0 }); } catch (err) { note('area', err); }
    }
    // POIs are authored as "interesting spots" and several sit dead-center
    // on scenery (the park fountain, the parked car) — fine as vibes, but
    // race rings and quest objects placed there are unreachable: player
    // collision stops the cat outside collider.r + 0.35, while the ring
    // cross check needs < 1.2 and quest completion < 2. clearSpot is
    // deterministic, so the shared-seed race course stays identical across
    // devices (it derives from static area data only).
    //
    // `waters` joins that list in v20, now that water blocks: a ring in the
    // pond is exactly as uncrossable as a ring inside the fountain, and race.js
    // checks ONLY the current ring with no skip and no timeout, so either
    // stalls the whole daily race. No shipped POI moves because of it (v19
    // relocated the one that would have) — it is the guard rail, not a fix.
    const walkPois = areaData.pois.map((p) => clearSpot(p, areaData.colliders, areaData.bounds, areaData.waters));

    const [pace, suitLook, cat, active, myScarKey, startView] = setupSelf(
      areaData, areaId, camera, ground, player, progression, reducedMotion, scene, settings, state, suitUp,
    );

    const equipped = state.equipped;
    const [duskActive, weather, duskGround, duskLookNow, eveningLook, countsDusk] = setupLook(
      areaData, areaId, cat, composerRig, createWeather, duskMode, equipped, fill, ground, indoor, pack, progression, rainPuddleSpots, reducedMotion,
      rollWeather, roomSeed, scene, state, sun, tier, walkRng,
    );

    const [critters, collectibleMeshes, quest, questGiver, questObject, secrets] = setupCritters(
      areaData, areaId, camera, createPeopleKit, duskActive, equipped, ground, hud, indoor, isDen, lodNearFor, qualityAdapter, reducedMotion, resume,
      roomSeed, scene, soloSeed, walkPois, walkRng, weather,
    );

    const [strayCats, bdayLife, bdayOn, bdayPerClan, bdaySpeaker, clanCats, lesson, roomAtStart, campMarker, colonyWalk, clanWalkable, setClanBuddyEnd, borderFoe, borderScars, wanderName] = setupCast(
      areaData, areaId, arrive, birthday, getPendingRoom, ground, indoor, isDen, lessonPlan, pace, pack, pid, progression, reducedMotion, resume, roomSeed,
      scene, soloSeed, state, tier, walkStamp,
    );
    const remotes = createRemoteCats(scene, { reducedMotion, ground, suitLook });

    const [denCats, gifts] = setupGiftsAndDen(
      areaData, areaId, createHomeCats, ground, isDen, progression, reducedMotion, roomSeed, scene, soloSeed, state, strayCats,
    );
    const [carry, yarnSpot, toy, knockables, playerMarks, pushThroughs, rests, scent, tippables, toyGhost, bdayPlan] = setupProps(
      areaData, areaId, bdayLife, bdayOn, bdayPerClan, bdaySpeaker, buildYarnBall, cat, clanCats, createKnockables, createPlayerMarks, createPushThroughs,
      createScent, createTippables, createToy, dressing, gates, ground, isDen, progression, reducedMotion, remotes, roomSeed, scene, soloSeed,
      teleColliders, walkRng,
    );

    const [fairShow, fairLive, farm, market, traversalLive] = setupAreaLive(
      NO_TRAVERSAL, active, areaData, areaId, audio, camera, carry, cat, celebrateNewSkills, createFairLive, createFairShow, createFarmAnimals,
      createMarketLive, createPeopleKit, createTraversalLive, critters, () => session, ground, hud, lodNearFor, log, progression, qualityAdapter,
      reducedMotion, roomSeed, scene, settings, soloSeed, tier, traversalEventEffects, traversalTally, weather,
    );

    // Live contact decals for everything that moves, registered now that the
    // movers exist. The cat first and by name: it is on screen 100% of the
    // time and VISUAL-PASS.md's Wave 6 note says out loud that a lot of what
    // reads as "flat cat" today is really "cat with no shadow contact". Its
    // decal is the single most valuable instance in this whole rig.
    //
    // No radius is passed for any of them — the rig measures each object's own
    // footprint once, here, and then only ever moves it. Strays and critters
    // are fixed lists for the life of the walk (both modules spawn everything
    // up front), so one registration pass covers them; ghosts arrive from an
    // async cloud fetch and register themselves in spawnGhosts.
    //
    // Remote co-walkers are deliberately NOT registered: remotecats.js builds
    // and drops cats as presence changes, so they would need a subscribe/
    // unsubscribe channel the rig does not have, and they are the one mover
    // class that only exists in a room walk. A later wave can add them.
    decals.follow(cat);
    for (const stray of strayCats.strays) decals.follow(stray.group);
    for (const c of clanCats.list) decals.follow(c.group);
    for (const critter of critters.list) decals.follow(critter.figure ?? critter.group);
    for (const critter of critters.list) if (critter.people?.[1]) decals.follow(critter.people[1].figure); // a pair's child (R26)
    for (const g of farm.groups) decals.follow(g);
    if (fairShow) for (const g of fairShow.groups) decals.follow(g);
    for (const g of market.groups) decals.follow(g);
    for (const dc of denCats.list) decals.follow(dc.group);

    // The shadow camera used to be nailed to the world origin at +/-70 so it
    // could cover the whole 110m area at once, which bought 6.8cm texels on the
    // high tier and 13.7cm on the low — too coarse for anything smaller than a
    // parked car, the cat included. createShadowFit follows the view instead
    // and tightens to tier.shadowFitRadius, and does the texel snapping that
    // makes a moving shadow camera viable at all. It owns mapSize, the frustum,
    // normalBias and sun.position from here on; see render/shadowfit.js.
    // The lite rung (quality.js LITE) has no shadow pass: the same rig shape,
    // empty, and a sun that casts nothing.
    const shadows = tier.shadows === false ? createNoShadows(sun) : createShadowFit(sun, camera, {
      radius: tier.shadowFitRadius,
      mapSize: tier.shadowMapSize,
    });
    // The bias and the caster rule live in render/rig.js, with the reasoning
    // behind every number in them.
    sun.shadow.bias = SUN_BIAS;
    assignShadowCasters(scene);
    // The shadow-light rung: small parts (a cat's eyes, paws, whiskers) stop
    // casting. Only ever turns casting off, and reads no random stream.
    if (tier.shadowMinPart > 0) trimShadowCasters(scene, tier.shadowMinPart);
    const [ambient, balloons, duskLawn, fish, grass, paws, splash, waterDress] = dressGround(
      areaData, areaId, camera, cat, createPartyBalloons, createPawPrints, createSplash, createWaterDressing, duskGround, duskLookNow, eveningLook, ground,
      isDen, pack, progression, reducedMotion, scene, tier, weather, yarnSpot,
    );

    const [areaLife, goals, holdGoals, jobPick] = setupGoalsAndLife(
      areaData, areaId, audio, createPeopleKit, critters, decals, eveningLook, fill, ground, isDen, jobs, lesson, lodNearFor, log, player, progression,
      qualityAdapter, reducedMotion, resume, roomAtStart, roomSeed, scene, sessionStore, settings, state, sun, tier, toy, walkRng, weather, yarnSpot, walkOn, denShop,
    );
    crumb(`walk:${areaId}`);
    const [session] = buildSession(
      ambient, areaData, areaId, areaLife, balloons, cameFrom, camera, campMarker, carry, cat, clanCats, collectibleMeshes, colonyWalk, countsDusk,
      createClouds, createFx, critters, decals, denCats, dressing, duskActive, duskLawn, duskMode, equipped, eveningLook, fairLive, farm, fish, gates,
      gifts, goals, grass, ground, holdGoals, indoor, knockables, lesson, market, paws, playerMarks, pushThroughs, quest, questGiver, questObject,
      reducedMotion, remotes, rests, resume, roomSeed, scene, scent, secrets, shadows, soloSeed, splash, state, strayCats, tier, tippables, toy, toyGhost,
      traversalLive, walkStamp, waterDress, weather, wind, yarnSpot,
    );
    sessionStore.set(session);
    session.jobsMod = jobs.mod; session.job = !jobPick ? null : jobs.start(jobPick, { session, hud, camera, scene, player, audio, log, progression, ground, reducedMotion, people: createPeopleKit, pace: placePace(pace, areaId), hudRoot: document.getElementById('hud'), split: !!globalThis.location?.search?.includes('split=1') || !!globalThis.document?.documentElement?.classList?.contains('coop-split'), roomSeed, note, onBlockedTrouble: (/** @type {string} */ text) => hud.toast(text) }, resume, areaLife); // the walk's place job (src/jobs/live.js), torn down in freeWalk
    // The birthday Gathering, now that the walk's fx and HUD are here. A
    // birthday visit to a Pines she has not opened is not counted as a Pines
    // walk (endWalk), so her progress stays as it was.
    session.birthday = bdayPlan ? bdayLife.createBirthdayGathering(scene, bdayPlan, {
      name: birthdayCatName(state),
      showNames: true,
      reducedMotion,
      ground,
      burst: (/** @type {BurstArgs[0]} */ p, /** @type {BurstArgs[1]} */ colour, /** @type {BurstArgs[2]} */ n, /** @type {BurstArgs[3]} */ o) => session.fx?.burst?.(p, colour, n, o),
      toast: (/** @type {string} */ text) => hud.toast(text),
      onBlown: () => noteCandlesBlown(),
      boom: () => audio?.firework?.(),
      onPhoto: () => takeBirthdayPhoto(session),
      pixelRatio: renderer?.getPixelRatio?.() ?? 1,
    }) : null;
    session.birthdayVisit = (!!birthday || bdayOn) && !bdayCountsWalk(state, areaId);

    // golden mice: personal, position-static, award-local — no wire events,
    // so this is co-walk safe without touching walkRng or session.net at
    // all. areas without an entry in GOLD_MICE (none currently, but future
    // areas like the den) get an inert stub instead of a lookup throw.
    session.goldMice = areaId in GOLD_MICE
      ? createGoldMice(scene, areaId, new Set(progression.state.golden), {
        ground, rng: ownStream(roomSeed ?? soloSeed, GOLD_PHASE_SALT),
      })
      : NO_GOLD_MICE;

    // Found outfits: this walk's one find (foundwear/), planned off its own
    // salted stream from the walk's seed, never walkRng: the room seed on a
    // co-walk, so both devices put it on the same spot in the same place
    // (areaId is the room's, a Legacy child's areaOverride into the Woods
    // included), against the room as it is now with her own key in it. None
    // in the den, on the guided first walk, in a place with no spots, or in a
    // room whose members do not all carry the same key. Built after the
    // shadow sweep, so it is never a caster. The chime plays from onNear.
    const findPlan = planFind({
      areaId, isDen, lessonKind: lessonPlan?.kind ?? null, seed: roomSeed ?? soloSeed,
      roster: roomSeed !== undefined ? roomFindRoster(roomAtStart?.roster ?? [], pid) : null,
    });
    session.find = findPlan
      ? createFind(scene, {
        plan: findPlan,
        item: pickFindItem(foundWearIn(areaId), progression.state.unlocked.accessories, findPlan.roll),
        ground, reducedMotion, onNear: () => audio.findChime?.(),
      })
      : NO_FIND;
    // The holiday errand's finds (world/holidayfinds.js, only when its chunk came): off the same seed as the outfit find, its own stream.
    session.holidayFinds = null; session.cueTakes = createCueCollectibles?.(session, scene, { reducedMotion }) ?? null; // (?cues=1: Twinkles on what lies about)
    // The story card (ui/storycard.js, a lazy chunk; game/walkcards.js): only in a place with a story; it shows by itself on the every arrival there and from the pause card's Story button.
    startStoryCard(session, areaId, sessionStore, note, () => ({ place: areaId, progression, visits: state.walks[areaId] ?? 0, lesson: session.lesson, deepOn: crystalDeepOn(), touch: getIsTouch(), jobCard: true, job: jobs.cardJob(areaId, state, roomSeed, session) }));
    // The skill trial (src/trials/, a lazy chunk; game/trialhook.js): session.trial on a solo walk in a course place once a trial skill's bar is full, or held (replay).
    startTrials(session, { sessionStore, progression, areaId, roomSeed, hud, player, overlay, celebration, note, onPass: (id) => celebrateNewSkills([id]) });
    startPlaceStory(session, { sessionStore, areaId, roomSeed, resumed: !!resume, note, walk: { scene, areaData, ground, player, camera, hud, audio, haptics, log, critters, people: createPeopleKit, progression, reducedMotion, seed: roomSeed ?? soloSeed } }); // src/placestory/
    if (decorMod) {
      try { session.holidayFinds = decorMod.holidayFinds(scene, { areaId, pick: settings.get('holidayDecor'), seed: roomSeed ?? soloSeed, isDen, lessonKind: lessonPlan?.kind ?? null, ground, reducedMotion, onNear: () => audio.findChime?.(), owned: progression.state.unlocked.accessories, monthly: progression.state.monthly }); } catch (err) { note('area', err); }
    }
    session.fightButtons = settings.get('fightButtons'); // read by the fights built just below
    const [clanHome, myBorderIds, occluders, ownedMovesNow, picks] = setupIntruders(
      active, areaData, areaId, audio, camera, cat, clanWalkable, createClanFight, createFightUi, createStripTiles, decals, ground, hud, isDen, log,
      myScarKey, onScarsChanged, pace, pid, player, progression, reducedMotion, renderer, scene, session, walkStamp, wind,
    );
    setClanBuddyEnd((cat, reason, secs) => endClanPatrol(session, cat, reason, secs));

    setupRival(
      active, areaData, areaId, audio, borderFoe, borderScars, cat, clanCats, clanHome, clanWalkable, ground, hud, isDen, log, myBorderIds, myScarKey,
      occluders, onScarsChanged, ownedMovesNow, pace, picks, pid, player, playerMarks, progression, reducedMotion, resume, roomSeed, scene, session,
      setupPatrolFights, soloSeed, state, tier, walkStamp, camera,
    );
    // A walk picked up again (never the den) says so instead.
    const welcome = resume
      ? resumeWelcome(placeName(areaId, progression.state.edition, CATALOG) || areaData.name)
      : isDen ? null : homeWelcome(areaId, progression.state);

    setupEncounters(
      areaData, areaId, audio, cat, createKittenEncounter, createRace, createYardDog, decals, duskLookNow, ground, hud, jobs, kittenPlan, lesson, log,
      player, progression, raceCourse, reducedMotion, roomSeed, scene, session, soloSeed, state, walkPois,
    );

    wireChat(
      applyRemoteEvent, areaId, awardStrayGreet, blockList, buttonUses, getPendingRoom, hud, jobs, pid, progression, remotes, roomSeed, scene, session,
      sessionStore, settings, state, touchUI,
    );

    // Ghost visits (Task 4): cross-walk friends occasionally show up as a
    // translucent visitor on a SOLO walk only — a room co-walk already has
    // live remote pets rendered via `remotes`, and ghosts/rooms don't mix
    // (see the plan's "ghosts solo-only" note). Fetching friendships +
    // profiles is unavoidably async, so ghosts pop in a moment after the
    // walk starts; that's fine. Not in an area with no strays (the
    // Rooftops, R8): ghosts.js stands a ghost anywhere over the area's middle
    // at ground level, and there that is inside a pitched roof, the street
    // below or a yard wall.
    if (roomSeed === undefined && MP && areaData.strays !== false && !areaData.strayCap) spawnGhosts(session);

    finishStart(
      areaData, areaId, arrive, audio, birthday, buildMapLayer, camera, carry, cat, catVoice, celebration, createGreetCue, createMinimap, denShop, eveningLook, fairLive,
      farm, getHomebase, getIsTouch, ground, hud, isDen, lesson, log, market, music, overlay, player, progression, resume, roomSeed, scene, session,
      sessionStore, settings, startGrowthWatch, startView, state, strayCats, touchUI, walkStamp, wanderName, weather, welcome,
    );
  }

  // A crossing the last endWalk made, handed to main.js once (takeCrossing).
  let lastCrossing = /** @type {{ to: string, picked: boolean, clan: boolean } | null} */ (null);
  function takeCrossing() {
    const c = lastCrossing;
    lastCrossing = null;
    return c;
  }

  // The walk's end, in two halves (world map step 3): bankWalk keeps what the
  // walk earned, freeWalk takes the walk down. endWalk is the two with the
  // summary card between; walkOn below is the two with the gate's moment.
  //
  // bankWalk(session, { together, crossTo, ledBy }) -> what the summary shows.
  // Everything a walk's end does before the teardown, in this order: the walk
  // counted, scars, a crossing's pick, skills, the streak, the profile push,
  // the record, the kitten, what the cat carried home. The session is still
  // live throughout.
  function bankWalk(/** @type {NonNullable<ReturnType<typeof sessionStore.get>>} */ session, { together = null, crossTo = null, ledBy = null } = {}) {
    // Who was here, read before the teardown below drops the room.
    const walkedWithNames = session.net ? session.remotes.list.map((/** @type {{ petName: string }} */ r) => r.petName) : [];
    // session.areaId is the area actually walked (set in startWalk from
    // areaOverride ?? state.area) — pass it explicitly so a den walk (which
    // never persists state.area) increments walks.den, not whatever other
    // area state.area still points at.
    // Fight moves and scars: a walk fades her scars (R1); when what her cat
    // shows changed, her brother's screen and the cloud profile follow.
    const scarsBefore = JSON.stringify(progression.catScars(scarKey(progression.state)));
    // A new child whose very first walk was with someone else had a person to
    // show them: no guided walk starts by itself after it (the menu's "Play
    // the first walk again" still does).
    if (session.net && progression.state.tutorial?.first === null) progression.setTutorialFirst('skipped');
    const stampBefore = progression.state.walks[session.areaId];
    progression.completeWalk(session.areaId, { dusk: session.countsDusk, countArea: !session.birthdayVisit });
    // The passport's new stamp: her first walk in a place (this session's line only; nothing is saved for it).
    const stampName = !(stampBefore >= 1) && progression.state.walks[session.areaId] >= 1 ? placeName(session.areaId, progression.state.edition, CATALOG) : '';
    if (JSON.stringify(progression.catScars(scarKey(progression.state))) !== scarsBefore) onScarsChanged();
    // A crossing: this walk counted toward the gate above; now pick the place.
    let /** @type {string[]} */ crossLines = [];
    lastCrossing = null;
    if (crossTo) {
      const out = crossingOutcome({ crossTo, ledBy, together: together ?? walkedWithNames, pick: (/** @type {string} */ id) => pickOnCrossing(progression, CATALOG, id, { guest: !!ledBy }), catalog: CATALOG, edition: progression.state.edition, touch: !!getIsTouch() });
      crossLines = out.lines;
      lastCrossing = { to: crossTo, picked: out.picked, clan: true };
    }
    // v18 Task 1.4: persist whatever this walk earned. Ordered AFTER
    // completeWalk on purpose — completeWalk is what bumps duskWalks, so the
    // fifth dusk walk unlocks Night Eyes at the end of that same walk rather
    // than the next one.
    //
    // v18 Task 2.7: the return value is no longer discarded. This is the same
    // recordSkillUnlocks(unlockedSkills(state)) call it always was, now routed
    // through celebrateNewSkills so anything that completed here — Night Eyes
    // can ONLY complete here, since its duskWalks tally is completeWalk's —
    // gets the card and the fanfare rather than being stored
    // in silence. Placed before the teardown below, while session.fx and
    // session.cat are still live, so the burst has somewhere to land.
    //
    // It cannot double-fire against a mid-walk celebration: an ability
    // already celebrated is already in state.skills, so recordSkillUnlocks
    // returns [] for it here.
    celebrateNewSkills();
    // Daily streak: recorded (and any bonus added) BEFORE `earned` below is
    // computed, so the streak bonus is folded into this walk's own "whisker
    // points" total rather than silently landing in the next walk's earned
    // count.
    const today = new Date().toISOString().slice(0, 10);
    const streak = progression.recordStreakWalk(today);
    if (streak.bonus > 0) progression.addPoints(streak.bonus);
    pushProfileNow(); // refresh the public profile (rank/equip may have changed) while a petName exists

    // compute summary numbers while the session is still live
    const earned = walkEarned(progression.state, session); // paws earned, never minus what she spent (a den shop buy)
    // Den walks carry no goals (session.goals is null there) — the summary
    // below hides the goals stat entirely rather than show "0/3".
    const goalsDone = session.goals ? session.goals.goals.filter((/** @type {{ done?: boolean }} */ g) => g.done).length : 0;
    const isRecord = progression.recordWalkScore(earned);
    const discoveries = session.discoveryCount;
    const friendsGreeted = session.catsGreeted;
    const walkedWith = together ?? walkedWithNames;
    // kitten stage 2 is transient — set at the end of the "meet" walk (see
    // handleInteract's 'kitten' branch) and promoted to 3 right here, at
    // that same walk's summary, so "Mochi followed you home" lands on the
    // walk where she actually started following.
    const mochiArrived = progression.state.kitten.stage === 2;
    if (mochiArrived) progression.setKittenStage(3);
    // v21 3b — What the cat carried home. Whatever is still in the mouth goes
    // to the den as a keepsake; anything set down somewhere new leaves a
    // private mark here. Marks only: no points, no feat, no wire.
    let broughtHome = null;
    for (const { area, mark } of walkEndMarks(session.carry.mouth, session.areaId, Date.now())) {
      if (progression.addMark(area, mark) && mark.kind === 'den') broughtHome = mark.item;
    }
    // (end of what the cat carried home)
    // The guided first walk's own lines, in place of the goals tile: the walk
    // had a lesson, not goals. The guide's name goes in as text.
    const firstLesson = session.lesson?.kind === 'first' && !session.lesson.skipped ? session.lesson : null;
    const guideLines = firstLesson ? guideSummaryLines(firstLesson, progression.state.walks) : [];
    session.winterLights?.finish(); // Light the Lights: this walk's sparks go to this place
    const winterLines = /** @type {string[]} */ ([...(session.winterLights?.lines() ?? []), ...progression.takeSeedFind()]); // (a found seed packet rides on the summary's lines)
    return { winterLines, earned, isRecord, streak, goalsDone, discoveries, friendsGreeted, walkedWith, mochiArrived, broughtHome, guideLines, firstLesson, crossLines, stampName };
  }

  function endWalk({ crossTo = null, ledBy = null, together = null } = {}) {
    const session = sessionStore.get();
    if (!session) return;
    crumb(`leave:${session.areaId}`);
    crumb('walk-end');
    onWalkEnded();
    const banked = bankWalk(session, { together, crossTo, ledBy });
    const { earned, isRecord, goalsDone, discoveries, friendsGreeted, walkedWith, guideLines, firstLesson, crossLines, stampName } = banked;
    const lines = bankedLines(banked, { html: true });
    const crossHtml = crossLines.map((l) => `<div class="best-line">${escapeHtml(l)}</div>`).join('');
    const guideHtml = guideLines.map((l) => `<div class="best-line guide-line">${escapeHtml(l)}</div>`).join('');
    // Read before the teardown below, like the numbers above.
    const portrait = session.portrait;
    const reduced = prefersReducedMotion(settings);
    const summaryHtml = `<div class="summary-card">
      ${isRecord ? bestWalkConfetti(earned, { reduced }) : ''}
      <div class="screen-panel summary-panel"><div class="summary-body">
      ${portrait ? `<img class="screen-cat" src="${escapeHtml(portrait)}" alt="">` : ''}
      <h1>Home again!</h1>
      <div class="summary-cheer">${escapeHtml(summaryCheer(earned, discoveries))}</div>
      ${lines.best
        ? `<div class="record-banner">${lines.best}</div>`
        : `<div class="best-line">your best: ${progression.state.bestWalk} ${PAW}</div>`}
      ${summaryStatsHtml({ earned, discoveries, friendsGreeted, goalsDone, hasGoals: !!session.goals && !firstLesson, treats: session.market?.treats ?? undefined })}
      ${guideHtml}${nextSummaryHtml(progression.state)}
      ${walkedWith.length ? `<div class="best-line">explored with: ${walkedWith.map(escapeHtml).join(', ')}</div>` : ''}
      ${lines.streak ? `<div class="best-line">${lines.streak}</div>` : ''}
      ${lines.mochi ? `<div class="best-line">${lines.mochi}</div>` : ''}${lines.winter ? `<div class="best-line">${lines.winter}</div>` : ''}
      ${lines.brought ? `<div class="best-line">${lines.brought}</div>` : ''}${growthCardHtml(progression.state)}${wishSummaryHtml(progression.state)}
      ${stampName ? `<div class="best-line">${escapeHtml(phrase('passport.stamp', stampName))}</div>` : ''}${crossHtml}
      </div><div class="summary-foot"><div class="summary-more" aria-hidden="true">▼ more</div><button id="btn-summary-continue" class="primary">Continue${padTag('⟦confirm⟧')}</button>
      </div></div>
    </div>`;

    freeWalk(session);

    overlay.innerHTML = summaryHtml;
    countUp(overlay, { reduced });
    overlay.classList.remove('hidden'); watchSummaryCard(overlay);
  }

  // The summary's own lines for what a walk walked on from banked, for
  // main.js to toast (onWalkedOn): a new best, a streak bonus, the kitten,
  // what she brought home (bankedLines, the summary card's words).
  function arrivalLines(/** @type {ReturnType<typeof bankWalk>} */ banked) {
    const { best, streak, mochi, brought } = bankedLines(banked); // the Winter Lights lines are on the end-of-walk card only, never a toast
    return [best, streak, mochi, brought, banked.stampName ? phrase('passport.stamp', banked.stampName) : null].filter(Boolean);
  }

  // The next walk of a walk-on could not be built (a throw in startWalk at
  // the moment's end): "Off to ..." must not stay up with no way on. As a
  // start whose place did not come, she goes home with the gentle line (the
  // walk just left is already banked, so the save still goes up); a walk
  // left half-built starts the page fresh, as a walk picked up again does
  // (walkresume.js pickUpWalk).
  function cannotStart(/** @type {unknown} */ err) {
    note('walk', err);
    console.warn('Whisker Walk: the walk-on could not start the next walk', err);
    if (sessionStore.get()) { reloadPage(); return; }
    overlay.innerHTML = '';
    overlay.classList.add('hidden');
    try { getHomebase()?.show?.(); } catch (homeErr) { note('walk', homeErr); }
    homeToast(phrase(isOnline() ? 'start.notReady' : 'start.notReadyOffline'));
    onWalkedOn([]);
  }

  // walkOn({ via, ledBy, guest }) -> Promise of 'walked' | 'refused' |
  // 'failed' | 'dropped'. THE one way through a gate (world map step 3) or a
  // border post (Task 10): the walk is banked quietly (no summary), a short
  // "Off to the Farm!" moment shows, and the next walk starts by itself just
  // inside the twin gate or post, or at the spawn for a post with no twin.
  //   - 'refused': no walk, a gate or post this walk does not have (`via`
  //     names a gate end or a post of this walk's place; her own post in
  //     Clan Edition only, a guest's in either), or a walk-on already under way.
  //   - The next place already here (the usual case: it is prefetched as she
  //     nears the gate): banked, freed and the moment up before this returns,
  //     so there is no session right after the call; 'walked'.
  //   - Not here: the walk stays live and paused, the moment shows over it,
  //     and session.walkingOn turns a second walkOn away while the place
  //     comes. When it comes (and the walk is still this one) the walk is
  //     banked and freed, 'walked'; the moment's GATE_MOMENT_MS count from
  //     when it first showed. When it does not, the pause card comes back
  //     with one line (hud.toast: she is still in her walk), nothing is banked
  //     and the page never reloads mid-walk, 'failed'; an online failure for a
  //     place this build has counts toward startWalkWhenReady's fresh start,
  //     on her own solo walk-on only (R14).
  //     A walk that ended (or changed) while it came: 'dropped'.
  // The moment's end starts the next walk with startWalk itself (its place is
  // here), only if no walk has started meanwhile, in the room's next seed
  // when it was a room walk (nextRoomSeed: the same on every device, drawing
  // nothing). A place she owns becomes her place, a free open one is taken
  // (price 0, solo only), and anything else is walked this once
  // (gatecross.js walkOnMove: a walk-on never buys).
  /** @param {any} [opts] */
  function walkOn({ via, ledBy = null, guest = false, hopPlan = null } = {}) { // hopPlan: a flap's own plan (world/denflap.js DEN_HOP, world/garden.js GARDEN_HOP)
    const s = sessionStore.get();
    // A teleport gate (?gates=1, src/teleport.js) is planned by its own table; the map's gates and posts by the map's.
    const tp = typeof via === 'string' && tele.kit ? tele.kit.walkOn(via, progression.state, prefersReducedMotion(settings)) : null;
    const plan = hopPlan ?? tp?.plan ?? (typeof via === 'string' ? viaPlan(via) : null);
    if (!s || s.walkingOn || !plan || plan.from !== s.areaId) return Promise.resolve('refused');
    const post = postById(via);
    const { to, arrive } = plan;
    const twin = tp ? tp.twin : post ? postArrival(via) : (endById(via)?.end.twin ?? null);
    const keepRoom = !!s.net;
    const roomSeed = keepRoom ? nextRoomSeed(s.roomSeed, via) : undefined;
    const duskMode = s.duskMode;
    // A teleport gate's moment is the swirl (1.2 s; a 0.4 s fade under reduced motion), else "Off to ...!" (1.2 s).
    const momentHtml = tp ? tp.html : gateMomentHtml({ name: hopPlan?.name ?? placeName(to, progression.state.edition, CATALOG), ledBy });
    const momentMs = tp ? tp.ms : GATE_MOMENT_MS;
    const shownAt = Date.now();
    const showMoment = () => {
      overlay.innerHTML = momentHtml;
      overlay.classList.remove('hidden');
    };
    const go = () => {
      onWalkEnded();
      const lines = arrivalLines(bankWalk(s));
      if (tp?.suitLine) lines.push(tp.suitLine);
      if (tp?.line) lines.push(tp.line);
      crumb(`gate:${to}`);
      const move = walkOnMove(progression.state, CATALOG, to, { guest });
      if (move === 'set') progression.setArea(to);
      else if (move === 'take' && progression.buy('areas', to)) progression.setArea(to);
      freeWalk(s, { keepRoom });
      showMoment(); const jobsW = jobs.loadWithin(to, roomSeed !== undefined); // the destination's place-jobs chunk comes during the moment (at most 4 s)
      const startsAtMoment = walksStarted;
      const launch = () => {
        if (sessionStore.get() || walksStarted !== startsAtMoment) return;
        try {
          startWalk({ duskMode, roomSeed, areaOverride: progression.state.area === to ? undefined : to, arrive, suitUp: !!tp?.montage, cameFrom: post || !twin ? null : plan.from });
        } catch (err) {
          cannotStart(err);
          return;
        }
        failures = 0;
        const next = sessionStore.get();
        if (next) next.arrivedVia = twin;
        tp?.opened(progression); // the swirl opens on the arrival (a tunnel's crawl writes its find)
        // A touch walk has begun at once (its engage toasted its start
        // lines): the lines are toasted now. A desktop walk waits on its
        // Ready? card, which covers toasts, so they wait with its start
        // lines for the first engage (main.js takeStartLines).
        if (next && !next.started && lines.length) {
          next.startLines = [...(Array.isArray(next.startLines) ? next.startLines : []), ...lines];
          onWalkedOn([]);
        } else onWalkedOn(lines);
      }; setTimeout(() => (jobsW ? jobsW.then(launch) : launch()), Math.max(0, momentMs - (Date.now() - shownAt)));
    };
    if (areas.loaded(to) && (!tp || tp.kitReady())) {
      go();
      return Promise.resolve('walked');
    }
    s.walkingOn = true;
    showMoment();
    // The place is slow: the swirl keeps turning and the line says so.
    if (tp) setTimeout(() => { if (sessionStore.isCurrent(s) && s.walkingOn) tp.slow(overlay); }, tp.slowMs);
    releaseControl();
    // The suit kit comes with the place; if it will not come she still goes, in her own clothes (no fail state).
    return Promise.all([areas.ensure(to), tp ? tp.loadKit() : null]).then(
      () => {
        if (!sessionStore.isCurrent(s) || !s.walkingOn) return 'dropped';
        s.walkingOn = false;
        go();
        return 'walked';
      },
      (err) => {
        note('area', err);
        if (!sessionStore.isCurrent(s) || !s.walkingOn) return 'dropped';
        s.walkingOn = false;
        const online = isOnline();
        // Ruling R14: only her own solo walk-on counts toward a fresh start
        // (as F6: a start heard from the room never counts), never a guest's
        // and never in a room.
        if (online && err?.kind !== 'unknown' && !guest && !s.net) failures += 1;
        // Back in her walk: the pause card. The crossing card's state is
        // crossing.js's own, cleared there on this answer.
        const line = phrase(online ? 'start.notReady' : 'start.notReadyOffline');
        overlay.innerHTML = pauseCardFor(s, getIsTouch(), pauseSoundOf(settings), line);
        overlay.classList.remove('hidden');
        hud.toast(line);
        return 'failed';
      },
    );
  }

  return { beginWalkFromHomebase, beginDenWalk, startWalk, startWalkWhenReady, endWalk, walkOn, takeCrossing };
}
