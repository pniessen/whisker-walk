// Sunreed's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (sunreed.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   sunreedb: the drawn pieces of the place
//   sunreedc: the nature corners (the palm log, the ledge, the flood's wrack)
//   sunreedlively: the lively plan and the shared lively kit (sunreedstagelively.js)
// A slot with nothing in it answers null, so a later milestone never edits sunreed.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot, c?: import('../types/stages.js').StageSlot, lively?: import('../types/stages.js').StageSlot }} */ ({});

export const SUNREED_STAGE_MODULES = Object.freeze(['src/world/sunreedstageb.js', 'src/world/sunreedstagec.js', 'src/world/sunreedstagelively.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stage; the same promise every time. */
export function loadSunreedStages() {
  loading ??= Promise.all([import('./sunreedstageb.js'), import('./sunreedstagec.js'), import('./sunreedstagelively.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
