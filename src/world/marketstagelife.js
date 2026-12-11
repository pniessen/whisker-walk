// Stage "marketlife" of the Market Square (see marketstages.js): the square's life, made once a walk (world/marketlife.js, with the creatures, the sounds, the seasons, the errands and the musician only it uses).
// It moved out of the landing chunk (market.js) with no change of behaviour: market.js calls it through ST.life inside record.life, which runs after the area loader has awaited every stage with the base chunk.
import { ST } from './marketstages.js';
import { createMarketLife } from './marketlife.js';
import { dressFacades } from './marketfacade.js';
import { festivalOf } from './marketfest.js';
import { seasonOf } from './marketseason.js';
import { withSkate } from '../skateflag.js';

// beauty pass 9: the shop rows' faces are painted here, once a walk, before the life starts (marketfacade.js)
// beauty pass 11: the real holiday (or the autumn fair) is worked out once here, from the Settings choice the walk hands in (ctx.holidayDecor) and the date (ctx.now), and dresses the windows and the life
ST.life = Object.freeze({ createMarketLife: (area, ctx) => {
  const c = ctx.fest !== undefined ? ctx : { ...ctx, fest: festivalOf(ctx.holidayDecor, ctx.now ?? new Date(), ctx.season ?? seasonOf(ctx.now ?? new Date())) };
  dressFacades(area, c);
  const life = createMarketLife(area, c);
  const shops = ST.shops?.createMarketShops(area, c, { bell: (/** @type {number} */ level) => life.sound?.bell(level) }); // ?shops=1: the three shops (marketshops.js)
  if (shops) { // she walks into a shop: its update runs after the square's and puts the camera right once she is inside
    const { update, dispose } = life;
    life.update = (dt, t, catPos, camera, session) => { update(dt, t, catPos, camera, session); shops.update(dt, t, catPos ?? null, camera ?? null, session ?? null); };
    life.dispose = () => { shops.dispose(); dispose(); };
  }
  return withSkate(life, { areaId: 'market', areaData: area, scene: c.scene, player: c.player, ground: c.ground, reducedMotion: c.reducedMotion }); // ?skate=1: the found boards
} });
