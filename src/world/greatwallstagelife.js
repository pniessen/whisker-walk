// The Great Wall's life stage (slice 2): the beacons and their relay, the scroll, the needs-two gate, the magpie, the hares, the chimes and the wind. Fills ST.life when it loads (greatwallstages.js);
// greatwall.js's life(ctx) asks it for the walk's life. Lazy: the place alone is the first stage. Nothing here is saved.
import { ST } from './greatwallstages.js';
import { createGreatwallLive } from './greatwalllive.js';

ST.life = Object.freeze({ create: createGreatwallLive });
