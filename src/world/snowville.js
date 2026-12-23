// =============================================================================
// SNOWVILLE (milestone V1: the snow world). A small, cosy mountain village in the snow, 80 x 72 m: the spawn court with its return arch, lantern post and brazier, the
// lane up to the village square (cottages with warm windows, the village fir, a cocoa stall, the postcard board, a snowman, lamp posts), drifts, rocks and a fir wood,
// soft snow haze, falling flakes, glints, footprints that stay a while (src/render/pawprints.js) and cheeks that go pink in the cold. The pond, the sled hill, Lantern Night
// and the sled run are the lazy stages (snowvillestages.js), filled by later milestones. Behind ?snowville=1 and the gates switch only. Always snowy, always daytime-bright:
// no weather, no strays. Draws no random number and reads no clock; builds in withLocalUuids. docs/superpowers/plans/2026-11-27-new-areas-snowville-treehouse-jungle.md.
// HARD RULES (the Crystal's and Moon's, adapted): open sky, so NO real `ceil`; not in INDOOR_AREAS; at most ONE PointLight in the whole place (the brazier's), made at build
// with a steady intensity; reduced motion stands the flakes and the glints still; the low rungs draw half.
// =============================================================================

import { createSnowvilleFade } from './snowvillefade.js';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import * as P from './snowvilleplan.js';
import * as K from './snowvilleparts.js';
import { drawBeauty } from './snowvillebeauty.js';
import { createSnowvilleLight, isLowTier, gustAt } from './snowvillelight.js';
import { createTilly, createSnowvillePrompts } from './snowvillelife.js';
import './snowvillewords.js';
import { ST } from './snowvillestages.js'; // the two stages' slots (filled by their chunks, loaded with this one: areas.js)
import { createDoorLight, archDoor } from './doorlight.js';
import { cuesOn } from '../cues.js';
import { note as record } from '../diagnostics.js';
import { coop } from '../coopseam.js';
import { skihillOn } from '../skihillflag.js';

export { SNOWVILLE_NAME, SNOWVILLE_BOUNDS, SNOWVILLE_SPAWN } from './snowvilleplan.js';

const SKY = Object.freeze({ top: P.SNOW_LOOK.top, horizon: P.SNOW_LOOK.horizon, warm: P.SNOW_LOOK.warm });
// Always bright, always snowy: the place's look is the walk's "evening" switch with daylight numbers (no weather rolls, one calm light).
const SNOW_LIGHT = Object.freeze({
  sunColor: P.SNOW_LOOK.sunColor, sunIntensity: P.SNOW_LOOK.sunIntensity, hemiSky: P.SNOW_LOOK.hemiSky, hemiIntensity: P.SNOW_LOOK.hemiIntensity, groundDim: 0.9,
  envScale: P.SNOW_LOOK.envScale, fogNear: P.SNOW_LOOK.fogNear, fogFar: P.SNOW_LOOK.fogFar,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});

