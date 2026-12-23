// Cenote Pueblo, stage c: the nature kit's ground animals (natureanimals.js), in their own lazy chunk so stage b stays under its budget.
// Fills ST.c when it loads (cenotestages.js loads it with stage b, so it is in before the life is built); cenoteanimals.js reads the builders from ST.c.
import { ST } from './cenotestages.js';
import { makeAnimals, animalTier } from './natureanimals.js';

/** The builders the animals layer takes from this stage. */
export const ANIMAL_KIT = Object.freeze({ makeAnimals, animalTier });
/** @typedef {typeof ANIMAL_KIT} AnimalKit */

ST.c = ANIMAL_KIT;
