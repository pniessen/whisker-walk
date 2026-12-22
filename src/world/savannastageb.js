// Sunset Savanna's stage b: the herds (slice 2a). Fills ST.b when its chunk loads (the area loader awaits it with the landing, savannastages.js), so savanna.js reads it as `ST.b?.life`.
// The animals, their routes and their drawings are all here and in savannaherd.js, savannaanimals.js and savannalife.js; none of it is in the landing chunk.
// The ground skin (cracked mud, trail-edge gravel, soft patches: savannaground.js) rides on the life slot, so it is in this chunk too.
import { ST } from './savannastages.js';
import { createSavannaLife } from './savannalife.js';
import { addGround } from './savannaground.js';

ST.b = Object.freeze({ life: (/** @type {Parameters<typeof createSavannaLife>[0]} */ ctx) => addGround(createSavannaLife(ctx), ctx) });
