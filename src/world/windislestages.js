// Gull Crater Isle's lazy stage (Snowville's way, src/world/snowvillestages.js). The base chunk (windisle.js) holds the start; the stage chunk fills ST when it loads, so it is always
// in before build() runs (the area loader awaits them together, in parallel). Each stage grows under its own budget (STAGED_AREAS in scripts/buildjson.mjs).
//   windisleb: the drawn pieces of the place
// A slot with nothing in it answers null, so a later milestone never edits windisle.js.
export const ST = /** @type {{ b?: import('../types/stages.js').StageSlot, lively?: import('../types/stages.js').StageSlot }} */ ({});

export const WINDISLE_STAGE_MODULES = Object.freeze(['src/world/windislestageb.js', 'src/world/windislestagelively.js']);

/** @type {Promise<typeof ST> | null} */ let loading = null;
/** Loads the stage; the same promise every time. */
export function loadWindisleStages() {
  loading ??= Promise.all([import('./windislestageb.js'), import('./windislestagelively.js')]).then(() => ST).catch((e) => { loading = null; throw e; });
  return loading;
}
