// startWalk's ground dressing (grass, paws, water, ambient), lifted out of walk.js's startWalk unchanged (engineering review F).

import { propsFor } from '../propsets.js';
import { groundFinds, createGrass } from '../render/grass.js';
import { GOLD_MICE } from '../goldmice.js';
import { GRASS_FIND_CLEAR, GRASS_REST_CLEAR, GRASS_ITEM_CLEAR, NO_AREA_LIFE } from './walkconsts.js';
import { tintDuskLawn, createLampPools } from '../render/dusk.js';
import { birthdayPartyOn } from '../ui/party.js';
import { eveningWater } from '../render/water.js';
import { createFishJumps } from '../render/fishjump.js';
import { createAmbient } from '../render/ambient.js';
import { createGoals, GOAL_POOL } from '../goals.js';
import { restoreGoals } from './walkresume.js';
import { quietStoryJobs } from '../placestory/hook.js';
import { areaLifeSender } from './netevents.js';

// The lawn, paw prints, party balloons, water dressing, fish, lamp pools and ambient life: drawn after the caster sweep and the prop merge.
/** @typedef {import('../types/gamewalkparts.js').WalkArgs} W */
/** @param {W['areaData']} areaData @param {W['areaId']} areaId @param {W['camera']} camera @param {W['cat']} cat @param {W['createPartyBalloons']} createPartyBalloons @param {W['createPawPrints']} createPawPrints @param {W['createSplash']} createSplash @param {W['createWaterDressing']} createWaterDressing @param {W['duskGround']} duskGround @param {W['duskLookNow']} duskLookNow @param {W['eveningLook']} eveningLook @param {W['ground']} ground @param {W['isDen']} isDen @param {W['pack']} pack @param {W['progression']} progression @param {W['reducedMotion']} reducedMotion @param {W['scene']} scene @param {W['tier']} tier @param {W['weather']} weather @param {W['yarnSpot']} yarnSpot @returns {[W['ambient'], W['balloons'], W['duskLawn'], W['fish'], W['grass'], W['paws'], W['splash'], W['waterDress']]} */
export function dressGround(areaData, areaId, camera, cat, createPartyBalloons, createPawPrints, createSplash, createWaterDressing, duskGround, duskLookNow, eveningLook, ground, isDen, pack, progression, reducedMotion, scene, tier, weather, yarnSpot,) {
  // Stream 4 round two — lawn tufts (render/grass.js). HERE, after the caster
  // sweep, the contact-shadow scan and the prop merge have all run, so none
  // of them ever sees it: one draw call in the main pass, none in the shadow
  // pass. Its mask reads the area's paths off the scene, which is complete
  // by now. Seaside grows dune grass on its back beach; the den and the Docks
  // get the module's no-op stub.
  // keepOut: rest spots, carryable spots and ground-level finds have no
  // collider, so the mask would otherwise grow tufts through the doormat,
  // around the acorn, or over a fish.
  const grassProps = isDen ? null : propsFor(areaId);
  const grassKeepOut = grassProps ? [
    ...[...(grassProps.rests ?? []), ...(areaData.rests ?? [])].map((r) => ({ x: r.x, z: r.z, r: GRASS_REST_CLEAR })),
    ...(grassProps.carryables ?? []).flatMap((/** @type {{ x: number, z: number, fallTo?: { x: number, z: number } }} */ c) => [
      { x: c.x, z: c.z, r: GRASS_ITEM_CLEAR },
      ...(c.fallTo ? [{ x: c.fallTo.x, z: c.fallTo.z, r: GRASS_ITEM_CLEAR }] : []),
    ]),
    ...groundFinds(/** @type {Parameters<typeof groundFinds>[0]} */ (areaData), GOLD_MICE[/** @type {keyof typeof GOLD_MICE} */ (areaId)]).map((p) => ({ x: p.x, z: p.z, r: GRASS_FIND_CLEAR })),
    // the yarn ball's spot: it should be seen from a little way off
    ...(yarnSpot ? [{ x: yarnSpot.x, z: yarnSpot.z, r: GRASS_FIND_CLEAR }] : []),
  ] : [];
  const grass = createGrass(scene, /** @type {Parameters<typeof createGrass>[1]} */ (/** @type {unknown} */ ({ areaId, areaData, tier, camera, reducedMotion, keepOut: grassKeepOut, hooks: pack.world.GRASS_HOOKS })));
  // The blades dominate a lawn's look, so a rainy walk darkens them too.
  if (grass.mesh) weather.tintWet?.(grass.mesh.material);
  const duskLawn = duskLookNow
    ? tintDuskLawn({ ground: /** @type {import('three').Mesh[]} */ (duskGround), grass: grass.mesh?.material ?? null, look: duskLookNow })
    : { dispose() {} };
  // Stream 4 round four — paw prints (render/pawprints.js). After the same
  // scans as the grass, for the same reason (1 main-pass draw, 0 shadow).
  // Purely local: no wire event, and never walkRng. The den gets the stub.
  // The birthday (ui/party.js): while this save's party is on, the prints
  // glitter and two balloons follow her (render/partyballoons.js: 2 draws,
  // 0 shadow). This device only: nothing goes on the wire.
  const partyWalk = birthdayPartyOn(progression);
  const paws = createPawPrints(scene, { areaId, areaData, tier, glitter: partyWalk, reducedMotion });
  const balloons = createPartyBalloons(scene, { on: partyWalk, areaId, areaData, ground, reducedMotion, dusk: !!duskLookNow });
  // Swimming's splashes, ripples, wake and shake spray (render/splash.js):
  // two pooled draws, 0 while no cat is in water; the den gets NO_SPLASH.
  const splash = createSplash(scene, { areaData, tier, reducedMotion });
  // Polish-water — the water's edge (render/waterdress.js): a soft wet-earth
  // band and foam line along the real shore, a few half-sunk stones. Here
  // for the grass's reason: after the caster sweep, the contact-shadow scan
  // and the prop merge, so it is neither decaled nor merged and casts
  // nothing (at most 3 main-pass draws, 0 shadow). Areas without dressed
  // water (the den, the park, the docks, the gorge) get the no-op stub.
  // Polish-waterlife — the water warms at sunset and darkens at dusk, and
  // the foam goes quiet at dusk (water.js eveningWater; waterdress `evening`).
  const evening = duskLookNow ? 'dusk' : weather.condition === 'sunset' ? 'sunset' : null;
  eveningWater(areaData.waterFx ?? [], evening);
  splash.setEvening(/** @type {string} */ (evening));
  const waterDress = createWaterDressing(scene, { areaId, areaData, tier, reducedMotion, keepOut: grassKeepOut, evening });
  // Polish-waterlife — now and then a little silver fish leaps from a lake
  // (render/fishjump.js): 1 draw only while one is in the air, 0 shadow.
  const fish = createFishJumps(scene, { areaId, areaData, tier, reducedMotion, splash, cat, camera });
  // Polish-light — warm pools of lamp light on the ground at dusk
  // (render/dusk.js). Here for the grass's reason: after the contact-shadow
  // scan, the caster sweep and the prop merge (+1 main-pass draw, 0 shadow).
  // endWalk's scene traversal disposes it.
  if (duskLookNow && !isDen) createLampPools(scene);
  // Stream 4 round four — ambient life (render/ambient.js): one Points mesh,
  // one draw, no shadow draws; created here for the same reason as grass.
  // Purely local and off its own random stream, never walkRng. The den and
  // reduced motion get the module's no-op stub. keepOut: the grass's own
  // keep-out circles, so a resting leaf never covers a toy or a golden
  // mouse. weather: read live, so a shower's leaves dim and its fluff hides
  // until the rain stops.
  const ambient = createAmbient(scene, {
    areaId, areaData, tier, camera, dusk: eveningLook, reducedMotion, cat,
    keepOut: grassKeepOut, weather,
  });
  return [ambient, balloons, duskLawn, fish, grass, paws, splash, waterDress];
}

