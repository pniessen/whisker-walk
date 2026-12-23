// Clockbend, the lively stage: the lively plan (lively/plans/clockbend.js) and the shared lively kit, in a stage chunk of their own so stage b stays under its ceiling
// (clockbendstages.js). Fills ST.lively when it loads; clockbend.js calls lively(scene, area) at the end of build().
import { ST } from './clockbendstages.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/clockbend.js';

ST.lively = Object.freeze({ lively: livelyStage(LIVELY) });
