// Granite Valley's life stage (slice 2): Bramwell and the pikas, the deer, the jays, the marmot, the float, the gadgets, the mist and the dusk glow. Fills ST.life when it loads (granitestages.js); granite.js's
// life(ctx) asks it for the walk's life. Lazy: the place alone is the first stage. Nothing here is saved.
import { ST } from './granitestages.js';
import { createGraniteLife } from './granitelive.js';

ST.life = Object.freeze({ create: createGraniteLife });
