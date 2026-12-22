// Temple Garden's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (templegarden.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   templegardenb: the drawn pieces of the place
// A slot with nothing in it answers null, so a later milestone never edits templegarden.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot }} */ ({});

export const TEMPLEGARDEN_STAGE_MODULES = Object.freeze(['src/world/templegardenstageb.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stage; the same promise every time. */
export function loadTemplegardenStages() {
  loading ??= Promise.all([import('./templegardenstageb.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
