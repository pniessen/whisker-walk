// The walk's frame, lifted out of init() in main.js (review F): one function, run once per animation frame.
// Pure move: the code is the same text it was in init(), in the same order; what it closed over is passed in.

import * as THREE from 'three';
import { BARE } from '../render/quality.js';
import { clampFog } from '../render/baregate.js';
import { CAT_LOOK_Y, coatColor } from '../cat/model.js';
import { climbBadge } from '../game/tips.js';
import { findBusy, handleFindArrival } from '../foundwear/play.js';
import { tickFindNose } from '../foundwear/live.js';
import { liftForState } from '../remotecats.js';
import { waterClearance, nearestDry } from '../world/water.js';
import { nowSec } from '../game/util.js';
import { placeInMouth } from '../carryables.js';
import { leaveMouth } from '../carrylook.js';
import { shareYarn, toyForState } from '../game/yarnshare.js';
import { sheetTopFrom } from '../sheettop.js';
import { tickAutoSniff } from '../game/autosniff.js';
import { coop } from '../coopseam.js';
import { raceResult } from '../raceweekhook.js';
import { goalRows, storyOpen } from '../goals.js'; import { holdErrands } from '../storyfirst.js';
let foldedFor = /** @type {object | null} */ (null); // the walk whose errands box is folded (a story step open)

// What init() handed over (see createWalkFrame), and the frame's own state, kept between frames.
let clockStarted = false;
/** @typedef {import('../types/bootdeps.js').WalkFrameDeps} Deps */
/** @type {Deps['audio']} */ let audio;
/** @type {Deps['camera']} */ let camera;
/** @type {Deps['clock']} */ let clock;
/** @type {Deps['findCard']} */ let findCard;
/** @type {Deps['gamepad']} */ let gamepad;
/** @type {Deps['hud']} */ let hud;
/** @type {Deps['log']} */ let log;
/** @type {Deps['noteWalk']} */ let noteWalk;
/** @type {Deps['perfHud']} */ let perfHud;
/** @type {Deps['player']} */ let player;
/** @type {Deps['progression']} */ let progression;
/** @type {Deps['qualityAdapter']} */ let qualityAdapter;
/** @type {Deps['renderFrame']} */ let renderFrame;
/** @type {Deps['tickCarryRain']} */ let tickCarryRain;
/** @type {Deps['tips']} */ let tips;
/** @type {Deps['touchUI']} */ let touchUI;
/** @type {Deps['updateAvatar']} */ let updateAvatar;
/** @type {Deps['updateInteractions']} */ let updateInteractions;
/** @type {Deps['updateMoments']} */ let updateMoments;
/** @type {Deps['getIsTouch']} */ let getIsTouch;
/** @type {Deps['getPerfLog']} */ let getPerfLog;
// `session` mirrors the store, as main.js's own binding does (the store is the one writer).
let session = /** @type {import('../types/session.js').WalkSession | null} */ (null);
/** @typedef {import('../types/session.js').WalkSession} WalkSession */
/** @type {{ x: number, z: number, pawsY: number, camera: Deps['camera'], remotes: WalkSession['remotes']['list'] | null, busy: boolean }} */ let findFrame;
/** @type {{ cat: THREE.Group | null, player: Deps['player'], session: WalkSession | null }} */ let moveCtx;
/** @type {HTMLElement | null} */ let hudEl;

// The cats that push the flaps and gaps this frame (refilled every frame,
// never reallocated).
const pushMovers = /** @type {THREE.Vector3[]} */ ([]);
// The cat's paws for paws.update, mutated every frame rather than rebuilt
// (pawprints.js reads the fields and keeps no reference).
const pawState = { x: 0, z: 0, grounded: false };
const _rainbowTo = new THREE.Vector3(); // scratch for the rainbow bearing
// ...and her pose for the birthday balloons (render/partyballoons.js).
const balloonPose = { x: 0, y: 0, z: 0, yaw: 0, hidden: false };
// The corner map's inputs, mutated every frame rather than rebuilt. The
// remote dots come from a pool that only grows when a new co-walker joins.
const mapView = { cx: 0, cz: 0, heading: 0 };
/** @type {import('../types/session.js').MapFrame['remotes']} */ const mapRemotes = [];
/** @type {import('../types/session.js').MapFrame['remotes']} */ const mapRemotePool = [];
// The tree fade's look point (the cat at CAT_LOOK_Y), mutated every frame.
const treeFadeLook = { x: 0, y: 0, z: 0 };
const mapFrame = /** @type {import('../types/session.js').MapFrame} */ ({ race: null, quest: null, scenics: null, visitedScenics: null, remotes: mapRemotes, camp: null, posts: null });

