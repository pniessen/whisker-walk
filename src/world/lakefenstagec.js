// Lake and Fen at Dusk, stage c: the nature kit's ground animals (natureanimals.js), in their own lazy chunk so stage b stays under its budget.
// Fills ST.c when it loads (lakefenstages.js loads it with stage b, so it is in before the life is built); lakefenanimals.js reads the builder from ST.c.
import { ST } from './lakefenstages.js';
import { makeAnimals, animalTier } from './natureanimals.js';

/** The builders the life takes from this stage. */
export const ANIMAL_KIT = Object.freeze({ makeAnimals, animalTier });
/** @typedef {typeof ANIMAL_KIT} AnimalKit */

ST.c = ANIMAL_KIT;
