// Stage "story" of the Reef (see reefstages.js): Marlo and chapter one, the housewarming, the errand, the light, the critters, the sound and the written guide, all the walk's
// LIFE side (made once a walk), plus Marlo's coral ledge (drawn once in build()). They moved out of the landing chunk (reef.js) with no change of behaviour: reef.js calls
// them through ST.story, which is filled before build() or the life runs (the area loader awaits every stage with the base chunk).
import { ST } from './reefstages.js';
import { createReefStoryLife } from './reefstorylife.js';
import { drawLedge } from './reefmarlo.js';
import { createReefGuideLive } from './reefguidelive.js';
import { dressKelp } from './reefkelp.js';
import { drawArch } from './reefarch.js';
import { drawCorners, cornerColliders } from './reefcorners.js';

// The walk's life first dresses the Kelp Garden's plants (reefkelp.js: holdfast, stipes and blades in place of the crossed ribbons), then is the story's as before.
/** @param {Parameters<typeof createReefStoryLife>[0]} ctx */ const createStoryLife = (ctx) => { dressKelp(ctx); return createReefStoryLife(ctx); };
Object.assign(ST, { story: Object.freeze({ createStoryLife, drawLedge, createGuideLive: createReefGuideLive, drawArch, drawCorners, cornerColliders }) });
