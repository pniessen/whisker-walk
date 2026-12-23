// Harvest Hollow, the lively stage: the lively plan (lively/plans/hollow.js: the small things, finds, animals and playthings) and the shared lively kit, in a stage
// chunk of their own so stage b stays under its ceiling (hollowstages.js). Fills ST.lively when it loads; hollow.js calls lively(scene, area) at the end of build().
import { ST } from './hollowstages.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/hollow.js';

ST.lively = Object.freeze({ lively: livelyStage(LIVELY) });
