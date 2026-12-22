// Granite Valley's life stage (slice 2): Bramwell and the pikas, the deer, the jays, the marmot, the float, the gadgets, the mist and the dusk glow. Fills ST.life when it loads (granitestages.js); granite.js's
// life(ctx) asks it for the walk's life. Lazy: the place alone is the first stage. Nothing here is saved.
import { ST } from './granitestages.js';
import { createGraniteLife } from './granitelive.js';
import { withGround } from './granitegroundkit.js'; // the painted meadow's tier and its tufts and stones
import { withCorners } from './granitecorners.js'; // the nature corners: a log, a stone, a stump, a pine's foot, driftwood

ST.life = Object.freeze({ create: (/** @type {Parameters<typeof createGraniteLife>[0]} */ ctx, /** @type {Parameters<typeof createGraniteLife>[1]} */ area) => withCorners(withGround(createGraniteLife(ctx, area), ctx), ctx) });
