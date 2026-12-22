// Kettle Quay, stage c (the birds and insects): fills ST.c when it loads (kettlequaystages.js). It holds the nature kit's birds and insects (kettlequaybirds.js), which is why they
// are a chunk of their own: stage b stays under its size ceiling. The life (kettlequaylife.js) asks ST.c for them; with the slot empty the quay is simply quiet. No random number, no clock.
import { ST } from './kettlequaystages.js';
import { createKettlequayBirds } from './kettlequaybirds.js';

ST.c = Object.freeze({ createBirds: createKettlequayBirds });
