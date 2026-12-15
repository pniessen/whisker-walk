// startWalk's per-area live systems (Farm, Fair, Market, traversal), lifted out of walk.js's startWalk unchanged (engineering review F).

import { NO_FARM } from '../farmnone.js';
import { addFarmHat, handleFarmEvent } from './farmplay.js';
import { NO_FAIR } from '../fairnone.js';
import { coatColor } from '../cat/model.js';
import { createMarketToasts, handleMarketEvent } from './marketplay.js';
import { nowSec } from './util.js';
import { NO_MARKET } from '../marketnone.js';
import { isWalkableAt } from '../player.js';
import { handleFairEvent, addBalloonRibbon } from './fairplay.js';
import { herCatPortrait } from '../thumbnails.js';
import { moveAbilities } from '../traversal.js';
import { bus } from '../events.js';

// The Farm's animals, the Fairground's rides and show, the Market's stallholders and the traversal: the live places each area brings, built after every prop's collider is in.
/** @typedef {import('../types/gamewalkparts.js').WalkArgs} W */
/** @param {W['NO_TRAVERSAL']} NO_TRAVERSAL @param {W['active']} active @param {W['areaData']} areaData @param {W['areaId']} areaId @param {W['audio']} audio @param {W['camera']} camera @param {W['carry']} carry @param {W['cat']} cat @param {W['celebrateNewSkills']} celebrateNewSkills @param {W['createFairLive']} createFairLive @param {W['createFairShow']} createFairShow @param {W['createFarmAnimals']} createFarmAnimals @param {W['createMarketLive']} createMarketLive @param {W['createPeopleKit']} createPeopleKit @param {W['createTraversalLive']} createTraversalLive @param {W['critters']} critters @param {W['getSession']} getSession @param {W['ground']} ground @param {W['hud']} hud @param {W['lodNearFor']} lodNearFor @param {W['log']} log @param {W['progression']} progression @param {W['qualityAdapter']} qualityAdapter @param {W['reducedMotion']} reducedMotion @param {W['roomSeed']} roomSeed @param {W['scene']} scene @param {W['settings']} settings @param {W['soloSeed']} soloSeed @param {W['tier']} tier @param {W['traversalEventEffects']} traversalEventEffects @param {W['traversalTally']} traversalTally @param {W['weather']} weather @returns {[W['fairShow'], W['fairLive'], W['farm'], W['market'], W['traversalLive']]} */
export function setupAreaLive(NO_TRAVERSAL, active, areaData, areaId, audio, camera, carry, cat, celebrateNewSkills, createFairLive, createFairShow, createFarmAnimals, createMarketLive, createPeopleKit, createTraversalLive, critters, getSession, ground, hud, lodNearFor, log, progression, qualityAdapter, reducedMotion, roomSeed, scene, settings, soloSeed, tier, traversalEventEffects, traversalTally, weather,) {
  // Appletree Farm's animals (farmanimals.js): cows, goats, hens and chicks,
  // the sheepdog and the ducklings. Built here, after every prop's collider
  // is in the list (they keep clear of them) and before the caster sweep
  // (their small parts are flagged not to cast). Each cow's back is a perch
  // that moves, so it joins the area's perches: the ordinary jump gets the
  // cat onto her. Per device, like the critters: nothing rides the wire, and
  // their dice are their own, never walkRng. Pays nothing and saves nothing
  // itself; meeting one is spotted in updateInteractions.
  let farmToasted = /** @type {Set<string> | null} */ (null);
  const farm = areaId !== 'farm' ? NO_FARM : createFarmAnimals(scene, areaData, {
    reducedMotion,
    ground,
    isFree: (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(areaData, x, z),
    ducks: () => critters.list.filter((c) => c.type === 'duck').map((c) => c.group.position),
    // What each event pays, says and sounds like is game/farmplay.js (the
    // lines themselves are in the phrase table, by way of src/farmwords.js).
    onEvent: (/** @type {Parameters<typeof handleFarmEvent>[0]} */ e) => {
      farmToasted ??= new Set();
      const seen = /** @type {Set<string>} */ (farmToasted); const once = (/** @type {string} */ key, /** @type {string} */ text) => { if (!seen.has(key)) { seen.add(key); hud.toast(text); } };
      handleFarmEvent(e, { hud, audio, log, progression, session: getSession(), once });
    },
  });
  for (const p of farm.perches) areaData.perches.push(p);
  // The farmer's straw hat (the goat job): a thing to carry, out of sight
  // until the goat drops it.
  if (farm.jobs) addFarmHat(carry, /** @type {Parameters<typeof addFarmHat>[1]} */ (/** @type {unknown} */ (areaData)));

  // The Fairground's rides (fairlive.js): the models world/fair.js built,
  // moved by a clock, and the cat's ride on them. Nothing is added to the
  // scene and nothing rides the wire: the rides are a pure function of the
  // time of day, so every device in the walk sees them alike. A ride's seat
  // is a perch that moves, but it is NOT in the area's perches: the jump
  // button asks the rides first (game/interactions.js). What each event says
  // and sounds like is game/fairplay.js.
  const fairLive = areaId !== 'fair' ? NO_FAIR : createFairLive(scene, areaData, {
    camera,
    reducedMotion,
    scale: tier.ambientScale,
    ground,
    weather,
    fest: { pick: settings.get('holidayDecor') }, // the date's holiday and the Settings choice, as every other place's decor (fairfest.js)
    onEvent: (/** @type {Parameters<typeof handleFairEvent>[0]} */ e) => handleFairEvent(e, { hud, audio, log, progression, session: getSession(), once: fairOnce }),
  });
  // Step 3: its three games, its six things to find and its visitors
  // (fairshow.js), run by the rides once a frame. Per device and seeded with
  // dice of their own, like the Farm's animals: never walkRng, and nothing
  // rides the wire. How many visitors stroll about is the quality tier's
  // (tier.strays: 8 on the high tier, 5, 3). The people get a villager's
  // contact shadow and cast no other. The runaway balloon's ribbon is a
  // thing to carry, out of sight until she catches the balloon.
  let fairToasted = /** @type {Set<string> | null} */ (null);
  function fairOnce(/** @type {string} */ key, /** @type {string} */ text) {
    fairToasted ??= new Set();
    if (!fairToasted.has(key)) { fairToasted.add(key); hud.toast(text); }
  }
  const fairShow = areaId !== 'fair' ? null : createFairShow(scene, areaData, {
    people: createPeopleKit,
    lodNear: () => lodNearFor(qualityAdapter.status?.rung), // the live rung's switch
    swept: /** @type {NonNullable<ReturnType<W['createFairLive']>['sim']>} */ (fairLive.sim).swept,
    strays: tier.strays,
    camera,
    reducedMotion,
    ground,
    coat: coatColor(active.breed, active.look),
    portrait: () => herCatPortrait(progression.state),
    onEvent: (/** @type {Parameters<typeof handleFairEvent>[0]} */ e) => handleFairEvent(e, { hud, audio, log, progression, session: getSession(), once: fairOnce }),
  });
  if (fairShow) {
    /** @type {ReturnType<W['createFairLive']>} */ (fairLive).attach(fairShow);
    addBalloonRibbon(carry, /** @type {Parameters<typeof addBalloonRibbon>[1]} */ (/** @type {unknown} */ (areaData)));
  }
  // The Market Square's stallholders and treats (marketlive.js), per device on
  // the walk's seed and the time of day; a partner's grab comes over the
  // existing carry-pick (netevents.js). What each event pays and says is
  // game/marketplay.js. NO_MARKET everywhere else.
  const marketToasts = areaId === 'market' ? createMarketToasts({ hud, now: nowSec }) : null;
  const market = areaId !== 'market' ? NO_MARKET : createMarketLive(scene, areaData, {
    seed: roomSeed ?? soloSeed, reducedMotion, ground, isFree: (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(areaData, x, z),
    people: createPeopleKit, // the stallholders, from the pack's people kit
    lodNear: () => lodNearFor(qualityAdapter.status?.rung), // near or far by her distance, on the live rung's switch
    onEvent: (/** @type {Parameters<typeof handleMarketEvent>[0]} */ e) => handleMarketEvent(e, { hud, audio, log, session: getSession(), ...marketToasts }),
  });
  // The balance walk, leaps, drops and climb-ups (traversallive.js) of an
  // area that returns `traversal`; NO_TRAVERSAL everywhere else (today,
  // every shipped area). Nothing is added to the scene and nothing rides the
  // wire: every motion is a function of the data, the stick and dt. Built
  // per walk and disposed in endWalk, so a held stick never outlives it.
  // The abilities are read live off the save at each use, like the climb
  // budget. `session.fx` is read when an event fires, after `session` exists.
  const tallyTraversal = traversalTally(progression, () => { celebrateNewSkills(); getSession().trialWake?.(); }); // a leap that fills a trial skill's bar loads its trial (game/trialhook.js)
  const traversalLive = areaData.traversal ? createTraversalLive(areaData.traversal, { ground, reducedMotion, abilities: () => moveAbilities(progression.state), onEvent: (/** @type {Parameters<typeof traversalEventEffects>[0]} */ e) => traversalEventEffects(e, { audio, fx: getSession().fx, cat, bus, tally: tallyTraversal }) }) : NO_TRAVERSAL;
  return [fairShow, fairLive, farm, market, traversalLive];
}
