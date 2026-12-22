// startWalk's closing steps, lifted out of walk.js's startWalk unchanged (engineering review F).

import { BDAY_AREA, BDAY_START, BRIDGE_ISLAND_END } from '../birthday.js';
import { restoreFarmJobs } from './farmplay.js';
import { restoreFairGames } from './fairplay.js';
import { restoreMarket } from './marketplay.js';
import { restoreFind } from '../foundwear/play.js';
import { startWinterLights } from './winterlights.js';
import { placeName } from '../edition.js';
import { CATALOG } from '../progression.js';
import { wanderArrivalLine } from '../housecats.js';
import { goalRows } from '../goals.js';
import { SAY_ROLES } from '../catrole.js';
import { settleBornSkills } from './bornskills.js';
import { writtenSkills } from '../skills.js';
import { herCatPortrait } from '../thumbnails.js';
import { pauseCardFor, TOUCH_HINT_WALKS, TOUCH_START_HINT } from './walkcards.js';
import { pauseSoundOf } from './pausebits.js';
import { seedFromCode } from '../rng.js';
import { restoreTallies } from './walkresume.js';
import { clearSpot } from '../world/spots.js';
import { cameraOffset } from '../catcam.js';
import { CAT_LOOK_Y } from '../cat/model.js';
import { headingToward } from './guidewalk.js';
import { note } from '../diagnostics.js'; import { loadPhoneSheet } from '../ui/phonesheetload.js';

