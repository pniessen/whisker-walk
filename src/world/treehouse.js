// =============================================================================
// THE TREEHOUSE VILLAGE (milestone T1: the tree world). A little town in a giant, friendly oak: the leafy roots where a walk begins, the great trunk, the Bakery deck, the
// branch walk (a rope bridge) to the Bookshop deck, the far platform, the rope bridge on to the Crown deck with its Bell Tower, a forest rim and leaves overhead. The levels
// are PERCHES (the engine has no multi-storey ground): every hop gains at most 1.4 m and reaches at most 2.4 m across, so an ordinary cat reaches every deck with no skill,
// and there is always a railing. An ordinary map place of the Suburban and rural region, entered by the Farm's north signpost (no gate, no teleport pair). Milestone T2 adds Nutmeg and chapter one (world/treehousemission.js). T3 adds the six discoveries, their collectibles and the three golden mice (world/treehousefinds.js, in the branches stage). T4 adds the friendly life and the sound (world/treehousecritters.js, in the branches stage) and the music theme. Draws no random number and reads no clock; builds in withLocalUuids.
// HARD RULES (plan 2.6): camera zoom stops at step 2 here (src/camzoom.js ZOOM_CAPPED_AREAS); NO real `ground.ceil` (the ground has strips only, and the camera's ground is FLAT_GROUND); the leaves
// stand above CANOPY_MIN_Y (11 m) so step 2 never clips them; at most ONE PointLight in the whole place, made at build with intensity 0.
// =============================================================================

import * as b from './builder.js';
import { FLAT_GROUND } from '../ground.js';
import { withLocalUuids } from './localuuids.js';
import * as P from './treehouseplan.js';
import * as K from './treehouseparts.js';
import { createTreehouseLight } from './treehouselight.js';
import { createNutmeg, createTreehousePrompts } from './treehouselife.js';
import './treehousewords.js';
import './treehousecatbody.js'; // the rounded cat's shapes come with the landing, which has room: the story stage (its tree cats and villagers) was at its size ceiling
import { createTreehouseFade } from './treehousefade.js';
import { ST } from './treehousestages.js'; // the two later stages' slots (filled by their chunks, loaded with this one: areas.js)

export { TREEHOUSE_NAME, TREEHOUSE_BOUNDS, TREEHOUSE_SPAWN } from './treehouseplan.js';

