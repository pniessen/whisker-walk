// Where the Scottish Highlands' two jobs happen (numbers only, no THREE). The ends of each come from the life slice's plan.
import { JOB_PEAT_START, JOB_PEAT_END, JOB_HERON_START, JOB_HERON_END } from '../../world/scottishhighlandslifeplan.js';

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

// ---- Stack the peat: two blocks from the heap to the stack beside the bothy ----
export const PEAT_LISTEN = pt(28, -10.4), PEAT_LISTEN_R = 2.2;
export const PEAT_HEAP = Object.freeze([pt(JOB_PEAT_START.x, JOB_PEAT_START.z), pt(JOB_PEAT_START.x + 0.7, JOB_PEAT_START.z + 0.3)]);
export const PEAT_DROP = pt(JOB_PEAT_END.x, JOB_PEAT_END.z), PEAT_DROP_R = 1;

// ---- Follow the heron: along the loch's south-west shore to a lost bobbin, then home with it ----
export const HERON_PATH = Object.freeze([pt(JOB_HERON_START.x, JOB_HERON_START.z), pt(-15.8, -3.2), pt(JOB_HERON_END.x, JOB_HERON_END.z)]);
export const HERON_LISTEN_R = 2.6;
export const HERON_END_R = 1.6;
export const BOBBIN_AT = pt(JOB_HERON_END.x - 0.9, JOB_HERON_END.z + 0.5), BOBBIN_R = 1.2;
export const BOBBIN_DROP = pt(23.4, -13.4), BOBBIN_DROP_R = 1.4;
