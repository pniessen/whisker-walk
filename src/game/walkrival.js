// startWalk's rival-border and fight-camera slice, lifted out of walk.js's startWalk unchanged (engineering review F).

import { rivalFor } from '../rivalclans.js';
import { NO_CLAN_FIGHT } from './nofight.js';
import { createFightCam, findOccluders } from '../fightcam.js';
import { CAT_LOOK_Y, catDims } from '../cat/model.js';
import { NO_RIVAL, NO_CLAN_CATS } from './walkconsts.js';
import { createBorderMarks } from '../render/bordermarks.js';
import { createRivalPatrol, chaseAllowed } from '../rivalcats.js';
import { borderMarkId } from '../marks.js';
import { isWalkableAt } from '../player.js';
import { phrase } from '../clanphrases.js';
import { bus } from '../events.js';
import { createMarkContest } from '../markcontest.js';
import { picksOf } from '../clanhomes.js';
import { clanHomeFor, castFor } from '../clancast.js';
import { createIntruders, NO_INTRUDERS, INTRUDER_DECAL_RADIUS, NOTICE_RANGE, isHostile } from '../intruders.js';
import { createFightRecord } from './fightrecord.js';
import { PERSONALITIES } from '../cat/brain.js';
import { ownRole } from '../customcats.js';
import { createTreeFade, findFadeOccluders } from '../treefade.js';
import { createRustle } from '../render/rustle.js';
import { assignShadowCastersFor } from '../render/rig.js';
import { setCatScars } from '../cat/scarmesh.js';

// A walk chunk of its own, never start-up (start-up diet 5): walk.js reads these through the pack's life.walk. The strip tiles
// ride here because they read the fight camera's tree shapes (and setupIntruders below is what builds them).
export { createStripTiles } from '../render/striptiles.js';

