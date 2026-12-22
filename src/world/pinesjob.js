import { createStandFade } from './pinesstrips.js';
import { createFirstView } from './pinesfirstview.js';
import { addWind } from './pineswind.js';
import { createPinesWater } from './pineswater.js';
import { createIslandRock, rockDetail } from './islandrock.js';
import { createIslandNature } from './islandnature.js';

// The Pines' area life: the stand fade's and the sun shafts' (Beauty PIN-1: LOW/LITE hide the shafts, reduced motion holds them), and, while a place job
// runs (src/jobs/places/pines.js), the quiet the job asks for. Not a start-up file: the Pines' own download carries it.
//
// PLACE JOBS: the egg job brings its own ducks (bigger, and near the cat, where the lake's three are 50 m off), so WHILE a job runs the lake's three ducks are put into cover (as a duck
// that got away is: hidden, unspottable, skipped by every critter rule) and the island's duck-ring moment leaves the list. jobQuiet(false) (the job is gone) brings them back; otherwise
// they are back a few seconds after the job is done (its finish scene is over), and always with the life's end.
const BACK_AFTER_DONE = 6;
/** @typedef {{ type: string, hidden?: boolean, spottable?: boolean, group: { visible: boolean } }} Critter */
/** @typedef {{ critters?: { list: Critter[] }, reducedMotion?: boolean, tier?: { name?: string, rung?: number, bare?: boolean, shadows?: boolean } | null, nature?: boolean }} LifeCtx */
/** @typedef {{ update?: (...a: unknown[]) => void, dispose?: () => void }} Life */

// The island's wild animals (islandanimals.js, the nature kit's skink and turtle) come in their own lazy chunk, so the Pines' download does not carry the kit. It is fetched on the first
// frame where the cat has walked off its start (the walk has started); until the chunk lands the layer is empty, and the chunk is never awaited by the area loader.
/** @param {import('three').Scene} scene @param {{ reducedMotion?: boolean, tier?: { name?: string, rung?: number } | null }} o */
function lazyIslandAnimals(scene, o) {
  /** @type {ReturnType<typeof import('./islandanimals.js').createIslandAnimals> | null} */ let inner = null;
  let started = false;
  let gone = false;
  /** @type {{ x: number, z: number } | null} */ let start = null;
  return {
    update(/** @type {number} */ _dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
      if (cat && !start) start = { x: cat.x, z: cat.z };
      if (!started && cat && start && Math.hypot(cat.x - start.x, cat.z - start.z) > 0.5) {
        started = true;
        import('./islandanimals.js').then(({ createIslandAnimals }) => {
          if (gone) return;
          inner = createIslandAnimals(scene, o);
        });
      }
      inner?.update(_dt, t, cat);
    },
    dispose() {
      gone = true;
      inner?.dispose();
      inner = null;
    },
  };
}

/** @param {{ scene: import('three').Scene, standFade: Parameters<typeof createStandFade>[1] | null | undefined, shafts: ReturnType<typeof import('./pinesshafts.js').addPinesShafts> | null | undefined, moments: { id: string }[], fits?: (x: number, z: number) => boolean, waters?: readonly unknown[], drifts?: ((ctx: LifeCtx) => Life) | null }} o */
export function pinesLife({ scene, standFade, shafts, moments, fits, waters, drifts = null }, /** @type {import('./pineswind.js').LeafRules | undefined} */ leaf) {
  const base = (/** @type {LifeCtx} */ ctx) => {
    const parts = /** @type {Life[]} */ (/** @type {unknown[]} */ ([standFade ? createStandFade(scene, standFade, { reducedMotion: ctx?.reducedMotion }) : null, shafts ? shafts.life(ctx) : null, fits ? createFirstView({ scene, fits, tier: ctx?.tier, reducedMotion: ctx?.reducedMotion }) : null, drifts ? drifts(ctx) : null, waters && ctx?.nature !== false ? createPinesWater({ scene, waters, reducedMotion: ctx?.reducedMotion, tier: ctx?.tier }) : null, createIslandRock(scene, rockDetail(ctx?.tier)), lazyIslandAnimals(scene, { reducedMotion: ctx?.reducedMotion, tier: ctx?.tier }),(standFade || shafts) && ctx?.nature !== false ? islandBank(scene, ctx) : null].filter(Boolean)));
    return {
      ...Object.assign({}, ...parts),
      update: (/** @type {unknown[]} */ ...a) => { for (const p of parts) p.update?.(...a); },
      dispose: () => { for (const p of parts) p.dispose?.(); },
    };
  };
  return (/** @type {LifeCtx} */ ctx) => addWind(jobHush(ctx, moments, base(ctx)), /** @type {Parameters<typeof addWind>[1]} */ (ctx), leaf); // + the wind in the crowns, the reeds and the ferns, and a few blown leaves (pineswind.js)
}

/** The island's damp bank, weed and lily pads (the nature kit), as one part of the life: it moves on the walk's clock. */
function islandBank(/** @type {Parameters<typeof createIslandNature>[0]['scene']} */ scene, /** @type {LifeCtx} */ ctx) {
  const isle = createIslandNature({ scene, reducedMotion: ctx?.reducedMotion, tier: ctx?.tier });
  return { update: (/** @type {unknown[]} */ ...a) => isle.update(/** @type {number} */ (a[1]) || 0, undefined), dispose: () => isle.dispose() };
}

function jobHush(/** @type {LifeCtx} */ ctx, /** @type {{ id: string }[]} */ moments, /** @type {Life | null} */ base) {
  /** @type {{ c: Critter, hidden?: boolean, spottable?: boolean, visible: boolean }[]} */
  const ducks = [];
  // the lake's ducks now, and (once a second) any the grow strips added to the list later
  const takeCover = () => { for (const c of ctx?.critters?.list ?? []) if (c.type === 'duck' && !ducks.some((d) => d.c === c)) { ducks.push({ c, hidden: c.hidden, spottable: c.spottable, visible: c.group.visible }); c.hidden = true; c.spottable = false; c.group.visible = false; } };
  let ring = /** @type {{ id: string } | null} */ (null);
  let on = false, doneFor = 0, scanIn = 1;
  const hide = () => {
    if (on) return;
    on = true; doneFor = 0; scanIn = 1;
    takeCover();
    ring = moments.find((m) => m.id === 'duck-ring') ?? null;
    if (ring) moments.splice(moments.indexOf(ring), 1);
  };
  const back = () => {
    if (!on) return;
    on = false;
    for (const d of ducks) { d.c.hidden = d.hidden; d.c.spottable = d.spottable; d.c.group.visible = d.visible; }
    ducks.length = 0;
    if (ring && !moments.includes(ring)) moments.push(ring);
  };
  return {
    ...(base ?? {}),
    update(/** @type {unknown[]} */ ...a) {
      base?.update?.(...a);
      if (!on) return;
      scanIn -= /** @type {number} */ (a[0]) || 0;
      if (scanIn <= 0) { scanIn = 1; takeCover(); }
      const session = /** @type {{ job?: { done?: boolean } } | undefined} */ (a[4]);
      if (session?.job?.done) { doneFor += /** @type {number} */ (a[0]); if (doneFor > BACK_AFTER_DONE) back(); }
    },
    dispose() { base?.dispose?.(); back(); },
    jobQuiet(/** @type {boolean} */ quiet) { if (quiet) hide(); else back(); },
  };
}
