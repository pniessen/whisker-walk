// The Great Wall's life stage (slice 2): the beacons and their relay, the scroll, the needs-two gate, the magpie, the hares, the chimes and the wind. Fills ST.life when it loads (greatwallstages.js);
// greatwall.js's life(ctx) asks it for the walk's life. Lazy: the place alone is the first stage. Nothing here is saved. The rock-and-bark layer (greatwallstone.js), the far view (greatwallfar.js), the birds and insects (greatwallwings.js) and the big plants (greatwallplants.js) and the wind (greatwallwind.js: crowns lean further, the plum sways, a few leaves fall) are laid with it and go with it.
import { ST } from './greatwallstages.js';
import { createGreatwallLive } from './greatwalllive.js';
import { addStone } from './greatwallstone.js';
import { addFar } from './greatwallfar.js';
import { addWings } from './greatwallwings.js';
import { addPlants } from './greatwallplants.js';
import { addWind } from './greatwallwind.js';

ST.life = Object.freeze({
  create(/** @type {Parameters<typeof createGreatwallLive>[0]} */ ctx, /** @type {Parameters<typeof createGreatwallLive>[1]} */ area) {
    const live = createGreatwallLive(ctx, area), stone = addStone(ctx.scene, ctx.tier), far = addFar(ctx.scene, ctx.tier, !!ctx.reducedMotion), wings = addWings(ctx.scene, ctx.tier, !!ctx.reducedMotion), plants = addPlants(ctx.scene, ctx.tier, !!ctx.reducedMotion), wind = addWind(ctx.scene, ctx.tier, !!ctx.reducedMotion), end = live.dispose, step = live.update;
    live.update = /** @type {typeof step} */ ((dt, t, cat, camera, session) => { far?.update(dt); plants?.update(t, cat); wind?.update(t); step(dt, t, cat, camera, session); wings.update(dt, cat); });
    live.dispose = () => { wind?.dispose(); wings.dispose(); plants?.dispose(); stone?.dispose(); far?.dispose(); end(); };
    return live;
  },
});