// The end of startWalk: put the cat where this walk begins (resume, arrive, birthday, camp), then show the HUD, the resume restores, the Ready card and the music. Last in startWalk (engaging tells main.js the walk has begun).
/** @typedef {import('../types/gamewalkparts.js').WalkArgs} W */
/** @param {W['areaData']} areaData @param {W['areaId']} areaId @param {W['arrive']} arrive @param {W['audio']} audio @param {W['birthday']} birthday @param {W['buildMapLayer']} buildMapLayer @param {W['camera']} camera @param {W['carry']} carry @param {W['cat']} cat @param {W['catVoice']} catVoice @param {W['celebration']} celebration @param {W['createMinimap']} createMinimap @param {W['denShop']} denShop @param {W['eveningLook']} eveningLook @param {W['fairLive']} fairLive @param {W['farm']} farm @param {W['getHomebase']} getHomebase @param {W['getIsTouch']} getIsTouch @param {W['ground']} ground @param {W['hud']} hud @param {W['isDen']} isDen @param {W['lesson']} lesson @param {W['log']} log @param {W['market']} market @param {W['music']} music @param {W['overlay']} overlay @param {W['player']} player @param {W['progression']} progression @param {W['resume']} resume @param {W['roomSeed']} roomSeed @param {W['scene']} scene @param {W['session']} session @param {W['sessionStore']} sessionStore @param {W['settings']} settings @param {W['startGrowthWatch']} startGrowthWatch @param {W['startView']} startView @param {W['state']} state @param {W['strayCats']} strayCats @param {W['touchUI']} touchUI @param {W['walkStamp']} walkStamp @param {W['wanderName']} wanderName @param {W['weather']} weather @param {W['welcome']} welcome */
export function finishStart(areaData, areaId, arrive, audio, birthday, buildMapLayer, camera, carry, cat, catVoice, celebration, /** @type {typeof import('./greetcue.js').createGreetCue} */ createGreetCue, createMinimap, denShop, eveningLook, fairLive, farm, getHomebase, getIsTouch, ground, hud, isDen, lesson, log, market, music, overlay, player, progression, resume, roomSeed, scene, session, sessionStore, settings, startGrowthWatch, startView, state, strayCats, touchUI, walkStamp, wanderName, weather, welcome,) {
  // The corner map, everywhere but the den: the den is one small room and
  // has no map, so session.minimap is null there and every use guards for
  // it. The Old House has one, its floor plan (D12).
  // scenicsVisited is filled by interactions.js's 4 m scenic check and
  // greys out the spots already visited this walk. A tap on the map flips
  // north-up / turning and remembers the choice in the save.
  session.scenicsVisited = isDen ? null : new Set();
  // A walk picked up again: the tallies carry on, and the cat goes back to
  // its spot, looking the way it looked. The spot is cleared like any other
  // (it may have been a roof or mid-river): out of walls and water, onto
  // the ground. Everything that follows the cat catches up on its first frame.
  // A place may keep a spot she can stand on as it is (areaData.restSpot: the Old
  // House, whose furniture tops stand by its outer walls, inside the clear margin).
  if (resume) {
    restoreTallies(session, resume, { points: state.points, lifetime: state.lifetimePoints });
    const spot = areaData.restSpot?.(resume.x, resume.z) ?? clearSpot({ x: resume.x, z: resume.z }, areaData.colliders ?? [], areaData.bounds, areaData.waters ?? [], 0.6);
    cat.position.set(spot.x, ground.y(spot.x, spot.z), spot.z);
    player.setViewYaw(resume.yaw);
  } else if (arrive) {
    // Walked on through a gate or a post: she starts just inside the twin,
    // facing in, the spot cleared the same way (the live list holds the
    // gates now). On the first camp walk she faces the camp instead.
    const spot = clearSpot({ x: arrive.x, z: arrive.z }, areaData.colliders ?? [], areaData.bounds, areaData.waters ?? [], 0.6);
    const yaw = lesson?.kind === 'camp' ? lesson.heading : arrive.yaw;
    cat.position.set(spot.x, ground.y(spot.x, spot.z), spot.z);
    cat.rotation.y = /** @type {number} */ (yaw);
    player.setViewYaw(/** @type {number} */ (yaw));
    camera.position.copy(cat.position).add(cameraOffset(yaw, 0.18, startView.dist, startView.height));
    camera.lookAt(cat.position.x, cat.position.y + CAT_LOOK_Y, cat.position.z);
  } else if (birthday && areaId === BDAY_AREA) {
    // The birthday walk: at the foot of the island bridge, facing along it.
    const spot = clearSpot({ ...BDAY_START }, areaData.colliders ?? [], areaData.bounds, areaData.waters ?? [], 0.6);
    const yaw = headingToward(spot, BRIDGE_ISLAND_END);
    cat.position.set(spot.x, ground.y(spot.x, spot.z), spot.z);
    cat.rotation.y = yaw;
    player.setViewYaw(yaw);
    camera.position.copy(cat.position).add(cameraOffset(yaw, 0.18, startView.dist, startView.height));
    camera.lookAt(cat.position.x, cat.position.y + CAT_LOOK_Y, cat.position.z);
  } else if (lesson?.kind === 'camp' || Number.isFinite(areaData.spawnYaw)) {
    // The first walk on home land: the cat and the camera start facing the camp; or a place's own start facing (areaData.spawnYaw: Tiny Town looks down its table).
    const h = /** @type {number} */ (lesson?.kind === 'camp' ? lesson.heading : areaData.spawnYaw); cat.rotation.y = h;
    player.setViewYaw(h);
    camera.position.copy(cat.position).add(cameraOffset(h, 0.18, startView.dist, startView.height));
    camera.lookAt(cat.position.x, cat.position.y + CAT_LOOK_Y, cat.position.z);
  }
  // A place whose life keeps the view clear (the Old House: its walls sink and
  // its levels are drawn for hers) settles it on this start view at once, so
  // the Ready and "Welcome back!" cards, which run no area life, show her and
  // not a wall. A walk picked up again gets its camera behind her first (the
  // one above is still on the spawn), and she faces the way the note looked,
  // as the arrive branch turns her, so the card shows her from behind and not
  // side-on. No other place's life has a settle.
  if (session.areaLife.settle) {
    if (resume) {
      cat.rotation.y = resume.yaw;
      camera.position.copy(cat.position).add(cameraOffset(resume.yaw, 0.18, startView.dist, startView.height));
      camera.lookAt(cat.position.x, cat.position.y + CAT_LOOK_Y, cat.position.z);
    }
    session.areaLife.settle(cat.position, camera); session.story?.settled(); // (a story's own things follow the level drawing)
  }
  session.minimap = isDen ? null : createMinimap(hud.mapHost, {
    areaId,
    layer: buildMapLayer(areaData, scene),
    mode: progression.state.mapMode,
    getIsTouch,
    onToggle: () => {
      const m = session.minimap?.mode === 'north' ? 'turn' : 'north';
      progression.setMapMode(m);
      session.minimap?.setMode?.(m);
    },
  });
  session.minimapKit = isDen ? null : { createMinimap, buildMapLayer }; // the split HUD (src/coop/splithud.js) draws two more corner maps with these
  // Whether the map is showing; the render loop hides it while paused.
  session.minimapShown = null;

  log.startWalk();
  // A walk picked up again has already paid for what it paid for.
  if (resume) log.restore(resume.paid);
  // ...and a Farm job it had finished is finished (its hat is at the door).
  if (resume) restoreFarmJobs(farm, { log, carry, area: /** @type {Parameters<typeof restoreFarmJobs>[1]['area']} */ (/** @type {unknown} */ (areaData)) });
  // ...and a runaway balloon it had caught is not there to catch again.
  if (resume) restoreFairGames(/** @type {Parameters<typeof restoreFairGames>[0]} */ (fairLive), { log });
  // ...and the Market's tally starts at the treats it already paid for.
  if (resume) restoreMarket(market, log);
  // ...and the find it had found is not on the ground.
  if (resume) restoreFind(session.find, { log });
  if (resume) session.holidayFinds?.restore(log);
  session.winterLights = startWinterLights({ areaId, progression, log, pick: settings.get('holidayDecor') }); session.winterLit = session.winterLights?.lit ?? null; startGrowthWatch(progression.state, log); // Light the Lights (game/winterlights.js); cat stats (catstats/grow.js)
  hud.show();
  hud.setArea(placeName(areaId, progression.state.edition, CATALOG) || areaData.name);
  // Kittypets: the arrival line waits for the walk to start (the Ready? card covers the toasts); main.js toasts it on the first engage.
  session.arrivalLine = strayCats.strays.some((s) => s.wanderer) && !state.colony?.cats?.some((c) => c.name === wanderName) ? wanderArrivalLine(wanderName) : null;
  if (!session.arrivalLine) session.arrivalLine = /** @type {{ intro?: string } | null | undefined} */ (session.holidayFinds)?.intro ?? null; // (else the monthly hunt's card, world/monthlyfinds.js)
  hud.setPoints(state.points);
  hud.setRank(session.rankTitle);
  session.greetCue = createGreetCue(session, { camera, player, state });
  hud.setGoals(goalRows(/** @type {Parameters<typeof goalRows>[0]} */ (session.goals)));
  // Her made cat's role (game/rolewalk.js, lazy): an extra goal row and what the camp says to her. Not a
  // plain warrior's, not the guided first walk's (its goals are held aside), not a walk with no goals.
  session.roleWalk = null;
  if (session.goals && cat.userData.role && SAY_ROLES.includes(cat.userData.role)) {
    const mine = session;
    import('./rolewalk.js').then((m) => {
      if (!sessionStore.isCurrent(mine)) return; // the walk is over
      mine.roleWalk = m;
      if (m.attachRoleGoal(mine.goals, cat.userData.role, areaData)) hud.setGoals(goalRows(/** @type {Parameters<typeof goalRows>[0]} */ (mine.goals)));
    }).catch((err) => note('ui', err));
  }
  hud.setLesson?.(lesson?.kind === 'first' && !lesson.finished);
  loadPhoneSheet(); settleBornSkills(progression, celebration); hud.setBadges?.(writtenSkills(state)); // her stars' skills written quietly (bornskills.js), then the badges, also on a resume
  denShop?.setActive((areaId === 'den' || areaId === 'playroom') && roomSeed === undefined); // never in a room walk (the Playroom upstairs has its own spots)
  getHomebase().hide();
  session.welcome = /** @type {string} */ (welcome);
  // Her cat's picture for the Ready card (and the summary), snapped after
  // the area is built so its throwaway build can't move any draw count.
  session.portrait = herCatPortrait(progression.state);
  // A walk picked up again opens on its "Welcome back!" card, paused.
  session.resumed = !!resume;
  session.started = false;
  overlay.innerHTML = pauseCardFor(session, getIsTouch(), pauseSoundOf(settings));
  overlay.classList.remove('hidden');
  player.enable();
  touchUI.setVisible(getIsTouch());

  catVoice();
  audio.startAmbient(areaId, { dusk: eveningLook, rain: weather.condition === 'rain' });
  // roomSeed (when present) is shared by every player in the room, so a
  // co-walk hears the identical generated song; solo/den walks fall back
  // to a seed derived from this walk's own stamp. Mood mirrors the same
  // dusk/rain/sunset/day branching already used for ambience/lighting
  // above. music.setVolume(0) (pushed by applySettings) makes start() a
  // cheap no-op, so no separate "is music enabled" check is needed here —
  // being muted does NOT skip start(): the scheduler still runs, silenced
  // via music.setMuted()'s gain-zeroing, so unmuting mid-walk resumes
  // instantly instead of waiting for the next walk.
  const musicMood = eveningLook ? 'dusk' : weather.condition === 'rain' ? 'rain' : weather.condition === 'sunset' ? 'sunset' : 'day';
  music.start(roomSeed ?? seedFromCode(walkStamp), musicMood, areaId);
  // On touch a new walk starts walking at once: no "Ready?" tap between
  // Start and the cat (a desktop keeps its card, since the first click is
  // what takes the mouse; a walk picked up again keeps its card too). The
  // card's welcome line is toasted instead, and the first few walks get the
  // controls in a line. Last in startWalk: engaging tells main.js the walk
  // has begun, and everything it touches exists by now.
  if (getIsTouch() && !resume) {
    const walked = Object.values(state.walks).reduce((n, w) => n + w, 0);
    // (Not on the guided first walk: its bubble says how to walk.)
    session.startLines = [welcome, walked < TOUCH_HINT_WALKS && lesson?.kind !== 'first' ? TOUCH_START_HINT : null].filter(Boolean);
    player.setTouchEngaged(true);
  }
}