let walkNoteAccum = 0;

/** Called once by init() in main.js, where the frame used to be declared; answers the frame. */
/** @param {Deps} d */
export function createWalkFrame(d) {
  ({
    audio, camera, clock, findCard, gamepad, hud, log, noteWalk, perfHud, player, progression, qualityAdapter,
    renderFrame, tickCarryRain, tips, touchUI, updateAvatar, updateInteractions, updateMoments, getIsTouch, getPerfLog,
  } = d);
  const { sessionStore } = d;
  session = sessionStore.get();
  sessionStore.onChange((next) => { session = /** @type {typeof session} */ (next); });
  // The fight camera frames the pair just above the fight sheet (Task 5b): the sheet's height is fightui's
  // --fight-sheet-h on #hud, an inline style read (no layout), only while a fight is on.
  hudEl = document.getElementById('hud');
  // The find's inputs (foundwear/live.js update), mutated every frame rather than rebuilt.
  findFrame = { x: 0, z: 0, pawsY: 0, camera, remotes: /** @type {import('../types/session.js').WalkSession['remotes']['list'] | null} */ (null), busy: false };
  // The moves' context (traversallive.js), made once: walkFrame fills in its cat and session before each call
  // (and empties them after late), so an engaged frame allocates nothing for it.
  moveCtx = { cat: /** @type {THREE.Group | null} */ (null), player, session: /** @type {typeof session} */ (null) };
  return walkFrame;
}

/** @param {WalkSession} session @param {number} dt */
function floatToy(session, dt) {
  // THE YARN BALL FLOATS — v20.
  //
  // The toy is bounds-only (deliberately: it is not the player, and giving
  // it a collider pass would change how it bounces off everything). Once
  // water blocks, a ball batted or kicked into the pond is unreachable to
  // a cat that cannot swim: there is one ball a walk (it lies around to
  // find since the controls review, 2026-11-19), and the roll home
  // (avatar.js) waits 25 s. Clamping it out of the water instead would
  // break the thing that makes the Docks fun, which is sending the ball
  // over the canal. So the ball floats ashore.
  //
  // Only while it is ON the surface: toy.js rests it at its own 0.13
  // radius, so anything above 0.2 is still in flight and a ball sailing
  // over the canal is untouched. It drifts at 2.2 m/s — a slow current,
  // slower than a cat and slower than a rolling ball, so a ball skipping
  // across the water still goes where it was thrown and only the settled
  // one gets carried in. It aims at the same nearestDry the cat is pushed
  // out by, which beaches it exactly where the cat can reach it, and puts
  // it on the pier or a bridge deck when that is nearer than the shore.
  //
  // 0.5 is where the drift stops, measured the same way the cat's own
  // stand-off is: the cat is held 0.35 back from the waterline and bats
  // its ball from 0.5 (game/avatar.js), so a ball beached at 0.5 is
  // playable rather than parked in the surf just out of reach. Stopping at
  // the waterline itself would leave it half in the water and exactly on
  // the edge of the bat range.
  const toyPos = session.toy.mesh.position;
  // Gorge part 1: "on the surface" is measured from the ground under it.
  if (session.toy.active && toyPos.y - session.ground.y(toyPos.x, toyPos.z) <= 0.2 &&
      waterClearance(session.areaData.waters, toyPos.x, toyPos.z) < 0.5) {
    const dry = nearestDry(session.areaData.waters, toyPos.x, toyPos.z, 0.5);
    const dx = dry.x - toyPos.x;
    const dz = dry.z - toyPos.z;
    const d = Math.hypot(dx, dz);
    if (d > 1e-4) {
      const step = Math.min(d, 2.2 * dt);
      toyPos.x += (dx / d) * step;
      toyPos.z += (dz / d) * step;
    }
  }
}

