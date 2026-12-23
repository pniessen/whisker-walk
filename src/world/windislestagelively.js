// Gull Crater Isle, the lively stage: the lively plan (lively/plans/windisle.js) and the shared lively kit, in a stage chunk of their own so stage b stays under its ceiling (windislestages.js).
// Fills ST.lively when it loads; windisle.js calls lively(scene, area) at the end of build().
import { ST } from './windislestages.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/windisle.js';

ST.lively = Object.freeze({ lively: livelyStage(LIVELY) });
