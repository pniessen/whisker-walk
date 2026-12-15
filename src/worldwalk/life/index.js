// The living map (wave 2): one lazy chunk, fetched when the page has a moment after the world map's first picture (features.js).
// Motion, day and night, the marks a map remembers, invitations and the region names: each its own file, composed here. They
// reach the picture only through ctx.scene (sceneapi.js), and each switches itself off where it does not fit (a style).
import { composeFeatures } from '../features.js';
import { tourOn } from '../../tourflag.js';
import { createMotion } from './motion.js';
import { createDaylight } from './daylight.js';
import { createMemory } from './memory.js';
import { createInvite } from './invite.js';
import { createRegions } from './regions.js';
import { createOpened } from './opened.js';
import './life.css';

/** The gate reveal: its own chunk, fetched only when there is a place to show (opened.js). */
const loadReveal = () => import('../reveal.js');

/** @param {import('../features.js').FeatureCtx} ctx */
export function createLife(ctx) {
  const all = composeFeatures([createMotion(ctx), createDaylight(ctx), createMemory(ctx), createInvite(ctx), createRegions(ctx), createOpened(ctx, loadReveal)]);
  let gone = false;
  // ?tour=1: Juniper's balloon, its own chunk. Fetched from here, not features.js: the map's own chunk has no room for it.
  if (tourOn()) {
    import('../tourballoon.js').then((m) => {
      if (gone) return;
      all.push(m.createTourBalloon(ctx));
      ctx.redraw();
    }).catch((err) => console.warn('Whisker Walk: a world map extra could not start', err));
  }
  return {
    tick: all.tick, update: all.update, placed: all.placed, intents: all.intents, attach: all.attach, detach: all.detach,
    dispose: () => { gone = true; all.dispose(); },
    loadReveal,
  };
}