// The walk's goals (solo, duo, lesson-held), its place job pick and the area's own life.
/** @param {W['areaData']} areaData @param {W['areaId']} areaId @param {W['audio']} audio @param {W['createPeopleKit']} createPeopleKit @param {W['critters']} critters @param {W['decals']} decals @param {W['eveningLook']} eveningLook @param {W['fill']} fill @param {W['ground']} ground @param {W['isDen']} isDen @param {W['jobs']} jobs @param {W['lesson']} lesson @param {W['lodNearFor']} lodNearFor @param {W['log']} log @param {W['player']} player @param {W['progression']} progression @param {W['qualityAdapter']} qualityAdapter @param {W['reducedMotion']} reducedMotion @param {W['resume']} resume @param {W['roomAtStart']} roomAtStart @param {W['roomSeed']} roomSeed @param {W['scene']} scene @param {W['sessionStore']} sessionStore @param {W['settings']} settings @param {W['state']} state @param {W['sun']} sun @param {W['tier']} tier @param {W['toy']} toy @param {W['walkRng']} walkRng @param {W['weather']} weather @param {W['yarnSpot']} yarnSpot @param {W['hop']} hop @param {W['denShop']} denShop @returns {[W['areaLife'], W['goals'], W['holdGoals'], ReturnType<W['jobs']['pick']>]} */
export function setupGoalsAndLife(areaData, areaId, audio, createPeopleKit, critters, decals, eveningLook, fill, ground, isDen, jobs, lesson, lodNearFor, log, player, progression, qualityAdapter, reducedMotion, resume, roomAtStart, roomSeed, scene, sessionStore, settings, state, sun, tier, toy, walkRng, weather, yarnSpot, hop, denShop,) {
  // hop is walkOn, which the den and garden flaps call. bought() is for a place that sells something itself (the Playroom's door).
  // No goals in the den (Task 7.2; the Old House has its own, D11) — session.goals stays null and every
  // consumer below (noteGoal's `!session?.goals` guard, hud.setGoals,
  // endWalk's goalsDone/summary) treats a null goals as "this walk has no
  // goal HUD" rather than crashing on it.
  const goals = isDen ? null : createGoals(walkRng, areaData);
  if (resume) restoreGoals(goals, resume.goals, GOAL_POOL);
  // Co-walk duo goal (Task 6.2): both clients derive this from the SAME
  // seeded goal pool + walkRng draw, then deterministically overwrite
  // slot 0 with an identical shared goal — no extra wire event needed to
  // agree on what the duo goal even is, only on its progress (see
  // 'goal-progress' in applyRemoteEvent). Den never carries a roomSeed
  // (it never joins room walks), so the `goals &&` guard here is belt-
  // and-suspenders rather than a path that actually gets hit.
  if (goals && roomSeed !== undefined) {
    goals.goals[0] = /** @type {typeof goals.goals[number]} */ (/** @type {unknown} */ ({
      id: 'duo-greet', text: 'Together: greet 5 cats', type: 'friend',
      target: 5, duo: true, progress: 0, done: false,
    }));
  }
  // The yarn goal's how-line says where today's ball lies (its {place}).
  for (const g of goals?.goals ?? []) {
    if (g.id === 'yarn-play' && yarnSpot) /** @type {{ howSlots?: unknown }} */ (g).howSlots = { place: yarnSpot.where };
  }
  // A lesson holds the goals aside (one instruction at a time): they are
  // rolled as always, above, and shown when the lesson is over or skipped.
  // Never in a room, where the goal the two share must stay live.
  const holdGoals = !!lesson && !lesson.finished && roomSeed === undefined && !!goals;
  if (holdGoals) /** @type {NonNullable<typeof lesson>} */ (lesson).heldGoals = goals;

  // The area's own life on this walk (the Gorge: shade by height, wheeling
  // birds, the ambience mix; the caves' dark, warm glow and rain shelter,
  // which is why it takes the weather). Long after weather and dusk have set the sun,
  // so their values are the base it shades; built here, beside the session
  // that holds it, so little can throw between its birds joining the scene
  // and endWalk being able to dispose them. Its birds are noCast and cast no
  // shadow of their own (built after the caster sweep); the cave glow is a
  // PointLight with castShadow false, added here so shaders compile with it
  // once. Draws on no rng. The Rooftops' life also takes the walk's critters,
  // to move its birds, how many walks she has had there, the log and progression its finds are noted with,
  // her view heading (the tower view turns it), and the Old House's yarn toy.
  // The Market's takes the pack's people factory (its street musician) and its rung's near distance.
  const jobPick = quietStoryJobs(areaId, state, roomSeed, jobs.pick({ areaId, isDen, lesson, roomSeed, roster: roomAtStart?.roster, state, resume })); // place jobs: before the area's life
  const lifeViewYaw = { get: () => player.viewYaw(), set: (/** @type {number} */ v) => player.setViewYaw(v) };
  const areaLife = /** @type {W['areaLife']} */ (areaData.life?.({ jobActive: !!jobPick, jobSet: Array.isArray(jobPick), scene, sun, fill, ground, reducedMotion, audio, weather, dusk: eveningLook, critters, visits: state.walks[areaId] ?? 0, holidayDecor: settings.get('holidayDecor'), player, log, toy, progression, tier, roomSeed, viewYaw: lifeViewYaw, sendEvent: areaLifeSender(/** @type {Parameters<typeof areaLifeSender>[0]} */ (/** @type {unknown} */ (sessionStore.get)), areaId), people: createPeopleKit, lodNear: () => lodNearFor?.(qualityAdapter.status?.rung), hop, bought: () => denShop?.paid?.() }) ?? NO_AREA_LIFE);
  if (areaLife.musician) decals.follow(areaLife.musician.group); // the Market's street musician, a contact shadow like the stallholders'
  return [areaLife, goals, holdGoals, jobPick];
}