export function build(scene, opts = {}) {
  const tier = opts?.water?.quality ?? null; const low = isLowTier(tier); // (tier: the rock-and-bark pass reads it)
  const hill = skihillOn() ? ST.hill ?? null : null; // the ski hill (?skihill=1, stage snowvillehill): the village grows north; with the switch off nothing below differs from before
  // PLACE JOBS (src/jobs/places/snowville.js): on a job walk Tilly's errand and the strays' first-meeting lines sit out; the job draws the world's robin and fox where it says (jobFlags.robin: on, x, y, z, yaw, flying, scale; jobFlags.fox: on, look, yaw).
  const jobFlags = { robin: { on: false, x: 0, y: 0, z: 0, yaw: 0, flying: false, scale: 1 }, fox: { on: false, look: 0, yaw: 0 }, glow: 0 }; // glow 0..1: the job brightens the brazier (the follow's end)
  return withLocalUuids('snowville-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    scene.add(hill ? hill.drawGround() : K.drawGround()); ST.story?.ground?.paint(scene); // (the painted snow, snowvilleground.js)
    const M = K.snowvilleMaterials();
    const kit = K.createKit('snowville');
    K.drawSpawn(kit, M);
    K.drawBrazier(kit, M);
    K.drawCottages(kit, M);
    K.drawSquare(kit, M);
    K.drawFirs(kit, M);
    K.drawDrifts(kit, M);
    K.drawRocks(kit, M, ST.c?.rockSkip?.(tier));
    drawBeauty(kit, M, { low }); // V8: shrubs, woodpiles, crates, icicles, wreaths, pennants and the far ridge
    ST.b?.draw?.(kit, M, { low }); // the pond and its ice, the sled hill, the hearth, the Great Fir and the burrow (milestone V5, in the merged buckets)
    ST.c?.draw?.(kit, M, { low, tier }); // the snowmobile's ring, marks, garage and bench (round four, stage c, in the merged buckets)
    hill?.draw(kit, M, { low }); // the ski hill: lodge, trail board, summit hut, firs and the ridge behind (the same merged buckets)
    const fade = createSnowvilleFade(); // a cottage between the camera and the cat steps out of the way (viewfade.js)
    for (const m of kit.meshes(fade.mark)) scene.add(m);
    fade.attach();
    const door = createDoorLight(M.glow, archDoor(P.ARCH)); // the way home's sheet of light steps aside for her (doorlight.js)
    scene.add(K.drawLight()); // the place's one real light (the brazier's)
    const area = {
      name: P.SNOWVILLE_NAME,
      bounds: hill ? hill.bounds : P.SNOWVILLE_BOUNDS,
      spawn: P.SNOWVILLE_SPAWN,
      colliders: [...P.snowvilleColliders(), ...(ST.b?.colliders?.() ?? []), ...(ST.c?.colliders?.() ?? []), ...(hill?.colliders() ?? [])].map((c) => ({ ...c })),
      waters: [],
      waterFx: [],
      perches: [...(ST.b?.perches?.() ?? [])],
      pois: [...P.SNOWVILLE_POIS, ...(hill?.pois() ?? [])].map((p) => ({ ...p })),
      collectibles: ST.b?.finds?.collectibles() ?? [], // six (milestone V3, the finds in stage b)
      scenics: ST.b?.finds?.scenics() ?? [],
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.SNOW_LOOK.bounce,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...SNOW_LIGHT, ...(hill ? { fogFar: hill.fogFar } : null) }, // (the hill's haze reaches 170 m so the summit reads from the square)
      // evening: true is the walk's one switch for "no weather"
      evening: true,
      // a few friendly cats at their own homes (round two): strayCap caps the walk's stray count, strayHomes puts each at its place with its name and coat (stage b). No ghosts, no wanderer, no rival, no clan cats.
      strayCap: 4,
      strayHomes: ST.b?.strayHomes?.() ?? [],
      goalTypes: Object.freeze(['collectible', 'photo', 'scenic', 'play', 'treasure', 'friend']),
      ground: hill ? hill.ground() : P.createSnowvilleGround(),
      jobFlags,
      // the flakes, the glints, the brazier's glow and her cheeks, with Tilly and chapter one (milestone V2) on top
      life: (ctx) => {
        const light = createSnowvilleLight({ ...ctx, jobFlags }); const groundDone = ST.story.ground.attach({ ...ctx, ground: area.ground }); const undergrowthDone = ST.story.undergrowth.attach({ ...ctx, ground: area.ground }); // (ctx.season: a picture page or a test may pin the season; the game reads the date)
        let marksLost = false; // the chunk with the marks did not come
        const lost = () => marksLost;
        const tilly = createTilly({ marksLost: lost, scene: ctx.scene, progression: ctx.progression, audio: ctx.audio, reducedMotion: ctx.reducedMotion, send: ctx.sendEvent });
        const wing = ST.b?.wing?.({ marksLost: lost, scene: ctx.scene, tilly, progression: ctx.progression, log: ctx.log, audio: ctx.audio, tier: ctx.tier, reducedMotion: ctx.reducedMotion, send: ctx.sendEvent }); // the hearth, the strings of lights and Lantern Night (milestone V5)
        const makeErrand = () => ST.b?.errand?.({ scene: ctx.scene, reducedMotion: ctx.reducedMotion, progression: ctx.progression, log: ctx.log, audio: ctx.audio, roomSeed: ctx.roomSeed, visits: ctx.visits, tilly, send: ctx.sendEvent, jobSet: ctx.jobSet }); // Tilly's errand of the day (milestone V7, in stage b)
        let errand = ctx.jobActive && !ctx.jobSet ? null : makeErrand(); // (a dealt job's walk has no errand of the day; on a job set walk it waits its turn, jobgate.js)
        const sled = ST.b?.sled?.({ scene: ctx.scene, reducedMotion: ctx.reducedMotion, tier: ctx.tier }); // the sled run down the hill (round two, stage b)
        const skis = ST.b?.skis?.({ scene: ctx.scene, reducedMotion: ctx.reducedMotion, tier: ctx.tier, audio: ctx.audio, progression: ctx.progression }); // the ski slope on the hill's west flank (round three, stage b)
        const mobile = ST.c?.mobile?.({ scene: ctx.scene, reducedMotion: ctx.reducedMotion, tier: ctx.tier, audio: ctx.audio, progression: ctx.progression }); const wild = ST.c?.wild?.({ scene: ctx.scene, reducedMotion: ctx.reducedMotion, tier: ctx.tier }); // the snowmobile by the garage (round four, stage c)
        const hillLive = hill?.live({ scene: ctx.scene, reducedMotion: ctx.reducedMotion }); const liftLive = hill?.lift?.({ scene: ctx.scene, reducedMotion: ctx.reducedMotion }); const trailsLive = hill?.trails?.({ scene: ctx.scene, reducedMotion: ctx.reducedMotion, audio: ctx.audio, progression: ctx.progression }); // (and the three ski trails, slices 3 and 4) // the trail board, the lodge door and the summit hut answer a press; the chairlift (slice 2)
        const prompts = createSnowvillePrompts(tilly, wing, { promptAt: (p) => errand?.promptAt(p) ?? null, interact: () => errand?.interact() ?? null }, sled, skis, mobile, hillLive, liftLive, trailsLive);
        const finds = ST.b?.finds?.life({ ...ctx, marksLost: lost }); // the six discoveries (milestone V3)
        const strayNotes = ST.b?.strayNotes?.(); // a line the first time she meets each of the four friendly strays (round two); not said while a place job runs
        let hush = false;
        let cues = /** @type {import('../placestory/areacues.js').AreaCues | null} */ (null), gone = false; // Lantern Night's cue marks (snowvillecue.js), not fetched with ?cues=0
        if (cuesOn()) import('./snowvillecue.js').then((m) => { if (!gone) cues = m.createSnowvilleCues(ctx, tilly, wing); }).catch((err) => { marksLost = true; record('area', err); }); // (the old glint and ring come back)
        const critters = ST.story?.critters?.({ ...ctx, jobFlags }); // the otters, hare, robin, fox kit, smoke, bells and crunch (milestone V4, in the story stage)
        const calm = ctx.reducedMotion ? () => 0 : (t) => gustAt(t) * (1 - 0.8 * ST.story.SHARED.fest) * (1 - 0.45 * (ST.story.SHARED.night ?? 0)); // (the festival ducks the wind; a night makes it quieter)
        const bed = ST.story.createSoundBed(ctx.audio, calm); // beauty pass 2: wind with the gusts, sleigh bells, a distant carol chime (silent when muted)
        const zones = ST.story.createZoneBed(ctx.audio, calm); // beauty pass 5: the pond's ice, the bakery's oven, the fir wood's wind and the village bell, cross-faded by where she stands
        return {
          light,
          spottable: critters?.spottable ?? [],
          tilly,
          jobOffers: () => (errand?.state?.eligible && !errand.state.done ? [errand.state.kind] : []), // today's errand while it can still be done (the welcome card, game/walkjobs.js)
          promptAt: (catPos) => prompts.promptAt(catPos),
          interact: () => prompts.interact(),
          wing, lift: liftLive, trails: trailsLive, // (the chairlift and the ski trails: only with ?skihill=1)
          // a step done by anyone in the room (an `sv-` event): an errand done by a partner is credited to ours, a show begun by a partner starts ours, any other step is Tilly's
          credit: (ev) => errand?.credit(ev) ?? wing?.credit(ev) ?? tilly.credit(ev),
          update(dt, t, catPos, camera, session) { door.update(catPos, camera); light.update(dt, t, catPos, camera, session); bed.update(t); if (!ctx.reducedMotion) zones.update(t, catPos?.x ?? 0, catPos?.z ?? 30); tilly.update(dt, t, catPos, camera, session); wing?.update(dt, t, catPos); errand?.update(dt, t, catPos, camera, session); finds?.update(dt, t, catPos); critters?.update(dt, t, catPos); if (!hush) strayNotes?.update(catPos, session); sled?.frame(dt, t, catPos, camera, session); skis?.frame(dt, t, catPos, camera, session); mobile?.frame(dt, t, catPos, camera, session); wild?.update(dt, catPos); hillLive?.update(dt); liftLive?.frame(dt, t, catPos, camera, session); trailsLive?.frame(dt, t, catPos, camera, session); cues?.update(dt, catPos, camera, session, hush || coop.two); }, // (the cues last: their camera beat writes the camera)
          // while a place job runs the strays' lines are not said; when it is gone the robin and the fox are the world's again
          jobQuiet(/** @type {boolean} */ on) { hush = !!on; if (!on) { jobFlags.robin.on = false; jobFlags.fox.on = false; jobFlags.glow = 0; } },
          ...(ctx.jobActive ? { restoreErrand(/** @type {{ midWalk?: boolean }} */ opt) { if (!opt?.midWalk) errand ??= makeErrand() ?? null; } } : {}), // only on a job walk: Tilly's errand is back
          dispose() { groundDone(); undergrowthDone(); gone = true; trailsLive?.dispose(); liftLive?.dispose(); hillLive?.dispose(); cues?.dispose(); door.dispose();jobFlags.robin.on = false; jobFlags.fox.on = false; jobFlags.glow = 0; zones.dispose(); wild?.dispose(); mobile?.dispose(); skis?.dispose(); sled?.dispose(); errand?.dispose(); critters?.dispose(); finds?.dispose(); wing?.dispose(); tilly.dispose(); light.dispose(); },
        };
      },
    };
    return area;
  });
}
