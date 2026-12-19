// Aurora Ice Bay, stage c: the slide ride (the belly pose, the gates, the hop on and off). Fills ST.c when it loads (aurorastages.js); aurora.js's life reads it with `?.`.
import { ST } from './aurorastages.js';
import { createSlideLive } from './auroraslidelive.js';

ST.c = Object.freeze({ slide: createSlideLive });
