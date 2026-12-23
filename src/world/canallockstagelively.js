// Canal Lock, the lively stage: the lively plan (lively/plans/canallock.js) and the shared lively kit, in a stage chunk of their own so stage b stays under its
// ceiling (canallockstages.js). Fills ST.lively when it loads; canallock.js calls lively(scene, area) at the end of build().
import { ST } from './canallockstages.js';
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/canallock.js';

ST.lively = Object.freeze({ lively: livelyStage(LIVELY) });
