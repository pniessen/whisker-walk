import { createStandFade } from './pinesstrips.js';
import { createIslandRock, rockDetail } from './islandrock.js';

// The Pines' area life: the stand fade's and the sun shafts' (Beauty PIN-1: LOW/LITE hide the shafts, reduced motion holds them), and, while a place job
// runs (src/jobs/places/pines.js), the quiet the job asks for. Not a start-up file: the Pines' own download carries it.
//
// PLACE JOBS: the egg job brings its own ducks (bigger, and near the cat, where the lake's three are 50 m off), so WHILE a job runs the lake's three ducks are put into cover (as a duck
// that got away is: hidden, unspottable, skipped by every critter rule) and the island's duck-ring moment leaves the list. jobQuiet(false) (the job is gone) brings them back; otherwise
// they are back a few seconds after the job is done (its finish scene is over), and always with the life's end.
const BACK_AFTER_DONE = 6;
/** @typedef {{ type: string, hidden?: boolean, spottable?: boolean, group: { visible: boolean } }} Critter */
/** @typedef {{ critters?: { list: Critter[] }, reducedMotion?: boolean, tier?: { name?: string, shadows?: boolean, rung?: number } | null }} LifeCtx */
/** @typedef {{ update?: (...a: unknown[]) => void, dispose?: () => void }} Life */

export function pinesLife({ scene, standFade, shafts, moments }, /** @type {import('./natureplantbase.js').PlantResult | undefined} */ ash) {
  const base = (/** @type {LifeCtx} */ ctx) => {
    // the Old Ash's kit crowns (islandash.js) take the walk's clock and the cat's spot
    const ashLife = ash ? { update: (/** @type {number} */ _dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) => ash.update(t, cat), dispose: () => { scene.remove(ash.object); ash.dispose(); } } : null;
    const parts = [standFade ? createStandFade(scene, standFade, { reducedMotion: ctx?.reducedMotion }) : null, shafts ? shafts.life(ctx) : null, ashLife, createIslandRock(scene, rockDetail(ctx?.tier))].filter(Boolean);
    return {
      ...Object.assign({}, ...parts),
      update: (/** @type {unknown[]} */ ...a) => { for (const p of parts) p.update?.(...a); },
      dispose: () => { for (const p of parts) p.dispose?.(); },
    };
  };
  return (/** @type {LifeCtx} */ ctx) => jobHush(ctx, moments, base(ctx));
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
