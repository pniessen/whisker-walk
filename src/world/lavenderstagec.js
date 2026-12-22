// Lavender Valley, stage c: the nature kit's ground animals (natureanimals.js), in their own lazy chunk so stage b stays under its budget.
// Fills ST.c when it loads (lavenderstages.js loads it with stage b, so it is in before the life is built); lavenderwild.js reads the builder from ST.c.
import { ST } from './lavenderstages.js';
import { makeAnimals } from './natureanimals.js';

/** The builder the life takes from this stage. */
export const ANIMAL_KIT = Object.freeze({ makeAnimals });
/** @typedef {typeof ANIMAL_KIT} AnimalKit */

ST.c = ANIMAL_KIT;