/** @param {WalkSession} session @param {number} dt @param {number} t */
function tickFinds(session, dt, t) {
  // Gorge part 1: the paws' world height, the ground under the cat plus perchY.
  // Under the sea (the Reef) her paws are the float height higher: the two golden mice that hang in bubble columns are reached by floating
  const floatLift = +player.floatY || 0; // a number always (the Reef's float height, 0 everywhere else)
  const pawsY = session.ground.flat ? player.perchY + floatLift
    : session.ground.y(session.cat.position.x, session.cat.position.z) + player.perchY + floatLift;
  const gm = session.goldMice.checkFind(session.cat.position, pawsY);
  if (gm && progression.recordGolden(gm.id)) {
    log.awardOnce('legend', gm.id, 'a GOLDEN MOUSE! 🥇');
    session.fx.burst(session.cat.position, 0xf2c14e, 18);
    audio.fanfare();
    session.goldMice.remove(gm.id);
  }
  // Found outfits: the walk's find, at the golden mouse's reach. Hers
  // waits while she is busy (findBusy); a partner's never does.
  findFrame.x = session.cat.position.x;
  findFrame.z = session.cat.position.z;
  findFrame.pawsY = pawsY;
  findFrame.remotes = session.remotes.list;
  findFrame.busy = findBusy(session);
  const arrival = session.find.update(dt, t, findFrame);
  // A find taken is written into the walk's note at once (not at the next
  // few-second note): a walk picked up after the page is closed knows it
  // is taken and never gives a second one (restoreFind).
  if (arrival && handleFindArrival(session, arrival, { progression, log, hud, audio, card: findCard })) noteWalk();
  // The holiday errand's finds (a lazy chunk; none outside a window): the same frame, its own arrivals.
  session.storyCard?.update(dt); hud.setToastHold?.(!!(session.storyCard?.isOpen?.() || session.storyCard?.isPending?.()), true); session.trial?.update(dt); session.wants?.update(dt); // the keyed spots' wants (trials/keywants.js); the skill trial (src/trials/, a lazy chunk; game/trialhook.js), once it has come
  holdErrands(session); const open = storyOpen(session); if (session.goals && open !== (foldedFor === session)) { foldedFor = open ? session : null; hud.setGoals(goalRows(/** @type {Parameters<typeof goalRows>[0]} */ (session.goals), session.errandRows, open), open); } // a place story's step opened or closed: the errands box folds to its title or opens again (hud.js setGoals), errands chunk loaded or not
  const holidayArrival = session.holidayFinds?.update(dt, t, findFrame);
  if (holidayArrival && session.holidayFinds?.handle(holidayArrival, { progression, log, hud, audio, fx: session.fx, cat: session.cat })) noteWalk();
}

/** @param {WalkSession} session @param {number} dt */
function tickRace(session, dt) {
  // Daily zoomies race: advance the ring timer/crossing checks, then
  // reflect it in the HUD objective (throttled to actual ring changes)
  // and, on the run→done transition, pay out the local best-time record.
  // Conflict resolution with a quest's own objective: the lost-kitten/
  // letter/glasses quest objective always wins — while s.quest?.state
  // === 'active', the race simply doesn't touch hud.setObjective at all
  // (neither writing its own ring text nor clearing the quest's), so a
  // race running alongside an active quest never clobbers what the
  // player is actually supposed to be doing.
  const wasRacing = session.race.state === 'running';
  session.race.update(dt, session.cat.position, camera);
  const questActive = session.quest?.state === 'active';
  if (session.race.state === 'running') {
    if (questActive) {
      // The quest objective owns the HUD right now — reset raceRingShown
      // to null (rather than leaving it at the last ring shown) so that
      // the moment questActive flips back to false (quest accepted-then-
      // completed mid-race, or abandoned), the != currentRing check
      // below fires on the very next frame and re-writes "Race: ring
      // N/5" immediately, instead of waiting for the next ring crossing.
      session.raceRingShown = null;
    } else if (session.raceRingShown !== session.race.currentRing) {
      session.raceRingShown = session.race.currentRing;
      hud.setObjective(`Race: ring ${session.race.currentRing}/5`);
    }
  } else if (wasRacing && session.race.state === 'done') {
    if (session.raceRingShown != null && !questActive) hud.setObjective(null);
    session.raceRingShown = null;
    const r = progression.recordRace(session.raceDate, session.areaId, session.race.timeMs);
    raceResult(hud, session, progression, r.isBest); // today's line, and with ?raceweek=1 this week's
    // v18 Task 1.4: a SECOND, dedicated tally alongside the unchanged
    // award — same reasoning as the perch tally in
    // game/interactions.js, never a retyping. 'goal' is shared with the
    // three ordinary per-walk goal completions, so feats.goal reaches 3
    // in a single normal walk and could never mean "finished the race 3
    // times"; retyping this award would instead change what the walk
    // summary and the goals system see. Points and the discovery-log
    // line are untouched.
    //
    // GATED ON THE AWARD ACTUALLY PAYING (v18 final review). race.js's
    // state machine is idle→running→done with no path back, so this
    // branch cannot re-fire within a walk today and the gate is a no-op
    // in practice. It is here because the ungated shape is what made
    // feats.perch farmable: any future edit that lets a walk re-enter
    // 'running' would otherwise reopen the same hole silently. The
    // awardOnce return (0 when already seen this walk, points otherwise)
    // is the same per-walk dedup the perch tally now rides.
    const racePaid = session.race.pay?.(log) ?? log.awardOnce('goal', 'race-done', session.race.finishLabel); // (an errand pays itself)
    if (racePaid > 0) progression.recordFeat?.('race');
    session.fx.burst(session.cat.position, 0xffe27a, 14);
  }
}