// The rival clan's border and patrol, the mark contest, the border patrol fight and the fight camera (the 3a rival slice, unchanged).
/** @typedef {import('../types/gamewalkparts.js').WalkArgs} W */
/** @param {W['active']} active @param {W['areaData']} areaData @param {W['areaId']} areaId @param {W['audio']} audio @param {W['borderFoe']} borderFoe @param {W['borderScars']} borderScars @param {W['cat']} cat @param {W['clanCats']} clanCats @param {W['clanHome']} clanHome @param {W['clanWalkable']} clanWalkable @param {W['ground']} ground @param {W['hud']} hud @param {W['isDen']} isDen @param {W['log']} log @param {W['myBorderIds']} myBorderIds @param {W['myScarKey']} myScarKey @param {W['occluders']} occluders @param {W['onScarsChanged']} onScarsChanged @param {W['ownedMovesNow']} ownedMovesNow @param {W['pace']} pace @param {W['picks']} picks @param {W['pid']} pid @param {W['player']} player @param {W['playerMarks']} playerMarks @param {W['progression']} progression @param {W['reducedMotion']} reducedMotion @param {W['resume']} resume @param {W['roomSeed']} roomSeed @param {W['scene']} scene @param {W['session']} session @param {W['setupPatrolFights']} setupPatrolFights @param {W['soloSeed']} soloSeed @param {W['state']} state @param {W['tier']} tier @param {W['walkStamp']} walkStamp */
export function setupRival(active, areaData, areaId, audio, borderFoe, borderScars, cat, clanCats, clanHome, clanWalkable, ground, hud, isDen, log, myBorderIds, myScarKey, occluders, onScarsChanged, ownedMovesNow, pace, picks, pid, player, playerMarks, progression, reducedMotion, resume, roomSeed, scene, session, setupPatrolFights, soloSeed, state, tier, walkStamp, /** @type {W['camera']} */ camera,) {
  // The rival's border and its patrol (v21 Stream 3a). Built per walk, like
  // goldMice above; the den has no rival, so everything is a no-op there.
  // Only the LOCAL cat is ever chased: session.cat is passed to update, a
  // partner's remote cat never is, and the patrol's position comes from the
  // shared wall clock (rivalcats.patrolAt), so nothing goes over the network.
  //
  // THE CHASE TAKES NOTHING. This branch calls no progression, colony,
  // discoveries or points function: it moves the cat, shows one toast, and
  // that is all (spec section 10.1; rivalcats.js is pinned the same way).
  // The picks only choose the clan's name.
  // No patrol in Legacy: no border decals, border-mark prompt or mark
  // contest, so a Legacy walk writes no clan field.
  // At home, your clan's camp has no hostile patrol: intruders take its
  // place (owner's decision 2026-10-31, superseding pick-your-clan's D7 for
  // the clan-life era). Everywhere else today's patrol rules stand.
  // The border patrol fight: the patrol asks this before it chases (set to
  // the border fight's pill below, once that exists).
  let borderIntercept = () => false;
  // Away fights (2026-11-19): while one of the camp's roaming cats is
  // squaring up to her or chasing her off, the patrol neither chases nor
  // squares up (set below, with the away fight).
  let awayBusy = () => false;
  if (isDen || clanHome || !rivalFor(areaId, picks)) {
    session.rival = NO_RIVAL;
  } else {
    // maxMarks is an upper bound: the ring stays even, so 12 marks become 6.
    const marks = createBorderMarks(scene, areaId, tier.name === 'low' ? { maxMarks: 8, ground } : { ground });
    // My saved paws (Task 12) turn their decals pale from the first frame.
    // A saved id names the RING index; the low tier draws only every other
    // ring point, so each drawn decal is matched by its own `ring` and
    // contested by its list index (a ring point this tier does not draw has
    // no decal to turn).
    marks.list.forEach((m, i) => {
      if (myBorderIds.has(borderMarkId(areaId, m.ring))) marks.setContested(i);
    });
    // Walkable = player.js's own predicate (bounds, colliders, water).
    const isWalkable = (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(areaData, x, z);
    const patrol = createRivalPatrol(scene, areaId, {
      picks,
      reducedMotion,
      isWalkable,
      ground,
      canChase: () => chaseAllowed(player, session) && !awayBusy(),
      onChase: (/** @type {string} */ who) => {
        player.halt();
        session.chasing = true; // avatar.js plays the run gait; interactions.js ignores climb/pounce
        hud.toast(phrase('border.chasedBack', who));
        bus.emit('tip', { id: 'rival' });
      },
      onSettled: () => { player.halt(); session.chasing = false; },
      // The border patrol fight (B1): the warrior on patrol, chosen above.
      foe: borderFoe ? { member: borderFoe, scars: borderScars, showNames: true } : null,
      intercept: () => borderIntercept(),
    });
    session.rival = {
      // `t` (the render clock) is for the marks' pulse only; the patrol
      // reads the shared wall clock itself.
      update(dt, t, catPos, avatar) {
        marks.update(/** @type {number} */ (t));
        patrol.update(dt, catPos, avatar);
      },
      dispose() { marks.dispose(); patrol.dispose(); },
      // Task 12: where the patrol cat is (the contest below reads it), and
      // the decals (interactions.js's 'border-mark' prompt reads them).
      patrolPos: () => patrol.pos,
      borderMarks: marks,
      // The border patrol fight: the fight's interface (null without a
      // warrior) and today's chase on demand.
      foe: patrol.foe,
      chaseNow: () => patrol.chaseNow(),
    };
  }

  // v21 3b Task 12 — the rival clan scents over my marks near its border.
  // Its own block, after the rival slice above, which never touches the
  // save. A few times a second (markcontest.js) it reads where the patrol
  // cat is and flags each scratch, dig or drop of mine it has reached as
  // contested: never deleted, nothing paid or taken, no randomness, nothing
  // on any wire. Its one toast waits while a chase is on (session.chasing,
  // set and cleared by the patrol's onChase / onSettled above), so it never
  // lands on top of the chase toast. Driven from session.rival.update, the
  // call the render loop already makes every frame; the den has none.
  if (session.rival.borderMarks) {
    const contest = createMarkContest({
      picks,
      areaId, progression, playerMarks,
      patrolPos: session.rival.patrolPos,
      isChasing: () => session.chasing === true,
      toast: (/** @type {string} */ text) => hud.toast(text),
    });
    const rivalUpdate = session.rival.update;
    session.rival.update = (dt, t, catPos, avatar) => {
      rivalUpdate(dt, t, catPos, avatar);
      contest.tick(dt);
    };
  }
  // The border patrol fight (2026-11-04): away from home, the camp's border
  // patrol warrior can be fought (game/borderfight.js). Home and away never
  // both have a fight, so there is only ever one pill. Built here, after the
  // rival slice above (which holds no progression): its record is its own,
  // and a win scars the patrol warrior, a loss my cat, as at home.
  if (session.rival.foe && session.clanFight === NO_CLAN_FIGHT) {
    const fights = setupPatrolFights(session, { progression, hud, audio, log, player, onScarsChanged, areaId, areaData, picks, state, roomSeed, soloSeed, resume, walkStamp, pid, cat, active, ground, pace, reducedMotion, clanWalkable, clanCats, NO_CLAN_CATS, myScarKey, ownedMovesNow, catDims, camera });
    borderIntercept = fights.intercept;
    awayBusy = fights.busy;
  }
  // The fight camera (src/fightcam.js): no tree hides either cat in a fight.
  // Null where no fight can happen (built after the border fight, so it is
  // there too).
  session.fightCam = session.clanFight !== NO_CLAN_FIGHT ? createFightCam({ occluders, colliders: areaData.colliders, bounds: areaData.bounds, reducedMotion, lookY: CAT_LOOK_Y, ground }) : null;
}

// This walk's intruders, the home-camp clan fight, the tree fade, the strip tiles and the rustle: what hangs on the session after the shadow sweep.
/** @param {W['active']} active @param {W['areaData']} areaData @param {W['areaId']} areaId @param {W['audio']} audio @param {W['camera']} camera @param {W['cat']} cat @param {W['clanWalkable']} clanWalkable @param {W['createClanFight']} createClanFight @param {W['createFightUi']} createFightUi @param {W['createStripTiles']} createStripTiles @param {W['decals']} decals @param {W['ground']} ground @param {W['hud']} hud @param {W['isDen']} isDen @param {W['log']} log @param {W['myScarKey']} myScarKey @param {W['onScarsChanged']} onScarsChanged @param {W['pace']} pace @param {W['pid']} pid @param {W['player']} player @param {W['progression']} progression @param {W['reducedMotion']} reducedMotion @param {W['renderer']} renderer @param {W['scene']} scene @param {W['session']} session @param {W['walkStamp']} walkStamp @param {W['wind']} wind @returns {[W['clanHome'], W['myBorderIds'], W['occluders'], W['ownedMovesNow'], W['picks']]} */
export function setupIntruders(active, areaData, areaId, audio, camera, cat, clanWalkable, createClanFight, createFightUi, createStripTiles, decals, ground, hud, isDen, log, myScarKey, onScarsChanged, pace, pid, player, progression, reducedMotion, renderer, scene, session, walkStamp, wind,) {
  // v21 3b Task 12 — the rival border marks I scented over on earlier walks,
  // by saved id (`<area>-border-<ring>`), read here, BEFORE the rival slice
  // below: that slice stays free of the save (its 3a test scans it), and
  // only ever sees this set of ids.
  const myBorderIds = new Set(progression.marksIn(areaId).filter((m) => m.kind === 'border').map((m) => m.id));

  const picks = picksOf(progression.state);
  const clanHome = clanHomeFor(areaId, progression.state.edition, picks);
  session.clanHome = clanHome;
  // Intruders (Clan Life Part 2): a neighbouring clan's warrior crossing this
  // territory, from the wall clock alone. Built after the shadow sweep, so
  // each visit's cat is swept on its own; its contact shadow follows the
  // intruders' one anchor, registered once per walk.
  session.intruders = castFor(areaId).length && !isDen ? createIntruders(scene, areaId, {
    reducedMotion,
    showNames: true,
    hostile: (/** @type {string} */ clan) => isHostile({ clan }, { clanHome, picks }),
    onNotice: () => audio.hiss(),
    onBuild: (/** @type {import('three').Object3D} */ g) => { assignShadowCastersFor(g); },
    noticeRange: () => (cat.userData.sharpPatrol ? NOTICE_RANGE * 1.5 : NOTICE_RANGE),
    ground,
    scarsFor: (/** @type {string} */ id) => progression.intruderScars(id),
  }) : NO_INTRUDERS;
  if (session.intruders.anchor) decals.follow(session.intruders.anchor, INTRUDER_DECAL_RADIUS);
  // Fight moves and scars: the fight's record (game/fightrecord.js) is the
  // only fight code holding progression; the fight gets its two callbacks
  // and a reader of the moves she owns, both built here, outside its slice.
  const fightRecord = createFightRecord({
    progression, hud, scarKey: myScarKey,
    setMyScars: (/** @type {import('../types/save.js').Scar[]} */ scars) => setCatScars(cat, scars),
    setIntruderScars: (/** @type {unknown} */ visit, /** @type {import('../types/save.js').Scar[]} */ scars) => session.intruders.setScars(visit, scars),
    onScarsChanged,
  });
  const ownedMovesNow = () => progression.ownedMoves();
  const rankNow = () => ownRole(progression.state)?.role; // read at each fight: the dance's combo is for a cat past kit
  // The clan fight (Part 2, Task 4): only at home, over these intruders. It
  // is given no progression; it stands only on the clan cats' own ground
  // (ruling R3). The sheet's buttons and keys call back into it.
  session.clanFight = session.clanHome && session.intruders !== NO_INTRUDERS ? createClanFight({
    intruders: session.intruders,
    ui: createFightUi(document.getElementById('hud'), {
      onFight: () => session.clanFight.startFight(),
      onBackOff: () => session.clanFight.backOff(),
      onMove: (/** @type {string} */ m) => session.clanFight.answer(m),
      player, camera, buttons: session.fightButtons, // the dance reads the stick and floats its icon
    }),
    audio, fx: session.fx, hud, log, areaId, walkStamp, playerId: pid,
    playerSpecial: PERSONALITIES[/** @type {keyof typeof PERSONALITIES} */ (cat.userData.breed)]?.special, playerStars: cat.userData.stars,
    reducedMotion, isGround: clanWalkable, player, runSpeed: pace, clanHome, picks, playerRank: rankNow,
    sendEvent: (/** @type {object} */ ev) => session.net?.sendEvent(ev),
    terrain: ground,
    // Everyone fights in actions (Hagrid as a hen); Hagrid is never scarred (R6).
    actions: true, scars: active.breed !== 'hagrid', ownedMoves: ownedMovesNow, ...fightRecord,
    measureCat: catDims,
  }) : NO_CLAN_FIGHT;
  // The trees' shapes (src/fightcam.js), read once per walk from their tags
  // and shared by the fight camera and the tree fade. The den has none.
  const occluders = isDen ? [] : findOccluders(scene);
  // The tree fade (src/treefade.js): a tree, lamp post or building between
  // the walk camera and the cat, or round the camera, turns see-through. The
  // fight camera keeps `occluders` alone. Materials only, never `visible`.
  // The den: an empty list, so the render loop's unconditional calls are
  // no-ops.
  session.treeFade = createTreeFade(isDen ? [] : [...occluders, ...findFadeOccluders(scene)], { reducedMotion });
  // Compile the faded trees' shaders now, not at the first fade mid-walk.
  if (typeof renderer?.compile === 'function') session.treeFade.prewarm(() => renderer.compile(scene, camera));
  // Bigger areas: an area's strips (areaData.strips, only with the switch on),
  // and its core's scatter, are drawn tile by tile near the cat
  // (render/striptiles.js, world/streamcore.js). Here, after
  // the caster sweep, the contact-shadow scan, the prop merge and the tree
  // fade, each of which a streamed tree joins on its own when it is built.
  // No strips: the no-op of the same shape.
  session.stripTiles = createStripTiles(scene, {
    strips: isDen ? [] : areaData.strips ?? [],
    wind, decals, occluders, reducedMotion,
    treeFade: () => /** @type {ReturnType<typeof createTreeFade>} */ (session.treeFade),
    tier: () => /** @type {W['tier']} */ (session.tier),
    now: () => performance.now(),
    compile: typeof renderer?.compile === 'function' ? () => renderer.compile(scene, camera) : null,
  });
  // Step 2 ("the 65 m approach"): the core's scatter is streamed too, so the
  // walk starts with what is round the cat already drawn, not growing in.
  session.stripTiles.settle(cat.position.x, cat.position.z);
  // Plants that lean away from the cat as it walks through (render/rustle.js):
  // the Moor's heather. Visual only; none in most areas.
  session.rustle = createRustle(scene, { reducedMotion });
  return [clanHome, myBorderIds, occluders, ownedMovesNow, picks];
}
