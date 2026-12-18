// startWalk (lifted out of walk.js's createWalkLifecycle): builds one walk. Its blocks that read only what they are handed are in walkstartextras.js.
import * as THREE from 'three';
import { CATALOG } from '../progression.js';
import { buildPlace } from './walkbuild.js';
import { buildSession } from './walksession.js';
import { campLayout } from '../world/camplayout.js';
import { clearSpot } from '../world/spots.js';
import { createRemoteCats } from '../remotecats.js';
import { createSun } from '../render/rig.js';
import { crumb, note } from '../diagnostics.js';
import { homeWelcome } from '../clanhomes.js';
import { isIndoor } from '../indoor.js';
import { lessonFor } from './guidewalk.js';
import { mulberry32 } from '../rng.js';
import { newClearSeed, newWalkSeed, resumeWelcome } from './walkresume.js';
import { placeName } from '../edition.js';
import { placePace } from '../placephysics.js';
import { prefersReducedMotion } from '../reducedmotion.js';
import { setBareGate } from '../render/baregate.js';
import { setCrowdStride } from '../cat/stride.js';
import { setTextureTier } from '../render/textures.js';
import { setupAreaLive } from './walkareas.js';
import { takeRipple, winterLitFor } from './winterlights.js';


export function createStartWalk(c) {
  const { getCloud, pid, sessionStore, blockList, counters, areas, progression, settings, qualityAdapter, envMap, composerRig, decor, camera, player, hud, getPendingRoom, audio, celebrateNewSkills, log, jobs, walkOn, getIsTouch, onScarsChanged, renderer, endClanPatrol, applyRemoteEvent, awardStrayGreet, buttonUses, touchUI, MP, catVoice, celebration, denShop, getHomebase, music, overlay, teardown, teardownDeps, bank, bankDeps } = c;
  // Set by startWalk from the place's pack (game/walkextras.js); every use is inside a walk.
  let createWaterDressing, createContactShadows, createClouds, createStripTiles, createPawPrints, createPlayerMarks, buildMapLayer, createMinimap, createGreetCue, createTraversalLive, NO_TRAVERSAL, traversalEventEffects, traversalTally, createHomeCats, addGatewayDressing, NO_GATES, createSplash, createPartyBalloons, createPushThroughs, createKnockables, createTippables, createToy, buildYarnBall, createFx, createScent, createCueCollectibles, startGrowthWatch, /** @type {typeof import('./walkextras.js').growthCardHtml} */ growthCardHtml, /** @type {typeof import('../ui/summaryfit.js').watchSummaryCard} */ watchSummaryCard;
  let /** @type {typeof import('./walkextras.js').rollWeather} */ rollWeather, createWeather, rainPuddleSpots, /** @type {typeof import('./walkextras.js').rollGhosts} */ rollGhosts, /** @type {typeof import('./walkextras.js').createGhosts} */ createGhosts, createYardDog, kittenPlan, createKittenEncounter, raceCourse, createRace, createClanFight, setupPatrolFights, createFightUi, dressGround, setupGoalsAndLife, setupCritters, wireChat, setupRival, setupIntruders; // (the last six are startWalk's own blocks: game/walkscenery.js, walksocial.js, walkrival.js)
  // The walk's own blocks come from the pack's life.walk (game/walkcore.js, start-up diet 6), read when a walk starts.
  let /** @type {typeof import('./walkbank.js').createWalkBank} */ createWalkBank, /** @type {typeof import('./walkself.js').setupSelf} */ setupSelf, /** @type {typeof import('./walklook.js').setupLook} */ setupLook, /** @type {typeof import('./walkcast.js').setupCast} */ setupCast, /** @type {typeof import('./walkprops.js').setupGiftsAndDen} */ setupGiftsAndDen, /** @type {typeof import('./walkprops.js').setupProps} */ setupProps, /** @type {typeof import('./walkencounters.js').setupEncounters} */ setupEncounters, /** @type {typeof import('./walkstart.js').finishStart} */ finishStart, /** @type {typeof import('./walkend.js').createWalkTeardown} */ createWalkTeardown, /** @type {typeof import('./walkghosts.js').spawnGhosts} */ spawnGhostsFor, /** @type {typeof import('../render/shadowfit.js').createShadowFit} */ createShadowFit, /** @type {typeof import('../render/shadowfit.js').createNoShadows} */ createNoShadows, /** @type {typeof import('./walkstartextras.js').setupDecalsAndShadows} */ setupDecalsAndShadows, /** @type {typeof import('./walkstartextras.js').attachSessionExtras} */ attachSessionExtras;
  let decorDressed = /** @type {ReturnType<typeof import('../world/holidayfinds.js').dress> | null} */ (null); // this walk's dressed place, for setLit
  // spawnGhosts (game/walkghosts.js) reads the cloud, the player id, the session store, the block list and the pack's ghost factories as they stand when it runs.
  const spawnGhosts = (/** @type {Parameters<typeof spawnGhostsFor>[1]} */ mySession) => spawnGhostsFor({ getCloud, pid, sessionStore, blockList, rollGhosts, createGhosts }, mySession);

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
  /** @param {{ duskMode?: boolean, roomSeed?: number, areaOverride?: string, resume?: import('../types/gamewalkparts.js').ResumeNote | null, arrive?: { x: number, z: number, yaw: number } | null, birthday?: boolean, suitUp?: boolean, cameFrom?: string | null }} [opts] */
  function startWalk({ duskMode = false, roomSeed, areaOverride, resume = null, arrive = null, birthday = false, suitUp = false, cameFrom = null } = {}) {
    counters.walksStarted += 1;
    // The place's pack (F6), before anything touches the save: a start whose
    // place has not come is a mistake in the caller (every start goes
    // through startWalkWhenReady), and it must leave nothing half-done.
    const pack = areas.loaded(areaOverride ?? progression.state.area);
    if (!pack) throw new Error(`Whisker Walk: area "${areaOverride ?? progression.state.area}" is not loaded; start walks with startWalkWhenReady`);
    // The Farm's animals and the Fair's rides and games come with their place.
    const { createFarmAnimals, createFairLive, createFairShow, createMarketLive, createPeopleKit, lodNearFor } = pack.life;
    // Weather, ghosts, the yard dog, the kitten and the race come beside the place (game/walkextras.js).
    ({ rollWeather, createWeather, rainPuddleSpots, rollGhosts, createGhosts, createYardDog, kittenPlan, createKittenEncounter, raceCourse, createRace, startGrowthWatch, growthCardHtml, watchSummaryCard } = pack.life.walk);
    ({ setupSelf, setupLook, setupCast, setupGiftsAndDen, setupProps, setupEncounters, finishStart, createWalkTeardown, spawnGhostsFor, createShadowFit, createNoShadows, setupDecalsAndShadows, attachSessionExtras, createWalkBank } = pack.life.walk);
    if (!teardown.freeWalk) Object.assign(teardown, createWalkTeardown(teardownDeps)); // freeWalk and takeBirthdayPhoto: made by the first walk's start (game/walkend.js)
    if (!bank.endWalk) Object.assign(bank, createWalkBank({ ...bankDeps, growthCardHtml: (/** @type {Parameters<typeof growthCardHtml>[0]} */ state) => growthCardHtml(state), watchSummaryCard: (/** @type {Parameters<typeof watchSummaryCard>[0]} */ root) => watchSummaryCard(root) })); // the walk's end (game/walkbank.js), made by the first walk's start
    ({ createWaterDressing, createContactShadows, createClouds, createStripTiles, createPawPrints, createPlayerMarks, buildMapLayer, createMinimap, createGreetCue, createTraversalLive, NO_TRAVERSAL, traversalEventEffects, traversalTally, createHomeCats, addGatewayDressing, NO_GATES, createSplash, createPartyBalloons, createPushThroughs, createKnockables, createTippables, createToy, buildYarnBall, createFx, createScent, createCueCollectibles, createClanFight, setupPatrolFights, createFightUi, dressGround, setupGoalsAndLife, setupCritters, wireChat, setupRival, setupIntruders } = pack.life.walk);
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
      ? (resume?.seed ?? (lessonPlan?.kind === 'first' ? newClearSeed((/** @type {number} */ seed) => rollWeather(mulberry32(seed)) === 'clear') : newWalkSeed()))
      : undefined;
    const walkRng = mulberry32(/** @type {number} */ (roomSeed ?? soloSeed));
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
    if (decor.mod) {
      try { decorDressed = decor.mod.dress(areaId, scene, areaData, { pick: settings.get('holidayDecor'), reducedMotion, sparse: tier.name === 'low' || tier.rung >= 4 }); if (decorDressed) decor.mod.setLit(decorDressed, winterLitFor(state, areaId, settings.get('holidayDecor')) ?? 0, { justLit: takeRipple(areaId), reducedMotion, clock: () => sessionStore.get()?.walkTime ?? 0 }); } catch (err) { note('area', err); }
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

    const shadows = setupDecalsAndShadows({ camera, cat, clanCats, critters, decals, denCats, fairShow, farm, market, scene, strayCats, sun, tier, createNoShadows, createShadowFit });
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
    attachSessionExtras(c, { areaData, areaId, bdayLife, bdayOn, bdayPlan, birthday, createCueCollectibles, createPeopleKit, critters, ground, isDen, lessonPlan, reducedMotion, resume, roomAtStart, roomSeed, scene, session, soloSeed, state });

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

  return { startWalk, growthCardHtml: (/** @type {Parameters<typeof growthCardHtml>[0]} */ state) => growthCardHtml(state), watchSummaryCard: (/** @type {Parameters<typeof watchSummaryCard>[0]} */ root) => watchSummaryCard(root) };
}
