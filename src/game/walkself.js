// startWalk's cat, player and camera set-up, lifted out of walk.js's startWalk unchanged (engineering review F).

import { activeCat, scarKey, walkedCatId } from '../customcats.js';
import { tele } from '../telehook.js';
import { buildCat, effectiveWear, CAT_LOOK_Y } from '../cat/model.js';
import { suitKit } from '../suithook.js';
import { attachOwnTag } from './owntag.js';
import { paceFor, effectStars } from '../catstats/effects.js';
import { placePace, placeFloat } from '../placephysics.js';
import { zoomTuning, canSwim } from '../player.js';
import { clampZoomStep, maxZoomStep, zoomView } from '../camzoom.js';
import { cameraOffset } from '../catcam.js';

// Her cat and the player: build the cat, put it at the spawn, hand the player its avatar, ground, pace and zoom, and set the first camera.
/** @typedef {import('../types/gamewalkparts.js').WalkArgs} W */
/** @param {W['areaData']} areaData @param {W['areaId']} areaId @param {W['camera']} camera @param {W['ground']} ground @param {W['player']} player @param {W['progression']} progression @param {W['reducedMotion']} reducedMotion @param {W['scene']} scene @param {W['settings']} settings @param {W['state']} state @param {W['suitUp']} suitUp @returns {[W['pace'], ReturnType<NonNullable<typeof import('../telehook.js').tele.kit>['suitFor']> | null, W['cat'], W['active'], W['myScarKey'], W['startView']]} */
export function setupSelf(areaData, areaId, camera, ground, player, progression, reducedMotion, scene, settings, state, suitUp) {
  const active = activeCat(state);
  // Fight moves and scars: the key her cat's scars are filed under (null for
  // Hagrid, who never scars); she walks wearing them.
  const myScarKey = scarKey(state);
  // a place beyond a teleport gate draws every cat in the suit it calls for (src/teleport.js suitFor: null elsewhere, and
  // while the suit kit is not here); the Moon's own suit comes from the kit its life registers (suithook); what she owns and
  // wears is never touched, only what is drawn.
  const suitLook = tele.kit?.suitFor(areaId) ?? null;
  const worn = {
    collar: state.equipped.collar,
    head: state.equipped.head,
    face: state.equipped.face,
    neck: state.equipped.neck,
    body: state.equipped.body,
    back: state.equipped.back,
    feet: state.equipped.feet,
  };
  const hen = active.breed === 'hagrid';
  const cat = buildCat(active.breed, suitLook ? effectiveWear(worn, areaId, suitLook, { hen }) : (suitKit()?.dress(worn, areaId, hen) ?? worn), { look: active.look, scars: progression.catScars(myScarKey) });
  if (suitLook && suitUp) /** @type {NonNullable<typeof tele.kit>} */ (tele.kit).suitUp(cat, { calm: reducedMotion }); // the first arrival: the pieces pop on, one by one
  // her own custom cat wears its name on her own screen, like a co-walker
  attachOwnTag(cat, state);
  cat.position.set(areaData.spawn.x, ground.y(areaData.spawn.x, areaData.spawn.z), areaData.spawn.z);
  cat.rotation.y = areaData.spawnFace ?? 0; // rotation 0 faces -z, into the area (a place may turn its first view: areaData.spawnFace)
  scene.add(cat);
  // your pace IS the world's pace: breed speed sets how fast anything scrolls
  const pace = paceFor(active.breed, (cat.userData.stars = effectStars(state, walkedCatId(state), active.breed))); // Speed, Senses and Courage for this walk (catstats/effects.js)
  player.setAvatar(cat, placePace(pace, areaId));
  player.setViewYaw(cat.rotation.y); // (setAvatar resets the view to 0)
  player.setFloat(placeFloat(areaId)); // the Reef's float row (null everywhere else: nothing moves)
  player.setGround(ground);
  player.setCameraGround(/** @type {Parameters<typeof player.setCameraGround>[0]} */ (areaData.cameraGround)); // the house's floors without the furniture tops; elsewhere none
  // v18 CF-10b: without this, Long Zoomies did nothing in the running game —
  // player.js shipped the tuning and the state machine, but nothing ever
  // handed the player the save. Set AFTER setAvatar, which resets the charge
  // state (it deliberately leaves the tuning alone, since the ability is
  // permanent). Read once per walk rather than per frame because that is the
  // granularity player.js exposes; a Long Zoomies earned mid-walk therefore
  // takes effect on the next walk, which is the same "next walk" boundary
  // the ability's own feat (finishing the daily race) already sits behind.
  player.setZoomTuning(zoomTuning(progression.state));
  // v20 Sea Legs, wired the same way and for the same reason. 'sea-legs' is
  // not in the skills catalog yet — hasSkill returns false for an unknown
  // id, so every save today is a non-swimmer and water is simply solid — but
  // the call is live rather than a stubbed constant, so the wave that adds
  // the catalog entry activates swimming here with no edit. Read once per
  // walk, the same granularity (and the same "next walk" boundary) as the
  // zoom tuning above.
  player.setSwim(canSwim(progression.state));
  // Camera zoom: the step this device last chose (settings.cameraZoom),
  // capped in the den, applied instantly so a walk never opens with the
  // camera gliding out. reducedMotion is set first so later zoom presses
  // this walk are instant too.
  player.setReducedMotion(reducedMotion);
  const zoomStep = clampZoomStep(settings.get('cameraZoom'), maxZoomStep(areaId));
  player.setCameraZoom(zoomStep, { instant: true });
  const startView = zoomView(zoomStep);
  camera.position.copy(cat.position).add(cameraOffset(cat.rotation.y, 0.18, startView.dist, startView.height));
  camera.lookAt(cat.position.x, cat.position.y + CAT_LOOK_Y, cat.position.z);
  return [pace, suitLook, cat, active, myScarKey, startView];
}
