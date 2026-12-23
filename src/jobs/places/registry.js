import { cuesOn } from '../../cues.js';
import { note } from '../../diagnostics.js';

// The place recipes, one lazy chunk per place. Each loader is a literal import() so the build makes one chunk per place (add one line per new place).
// loadPlace runs only after the jobs core got its tools (useJobTools), because a place file registers words, endings, actors and fx as it is imported.
export const PLACE_LOADERS = Object.freeze({
  docks: () => import('./docks.js'),
  reef: () => import('./reef.js'),
  woods: () => import('./woods.js'),
  park: () => import('./park.js'),
  neighborhood: () => import('./neighborhood.js'),
  farm: () => import('./farm.js'),
  market: () => import('./market.js'),
  fair: () => import('./fair.js'),
  roofs: () => import('./roofs.js'),
  seaside: () => import('./seaside.js'),
  house: () => import('./house.js'),
  lighthouse: () => import('./lighthouse.js'),
  treehouse: () => import('./treehouse.js'),
  greenhouse: () => import('./greenhouse.js'),
  jungle: () => import('./jungle.js'),
  crystal: () => import('./crystal.js'),
  moon: () => import('./moon.js'),
  snowville: () => import('./snowville.js'),
  moor: () => import('./moor.js'),
  river: () => import('./river.js'),
  pines: () => import('./pines.js'),
  gorge: () => import('./gorge.js'),
  venice: () => import('./venice.js'),
  savanna: () => import('./savanna.js'),
  granite: () => import('./granite.js'),
  terraces: () => import('./terraces.js'),
  redrockdesert: () => import('./redrockdesert.js'),
  tumbleford: () => import('./tumbleford.js'),
  scottishhighlands: () => import('./scottishhighlands.js'),
  piratecove: () => import('./piratecove.js'),
  castlehill: () => import('./castlehill.js'),
  nightmarket: () => import('./nightmarket.js'),
  // The job-set batches add one line each for their places inside their own block (A Neighborhood+Park, B Seaside+Old House, C River+Moor, D Pines+Gorge, E Fair+Rooftops).
  // batch-A
  // batch-A end
  // batch-B
  // batch-B end
  // batch-C
  // batch-C end
  // batch-D
  // batch-D end
  // batch-E
  // batch-E end
});

/** @type {Record<string, readonly Record<string, unknown>[]>} */
const loaded = {};
// Places whose recipes are loaded (an unloaded place deals nothing): read-only, filled only by registerPlace (each list frozen).
export const RECIPES_BY_PLACE = new Proxy(loaded, {
  set: () => false,
  defineProperty: () => false,
  deleteProperty: () => false,
});
export function registerPlace(/** @type {string} */ areaId, /** @type {readonly Record<string, unknown>[]} */ recipes) { loaded[areaId] = Object.freeze(recipes); }
/** Test seam: forget a place (a fake one a test registered). */
export function unregisterPlace(/** @type {string} */ areaId) { delete loaded[areaId]; }

const pending = new Map();
/** @type {typeof import('../live.js') | null} */ let runner = null; // the job runner: its own chunk, in before any place is registered here
/** The job runner (live.js) once a place has been loaded, else null. */
export const jobRunner = () => runner;
/** @type {typeof import("../../people/index.js").createPeopleKit | null} */ let peopleKit = null;
/** The people factory a place with a person loaded (null when none did): the job uses it when the walk's own pack has none. */
export const jobPeopleKit = () => peopleKit;
/** @type {typeof import('../card.js').cardFor | null} */ let cardOf = null; // from the cues chunk (card.js), once a place is in
/** The welcome card's one job line (card.js cardFor), or null before any place is loaded. */
export const jobCardFor = (/** @type {Parameters<typeof import('../card.js').cardFor>} */ ...args) => cardOf?.(...args) ?? null;
/** @type {typeof import('../needstwolive.js') | null} */ let two = null; // "needs two" moments (?needstwo=1): their own chunk, fetched only when asked
/** The moments' factory once loadTwo has brought it in, else null. */
export const jobTwoKit = () => two;
export const loadTwo = () => import('../needstwolive.js').then((m) => { two = m; }, () => {});
/** @type {typeof import('../cuejob.js') | null} */ let cueKit = null; // the cue language's job marks (?cues=1): their own chunk, fetched only when asked
/** The cue marks, when the switch is on and they are in, else null (the job then looks as it always did). */
export const jobCueKit = () => (cuesOn() ? cueKit : null);
/** The switch is on but the marks are not in: jobs keep their old columns, and the next loadPlace asks again. */
export const jobCueMissing = () => cuesOn() && !cueKit;
let cueNoted = false;
// (only the marks: a chunk that does not come never fails the place, which then looks as it did before the cues; noted once, and the next loadPlace, of this place or another, tries again)
export const loadCueKit = () => import('../cuejob.js').then((m) => { cueKit = m; }, (err) => { if (!cueNoted) note('area', err); cueNoted = true; });
// Imports the place once (and the job runner) and registers its recipes. Resolves true when they are in, false (never throws) when the fetch failed or the place is unknown.
// A failure is not remembered, so a later walk (back online) tries again. `loaders` is for tests.
export function loadPlace(/** @type {string} */ areaId, /** @type {Record<string, () => Promise<{ RECIPES: readonly Record<string, unknown>[], NEEDS_PEOPLE?: boolean }>>} */ loaders = PLACE_LOADERS) {
  if (Object.hasOwn(RECIPES_BY_PLACE, areaId)) return jobCueMissing() ? loadCueKit().then(() => true) : Promise.resolve(true);
  if (!Object.hasOwn(loaders, areaId)) return Promise.resolve(false);
  if (pending.has(areaId)) return pending.get(areaId);
  // A place whose recipes have a person (NEEDS_PEOPLE) gets the people kit here, on a job walk only (its area pack carries it only for the places that always draw people): a failed fetch is a failed place, so no job.
  const fail = () => { pending.delete(areaId); return false; };
  // the second set of sight cues, the job runner, the finish scene and the place's job rows and words (allrows.js) are chunks of their own, fetched beside the place's (to keep the core and each place under their ceilings)
  const p = Promise.all([loaders[areaId](), import('../showcues.js'), import('../live.js'), cuesOn() ? loadCueKit() : null, import('../scenekit.js'), import('../allrows.js').then((m) => m.loadRowsOf(areaId))]).then(async ([mod, cues, live]) => {
    cardOf = cues.cardFor;
    runner = live;
    if (mod.NEEDS_PEOPLE && !peopleKit) peopleKit = (await import('../../people/index.js')).createPeopleKit;
    registerPlace(areaId, mod.RECIPES); pending.delete(areaId); return true;
  }).catch(fail);
  pending.set(areaId, p);
  return p;
}
