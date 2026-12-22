// Silverleaf, stage c: the nature kit's ground animals (natureanimals.js), in their own lazy chunk so stage b stays under its budget (Alpine's way, alpinestagec.js).
// Fills ST.c when it loads (silverleafstages.js loads it with stage b, so it is in before the life is built); silverleafanimals.js takes the builders from ST.c.
import { ST } from './silverleafstages.js';
import { makeAnimals, animalTier } from './natureanimals.js';

/** The builders the life takes from this stage. */
export const ANIMAL_KIT = Object.freeze({ makeAnimals, animalTier });
/** @typedef {typeof ANIMAL_KIT} AnimalKit */

ST.c = ANIMAL_KIT;
