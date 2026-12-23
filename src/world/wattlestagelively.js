// Wattle Creek, the lively stage: the lively plan (lively/plans/wattle.js) and the shared lively kit, in a stage chunk of their own so stage b stays under its ceiling (wattlestages.js).
// Fills ST.lively when it loads; wattle.js calls lively(scene, area) at the end of build().
import { ST } from './wattlestages.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/wattle.js';

ST.lively = Object.freeze({ lively: livelyStage(LIVELY) });
