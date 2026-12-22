// Red Rock Desert, stage c: the nature kit's ground animals (natureanimals.js), in their own lazy chunk so stage b stays small. Fills ST.c when it loads (redrockdesertstages.js loads it with
// stage b, so it is in before the life is built); redrockdesertwild.js reads the builders from ST.c.
import { ST } from './redrockdesertstages.js';
import { makeAnimals, animalTier } from './natureanimals.js';

/** The builders the wild animals take from this stage. */
export const ANIMAL_KIT = Object.freeze({ makeAnimals, animalTier });
/** @typedef {typeof ANIMAL_KIT} AnimalKit */

ST.c = ANIMAL_KIT;
