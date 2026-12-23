// Alpine Village, the lively stage: the lively plan (lively/plans/alpine.js) and the shared lively kit, in a stage chunk of their own so stage b stays under its ceiling
// (alpinestages.js). Fills ST.lively when it loads; alpine.js calls lively(scene, area) at the end of build().
import { ST } from './alpinestages.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/alpine.js';

ST.lively = Object.freeze({ lively: livelyStage(LIVELY) });
