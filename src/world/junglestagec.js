// Stage "junglec" of the Jungle lodge (see junglestages.js): the nature kit's ground animals (natureanimals.js), in their own lazy chunk so stage b and the story stage keep their budgets.
// Fills ST.c when it loads (loadJungleStages loads it with the others, so it is in before the life is built); junglewild.js reads the builders from ST.c. The raft is not built (J7).
import { ST } from './junglestages.js';
import { makeAnimals, animalTier } from './natureanimals.js';

/** The builders the wild animals take from this stage. */
export const ANIMAL_KIT = Object.freeze({ makeAnimals, animalTier });

Object.assign(ST, { c: ANIMAL_KIT });
