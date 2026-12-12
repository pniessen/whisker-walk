// startWalk's dusk and weather block, lifted out of walk.js's startWalk unchanged (engineering review F).

import { walkDusk } from './session.js';
import { applyDusk, duskEnv, addCollarGlow } from '../render/dusk.js';
import { setCatRimLight } from '../cat/rimlight.js';
import { hasSkill } from '../skills.js';
import { puddle as puddleProp } from '../world/builderlate.js';

// The walk's light and weather: dusk (or day), the exposure, the dusk lawn's ground list and this walk's weather with its rain puddles.
/** @typedef {import('../types/gamewalkparts.js').WalkArgs} W */
/** @param {W['areaData']} areaData @param {W['areaId']} areaId @param {W['cat']} cat @param {W['composerRig']} composerRig @param {W['createWeather']} createWeather @param {W['duskMode']} duskMode @param {W['equipped']} equipped @param {W['fill']} fill @param {W['ground']} ground @param {W['indoor']} indoor @param {W['pack']} pack @param {W['progression']} progression @param {W['rainPuddleSpots']} rainPuddleSpots @param {W['reducedMotion']} reducedMotion @param {W['rollWeather']} rollWeather @param {W['roomSeed']} roomSeed @param {W['scene']} scene @param {W['state']} state @param {W['sun']} sun @param {W['tier']} tier @param {W['walkRng']} walkRng @returns {[W['duskActive'], W['weather'], W['duskGround'], W['duskLookNow'], W['eveningLook'], W['countsDusk']]} */
export function setupLook(areaData, areaId, cat, composerRig, createWeather, duskMode, equipped, fill, ground, indoor, pack, progression, rainPuddleSpots, reducedMotion, rollWeather, roomSeed, scene, state, sun, tier, walkRng) {
  // In a room walk (roomSeed set), duskMode was already gated on the
  // HOST's own glow-collar equip check before being broadcast as
  // walk-config — re-gating it here on the LOCAL (joiner's) collar would
  // make joiners without a glow collar branch differently than the host
  // on the weather/secrets rolls just below, desyncing the shared walkRng
  // stream for the rest of the walk. Solo walks have no host to trust, so
  // they keep the local collar check.
  // Rooftops step 2: an area that is always evening (areaData.evening) has
  // the dusk look on every walk (eveningLook), and counts as a dusk walk
  // only with the Glow Collar on (countsDusk). duskActive keeps the rest:
  // the secrets' roll, the fireflies, room configs, session.duskActive.
  // session.js's walkDusk holds all three rules.
  const { duskActive, eveningLook, countsDusk } = walkDusk({ duskMode, room: roomSeed !== undefined, collar: equipped.collar, evening: areaData.evening });

  // Warm low sun, cool sky fill, window glow: render/dusk.js.
  const duskLookNow = eveningLook ? applyDusk({ scene, sun, fill, areaData }) : null;
  setCatRimLight({ dusk: !!duskLookNow }); // polish-catlight: dusk rim weaker, cooler
  // The Fairground's bulbs (world/fair.js): every one shares one material,
  // lit in a dusk walk and plain coloured glass by day. No real lights.
  if (areaId === 'fair') pack.world.setFairGlow(areaData, duskLookNow ? 1 : 0);

  // v18 Night Eyes ('night-eyes', Task 2.3): dusk walks brighten. This has
  // to run AFTER walkDusk above (a solo dusk walk only counts as dusk with
  // the glow collar on; its eveningLook is what lights it) and after the
  // dusk block has finished recolouring the sky, because it is the frame's
  // EXPOSURE that changes, not the scene.
  //
  // Called unconditionally on every walk, skill or no skill:
  // renderer.toneMappingExposure is global renderer state, so a walk that
  // does not want a boost must actively be handed the base value back —
  // otherwise a Night Eyes dusk walk would leave the next daytime walk
  // over-exposed. composerRig.applyLighting therefore also subsumes the
  // `scene.environmentIntensity = tier.envIntensity` assignment that used
  // to sit up beside scene.environment.
  composerRig.applyLighting(scene, {
    dusk: eveningLook,
    nightEyes: hasSkill(progression.state, 'night-eyes'),
    envIntensity: tier.envIntensity,
  });
  if (duskLookNow) {
    // Image light dimmed for dusk; Night Eyes' boost stays multiplied in.
    scene.environmentIntensity = duskEnv(scene.environmentIntensity, duskLookNow);
    // Only the LOCAL glow collar lights the cat (a joiner without it gets none).
    if (equipped.collar === 'glow') addCollarGlow(cat, duskLookNow);
  }

  // Dusk lawns: the same ground list rain darkens, taken before anything else is added.
  // The far band (lawn, hills, skylines; builder.js horizonBand) joins the ground here, or
  // the tinted near lawn ends in a bright neon strip at the fog line. A top-level mesh tagged
  // userData.duskTint (the camps' soft clearing floor) and the ford's stepping stones join it too,
  // or they glow pale in a dark scene.
  const duskGround = duskLookNow ? scene.children.filter((c) => c.isMesh && (c.userData.ground || c.userData.duskTint || c.name === 'path' || c.name === 'horizonBand' || c.name === 'steppingStones')) : [];
  let weather = /** @type {any} */ ({ condition: 'clear', rainbowVisible: false, rainbowPos: null, update() {}, setSheltered() {}, tintWet() {}, dispose() {} });
  // No weather in an area that is always evening (no rain on the roofs).
  if (!duskActive && !indoor && areaData.evening !== true) {
    // The ground and paths in the scene right now (the area's own, before
    // anything else is added) are what the rain darkens; the fill is dimmed.
    const wet = scene.children.filter((c) => c.isMesh && (c.userData.ground || c.name === 'path'));
    weather = createWeather(scene, sun, rollWeather(walkRng), walkRng, reducedMotion, ground, { tier, fill, wet, areaId, state, roomSeed });
    // polish-daylight: a graded clear day also takes a touch less exposure.
    if (weather.exposureScale) composerRig.applyDayGrade(weather.exposureScale);
    // golden hour at the Fairground: the bulbs half lit (world/fair.js SUNSET_GLOW)
    if (areaId === 'fair' && weather.condition === 'sunset') pack.world.setFairGlow(areaData, pack.world.SUNSET_GLOW);
    if (weather.condition === 'rain') {
      // Extra puddles. These are the only props in the game that EVERY area
      // gets whether it authored them or not, which is why their surface is
      // not decided here: world/builder.js's puddle() now carries the
      // 'water' preset itself (roughness 0.12, no map — materials.js's table
      // names puddles in that preset's own docstring), so an area's authored
      // puddles and these rain ones cannot end up looking like two different
      // materials. Deliberately NOT render/water.js's createWater: that rig
      // is an animated normal map, a depth ramp and a foam band, all of them
      // for a body of water with a shoreline. A 0.8m disc has no shoreline,
      // and three of them per rainy walk would be three more animated
      // materials on the per-frame update list for no visible gain.
      // Their spots: weather.js's rainPuddleSpots, on ground a cat can
      // stand on (G7), each drawn on the ground under it (p.y).
      const extra = rainPuddleSpots(areaData, walkRng);
      for (const p of extra) scene.add(puddleProp(p.x, p.z, p.r, p.y));
      areaData.puddles = [...areaData.puddles, ...extra];
      weather.addPuddles(areaData.puddles);
      // birds shelter from rain: halve bird-type spawns
      let keep = false;
      areaData.critterSpawns = areaData.critterSpawns.filter((c) => {
        if (c.type !== 'bird' && c.type !== 'seagull') return true;
        keep = !keep;
        return keep;
      });
    }
  }
  return [duskActive, weather, duskGround, duskLookNow, eveningLook, countsDusk];
}
