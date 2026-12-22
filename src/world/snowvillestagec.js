// Stage "snowvillec" of Snowville (see snowvillestages.js): the snowmobile (round four). Its plan, its drawing (the ring, the marks, the garage and the bench in the merged buckets) and its live (the
// machine, the hop-on, the ride, the second seat, the helmet find). The slot was reserved empty in V1; it is filled here, so a chunk that has not loaded still answers null.
import { ST } from './snowvillestages.js';
import { mobileColliders } from './snowvillemobileplan.js';
import { drawMobile } from './snowvillemobileparts.js';
import { createMobileLive } from './snowvillemobilelive.js';
import { drawRockBark, rockSkip } from './snowvillerock.js';
import { createFauna } from './snowvillefaunalive.js'; // (the animals' near shapes: here because the story stage is at its size ceiling)

/** The nature kit's hares and squirrel (snowvillewild.js): its own chunk, fetched when the walk's life is built and never awaited, so the landing and this stage stay as light as they were; a failed fetch only means no animals. */
const lazyWild = (/** @type {Parameters<typeof import('./snowvillewild.js').createSnowvilleWild>[0]} */ ctx) => {
  let live = /** @type {ReturnType<typeof import('./snowvillewild.js').createSnowvilleWild> | null} */ (null), gone = false;
  import('./snowvillewild.js').then((m) => { if (!gone) live = m.createSnowvilleWild(ctx); }).catch(() => {});
  return { update: (/** @type {number} */ dt, /** @type {{ x: number, z: number } | null | undefined} */ cat) => live?.update(dt, cat), dispose() { gone = true; live?.dispose(); live = null; } };
};

Object.assign(ST, {
  c: Object.freeze({
    colliders: mobileColliders,
    draw: (kit, M, /** @type {{ tier?: Parameters<typeof rockSkip>[0] } | undefined} */ o) => { drawMobile(kit, M); drawRockBark(kit, M, o?.tier ?? null); }, // (and the rock-and-bark beauty pass: the boulders, trunks, footings, log walls and chimneys, snowvillerock.js)
    rockSkip, // the old rocks this pass redraws (drawRocks skips them)
    mobile: createMobileLive, // the machine on a walk (round four)
    fauna: createFauna,
    wild: lazyWild,
  }),
});
