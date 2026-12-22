// Alpine Village, stage c: the nature kit's ground animals (natureanimals.js, natureanimalhome.js) and the nature corners (alpinecorners.js), in their own lazy chunk so stage b stays under its budget.
// Fills ST.c when it loads (alpinestages.js loads it with stage b, so it is in before the life is built); alpinelife.js reads the builders from ST.c.
import { ST } from './alpinestages.js';
import { makeAnimals, animalTier } from './natureanimals.js';
import { makeBurrow } from './natureanimalhome.js';
import { withCorners } from './alpinecorners.js';

/** The builders the life takes from this stage. */
export const ANIMAL_KIT = Object.freeze({ makeAnimals, animalTier, makeBurrow, withCorners });
/** @typedef {typeof ANIMAL_KIT} AnimalKit */

ST.c = ANIMAL_KIT;