/** @param {WalkSession} session @param {number} dt @param {number} t */
function tickWorld(session, dt, t) {
  session.fx.update(dt, camera);
  session.skyLife.update(dt);
  // Water and wind both stay on REAL dt/t, never the slow-mo `wdt` above.
  // The slow-mo beat exists to slow CRITTERS for a pounce; dragging the
  // canal and the foliage down with them reads as the whole world
  // lurching, which is the same reason skyLife and weather sit here.
  session.water.update(dt);
  session.waterDress.update(dt);
  // Re-fits the sun's shadow frustum around the view. It reads where the
  // camera ended up this frame, which is why it
  // has to sit AFTER player.update above (which is what moves the camera)
  // and before renderFrame() below. It is inside the `player.engaged`
  // block for the same reason: when the player is not engaged the camera
  // is not moving, so there is nothing to re-fit. Gorge part 1: it also
  // takes the ground under her cat (0 on every shipped map), which it
  // eases over dt.
  session.shadows.update(session.ground.y(player.position.x, player.position.z), dt);
  // Wind takes ABSOLUTE elapsed time (the same `t` goldMice.update gets),
  // not a delta: every rotation is recomputed as a pure function of `t`,
  // so there is no running total to drift. Intensity is the only place
  // weather touches it — the module never imports weather.js itself, it
  // just takes the hint. 1.7 is "noticeably windier" and well under the
  // module's storm ceiling of 2.
  session.wind.update(t, session.weather.condition === 'rain' ? 1.7 : 1);
  // The lawn tufts take the same t and intensity as wind, and read the
  // camera, so this sits after player.update like shadows.update above.
  session.grass.update(t, session.weather.condition === 'rain' ? 1.7 : 1);
  // Paw prints, after player.update so they follow this frame's paws. Only
  // a cat with its paws on the ground prints: not perched, not mid-pounce
  // (hopY), not swimming. The trail itself ignores a cat that isn't moving.
  pawState.x = session.cat.position.x;
  pawState.z = session.cat.position.z;
  pawState.grounded = !session.perched && player.perchY === 0 && !(player.hopY > 0) && !player.inWater;
  session.paws.update(dt, pawState);
  // The birthday balloons: away while she swims or rides.
  balloonPose.x = pawState.x;
  balloonPose.y = session.cat.position.y;
  balloonPose.z = pawState.z;
  balloonPose.yaw = session.cat.rotation.y;
  balloonPose.hidden = player.inWater || !!session.fair?.riding;
  session.balloons.update(dt, t, balloonPose);
  // Clouds take the same absolute t and follow the camera, so after player.update too.
  session.clouds.update(t);
  session.ambient.update(t, session.weather.condition === 'rain' ? 1.7 : 1);
  session.remotes.update(dt, nowSec(), session.areaData.waters, session.fair);
  // Splashes, ripples and the wake for my cat, then each placed co-walker.
  session.splash.track(player.waterState, session.cat.position.x, session.cat.position.z, session.cat.rotation.y, player.speed, session.cat.scale.y, dt, player.hopY);
  for (const r of session.remotes.list) {
    if (r.water.placed) session.splash.track(r.water, r.group.position.x, r.group.position.z, r.group.rotation.y, r.speed, r.group.scale.y, dt);
  }
  session.fish.update(dt);
  session.splash.update(dt);
  // v21 3b Task 14: every cat on my screen pushes the flaps and gaps — mine
  // first, then my co-walkers' as remotecats.js has just placed them — so
  // a partner's push swings them here with no wire event. Only my own push
  // makes a sound: a flap's soft thunk, a hedge's rustle.
  pushMovers.length = 0;
  pushMovers.push(session.cat.position);
  // (only cats drawn yet: one still waiting for its first state pushes nothing)
  for (const r of session.remotes.placed) pushMovers.push(r.group.position);
  for (const push of session.pushThroughs.update(dt, pushMovers)) {
    if (push.by === 0) (push.kind === 'gap' ? audio.zoomWind() : audio.landThump());
  }
}

