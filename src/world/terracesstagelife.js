// Andean Terraces' life stage (slice 2): the llama family, the vizcacha, the condors, the sun-stone's shadow and the pool's wisps, and (the wild-animals beauty pass) the small wild animals beside them (terraceswild.js). Fills ST.life when it loads (terracesstages.js); terraces.js's life(ctx) asks it
// for the walk's life. Lazy: the place alone is the first stage. Nothing here is saved.
import { ST } from './terracesstages.js';
import { createTerracesLife } from './terraceslife.js';
import { createTerracesWild } from './terraceswild.js';

/** The family's life with the wild animals joined to it: they update and go with it (the family's own hooks show through). */
const create = (/** @type {Parameters<typeof createTerracesLife>[0]} */ ctx) => {
  const life = createTerracesLife(ctx), wild = createTerracesWild(ctx);
  return { ...life, wild, update: (/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) => { life.update(dt, t, cat); wild.update(dt, t, cat); }, dispose() { life.dispose(); wild.dispose(); } };
};
ST.life = Object.freeze({ create });
