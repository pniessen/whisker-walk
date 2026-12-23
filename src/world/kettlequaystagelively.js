// Kettle Quay, the lively stage: the lively plan (lively/plans/kettlequay.js) and the shared lively kit, in a stage chunk of their own so stage b stays under its ceiling (kettlequaystages.js).
// Fills ST.lively when it loads; kettlequay.js calls lively(scene, area) at the end of build().
import { ST } from './kettlequaystages.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/kettlequay.js';

ST.lively = Object.freeze({ lively: livelyStage(LIVELY) });
