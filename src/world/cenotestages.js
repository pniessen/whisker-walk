// Cenote Pueblo's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (cenote.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   cenoteb: the drawn pieces of the place
//   cenotec: the nature kit's ground animals (the iguanas and toads), read by cenoteanimals.js
// A slot with nothing in it answers null, so a later milestone never edits cenote.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot, c?: import('./cenotestagec.js').AnimalKit }} */ ({});

export const CENOTE_STAGE_MODULES = Object.freeze(['src/world/cenotestageb.js', 'src/world/cenotestagec.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stages together; the same promise every time. */
export function loadCenoteStages() {
  loading ??= Promise.all([import('./cenotestageb.js'), import('./cenotestagec.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
