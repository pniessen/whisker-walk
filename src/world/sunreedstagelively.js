// Sunreed, the lively stage: the lively plan (lively/plans/sunreed.js: the small things, finds, animals and perches) and the shared lively kit, in a stage chunk of its own
// so stage b stays under its ceiling (sunreedstages.js). Fills ST.lively when it loads; sunreed.js calls lively(scene, area) at the end of build().
import { ST } from './sunreedstages.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/sunreed.js';

ST.lively = Object.freeze({ lively: livelyStage(LIVELY) });