/** @param {WalkSession} session */
function tickMap(session) {
  // The corner map, after remotes.update so co-walker dots sit where
  // their cats are this frame. It throttles and skips repaints itself.
  if (session.minimap) {
    const f = player.forward();
    mapView.cx = session.cat.position.x;
    mapView.cz = session.cat.position.z;
    mapView.heading = Math.atan2(-f.x, -f.z);
    mapFrame.race = session.race;
    mapFrame.quest = session.quest;
    mapFrame.scenics = session.areaData.scenics;
    mapFrame.visitedScenics = session.scenicsVisited;
    mapFrame.camp = session.campMarker;
    mapFrame.posts = session.postMarkers;
    mapFrame.cuePin = session.cuePin ?? null; mapFrame.ladder = session.areaId === 'reef'; mapFrame.guide = session.lesson?.open && session.lesson.tutorial?.step === 4 ? session.lesson.stray?.group.position ?? null : session.greetCue?.dot ?? null; mapFrame.start = storyOpen(session) ? null : /** @type {{ start?: { x: number, z: number } } | null | undefined} */ (session.errandRows)?.start ?? null; // the errand start the list names; the guided walk's follow step: the guide's dot; else the greet cue's cat
    mapRemotes.length = 0;
    // a co-walker's dot from its first state, as its cat is drawn (remotecats.js)
    for (const r of session.remotes.placed) {
      let dot = mapRemotePool[mapRemotes.length];
      if (!dot) { dot = { x: 0, z: 0, color: 0 }; mapRemotePool.push(dot); }
      dot.x = r.group.position.x;
      dot.z = r.group.position.z;
      dot.color = coatColor(r.breed, r.look);
      mapRemotes.push(dot);
    }
    session.minimap.update(mapView, mapFrame);
  }
}

/** @param {WalkSession} session @param {number} dt */
function tickNet(session, dt) {
  // ghost ball is only shown (and batable) while I don't have the ball
  // here, and its last report is fresh — a remote who went quiet
  // (despawned, dropped) shouldn't leave a phantom ball behind; the ball
  // comes back to this screen where she last had it (game/yarnshare.js).
  if (session.net && shareYarn(session, nowSec(), dt)) {
    session.toyGhost.visible = true;
    const [rx, rz] = session.remoteToy.pos;
    session.toyGhost.position.set(rx, session.ground.y(rx, rz) + 0.13, rz);
  } else {
    session.toyGhost.visible = false;
  }
  if (session.net) {
    session.netSendAccum += dt;
    if (session.netSendAccum >= 0.125) { // 8Hz
      session.netSendAccum = 0;
      session.net.sendState({
        v: 1,
        id: session.playerId,
        pos: [session.cat.position.x, session.cat.position.z],
        yaw: session.cat.rotation.y,
        pose: session.pose,
        speed: player.speed,
        toy: toyForState(session.toy),
        // her height on a perch or seat, and the seat (remotecats.js liftForState)
        ...liftForState(player.perchY, session.fair.riding, player.floatY),
        // the place she is in: a co-walker elsewhere does not draw her
        area: session.areaId,
      });
    }
  }
  if (session.weather.rainbowVisible) {
    const to = _rainbowTo.set(session.weather.rainbowPos.x, 0, session.weather.rainbowPos.z).sub(camera.position).setY(0);
    if (to.normalize().dot(player.forward()) > 0.6) {
      log.awardOnce('rainbow', 'rainbow', 'a rainbow after the rain! 🌈');
    }
  }
}

