// startWalk's session literal, lifted out of walk.js's startWalk unchanged (engineering review F).

import { createSession } from './session.js';
import { postsFor } from '../borderposts.js';
import { placeName } from '../edition.js';
import { CATALOG, rankFor } from '../progression.js';
import { NO_GHOSTS } from './walkconsts.js';
import { waterRig } from '../render/water.js';
import { createSkyLife } from '../skylife.js';
import { mulberry32 } from '../rng.js';
import { createEnemyWalkLog } from '../enemies.js';

// Build the walk's session object (game/session.js), with every getter and callback that reads this walk's locals.
/** @typedef {import('../types/gamewalkparts.js').WalkArgs} W */
/** @param {W['ambient']} ambient @param {W['areaData']} areaData @param {W['areaId']} areaId @param {W['areaLife']} areaLife @param {W['balloons']} balloons @param {W['cameFrom']} cameFrom @param {W['camera']} camera @param {W['campMarker']} campMarker @param {W['carry']} carry @param {W['cat']} cat @param {W['clanCats']} clanCats @param {W['collectibleMeshes']} collectibleMeshes @param {W['colonyWalk']} colonyWalk @param {W['countsDusk']} countsDusk @param {W['createClouds']} createClouds @param {W['createFx']} createFx @param {W['critters']} critters @param {W['decals']} decals @param {W['denCats']} denCats @param {W['dressing']} dressing @param {W['duskActive']} duskActive @param {W['duskLawn']} duskLawn @param {W['duskMode']} duskMode @param {W['equipped']} equipped @param {W['eveningLook']} eveningLook @param {W['fairLive']} fairLive @param {W['farm']} farm @param {W['fish']} fish @param {W['gates']} gates @param {W['gifts']} gifts @param {W['goals']} goals @param {W['grass']} grass @param {W['ground']} ground @param {W['holdGoals']} holdGoals @param {W['indoor']} indoor @param {W['knockables']} knockables @param {W['lesson']} lesson @param {W['market']} market @param {W['paws']} paws @param {W['playerMarks']} playerMarks @param {W['pushThroughs']} pushThroughs @param {W['quest']} quest @param {W['questGiver']} questGiver @param {W['questObject']} questObject @param {W['reducedMotion']} reducedMotion @param {W['remotes']} remotes @param {W['rests']} rests @param {W['resume']} resume @param {W['roomSeed']} roomSeed @param {W['scene']} scene @param {W['scent']} scent @param {W['secrets']} secrets @param {W['shadows']} shadows @param {W['soloSeed']} soloSeed @param {W['splash']} splash @param {W['state']} state @param {W['strayCats']} strayCats @param {W['tier']} tier @param {W['tippables']} tippables @param {W['toy']} toy @param {W['toyGhost']} toyGhost @param {W['traversalLive']} traversalLive @param {W['walkStamp']} walkStamp @param {W['waterDress']} waterDress @param {W['weather']} weather @param {W['wind']} wind @param {W['yarnSpot']} yarnSpot @returns {[W['session']]} */
export function buildSession(ambient, areaData, areaId, areaLife, balloons, cameFrom, camera, campMarker, carry, cat, clanCats, collectibleMeshes, colonyWalk, countsDusk, createClouds, createFx, critters, decals, denCats, dressing, duskActive, duskLawn, duskMode, equipped, eveningLook, fairLive, farm, fish, gates, gifts, goals, grass, ground, holdGoals, indoor, knockables, lesson, market, paws, playerMarks, pushThroughs, quest, questGiver, questObject, reducedMotion, remotes, rests, resume, roomSeed, scene, scent, secrets, shadows, soloSeed, splash, state, strayCats, tier, tippables, toy, toyGhost, traversalLive, walkStamp, waterDress, weather, wind, yarnSpot,) {
  const session = createSession({
    scene, areaData, ground, cat, critters, strayCats, remotes, collectibleMeshes, duskMode,
    farm,
    fair: fairLive,
    market,
    traversal: traversalLive,
    // Clan Life Part 1: the territory's clan, a list apart from the strays.
    clanCats,
    campMarker,
    // Border posts for the corner map: null in the den and in Legacy.
    postMarkers: dressing ? postsFor(areaId).map((/** @type {ReturnType<typeof postsFor>[number]} */ { x, z, faces }) => ({ x, z, faces })) : null,
    // World map step 3: the gates (or NO_GATES), the gate she came in by
    // (walkOn sets it), and no walk-on under way yet.
    gates,
    arrivedVia: null,
    // The place she walked on from by a gate or a map gateway (walkOn), for the pause card's Back button; session only.
    cameFrom,
    backName: cameFrom && placeName(cameFrom, state.edition, CATALOG),
    walkingOn: false,
    // The room walk's seed (undefined solo), which a walk-on derives the
    // next room walk's from, and the removers of this walk's net handlers.
    roomSeed,
    netOffs: [],
    // Per-walk pay caps for the clan verbs (interactions.js CLAN_PAY_CAP).
    clanPaid: { friend: 0, boop: 0, patrol: 0 },
    // Task 6: the clanmate on patrol with me, or null (interactions.js).
    clanBuddy: null,
    // v18 Task 1.4: the walk was ACTUALLY dusk (duskMode gated on the glow
    // collar for solo walks — see where walkDusk is called above).
    // countsDusk is what endWalk credits to the duskWalks tally that Night
    // Eyes reads (on the Rooftops, always evening, only with the Glow
    // Collar on); duskMode alone would credit a dusk walk the player never
    // got.
    duskActive,
    countsDusk,
    useComposer: tier.postFx,
    tier,
    ghosts: NO_GHOSTS,
    denCats,
    walkStamp,
    // Mid-walk resume (walkresume.js): the solo walk's seed, and how many
    // times picking this walk up has failed (main.js clears it once it runs).
    soloSeed,
    resumeTries: 0,
    // v21 Stream 2: solo, or a room whose every other member is my colony
    // partner (computed beside createStrayCats). Gates the live
    // 'colony-feed' event in game/interactions.js's feedStray.
    colonyWalk,
    netSendAccum: 0,
    // read once per walk (not per frame) so the zoomies trail's reducedMotion
    // gate doesn't re-query settings 60x/sec in the render loop.
    reducedMotion,
    zoomTrailAccum: 0,
    wasZooming: false,
    goals: holdGoals ? null : goals,
    lesson,
    startPoints: state.points, startLifetime: state.lifetimePoints, // (the summary counts paws earned: lifetimePoints only grows when they are)
    discoveryCount: 0,
    catsGreeted: 0,
    rankTitle: rankFor(state.lifetimePoints).title,
    weather,
    areaLife,
    fx: createFx(scene, { reducedMotion }),
    // The area's water surfaces, bundled into the one { update, dispose }
    // shape the session already uses. Safe on an area with no water at all
    // (the neighborhood, the den), which is why the render loop and endWalk
    // can each call it unconditionally.
    water: waterRig(areaData.waterFx),
    waterDress,
    // Built above, before the world, so the area could register into it.
    wind,
    // Lawn tufts, same shape again; updated beside wind in the render loop.
    grass,
    duskLawn,
    paws,
    balloons,
    splash,
    fish,
    // Stream 4 round four — drifting sky clouds (render/clouds.js), same
    // shape again: one InstancedMesh, built here after the caster sweep and
    // the prop merge so neither sees it. Laid out from a per-area seed, never
    // walkRng; the den gets the no-op stub. Tints itself from scene.fog,
    // in the sunset palette on a sunset-weather walk.
    clouds: createClouds(scene, {
      areaId, tier, camera, reducedMotion, dusk: eveningLook,
      sunset: weather.condition === 'sunset',
      centre: { x: (areaData.bounds.minX + areaData.bounds.maxX) / 2, z: (areaData.bounds.minZ + areaData.bounds.maxZ) / 2 },
    }),
    ambient,
    // The sun's view-following shadow camera, in the same shape. Built above
    // (it has to be, so the very first frame of the walk is already fitted
    // rather than centred on the world origin) and re-fitted once per frame
    // from the render loop, AFTER player.update has moved the camera — the
    // rig reads the camera, so a stale camera would fit the shadow box to
    // where the player was last frame.
    shadows,
    // Wave 2.1's contact decals, same shape again. Built well above (before
    // anything that moves entered the scene — see the comment at the
    // createContactShadows call) and updated once per frame from the render
    // loop, after everything that owns a decal has moved.
    decals,
    // dedicated rng stream (never walkRng): sky life must not perturb the
    // shared determinism stream that co-walk clients rely on staying in
    // sync — see Global Constraints. Seeding off roomSeed (when present)
    // gives co-walk clients the same flock headings and gaps without
    // touching walkRng (only roughly in time: each client's timer runs on
    // its own frame dt — see main.js's slow-mo note).
    // Indoor den: no sky to animate — a no-op stub keeps the render loop's
    // unconditional session.skyLife.update()/dispose() calls safe.
    skyLife: indoor ? { update() {}, dispose() {} } : createSkyLife(scene, {
      rng: mulberry32(((roomSeed ?? (Math.random() * 2 ** 31)) >>> 0) ^ 0x5eaf00d),
      reducedMotion,
      // the flock's height: the area's own (the Gorge flies it over its
      // rims), else skylife's default 14
      birdY: areaData.skyBirdY,
    }),
    secrets,
    tippables,
    knockables,
    pushThroughs,
    rests,
    rest: null,
    carry,
    playerMarks,
    gifts,
    // v20 Ruffled Fur — the enemy system's per-walk, in-memory scratch
    // state: which cross cats have already had their one swat (and the
    // three-per-walk ceiling), and which have been forgiven this walk. A
    // factory per walk, for the same reason goals and the discovery log are
    // — two sessions must never share one, and a walk that ends simply
    // drops it. Nothing here is persisted; both facts are true only for the
    // walk in progress. game/interactions.js reads it as s.enemies, and
    // optional-calls it so a stand-in session in a test simply never
    // scuffles rather than crashing.
    enemies: createEnemyWalkLog(resume?.enemies),
    scent,
    quest, questGiver, questObject,
    walk: { carried: 0, carryCap: equipped.back === 'backpack' ? 3 : 2 },
    momentTimer: 40,
    activeMoment: null,
    prompt: null,
    lastPromptKind: null,
    answer: null,
    balkedPuddles: new Set(),
    toy, batCount: 0, batReady: true, yarnSpot,
    // seconds the yarn ball has been somewhere no cat can reach (avatar.js)
    yarnStuck: 0,
    toyGhost, remoteToy: null,
    pendingBoop: null, incomingBoop: null,
    tagChain: null, groomTimers: new Map(),
    duetWindow: null,
    rally: null,
    cameraMode: false,
    idleTime: 0,
    freezeTime: 0,
    boxTime: 0,
    perched: null,
    perchHold: null,
    pounceTime: 0,
    pounceCooldown: 0,
    landTime: 0,
    stepPhase: 0,
    slowmoTime: 0,
    pose: 'follow',
    stretchTime: 0,
    sniffTime: 0,
  });
  return [session];
}
