// The Great Wall's life stage (slice 2): the beacons and their relay, the scroll, the needs-two gate, the magpie, the hares, the chimes and the wind. Fills ST.life when it loads (greatwallstages.js);
// greatwall.js's life(ctx) asks it for the walk's life. Lazy: the place alone is the first stage. Nothing here is saved. The rock-and-bark layer (greatwallstone.js), the far view (greatwallfar.js) and the birds and insects (greatwallwings.js) are laid with it and go with it.
import { ST } from './greatwallstages.js';
import { createGreatwallLive } from './greatwalllive.js';
import { addStone } from './greatwallstone.js';
import { addFar } from './greatwallfar.js';
import { addWings } from './greatwallwings.js';

ST.life = Object.freeze({
  create(/** @type {Parameters<typeof createGreatwallLive>[0]} */ ctx, /** @type {Parameters<typeof createGreatwallLive>[1]} */ area) {
    const live = createGreatwallLive(ctx, area), stone = addStone(ctx.scene, ctx.tier), far = addFar(ctx.scene, ctx.tier, !!ctx.reducedMotion), wings = addWings(ctx.scene, ctx.tier, !!ctx.reducedMotion), end = live.dispose, step = live.update;
    live.update = /** @type {typeof step} */ ((dt, t, cat, camera, session) => { far?.update(dt); step(dt, t, cat, camera, session); wings.update(dt, cat); });
    live.dispose = () => { wings.dispose(); stone?.dispose(); far?.dispose(); end(); };
    return live;
  },
});