/** @returns {boolean | void} */
function walkFrame() {
  // The 30 fps cap (game/adaptquality.js): a skipped refresh does nothing
  // at all, not even read the clock, so the next frame's dt covers both.
  if (session && !qualityAdapter.shouldRender(performance.now())) return false;
  perfHud.frameStart(performance.now(), session);
  getPerfLog()?.frame(performance.now(), session);
  if (!clockStarted) { clock.reset(); clockStarted = true; } // THREE.Timer as Clock was: the first frame reads 0
  clock.update(); const dt = Math.min(clock.getDelta(), 0.05), t = clock.getElapsed();
  coop.poll?.(dt);
  gamepad.poll(dt, coop.pad);
  if (!session) { perfHud.frameEnd(null, performance.now()); return; }
  // The corner map shows only while the walk is being played: not behind
  // the Ready? and pause cards, which are exactly the times the player is
  // not engaged. (The viewfinder hides it in hud.setCamera; the summary
  // comes after endWalk has disposed it.)
  if (session.minimap && session.minimapShown !== player.engaged) {
    session.minimapShown = player.engaged;
    if (player.engaged) session.minimap.show();
    else session.minimap.hide();
  }
  if (player.engaged) {
    // The moves (traversallive.js) first: on a crossing or in a hop they
    // place her and hold the player, so player.update leaves her there and
    // puts the camera on this frame's spot. NO_TRAVERSAL does nothing.
    moveCtx.cat = session.cat;
    moveCtx.session = session;
    session.traversal.update(dt, t, moveCtx);
    // `waters` is v20's fourth argument: the area's water footprints, which
    // player.update blocks the cat out of unless Sea Legs is on. The den has
    // none and passes undefined, which the default handles. The fifth is
    // the people's soft bumps: the Fairground show's visitors there, else
    // the villagers'.
    player.update(dt, session.areaData.colliders, session.areaData.bounds, session.areaData.waters, session.fair?.show?.bumps ?? session.critters?.bumps);
    coop.frame?.(dt);

    // Zoomies FOV kick: ease toward a wider field of view while sprinting,
    // back to normal otherwise. updateProjectionMatrix is comparatively
    // expensive, so it's skipped on frames where the eased value barely
    // moved (a settled camera.fov near its target, e.g. mid-hold or
    // mid-cooldown) rather than called unconditionally every frame.
    const fovTarget = player.zooming ? 77 : 70;
    const fovDelta = (fovTarget - camera.fov) * Math.min(1, dt * 4);
    if (Math.abs(fovDelta) > 0.01) {
      camera.fov += fovDelta;
      camera.updateProjectionMatrix();
    }

    // Sparkle trail while zooming — throttled to every 0.12s so it reads as
    // a trail of bursts rather than a solid particle firehose. Generic
    // (breed/gear-agnostic): the v11 "Superhero Cape" item spec calls for
    // the cape to own its own zoomie sparkle trail, but no cape-specific
    // trail effect exists yet, so this shared trail covers everyone who
    // zooms — decision: generic trail for all, cape differentiation
    // dropped for now (simpler, and kid-fairer than a paywalled trail).
    if (player.zooming && !session.reducedMotion) {
      session.zoomTrailAccum += dt;
      if (session.zoomTrailAccum >= 0.12) {
        session.zoomTrailAccum = 0;
        session.fx.burst(session.cat.position, 0xfff2c0, 4);
      }
    } else {
      session.zoomTrailAccum = 0;
    }

    // Wind whoosh fires once on the transition INTO zooming, not every
    // frame while zooming continues.
    if (player.zooming && !session.wasZooming) audio.zoomWind();
    session.wasZooming = player.zooming;

    // Slow-mo on a perfect stalk-and-pounce catch: critters/strays slow down for
    // a beat while player/camera/remotes keep real-time motion (remotes MUST stay
    // real dt — slowing their interpolation would desync them from the network clock).
    // skyLife (birds only; clouds live in render/clouds.js now) also stays on real dt
    // below. In a co-walk its rng is seeded from roomSeed, so partners draw the same
    // sequence of flock headings and gaps — but its timer counts down on each client's
    // own frame time from each client's own walk start, so flocks are only roughly in
    // step across clients, never identical. Slow-mo would just push this client's
    // flocks further out of step for no reason; nothing in the game reads a bird.
    if (session.slowmoTime > 0) session.slowmoTime -= dt;
    const wdt = session.slowmoTime > 0 ? dt * 0.35 : dt;
    session.critters.update(wdt, t, session.cat.position, session.cat.position, session.cat);
    session.strayCats.update(wdt, t, session.cat.position, {
      stalking: player.stalking,
      catSpeed: player.speed,
      toy: session.toy,
    });
    session.clanCats.update(wdt, t, session.cat.position);
    session.birthday?.update(wdt, t, session.cat.position);
    session.intruders.update(dt, session.cat.position);
    session.toy.update(dt, session.areaData.bounds);
    floatToy(session, dt);
    session.weather.update(dt, camera.position, camera);
    // After the weather: a rainbow's sun write becomes the base the Gorge shades.
    session.areaLife.update(dt, t, session.cat.position, camera, session);
    session.job?.update(dt, t, session.cat.position, camera, session); session.errands?.update(dt, t); session.cueTakes?.update(dt); session.homeCue?.tick(dt); // the place job (src/jobs/live.js), the errands
    session.secrets.update(dt, t, session.cat.position, player.speed);
    session.goldMice.update(t);
    // After player.update: a chase scamper overrides the cat's position.
    session.rival.update(dt, t, session.cat.position, session.cat);
    // v21 3b Task 16: the yard dog, after the rival (they share
    // session.chasing, so only one of them ever moves the cat at a time).
    session.dog.update(dt, session.cat.position, session.cat, { stalking: player.stalking, still: !!session.story?.softPaws() && !player.inputActive && !((session.pounceTime ?? 0) > 0) });
    // Appletree Farm's animals, after player.update: a cat on a cow's back is
    // carried by her from here (farmanimals.js).
    session.farm.update(dt, t, { cat: session.cat, player, session });
    // The Fairground's rides, likewise: they turn, and a cat on a seat is
    // carried by it from here (fairlive.js). They also place the camera.
    session.fair.update(dt, t, { cat: session.cat, player, session });
    // The Market Square's stallholders and its treats (marketlive.js): the
    // rhythm, the coo and the shoo read where she is now; the hop is added
    // to her own walk (NO_MARKET elsewhere).
    session.market?.update(dt, t, { cat: session.cat, player, session }); session.story?.update(dt, t, session.cat.position); // the place story (src/placestory/)
    // Clan Life Part 2: the clan fight, after everything that can move the
    // cat (player.update, a chase): it writes the fighting cat's spot.
    session.clanFight.update(dt, session);
    // The fight camera, over the follow camera player.update placed: while a
    // fight is on, no tree hides either cat (src/fightcam.js).
    session.fightCam?.update(dt, {
      subject: session.clanFight.cameraSubject, cameraMode: session.cameraMode, camera, cat: session.cat.position,
      sheetTop: session.clanFight.cameraSubject ? sheetTopFrom(parseFloat(/** @type {string} */ (hudEl?.style.getPropertyValue('--fight-sheet-h'))), window.innerHeight) : null,
    });
    session.job?.afterCamera(dt); session.story?.afterCamera(dt); session.clanFight.afterCamera?.(); // a job's glimpse or a story's cut writes the camera last; then the fight's icon
    // The tree fade, over the camera's final place this frame: a tree between
    // it and the cat (at CAT_LOOK_Y, the fight camera's look) turns
    // see-through. Materials only; the den's list is empty.
    treeFadeLook.x = session.cat.position.x;
    treeFadeLook.y = session.cat.position.y + CAT_LOOK_Y;
    treeFadeLook.z = session.cat.position.z;
    // Bigger areas: build and drop strip tiles round the cat, before the
    // fade so a tree built this frame is already known to it.
    session.stripTiles?.update(dt, session.cat.position.x, session.cat.position.z);
    session.treeFade?.update(dt, camera, treeFadeLook);
    session.rustle?.update(dt, session.cat.position);
    tickFinds(session, dt, t);
    session.kittenEnc.update(dt, session.cat.position, t, session.reducedMotion);
    tickRace(session, dt);
    session.tippables.update(dt);
    session.knockables.update(dt); // v21 3b: a knocked thing's fall off its ledge
    session.carry.items.update(dt); // v21 3b: a held thing follows its holder's mouth
    if (session.toy.held) placeInMouth(session.toy.mesh, session.cat); else leaveMouth(session.toy.mesh); // ...and so does the yarn ball (its own size again however it left her)
    tickCarryRain(session, dt); // v21 3b: falling rain loosens the grip; the item slips
    session.scent.update(dt);
    // The stand-still sniff, then the hints (both this device's own).
    tickAutoSniff(session, dt);
    // ...and with the Twitchy Nose, the trail to the find (after the
    // treasure sniff, which advances walkTime).
    tickFindNose(session, dt, progression.state);
    tips.update(session, dt); session.greetCue?.update(dt); // (the one-goal walks' cat cue, game/greetcue.js)
    tickWorld(session, dt, t);
    tickMap(session);
    session.chatBubbles?.update();
    session.ghosts.update(dt, t);
    session.denCats.update(dt, t, session.cat.position);
    // Wave 2.1's contact decals. Takes no dt — like session.shadows.update()
    // it is a pure function of where things ENDED UP this frame, so its only
    // requirement is ordering: it must run after everything that owns a
    // decal has already moved. That is player.update (the cat), the
    // critters/strays updates near the top of this block, and ghosts.update
    // immediately above — hence its position here at the end of the movers
    // rather than beside session.shadows.update(). Only the mover mesh is
    // touched; the static props' matrices were written once at build.
    session.decals.update();
    tickNet(session, dt);
    updateAvatar(session, dt, t);
    // After the cat is posed: a cat that has just left a ride's seat starts
    // her hop down in this same frame (fairlive.js).
    session.fair.late(dt, t, { cat: session.cat, player, session });
    // And the moves' touches on the pose: the tail out on a crossing, the
    // rump wiggle, the leap's lean, the landing bounce (traversallive.js).
    moveCtx.cat = session.cat;
    moveCtx.session = session;
    session.traversal.late(dt, t, moveCtx);
    moveCtx.cat = null; // so an ended walk's session is not held past its frame
    moveCtx.session = null;
    updateInteractions(session);
    coop.late?.(dt);
    // The paw's climb badge (touch only; the keyboard has no paw), a few
    // times a second from the same facts the hints use.
    session.climbAccum = (session.climbAccum ?? 0) + dt;
    if (session.climbAccum >= 0.25) {
      session.climbAccum = 0;
      touchUI.setClimb(getIsTouch() ? climbBadge(session, player, progression.state) : null);
      touchUI.setKick(getIsTouch() && player.canFloat); // the Reef: the pounce slot is the held kick button
      hud.setFloat(player.canFloat); // and the key strip says hold Space to float
    }
    updateMoments(session, dt);
    if (session.questGiver?.marker?.visible) {
      session.questGiver.marker.position.y = 2.1 + Math.sin(t * 3) * 0.12;
    }
  }
  // Before the draw, never after: a pixel-ratio change reassigns
  // canvas.width, which clears the buffer, so doing it after renderFrame()
  // would present a blank frame (a visible flash at a step-down).
  qualityAdapter.frame(session, performance.now());
  if (session && qualityAdapter.bareNow()) clampFog(session.scene, BARE.fogFar);
  const drawAt = performance.now();
  renderFrame();
  const doneAt = performance.now();
  perfHud.frameEnd(session, doneAt);
  getPerfLog()?.end(doneAt, drawAt);
  // Mid-walk resume: note the walk every 5 s. After the draw on purpose: a
  // walk picked up again that cannot get through a frame never reaches
  // this, so it is never marked healthy, its count of failed tries stands
  // and the next launch but one opens at home.
  if (session) {
    walkNoteAccum += dt;
    if (walkNoteAccum >= 5) {
      walkNoteAccum = 0;
      session.healthy = true;
      noteWalk();
    }
  }
}
