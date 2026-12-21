// Andean Terraces' life stage (slice 2): the llama family, the vizcacha, the condors, the sun-stone's shadow and the pool's wisps. Fills ST.life when it loads (terracesstages.js); terraces.js's life(ctx) asks it
// for the walk's life. Lazy: the place alone is the first stage. Nothing here is saved.
import { ST } from './terracesstages.js';
import { createTerracesLife } from './terraceslife.js';

ST.life = Object.freeze({ create: createTerracesLife });
