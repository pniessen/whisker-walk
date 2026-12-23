// startWalk's dog, kitten, race and errands, lifted out of walk.js's startWalk unchanged (engineering review F).

import { isBrave } from '../catstats/effects.js';
import { propsFor } from '../propsets.js';
import { seedFromCode } from '../rng.js';
import { storyHolds } from '../placestory/hook.js';
import { isWalkableAt } from '../player.js';
import { chaseAllowed } from '../chaseallowed.js';
import { bus } from '../events.js';
import { lessonOpen } from './guidewalk.js';
import { goalRows, storyOpen } from '../goals.js';

// The yard dog, the lost-kitten encounter, the daily race and the errands: this walk's small encounters, hung on the session.
/** @typedef {import('../types/gamewalkparts.js').WalkArgs} W */
/** @param {W['areaData']} areaData @param {W['areaId']} areaId @param {W['audio']} audio @param {W['cat']} cat @param {W['createKittenEncounter']} createKittenEncounter @param {W['createRace']} createRace @param {W['createYardDog']} createYardDog @param {W['decals']} decals @param {W['duskLookNow']} duskLookNow @param {W['ground']} ground @param {W['hud']} hud @param {W['jobs']} jobs @param {W['kittenPlan']} kittenPlan @param {W['lesson']} lesson @param {W['log']} log @param {W['player']} player @param {W['progression']} progression @param {W['raceCourse']} raceCourse @param {W['reducedMotion']} reducedMotion @param {W['roomSeed']} roomSeed @param {W['scene']} scene @param {W['session']} session @param {W['soloSeed']} soloSeed @param {W['state']} state @param {W['walkPois']} walkPois */
export function setupEncounters(areaData, areaId, audio, cat, createKittenEncounter, createRace, createYardDog, decals, duskLookNow, ground, hud, jobs, kittenPlan, lesson, log, player, progression, raceCourse, reducedMotion, roomSeed, scene, session, soloSeed, state, walkPois,) {
  // v21 3b Task 16 — The dog in its yard. One per outdoor area (propsets.js's
  // dogYard; the den has none, so this is the inert NO_DOG there). Trot onto
  // its lawn and it barks and chases you off, the rival patrol's scamper
  // over again; stalk in and you get halfway to its kennel first. A fearless
  // or steady cat is only barked at, as the shipped bark-freeze spared them.
  // The same gate as the rival (chaseAllowed): never a perched cat, never in
  // photo mode, and never while the rival's chase owns the cat — the two
  // share session.chasing, so they never both write its position.
  //
  // THE DOG TAKES NOTHING. Like the rival's branch, this calls no progress,
  // colony, discoveries or points function: no freeze, no drop (whatever is
  // in your mouth stays there), no marks, no taming. It moves the cat and
  // says one line. Local to this device (nothing on any wire), no
  // randomness. Its kennel is solid; its meshes are freed in endWalk before
  // the scene traversal. Spotting it is updateInteractions' (s.dog.spotPos).
  const fearlessCat = isBrave(cat.userData.breed, cat.userData.stars);
  // A fearless cat hears the bark every time, and is told so once a walk.
  let shrugged = false;
  const dog = createYardDog(scene, propsFor(areaId).dogYard, {
    reducedMotion,
    isWalkable: (/** @type {number} */ x, /** @type {number} */ z) => isWalkableAt(areaData, x, z),
    ground,
    canChase: () => chaseAllowed(player, session),
    fearless: fearlessCat,
    onBark: () => {
      audio.bark();
      bus.emit('tip', { id: 'dog' });
      if (fearlessCat && !shrugged) {
        shrugged = true;
        hud.toast("The dog barks. You don't even flinch. 😼");
      }
    },
    onChase: () => {
      player.halt();
      session.chasing = true; // avatar.js plays the run gait and ends a rest; interactions.js ignores climb/pounce
      hud.toast('Woof! The dog chased you off its lawn! 🐕');
    },
    onSettled: () => { player.halt(); session.chasing = false; },
  });
  for (const c of dog.colliders) areaData.colliders.push({ ...c });
  if (dog.group) decals.follow(dog.group);
  session.dog = dog;

  // lost-kitten quest chain: solo walks only (roomSeed === undefined) — a
  // co-walk kitten would desync the shared canon since it's driven by
  // this device's own progression.state.kitten.stage. A no-op stub (same
  // shape as goldMice's above) covers every other case: co-walks, and
  // solo walks where kittenPlan has nothing to offer this stage/area.
  // At home she circles the area's kitten spot (areaData.kittenHome: the
  // Old House's hall, clear of its shut front door), else its spawn.
  const kittenPlanResult = roomSeed === undefined
    ? kittenPlan(progression.state.kitten.stage, areaId)
    : null;
  session.kittenEnc = kittenPlanResult
    ? createKittenEncounter(scene, kittenPlanResult, areaData.kittenHome ?? areaData.spawn, { onMew: () => { if (!lessonOpen(session)) audio.trill(0.7, 1.5); }, ground })
    : { group: null, update() {}, promptAt: () => null, interact: () => null, dispose() {} };
  // Fixed at walk start, from the SAME kittenPlanResult that built the
  // encounter above — handleInteract's 'kitten' branch dispatches on this,
  // not the live progression.state.kitten.stage. Reading the live stage
  // there let three E-presses in one walk race through all three award
  // branches (trail's promptAt had no post-interact gate, so a stray extra
  // press re-entered handleInteract, saw the stage the FIRST press just
  // advanced to, and paid the next branch's award — collapsing the whole
  // 3-walk arc into one walk). setKittenStage is monotonic, so branching on
  // this stale-by-design kind can never regress the stage either way.
  session.kittenPlanKind = kittenPlanResult?.kind ?? null;

  // Daily zoomies race (Task 6.3): a 5-checkpoint course seeded from
  // TODAY's date + this area — NOT walkRng (that stream is reserved for
  // the shared co-walk world-gen sequence both clients step through in
  // lockstep; the race seed must stay identical every time either sibling
  // opens this area today, including a re-walk, so it can't be perturbed
  // by weather/secrets rolls upstream of it) and no wire event ever
  // carries the course itself — a solo player AND every device in a room
  // independently derive the exact same 5 waypoints from (today, areaId),
  // so siblings racing together are automatically on the same course.
  // areaData.pois always has >= 8 entries for every real area (see
  // src/world/*.js), but the guard below keeps this inert instead of
  // throwing if a future area (e.g. the den) ever ships with fewer than 5.
  const today = new Date().toISOString().slice(0, 10);
  // The Gorge ships a fixed, ordered climb course (areaData.raceCourse): the
  // random daily course would send kids up and down the path. It is fixed
  // data, so both co-walkers agree, and it draws nothing from walkRng (the
  // daily course never did either: it has its own date-seeded stream).
  session.race = areaData.raceCourse
    ? createRace(scene, areaData.raceCourse, areaData.spawn, { ground, kind: 'climb', dusk: !!duskLookNow })
    : walkPois.length >= 5
    ? createRace(scene, raceCourse(walkPois, seedFromCode(today + '-' + areaId)), areaData.spawn, { ground, dusk: !!duskLookNow })
    : /** @type {W['session']['race']} */ (/** @type {unknown} */ ({ state: 'idle', timeMs: 0, currentRing: 0, rings: [], pad: null, update() {}, promptAt: () => null, begin() {}, dispose() {} }));
  session.areaId = areaId;
  session.raceDate = today;
  // last "ring N/5" value written to the HUD objective (or null when the
  // race isn't the one currently occupying it) — lets the per-frame loop
  // below update the objective only on an actual ring change instead of
  // every frame, and tells the 'done' transition whether it's safe to
  // clear the objective (only if OUR text is still the one showing).
  session.raceRingShown = null;
  session.errands = storyHolds(areaId, state, roomSeed) ? null : jobs.errands(session, { rows: (session.errandRows = []), onRows: () => hud.setGoals(goalRows(session.goals, session.errandRows, storyOpen(session)), storyOpen(session)), scene, areaId, ground, seed: roomSeed ?? soloSeed, lesson, log, hud, audio, player, reducedMotion, dusk: !!duskLookNow }); // (jobs on: src/errands/)
}
