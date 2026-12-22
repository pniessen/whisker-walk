// Aurora Ice Bay, stage d: the colony, Fizz, the seal pup and the lookout's northern-lights show (slice 3). Fills ST.d when it loads (aurorastages.js); aurora.js's life reads it with `?.`.
import { ST } from './aurorastages.js';
import { createColony } from './auroracolony.js';
import { createRockBark } from './aurorarockbark.js'; import { createWalls } from './aurorawalls.js'; // the beauty passes: rock and bark, landmark and walls
import { createShade } from './aurorashade.js'; // the light and colour beauty pass
import { createWind } from './aurorawind.js'; // the wind and motion beauty pass (cloth and blowing snow)
import { createBigPlants } from './aurorabigplants.js'; // the big plants beauty pass (kit spruce and scrub)
import { createFirstView } from './aurorafirstview.js'; // the first view beauty pass (trail poles, wind drifts, lamp caps)
import { createWaterWeather } from './aurorawater.js'; // the water and weather beauty pass (pancake ice, the ice edge)
import { createAuroraWild } from './aurorawild.js'; // the wild animals beauty pass (kit fox and hare)

/** @typedef {ReturnType<typeof import('./auroraslidelive.js').createSlideLive>} SlideLive */
/** The life of the place: the slide's own life (stage c) and the colony's, answering the one button between them (the slide first: "Hop off" is always the offer while she slides). */
function life(/** @type {{ scene: import('three').Scene, slide?: SlideLive | null, reducedMotion?: boolean, audio?: { chime?: () => void, fanfare?: () => void } | null, tier?: { bare?: boolean, rung?: number, name?: string } | null }} */ ctx) {
  const { slide = null } = ctx;
  const colony = createColony({ ...ctx, slide });
  const rocks = createRockBark({ scene: ctx.scene, tier: ctx.tier }), walls = createWalls({ scene: ctx.scene, tier: ctx.tier, reducedMotion: ctx.reducedMotion });
  const shade = createShade({ scene: ctx.scene, tier: ctx.tier }); // the light and colour beauty pass
  const plants = createBigPlants({ scene: ctx.scene, tier: ctx.tier, reducedMotion: ctx.reducedMotion }); // the big plants beauty pass
  const sea = createWaterWeather({ scene: ctx.scene, tier: ctx.tier, reducedMotion: ctx.reducedMotion }); // the water and weather beauty pass
  const first = createFirstView({ scene: ctx.scene, tier: ctx.tier }); // the first view beauty pass
  const wind = createWind({ scene: ctx.scene, tier: ctx.tier, reducedMotion: ctx.reducedMotion }); // the wind and motion beauty pass
  const wild = createAuroraWild({ scene: ctx.scene, tier: ctx.tier, reducedMotion: ctx.reducedMotion }); // the wild animals beauty pass
  /** @type {{ interact: () => string | null }} */ let asked = colony;
  return {
    colony,
    update(/** @type {number} */ dt = 0, /** @type {number} */ t = 0, /** @type {import('./auroraslidelive.js').CatPos | null} */ catPos = null, /** @type {import('three').Camera | null} */ camera = null, /** @type {import('./auroraslidelive.js').SSession | null} */ session = null) {
      slide?.frame(dt, t, catPos, camera, session);
      colony.frame(dt, t, catPos, camera, session);
      plants.update(t, catPos); sea.update(t, catPos);
      wind.update(t);
      wild?.update(t, catPos);
    },
    promptAt(/** @type {import('./auroraslidelive.js').CatPos | null} */ catPos) {
      const line = slide?.promptAt(catPos);
      if (line && slide) { asked = slide; return line; }
      asked = colony;
      return colony.promptAt(catPos);
    },
    interact: () => asked.interact(),
    dispose() { slide?.dispose(); colony.dispose(); rocks.dispose(); shade.dispose(); walls.dispose(); plants.dispose(); sea.dispose(); first.dispose(); wind.dispose(); wild?.dispose(); },
  };
}

ST.d = Object.freeze({ life });
