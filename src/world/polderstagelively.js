// Tulip Polder, the lively stage: the lively plan (lively/plans/polder.js) and the shared lively kit, in a stage chunk of their own so stage b stays under its
// ceiling (polderstages.js). Fills ST.lively when it loads; polder.js calls lively(scene, area) at the end of build().
import { ST } from './polderstages.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/polder.js';

ST.lively = Object.freeze({ lively: livelyStage(LIVELY) });
