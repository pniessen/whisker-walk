// Sunset Savanna, stage c: the small wild animals (the nature kit, via savannawild.js), in their own lazy chunk so stage b stays small. Fills ST.c when it loads; savannastageb.js reads it.
import { ST } from './savannastages.js';
import { createSavannaWild } from './savannawild.js';

/** The builders the life takes from this stage. */
export const WILD_KIT = Object.freeze({ createSavannaWild });
/** @typedef {typeof WILD_KIT} WildKit */

ST.c = WILD_KIT;
