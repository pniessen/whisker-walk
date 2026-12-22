// Stage "sunreedc" of Sunreed (see sunreedstages.js): the nature corners (the palm log, the sandstone ledge, the flood's wrack), out of stage b so each stays under its size ceiling.
// Stage b's life asks ST.c for them; a chunk that has not loaded answers null and the life goes without.
import { ST } from './sunreedstages.js';
import { withSunreedNature } from './sunreednature.js';

ST.c = Object.freeze({ nature: withSunreedNature });
