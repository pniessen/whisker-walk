// Night Market's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (nightmarket.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   nightmarketb: the drawn pieces of the place
// A slot with nothing in it answers null, so a later milestone never edits nightmarket.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot }} */ ({});

export const NIGHTMARKET_STAGE_MODULES = Object.freeze(['src/world/nightmarketstageb.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stage; the same promise every time. */
export function loadNightmarketStages() {
  loading ??= Promise.all([import('./nightmarketstageb.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
