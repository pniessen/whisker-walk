// Prints where the Silverleaf wild animals stand (x, z, ground height). node tools/verify/silverleaf-animals-places.mjs
import { animalPlaces } from '../../src/world/silverleafanimals.js';
import { greeceY } from '../../src/world/silverleafheight.js';
for (const p of animalPlaces()) console.log(p.id, p.x, p.z, greeceY(p.x, p.z).toFixed(2));
