// The Great Wall, stage wild: the animals kit's rock squirrels (greatwallwild.js, natureanimals.js), in their own lazy chunk so the life stage stays under its budget.
// Fills ST.wild when it loads (greatwallstages.js loads it with the others, so it is in before the life is built); greatwallstagelife.js calls it.
import { ST } from './greatwallstages.js';
import { addWild } from './greatwallwild.js';

ST.wild = addWild;
