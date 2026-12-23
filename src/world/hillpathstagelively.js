// The Long Hill, the lively stage: the lively plan (lively/plans/hillpath.js) and the shared lively kit, in a stage chunk of their own so stage b stays under its ceiling
// (hillpathstages.js). Fills ST.lively when it loads; hillpath.js calls lively(scene, area) at the end of build().
import { ST } from './hillpathstages.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/hillpath.js';

ST.lively = Object.freeze({ lively: livelyStage(LIVELY) });
