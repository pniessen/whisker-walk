// The Zinc Quays's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (paris.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   parisb: the drawn pieces of the place
// A slot with nothing in it answers null, so a later milestone never edits paris.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot, c?: import('./parisstagec.js').AnimalKit }} */ ({});

export const PARIS_STAGE_MODULES = Object.freeze(['src/world/parisstageb.js', 'src/world/parisstagec.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stage; the same promise every time. */
export function loadParisStages() {
  loading ??= Promise.all([import('./parisstageb.js'), import('./parisstagec.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}

/** @type {Promise<typeof import('./paristower.js')> | null} */ let tower = null;
/** The iron tower (its own chunk, asked for as she walks into the garden) with its words; the same promise every time, reset when it fails. */
export function loadParisTower() {
  tower ??= Promise.all([import('./paristower.js'), import('../placestory/paris/words.js')]).then(([m]) => m).catch((e) => { tower = null; throw e; });
  return tower;
}
