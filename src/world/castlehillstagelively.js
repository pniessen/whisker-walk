// Castle Hill, the lively stage: the lively plan (lively/plans/castlehill.js) and the shared lively kit, in a stage chunk of their own so stage b stays under its ceiling
// (castlehillstages.js). Fills ST.lively when it loads; castlehill.js calls lively(scene, area) at the end of build().
import { ST } from './castlehillstages.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/castlehill.js';

ST.lively = Object.freeze({ lively: livelyStage(LIVELY) });
