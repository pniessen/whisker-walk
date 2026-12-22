// Tiny Town's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (tinytown.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   tinytownb: the drawn pieces of the place (the rim, the stations, the track, the hills, the houses, the forest, the pond; its parts and its kit go with it)
// A slot with nothing in it answers null, so a later milestone never edits tinytown.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot }} */ ({});

export const TINYTOWN_STAGE_MODULES = Object.freeze(['src/world/tinytownstageb.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stage; the same promise every time. */
export function loadTinytownStages() {
  loading ??= Promise.all([import('./tinytownstageb.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
