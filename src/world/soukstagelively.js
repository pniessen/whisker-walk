// Marrakech Souk, the lively stage: the lively plan (lively/plans/souk.js: the small things, finds, animals and strays) and the shared lively kit, in a stage
// chunk of their own so stage b stays under its ceiling (soukstages.js). Fills ST.lively when it loads; souk.js calls lively(scene, area) at the end of build().
import { ST } from './soukstages.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/souk.js';

ST.lively = Object.freeze({ lively: livelyStage(LIVELY) });
