// Harvest Hollow's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (hollow.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   hollowb: the orchard, the pumpkin patch, the scarecrow and the burrow
//   hollowlively: the lively plan and the shared lively kit (hollowstagelively.js)
// A slot with nothing in it answers null, so a later milestone never edits hollow.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot, lively?: import('../types/stages.js').StageSlot }} */ ({});

export const HOLLOW_STAGE_MODULES = Object.freeze(['src/world/hollowstageb.js', 'src/world/hollowstagelively.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stages together; the same promise every time. */
export function loadHollowStages() {
  loading ??= Promise.all([import('./hollowstageb.js'), import('./hollowstagelively.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
