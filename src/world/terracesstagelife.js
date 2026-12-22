// Andean Terraces' life stage (slice 2): the llama family, the vizcacha, the condors, the sun-stone's shadow and the pool's wisps, and the birds and insects of the nature kit (terracesbirds.js). Fills ST.life when it loads (terracesstages.js); terraces.js's life(ctx) asks it
// for the walk's life. Lazy: the place alone is the first stage. Nothing here is saved.
import { ST } from './terracesstages.js';
import { createTerracesLife } from './terraceslife.js';
import { createTerracesBirds } from './terracesbirds.js';

ST.life = Object.freeze({
  create(/** @type {Parameters<typeof createTerracesLife>[0]} */ ctx) {
    const life = createTerracesLife(ctx), wild = createTerracesBirds(ctx);
    return { ...life, update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); wild.update(dt, t, cat); }, dispose() { wild.dispose(); life.dispose(); }, wild };
  },
});
