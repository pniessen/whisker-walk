// The couch chunk's lazy parts (rides, fights, finds), handed over ready, so a rig's first press finds them (a fetch would land later).
import { warm } from '../../src/coop/lazyload.js';
import * as rides from '../../src/coop/rides.js';
import * as fights from '../../src/coop/fights.js';
import * as finds from '../../src/coop/finds.js';
warm.rides = rides; warm.fights = fights; warm.finds = finds;
