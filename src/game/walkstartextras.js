// Two blocks of startWalk that read only what they are handed (lifted out of walk.js): the contact decals and the shadow rig,
// and what is attached to the session once it exists (birthday, gold mice, found outfit, story card, trials, place story, holiday finds).
import { GOLD_MICE, createGoldMice } from '../goldmice.js';
import { GOLD_PHASE_SALT, NO_GOLD_MICE, ownStream } from './walkconsts.js';
import { NO_FIND, createFind } from '../foundwear/live.js';
import { SUN_BIAS, assignShadowCasters, trimShadowCasters } from '../render/rig.js';
import { bdayCountsWalk, birthdayCatName, noteCandlesBlown } from '../birthday.js';
import { crystalDeepOn } from '../crystalflag.js';
import { foundWearIn } from '../foundwear/index.js';
import { note } from '../diagnostics.js';
import { pickFindItem, planFind, roomFindRoster } from '../foundwear/rules.js';
import { startPlaceStory } from '../placestory/hook.js';
import { startStoryCard } from './walkcards.js';


export function setupDecalsAndShadows(w) {
  const { decals, cat, strayCats, clanCats, critters, farm, fairShow, market, denCats, tier, sun, scene, camera, createNoShadows, createShadowFit } = w;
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
    return shadows;
}

export function attachSessionExtras(c, w) {
  const { camera, hud, audio, takeBirthdayPhoto, renderer, progression, pid, sessionStore, getIsTouch, jobs, player, overlay, celebration, celebrateNewSkills, haptics, log, decor, settings, startTrials } = c;
  const { critters, scene, session, bdayPlan, bdayLife, state, reducedMotion, ground, birthday, bdayOn, areaId, isDen, lessonPlan, roomAtStart, createCueCollectibles, resume, areaData, createPeopleKit } = w;
    // The seeds (scenery, not secrets) have their own statement: CodeQL reads one destructure as one write, so beside
    // `birthday` (a private-sounding name) they were reported as insecure randomness.
    const { roomSeed, soloSeed } = w;
    // The birthday Gathering, now that the walk's fx and HUD are here. A
    // birthday visit to a Pines she has not opened is not counted as a Pines
    // walk (endWalk), so her progress stays as it was.
    session.birthday = bdayPlan ? bdayLife.createBirthdayGathering(scene, bdayPlan, {
      name: birthdayCatName(state),
      showNames: true,
      reducedMotion,
      ground,
      burst: (/** @type {import("three").Vector3} */ p, /** @type {number} */ colour, /** @type {number} */ n, /** @type {object} */ o) => session.fx?.burst?.(p, colour, n, o),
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
    session.tallyFeat = (/** @type {string} */ type) => { progression.recordFeat(type); celebrateNewSkills(); session.trialWake?.(); }; // cat two's crossings (src/coop/acts.js): the same card as cat one's, at once
    startTrials(session, { sessionStore, progression, areaId, roomSeed, hud, player, overlay, celebration, note, onPass: (/** @type {string} */ id) => celebrateNewSkills([id]) });
    startPlaceStory(session, { sessionStore, areaId, roomSeed, resumed: !!resume, note, walk: { scene, areaData, ground, player, camera, hud, audio, haptics, log, critters, people: createPeopleKit, progression, reducedMotion, seed: roomSeed ?? soloSeed } }); // src/placestory/
    if (decor.mod) {
      try { session.holidayFinds = decor.mod.holidayFinds(scene, { areaId, pick: settings.get('holidayDecor'), seed: roomSeed ?? soloSeed, isDen, lessonKind: lessonPlan?.kind ?? null, ground, reducedMotion, onNear: () => audio.findChime?.(), owned: progression.state.unlocked.accessories, monthly: progression.state.monthly }); } catch (err) { note('area', err); }
    }
}
