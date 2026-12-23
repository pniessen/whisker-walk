// Every place's job rows and words (src/jobs/places/<id>jobs.js), fetched by place or all together. A lazy file of its own, so the one line a new place adds here grows no ceilinged chunk.
// Each import() is a literal, so the build makes one small chunk per place. A place's own walk fetches its file here (places/registry.js loadPlace, beside its recipes);
// the callers that look across places (the map card's flags, the next-job pointer) fetch them all (loadAllRows).
// Add one line per new place, in the order below.
const BY_PLACE = Object.freeze({
  neighborhood: () => import('./places/neighborhoodjobs.js'),
  park: () => import('./places/parkjobs.js'),
  docks: () => import('./places/docksjobs.js'),
  woods: () => import('./places/woodsjobs.js'),
  seaside: () => import('./places/seasidejobs.js'),
  river: () => import('./places/riverjobs.js'),
  moor: () => import('./places/moorjobs.js'),
  pines: () => import('./places/pinesjobs.js'),
  gorge: () => import('./places/gorgejobs.js'),
  fair: () => import('./places/fairjobs.js'),
  roofs: () => import('./places/roofsjobs.js'),
  house: () => import('./places/housejobs.js'),
  farm: () => import('./places/farmjobs.js'),
  market: () => import('./places/marketjobs.js'),
  lighthouse: () => import('./places/lighthousejobs.js'),
  greenhouse: () => import('./places/greenhousejobs.js'),
  moon: () => import('./places/moonjobs.js'),
  reef: () => import('./places/reefjobs.js'),
  crystal: () => import('./places/crystaljobs.js'),
  treehouse: () => import('./places/treehousejobs.js'),
  jungle: () => import('./places/junglejobs.js'),
  snowville: () => import('./places/snowvillejobs.js'),
  venice: () => import('./places/venicejobs.js'),
  savanna: () => import('./places/savannajobs.js'),
  granite: () => import('./places/granitejobs.js'),
  terraces: () => import('./places/terracesjobs.js'),
  redrockdesert: () => import('./places/redrockdesertjobs.js'),
  tumbleford: () => import('./places/tumblefordjobs.js'),
  scottishhighlands: () => import('./places/scottishhighlandsjobs.js'),
  piratecove: () => import('./places/piratecovejobs.js'),
  castlehill: () => import('./places/castlehilljobs.js'),
  nightmarket: () => import('./places/nightmarketjobs.js'),
});

/** One place's rows and words (they register as the file is imported); resolves at once for a place with no jobs file. */
export const loadRowsOf = (/** @type {string} */ place) => (Object.hasOwn(BY_PLACE, place) ? BY_PLACE[/** @type {keyof typeof BY_PLACE} */ (place)]().then(() => {}) : Promise.resolve());

/** @type {Promise<void> | null} */ let all = null;
/** Resolves once every place's rows and words are in (JOB_SET, LINES). Never rejects (a place that does not come is simply missing); asked again after a failure. */
export function loadAllRows() {
  if (all) return all;
  const p = Promise.allSettled(Object.keys(BY_PLACE).map(loadRowsOf)).then((rs) => { if (rs.some((r) => r.status === 'rejected')) all = null; });
  all = p;
  return p;
}
