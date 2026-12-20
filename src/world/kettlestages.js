// Geyser Basin's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (kettle.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   kettleb: the drawn pieces of the place
// A slot with nothing in it answers null, so a later milestone never edits kettle.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot }} */ ({});

export const KETTLE_STAGE_MODULES = Object.freeze(['src/world/kettlestageb.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stage; the same promise every time. */
export function loadKettleStages() {
  loading ??= Promise.all([import('./kettlestageb.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