export function build(scene) {
  // PLACE JOBS (src/jobs/places/treehouse.js): WHILE a job runs the two painted kids on the swings sit out (the job's own kid stands in), the rare surprise stays away (jobFlags.quiet) and the sleepy owl is
  // driven by the job (jobFlags.owl: yaw it faces, up 0..1 how alert it looks). The life's jobQuiet(true / false) says when; the job's ending lets the kids back.
  const jobFlags = { quiet: false, kids: false, owl: { on: false, yaw: 0, up: 0 } };
  return withLocalUuids('treehouse-build', () => {
    b.applySky(scene, P.TREE_LOOK.top, P.TREE_LOOK.horizon);
    scene.add(K.drawGround());
    const M = K.treehouseMaterials();
    const kit = K.createKit('treehouse');
    K.drawLitter(kit, M);
    K.drawOak(kit, M);
    K.drawDecks(kit, M);
    K.drawWalks(kit, M);
    K.drawPostBox(kit, M);
    if (!ST.lift?.draw) { K.drawFerns(kit, M); K.drawRim(kit, M); K.drawCanopy(kit, M); } // (the lift stage draws the realistic trees, shrubs and canopy in their place)
    ST.branches?.draw?.(kit, M); // the baskets, the Bookshop's sign, the bell rope and the supper table (milestone T5, in the merged buckets)
    ST.lift?.draw?.(kit, M); // the beauty round: ground tones, clutter, pennants, vines, autumn leaves and the shafts of light (milestone T8, in the lift stage)
    const fade = createTreehouseFade(); // the leaf clumps, huts and oak step out of the camera's way (viewfade.js)
    for (const m of kit.meshes(fade.mark)) scene.add(m);
    fade.attach();
    scene.add(K.drawLight()); // the village's one real light, at intensity 0
    return {
      name: P.TREEHOUSE_NAME,
      bounds: { ...P.TREEHOUSE_BOUNDS },
      spawn: { ...P.TREEHOUSE_SPAWN },
      colliders: [...P.treehouseColliders(), ...(ST.branches?.colliders?.() ?? [])].map((c) => ({ ...c })),
      waters: [],
      waterFx: [],
      // the plan's perches are the hop proof (treehouseplan.js reachReport); in the walk every deck, bridge and landing is real ground, so a perch there stands at 0 over it and is not offered
      // (a hop is metres over the ground under the perch, ground.js). A perch that stands above its own ground is still one.
      perches: [...P.TREEHOUSE_PERCHES, ...(ST.branches?.perches?.() ?? [])].map((p) => ({ x: p.x, z: p.z, y: p.y - P.TREEHOUSE_GROUND.y(p.x, p.z), kind: p.kind })).filter((p) => p.y > 0.05),
      ground: P.TREEHOUSE_GROUND, // the decks, the landing, the bridges and the four flights of stairs, raised and walkable (no ceiling)
      cameraGround: FLAT_GROUND, // the camera keeps the flat ground it always had: nothing pulls it in on a stair or a deck
      pois: P.TREEHOUSE_POIS.map((p) => ({ ...p })),
      collectibles: ST.branches?.finds?.collectibles() ?? [], // six (milestone T3, the finds in the branches stage)
      scenics: P.TREEHOUSE_SCENICS.map((k) => ({ ...k })),
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.TREE_LOOK.floor,
      skyDusk: { top: 0x2b3a5c, horizon: 0x8a6a70 },
      // no strays, and with them no ghosts, no wanderer, no rival, no clan cats; the goals that fit a place with no animals yet
      strays: false,
      goalTypes: Object.freeze(['photo', 'scenic', 'play', 'treasure']),
      // `ground` has no ceilings, and the camera keeps FLAT_GROUND (cameraGround above), so no ceiling ever pulls the camera in
      jobFlags,
      life: (ctx) => {
        const light = createTreehouseLight(ctx);
        const nutmeg = createNutmeg({ scene: ctx.scene, progression: ctx.progression, audio: ctx.audio, reducedMotion: ctx.reducedMotion, send: ctx.sendEvent, light, tier: ctx.tier });
        const wing = ST.branches?.wing?.({ scene: ctx.scene, nutmeg, light, progression: ctx.progression, log: ctx.log, audio: ctx.audio, tier: ctx.tier, reducedMotion: ctx.reducedMotion, send: ctx.sendEvent }); // the bell, the strings of lights and the firefly supper (milestone T5)
        const makeErrand = () => ST.branches?.errand?.({ scene: ctx.scene, reducedMotion: ctx.reducedMotion, progression: ctx.progression, log: ctx.log, audio: ctx.audio, roomSeed: ctx.roomSeed, visits: ctx.visits, send: ctx.sendEvent, jobSet: ctx.jobSet }); // Nutmeg's post round of the day (milestone T7, in the branches stage)
        let errand = ctx.jobActive && !ctx.jobSet ? null : makeErrand(); // (a dealt job's walk has no post round; on a job set walk it waits its turn, jobgate.js)
        jobFlags.quiet = jobFlags.kids = false;
        let jobHeld = false;
        const prompts = createTreehousePrompts(nutmeg, wing, { promptAt: (p) => errand?.promptAt(p) ?? null, interact: () => errand?.interact() ?? null });
        const finds = ST.branches?.finds?.life(ctx); // the six discoveries (milestone T3)
        const critters = ST.story?.critters?.({ ...ctx, jobFlags }); // the songbirds, owl, fireflies, leaves, creak and chime (milestone T4)
        const treeCats = ST.story?.cats?.(ctx); const damp = ST.story?.damp?.(ctx); // the tree's own cats: a cushion, a rail, a limb and a hollow; the puddles and oak leaves after rain (treehousedamp.js)
        return {
          light,
          treeCats,
          spottable: critters?.spottable ?? [],
          nutmeg,
          jobOffers: () => (errand?.state?.eligible && !errand.state.done ? [errand.state.kind] : []), // today's errand while it can still be done (the welcome card, game/walkjobs.js)
          wing,
          promptAt: (catPos) => (jobHeld ? null : prompts.promptAt(catPos)), // (the cat carries the job's kite: the bell beside her offers nothing, she follows the girl)
          interact: () => prompts.interact(),
          // a step done by anyone in the room (a `th-` event): a round done by a partner is credited to ours, a supper begun by a partner starts ours, any other step is Nutmeg's
          credit: (ev) => errand?.credit(ev) ?? wing?.credit(ev) ?? nutmeg.credit(ev),
          update(dt, t, catPos, camera, session) { jobHeld = jobFlags.quiet && !!session?.carry?.mouth?.held?.job; light.update(dt, t, catPos); nutmeg.update(dt, t, catPos, camera, session); wing?.update(dt, t); errand?.update(dt, t, catPos, camera, session); finds?.update(dt, t, catPos); critters?.update(dt, t, catPos, camera, session); treeCats?.update(dt, t, catPos); damp?.update(t, catPos); },
          // while a place job runs the painted kids and the rare surprise sit out (the job has its own kid and drives the owl); when it is gone the village is as before
          jobQuiet(/** @type {boolean} */ on) { jobFlags.quiet = jobFlags.kids = !!on; if (!on) jobFlags.owl.on = false; },
          ...(ctx.jobActive ? { restoreErrand(/** @type {{ midWalk?: boolean }} */ opt) { if (!opt?.midWalk) errand ??= makeErrand() ?? null; } } : {}), // only on a job walk: the post round is back
          dispose() { damp?.dispose(); treeCats?.dispose(); errand?.dispose(); critters?.dispose(); finds?.dispose(); wing?.dispose(); nutmeg.dispose(); light.dispose(); jobFlags.quiet = jobFlags.kids = false; jobFlags.owl.on = false; },
        };
      },
    };
  });
}
